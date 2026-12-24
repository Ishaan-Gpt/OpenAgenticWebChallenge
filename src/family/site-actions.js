// The page's own functions, offered to the assistant as tools. Same rules as the buttons.
import { App } from "./app.js";
import { descriptionSchema } from "./core/describe.js";
import { helpDesksAction } from "./help-desks.js";

export function registerActions(actions) {
  actions.register(helpDesksAction());
  actions.register({
    name: "get_search",
    description: "Read the description on the page, how many people it roughly fits, the most useful missing detail, and what each help desk last answered, with where it is and its link. Call it before talking about the search or a desk's answer: the visitor can also use the page.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => App.search.state(),
  });
  actions.register({
    name: "set_description",
    description: "Put the whole description of the lost person on the page. Call it only when the visitor describes someone or adds a detail. It replaces what is there, so include every detail known so far. Leave out anything the visitor did not say. The drawing changes at once and the visitor can correct it. Nothing is sent.",
    effect: "write",
    inputSchema: descriptionSchema(),
    execute: (args) => { App.stopDressing(); return App.search.describe(args); },
  });
  actions.register({
    name: "ask_desks",
    description: "Send the description on the page to all the help desks at once and return their answers. The browser shows the visitor the exact message and every desk, and asks them to agree, so do not ask again in chat. Call it once the visitor has seen the description. Needs set_description first.",
    effect: "irreversible",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => App.askNow({ fromChat: true }),
  });
}
