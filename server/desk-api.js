// One help desk's own small server. The register lives here and never leaves.
//
// It uses only the web's Request and Response, so the same file runs on this computer
// (scripts/serve.mjs) and on a host such as Cloudflare Workers (server/worker.js).
//
//   POST api/search     {description}        -> possible | no | say_more | come_in
//   POST api/questions  {ref}                -> the questions this desk holds back
//   POST api/claim      {ref, answers}       -> a slip code, or "that does not match"
//   GET  api/register                        -> who is here        (volunteers only)
//   POST api/register   {seen, heldBack}     -> note a found person (volunteers only)
//   POST api/reunited   {ref}                -> close a record      (volunteers only)
import { Register } from "../core/register.js";
import { cleanDescription } from "../core/describe.js";
import { heldBackFrom } from "../core/heldback.js";

const MINUTE = 60_000;
export const SERVER_LIMITS = {
  perCaller: 120, // questions one caller may ask in ten minutes
  window: 10 * MINUTE,
  body: 4096,
  demoKeep: 60 * MINUTE, // people added in the public demo go away after an hour
  demoMost: 60,
  refLasts: 60 * MINUTE, // how long a "possible" can be followed up
};

const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export class DeskApi {
  /**
   * @param desk     The desk's public facts, with its slip code prefix.
   * @param records  The people it starts with.
   * @param store    {get(key), put(key, value)} that outlives a restart. Memory only by default.
   * @param pin      The volunteers' PIN. The demo desks have none, since everyone in them is made up.
   */
  constructor({ desk, records = [], store = null, pin = "", now = Date.now }) {
    this.desk = desk;
    this.now = now;
    this.pin = pin;
    this.store = store;
    this.start = records;
    this.added = [];
    this.calls = new Map();
    this.register = new Register(desk, [], now);
    this.ready = this.#load();
  }

  async #load() {
    this.added = (await this.store?.get("added")) ?? [];
    this.register.failed = new Map((await this.store?.get("failed")) ?? []);
    let secret = await this.store?.get("secret");
    if (!secret) {
      secret = [...crypto.getRandomValues(new Uint8Array(32))];
      await this.store?.put("secret", secret);
    }
    this.key = await crypto.subtle.importKey("raw", new Uint8Array(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    this.#refresh();
  }

  async #sign(ref, until) {
    const mac = await crypto.subtle.sign("HMAC", this.key, new TextEncoder().encode(`${ref}|${until}`));
    return [...new Uint8Array(mac)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  /** Only someone this desk told "possible" holds a pass, so nobody can guess at the questions. */
  async #pass(ref) {
    const until = this.now() + SERVER_LIMITS.refLasts;
    return `${ref}.${until.toString(36)}.${await this.#sign(ref, until)}`;
  }

  async #open(pass) {
    const [ref, end, mac] = String(pass).split(".");
    const until = parseInt(end, 36);
    return until > this.now() && mac === (await this.#sign(ref, until)) ? ref : "";
  }

  #refresh() {
    const now = this.now();
    if (!this.pin) this.added = this.added.filter((r) => now - r.at < SERVER_LIMITS.demoKeep);
    this.register.records = [...this.start, ...this.added.map((r) => ({ ...r, minutesAgo: Math.floor((now - r.at) / MINUTE) }))];
  }

  #tooMany(caller) {
    const now = this.now();
    const c = this.calls.get(caller);
    if (!c || now - c.since > SERVER_LIMITS.window) {
      if (this.calls.size > 5000) this.calls.clear();
      this.calls.set(caller, { since: now, n: 1 });
      return false;
    }
    return ++c.n > SERVER_LIMITS.perCaller;
  }

  /** `address` tells callers apart. Only a keyed hash of it is kept, for the wrong tries. */
  async handle(request, address = "") {
    await this.ready;
    const caller = await this.#sign("caller", address);
    const route = `${request.method} ${new URL(request.url).pathname.replace(/^.*\/api\//, "")}`;
    // A browser always says where a request comes from. Only this desk's own pages may ask:
    // the family site reaches the desk through its action bridge, which runs on this origin.
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin) return json({ error: "Ask this desk through its agent or its action bridge." }, 403);
    if (this.#tooMany(caller)) return json({ error: "Too many questions from one place. Wait ten minutes, or come to the desk." }, 429);
    this.#refresh();

    let body = {};
    if (request.method === "POST") {
      const text = await request.text();
      if (text.length > SERVER_LIMITS.body) return json({ error: "That is too long." }, 413);
      try { body = JSON.parse(text || "{}"); } catch { return json({ error: "That is not JSON." }, 400); }
      if (!body || typeof body !== "object") return json({ error: "That is not an object." }, 400);
    }

    switch (route) {
      case "POST search": {
        const found = this.register.search(body.description);
        if (found.ref) found.ref = await this.#pass(found.ref);
        return json(found);
      }
      case "POST questions": {
        const questions = this.register.questions(await this.#open(body.ref), caller);
        return json(questions ? { ok: true, questions } : { ok: false, reason: "This desk has no more questions for that reference. Please come in person with an ID." });
      }
      case "POST claim": {
        const result = this.register.claim(await this.#open(body.ref), Array.isArray(body.answers) ? body.answers : [], caller);
        if (!result.ok) await this.store?.put("failed", [...this.register.failed]);
        return json(result);
      }
    }

    if (["GET register", "POST register", "POST reunited"].includes(route)) {
      if (this.pin && request.headers.get("x-desk-pin") !== this.pin) return json({ error: "Volunteers only. Type the desk's PIN.", pin: true }, 401);
      if (route === "GET register") return json({ people: this.register.records.filter((r) => !r.reunited).map(({ ref, seen, minutesAgo, heldBack }) => ({ ref, seen, minutesAgo, heldBack })), demo: !this.pin });
      if (route === "POST register") return this.#note(body);
      const record = this.added.find((r) => r.ref === body.ref);
      if (!record) return json({ ok: false, reason: "Only people added on this page can be closed in the demo." });
      record.reunited = true;
      await this.store?.put("added", this.added);
      this.#refresh();
      return json({ ok: true });
    }
    return json({ error: "Not found." }, 404);
  }

  async #note(body) {
    const checked = cleanDescription(body.seen);
    if (!checked.ok) return json({ ok: false, reason: checked.reason });
    const heldBack = heldBackFrom(body.heldBack);
    if (!heldBack) return json({ ok: false, field: "heldBack", reason: "Choose two questions to hold back, with their answers." });
    if (!this.pin && this.added.length >= SERVER_LIMITS.demoMost) this.added.shift();
    const { minutesAgo, ...seen } = checked.description;
    const record = { ref: `${this.desk.code}-${this.start.length + this.added.length + 1}-${Math.floor(this.now() / 1000) % 10000}`, seen, heldBack, at: this.now() };
    this.added.push(record);
    await this.store?.put("added", this.added);
    this.#refresh();
    return json({ ok: true, ref: record.ref });
  }
}
