// Which help desks take part. The page's assistant and other agent sites both read this.
import { DESKS } from "./desks.js";

export const helpDesksAction = (sharing = {}) => ({
  name: "get_help_desks",
  description: "List the help desks that take part, with where each is, when it is open, the languages it speaks, what to bring, its page and its agent network's address. Call it when someone asks where to go or which desks there are.",
  effect: "read",
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
  execute: () => ({ desks: DESKS.map(({ name, where, open, speaks, bring, url, networkUrl }) => ({ name, where, open, speaks, bring, page: url, network: networkUrl })) }),
  ...sharing,
});
