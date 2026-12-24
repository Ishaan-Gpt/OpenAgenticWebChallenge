// One line to one help desk: its action bridge, which runs on the desk's own origin.
// The family's page never sees the register. It gets back an answer and nothing else.
import { ActionBridgeClient } from "./runtime/action-transport.js";
import { getLanguage } from "./ui/strings.js";

const PROTOCOL = "nsdeploy-actions-v1";
const WAIT = 12_000;

const inTime = (promise, ms, message) => {
  let timer;
  return Promise.race([promise, new Promise((_, no) => { timer = setTimeout(() => no(new Error(message)), ms); })]).finally(() => clearTimeout(timer));
};

/** The desk's own window for the questions it holds back. It opens in the visitor's click. */
class WindowBridge extends ActionBridgeClient {
  async open(popup) {
    const origin = new URL(this.url).origin;
    this.popup = popup;
    await inTime(new Promise((done) => {
      const hear = (event) => {
        if (event.source !== popup || event.origin !== origin || event.data?.protocol !== PROTOCOL || event.data?.type !== "ready") return;
        window.removeEventListener("message", hear);
        const channel = new MessageChannel();
        this.port = channel.port1;
        this.port.onmessage = ({ data }) => {
          const waiting = this.pending.get(data?.id);
          if (!waiting) return;
          this.pending.delete(data.id);
          clearTimeout(waiting.timer);
          if (data.ok) waiting.resolve(data.value); else waiting.reject(new Error(data.error));
        };
        popup.postMessage({ protocol: PROTOCOL, type: "connect" }, origin, [channel.port2]);
        done();
      };
      window.addEventListener("message", hear);
    }), 20_000, "The desk's window did not open.");
    this.closeWatch = setInterval(() => { if (popup.closed) this.dispose(); }, 400);
  }
}

export class DeskLine {
  constructor(desk) {
    this.desk = desk;
    this.bridge = null;
  }

  async #connected() {
    if (this.bridge?.port) return this.bridge;
    this.bridge?.dispose();
    const bridge = new ActionBridgeClient(this.desk.bridge, this.desk.name);
    this.bridge = bridge;
    await bridge.connect();
    return bridge;
  }

  /** Ask one desk. A desk that is down gives "down" and never holds up the others. */
  async ask(description) {
    const began = performance.now();
    try {
      const answer = await inTime((async () => (await this.#connected()).request("execute", { name: "search_register", args: description, requestId: crypto.randomUUID(), slyData: {} }))(), WAIT, "No answer in 12 seconds.");
      return { ...answer, ms: Math.round(performance.now() - began) };
    } catch (error) {
      this.hangUp();
      return { answer: "down", reason: String(error.message || error), ms: Math.round(performance.now() - began) };
    }
  }

  /** Call from a click, so the browser lets the desk's window open. */
  async prove(ref) {
    const popup = window.open(this.desk.bridge, "_blank", "popup,width=560,height=760");
    if (!popup) return { ok: false, reason: "Your browser stopped the desk's window. Allow pop-ups for this page and try again." };
    const bridge = new WindowBridge(this.desk.bridge, this.desk.name);
    try {
      await bridge.open(popup);
      return await bridge.request("execute", { name: "prove_claim", args: { ref, language: getLanguage() }, requestId: crypto.randomUUID(), slyData: {} });
    } catch {
      return { ok: false, reason: "The desk's window closed before you finished. You can open it again." };
    } finally {
      bridge.dispose();
    }
  }

  hangUp() {
    this.bridge?.dispose();
    this.bridge = null;
  }
}
