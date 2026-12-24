// Makes up people and the way relatives describe them. All of it is synthetic.
import { WHO, COLOURS, GARMENTS, HAIR, HEADWEAR, THINGS, MARKS, LANGUAGES, PLACES, LIMITS } from "../core/vocab.js";
import { ageSpread } from "../core/describe.js";

/** A small seeded random source, so every run gives the same people. */
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function weighted(rnd, entries) {
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let x = rnd() * total;
  for (const [key, w] of entries) if ((x -= w) <= 0) return key;
  return entries.at(-1)[0];
}

const shares = (table, skew) => Object.entries(table).map(([k, v]) => [k, v.u * (skew?.[k] ?? 1)]);
const some = (rnd, table, max, skew) => Object.keys(table).filter((k) => rnd() < table[k].u * (skew?.[k] ?? 1)).slice(0, max);

/** How the real crowd differs from the shares in vocab.js, so the matcher is not marking its own homework. */
export function crowdSkew(rnd, strength) {
  const skew = {};
  for (const table of [COLOURS, HAIR, HEADWEAR, THINGS, MARKS, LANGUAGES]) for (const k of Object.keys(table)) skew[k] = Math.exp((rnd() * 2 - 1) * strength);
  return skew;
}

export function person(rnd, skew, who = weighted(rnd, shares(WHO))) {
  const child = WHO[who].child;
  const p = {
    who,
    age: child ? 2 + Math.floor(rnd() * 15) : rnd() < 0.45 ? 60 + Math.floor(rnd() * 28) : 18 + Math.floor(rnd() * 42),
    garment: weighted(rnd, Object.entries(GARMENTS).filter(([, g]) => g.for[who]).map(([k, g]) => [k, g.for[who]])),
    colour: weighted(rnd, shares(COLOURS, skew)),
    hair: weighted(rnd, shares(HAIR, skew).filter(([k]) => (WHO[who].female ? k !== "bald" : ["short", "bald", "long"].includes(k)))),
    things: some(rnd, THINGS, LIMITS.things, skew),
    marks: some(rnd, MARKS, 6, skew).filter((m) => !["beard", "moustache"].includes(m) || who === "man").slice(0, LIMITS.marks),
    language: weighted(rnd, shares(LANGUAGES, skew)),
    place: weighted(rnd, Object.keys(PLACES).map((k) => [k, 1])),
  };
  if (rnd() < 0.3) {
    p.headwear = weighted(rnd, shares(HEADWEAR, skew));
    p.headwearColour = weighted(rnd, shares(COLOURS, skew));
  }
  return p;
}

function normal(rnd) {
  return Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
}

function misremember(rnd, code, table, slip) {
  const x = rnd();
  const near = table[code].near;
  if (near && x < slip.near) return near[Math.floor(rnd() * near.length)];
  if (x > 1 - slip.wrong) return Object.keys(table)[Math.floor(rnd() * Object.keys(table).length)];
  return code;
}

/** What a worried relative, or a tired volunteer, would say about this person. */
export function told(rnd, p, slip = { near: 0.15, wrong: 0.05, forget: 0.15, thing: 0.3 }) {
  const d = { who: p.who, age: Math.max(1, Math.round(p.age + normal(rnd) * ageSpread(p.age) * 0.8)) };
  const keep = () => rnd() > slip.forget;
  if (keep()) {
    d.garment = misremember(rnd, p.garment, GARMENTS, slip);
    if (keep()) d.colour = misremember(rnd, p.colour, COLOURS, slip);
  }
  if (keep()) d.hair = rnd() < 0.08 ? "long" : p.hair;
  if (p.headwear && keep()) Object.assign(d, { headwear: p.headwear, headwearColour: misremember(rnd, p.headwearColour, COLOURS, slip) });
  d.things = p.things.filter(() => rnd() > slip.thing);
  d.marks = p.marks.filter(() => rnd() > slip.thing);
  if (rnd() > 0.05) d.language = p.language;
  if (!d.things.length) delete d.things;
  if (!d.marks.length) delete d.marks;
  d.place = p.place;
  return d;
}

const HELD_BACK = [
  { ask: "What is on their wrist?", options: ["Red thread", "Black thread", "Watch", "Paper band", "Nothing", "Steel bangle"] },
  { ask: "What is on their feet?", options: ["Bare feet", "Blue slippers", "White shoes", "Brown sandals", "Red slippers", "Black shoes"] },
  { ask: "What is in their pocket or bag?", options: ["A photo", "Sweets", "A phone number on paper", "Coins", "A handkerchief", "Nothing"] },
];

/** A desk's record: what a volunteer noted, plus two details the desk never shares. */
export function record(rnd, p, ref, minutesAgo) {
  const seen = told(rnd, p, { near: 0.08, wrong: 0.02, forget: 0.05, thing: 0.12 });
  const first = Math.floor(rnd() * HELD_BACK.length);
  const heldBack = [HELD_BACK[first], HELD_BACK[(first + 1) % HELD_BACK.length]].map((q) => ({ ...q, answer: q.options[Math.floor(rnd() * q.options.length)] }));
  return { ref, seen, minutesAgo, heldBack };
}

/** The family's answer to one question a desk asks, with the same slips of memory. */
export function answerTo(rnd, p, d, field, slip = { near: 0.15, wrong: 0.05, thing: 0.3 }) {
  const next = { ...d };
  if (field === "garment") next.garment = misremember(rnd, p.garment, GARMENTS, slip);
  else if (field === "colour") next.colour = misremember(rnd, p.colour, COLOURS, slip);
  else if (field === "headwear" && p.headwear) Object.assign(next, { headwear: p.headwear, headwearColour: misremember(rnd, p.headwearColour, COLOURS, slip) });
  else if (field === "things" || field === "marks") { const got = p[field].filter(() => rnd() > slip.thing); if (!got.length) return null; next[field] = got; }
  else if (field === "hair" || field === "language") next[field] = p[field];
  else return null;
  return next;
}
