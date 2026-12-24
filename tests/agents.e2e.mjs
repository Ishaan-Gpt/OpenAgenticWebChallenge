// Drives the assistants through the real runtime, with this script playing the AI model's
// part. It checks everything but the model's own judgement: tools, agreement, the bridge,
// and one site's agent asking another site's agent. Needs `npm start` running.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const shots = process.argv[2];

const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const seen = [];
let script = [];
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
await page.route("https://api.otari.ai/**", async (route) => {
  const request = route.request();
  if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
  if (!request.url().includes("chat/completions")) return route.fulfill({ status: 200, headers: cors, contentType: "application/json", body: JSON.stringify({ data: [{ id: "alibaba/qwen3.8-flash" }] }) });
  const body = request.postDataJSON();
  const system = body.messages.find((m) => m.role === "system")?.content ?? "";
  const last = body.messages.at(-1);
  seen.push({ agent: /You are the (assistant on Diya|assistant of [\w ]+|register clerk of [\w ]+)/.exec(system)?.[1], tools: (body.tools ?? []).map((t) => t.function.name), last });
  const step = script.shift() ?? { text: "The script ran out." };
  const delta = step.tool ? { tool_calls: [{ index: 0, id: `call_${seen.length}`, type: "function", function: { name: step.tool, arguments: JSON.stringify(step.args ?? {}) } }] } : { content: step.text };
  const chunk = (d, finish = null) => `data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", choices: [{ index: 0, delta: d, finish_reason: finish }] })}\n\n`;
  await route.fulfill({ status: 200, headers: { ...cors, "content-type": "text/event-stream" }, body: `${chunk({ role: "assistant", ...delta })}${chunk({}, step.tool ? "tool_calls" : "stop")}data: [DONE]\n\n` });
});
await page.goto("http://127.0.0.1:8080/");
await page.waitForSelector("#ns-key");
await page.fill("#ns-key", "test-key-that-opens-nothing");
await page.getByRole("button", { name: "Save and start" }).click();
await page.waitForFunction(() => !document.querySelector("#ns-send, .ns-send button")?.disabled);
const say = async (text) => { await page.fill("#ns-input", text); await page.press("#ns-input", "Enter"); };
const step = (text) => console.log(`ok  ${text}`);

// 1. Telugu in, codes out, one agreement, four desks.
const girl = { who: "girl", age: 6, garment: "frock", colour: "red", hair: "two_plaits", things: ["anklets", "balloon"], language: "telugu" };
script = [{ tool: "website_set_description", args: girl }, { tool: "website_ask_desks" }, { text: "River Clinic లో ఒక పాప ఉండవచ్చు." }];
await say("నా మనవరాలు కనిపించడం లేదు. ఆరేళ్ల పాప, ఎర్ర గౌను, రెండు జడలు, కాళ్లకు పట్టీలు, చేతిలో బెలూన్.");
await page.waitForSelector(".sheet-dialog");
assert.match(await page.textContent(".sheet-dialog .send"), /girl, about 6, red frock/);
if (shots) await page.screenshot({ path: `${shots}/agent-asks.png` });
await page.click('.sheet-dialog button[value="yes"]');
await page.waitForFunction(() => document.querySelector("#ns-msgs").textContent.includes("River Clinic లో"));
const told = JSON.stringify(seen.at(-1).last);
assert.match(told, /possible/);
assert.ok(seen[0].tools.includes("river_clinic_desk"));
step("a Telugu message fills in the description, and the desks are asked only after the visitor agrees");

// 2. Diya's agent asks River Clinic's agent, which looks in its own register.
script = [
  { tool: "river_clinic_desk", args: { request: "How do you look after small children? Is a girl of 6 in a red frock with two plaits there?" } },
  { tool: "register_clerk", args: { request: "girl, 6, red frock, two plaits, anklets, balloon, speaks Telugu" } },
  { tool: "website_search_register", args: girl },
  { text: "possible" },
  { tool: "website_get_desk_facts" },
  { text: "Someone may fit. A nurse checks every child." },
  { text: "River Clinic says a nurse checks every child." },
];
seen.length = 0;
await say("Ask River Clinic how they look after small children.");
await page.waitForSelector(".ns-consent-actions button");
assert.equal(seen.length, 1, "nothing goes to the other agent before the visitor agrees");
if (shots) { await page.locator(".ns-consent").last().scrollIntoViewIfNeeded(); await page.screenshot({ path: `${shots}/agent-consent.png` }); }
await page.locator('.ns-consent [data-d="allow"]').last().click();
await page.waitForFunction(() => document.querySelector("#ns-msgs").textContent.includes("says a nurse checks every child"));
assert.deepEqual([...new Set(seen.map((s) => s.agent))], ["assistant on Diya", "assistant of River Clinic", "register clerk of River Clinic"]);
const clerk = seen.filter((s) => s.agent?.startsWith("register clerk"));
assert.match(JSON.stringify(clerk.at(-1).last), /possible/);
assert.ok(!seen.some((s) => s.agent !== "assistant on Diya" && s.tools.some((t) => /set_description|ask_desks/.test(t))), "another site's agent never gets this page's tools");
step(`one agent asked another site's agents: ${[...new Set(seen.map((s) => s.agent))].join(" > ")}`);
if (shots) { await page.waitForTimeout(400); await page.screenshot({ path: `${shots}/agent-done.png` }); }

// 3. No means no.
script = [{ tool: "north_gate_desk", args: { request: "When do you open?" } }, { text: "You said no, so I did not ask them." }];
seen.length = 0;
await say("Ask North Gate when they open.");
await page.waitForFunction(() => document.querySelectorAll('.ns-consent [data-d="decline"]').length > 0);
await page.locator('.ns-consent [data-d="decline"]').last().click();
await page.waitForFunction(() => document.querySelector("#ns-msgs").textContent.includes("did not ask them"));
assert.ok(seen.every((s) => s.agent === "assistant on Diya"));
step("a visitor's no stops the call");
await browser.close();
