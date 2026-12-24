// What this site shares with every other agent site: which help desks take part, and where.
import { helpDesksAction } from "../help-desks.js";

export const registerActions = (actions) => actions.register(helpDesksAction({ availability: "bridge", callerOrigins: ["*"] }));
