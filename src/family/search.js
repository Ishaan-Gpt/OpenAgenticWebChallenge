// The search one family is making: the description, and what each desk last said.
// The page's buttons and the assistant's tools both call these same methods.
import { cleanDescription, inWords, specificity } from "./core/describe.js";
import { nextQuestion } from "./core/register.js";

export const WATCH_EVERY = 20_000;
export const WATCH_FOR = 30 * 60_000;

export class Search extends EventTarget {
  /** @param lines  One DeskLine for each desk, or anything with {desk, ask(description), prove(ref)}. */
  constructor(lines) {
    super();
    this.lines = lines;
    this.description = {};
    this.nothingMore = false;
    this.seenAt = null;
    this.answers = new Map();
    this.slips = new Map();
    this.asking = false;
    this.askedAt = null;
    this.tookMs = null;
    this.watchUntil = 0;
  }

  #changed(what) { this.dispatchEvent(new CustomEvent("change", { detail: what })); }

  /** Take a whole new description, or refuse it with a reason and change nothing. */
  describe(input) {
    const checked = cleanDescription(input);
    if (!checked.ok && Object.keys(input ?? {}).length) return { ok: false, field: checked.field, reason: checked.reason };
    this.description = checked.ok ? checked.description : {};
    this.nothingMore = input?.thatIsAll === true;
    this.seenAt = this.description.minutesAgo === undefined ? null : Date.now() - this.description.minutesAgo * 60_000;
    this.#changed("description");
    return { ok: true, ...this.state() };
  }

  clear() {
    this.stopWatching();
    this.answers.clear();
    this.slips.clear();
    this.askedAt = null;
    this.describe({});
  }

  /** The exact message a desk gets: codes from the shared vocabulary and nothing else. */
  message() {
    const m = structuredClone(this.description);
    if (this.seenAt) m.minutesAgo = Math.min(2880, Math.floor((Date.now() - this.seenAt) / 60_000));
    if (this.nothingMore) m.thatIsAll = true;
    return m;
  }

  canAsk() {
    return this.description.who ? { ok: true } : { ok: false, field: "who", reason: "Say first if it is a girl, a boy, a woman or a man." };
  }

  /** Ask every desk at once. The page has the visitor's agreement before it calls this. */
  async ask({ quietly = false } = {}) {
    const can = this.canAsk();
    if (!can.ok) return can;
    if (this.asking) return { ok: false, reason: "The desks are being asked right now." };
    this.asking = true;
    const message = this.message();
    if (!quietly) this.answers.clear();
    this.#changed(quietly ? "watching" : "asking");
    await Promise.all(this.lines.map(async (line) => {
      const before = this.answers.get(line.desk.id);
      const got = await line.ask(message);
      // While watching, one missed call does not wipe out what a desk said before.
      if (quietly && got.answer === "down" && before && before.answer !== "down") return;
      this.answers.set(line.desk.id, { ...got, fresh: got.answer === "possible" && before?.answer !== "possible" });
      this.#changed("answer");
    }));
    this.tookMs = Math.max(0, ...[...this.answers.values()].filter((a) => a.answer !== "down").map((a) => a.ms));
    this.asking = false;
    this.askedAt = Date.now();
    this.#changed("answered");
    return { ok: true, ...this.state() };
  }

  /** People reach the desks all day, so keep asking while the page is open. */
  watch() {
    this.watchUntil = Date.now() + WATCH_FOR;
    if (this.timer) return;
    this.timer = setInterval(() => {
      if (Date.now() > this.watchUntil) this.stopWatching();
      else if (!this.asking) this.ask({ quietly: true });
    }, WATCH_EVERY);
    this.#changed("watching");
  }

  stopWatching() {
    clearInterval(this.timer);
    this.timer = null;
    this.watchUntil = 0;
    this.#changed("watching");
  }

  async prove(deskId) {
    const line = this.lines.find((l) => l.desk.id === deskId);
    const answer = this.answers.get(deskId);
    if (!line || answer?.answer !== "possible") return { ok: false, reason: "That desk has not said that someone may fit." };
    const result = await line.prove(answer.ref);
    if (result.ok) {
      this.slips.set(deskId, result);
      this.stopWatching();
    } else answer.note = result.reason;
    this.#changed("proved");
    return result;
  }

  /** The most useful missing detail: what a desk asked for, or the most telling thing left. */
  wanted() {
    for (const a of this.answers.values()) if (a.answer === "say_more") return a.ask;
    return null;
  }

  bits() { return this.description.who ? specificity(this.description) : 0; }

  state() {
    const d = this.description;
    return {
      description: d.who ? inWords(d) : "Nobody described yet",
      codes: d,
      enoughToAsk: this.bits() >= 14,
      mostUsefulDetailStillMissing: d.who ? nextQuestion(d) : "who",
      desks: this.lines.map(({ desk }) => {
        const a = this.answers.get(desk.id);
        return { desk: desk.name, where: desk.where, link: desk.url, answer: a?.answer ?? "not asked yet", reason: a?.reason ?? "", ...(a?.ask ? { needsDetail: a.ask } : {}), ...(this.slips.has(desk.id) ? { slip: this.slips.get(desk.id).slip } : {}) };
      }),
    };
  }
}
