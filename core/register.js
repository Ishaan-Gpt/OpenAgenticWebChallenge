// A desk's register, and the only two questions the outside world may ask it.
//
// search() says "possible", "no" or "say_more", never who, where, or what else it knows.
// "say_more" reads the same whether the description is too vague or nearly fits someone,
// so it tells a stranger nothing.
// claim() checks details the desk holds back. It never says which answer was wrong.
import { cleanDescription, isChild, specificity } from "./describe.js";
import { score } from "./match.js";

export const RULES = {
  possibleAt: 9, // bits of evidence for the same person
  unsureAt: 5, // from here to possibleAt, one more detail can settle it
  settleAt: 6.5, // enough once the family has told everything they know
  needBits: { adult: 11, child: 14 }, // below this, a description fits too many people
  attempts: 2, // wrong tries per caller, then come in person
  attemptsReset: 30 * 60_000,
};

export class Register {
  constructor(desk, records, now = Date.now) {
    this.desk = desk;
    this.records = [...records];
    this.now = now;
    this.failed = new Map();
  }

  #tries(ref, caller) {
    const key = `${ref}|${caller}`;
    const seen = this.failed.get(key);
    if (seen && this.now() - seen.at > RULES.attemptsReset) this.failed.delete(key);
    return this.failed.get(key)?.count ?? 0;
  }

  add(record) {
    this.records.push(record);
    return record;
  }

  search(input) {
    const checked = cleanDescription(input);
    if (!checked.ok) return { answer: "cannot_read", reason: checked.reason };
    const d = checked.description;
    const vague = specificity(d) < (isChild(d) ? RULES.needBits.child : RULES.needBits.adult);
    let best = null;
    for (const record of this.records) {
      if (record.reunited) continue;
      const s = score(d, record, input.thatIsAll === true);
      if (!best || s > best.s) best = { s, record };
    }
    const s = best?.s ?? -Infinity;
    const ask = input.thatIsAll ? null : nextQuestion(d);
    if (ask && (vague || (s >= RULES.unsureAt && s < RULES.possibleAt))) {
      return { answer: "say_more", ask, reason: "The desk needs one more detail before it can say yes or no." };
    }
    if (vague) return { answer: "come_in", reason: "This fits too many people to answer from afar. Please go to the desk in person." };
    if (s >= (ask ? RULES.possibleAt : RULES.settleAt)) {
      return { answer: "possible", ref: best.record.ref, reason: "Someone here may fit. Answer this desk's questions, then come in person with an ID." };
    }
    return { answer: "no", reason: "Nobody at this desk fits right now. People arrive all the time, so ask again." };
  }

  /** The held-back questions for a possible match. The right answers stay here. */
  questions(ref, caller = "") {
    const record = this.records.find((r) => r.ref === ref && !r.reunited);
    if (!record || this.#tries(ref, caller) >= RULES.attempts) return null;
    return record.heldBack.map(({ ask, options }) => ({ ask, options }));
  }

  claim(ref, answers, caller = "") {
    const record = this.records.find((r) => r.ref === ref && !r.reunited);
    if (!record) return { ok: false, reason: "This desk does not know that reference." };
    const used = this.#tries(ref, caller);
    if (used >= RULES.attempts) return { ok: false, final: true, reason: "No more tries here. Please come to the desk in person with an ID." };
    const right = record.heldBack.every((q, i) => answers?.[i] === q.answer);
    if (!right) {
      this.failed.set(`${ref}|${caller}`, { count: used + 1, at: this.now() });
      const final = used + 1 >= RULES.attempts;
      return { ok: false, final, reason: final ? "That does not match. Please come to the desk in person with an ID." : "That does not match what we see. You can try once more." };
    }
    this.failed.delete(`${ref}|${caller}`);
    return { ok: true, slip: slipCode(this.desk.code), child: isChild(record.seen) };
  }
}

/** The most telling thing the family has not said yet. It depends only on what they sent. */
export function nextQuestion(d) {
  return ["garment", "colour", "language", "age", "things", "hair", "headwear", "marks"].find((f) => d[f] === undefined && !(f === "colour" && !d.garment)) ?? null;
}

function slipCode(prefix) {
  const letters = "ACDEFHJKMNPQRTUVWXY34679";
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(5));
  return `${prefix}-${Array.from(bytes, (b) => letters[b % letters.length]).join("")}`;
}
