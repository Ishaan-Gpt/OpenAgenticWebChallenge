// The tap form that both the family page and a desk's volunteers use. Every choice comes
// from the closed vocabulary, so what is tapped is exactly what is sent.
import { WHO, COLOURS, GARMENTS, HAIR, HEADWEAR, THINGS, MARKS, LANGUAGES, PLACES, LIMITS } from "../core/vocab.js";
import { garmentShare } from "../core/describe.js";
import { figure } from "./figure.js";
import { t, word } from "./strings.js";

const TABLES = { who: WHO, garment: GARMENTS, colour: COLOURS, hair: HAIR, headwear: HEADWEAR, headwearColour: COLOURS, things: THINGS, marks: MARKS, language: LANGUAGES, place: PLACES };
const LEGEND = { who: "Who are you looking for?", age: "About how old?", garment: "What are they wearing?", colour: "What colour is it?", things: "What do they carry or wear?", language: "Which language do they speak?", hair: "Hair", headwear: "On the head", headwearColour: "Colour on the head", marks: "What do people notice?", place: "Last seen near", minutesAgo: "How long ago?" };
const FIRST = ["who", "age", "garment", "colour", "language", "things"];
const MORE = ["hair", "headwear", "headwearColour", "marks", "place", "minutesAgo"];
const AGO = [[10, "Just now"], [30, "Half an hour"], [60, "1 hour"], [180, "3 hours"], [720, "Today"], [2880, "Yesterday"]];
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export class Picker {
  constructor(root, { onChange, legends = {}, skip = [] }) {
    this.root = root;
    this.value = {};
    this.onChange = onChange;
    this.legends = { ...LEGEND, ...legends };
    this.skip = skip;
    root.classList.add("picker");
    root.addEventListener("click", (e) => this.#tap(e));
    root.addEventListener("input", (e) => { if (e.target.name === "age") this.#set("age", Number(e.target.value)); });
    this.render();
  }

  /** Show a description without calling onChange. */
  show(value) {
    this.value = structuredClone(value ?? {});
    this.render();
  }

  /** Point at the one field a desk asked about. */
  ask(field) {
    if (MORE.includes(field)) this.root.querySelector("details").open = true;
    this.root.querySelectorAll(".wanted").forEach((el) => el.classList.remove("wanted"));
    const row = this.root.querySelector(`[data-field="${field}"]`);
    row?.classList.add("wanted");
    return row;
  }

  #set(field, value) {
    const v = this.value;
    if (value === undefined || (Array.isArray(value) && !value.length)) delete v[field];
    else v[field] = value;
    if (field === "who" && v.age !== undefined && WHO[value]?.child !== v.age < LIMITS.childUnder) delete v.age;
    if (field === "who" && v.garment && garmentShare(value, v.garment) <= 0.01) { delete v.garment; delete v.colour; }
    if (field === "garment" && !v.garment) delete v.colour;
    if (field === "headwear" && !v.headwear) delete v.headwearColour;
    if (field === "age") this.#age(); else this.render();
    this.onChange?.(structuredClone(v), field);
  }

  #tap(event) {
    const button = event.target.closest("button[data-code]");
    if (!button) return;
    const { field, code } = button.dataset;
    if (field === "things" || field === "marks") {
      const list = this.value[field] ?? [];
      if (!list.includes(code) && list.length >= LIMITS[field]) return;
      this.#set(field, list.includes(code) ? list.filter((c) => c !== code) : [...list, code]);
    } else if (field === "minutesAgo") this.#set(field, this.value.minutesAgo === Number(code) ? undefined : Number(code));
    else this.#set(field, this.value[field] === code ? undefined : code);
    this.root.querySelector(`button[data-field="${field}"][data-code="${code}"]`)?.focus({ preventScroll: true });
  }

  #age() {
    const out = this.root.querySelector("output");
    if (out) out.textContent = this.value.age === undefined ? "" : String(this.value.age);
    this.root.querySelector('[data-field="age"]')?.classList.toggle("empty", this.value.age === undefined);
  }

  render() {
    const open = this.root.querySelector("details")?.open;
    const shown = (f) => !this.skip.includes(f) && !(f === "colour" && !this.value.garment) && !(f === "headwearColour" && !this.value.headwear);
    const row = (f) => (shown(f) ? this.#row(f) : "");
    this.root.innerHTML = `${FIRST.map(row).join("")}<details${open ? " open" : ""}><summary>${t("Add more you remember")}</summary>${MORE.map(row).join("")}</details>`;
  }

  #row(field) {
    const v = this.value;
    const on = (code) => (Array.isArray(v[field]) ? v[field].includes(code) : v[field] === code);
    const full = LIMITS[field] && (v[field]?.length ?? 0) >= LIMITS[field];
    const button = (code, inner, cls = "") => `<button type="button" class="${cls}" data-field="${field}" data-code="${code}" aria-pressed="${on(code)}"${full && !on(code) ? " disabled" : ""}>${inner}</button>`;
    const label = (code) => capital(word(field === "headwearColour" ? "colour" : field, code, TABLES[field][code].label));
    let body;
    if (field === "who") body = Object.keys(WHO).map((k) => button(k, `${figure({ who: k, hair: WHO[k].female ? "plait" : "short", garment: { girl: "frock", boy: "tshirt", woman: "sari", man: "kurta" }[k] }, WHO[k].child ? "50 100 140 246" : "42 30 156 316")}<span>${label(k)}</span>`, "tile")).join("");
    else if (field === "garment") {
      const who = v.who ?? "woman";
      const view = WHO[who].child ? "62 176 116 172" : "56 96 128 250";
      body = Object.keys(GARMENTS).filter((k) => !v.who || garmentShare(who, k) > 0.01).map((k) => button(k, `${figure({ who, garment: k, colour: on(k) && v.colour ? v.colour : "grey" }, view)}<span>${label(k)}</span>`, "tile small")).join("");
    } else if (field === "colour" || field === "headwearColour") body = Object.keys(COLOURS).map((k) => button(k, `<i style="background:${COLOURS[k].hex}"></i><span>${label(k)}</span>`, "swatch")).join("");
    else if (field === "age") {
      const child = v.who ? WHO[v.who].child : false;
      const [min, max] = v.who ? (child ? [1, 17] : [18, 100]) : [1, 100];
      return `<fieldset data-field="age" class="${v.age === undefined ? "empty" : ""}"><legend>${t(this.legends.age)} <output>${v.age ?? ""}</output></legend><input type="range" name="age" min="${min}" max="${max}" value="${v.age ?? (child ? 8 : 50)}" aria-label="${t(this.legends.age)}"></fieldset>`;
    } else if (field === "minutesAgo") body = AGO.map(([m, text]) => `<button type="button" data-field="minutesAgo" data-code="${m}" aria-pressed="${v.minutesAgo === m}">${t(text)}</button>`).join("");
    else body = Object.keys(TABLES[field]).map((k) => button(k, label(k))).join("");
    return `<fieldset data-field="${field}"><legend>${t(this.legends[field])}</legend><div class="choices ${field}">${body}</div></fieldset>`;
  }
}
