// The questions a desk can hold back, with fixed choices. A volunteer picks two and notes
// the answers. Nothing outside the desk ever learns them, or which one was wrong.
export const HELD_BACK = [
  { id: "wrist", ask: "What is on their wrist?", options: ["Red thread", "Black thread", "Watch", "Paper band", "Nothing", "Steel bangle"] },
  { id: "feet", ask: "What is on their feet?", options: ["Bare feet", "Blue slippers", "White shoes", "Brown sandals", "Red slippers", "Black shoes"] },
  { id: "pocket", ask: "What is in their pocket or bag?", options: ["A photo", "Sweets", "A phone number on paper", "Coins", "A handkerchief", "Nothing"] },
  { id: "calls", ask: "What do they call the person they came with?", options: ["Mummy or Amma", "Papa or Baba", "Grandmother", "Grandfather", "Sister or brother", "By first name"] },
  { id: "scar", ask: "Where do they have a scar or birthmark?", options: ["Face", "Neck", "Left arm", "Right arm", "Leg", "None that we saw"] },
  { id: "neck", ask: "What is around their neck?", options: ["Black thread", "Silver chain", "Locket", "Whistle", "Scarf", "Nothing"] },
];

/** Turn [{id, answer}] from a volunteer's form into the full questions a record keeps. */
export function heldBackFrom(picked) {
  if (!Array.isArray(picked) || picked.length !== 2 || picked[0]?.id === picked[1]?.id) return null;
  const full = picked.map(({ id, answer } = {}) => {
    const q = HELD_BACK.find((h) => h.id === id);
    return q && q.options.includes(answer) ? { ask: q.ask, options: q.options, answer } : null;
  });
  return full.every(Boolean) ? full : null;
}
