// Compares a family's description with a desk's record.
//
// This is Fellegi-Sunter record linkage, the standard method for deciding whether two
// records are the same person. Each field adds log2(m / u): how likely this agreement is
// when it is the same person (m), against how common it is in the crowd (u).
import { WHO, COLOURS, GARMENTS, HAIR, HEADWEAR, THINGS, MARKS, LANGUAGES } from "./vocab.js";
import { ageSpread, garmentShare, isChild } from "./describe.js";

const log2 = Math.log2;

function coded(a, b, u, near, m) {
  if (a === b) return log2(m.same / u);
  if (near.includes(b)) return log2(m.near / 0.3);
  return log2(m.other);
}

export const WEIGHTS = {
  listedSeen: 0.8, // the family names it, and the desk noted it too
  unlisted: 0.3, // the desk noted it, and the family did not think of it
};

function listed(claimed, seen, table, m, told) {
  let sum = 0;
  for (const code of claimed ?? []) {
    const u = table[code].u;
    // A missing thing counts only a little against: it may be dropped, or not noted.
    sum += (seen ?? []).includes(code) ? log2(m / u) : log2((1 - m) / (1 - u));
  }
  // What the desk sees and the family never mentioned. Only once they were asked.
  if (told) for (const code of seen ?? []) if (!claimed?.includes(code)) sum += log2(WEIGHTS.unlisted / (1 - table[code].u));
  return sum;
}

/** Score one record. Higher means more likely the same person. */
export function score(d, record, toldAll = false) {
  const seen = record.seen;
  let sum = WHO[d.who].female === WHO[seen.who].female ? log2(0.98 / 0.5) : log2(0.02 / 0.5);
  if (d.age !== undefined && seen.age !== undefined) {
    const spread = ageSpread((d.age + seen.age) / 2);
    const z = (d.age - seen.age) / spread;
    sum += Math.max(-10, log2(Math.exp(-0.5 * z * z) / (spread * 2.507) / (1 / 70)));
  } else if (isChild(d) !== isChild(seen)) sum -= 5;
  if (d.garment && seen.garment) sum += coded(d.garment, seen.garment, garmentShare(seen.who, seen.garment), GARMENTS[d.garment].near, { same: 0.85, near: 0.12, other: 0.06 });
  if (d.colour && seen.colour) sum += coded(d.colour, seen.colour, COLOURS[seen.colour].u, COLOURS[d.colour].near, { same: 0.75, near: 0.2, other: 0.06 });
  if (d.hair && seen.hair) sum += coded(d.hair, seen.hair, HAIR[seen.hair].u, [], { same: 0.8, near: 0, other: 0.25 });
  if (d.headwear) sum += seen.headwear === d.headwear ? log2(0.75 / HEADWEAR[d.headwear].u) : log2(0.3);
  sum += listed(d.things, seen.things, THINGS, WEIGHTS.listedSeen, toldAll || d.things);
  sum += listed(d.marks, seen.marks, MARKS, WEIGHTS.listedSeen, toldAll || d.marks);
  if (toldAll && !d.headwear && seen.headwear) sum += log2(0.35);
  if (d.language && seen.language) sum += coded(d.language, seen.language, LANGUAGES[seen.language].u, [], { same: 0.92, near: 0, other: 0.1 });
  // Nobody reaches a desk before they went missing. Ten minutes covers a wrong guess.
  if (d.minutesAgo !== undefined && record.minutesAgo > d.minutesAgo + 10) sum -= 14;
  return sum;
}
