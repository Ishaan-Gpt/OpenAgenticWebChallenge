// The made-up people each demo desk starts with: any written in its file, plus a seeded crowd.
import { crowdSkew, person, random, record } from "../bench/people.js";
import { heldBackFrom } from "../core/heldback.js";

const CROWD = 13;

export function startingRecords(desk) {
  const rnd = random(desk.seed);
  const skew = crowdSkew(rnd, 0.4);
  const crowd = Array.from({ length: CROWD }, (_, i) => record(rnd, person(rnd, skew), `${desk.code}-${i + 101}`, 10 + Math.floor(rnd() * 300)));
  return [...(desk.people ?? []).map((p) => ({ ...p, heldBack: heldBackFrom(p.heldBack) })), ...crowd];
}
