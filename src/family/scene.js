// Dusk on the river. The person being looked for stands on the near steps, and each help
// desk is a lamp on the far bank. A lamp lights when its desk says "possible".
import { figure } from "./ui/figure.js";
import { escapeHtml } from "./ui/labels.js";
import { t } from "./ui/strings.js";

const POSTS = [118, 278, 442, 602];
const BANK = 452;
const WORD = { idle: "", asking: "asking", possible: "possible", no: "not here yet", say_more: "needs a detail", come_in: "go in person", cannot_read: "no answer", down: "no answer" };

function crowd() {
  let a = 7;
  const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  let out = "";
  for (let i = 0; i < 230; i++) {
    const x = rnd() * 720;
    const y = BANK - 3 + rnd() * 15;
    const h = 9 + rnd() * 6;
    out += `<path d="M${x.toFixed(1)} ${(y + 3).toFixed(1)}v${-h.toFixed(1)}" stroke-width="${(4.5 + rnd() * 2).toFixed(1)}"/>`;
  }
  return `<g stroke="#2a1f38" stroke-linecap="round">${out}</g>`;
}

const spire = (x, w, h) => `<path d="M${x - w / 2} ${BANK}V${BANK - h * 0.38}Q${x - w * 0.42} ${BANK - h * 0.78} ${x - 3} ${BANK - h}V${BANK - h - 10}h6v10Q${x + w * 0.42} ${BANK - h * 0.78} ${x + w / 2} ${BANK - h * 0.38}V${BANK}Z"/><path d="M${x} ${BANK - h - 10}v-16l13 5-13 5" fill="#d9713f"/>`;
const tent = (x, w, h) => `<path d="M${x - w / 2} ${BANK}L${x} ${BANK - h}L${x + w / 2} ${BANK}Z"/>`;

function post(desk, x) {
  return `<g class="post" data-desk="${desk.id}" data-state="idle" style="--px: ${x}px">
    <ellipse class="halo" cx="${x}" cy="${BANK - 132}" rx="92" ry="92" fill="url(#halo)"/>
    <g class="glint" stroke="#ffc765" stroke-width="4" stroke-linecap="round">${[[24, 30], [36, 22], [48, 34], [60, 16], [72, 26], [84, 12], [97, 20], [112, 9], [128, 14], [146, 6]].map(([y, w], i) => `<path d="M${x - w + (i % 3) * 3} ${BANK + y}h${w * 2 - (i % 2) * 6}" opacity="${(1 - i * 0.085).toFixed(2)}"/>`).join("")}</g>
    <path d="M${x} ${BANK + 6}V${BANK - 110}" stroke="#1c1630" stroke-width="7"/><path d="M${x - 17} ${BANK + 7}h34" stroke="#1c1630" stroke-width="8" stroke-linecap="round"/>
    <path class="flame" d="M${x} ${BANK - 158}q15 19 0 33q-15-14 0-33z"/>
    <path d="M${x - 24} ${BANK - 127}q24 25 48 0q-3 21-24 21q-21 0-24-21z" class="bowl"/>
    <g class="sign"><rect x="${x - 70}" y="${BANK - 90}" width="140" height="54" rx="7"/><text x="${x}" y="${BANK - 66}">${escapeHtml(desk.short)}</text><text x="${x}" y="${BANK - 45}" class="word"></text></g>
    <g class="float"><path d="M-14 0q14 13 28 0q-3 11-14 11q-11 0-14-11z" fill="#8a4b2a"/><path d="M0-17q8 10 0 18q-8-8 0-18z" fill="#ffd27a"/></g></g>`;
}

export class Scene {
  constructor(root, desks) {
    this.root = root;
    root.innerHTML = `<svg class="river" viewBox="0 0 720 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#14304a"/><stop offset=".42" stop-color="#54496f"/><stop offset=".76" stop-color="#c06a5c"/><stop offset="1" stop-color="#f3a857"/></linearGradient>
      <linearGradient id="water" x2="0" y2="1"><stop stop-color="#d98254"/><stop offset=".16" stop-color="#8a5668"/><stop offset=".6" stop-color="#2f3b5c"/><stop offset="1" stop-color="#1b2947"/></linearGradient>
      <linearGradient id="steps" x2="0" y2="1"><stop stop-color="#4b4a63"/><stop offset="1" stop-color="#232741"/></linearGradient>
      <radialGradient id="halo"><stop stop-color="#ffe2a1" stop-opacity=".95"/><stop offset=".28" stop-color="#ffbf55" stop-opacity=".6"/><stop offset="1" stop-color="#ffab3d" stop-opacity="0"/></radialGradient></defs>
      <rect width="720" height="${BANK + 10}" fill="url(#sky)"/>
      <circle cx="360" cy="${BANK - 16}" r="46" fill="#ffd18a"/>
      <g fill="#6d4260" opacity=".85">${spire(60, 60, 150)}${spire(205, 44, 108)}${tent(330, 90, 46)}${spire(520, 70, 176)}${spire(668, 46, 118)}${tent(420, 70, 36)}${tent(585, 66, 40)}${tent(140, 74, 38)}</g>
      <path d="M0 ${BANK - 10}h720v26h-720z" fill="#33263f"/>${crowd()}
      <rect y="${BANK + 14}" width="720" height="${900 - BANK - 14}" fill="url(#water)"/>
      <g stroke="#ffd9a0" stroke-opacity=".3" stroke-width="2.4" stroke-linecap="round">${[[300, 30, 120], [330, 46, 70], [280, 64, 60], [390, 78, 90], [90, 60, 70], [560, 52, 90], [40, 108, 110], [470, 120, 130], [200, 140, 90], [620, 150, 70]].map(([x, y, w]) => `<path d="M${x} ${BANK + y}h${w}"/>`).join("")}</g>
      ${desks.map((d, i) => post(d, POSTS[i])).join("")}
      <path d="M0 716h720v184H0z" fill="url(#steps)"/><path d="M0 716h720M0 760h720M0 812h720" stroke="#8b86a0" stroke-opacity=".5" stroke-width="3"/>
    </svg><div class="person"></div>`;
    this.person = root.querySelector(".person");
  }

  draw(search) {
    const html = figure(search.description);
    if (html !== this.last) {
      this.person.innerHTML = html;
      this.last = html;
    }
    for (const el of this.root.querySelectorAll(".post")) {
      const a = search.answers.get(el.dataset.desk);
      const state = a?.answer ?? (search.asking ? "asking" : "idle");
      if (el.dataset.state !== state) el.dataset.state = state;
      el.querySelector(".word").textContent = WORD[state] ? t(WORD[state]) : "";
    }
  }
}
