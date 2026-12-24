// Runs the real desk code against made-up crowds where the right answer is known.
// The command line (benchmark.mjs) and the page's own test button both use this.
import { Register, RULES } from "../core/register.js";
import { answerTo, crowdSkew, person, random, record, told, weighted } from "./people.js";

function world(seed, strength, DESKS, PER_DESK) {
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

export function runWorlds({ seeds, desks = 4, perDesk = 150, families = null }) {
  const tally = { turns: 0, searches: 0, right: 0, comeIn: 0, missed: 0, extra: 0, asked: 0, absent: 0, absentComeIn: 0, falseHope: 0, fishing: 0, fishingRefused: 0, fishingHit: 0, guesses: 0, guessedIn: 0 };
  const began = performance.now();
  for (const seed of seeds) {
    const { rnd, skew, found, registers } = world(seed, 0.5, desks, perDesk);
    // 1. People who are at a desk.
    for (const { p, r, desk } of families ? found.slice(0, families) : found) {
      const d = { ...told(rnd, p), minutesAgo: r.minutesAgo + 5 + Math.floor(rnd() * 120) };
      const { answers, turns } = conversation(rnd, p, d, registers);
      tally.searches++;
      tally.turns += turns;
      if (answers[0].answer === "come_in") { tally.comeIn++; continue; }
      if (answers[desk].answer === "possible" && answers[desk].ref === r.ref) tally.right++; else tally.missed++;
      answers.forEach((a, i) => { if (i !== desk) { tally.asked++; if (a.answer === "possible") tally.extra++; } });
    }
    // 2. People who are at no desk: a "possible" here is false hope.
    for (let i = 0; i < (families ?? 600); i++) {
      const p = person(rnd, skew);
      const { answers } = conversation(rnd, p, { ...told(rnd, p), minutesAgo: 30 + Math.floor(rnd() * 500) }, registers);
      if (answers[0].answer === "come_in") { tally.absentComeIn++; continue; }
      tally.absent++;
      if (answers.some((a) => a.answer === "possible")) tally.falseHope++;
    }
    // 3. A stranger fishing for any child, with believable made-up children.
    for (let i = 0; i < (families ?? 600); i++) {
      const fake = person(rnd, skew, weighted(rnd, [["girl", 1], ["boy", 1]]));
      tally.fishing++;
      const reg = registers[i % desks];
      const a = conversation(rnd, fake, { ...told(rnd, fake), minutesAgo: 600 }, [reg]).answers[0];
      if (a.answer === "come_in") tally.fishingRefused++;
      if (a.answer !== "possible") continue;
      tally.fishingHit++;
      // 4. ...who then guesses the held-back details, twice.
      for (let g = 0; g < RULES.attempts; g++) {
        const q = reg.questions(a.ref, i);
        if (!q) break;
        tally.guesses++;
        if (reg.claim(a.ref, q.map((x) => x.options[Math.floor(rnd() * x.options.length)]), i).ok) { tally.guessedIn++; break; }
      }
    }
  }
  return {
    tally,
    ms: performance.now() - began,
    found: tally.right / (tally.searches - tally.comeIn),
    comeIn: tally.comeIn / tally.searches,
    falseHope: tally.falseHope / tally.absent,
    strangers: tally.fishing,
    strangersThrough: tally.guessedIn,
  };
}
