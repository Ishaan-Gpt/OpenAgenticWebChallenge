// Runs a site on Cloudflare Workers. A desk's register lives in that desk's own Durable
// Object: one small private database for each desk, and no shared one anywhere.
// scripts/build.mjs writes an entry file and a wrangler.json for every site.
import { DeskApi } from "./desk-api.js";
import { startingRecords } from "./records.js";

export function makeDesk(desk) {
  return class Desk {
    constructor(state, env) {
      const store = { get: (key) => state.storage.get(key), put: (key, value) => state.storage.put(key, value) };
      this.api = new DeskApi({ desk, records: env.DESK_PIN ? [] : startingRecords(desk), store, pin: env.DESK_PIN ?? "" });
    }

    fetch(request) {
      return this.api.handle(request, request.headers.get("cf-connecting-ip") ?? "");
    }
  };
}

export const site = {
  fetch(request, env) {
    const url = new URL(request.url);
    if (env.DESK && url.pathname.startsWith("/api/")) return env.DESK.get(env.DESK.idFromName("register")).fetch(request);
    if (url.pathname.endsWith("/")) url.pathname += "index.html";
    return env.ASSETS.fetch(new Request(url, request));
  },
};
