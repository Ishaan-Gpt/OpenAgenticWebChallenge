// The desk's own window. The family proves here that they know the person, so the answers
// go straight to the desk and never pass through the calling site or an AI model.
import { DESK } from "../desk.js";
import { deskApi } from "../desk-client.js";
import { escapeHtml } from "../ui/labels.js";

export class ClaimWindow {
  constructor(ref, caller) {
    this.ref = ref;
    try { this.caller = new URL(caller).host; } catch { this.caller = "the site you came from"; }
  }

  async run() {
    document.title = `${DESK.name}: two questions`;
    for (const href of ["../ui/base.css", "../style.css"]) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: new URL(href, import.meta.url).href }));
    document.head.append(Object.assign(document.createElement("meta"), { name: "viewport", content: "width=device-width, initial-scale=1" }));
    document.body.className = "claim";
    document.body.style.setProperty("--accent", DESK.accent);
    const got = await deskApi("questions", { ref: this.ref });
    if (!got.ok) return this.#end(false, got.reason, { ok: false, reason: got.reason });
    return new Promise((resolve) => this.#form(got.questions, resolve));
  }

  #page(inner) {
    document.body.innerHTML = `<header class="band"><p>${escapeHtml(DESK.where)}</p><h1>${escapeHtml(DESK.name)}</h1></header><main>${inner}</main>`;
  }

  #form(questions, resolve, problem = "") {
    this.#page(`<h2 tabindex="-1">Someone here may fit. Two questions first.</h2>
      <p>Your answers go only to this desk. ${escapeHtml(this.caller)} does not see them. If you are not sure, choose what you think.</p>
      ${problem ? `<p class="problem" role="alert">${escapeHtml(problem)}</p>` : ""}
      <form>${questions.map((q, i) => `<fieldset><legend>${escapeHtml(q.ask)}</legend>${q.options.map((o) => `<label><input type="radio" name="q${i}" value="${escapeHtml(o)}" required><span>${escapeHtml(o)}</span></label>`).join("")}</fieldset>`).join("")}
      <div class="actions"><button class="go">Send my answers</button><button type="button" class="quiet">Close without answering</button></div></form>`);
    document.querySelector("h2").focus();
    document.querySelector(".quiet").addEventListener("click", () => resolve(this.#end(false, "Nothing was sent.", { ok: false, reason: "You closed the desk's window without answering." })));
    document.querySelector("form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = new FormData(event.target);
      const button = event.target.querySelector(".go");
      button.disabled = true;
      try {
        const result = await deskApi("claim", { ref: this.ref, answers: questions.map((_, i) => form.get(`q${i}`)) });
        if (result.ok) resolve(this.#end(true, `Your slip is ${result.slip}.`, { ok: true, slip: result.slip, desk: DESK.name, where: DESK.where, bring: DESK.bring, next: "Go to the desk with this slip and your ID. A volunteer checks both before anyone leaves together." }));
        else if (result.final) resolve(this.#end(false, result.reason, { ok: false, reason: result.reason }));
        else this.#form(questions, resolve, result.reason);
      } catch (error) {
        button.disabled = false;
        this.#form(questions, resolve, error.message);
      }
    });
  }

  #end(ok, text, value) {
    this.#page(`<h2>${ok ? "Thank you. Please come now." : "Not this time"}</h2><p class="${ok ? "slip-code" : ""}">${escapeHtml(text)}</p><p>This window closes by itself.</p>`);
    // Leave the words up for a moment, then hand the result back, which closes the window.
    return new Promise((done) => setTimeout(() => done(value), ok ? 1400 : 1800));
  }
}
