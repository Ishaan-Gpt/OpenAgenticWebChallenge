// The closed vocabulary every desk and the family site share.
//
// A model may translate what a person says, in any language, into these codes. It never
// decides a match. Each entry has a plain label and `u`, the rough share of people in a
// crowd it is true of. Rare things count for more when two descriptions are compared.
// The shares are our own estimates, not measurements (see README, Limits).

export const WHO = {
  girl: { label: "girl", u: 0.12, child: true, female: true },
  boy: { label: "boy", u: 0.12, child: true, female: false },
  woman: { label: "woman", u: 0.40, child: false, female: true },
  man: { label: "man", u: 0.36, child: false, female: false },
};

export const COLOURS = {
  red: { label: "red", hex: "#c8322b", u: 0.12, near: ["maroon", "pink", "orange"] },
  maroon: { label: "maroon", hex: "#7a1f2b", u: 0.06, near: ["red", "brown", "purple"] },
  pink: { label: "pink", hex: "#e07a9b", u: 0.09, near: ["red", "purple", "orange"] },
  orange: { label: "orange", hex: "#e8762c", u: 0.10, near: ["red", "yellow", "gold"] },
  yellow: { label: "yellow", hex: "#f0bf3a", u: 0.09, near: ["orange", "gold", "white"] },
  gold: { label: "gold", hex: "#c9972f", u: 0.03, near: ["yellow", "brown", "orange"] },
  green: { label: "green", hex: "#3f8a55", u: 0.09, near: ["blue"] },
  blue: { label: "blue", hex: "#2f62a8", u: 0.13, near: ["purple", "green", "black"] },
  purple: { label: "purple", hex: "#74479a", u: 0.05, near: ["blue", "pink", "maroon"] },
  brown: { label: "brown", hex: "#7b5236", u: 0.05, near: ["maroon", "black", "gold"] },
  black: { label: "black", hex: "#2a2a30", u: 0.06, near: ["blue", "brown", "grey"] },
  grey: { label: "grey", hex: "#8b9099", u: 0.04, near: ["black", "white", "blue"] },
  white: { label: "white", hex: "#f4efe4", u: 0.09, near: ["grey", "yellow"] },
};

// `for` lists who usually wears it, with its share within that group.
export const GARMENTS = {
  frock: { label: "frock", near: ["lehenga", "salwar_suit"], for: { girl: 0.40 } },
  lehenga: { label: "lehenga", near: ["frock", "sari"], for: { girl: 0.10, woman: 0.05 } },
  sari: { label: "sari", near: ["lehenga"], for: { woman: 0.55 } },
  salwar_suit: { label: "salwar suit", near: ["kurta", "frock"], for: { girl: 0.20, woman: 0.28 } },
  kurta: { label: "kurta", near: ["shirt", "salwar_suit"], for: { girl: 0.05, boy: 0.20, woman: 0.06, man: 0.30 } },
  shirt: { label: "shirt", near: ["tshirt", "kurta"], for: { girl: 0.05, boy: 0.30, woman: 0.02, man: 0.38 } },
  tshirt: { label: "T-shirt", near: ["shirt", "sweater"], for: { girl: 0.12, boy: 0.35, woman: 0.02, man: 0.17 } },
  sweater: { label: "sweater", near: ["tshirt", "shirt"], for: { girl: 0.08, boy: 0.15, woman: 0.02, man: 0.15 } },
};

export const HAIR = {
  short: { label: "short hair", u: 0.46 },
  long: { label: "long hair", u: 0.12 },
  plait: { label: "one plait", u: 0.14 },
  two_plaits: { label: "two plaits", u: 0.06 },
  bun: { label: "a bun", u: 0.12 },
  bald: { label: "no hair", u: 0.10 },
};

export const HEADWEAR = {
  turban: { label: "turban", u: 0.07 },
  cap: { label: "cap", u: 0.09 },
  scarf: { label: "scarf over the head", u: 0.16 },
};

export const THINGS = {
  bangles: { label: "bangles", u: 0.22 },
  anklets: { label: "anklets", u: 0.09 },
  necklace: { label: "a necklace", u: 0.14 },
  prayer_beads: { label: "prayer beads", u: 0.10 },
  spectacles: { label: "spectacles", u: 0.16 },
  walking_stick: { label: "a walking stick", u: 0.06 },
  cloth_bag: { label: "a cloth bag", u: 0.17 },
  backpack: { label: "a backpack", u: 0.10 },
  steel_tiffin: { label: "a steel tiffin box", u: 0.03 },
  water_bottle: { label: "a water bottle", u: 0.13 },
  balloon: { label: "a balloon", u: 0.03 },
  toy: { label: "a toy", u: 0.04 },
  blanket: { label: "a blanket", u: 0.06 },
  umbrella: { label: "an umbrella", u: 0.04 },
};

export const MARKS = {
  tilak: { label: "a tilak on the forehead", u: 0.25 },
  henna: { label: "henna on the hands", u: 0.06 },
  tattoo: { label: "a tattoo", u: 0.05 },
  limp: { label: "a limp", u: 0.03 },
  bandage: { label: "a bandage", u: 0.02 },
  beard: { label: "a beard", u: 0.09 },
  moustache: { label: "a moustache", u: 0.14 },
};

export const LANGUAGES = {
  hindi: { label: "Hindi", u: 0.38 },
  marathi: { label: "Marathi", u: 0.24 },
  gujarati: { label: "Gujarati", u: 0.08 },
  telugu: { label: "Telugu", u: 0.05 },
  kannada: { label: "Kannada", u: 0.04 },
  tamil: { label: "Tamil", u: 0.03 },
  malayalam: { label: "Malayalam", u: 0.02 },
  bengali: { label: "Bengali", u: 0.05 },
  odia: { label: "Odia", u: 0.02 },
  punjabi: { label: "Punjabi", u: 0.03 },
  nepali: { label: "Nepali", u: 0.02 },
  english: { label: "English", u: 0.04 },
};

export const PLACES = {
  lamp_ghat: { label: "Lamp Ghat" },
  temple_steps: { label: "Temple Steps" },
  old_bridge: { label: "Old Bridge" },
  tent_city: { label: "Tent City" },
  north_gate: { label: "North Gate" },
  station_road: { label: "Station Road" },
};

export const LIMITS = { things: 4, marks: 2, minAge: 0, maxAge: 110, childUnder: 18 };
