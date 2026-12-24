import { App } from "./app.js";
import { AssistantMount } from "./assistant.js";
import { DESK } from "./desk.js";

await new AssistantMount({
  greeting: `This is ${DESK.name}. Ask where we are, describe someone you lost, or tell me about someone you found.`,
  dialogs: { register_found_person: { check: () => App.canSave(), ask: () => App.confirmSave() } },
}).start();
