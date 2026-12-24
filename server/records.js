// The made-up people each demo desk starts with: any written in its file, plus a seeded crowd.
import { crowdSkew, person, random, record } from "../bench/people.js";
import { heldBackFrom } from "../core/heldback.js";

const CROWD = 13;

/** The benchmark draws any mix. On a page people look at, skip the ones nobody would meet. */
function believable({ who, age, things, marks, headwear, garment, hair }) {
  const has = (k) => things.includes(k) || marks.includes(k);
  if (has("walking_stick") && age < 55) return false;
  if ((has("balloon") || has("toy")) && age > 11) return false;
  if ((has("bangles") || has("henna") || has("necklace")) && (who === "man" || who === "boy")) return false;
  if ((has("spectacles") || has("umbrella") || has("steel_tiffin")) && age < 8) return false;
  if (has("tattoo") && age < 18) return false;
  if (headwear === "turban" && who !== "man") return false;
  if (headwear === "cap" && ["sari", "lehenga", "salwar_suit"].includes(garment)) return false;
  if (headwear === "scarf" && who === "man") return false;
  return !(hair === "bald" && age < 40);
}

function someone(rnd, skew) {
  for (;;) {
    const p = person(rnd, skew);
    if (believable(p)) return p;
  }
}

export function startingRecords(desk) {
  const rnd = random(desk.seed);
  const skew = crowdSkew(rnd, 0.4);
  const crowd = Array.from({ length: CROWD }, (_, i) => record(rnd, someone(rnd, skew), `${desk.code}-${i + 101}`, 10 + Math.floor(rnd() * 300)));
  return [...(desk.people ?? []).map((p) => ({ ...p, heldBack: heldBackFrom(p.heldBack) })), ...crowd];
}
