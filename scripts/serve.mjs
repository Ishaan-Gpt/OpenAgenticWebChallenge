// Serves the family site and every desk on this computer, each on its own origin, as on
// the real web. Each desk also gets its own small server, which holds its register.
//   node scripts/serve.mjs [--without river-clinic]   leaves a desk down, to see the rest go on
import http from "node:http";
import { createHash, randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { readFileSync, readdirSync } from "node:fs";
import { extname, join, normalize, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { DeskApi } from "../server/desk-api.js";
import { startingRecords } from "../server/records.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist/local");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8" };
const PUBLIC = /^\/(agent-manifest\.json|[\w-]+\.network\.json|links\.json|agent-mcp\.json|\.well-known\/nsdeploy(-agent)?\.json)$/;
const without = process.argv.indexOf("--without") > 0 ? process.argv[process.argv.indexOf("--without") + 1].split(",") : [];
const salt = randomBytes(8);

function serve(id, url, api) {
  const { port, hostname, origin } = new URL(url);
  const server = http.createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, origin).pathname);
    if (api && path.startsWith("/api/")) {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const caller = createHash("sha256").update(salt).update(req.socket.remoteAddress ?? "").digest("hex").slice(0, 16);
      const answer = await api.handle(new Request(origin + path, { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks) }), caller);
      res.writeHead(answer.status, Object.fromEntries(answer.headers));
      res.end(await answer.text());
      return;
    }
    const file = normalize(join(DIST, id, path.endsWith("/") ? `${path}index.html` : path));
    try {
      if (!file.startsWith(join(DIST, id))) throw new Error("outside");
      const body = await readFile(file);
      res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "cache-control": "no-store", ...(PUBLIC.test(path) ? { "access-control-allow-origin": "*" } : {}), ...(path === "/runtime/sandbox-worker.js" ? { "content-security-policy": "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'" } : {}) });
      res.end(body);
    } catch {
      res.writeHead(404, { "content-type": "text/plain" });
      res.end("Not found");
    }
  });
  server.listen(Number(port), "127.0.0.1", () => console.log(`${id.padEnd(13)} ${origin}/`));
  return hostname;
}

const sites = JSON.parse(readFileSync(join(ROOT, "desks/sites.local.json"), "utf8"));
serve("family", sites.family);
for (const f of readdirSync(join(ROOT, "desks")).filter((n) => !n.startsWith("sites."))) {
  const desk = JSON.parse(readFileSync(join(ROOT, "desks", f), "utf8"));
  if (without.includes(desk.id)) { console.log(`${desk.id.padEnd(13)} left down on purpose`); continue; }
  serve(desk.id, sites.desks[desk.id], new DeskApi({ desk, records: startingRecords(desk) }));
}
