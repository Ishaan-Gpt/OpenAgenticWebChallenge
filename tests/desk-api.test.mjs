import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DeskApi } from "../server/desk-api.js";
import { startingRecords } from "../server/records.js";
import { EXAMPLES } from "../src/family/examples.js";

const DESKS = readdirSync("desks").filter((f) => !f.startsWith("sites.")).map((f) => JSON.parse(readFileSync(`desks/${f}`, "utf8")));
const open = (desk, extra = {}) => new DeskApi({ desk, records: startingRecords(desk), ...extra });
const call = async (api, method, route, body, headers = {}, caller = "a") => {
  const r = await api.handle(new Request(`https://desk.example/api/${route}`, { method, headers, body: body && JSON.stringify(body) }), caller);
  return { status: r.status, ...(await r.json()) };
};

test("each recorded family gets the answer the page promises", async () => {
  for (const example of EXAMPLES) {
    for (const desk of DESKS) {
      const got = await call(open(desk), "POST", "search", { description: example.description });
      assert.equal(got.answer, desk.id === example.foundAt ? "possible" : "no", `${example.id} at ${desk.id}`);
    }
  }
});

test("a person noted at a desk is found by the family's next question", async () => {
  const gate = open(DESKS.find((d) => d.id === "north-gate"));
  const { description } = EXAMPLES.find((e) => !e.foundAt);
  assert.equal((await call(gate, "POST", "search", { description })).answer, "no");
  const seen = { ...description, minutesAgo: undefined, place: "north_gate" };
  const heldBack = [{ id: "wrist", answer: "Red thread" }, { id: "calls", answer: "Mummy or Amma" }];
  assert.equal((await call(gate, "POST", "register", { seen, heldBack })).ok, true);
  const found = await call(gate, "POST", "search", { description });
  assert.equal(found.answer, "possible");
  assert.deepEqual(Object.keys(found).sort(), ["answer", "reason", "ref", "status"]);
  const { questions } = await call(gate, "POST", "questions", { ref: found.ref });
  assert.deepEqual(questions.map((q) => Object.keys(q).sort()), [["ask", "options"], ["ask", "options"]]);
  const claim = await call(gate, "POST", "claim", { ref: found.ref, answers: ["Red thread", "Mummy or Amma"] });
  assert.match(claim.slip, /^GATE-[A-Z0-9]{5}$/);
});

test("a wrong guess never says which answer was wrong, and tries run out for that caller only", async () => {
  const clinic = open(DESKS.find((d) => d.id === "river-clinic"));
  const { ref } = await call(clinic, "POST", "search", { description: EXAMPLES[0].description });
  const wrong = { ref, answers: ["Black thread", "White shoes"] };
  assert.equal((await call(clinic, "POST", "claim", wrong)).final, false);
  assert.equal((await call(clinic, "POST", "claim", wrong)).final, true);
  const right = { ref, answers: ["Black thread", "Bare feet"] };
  assert.equal((await call(clinic, "POST", "claim", right)).ok, false);
  assert.equal((await call(clinic, "POST", "claim", right, {}, "b")).ok, true);
});

test("a desk with a PIN keeps its register shut, and other sites cannot call it directly", async () => {
  const desk = DESKS[0];
  const api = open(desk, { pin: "4821" });
  assert.equal((await call(api, "GET", "register")).status, 401);
  assert.equal((await call(api, "GET", "register", undefined, { "x-desk-pin": "4821" })).status, 200);
  assert.equal((await call(api, "POST", "search", { description: { who: "girl" } }, { origin: "https://elsewhere.example" })).status, 403);
});

test("one caller cannot fish through the register", async () => {
  const api = open(DESKS[0]);
  let last;
  for (let i = 0; i < 121; i++) last = await call(api, "POST", "search", { description: { who: "girl" } });
  assert.equal(last.status, 429);
  assert.equal((await call(api, "POST", "search", { description: { who: "girl" } }, {}, "b")).status, 200);
});

test("only a caller who was told 'possible' can try the questions, and tries survive a restart", async () => {
  const desk = DESKS.find((d) => d.id === "river-clinic");
  const kept = new Map();
  const store = { get: async (k) => structuredClone(kept.get(k)), put: async (k, v) => void kept.set(k, structuredClone(v)) };
  let api = open(desk, { store });
  const answers = ["Black thread", "Bare feet"];
  assert.equal((await call(api, "POST", "claim", { ref: "RIVER-31", answers })).ok, false);
  const { ref } = await call(api, "POST", "search", { description: EXAMPLES[0].description });
  assert.equal((await call(api, "POST", "claim", { ref: ref.replace("31", "101"), answers })).ok, false);
  for (let i = 0; i < 2; i++) await call(api, "POST", "claim", { ref, answers: ["Watch", "Bare feet"] });
  api = open(desk, { store });
  assert.equal((await call(api, "POST", "claim", { ref, answers })).final, true);
  assert.equal((await call(api, "POST", "claim", { ref, answers }, {}, "b")).ok, true);
});

test("a right answer clears that family's earlier wrong try", async () => {
  const clinic = open(DESKS.find((d) => d.id === "river-clinic"));
  const { ref } = await call(clinic, "POST", "search", { description: EXAMPLES[0].description });
  for (let i = 0; i < 3; i++) {
    assert.equal((await call(clinic, "POST", "claim", { ref, answers: ["Watch", "Bare feet"] })).final, false);
    assert.equal((await call(clinic, "POST", "claim", { ref, answers: ["Black thread", "Bare feet"] })).ok, true);
  }
});
