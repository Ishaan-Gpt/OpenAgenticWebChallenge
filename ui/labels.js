// Small helpers over the shared vocabulary for the page.
import { inWords } from "../core/describe.js";
export * from "../core/vocab.js";

export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const inWordsLabel = (d) => (d?.who ? `Drawing of the person: ${escapeHtml(inWords(d))}` : "Nobody described yet");
