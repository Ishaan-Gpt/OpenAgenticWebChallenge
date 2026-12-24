// Scores the real desk code against made-up crowds where the right answer is known.
//   node bench/benchmark.mjs [--json]
import { runWorlds } from "./worlds.js";

// Tune on --dev crowds only. The published numbers come from the held-out ones.
const first = process.argv.includes("--dev") ? 1 : 1000;
const { tally, ms } = runWorlds({ seeds: Array.from({ length: 10 }, (_, i) => first + i) });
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

