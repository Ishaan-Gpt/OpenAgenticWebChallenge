// This page's functions, offered to the desk's assistant as tools. Same rules as the buttons.
import { App } from "./app.js";
import { deskFacts, searchRegister } from "./shared-actions.js";
import { descriptionSchema } from "./core/describe.js";

export function registerActions(actions) {
  actions.register(deskFacts());
  actions.register(searchRegister());
  const { minutesAgo, thatIsAll, ...properties } = descriptionSchema().properties;
  actions.register({
    name: "fill_found_form",
    description: "Put a found person's description in the volunteers' form on this page. Call it only when a volunteer describes someone they found. It replaces what is there, so include every detail. Nothing is saved. The volunteer then chooses two questions to hold back.",
    effect: "write",
    inputSchema: { ...descriptionSchema(), properties },
    execute: (args) => App.fill(args),
  });
  actions.register({
    name: "register_found_person",
    description: "Put the person in the form into this desk's register. Call it only when the volunteer asks. It needs the form filled and the two held-back answers chosen on the page. The browser shows the person and asks the volunteer to agree.",
    effect: "irreversible",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => App.save(),
  });
}
