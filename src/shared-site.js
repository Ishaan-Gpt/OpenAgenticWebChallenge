// Mounts the assistant in the page. Adapted from templates/site.js of the official
// agentify-website skill (Apache-2.0). Each site passes its greeting and, for an action
// that needs one, its own agreement sheet, so the chat and the page ask in the same words.
export class AssistantMount {
  /**
   * @param greeting  The first chat message once the visitor has a key.
   * @param dialogs   {actionName: {check(args) -> {ok, reason}, ask(args) -> Promise<boolean>}}
   */
  constructor({ greeting, dialogs = {} }) {
    this.greeting = greeting;
    this.dialogs = dialogs;
  }

  async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const { engine } = await boot("#agent-app", { originUrl: siteBase, sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href });
      this.engine = engine;
      this.defaultReview = engine.onActionConfirm;
      engine.onActionConfirm = (items) => this.review(items);
      this.defaultConsent = engine.onConsent;
      engine.onConsent = (info) => this.consent(info);
      const needsKey = !engine.mockLLM && !engine.publisherFundedLLM && (!engine.byokKey || engine.byokKey === "demo");
      status.textContent = needsKey ? "The assistant is ready. Add your AI key in the settings below to talk to it. Everything above works without a key." : "The assistant is ready.";
      const first = document.querySelector("#ns-msgs .ns-msg.bot");
      if (!needsKey && first) first.textContent = this.greeting;
      return engine;
    } catch (error) {
      status.textContent = "The assistant could not load. Everything else on this page still works.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /** Ask before an action runs. A partner's action gets the runtime's dialog, which names the partner. */
  async review(items) {
    const here = new URL(document.URL).origin;
    const own = (item) => item.origin === here && Object.hasOwn(this.dialogs, item.action);
    if (items.length > 1 && items.some(own)) throw new Error("Nothing ran. That needs its own agreement, so ask for it on its own.");
    if (!own(items[0])) {
      const agreed = await this.defaultReview(items);
      this.keepFocusInChat();
      return agreed;
    }
    const { check, ask } = this.dialogs[items[0].action];
    const can = check(items[0].arguments);
    if (!can.ok) throw new Error(can.reason);
    const agreed = await ask(items[0].arguments);
    this.keepFocusInChat();
    return agreed;
  }

  /** The runtime's card asks before another site is contacted. Name it and focus its title. */
  async consent(info) {
    const answer = this.defaultConsent(info);
    const card = [...document.querySelectorAll("#ns-msgs .ns-consent")].at(-1);
    const title = card?.querySelector(".ns-consent-title");
    if (title) {
      card.setAttribute("role", "group");
      card.setAttribute("aria-label", title.textContent);
      const active = document.activeElement;
      if (!active || active === document.body || active.closest("#agent-app")) {
        title.tabIndex = -1;
        title.focus();
      }
    }
    const decision = await answer;
    this.keepFocusInChat();
    return decision;
  }

  keepFocusInChat() {
    if (!document.activeElement || document.activeElement === document.body) document.querySelector("#ns-input")?.focus();
  }
}
