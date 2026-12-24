// A help desk's own page: volunteers note who they found, and see who is in their care.
import { deskApi } from "./desk-client.js";
import { cleanDescription, inWords } from "./core/describe.js";
import { HELD_BACK } from "./core/heldback.js";
import { figure } from "./ui/figure.js";
import { escapeHtml } from "./ui/labels.js";
import { Picker } from "./ui/picker.js";

const $ = (id) => document.getElementById(id);
const EXAMPLE = { seen: { who: "woman", age: 67, garment: "sari", colour: "green", hair: "bun", things: ["cloth_bag"], language: "marathi" }, heldBack: [{ id: "wrist", answer: "Red thread" }, { id: "calls", answer: "Mummy or Amma" }] };
const FOUND = { placed: "found near {x}" };
const ago = (m) => (m < 1 ? "just now" : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`);

export class App {
  static seen = {};
  static held = [{ id: "wrist", answer: "" }, { id: "feet", answer: "" }];
  static pin = sessionStorage.getItem("desk-pin") ?? "";

  static start() {
    App.picker = new Picker($("picker"), {
      skip: ["minutesAgo"],
      legends: { who: "Who did you find?", place: "Found near" },
      onChange: (value) => App.fill(value),
    });
    $("held").addEventListener("change", (e) => {
      const { slot, part } = e.target.dataset;
      App.held[slot][part] = e.target.value;
      if (part === "id") App.held[slot].answer = "";
      App.drawHeld();
    });
    $("example").addEventListener("click", () => { App.held = structuredClone(EXAMPLE.heldBack); App.fill(EXAMPLE.seen); });
    $("save").addEventListener("click", async () => { if (await App.confirmSave()) App.save(); });
    $("pin").addEventListener("submit", (e) => {
      e.preventDefault();
      App.pin = new FormData(e.target).get("pin");
      sessionStorage.setItem("desk-pin", App.pin);
      App.people();
    });
    $("people").addEventListener("click", async (e) => {
      const ref = e.target.dataset?.close;
      if (ref) { await deskApi("reunited", { ref }, App.pin); App.people(); }
    });
    App.fill({});
    App.people();
  }

  /** Put a description in the volunteers' form. Nothing is saved yet. */
  static fill(value, heldBack) {
    const checked = cleanDescription(value);
    if (!checked.ok && Object.keys(value).length) return { ok: false, field: checked.field, reason: checked.reason };
    App.seen = checked.ok ? checked.description : {};
    if (heldBack) App.held = heldBack;
    if (JSON.stringify(App.picker.value) !== JSON.stringify(App.seen)) App.picker.show(App.seen);
    $("drawing").innerHTML = figure(App.seen);
    $("words").textContent = App.seen.who ? inWords(App.seen, FOUND) : "The person appears here as you tap.";
    $("found-done").textContent = "";
    App.drawHeld();
    return { ok: true, form: App.state() };
  }

  static drawHeld() {
    $("held").innerHTML = App.held.map((h, i) => {
      const other = App.held[1 - i].id;
      const q = HELD_BACK.find((x) => x.id === h.id);
      return `<div><label><span class="sr">Question ${i + 1}</span><select data-slot="${i}" data-part="id">${HELD_BACK.filter((x) => x.id !== other).map((x) => `<option value="${x.id}"${x.id === h.id ? " selected" : ""}>${x.ask}</option>`).join("")}</select></label>
        <label><span class="sr">Answer ${i + 1}</span><select data-slot="${i}" data-part="answer"><option value="">Choose the answer</option>${q.options.map((o) => `<option${o === h.answer ? " selected" : ""}>${o}</option>`).join("")}</select></label></div>`;
    }).join("");
    const check = App.canSave();
    $("save").disabled = !App.seen.who;
    $("found-problem").hidden = true;
    return check;
  }

  static state() {
    return { person: App.seen.who ? inWords(App.seen, FOUND) : "Nobody described yet", codes: App.seen, heldBackChosen: App.held.every((h) => h.answer), readyToSave: App.canSave().ok };
  }

  static canSave() {
    const checked = cleanDescription(App.seen);
    if (!checked.ok) return checked;
    if (!App.held.every((h) => h.answer)) return { ok: false, field: "heldBack", reason: "Choose the answers to the two held-back questions on the page first." };
    return { ok: true };
  }

  static async confirmSave() {
    const can = App.canSave();
    if (!can.ok) {
      $("found-problem").textContent = can.reason;
      $("found-problem").hidden = false;
      return false;
    }
    const dialog = document.createElement("dialog");
    dialog.className = "sheet-dialog";
    dialog.setAttribute("aria-labelledby", "save-title");
    dialog.innerHTML = `<h2 id="save-title" tabindex="-1" autofocus>Put this person in our register?</h2><p class="send">${escapeHtml(inWords(App.seen, FOUND))}</p>
      <p>From now on, a family that describes someone like this is told “possible”. The two held-back answers stay here.</p>
      <div class="actions"><button type="button" class="go" value="yes">Put them in</button><button type="button" class="quiet" value="no">Go back</button></div>`;
    document.body.append(dialog);
    return new Promise((resolve) => {
      dialog.addEventListener("click", (e) => { if (e.target.value) dialog.close(e.target.value); });
      dialog.addEventListener("close", () => { dialog.remove(); resolve(dialog.returnValue === "yes"); });
      dialog.showModal();
    });
  }

  static async save() {
    const can = App.canSave();
    if (!can.ok) return can;
    const result = await deskApi("register", { seen: App.seen, heldBack: App.held }, App.pin);
    if (!result.ok) return result;
    App.held = [{ id: "wrist", answer: "" }, { id: "feet", answer: "" }];
    App.fill({});
    $("found-done").textContent = `Done. They are in this desk's register as ${result.ref}. A family that asks now will be told.`;
    App.people(result.ref);
    return result;
  }

  static async people(newest) {
    try {
      const { people, demo } = await deskApi("register", undefined, App.pin);
      $("pin").hidden = true;
      $("care-note").hidden = !demo;
      people.sort((a, b) => a.minutesAgo - b.minutesAgo);
      $("people").innerHTML = people.map((p) => `<li${p.ref === newest ? ' class="new"' : ""}>${figure(p.seen)}<div><b>${escapeHtml(p.ref)}</b> <span>${ago(p.minutesAgo)}</span><p>${escapeHtml(inWords(p.seen, FOUND))}</p>
        <details><summary>Held back</summary>${p.heldBack.map((h) => `<p>${escapeHtml(h.ask)} <b>${escapeHtml(h.answer)}</b></p>`).join("")}</details>${/-\d+-\d+$/.test(p.ref) ? `<button type="button" class="link" data-close="${escapeHtml(p.ref)}">Reunited: close this record</button>` : ""}</div></li>`).join("");
    } catch (error) {
      $("pin").hidden = error.status !== 401;
      $("people").innerHTML = "";
      $("care-note").hidden = false;
      $("care-note").textContent = error.message;
    }
  }
}

App.start();
