// Checks a description, puts it into words, and measures how much it narrows down a crowd.
import { WHO, COLOURS, GARMENTS, HAIR, HEADWEAR, THINGS, MARKS, LANGUAGES, PLACES, LIMITS } from "./vocab.js";

const TABLES = { who: WHO, garment: GARMENTS, colour: COLOURS, hair: HAIR, headwear: HEADWEAR, headwearColour: COLOURS, language: LANGUAGES, place: PLACES };
const LISTS = { things: THINGS, marks: MARKS };

/** The JSON Schema shared by the family page's action and every desk's shared search. */
export function descriptionSchema() {
  const pick = (table, description) => ({ type: "string", enum: Object.keys(table), description });
  return {
    type: "object",
    additionalProperties: false,
    required: ["who"],
    properties: {
      who: pick(WHO, "Girl or boy under 18, otherwise woman or man."),
      age: { type: "integer", minimum: LIMITS.minAge, maximum: LIMITS.maxAge, description: "Age in years. A guess is fine." },
      garment: pick(GARMENTS, "The main thing they are wearing."),
      colour: pick(COLOURS, "The colour of that garment."),
      hair: pick(HAIR, "Hair."),
      headwear: pick(HEADWEAR, "Only if they wear something on the head."),
      headwearColour: pick(COLOURS, "The colour of the headwear."),
      things: { type: "array", maxItems: LIMITS.things, items: { type: "string", enum: Object.keys(THINGS) }, description: "What they wear or carry." },
      marks: { type: "array", maxItems: LIMITS.marks, items: { type: "string", enum: Object.keys(MARKS) }, description: "What people notice about them." },
      language: pick(LANGUAGES, "The language they speak."),
      place: pick(PLACES, "Where they were last seen."),
      minutesAgo: { type: "integer", minimum: 0, maximum: 2880, description: "Minutes since they were last seen." },
      thatIsAll: { type: "boolean", description: "True when the family has nothing more to add." },
    },
  };
}

/** Return a clean copy holding only known codes, or a reason why it can't be used. */
export function cleanDescription(input) {
  if (!input || typeof input !== "object") return { ok: false, reason: "There is no description yet." };
  const out = {};
  for (const [field, table] of Object.entries(TABLES)) {
    const value = input[field];
    if (value === undefined || value === null || value === "") continue;
    if (!Object.hasOwn(table, value)) return { ok: false, field, reason: `"${String(value).slice(0, 40)}" is not one of the choices for ${field}.` };
    out[field] = value;
  }
  for (const [field, table] of Object.entries(LISTS)) {
    const values = [...new Set(Array.isArray(input[field]) ? input[field] : [])];
    for (const value of values) {
      if (!Object.hasOwn(table, value)) return { ok: false, field, reason: `"${String(value).slice(0, 40)}" is not one of the choices for ${field}.` };
    }
    if (values.length > LIMITS[field]) return { ok: false, field, reason: `Choose at most ${LIMITS[field]} for ${field}.` };
    if (values.length) out[field] = values;
  }
  for (const [field, max] of [["age", LIMITS.maxAge], ["minutesAgo", 2880]]) {
    const value = input[field];
    if (value === undefined || value === null || value === "") continue;
    if (!Number.isInteger(value) || value < 0 || value > max) return { ok: false, field, reason: `${field} must be a whole number from 0 to ${max}.` };
    out[field] = value;
  }
  if (!out.who) return { ok: false, field: "who", reason: "Say first if it is a girl, a boy, a woman or a man." };
  if (out.age !== undefined && WHO[out.who].child !== out.age < LIMITS.childUnder) {
    // "Girl, 19" and "woman, 15" both happen. The age decides, so child rules always apply.
    out.who = out.age < LIMITS.childUnder ? (WHO[out.who].female ? "girl" : "boy") : (WHO[out.who].female ? "woman" : "man");
  }
  if (out.headwearColour && !out.headwear) delete out.headwearColour;
  if (out.colour && !out.garment) return { ok: false, field: "garment", reason: "Say what is that colour, such as a shirt or a sari." };
  return { ok: true, description: out };
}

export const isChild = (d) => Boolean(WHO[d.who]?.child);
export const garmentShare = (who, garment) => GARMENTS[garment].for[who] ?? 0.01;
export const ageSpread = (age) => 1 + 0.12 * age;

/** Bits of information in a description: each bit halves the crowd it could fit. */
export function specificity(d) {
  const bits = (u) => -Math.log2(u);
  let sum = bits(WHO[d.who].u);
  if (d.age !== undefined) sum += Math.max(0, bits(Math.min(1, (4 * ageSpread(d.age)) / (isChild(d) ? 18 : 70))));
  if (d.garment) sum += bits(garmentShare(d.who, d.garment));
  if (d.colour) sum += bits(COLOURS[d.colour].u);
  if (d.hair) sum += bits(HAIR[d.hair].u);
  if (d.headwear) sum += bits(HEADWEAR[d.headwear].u);
  if (d.headwearColour) sum += bits(COLOURS[d.headwearColour].u);
  for (const t of d.things ?? []) sum += bits(THINGS[t].u);
  for (const m of d.marks ?? []) sum += bits(MARKS[m].u);
  if (d.language) sum += bits(LANGUAGES[d.language].u);
  return sum;
}

const fillIn = (text, values) => text.replace(/\{(\w)\}/g, (_, k) => values[k]);

/** The description as one plain line. `t` and `word` put it in another language. */
export function inWords(d, { placed = "last seen at {x}", t = fillIn, word = (_, __, english) => english } = {}) {
  const say = (table, field, code) => word(field, code, table[code].label);
  const parts = [`${say(WHO, "who", d.who)}${d.age !== undefined ? `, ${t("about {n}", { n: d.age })}` : ""}`];
  if (d.garment) parts.push(`${d.colour ? `${say(COLOURS, "colour", d.colour)} ` : ""}${say(GARMENTS, "garment", d.garment)}`);
  if (d.headwear) parts.push(`${d.headwearColour ? `${say(COLOURS, "colour", d.headwearColour)} ` : ""}${say(HEADWEAR, "headwear", d.headwear)}`);
  if (d.hair) parts.push(say(HAIR, "hair", d.hair));
  for (const x of d.things ?? []) parts.push(say(THINGS, "things", x));
  for (const x of d.marks ?? []) parts.push(say(MARKS, "marks", x));
  if (d.language) parts.push(t("speaks {x}", { x: say(LANGUAGES, "language", d.language) }));
  if (d.place) parts.push(t(placed, { x: say(PLACES, "place", d.place) }));
  if (d.minutesAgo !== undefined) parts.push(d.minutesAgo < 60 ? t("{n} min ago", { n: d.minutesAgo }) : t("about {n} h ago", { n: Math.round(d.minutesAgo / 60) }));
  return parts.join(", ");
}
