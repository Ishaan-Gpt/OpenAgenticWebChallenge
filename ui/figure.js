// Draws the person being looked for, from the description alone.
//
// It is plain code, not an image model, so the picture shows exactly what will be sent to
// the desks and nothing it made up. What nobody has said yet stays as blank paper.
import { COLOURS, WHO, inWordsLabel } from "./labels.js";

const SKIN = "#a9714b";
const SKIN_DARK = "#8d5a3a";
const PAPER = "#e6ecdf";
const LINE = "#7f8c86";
const DARK = "#39404f";

const build = (d) => {
  const age = d.age ?? (WHO[d.who]?.child ? 7 : 40);
  if (age < 10) return { head: 146, r: 33, sh: 190, sw: 25, hip: 244, foot: 338, arm: 13, leg: 12 };
  if (age < 18) return { head: 104, r: 30, sh: 144, sw: 30, hip: 222, foot: 338, arm: 13, leg: 14 };
  return { head: 70, r: 28, sh: 110, sw: 37, hip: 208, foot: 338, arm: 15, leg: 17 };
};

const shade = (hex, by) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(by < 0 ? v * (1 + by) : v + (255 - v) * by)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
};

const X = 120;

function limbs(b, d) {
  const long = ["sweater", "kurta", "salwar_suit"].includes(d.garment);
  const sleeve = d.garment ? colourOf(d) : PAPER;
  const hx = b.sw + 17;
  const handY = b.hip + 10;
  const elbowY = (b.sh + b.hip) / 2 + 6;
  const arm = (s) => {
    const x = (v) => X + s * v;
    const known = Boolean(d.who);
    return `<path d="M${x(b.sw - 5)} ${b.sh + 9} Q${x(b.sw + 14)} ${elbowY - 8} ${x(hx)} ${handY}" stroke="${known ? SKIN : PAPER}" stroke-width="${b.arm}" fill="none" stroke-linecap="round"/>
      <path d="M${x(b.sw - 5)} ${b.sh + 9} Q${x(b.sw + (long ? 13 : 5))} ${elbowY - (long ? 8 : 20)} ${long ? `${x(hx - 1)} ${handY - 14}` : `${x(b.sw + 7)} ${b.sh + 32}`}" stroke="${sleeve}" stroke-width="${b.arm + 5}" fill="none" stroke-linecap="round"/>
      <circle cx="${x(hx)}" cy="${handY}" r="${b.arm / 2 + 1}" fill="${known ? SKIN : PAPER}"/>`;
  };
  return { arms: arm(-1) + arm(1), hand: (s) => [X + s * hx, handY] };
}

const colourOf = (d) => (d.colour ? COLOURS[d.colour].hex : PAPER);

function legs(b, d) {
  const gap = b.leg * 0.72;
  const bare = !d.garment || ["frock", "tshirt"].includes(d.garment);
  const child = b.r > 32;
  const trouser = { kurta: "#efe9db", salwar_suit: shade(colourOf(d), -0.28), shirt: DARK, tshirt: "#54617a", sweater: DARK }[d.garment];
  const leg = (s) => {
    const x = X + s * gap;
    const skin = `<path d="M${x} ${b.hip - 6}V${b.foot - 5}" stroke="${d.who ? SKIN : PAPER}" stroke-width="${b.leg}" stroke-linecap="round"/>`;
    const short = d.garment === "tshirt" && child;
    const cloth = trouser ? `<path d="M${x} ${b.hip - 6}V${short ? (b.hip + b.foot) / 2 : b.foot - 12}" stroke="${trouser}" stroke-width="${b.leg + (d.garment === "salwar_suit" ? 9 : 5)}" stroke-linecap="${short ? "butt" : "round"}"/>` : "";
    const foot = `<ellipse cx="${x + s * 5}" cy="${b.foot}" rx="${b.leg * 0.85}" ry="6" fill="${d.who ? (bare ? SKIN_DARK : "#5b4334") : PAPER}"/>`;
    return skin + cloth + foot;
  };
  return leg(-1) + leg(1);
}

function garment(b, d) {
  const c = colourOf(d);
  const dark = shade(c === PAPER ? "#cfd8c8" : c, -0.22);
  const lite = c === PAPER ? "#f4f7ef" : shade(c, 0.35);
  const { sw } = b;
  const knee = b.hip + (b.foot - b.hip) * 0.45;
  const top = `M${X - sw} ${b.sh + 6} Q${X - sw + 4} ${b.sh - 4} ${X - 10} ${b.sh - 6} Q${X} ${b.sh + 4} ${X + 10} ${b.sh - 6} Q${X + sw - 4} ${b.sh - 4} ${X + sw} ${b.sh + 6}`;
  const waist = b.sh + (b.hip - b.sh) * 0.62;
  const flare = (w, y, mid = waist) => `${top} L${X + sw - 5} ${mid} Q${X + sw + w * 0.5} ${mid + (y - mid) * 0.4} ${X + sw + w} ${y} Q${X} ${y + 13} ${X - sw - w} ${y} Q${X - sw - w * 0.5} ${mid + (y - mid) * 0.4} ${X - sw + 5} ${mid} Z`;
  const hem = (w, y, col, width = 5) => `<path d="M${X - sw - w} ${y - 2} Q${X} ${y + 11} ${X + sw + w} ${y - 2}" stroke="${col}" stroke-width="${width}" fill="none"/>`;
  const placket = (to) => `<path d="M${X} ${b.sh + 1}V${to}" stroke="${dark}" stroke-width="2"/>${[0, 1, 2].map((i) => `<circle cx="${X + 4}" cy="${b.sh + 14 + i * 13}" r="1.8" fill="${dark}"/>`).join("")}`;
  const collar = `<path d="M${X - 13} ${b.sh - 6}L${X} ${b.sh + 9}L${X + 13} ${b.sh - 6}" stroke="${dark}" stroke-width="4" fill="none" stroke-linejoin="round"/>`;
  switch (d.garment) {
    case "frock":
      return `<path d="${flare(17, knee)}" fill="${c}"/>${hem(17, knee, lite, 6)}<path d="M${X - sw + 4} ${waist - 1}H${X + sw - 4}" stroke="${dark}" stroke-width="6"/><path d="M${X - 15} ${b.sh - 4}Q${X} ${b.sh + 15} ${X + 15} ${b.sh - 4}" fill="${lite}"/>`;
    case "lehenga":
      return `<path d="${top} L${X + sw - 4} ${waist - 10}H${X - sw + 4}Z" fill="${dark}"/><path d="M${X - sw + 5} ${waist - 12}H${X + sw - 5}L${X + sw + 24} ${b.foot - 12}Q${X} ${b.foot + 4} ${X - sw - 24} ${b.foot - 12}Z" fill="${c}"/>${hem(24, b.foot - 16, "#d9a63a", 7)}<path d="M${X} ${waist}V${b.foot - 12}M${X - 16} ${waist}L${X - 30} ${b.foot - 12}M${X + 16} ${waist}L${X + 30} ${b.foot - 12}" stroke="${dark}" stroke-width="1.6" opacity=".55"/>`;
    case "sari": {
      const y = b.foot - 10;
      return `<path d="${flare(9, y, b.hip - 14)}" fill="${c}"/><path d="M${X - 4} ${b.hip - 4}L${X - 10} ${y + 5}M${X + 4} ${b.hip - 4}L${X + 2} ${y + 6}M${X + 11} ${b.hip - 4}L${X + 14} ${y + 5}" stroke="${dark}" stroke-width="2" opacity=".6"/>${hem(9, y - 3, "#d9a63a", 7)}<path d="M${X + sw} ${b.sh + 4}Q${X + sw - 12} ${b.sh - 9} ${X + 9} ${b.sh - 4}L${X - sw + 1} ${waist + 2}L${X - sw + 6} ${waist + 24}Q${X + 8} ${waist - 6} ${X + sw} ${b.sh + 26}Z" fill="${lite}"/><path d="M${X + sw - 1} ${b.sh + 25}Q${X + 8} ${waist - 6} ${X - sw + 6} ${waist + 23}" stroke="#d9a63a" stroke-width="4" fill="none"/><path d="M${X + sw - 3} ${b.sh + 6}Q${X + sw + 16} ${b.hip - 20} ${X + sw + 5} ${b.hip + 34}L${X + sw - 11} ${b.hip + 28}Z" fill="${lite}" stroke="${dark}" stroke-width="1" stroke-opacity=".35"/>`;
    }
    case "salwar_suit":
      return `<path d="${flare(9, knee)}" fill="${c}"/>${hem(9, knee - 2, lite)}<path d="M${X - sw + 2} ${b.sh - 1}Q${X} ${b.sh + 46} ${X + sw - 2} ${b.sh - 1}" stroke="${lite}" stroke-width="11" fill="none"/><path d="M${X + sw - 3} ${b.sh + 2}L${X + sw + 3} ${knee - 26}" stroke="${lite}" stroke-width="9" stroke-linecap="round"/>`;
    case "kurta":
      return `<path d="${flare(6, knee)}" fill="${c}"/><path d="M${X - sw - 2} ${knee}L${X - sw + 3} ${knee - 26}M${X + sw + 2} ${knee}L${X + sw - 3} ${knee - 26}" stroke="${dark}" stroke-width="2"/>${collar}${placket(b.sh + 46)}`;
    case "shirt":
      return `<path d="${flare(1, b.hip + 4)}" fill="${c}"/>${collar}<path d="M${X} ${b.sh + 8}V${b.hip + 9}" stroke="${dark}" stroke-width="2"/><path d="M${X + 9} ${b.sh + 22}h13v13h-13z" fill="none" stroke="${dark}" stroke-width="1.6"/>`;
    case "tshirt":
      return `<path d="${flare(1, b.hip + 4)}" fill="${c}"/><path d="M${X - 13} ${b.sh - 5}Q${X} ${b.sh + 11} ${X + 13} ${b.sh - 5}" stroke="${lite}" stroke-width="4" fill="none"/><path d="M${X - sw + 4} ${waist - 14}H${X + sw - 4}" stroke="${lite}" stroke-width="7" opacity=".75"/>`;
    case "sweater":
      return `<path d="${flare(2, b.hip + 6)}" fill="${c}"/><path d="M${X - 14} ${b.sh - 4}Q${X} ${b.sh + 10} ${X + 14} ${b.sh - 4}" stroke="${dark}" stroke-width="6" fill="none"/>${hem(1, b.hip + 3, dark, 7)}<path d="M${X - sw + 6} ${waist - 16}l8 8 8-8 8 8 8-8 8 8 8-8 8 8" stroke="${lite}" stroke-width="2.6" fill="none"/>`;
    default:
      return `<path d="${flare(4, b.hip + 20)}" fill="${PAPER}" stroke="${LINE}" stroke-width="1.6" stroke-dasharray="5 5"/>`;
  }
}

function hair(b, d) {
  const { r } = b;
  const y = b.head;
  if (!d.hair) return { back: "", front: `<path d="M${X - r - 1} ${y - 2}A${r + 1} ${r + 1} 0 0 1 ${X + r + 1} ${y - 2}Q${X} ${y - r * 0.7} ${X - r - 1} ${y - 2}Z" fill="${PAPER}" stroke="${LINE}" stroke-width="1.4" stroke-dasharray="4 4"/>` };
  const c = (d.age ?? 0) >= 60 ? "#c9c9c6" : "#26222a";
  const ribbon = "#e8762c";
  const cap = `<path d="M${X - r - 2} ${y + 3}A${r + 2} ${r + 3} 0 0 1 ${X + r + 2} ${y + 3}Q${X + r * 0.75} ${y - r * 0.55} ${X} ${y - r * 0.62}Q${X - r * 0.75} ${y - r * 0.55} ${X - r - 2} ${y + 3}Z" fill="${c}"/>`;
  const parting = `<path d="M${X} ${y - r - 2}V${y - r * 0.62}" stroke="${SKIN}" stroke-width="1.6"/>`;
  const plait = (s, x0) => {
    let out = "";
    for (let i = 0; i < 5; i++) out += `<ellipse cx="${x0 + s * (i * 1.6)}" cy="${y + r * 0.62 + i * 10}" rx="${6.4 - i * 0.4}" ry="6.6" fill="${c}" stroke="#00000022"/>`;
    const ey = y + r * 0.62 + 50;
    return `${out}<path d="M${x0 + s * 8} ${ey - 2}l-7-5v10zM${x0 + s * 8} ${ey - 2}l7-5v10z" fill="${ribbon}"/>`;
  };
  switch (d.hair) {
    case "bald": return { back: "", front: (d.age ?? 0) >= 45 ? `<path d="M${X - r - 1} ${y + 8}q-2-10 3-16l3 16zM${X + r + 1} ${y + 8}q2-10-3-16l-3 16z" fill="${c}"/>` : "" };
    case "short": return { back: "", front: cap };
    case "long": return { back: `<path d="M${X - r - 5} ${y}Q${X - r - 9} ${y + r * 1.7} ${X - r + 4} ${y + r * 1.9}H${X + r - 4}Q${X + r + 9} ${y + r * 1.7} ${X + r + 5} ${y}Z" fill="${c}"/>`, front: cap + parting };
    case "plait": return { back: "", front: cap + parting, over: plait(1, X + r * 0.72) };
    case "two_plaits": return { back: "", front: cap + parting, over: plait(-1, X - r * 0.92) + plait(1, X + r * 0.92) };
    default: return { back: `<circle cx="${X}" cy="${y - r - 7}" r="${r * 0.44}" fill="${c}"/>`, front: cap + parting };
  }
}

function headwear(b, d) {
  if (!d.headwear) return { back: "", front: "" };
  const c = d.headwearColour ? COLOURS[d.headwearColour].hex : "#dfe6d8";
  const dark = shade(c.startsWith("#") ? c : "#cccccc", -0.22);
  const { r } = b;
  const y = b.head;
  if (d.headwear === "turban") return { back: "", front: `<path d="M${X - r - 7} ${y - 3}Q${X - r - 9} ${y - r - 17} ${X} ${y - r - 19}Q${X + r + 9} ${y - r - 17} ${X + r + 7} ${y - 3}Q${X} ${y - r * 0.9} ${X - r - 7} ${y - 3}Z" fill="${c}"/><path d="M${X - r - 5} ${y - 8}Q${X - 6} ${y - r - 14} ${X + 14} ${y - r - 17}M${X - r - 2} ${y - 17}Q${X + 6} ${y - r - 8} ${X + r + 2} ${y - 17}M${X + r + 6} ${y - 7}Q${X + 10} ${y - r - 12} ${X - 12} ${y - r - 17}" stroke="${dark}" stroke-width="2" fill="none"/>` };
  if (d.headwear === "cap") return { back: "", front: `<path d="M${X - r - 2} ${y - 7}A${r + 2} ${r + 2} 0 0 1 ${X + r + 2} ${y - 7}Z" fill="${c}"/><path d="M${X - 4} ${y - 9}Q${X + r} ${y - 15} ${X + r + 20} ${y - 3}Q${X + r} ${y - 6} ${X - 4} ${y - 4}Z" fill="${dark}"/>` };
  return { back: `<path d="M${X - r - 8} ${y - 6}Q${X - r - 15} ${b.sh + 12} ${X - b.sw + 2} ${b.sh + 24}H${X + b.sw - 2}Q${X + r + 15} ${b.sh + 12} ${X + r + 8} ${y - 6}Z" fill="${c}"/>`, front: `<path d="M${X - r - 8} ${y + 14}Q${X - r - 9} ${y - r - 9} ${X} ${y - r - 9}Q${X + r + 9} ${y - r - 9} ${X + r + 8} ${y + 14}Q${X + r - 2} ${y - r * 0.55} ${X} ${y - r * 0.68}Q${X - r + 2} ${y - r * 0.55} ${X - r - 8} ${y + 14}Z" fill="${c}"/><path d="M${X - r - 5} ${y + 8}Q${X - r + 2} ${y - r * 0.55} ${X} ${y - r * 0.66}Q${X + r - 2} ${y - r * 0.55} ${X + r + 5} ${y + 8}" stroke="${dark}" stroke-width="2.4" fill="none"/>` };
}

function face(b, d) {
  const { r } = b;
  const y = b.head;
  if (!d.who) return `<circle cx="${X}" cy="${y}" r="${r}" fill="${PAPER}" stroke="${LINE}" stroke-width="1.6" stroke-dasharray="5 5"/><text x="${X}" y="${y + 11}" text-anchor="middle" font-size="32" font-weight="700" fill="${LINE}">?</text>`;
  const old = (d.age ?? 0) >= 60;
  return `<circle cx="${X - r}" cy="${y + 3}" r="5" fill="${SKIN_DARK}"/><circle cx="${X + r}" cy="${y + 3}" r="5" fill="${SKIN_DARK}"/><circle cx="${X}" cy="${y}" r="${r}" fill="${SKIN}"/>
    <circle cx="${X - r * 0.36}" cy="${y + 3}" r="2.7" fill="#241a18"/><circle cx="${X + r * 0.36}" cy="${y + 3}" r="2.7" fill="#241a18"/>
    <path d="M${X - r * 0.52} ${y - 6}q5-4 10-1M${X + r * 0.52} ${y - 6}q-5-4-10-1" stroke="${old ? "#b9b5ae" : "#3a2620"}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M${X} ${y + 6}q3 4-1 5" stroke="${SKIN_DARK}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M${X - 6} ${y + r * 0.6}q6 4 12 0" stroke="#5d2f24" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    ${old ? `<path d="M${X - r * 0.8} ${y + 8}q5 2 6 6M${X + r * 0.8} ${y + 8}q-5 2-6 6" stroke="${SKIN_DARK}" stroke-width="1.5" fill="none"/>` : ""}`;
}

function extras(b, d, limb) {
  const has = (k) => d.things?.includes(k) || d.marks?.includes(k);
  const { r } = b;
  const y = b.head;
  const out = [];
  const back = [];
  const grey = (d.age ?? 0) >= 60 ? "#d5d3ce" : "#2b2320";
  const [lx, ly] = limb.hand(-1);
  const [rx, ry] = limb.hand(1);
  if (has("tilak")) out.push(`<path d="M${X} ${y - r * 0.55}v9" stroke="#d6322c" stroke-width="4.4" stroke-linecap="round"/>`);
  if (has("beard")) out.push(`<path d="M${X - r + 2} ${y + 6}Q${X - r + 6} ${y + r + 14} ${X} ${y + r + 16}Q${X + r - 6} ${y + r + 14} ${X + r - 2} ${y + 6}Q${X + r * 0.5} ${y + r * 0.45} ${X} ${y + r * 0.42}Q${X - r * 0.5} ${y + r * 0.45} ${X - r + 2} ${y + 6}Z" fill="${grey}"/><path d="M${X - 6} ${y + r * 0.66}q6 4 12 0" stroke="#b56b58" stroke-width="2.4" fill="none"/>`);
  if (has("moustache")) out.push(`<path d="M${X} ${y + r * 0.42}q-7-3-14 4q9 1 14-1q5 2 14 1q-7-7-14-4z" fill="${grey}"/>`);
  if (has("spectacles")) out.push(`<g fill="#ffffff44" stroke="#22262e" stroke-width="2.2"><circle cx="${X - r * 0.38}" cy="${y + 3}" r="8"/><circle cx="${X + r * 0.38}" cy="${y + 3}" r="8"/><path d="M${X - 3} ${y + 2}h6M${X - r * 0.38 - 8} ${y + 2}L${X - r} ${y}M${X + r * 0.38 + 8} ${y + 2}L${X + r} ${y}" fill="none"/></g>`);
  if (has("necklace")) out.push(`<path d="M${X - 14} ${b.sh - 3}Q${X} ${b.sh + 24} ${X + 14} ${b.sh - 3}" stroke="#e2b13c" stroke-width="3" fill="none"/><circle cx="${X}" cy="${b.sh + 11}" r="4.4" fill="#e2b13c"/>`);
  if (has("prayer_beads")) out.push(`<path d="M${X - 16} ${b.sh - 3}Q${X - 13} ${b.sh + 56} ${X} ${b.sh + 60}Q${X + 13} ${b.sh + 56} ${X + 16} ${b.sh - 3}" stroke="#5c2f1b" stroke-width="6" stroke-dasharray=".1 7.4" stroke-linecap="round" fill="none"/>`);
  if (has("bangles")) for (const [hx, hy, s] of [[lx, ly, 1], [rx, ry, -1]]) out.push(`<g stroke-width="2.6" fill="none"><path d="M${hx + s * 7} ${hy - 12}l${-s * 12} -4" stroke="#d63a67"/><path d="M${hx + s * 8} ${hy - 17}l${-s * 12} -4" stroke="#e2b13c"/><path d="M${hx + s * 9} ${hy - 22}l${-s * 12} -4" stroke="#2f9b67"/></g>`);
  if (has("henna")) for (const [hx, hy] of [[lx, ly], [rx, ry]]) out.push(`<g fill="#5b1f14"><circle cx="${hx}" cy="${hy}" r="2.6"/><circle cx="${hx - 4}" cy="${hy - 3}" r="1.3"/><circle cx="${hx + 4}" cy="${hy - 3}" r="1.3"/><circle cx="${hx}" cy="${hy + 5}" r="1.3"/><circle cx="${hx}" cy="${hy - 6}" r="1.3"/></g>`);
  if (has("tattoo")) out.push(`<path d="M${rx - 5} ${ry - 26}l3 5 5-1-3 4 3 4-5-1-3 4-1-5-5-1 5-3z" fill="#22405f"/>`);
  if (has("bandage")) out.push(`<g transform="rotate(-14 ${lx} ${ly - 24})"><rect x="${lx - 8}" y="${ly - 32}" width="20" height="14" rx="3" fill="#fffdf6" stroke="#cbbfa8"/><path d="M${lx - 3} ${ly - 32}v14M${lx + 7} ${ly - 32}v14" stroke="#cbbfa8" stroke-width="1.6"/></g>`);
  const gap = b.leg * 0.72;
  if (has("anklets")) out.push(`<g stroke="#f3f5f7" stroke-width="3.6" fill="none"><path d="M${X - gap - b.leg / 2 - 2} ${b.foot - 14}h${b.leg + 4}M${X + gap - b.leg / 2 - 2} ${b.foot - 14}h${b.leg + 4}"/></g><g fill="#c7ced6">${[-1, 1].map((s) => [-5, 0, 5].map((o) => `<circle cx="${X + s * gap + o}" cy="${b.foot - 10}" r="1.9"/>`).join("")).join("")}</g>`);
  if (has("limp")) out.push(`<path d="M${X + gap + 20} ${b.foot + 2}q7-8 0-16M${X + gap + 28} ${b.foot + 4}q10-11 0-22" stroke="#d6322c" stroke-width="2.4" fill="none" stroke-linecap="round"/>`);
  if (has("cloth_bag")) { back.push(""); out.push(`<path d="M${X - b.sw + 3} ${b.sh}L${X + b.sw + 6} ${b.hip - 6}" stroke="#8b5a2b" stroke-width="4"/><path d="M${X + b.sw - 12} ${b.hip - 10}h32l4 36h-40z" fill="#c98a3f"/><path d="M${X + b.sw - 10} ${b.hip + 2}h30" stroke="#8b3f2b" stroke-width="4" stroke-dasharray="4 4"/>`); }
  if (has("backpack")) { back.push(`<rect x="${X - b.sw - 9}" y="${b.sh + 2}" width="${b.sw * 2 + 18}" height="${b.hip - b.sh + 2}" rx="16" fill="#3f6d73"/>`); out.push(`<path d="M${X - b.sw + 8} ${b.sh}q-3 26 0 46M${X + b.sw - 8} ${b.sh}q3 26 0 46" stroke="#2c4f54" stroke-width="7" fill="none"/>`); }
  if (has("blanket")) out.push(`<path d="M${X - b.sw - 4} ${b.sh + 4}Q${X - b.sw + 8} ${b.sh - 10} ${X - 8} ${b.sh - 1}L${X - 12} ${b.hip}H${X - b.sw - 8}Z" fill="#8f3b4a"/><path d="M${X - b.sw - 6} ${b.hip - 14}h${b.sw - 6}M${X - b.sw - 6} ${b.hip - 24}h${b.sw - 5}" stroke="#f0d9a8" stroke-width="3"/>`);
  // Things held in a hand take the first free hand, then the ground beside the feet.
  const held = {
    balloon: (x, yy, s) => `<path d="M${x} ${yy}Q${x + s * 10} ${yy - 70} ${x + s * 14} ${Math.max(96, y - 28) + 22}" stroke="#5e6b74" stroke-width="1.6" fill="none"/><ellipse cx="${x + s * 14}" cy="${Math.max(74, y - 50) + 16}" rx="21" ry="26" fill="#e5533d"/><path d="M${x + s * 14 - 9} ${Math.max(74, y - 50) + 6}q3-8 9-9" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    toy: (x, yy) => `<path d="M${x} ${yy + 12}V${yy - 40}" stroke="#7b5236" stroke-width="3"/><g transform="translate(${x} ${yy - 42})">${["#e5533d", "#f0bf3a", "#3f8a55", "#2f62a8"].map((c, i) => `<path transform="rotate(${i * 90})" d="M0 0Q4-18 17-15Q14-3 0 0Z" fill="${c}"/>`).join("")}<circle r="3" fill="#fff"/></g>`,
    walking_stick: (x, yy, s) => `<path d="M${x + s * 4} ${b.foot + 3}L${x} ${yy - 12}q${s * 1}-11 ${-s * 10}-10" stroke="#6b4226" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    steel_tiffin: (x, yy) => `<path d="M${x - 9} ${yy + 12}V${yy}h18v12" stroke="#7d8790" stroke-width="3" fill="none"/>${[0, 1, 2].map((i) => `<rect x="${x - 13}" y="${yy + 11 + i * 11}" width="26" height="10" rx="3" fill="${i % 2 ? "#c9d1d8" : "#dfe5ea"}" stroke="#8a949d"/>`).join("")}`,
    water_bottle: (x, yy) => `<rect x="${x - 7}" y="${yy - 4}" width="14" height="32" rx="5" fill="#6fb7d6" stroke="#3b7f9c"/><rect x="${x - 4.5}" y="${yy - 11}" width="9" height="8" rx="2" fill="#2f62a8"/>`,
    umbrella: (x, yy, s) => `<path d="M${x + s * 3} ${b.foot + 1}L${x} ${yy}q0-13 ${-s * 9}-11" stroke="#30343c" stroke-width="3.4" fill="none"/><path d="M${x} ${yy + 6}l${s * 10} 14l${-s * 7} ${(b.foot - yy) * 0.72}l${-s * 10} ${-(b.foot - yy) * 0.7}z" fill="#374f8a"/>`,
  };
  const spots = [[rx, ry, 1], [lx, ly, -1], [X + 82, b.foot - 34, 1], [X - 82, b.foot - 34, -1]];
  for (const k of ["walking_stick", "balloon", "umbrella", "steel_tiffin", "toy", "water_bottle"]) if (has(k)) out.push(held[k](...spots.shift()));
  return { back: back.join(""), front: out.join("") };
}

/** The figure as SVG markup. Every value comes from the closed vocabulary, never from free text. */
export function figure(d = {}, view = "0 0 240 356") {
  const b = build(d);
  const limb = limbs(b, d);
  const h = hair(b, d);
  const w = headwear(b, d);
  const e = extras(b, d, limb);
  const neck = `<path d="M${X} ${b.head + b.r - 6}V${b.sh + 4}" stroke="${d.who ? SKIN_DARK : PAPER}" stroke-width="17"/>`;
  return `<svg viewBox="${view}" role="img" aria-label="${inWordsLabel(d)}" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="${X}" cy="${b.foot + 5}" rx="58" ry="8" fill="#0b1a2a" opacity=".28"/>
    ${e.back}${w.back}${h.back}${legs(b, d)}${neck}${garment(b, d)}${limb.arms}${face(b, d)}${h.front}${w.front}${h.over ?? ""}${e.front}</svg>`;
}
