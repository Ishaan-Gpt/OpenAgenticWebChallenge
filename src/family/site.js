import { App } from "./app.js";
import { AssistantMount } from "./assistant.js";
import { speech } from "./speech.js";

const mount = new AssistantMount({
  greeting: "Tell me who you lost, in any language. I will fill in the description, show you exactly what will be sent, and ask the desks once you agree.",
  dialogs: { ask_desks: { check: () => App.search.canAsk(), ask: () => App.consent() } },
});
if (await mount.start()) speech();
