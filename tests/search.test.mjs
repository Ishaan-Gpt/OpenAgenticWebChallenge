import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, cpSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

// The page's search sits beside core/ once built, so lay it out the same way here.
const dir = mkdtempSync(join(tmpdir(), "diya-"));
cpSync("core", join(dir, "core"), { recursive: true });
cpSync("src/family/search.js", join(dir, "search.js"));
writeFileSync(join(dir, "package.json"), '{"type":"module"}');
const { Search } = await import(pathToFileURL(join(dir, "search.js")));

const line = (id, ...answers) => ({ desk: { id, name: id, where: "", url: "" }, got: [], async ask(d) { this.got.push(d); const a = answers.length > 1 ? answers.shift() : answers[0]; return { ms: 1, ...a }; } });
const girl = { who: "girl", age: 6, garment: "frock", colour: "red", language: "telugu" };

test("one desk being down does not stop the others", async () => {
  const s = new Search([line("a", { answer: "down" }), line("b", { answer: "possible", ref: "x" }), line("c", { answer: "no" })]);
  s.describe(girl);
  await s.ask();
  assert.deepEqual([...s.answers.values()].map((a) => a.answer).sort(), ["down", "no", "possible"]);
});

test("a desk that drops out while the page waits does not wipe out its last answer", async () => {
  const s = new Search([line("a", { answer: "possible", ref: "x" }, { answer: "down" })]);
  s.describe(girl);
  await s.ask();
  await s.ask({ quietly: true });
  assert.equal(s.answers.get("a").answer, "possible");
});

test("a bad description changes nothing and says why", () => {
  const s = new Search([]);
  s.describe(girl);
  const r = s.describe({ who: "girl", garment: "spacesuit" });
  assert.equal(r.ok, false);
  assert.match(r.reason, /spacesuit/);
  assert.equal(s.description.garment, "frock");
});

test("nothing outside the vocabulary can reach a desk", async () => {
  const a = line("a", { answer: "no" });
  const s = new Search([a]);
  s.describe({ ...girl, name: "Asha", phone: "9800000000", photo: "data:" });
  await s.ask();
  assert.deepEqual(a.got[0], girl);
});

test("time since they were last seen keeps counting while the page waits", async () => {
  const a = line("a", { answer: "no" });
  const s = new Search([a]);
  s.describe({ ...girl, minutesAgo: 30 });
  s.seenAt -= 20 * 60_000;
  await s.ask();
  assert.equal(a.got[0].minutesAgo, 50);
});

test("only a desk that said possible can be asked for its questions", async () => {
  const s = new Search([line("a", { answer: "no" })]);
  s.describe(girl);
  await s.ask();
  assert.equal((await s.prove("a")).ok, false);
});
