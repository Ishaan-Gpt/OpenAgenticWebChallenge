// Opens the real pages in Chromium and goes through what a family and a volunteer do.
// Needs `npm start` running and Playwright installed.   node tests/e2e.mjs [folder for screenshots]
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const shots = process.argv[2];
const FAMILY = "http://127.0.0.1:8080/";
const GATE = "http://localhost:8084/";

const browser = await chromium.launch();
const problems = [];
async function open(url, options) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  page.on("pageerror", (e) => problems.push(`${url} ${e.message}`));
  page.on("console", (m) => m.type() === "error" && problems.push(`${url} ${m.text()}`));
  await page.goto(url);
  await page.waitForSelector("#picker button");
  return page;
}
const shot = async (page, name, full = false) => { if (shots) { await page.waitForTimeout(700); await page.screenshot({ path: `${shots}/${name}.png`, fullPage: full }); } };
const head = (page, text) => page.waitForFunction((t) => document.querySelector("#headline").textContent.includes(t), text, { timeout: 40_000 });
const step = (text) => console.log(`ok  ${text}`);
const desktop = { viewport: { width: 1440, height: 900 } };

// 1. A family with no AI key: a recorded description, one agreement, one lamp, two questions, a slip.
const family = await open(FAMILY, desktop);
const sent = [];
family.on("request", (r) => { if (r.url().startsWith("http://localhost")) sent.push(r.url()); });
await family.click('[data-id="granddaughter"]');
await family.waitForFunction(() => document.querySelector("#caption").textContent.includes("balloon"));
await shot(family, "described");
await family.click("#ask");
await shot(family, "agreement");
assert.deepEqual(sent, [], "nothing reaches a desk before the visitor agrees");
await family.click('dialog button[value="no"]');
assert.deepEqual(sent, []);
await family.click("#ask");
await family.click('dialog button[value="yes"]');
await head(family, "River Clinic may have someone");
await shot(family, "possible");
assert.equal(await family.locator('.post[data-state="possible"]').count(), 1);
step("one desk of four says possible, and nothing was sent before the visitor agreed");

const [desk] = await Promise.all([family.waitForEvent("popup"), family.click('[data-do="prove"]')]);
await desk.waitForSelector("form");
assert.ok(desk.url().startsWith("http://localhost:8082/"));
await shot(desk, "questions");
await desk.check('input[value="Watch"]');
await desk.check('input[value="Bare feet"]');
await desk.click(".go");
await desk.waitForSelector(".problem");
await desk.check('input[value="Black thread"]');
await desk.check('input[value="Bare feet"]');
await desk.click(".go");
await family.waitForSelector(".slip .code");
await shot(family, "slip");
assert.match(await family.textContent(".slip .code"), /^RIVER-[A-Z0-9]{5}$/);
step("the desk's own window asks two questions, refuses one wrong set, then gives a slip");

// 2. Nobody has her yet. A volunteer notes her at another desk, and the waiting page lights up by itself.
const waiting = await open(FAMILY, desktop);
await waiting.click('[data-id="mother"]');
await waiting.waitForFunction(() => document.querySelector("#caption").textContent.includes("Marathi"));
await waiting.click("#ask");
await waiting.click('dialog button[value="yes"]');
await head(waiting, "Not at these desks yet");
await shot(waiting, "not-yet");
const volunteer = await open(GATE, desktop);
await volunteer.click("#example");
await shot(volunteer, "volunteer");
await volunteer.click("#save");
await volunteer.click('dialog button[value="yes"]');
await volunteer.waitForSelector("li.new");
await shot(volunteer, "volunteer-saved", true);
const began = Date.now();
await head(waiting, "North Gate Post may have someone");
await shot(waiting, "lights-up");
step(`a woman noted at North Gate reaches the waiting family by itself, ${((Date.now() - began) / 1000).toFixed(0)} s later`);

// 3. Phones.
const phone = await open(FAMILY, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await shot(phone, "phone");
await phone.click('[data-id="father"]');
await phone.waitForFunction(() => document.querySelector("#caption").textContent.includes("stick"));
await phone.click("#ask");
await phone.click('dialog button[value="yes"]');
await head(phone, "Station Road");
await shot(phone, "phone-possible");
for (const page of [phone, await open(GATE, { viewport: { width: 390, height: 844 } })]) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways scrolling");
  await shot(page, page === phone ? "phone-end" : "phone-desk");
}
step("the same on a phone, with no sideways scrolling");

// 4. The page's own test.
await family.click("#run-test");
await family.waitForSelector("#test-result dl", { timeout: 60_000 });
await shot(family, "self-test");
step(`the page's own test runs: ${(await family.textContent("#test-result dl div")).trim()}`);

await browser.close();
assert.deepEqual(problems, []);
step("no errors in any page");
