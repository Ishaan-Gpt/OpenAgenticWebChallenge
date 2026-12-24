// Page words. English is the source; Hindi is added beside it so nobody has to read English
// to find a person. Vocabulary codes stay the same, so every desk understands both.
import { HINDI } from "./hindi.js";

let language = "en";
export const setLanguage = (l) => { language = l === "hi" ? "hi" : "en"; };
export const getLanguage = () => language;

/** Page text by its English words. */
export const t = (english, values = {}) => {
  const text = (language === "hi" && HINDI.text[english]) || english;
  return text.replace(/\{(\w+)\}/g, (_, k) => values[k] ?? "");
};

/** The label of a vocabulary code, such as "sari". */
export const word = (table, code, english) => (language === "hi" && HINDI.words[table]?.[code]) || english;
