// Calls this desk's own server. Everything that touches the register goes through here.
const BASE = new URL("./api/", import.meta.url).href;

export async function deskApi(route, body, pin = "") {
  const response = await fetch(BASE + route, {
    method: body === undefined ? "GET" : "POST",
    headers: { ...(body === undefined ? {} : { "content-type": "application/json" }), ...(pin ? { "x-desk-pin": pin } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const value = await response.json().catch(() => null);
  if (!response.ok) throw Object.assign(new Error(value?.error ?? `This desk's register answered ${response.status}.`), { status: response.status });
  return value;
}
