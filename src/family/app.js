// The family's page: the tap form, the drawing, the desks' lamps and answers.
import { DESKS } from "./desks.js";
import { DeskLine } from "./desk-line.js";
import { EXAMPLES } from "./examples.js";
import { Scene } from "./scene.js";
import { Search, WATCH_EVERY } from "./search.js";
import { inWords } from "./core/describe.js";
import { Picker } from "./ui/picker.js";
import { escapeHtml } from "./ui/labels.js";
import { getLanguage, setLanguage, t, word } from "./ui/strings.js";

const $ = (id) => document.getElementById(id);
const still = matchMedia("(prefers-reduced-motion: reduce)");
const FIELD_QUESTION = { garment: "What were they wearing?", colour: "What colour was it?", language: "Which language do they speak?", age: "About how old are they?", things: "Were they carrying or wearing anything?", hair: "How is their hair?", headwear: "Was there anything on their head?", marks: "Is there anything people notice about them?" };
const own = (desk) => (getLanguage() === "hi" ? { ...desk, ...desk.hi } : desk);
const SAYS = { possible: "Someone here may fit.", no: "Nobody like this here yet.", say_more: "Cannot say yet. One more detail would help.", come_in: "This fits too many people to answer from afar. Please go there in person.", cannot_read: "This desk could not read the description.", down: "This desk did not answer. The others are not affected." };

export class App {
  static search = new Search(DESKS.map((desk) => new DeskLine(desk)));
  static agreed = false;
  static example = null;

  static start() {
    App.picker = new Picker($("picker"), { onChange: (value) => { App.stopDressing(); App.search.describe(value); } });
    App.search.addEventListener("change", (e) => App.draw(e.detail));
    $("ask").addEventListener("click", () => App.pressAsk());
    $("example-list").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) App.play(b.dataset.id); });
    $("answers").addEventListener("click", (e) => App.answerClick(e));
    $("run-test").addEventListener("click", () => App.runTest());
    $("language").addEventListener("click", () => App.switchLanguage());
    if (localStorage.getItem("diya-language") === "hi") App.switchLanguage();
    App.words();
    App.draw("description");
  }

  /** Put the page's fixed words in the chosen language. */
  static words() {
    for (const el of document.querySelectorAll("[data-t]")) {
      el.dataset.t ||= el.textContent;
      el.textContent = t(el.dataset.t);
    }
    $("example-list").innerHTML = EXAMPLES.map((e) => `<button type="button" data-id="${e.id}" aria-pressed="${App.example?.id === e.id}"><b lang="${e.lang}">${e.language}</b><span>${t(e.who)}</span></button>`).join("");
    $("desk-links").innerHTML = DESKS.map(own).map((d) => `<a href="${d.url}">${escapeHtml(d.name)}</a>`).join("");
    App.scene = new Scene($("river"), DESKS.map(own));
    App.showHeard();
  }

  static switchLanguage() {
    const next = getLanguage() === "hi" ? "en" : "hi";
    setLanguage(next);
    localStorage.setItem("diya-language", next);
    document.documentElement.lang = next;
    $("language").textContent = next === "hi" ? "English" : "हिन्दी";
    $("language").lang = next === "hi" ? "en" : "hi";
    App.words();
    App.picker.render();
    App.draw("language");
  }

  static draw(what) {
    const { search } = App;
    if (what === "description") {
      if (JSON.stringify(App.picker.value) !== JSON.stringify(search.description)) App.picker.show(search.description);
      if (search.answers.size && !search.asking) { search.answers.clear(); search.askedAt = null; }
    }
    App.scene.draw(search);
    $("caption").textContent = search.description.who ? inWords(search.description, { t, word }) : t("The person appears here as you describe them.");
    $("narrow").textContent = App.narrowing();
    const button = $("ask");
    button.disabled = !search.description.who || search.asking;
    button.textContent = search.asking ? t("Asking…") : t(search.askedAt ? "Ask again" : "Ask {n} help desks", { n: DESKS.length });
    App.drawAnswers(what);
  }

  /** How far the description narrows a crowd down. The shares behind it are estimates, so it stops at 1 in 100,000. */
  static narrowing() {
    if (!App.search.description.who) return t("Start with who it is");
    const n = 2 ** App.search.bits();
    const say = (x) => x.toLocaleString(getLanguage() === "hi" ? "en-IN" : "en-US");
    if (n > 100_000) return t("Fits roughly 1 person in {n} or fewer", { n: say(100_000) });
    return t("Fits roughly 1 person in {n}. More details help.", { n: say(n < 20 ? Math.max(1, Math.round(n)) : Number(n.toPrecision(1))) });
  }

  static headline() {
    const { search } = App;
    if (!search.answers.size && !search.asking) return [t("Who did you lose in the crowd?"), t("Describe them. {n} help desks each look in their own register and say only “possible” or “no”. Nobody gets a list of lost people.", { n: DESKS.length })];
    if (search.slips.size) {
      const [id] = [...search.slips.keys()];
      return [t("Go to {desk} now", { desk: App.desk(id).name }), t("Show the slip below. A volunteer will check your ID.")];
    }
    const by = (k) => DESKS.filter((d) => search.answers.get(d.id)?.answer === k);
    const waitingFor = DESKS.length - search.answers.size;
    const took = waitingFor ? t("Still waiting for {n} more.", { n: waitingFor }) : t("{n} desks answered in {s} seconds.", { n: DESKS.length - by("down").length, s: search.tookMs < 100 ? t("under 0.1") : (search.tookMs / 1000).toFixed(1) });
    // Good news does not wait for a desk that is slow or down.
    const possible = by("possible");
    if (possible.length) return [possible.length === 1 ? t("{desk} may have someone who fits", { desk: own(possible[0]).name }) : t("{n} desks may have someone who fits", { n: possible.length }), took];
    if (waitingFor) return [t("Asking {n} help desks", { n: DESKS.length }), t("Each one is looking in its own register.")];
    if (by("say_more").length) return [t("One more detail could settle it"), t(FIELD_QUESTION[search.wanted()] ?? "Add anything else you remember.")];
    if (by("come_in").length) return [t("Please go to a desk in person"), t("This description fits too many people to answer from afar.")];
    if (by("no").length) return [t("Not at these desks yet"), t("People are brought in all day, so this page keeps asking. You can put it in your pocket and walk to the nearest desk.")];
    return [t("No desk could be reached"), t("Check your connection and ask again. In danger, call 112.")];
  }

  static desk(id) { return own(DESKS.find((d) => d.id === id)); }

  static drawAnswers(what) {
    const { search } = App;
    const [head, lead] = App.headline();
    if ($("headline").textContent !== head) $("headline").textContent = head;
    $("lead").textContent = lead;
    const box = $("answers");
    box.hidden = !search.answers.size && !search.asking;
    // Once a desk says "possible", the next step is that desk, not asking again.
    $("bar").hidden = !search.asking && [...search.answers.values()].some((a) => a.answer === "possible");
    if (box.hidden) { App.picker.ask(null); return; }
    const wanted = search.asking ? null : search.wanted();
    box.innerHTML = `${[...search.slips].map(([id, s]) => App.slip(App.desk(id), s)).join("")}<ul class="desks">${App.inOrder().map((d) => App.deskRow(own(d))).join("")}</ul>
      ${wanted ? `<p class="next"><button type="button" class="quiet" data-do="show">${t("Show me where to add it")}</button> <button type="button" class="link" data-do="nothing-more">${t("That is all we know")}</button></p>` : ""}
      ${search.timer ? `<p class="watch"><i></i>${t("Asking again every {s} seconds while this page is open.", { s: WATCH_EVERY / 1000 })} <button type="button" class="link" data-do="stop">${t("Stop")}</button></p>` : ""}`;
    if (what === "answered") App.picker.ask(wanted);
    if (what === "proved" && search.slips.size) App.top();
  }

  /** The desk worth going to comes first. */
  static inOrder() {
    const rank = (d) => ["possible", "say_more", "come_in"].indexOf(App.search.answers.get(d.id)?.answer) + 1 || 9;
    return [...DESKS].sort((a, b) => rank(a) - rank(b));
  }

  static deskRow(desk) {
    const a = App.search.answers.get(desk.id);
    const state = a?.answer ?? "asking";
    const slip = App.search.slips.has(desk.id);
    return `<li data-state="${state}"${a?.fresh ? " data-fresh" : ""}><i aria-hidden="true"></i><div><h3>${escapeHtml(desk.name)}</h3><p>${a ? t(SAYS[state] ?? "") : t("Looking in its register…")}</p>
      ${state === "possible" ? `<p class="where">${escapeHtml(desk.where)}</p>` : ""}${a?.note ? `<p class="note">${escapeHtml(a.note)}</p>` : ""}
      ${state === "possible" && !slip ? `<button type="button" class="go" data-do="prove" data-id="${desk.id}">${t("Answer their two questions")}</button>` : ""}</div></li>`;
  }

  static slip(desk, s) {
    return `<article class="slip"><p>${t("Show this at")} <b>${escapeHtml(desk.name)}</b></p><p class="code">${escapeHtml(s.slip)}</p><p>${escapeHtml(desk.where)}</p><p>${t("Bring:")} ${escapeHtml(desk.bring.join(". "))}.</p><p><a href="${desk.url}">${t("Open this desk's page")}</a></p></article>`;
  }

  static answerClick(event) {
    const button = event.target.closest("[data-do]");
    if (!button) return;
    const { search } = App;
    const act = button.dataset.do;
    if (act === "prove") search.prove(button.dataset.id);
    else if (act === "stop") search.stopWatching();
    else if (act === "show") App.picker.ask(search.wanted())?.scrollIntoView({ block: "center" });
    else if (act === "nothing-more") { search.nothingMore = true; App.askNow(); }
  }

  /** The person dresses, one spoken detail at a time. */
  static play(id) {
    App.stopDressing();
    App.example = EXAMPLES.find((e) => e.id === id);
    App.search.clear();
    App.words();
    const { minutesAgo, ...d } = App.example.description;
    const steps = [];
    for (const [k, v] of Object.entries(d)) {
      if (k === "things") v.forEach((_, i) => steps.push({ things: v.slice(0, i + 1) }));
      else if (k === "colour" || k === "headwearColour") Object.assign(steps.at(-1), { [k]: v });
      else steps.push({ [k]: v });
    }
    let sofar = {};
    const next = () => {
      sofar = { ...sofar, ...steps.shift() };
      if (!steps.length) sofar.minutesAgo = minutesAgo;
      App.search.describe(sofar);
      App.dressing = steps.length ? setTimeout(next, 330) : null;
    };
    if (still.matches) App.search.describe(App.example.description); else next();
  }

  static stopDressing() {
    clearTimeout(App.dressing);
    App.dressing = null;
  }

  static showHeard() {
    const e = App.example;
    $("heard").hidden = !e;
    if (e) $("heard").innerHTML = `<blockquote lang="${e.lang}">${e.said}</blockquote><p>${escapeHtml(e.english)}</p><p class="fine">${t("Recorded example. No AI is running: the description was saved with it.")}</p>`;
  }

  static top() {
    $("headline").focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }

  static async pressAsk() {
    if (App.dressing) { App.stopDressing(); App.search.describe(App.example.description); }
    if (App.agreed || await App.consent()) await App.askNow();
  }

  /** After the visitor has agreed. The assistant's own request comes here too. */
  static async askNow({ fromChat = false } = {}) {
    App.agreed = true;
    if (!fromChat) App.top();
    const result = await App.search.ask();
    const answers = [...App.search.answers.values()].map((a) => a.answer);
    if (result.ok && !answers.includes("possible") && answers.includes("no")) App.search.watch();
    return result;
  }

  /** Show the exact message and who gets it. Nothing has left the page before this. */
  static consent() {
    const { search } = App;
    const dialog = document.createElement("dialog");
    dialog.className = "sheet-dialog";
    dialog.setAttribute("aria-labelledby", "consent-title");
    dialog.innerHTML = `<h2 id="consent-title" tabindex="-1" autofocus>${t("Send this to {n} help desks?", { n: DESKS.length })}</h2>
      <p class="send">${escapeHtml(inWords(search.message(), { t, word }))}</p>
      <ul>${DESKS.map(own).map((d) => `<li><b>${escapeHtml(d.name)}</b><code>${escapeHtml(new URL(d.url).host)}</code></li>`).join("")}</ul>
      <p>${t("No name, photo or phone number is sent. If nobody fits yet, the page asks again every {s} seconds. If you add a detail, the same desks get it too. This ends when you close the page.", { s: WATCH_EVERY / 1000 })}</p>
      <details><summary>${t("The exact message")}</summary><pre></pre></details>
      <div class="actions"><button type="button" class="go" value="yes">${t("Send and ask")}</button><button type="button" class="quiet" value="no">${t("Don't send")}</button></div>`;
    dialog.querySelector("pre").textContent = JSON.stringify(search.message(), null, 2);
    document.body.append(dialog);
    return new Promise((resolve) => {
      dialog.addEventListener("click", (e) => { if (e.target.value) dialog.close(e.target.value); });
      dialog.addEventListener("close", () => { dialog.remove(); resolve(dialog.returnValue === "yes"); });
      dialog.showModal();
    });
  }

  static async runTest() {
    const button = $("run-test");
    const out = $("test-result");
    button.disabled = true;
    out.innerHTML = `<p>${t("Running…")}</p>`;
    await new Promise((r) => setTimeout(r, 30));
    const { runWorlds } = await import("./bench/worlds.js");
    const seed = 1 + Math.floor(Math.random() * 1e6);
    const r = runWorlds({ seeds: [seed, seed + 1], desks: 4, perDesk: 100, families: 200 });
    const pc = (x) => `${(100 * x).toFixed(1)}%`;
    out.innerHTML = `<dl><div><dt>${pc(r.found)}</dt><dd>${t("were found at the desk that had them")}</dd></div><div><dt>${pc(r.falseHope)}</dt><dd>${t("were told “possible” when the person was at no desk")}</dd></div><div><dt>${r.strangersThrough} / ${r.strangers}</dt><dd>${t("strangers who made up a child also guessed the held-back answers")}</dd></div></dl>
      <p class="fine">${t("Made-up people, seed {seed}, {s} seconds on this device. New people every time you press it. {c} said too little and were told to come in person: they are not in the first number.", { c: pc(r.comeIn), seed, s: (r.ms / 1000).toFixed(1) })}</p>`;
    button.disabled = false;
  }
}

App.start();
