// What this desk shares with other agent sites. Any site may ask the two reads: they give
// away nothing. Only the family site may open the window for the held-back questions.
import { deskFacts, searchRegister } from "../shared-actions.js";
import { ClaimWindow } from "./claim-window.js";
import { DESK } from "../desk.js";

export function registerActions(actions) {
  const everyone = { availability: "bridge", callerOrigins: ["*"] };
  actions.register(deskFacts(everyone));
  actions.register(searchRegister(everyone));
  actions.register({
    name: "prove_claim",
    description: "Open this desk's own window, where the family answers the two questions the desk holds back. Needs the ref from a possible answer. Never ask those questions in chat. Returns ok with a slip code to show at the desk, or ok false with a reason.",
    effect: "irreversible",
    availability: "bridge",
    callerOrigins: DESK.claimOrigins,
    confirmsInWindow: true,
    inputSchema: { type: "object", additionalProperties: false, required: ["ref"], properties: { ref: { type: "string", minLength: 8, maxLength: 80, description: "The ref from search_register." }, language: { type: "string", enum: ["en", "hi"], description: "The window's language. English unless the family uses Hindi." } } },
    execute: (args, context) => new ClaimWindow(args.ref, context?.callerOrigin, args.language).run(),
  });
}
