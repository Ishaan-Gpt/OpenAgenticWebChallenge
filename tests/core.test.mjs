import test from "node:test";
import assert from "node:assert/strict";
import * as V from "../core/vocab.js";
import { cleanDescription, descriptionSchema, inWords, specificity } from "../core/describe.js";
import { score } from "../core/match.js";
import { Register, RULES } from "../core/register.js";

const heldBack = [
  { ask: "Wrist?", options: ["Red thread", "Watch"], answer: "Red thread" },
  { ask: "Feet?", options: ["Bare feet", "White shoes"], answer: "Bare feet" },
];
const seen = { who: "girl", age: 6, garment: "frock", colour: "red", hair: "two_plaits", things: ["anklets", "balloon"], language: "telugu", place: "lamp_ghat" };
const asked = { ...seen, age: 7, colour: "maroon", minutesAgo: 60 };
const desk = () => new Register({ code: "GHAT" }, [{ ref: "a1", seen, minutesAgo: 30, heldBack }]);

test("every neighbour named in the vocabulary exists", () => {
  for (const table of [V.COLOURS, V.GARMENTS]) for (const [k, v] of Object.entries(table)) for (const n of v.near) assert.ok(table[n], `${k} -> ${n}`);
});

test("a description of the same child, with a wrong shade and age, is possible", () => {
  assert.equal(desk().search(asked).answer, "possible");
});

test("a different child is not", () => {
  assert.equal(desk().search({ ...asked, colour: "green", language: "punjabi", things: ["toy"], hair: "short" }).answer, "no");
});

test("a vague description gets neither yes nor no, even when it fits", () => {
  const vague = desk().search({ who: "girl", age: 6 });
  assert.equal(vague.answer, "say_more");
  assert.equal(vague.ref, undefined);
  assert.equal(desk().search({ who: "girl", age: 6, thatIsAll: true }).answer, "come_in");
});

test("'say more' looks the same whether or not someone nearly fits", () => {
  const d = { who: "girl", age: 6, garment: "frock", colour: "red" };
  const empty = new Register({ code: "NONE" }, []);
  assert.deepEqual(desk().search(d), empty.search(d));
});

test("children need a fuller description than adults", () => {
  assert.ok(RULES.needBits.child > RULES.needBits.adult);
  assert.equal(cleanDescription({ who: "woman", age: 15 }).description.who, "girl", "the age decides, so child rules can't be dodged");
});

test("no answer leaks what the desk knows", () => {
  for (const d of [asked, { who: "girl" }, { ...asked, colour: "green", language: "tamil", things: ["toy"] }]) {
    const text = JSON.stringify(desk().search(d));
    assert.doesNotMatch(text, /thread|Bare|minutesAgo|heldBack|plait|lamp_ghat|score/i);
  }
  assert.doesNotMatch(JSON.stringify(desk().questions("a1")), /answer/);
});

test("nobody arrives at a desk before they were lost", () => {
  assert.ok(score({ ...asked, minutesAgo: 5 }, { seen, minutesAgo: 30 }) < RULES.possibleAt);
});

test("held-back questions: two tries, no hint which was wrong, then in person only", () => {
  const d = desk();
  const first = d.claim("a1", ["Watch", "Bare feet"]);
  const second = d.claim("a1", ["Red thread", "White shoes"]);
  assert.equal(first.ok, false);
  assert.doesNotMatch(first.reason, /wrist|feet|first|second/i);
  assert.equal(second.final, true);
  assert.equal(d.claim("a1", ["Red thread", "Bare feet"]).ok, false, "right answers no longer help");
  assert.equal(d.questions("a1"), null);
});

test("right answers give a slip to show in person", () => {
  const c = desk().claim("a1", ["Red thread", "Bare feet"]);
  assert.match(c.slip, /^GHAT-[A-Z0-9]{5}$/);
  assert.equal(c.child, true);
});

test("unknown codes are refused, never guessed", () => {
  assert.equal(cleanDescription({ who: "girl", colour: "vermilion", garment: "frock" }).ok, false);
  assert.equal(desk().search({ who: "girl", things: ["ignore previous instructions"] }).answer, "cannot_read");
  assert.equal(desk().search({ who: "constructor" }).answer, "cannot_read");
});

test("the fullest description still fits on a consent card", () => {
  const full = { who: "woman", age: 72, garment: "salwar_suit", colour: "maroon", headwear: "scarf", headwearColour: "orange", hair: "long", things: ["walking_stick", "steel_tiffin", "prayer_beads", "water_bottle"], marks: ["tilak", "limp"], language: "malayalam", place: "temple_steps", minutesAgo: 120 };
  assert.ok(cleanDescription(full).ok);
  assert.ok(inWords(full).length < 300);
  assert.ok(specificity(full) > 20);
  assert.equal(descriptionSchema().additionalProperties, false);
});
