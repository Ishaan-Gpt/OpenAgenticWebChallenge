// The two things anyone may ask this desk, from its own page or from another agent site.
import { DESK } from "./desk.js";
import { deskApi } from "./desk-client.js";
import { descriptionSchema } from "./core/describe.js";

export const deskFacts = (sharing = {}) => ({
  name: "get_desk_facts",
  description: "Read this help desk's facts: what it does, where it is, when it is open, the languages it speaks, what to bring, what happens when a family comes, and its page link. Changes nothing.",
  effect: "read",
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
  execute: () => ({
    name: DESK.name, about: DESK.about, where: DESK.where, open: DESK.open, speaks: DESK.speaks, bring: DESK.bring, special: DESK.special, page: DESK.url,
    whenYouCome: "Show your slip if you have one. A volunteer checks your ID and that the person knows you, and only then can you leave together.",
    whatWeAnswer: "possible, no, or one more detail that is needed. Never who is here or how many.",
    demonstration: "This desk and everyone in its register are made up.",
  }),
  ...sharing,
});

export const searchRegister = (sharing = {}) => ({
  name: "search_register",
  description: "Check one description against this desk's register. Returns only: possible (with a ref), no, say_more (with the one detail needed), or come_in. It never says who is here or what was close. Send every detail known, and leave out what was not said.",
  effect: "read",
  inputSchema: descriptionSchema(),
  execute: (args) => deskApi("search", { description: args }),
  ...sharing,
});
