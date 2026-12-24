import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HINDI } from "../ui/hindi.js";
import { HELD_BACK } from "../core/heldback.js";
import { EXAMPLES } from "../src/family/examples.js";
import * as vocab from "../core/vocab.js";

const read = (f) => readFileSync(f, "utf8");

test("every line a family sees has Hindi beside it", () => {
  const lines = new Set(EXAMPLES.map((e) => e.who));
  for (const q of HELD_BACK) for (const s of [q.ask, ...q.options]) lines.add(s);
  for (const m of read("src/family/index.html").matchAll(/data-t[^>]*>([^<]+)</g)) lines.add(m[1]);
  for (const f of ["src/family/app.js", "src/family/speech.js", "ui/picker.js", "src/desk/claim-window.js", "core/describe.js"]) for (const m of read(f).matchAll(/\bt\("((?:[^"\\]|\\.)+)"/g)) lines.add(m[1]);
  for (const name of ["SAYS", "FIELD_QUESTION"]) for (const m of new RegExp(`const ${name} = \\{(.*)\\};`).exec(read("src/family/app.js"))[1].matchAll(/: "([^"]+)"/g)) lines.add(m[1]);
  for (const m of /const WORD = \{(.*)\};/.exec(read("src/family/scene.js"))[1].matchAll(/: "([^"]+)"/g)) lines.add(m[1]);
  for (const m of /const LEGEND = \{(.*)\};/.exec(read("ui/picker.js"))[1].matchAll(/: "([^"]+)"/g)) lines.add(m[1]);
  assert.ok(lines.size > 110, `found only ${lines.size} lines`);
  assert.deepEqual([...lines].filter((s) => !HINDI.text[s]), []);
});

test("Hindi keeps every {value} the English has", () => {
  const slots = (s) => (s.match(/\{\w+\}/g) ?? []).sort();
  for (const [en, hi] of Object.entries(HINDI.text)) assert.deepEqual(slots(hi), slots(en), en);
});

test("every code in the vocabulary has a Hindi word", () => {
  const tables = { who: "WHO", garment: "GARMENTS", colour: "COLOURS", hair: "HAIR", headwear: "HEADWEAR", things: "THINGS", marks: "MARKS", language: "LANGUAGES", place: "PLACES" };
  for (const [field, name] of Object.entries(tables)) assert.deepEqual(Object.keys(HINDI.words[field]), Object.keys(vocab[name]), field);
});
