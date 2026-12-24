// Builds one folder per site into dist/<target>/: the family site and one for each desk.
//   node scripts/build.mjs [--target local|live]
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SKILL = join(ROOT, "vendor/agentify-website");
const at = process.argv.indexOf("--target");
export const TARGET = at > 0 ? process.argv[at + 1] : "local";
const OUT = join(ROOT, "dist", TARGET);
const read = (...p) => readFileSync(join(ROOT, ...p), "utf8");
const sitesFile = `desks/sites.${TARGET}.json`;
if (!existsSync(join(ROOT, sitesFile))) {
  console.error(`${sitesFile} is missing. Copy desks/sites.live.example.json to it and put in each site's https origin.`);
  process.exit(1);
}
const sites = JSON.parse(read(sitesFile));
const desks = readdirSync(join(ROOT, "desks")).filter((f) => f.endsWith(".json") && !f.startsWith("sites.")).map((f) => JSON.parse(read("desks", f)))
  .filter((d) => sites.desks[d.id]).sort((a, b) => a.port - b.port)
  .map((d) => ({ ...d, base: sites.desks[d.id].replace(/\/$/, "") }));

const fill = (text, values) => text.replace(/\{\{([A-Z_]+)\}\}/g, (_, k) => {
  if (values[k] === undefined) throw new Error(`Nothing to put in {{${k}}}.`);
  return values[k];
});
const html = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const module = (name, value) => `// Written by scripts/build.mjs.\nexport const ${name} = ${JSON.stringify(value, null, 2)};\n`;
const publicFacts = ({ id, code, name, short, network, accent, where, about, open, speaks, bring, special, base, hi }) => ({ id, code, name, short, network, accent, where, about, open, speaks, bring, special, hi, url: `${base}/` });

const HEADERS = (network) => `${["agent-manifest.json", `${network}.network.json`, "links.json", "agent-mcp.json", ".well-known/nsdeploy.json", ".well-known/nsdeploy-agent.json"].map((f) => `/${f}\n  Access-Control-Allow-Origin: *\n`).join("")}/runtime/sandbox-worker.js\n  Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'\n`;

function site(id, source, network, { values, textFiles, bridge, extra }) {
  const out = join(OUT, id);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, "bridge"), { recursive: true });
  cpSync(join(SKILL, "runtime"), join(out, "runtime"), { recursive: true });
  cpSync(join(ROOT, "core"), join(out, "core"), { recursive: true });
  cpSync(join(ROOT, "ui"), join(out, "ui"), { recursive: true });
  cpSync(join(ROOT, "src/shared-site.js"), join(out, "assistant.js"));
  for (const f of readdirSync(join(ROOT, source))) {
    if (bridge.includes(f)) cpSync(join(ROOT, source, f), join(out, "bridge", f));
    else if (!textFiles.includes(f) && f !== "bridge") cpSync(join(ROOT, source, f), join(out, f));
  }
  writeFileSync(join(out, "index.html"), fill(read(source, "index.html"), Object.fromEntries(Object.entries(values).map(([k, v]) => [k, html(v)]))));
  const hocon = fill(read(source, textFiles.find((f) => f.endsWith(".hocon"))), values);
  writeFileSync(join(out, `${network}.hocon`), hocon);
  const manifest = JSON.parse(fill(read(source, "agent-manifest.json"), values));
  manifest.networks[0].sample_queries = [...hocon.match(/"sample_queries": \[([\s\S]*?)\n\s*\]/)[1].matchAll(/^\s*"(.*?)",?$/gm)].map((m) => m[1]);
  manifest.allowed_peers = values.PEERS ?? [];
  writeFileSync(join(out, "links.json"), `${JSON.stringify({ version: 1, networks: { [network]: {} } }, null, 2)}\n`);
  writeFileSync(join(out, "_headers"), HEADERS(network));
  extra?.(out, manifest);
  writeFileSync(join(out, "agent-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  const args = [join(SKILL, "scripts/build_network.mjs"), join(out, `${network}.hocon`), "--manifest", join(out, "agent-manifest.json")];
  try {
    const log = execFileSync(process.execPath, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    if (process.argv.includes("--verbose")) console.log(log);
    execFileSync(process.execPath, [...args, "--check"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (error) {
    console.error(`${id}:\n${error.stdout}\n${error.stderr}`);
    process.exit(1);
  }
  deployFiles(id, id === "family" ? null : id);
  console.log(`built ${id.padEnd(13)} ${network}`);
}

/** What `npx wrangler deploy` needs, in dist/<target>-deploy/<site>/. */
function deployFiles(id, desk) {
  const dir = join(ROOT, "dist", `${TARGET}-deploy`, id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "worker.js"), desk
    ? `import desk from "../../../desks/${desk}.json";\nimport { makeDesk, site } from "../../../server/worker.js";\nexport const Desk = makeDesk(desk);\nexport default site;\n`
    : `export { site as default } from "../../../server/worker.js";\n`);
  writeFileSync(join(dir, "wrangler.json"), `${JSON.stringify({
    name: desk ? `diya-${id}` : "diya-family",
    main: "worker.js",
    compatibility_date: "2026-11-01",
    assets: { directory: `../../${TARGET}/${id}`, binding: "ASSETS", html_handling: "none", not_found_handling: "none" },
    ...(desk ? { durable_objects: { bindings: [{ name: "DESK", class_name: "Desk" }] }, migrations: [{ tag: "v1", new_sqlite_classes: ["Desk"] }] } : {}),
  }, null, 2)}\n`);
}

site("family", "src/family", "diya", {
  bridge: ["bridge-actions.js"],
  textFiles: ["index.html", "diya.hocon", "agent-manifest.json"],
  values: {
    LINK_LABELS: desks.map((d) => `"${d.base}/${d.network}": "${d.name}"`).join(",\n        "),
    DESK_TOOLS: desks.map((d) => `${d.network} for ${d.name}`).join(", "),
    DESK_URLS: desks.map((d) => `"${d.base}/${d.network}"`).join(", "),
    PEERS: desks.map((d) => new URL(d.base).origin),
  },
  extra: (out) => {
    writeFileSync(join(out, "desks.js"), module("DESKS", desks.map((d) => ({ ...publicFacts(d), bridge: `${d.base}/bridge/action-bridge.html`, networkUrl: `${d.base}/${d.network}` }))));
    mkdirSync(join(out, "bench"), { recursive: true });
    for (const f of ["worlds.js", "people.js"]) cpSync(join(ROOT, "bench", f), join(out, "bench", f));
  },
});

for (const d of desks) {
  site(d.id, "src/desk", d.network, {
    bridge: ["bridge-actions.js", "claim-window.js"],
    textFiles: ["index.html", "desk.hocon", "agent-manifest.json"],
    values: { NAME: d.name, NETWORK: d.network, FRONT: `${d.network}_guide`, ABOUT: d.about, WHERE: d.where, OPEN: d.open, SPEAKS: d.speaks.join(", "), BRING: d.bring.join("; "), ACCENT: d.accent, FAMILY_URL: `${sites.family}/` },
    extra: (out, manifest) => {
      manifest.theme = { primary: d.accent };
      writeFileSync(join(out, "desk.js"), module("DESK", { ...publicFacts(d), claimOrigins: [new URL(sites.family).origin] }));
      writeFileSync(join(out, "icon.svg"), read("src/family/icon.svg").replace("#14304a", d.accent));
    },
  });
}
