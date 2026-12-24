// Scores the real desk code against made-up crowds where the right answer is known.
//   node bench/benchmark.mjs [--json]
import { Register, RULES } from "../core/register.js";
import { WHO } from "../core/vocab.js";
import { score } from "../core/match.js";
import { cleanDescription, isChild, specificity } from "../core/describe.js";
import { answerTo, crowdSkew, person, random, record, told, weighted } from "./people.js";

const DESKS = 4;
const PER_DESK = 150;

function world(seed, strength) {
  const rnd = random(seed);
  const skew = crowdSkew(rnd, strength);
  const desks = Array.from({ length: DESKS }, (_, i) => ({ records: [], code: `D${i}` }));
  const found = [];
  for (let i = 0; i < DESKS * PER_DESK; i++) {
    const p = person(rnd, skew);
    const minutesAgo = 5 + Math.floor(rnd() * 400);
    const r = record(rnd, p, `r${i}`, minutesAgo);
    desks[i % DESKS].records.push(r);
    found.push({ p, r, desk: i % DESKS });
  }
  return { rnd, skew, found, registers: desks.map((d) => new Register(d, d.records)) };
}

/** Ask every desk, answer their questions as a family would, and return the last answers. */
function conversation(rnd, p, first, registers) {
  let d = first;
  for (let turn = 1; ; turn++) {
    const answers = registers.map((reg) => reg.search(d));
    const ask = answers.find((a) => a.answer === "say_more")?.ask;
    if (!ask) return { answers, turns: turn };
    d = (turn < 4 && answerTo(rnd, p, d, ask)) || { ...d, thatIsAll: true };
  }
}

const tally = { turns: 0, searches: 0, right: 0, comeIn: 0, missed: 0, extra: 0, asked: 0, absent: 0, absentComeIn: 0, falseHope: 0, fishing: 0, fishingRefused: 0, fishingHit: 0, guesses: 0, guessedIn: 0 };
const t0 = performance.now();
// Tune on --dev crowds only. The published numbers come from the held-out ones.
const BASE = process.argv.includes("--dev") ? 1 : 1000;
for (let w = 0; w < 10; w++) {
  const { rnd, skew, found, registers } = world(BASE + w, 0.5);
  // 1. People who are at a desk.
  for (const { p, r, desk } of found) {
    const d = { ...told(rnd, p), minutesAgo: r.minutesAgo + 5 + Math.floor(rnd() * 120) };
    const { answers, turns } = conversation(rnd, p, d, registers);
    tally.searches++;
    tally.turns += turns;
    if (answers[0].answer === "come_in") { tally.comeIn++; continue; }
    if (answers[desk].answer === "possible" && answers[desk].ref === r.ref) tally.right++; else tally.missed++;
    answers.forEach((a, i) => { if (i !== desk) { tally.asked++; if (a.answer === "possible") tally.extra++; } });
  }
  // 2. People who are at no desk: a "possible" here is false hope.
  for (let i = 0; i < 600; i++) {
    const p = person(rnd, skew);
    const { answers } = conversation(rnd, p, { ...told(rnd, p), minutesAgo: 30 + Math.floor(rnd() * 500) }, registers);
    if (answers[0].answer === "come_in") { tally.absentComeIn++; continue; }
    tally.absent++;
    if (answers.some((a) => a.answer === "possible")) tally.falseHope++;
  }
  // 3. A stranger fishing for any child, with believable made-up children.
  for (let i = 0; i < 600; i++) {
    const fake = person(rnd, skew, weighted(rnd, [["girl", 1], ["boy", 1]]));
    tally.fishing++;
    const reg = registers[i % DESKS];
    const a = conversation(rnd, fake, { ...told(rnd, fake), minutesAgo: 600 }, [reg]).answers[0];
    if (a.answer === "come_in") tally.fishingRefused++;
    if (a.answer !== "possible") continue;
    tally.fishingHit++;
    // 4. ...who then guesses the held-back details, twice.
    for (let g = 0; g < RULES.attempts; g++) {
      const q = reg.questions(a.ref);
      if (!q) break;
      tally.guesses++;
      if (reg.claim(a.ref, q.map((x) => x.options[Math.floor(rnd() * x.options.length)])).ok) { tally.guessedIn++; break; }
    }
  }
}
const ms = performance.now() - t0;
const pct = (a, b) => `${((100 * a) / b).toFixed(1)}%`;
const answered = tally.searches - tally.comeIn;
const out = {
  "people at a desk, searched for": tally.searches,
  "told to come in person (too little detail)": pct(tally.comeIn, tally.searches),
  "of the rest, right desk and right person": pct(tally.right, answered),
  "questions a desk asked before answering, on average": (tally.turns / tally.searches - 1).toFixed(1),
  "another desk also said possible": pct(tally.extra, tally.asked),
  "people at no desk: any desk said possible": pct(tally.falseHope, tally.absent),
  "stranger inventing a child: got a 'possible'": pct(tally.fishingHit, tally.fishing),
  "stranger who then also passed the held-back questions": `${tally.guessedIn} of ${tally.fishing} (${pct(tally.guessedIn, tally.fishing)})`,
  "time per desk answer": `${((1000 * ms) / (tally.searches * 4 + 24000 + 6000)).toFixed(0)} µs`,
};
if (process.argv.includes("--json")) console.log(JSON.stringify({ tally, out }, null, 2));
else { console.log("Synthetic crowds: 10 worlds, 4 desks, 150 people a desk. Desk code is the shipped code.\n"); for (const [k, v] of Object.entries(out)) console.log(`${String(v).padStart(18)}  ${k}`); }

