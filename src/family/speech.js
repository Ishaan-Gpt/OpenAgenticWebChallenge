// Speak instead of typing. It uses the browser's own speech recognition where there is
// one, and writes the words in the chat box, where you can read them before sending.
import { t } from "./ui/strings.js";

const SPOKEN = [["hi-IN", "हिन्दी"], ["mr-IN", "मराठी"], ["te-IN", "తెలుగు"], ["gu-IN", "ગુજરાતી"], ["ta-IN", "தமிழ்"], ["kn-IN", "ಕನ್ನಡ"], ["bn-IN", "বাংলা"], ["pa-IN", "ਪੰਜਾਬੀ"], ["en-IN", "English"]];

export function speech() {
  const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
  const input = document.querySelector("#ns-input");
  if (!Recognition || !input) return;
  const mic = document.getElementById("mic");
  const select = document.getElementById("mic-language");
  select.innerHTML = SPOKEN.map(([code, name]) => `<option value="${code}">${name}</option>`).join("");
  document.getElementById("speak").hidden = false;
  mic.textContent = t("Speak");
  mic.title = t("Your browser turns your voice into text. Some browsers send the sound to their maker to do it.");
  let live = null;
  mic.addEventListener("click", () => {
    if (live) { live.stop(); return; }
    live = new Recognition();
    live.lang = select.value;
    live.interimResults = true;
    live.onresult = (e) => {
      input.value = [...e.results].map((r) => r[0].transcript).join("");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    };
    live.onerror = (e) => { mic.title = e.error; };
    live.onend = () => { live = null; mic.textContent = t("Speak"); input.focus(); };
    live.start();
    mic.textContent = t("Listening. Tap to stop");
  });
}
