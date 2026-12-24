// Three families, recorded. Each has the words they said and what a model turned them into,
// so the page works with no AI key. The page always says that no AI is running.
export const EXAMPLES = [
  {
    id: "granddaughter",
    language: "తెలుగు",
    lang: "te",
    who: "A grandmother, in Telugu",
    said: "నా మనవరాలు కనిపించడం లేదు. ఆరేళ్ల పాప, ఎర్ర గౌను, రెండు జడలు, కాళ్లకు పట్టీలు, చేతిలో బెలూన్. తెలుగు మాట్లాడుతుంది.",
    english: "My granddaughter is missing. A six-year-old girl, red frock, two plaits, anklets, a balloon in her hand. She speaks Telugu.",
    description: { who: "girl", age: 6, garment: "frock", colour: "red", hair: "two_plaits", things: ["anklets", "balloon"], language: "telugu", minutesAgo: 60 },
    foundAt: "river-clinic",
  },
  {
    id: "father",
    language: "हिन्दी",
    lang: "hi",
    who: "A son, in Hindi",
    said: "मेरे पिताजी भीड़ में बिछड़ गए। सत्तर साल के हैं, सफ़ेद कुर्ता, नारंगी पगड़ी, चश्मा और हाथ में छड़ी है।",
    english: "My father got separated in the crowd. He is seventy, white kurta, orange turban, glasses and a stick in his hand.",
    description: { who: "man", age: 70, garment: "kurta", colour: "white", headwear: "turban", headwearColour: "orange", things: ["spectacles", "walking_stick"], language: "hindi", minutesAgo: 180 },
    foundAt: "station-road",
  },
  {
    id: "mother",
    language: "मराठी",
    lang: "mr",
    who: "A daughter, in Marathi",
    said: "माझी आई हरवली आहे. पासष्ट वर्षांची, हिरवी साडी, अंबाडा, कापडी पिशवी आहे. ती मराठी बोलते.",
    english: "My mother is lost. Sixty-five years old, green sari, hair in a bun, she has a cloth bag. She speaks Marathi.",
    description: { who: "woman", age: 65, garment: "sari", colour: "green", hair: "bun", things: ["cloth_bag"], language: "marathi", minutesAgo: 30 },
    foundAt: null,
  },
];
