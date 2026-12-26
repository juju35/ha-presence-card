// ---------------------------------------------------------------------------
// The picture of the header: the house, a window for everyone
// ---------------------------------------------------------------------------
import { dotSvg, fadeSvg, glowSvg, glyphSvg, labelSvg, mixHex, nextId, pairs, pathSvg, rectSvg, seq } from "./scene-kit.js";
import { PEOPLE_FIGURES, personSvg } from "./scene-people.js";

// The cat, sitting with the family or asleep in the empty house.
export const catSvg = (k, x, asleep) => {
  const c = k("#4a4f57", "#8b93a3");
  if (asleep) {
    return `<g class="pr-cat asleep" transform="translate(${x} 80)"><ellipse cx="0" cy="-8" rx="21" ry="9" fill="${c}"/>` +
      dotSvg(-15, -12, 7.5, c) + pathSvg("M-21 -16l-.6 -7l6 3.6ZM-13 -19l3 -5.4l2 6.4Z", c) + pathSvg("M20 -7q6 6 -8 6.4h-18", "none", c, 4) +
      pathSvg("M-19 -11q1.6 1.6 3.2 0M-13.6 -11q1.6 1.6 3.2 0", "none", k("#fff", "#1b2235"), 1.2) + "</g>" + labelSvg(x + 10, 52, "z", 13, k("#56637a", "#a9b5c9")) +
      labelSvg(x + 20, 40, "z", 17, k("#56637a", "#a9b5c9"));
  }
  return `<g class="pr-cat" transform="translate(${x} 80)"><g class="pr-tail">` + pathSvg("M9 -5q12 0 8 -17", "none", c, 3.4) +
    "</g>" + pathSvg("M-8 0q-2 -17 5 -17q12 0 13 17Z", c) + dotSvg(-3, -20, 6.6, c) + pathSvg("M-9 -23l-1 -8l6.4 4ZM1 -26l4.6 -4.6l-.4 8Z", c) +
    pathSvg("M-8 -23.4l-.6 -4.4l3 2.4ZM1.6 -24.6l2 -2.6l0 4Z", "#e8a7a0") + dotSvg(-5.4, -20.4, 1.5, "#ffe27a") + dotSvg(-0.6, -20.4, 1.5, "#ffe27a") +
    dotSvg(-5.4, -20.4, 0.6, "#1d1510") + dotSvg(-0.6, -20.4, 0.6, "#1d1510") + pathSvg("M-4 -17.6h2l-1 1Z", "#f09a9a") +
    pathSvg("M-7 -17l-5 -1M-7 -16l-5 .6M1 -17l5 -1M1 -16l5 .6", "none", k("#dfe5eb", "#eef1f4"), 0.5) + pathSvg("M-6.4 -13.6q3.4 2 7 0", "none", "#e53935", 1.5) +
    dotSvg(-3, -11.6, 1.2, "#ffd257") + "</g>";
};

// Where someone is, on their dark window.
export const badgeSvg = (x, y, ic, c, k) =>
  dotSvg(x, y, 10.5, c, `stroke="${k("#ffffff", "#1b2235")}" stroke-width="2"`) + glyphSvg(ic, x - 6.8, y - 6.8, 13.6, "#fff");

const STATES = { zone: "#0a84d6", back: "#2e9e44" };
const clipped = (x, y, w, h, rx, svg) => {
  const id = nextId();
  return `<clipPath id="${id}">${rectSvg(x, y, w, h, "#fff", rx)}</clipPath><g clip-path="url(#${id})">${svg}</g>`;
};

// The windows: how far apart, how wide, and the size of the people in them, by their number.
const WINDOWS = { 1: [48, 38, 0.93], 2: [48, 38, 0.93], 3: [48, 38, 0.93], 4: [41, 34, 0.88], 5: [36, 30.5, 0.8], 6: [33, 28, 0.74] };
const TOP = 25;
const HEIGHT = 47;

// The geraniums of a window with someone behind it.
const flowersSvg = (x, w, k) => {
  const n = Math.round(w / 4.6);
  const at = seq(n).map((i) => x - w / 2 + (w * (i + 0.5)) / n);
  return at.map((fx, i) => pathSvg(`M${fx - 2.6} 72.500q.4 -3 2.600 -3.400q2.200 .4 2.600 3.400Z`, k(i % 2 ? "#4c9a4f" : "#3d8644", i % 2 ? "#37704a" : "#2d5f3f"))).join("") +
    at.map((fx, i) => dotSvg(fx, 68.6 + (i % 2) * 1.5, 1.6, k(["#f0435a", "#ff7d92", "#ffffff"][i % 3], ["#c43a50", "#cf6b7e", "#c9d0de"][i % 3])) + dotSvg(fx, 68.6 + (i % 2) * 1.5, 0.5, "#ffd257")).join("") +
    rectSvg(x - w / 2 - 1, 71.4, w + 2, 5.4, k("#a8653c", "#6e4530"), 1.4) + rectSvg(x - w / 2 - 1, 71.4, w + 2, 1.5, k("#c98352", "#8a5a3f"), 0.7) + pathSvg(`M${x - w / 2 + 3} 74.800h${w - 6}`, "none", k("#8a4f2d", "#523322"), 0.7);
};

// Curtains open on the room, held by their ties, on their rail.
const openCurtains = (l, w, curtain, fold, tie, rail) => {
  const side = (d) => {
    const e = d < 0 ? l : l + w;
    return pathSvg(`M${e} ${TOP}h${-d * 8}q${d * 0.500} 15 ${d * 5} 22q${d * 2} 8 ${d * 1.500} 25h${d * 1.500}Z`, curtain) + pathSvg(`M${e - d * 5.400} ${TOP + 1}q0 13 ${d * 3.600} 20M${e - d * 2.600} ${TOP + 1}q-.2 12 ${d * 1.300} 18`, "none", fold, 0.8) + pathSvg(`M${e - d * 3.600} ${TOP + 22}h${d * 4}`, "none", tie, 1.6);
  };
  return side(-1) + side(1) + pathSvg(`M${l} ${TOP + 1}h${w}`, "none", rail, 1.6);
};

// Whoever may be there or not: their shadow, a sign in place of the face. Unknown, orange in a dim light; unavailable,
// blue grey in a cold room. The colours are [day, night].
const SHADOWS = {
  unknown: { room: ["#e8cfa0", "#6a5a48"], shadow: ["#b45309", "#b45309"], light: ["#fff3cf", "#ffd98a"] },
  unavailable: { room: ["#a9b8c8", "#26334f"], shadow: ["#5a6d84", "#6379a6"] },
};
const shadowSvg = (k, l, w, x, z, q) => {
  const { room, shadow, light } = SHADOWS[q.state];
  const curtain = k("#dfe6ee", "#3d4d6d");
  const fold = mixHex(curtain, "#1b2a45", 0.3);
  const person = personSvg(x, TOP + 20, z, q.figure).replace("data-figure", "data-shadow").replace(/#[0-9a-f]{6}\b/gi, k(...shadow));
  const size = 19.5 * z;
  return rectSvg(l, TOP, w, HEIGHT, k(...room)) + (light ? glowSvg(x, TOP + 14, w * 0.7, k(...light), k(0.8, 0.5)) : "") + person +
    glyphSvg(q.badge, x - size / 2, TOP + 20.5 - size / 2, size, "#ffffff") + openCurtains(l, w, curtain, fold, fold, k("#7d8ea3", "#59688a"));
};

// One window: lit, its curtains open on whoever is home; dark, its curtains drawn, for whoever is not; a shadow when unknown.
const windowSvg = (k, x, w, z, q, shutters) => {
  const l = x - w / 2;
  const home = q.state === "home";
  const trim = k("#ffffff", "#b9c3d4");
  const shade = k("#d3c6b2", "#59617a");
  let o = "";
  if (shutters) {
    for (const sx of [l - 7.5, l + w + 2.5]) {
      o += rectSvg(sx, TOP - 1.5, 5, HEIGHT + 2, k("#4f8f8a", "#345f63"), 0.8) + pathSvg(seq(9).map((i) => `M${sx + 1} ${TOP + 2 + i * 5}h3`).join(""), "none", k("#3d7672", "#274a4f"), 1);
    }
  }
  o += rectSvg(l - 2.2, TOP - 2.2, w + 4.4, HEIGHT + 4.4, trim, 2.4, `stroke="${shade}" stroke-width=".6"`);
  const curtain = home ? k("#fffaf0", "#ffe9c4") : k("#b9cbdc", "#3d4d6d");
  const fold = mixHex(curtain, home ? "#c98a4a" : "#1b2a45", home ? 0.28 : 0.3);
  let inside;
  if (home) {
    const p = PEOPLE_FIGURES[q.figure];
    const paper = k(p.paper[0], p.paper[1]);
    const stripes = pathSvg(seq(Math.ceil(w / 6)).map((i) => `M${l + 3 + i * 6} ${TOP}V${TOP + HEIGHT}`).join(""), "none", mixHex(paper, "#ffffff", 0.35), 1.6);
    inside = rectSvg(l, TOP, w, HEIGHT, paper) + stripes + glowSvg(x, TOP + 12, w * 0.8, k("#fff6d0", "#fff0b8"), k(0.75, 0.7)) + personSvg(x, TOP + 20, z, q.figure) + openCurtains(l, w, curtain, fold, k("#e0913c", "#c98034"), "#a9713f");
  } else if (SHADOWS[q.state]) {
    inside = shadowSvg(k, l, w, x, z, q);
  } else {
    const n = Math.round(w / 5);
    const folds = seq(1, n).map((i) => `M${l + (w * i) / n} ${TOP + 3}q${i % 2 ? 0.9 : -0.9} 20 0 ${HEIGHT}`).join("");
    inside = rectSvg(l, TOP, w, HEIGHT, k("#6f8aa5", "#1a2540")) + rectSvg(l, TOP + 2, w, HEIGHT, curtain) + pathSvg(folds, "none", fold, 1.1) + pathSvg(`M${x} ${TOP + 3}V${TOP + HEIGHT}`, "none", mixHex(fold, "#000000", 0.25), 1.2) +
      rectSvg(l, TOP + HEIGHT - 5, w, 1.4, mixHex(curtain, "#ffffff", 0.4)) + pathSvg(`M${l} ${TOP + 1.500}h${w}`, "none", k("#7d8ea3", "#59688a"), 1.8);
  }
  // The shade of the frame on the glass, and its reflections.
  inside += rectSvg(l, TOP, w, 2.2, "#000", 0, 'opacity=".18"') + rectSvg(l, TOP, 1.4, HEIGHT, "#000", 0, 'opacity=".1"') + pathSvg(`M${l - 6} ${TOP + 34}L${l + w * 0.5} ${TOP - 6}M${l + w * 0.6} ${TOP + HEIGHT + 4}L${l + w + 6} ${TOP + 24}`, "none", "#ffffff", home ? 2.6 : 4, `opacity="${home ? 0.2 : k(0.26, 0.09)}"`);
  o += clipped(l, TOP, w, HEIGHT, 1.4, inside);
  if (home) return o + flowersSvg(x, w, k);
  o += rectSvg(l - 3.6, TOP + HEIGHT + 1, w + 7.2, 3, trim, 1, `stroke="${shade}" stroke-width=".5"`);
  if (STATES[q.state]) {
    o += dotSvg(x, TOP + 24, 13, STATES[q.state], 'opacity=".28"') + badgeSvg(x, TOP + 24, q.badge, STATES[q.state], k);
  }
  return o;
};

// The front door, its lantern lit at night while someone is home, or for whoever is on their way back.
const doorSvg = (k, x, lit) => {
  const door = k("#2f6f73", "#23494f");
  const trim = k("#ffffff", "#b9c3d4");
  const [hi, lo] = [mixHex(door, "#ffffff", 0.18), mixHex(door, "#000000", 0.28)];
  return rectSvg(x - 11.5, 27, 23, 52, trim, 1.6) + rectSvg(x - 9, 29.5, 18, 48, door, 0.8) + pathSvg(`M${x - 6} 43v-5a6 6 0 0 1 12 0v5Z`, lit ? "#ffe08a" : k("#bfe0f2", "#33476a"), trim, 1) + pathSvg(`M${x} 32v11M${x - 6} 38.500h12`, "none", trim, 0.9) +
    [x - 6.5, x + 0.8].map((dx) => rectSvg(dx, 47, 5.7, 11, hi, 0.6, `stroke="${lo}" stroke-width=".7"`) + rectSvg(dx, 61, 5.7, 13, hi, 0.6, `stroke="${lo}" stroke-width=".7"`)).join("") + dotSvg(x + 7.2, 59.5, 1.2, "#ffd257") + rectSvg(x - 2.4, 44.4, 4.8, 1.3, "#ffd257", 0.6) +
    rectSvg(x - 13.5, 77, 27, 3.4, k("#c3c7cd", "#6a7388"), 0.8) + rectSvg(x - 8, 75.4, 16, 1.9, k("#a8653c", "#6e4530"), 0.8) +
    (lit ? glowSvg(x, 24, 17, "#ffd76a", 0.95) : "") + pathSvg(`M${x} 18.500v2.500M${x - 2.600} 21.200h5.200l1 5h-7.200Z`, lit ? "#ffe9a0" : k("#dfe8ee", "#59688a"), k("#3d4652", "#8a94a8"), 0.9);
};

const roofSvg = (k, l, r) => {
  const tile = k("#c2583c", "#70392f");
  const [dark, light] = [mixHex(tile, "#000000", 0.2), mixHex(tile, "#ffffff", 0.14)];
  const rows = seq(6).map((j) => {
    const y = 18 - j * 6;
    const [a, b] = [l - 8 + j * 4.2, r + 8 - j * 4.2];
    const shift = (j % 2) * 3.5;
    const scales = seq(Math.floor((b - a - shift) / 7)).map((i) => `M${a + shift + i * 7} ${y - 5}v2.600a3.500 3.200 0 0 0 7 0v-2.600`).join("");
    const odd = seq(Math.floor((b - a - shift) / 7)).filter((i) => (i * 7 + j * 3) % 11 === 0).map((i) => `M${a + shift + i * 7} ${y - 5}v2.600a3.500 3.200 0 0 0 7 0v-2.600Z`).join("");
    return pathSvg(odd, light) + pathSvg(scales, "none", dark, 0.8);
  });
  const id = nextId();
  const shape = `M${l - 9} 18L${l + 17} -20H${r - 17}L${r + 9} 18Z`;
  return pathSvg(shape, tile) + `<clipPath id="${id}"><path d="${shape}"/></clipPath><g clip-path="url(#${id})">${rows.join("")}</g>` + rectSvg(l - 10, 17, r - l + 20, 3.4, k("#f4f6f8", "#8f9ab0"), 1.6) + rectSvg(l - 10, 19.4, r - l + 20, 1, "#000", 0.5, 'opacity=".2"');
};

const wallSvg = (k, l, r) => {
  const wall = k("#f3dfbd", "#4b4860");
  const joint = mixHex(wall, "#6b4a2a", k(0.16, 0.25));
  const bricks = seq(7).map((j) => `M${l} ${28 + j * 6}H${r}`).join("");
  const ends = seq(26).map((i) => {
    const [bx, j] = [l + 6 + ((i * 53) % Math.max(8, Math.floor(r - l - 14))), (i * 5) % 7];
    return `M${bx} ${28 + j * 6}v6`;
  }).join("");
  const stone = k("#b9b2a6", "#5d6075");
  const quoins = [l, r - 6].map((x) => seq(5).map((i) => rectSvg(x + (i % 2 && x === r - 6 ? 1.6 : 0), 21 + i * 10.6, i % 2 ? 4.4 : 6, 9.4, k("#e2c79c", "#5e5a74"), 0.8)).join("")).join("");
  return rectSvg(l, 18, r - l, 62, wall) + fadeSvg(`M${l} 20H${r}V34H${l}Z`, "#000000", 0.2, 0) + pathSvg(bricks + ends, "none", joint, 0.6) + quoins + rectSvg(l - 1.5, 74.5, r - l + 3, 5.8, stone, 1) +
    pathSvg(seq(Math.floor((r - l) / 11)).map((i) => `M${l + 7 + i * 11} 75v5`).join(""), "none", mixHex(stone, "#000000", 0.2), 0.8);
};

// The household: the house, a window for each of its people (six at most), the front door when there is room for it, the cat.
export const householdScene = (k, sts) => {
  const people = sts.slice(0, 6);
  const n = Math.max(1, people.length);
  const [step, w, z] = WINDOWS[n];
  const some = people.some((q) => q.state === "home");
  const back = people.some((q) => q.state === "back");
  const door = n < 5;
  const r = { 5: 427, 6: 428 }[n] ?? 423;
  const l = r - n * step - (door ? 29 : 7) - (n < 4 ? 7 : 0);
  const x0 = l + (n < 4 ? 5 : 3) + step / 2;
  let o = (some ? glowSvg((l + r) / 2, 50, (r - l) * 0.72, "#ffd76a", k(0.25, 0.4), 70) : "") + wallSvg(k, l, r) + roofSvg(k, l, r);
  // The light of the windows on the lawn.
  if (some && k.n) o += people.map((q, i) => (q.state === "home" ? fadeSvg(`M${x0 + i * step - w / 2} 80h${w}l7 10h${-w - 14}Z`, "#ffd76a", 0.5, 0.05) : "")).join("");
  for (const [i, q] of pairs(people)) o += windowSvg(k, x0 + i * step, w, z, q, n < 4);
  if (door) o += doorSvg(k, r - 15.5, back || (some && k.n));
  // Bushes at the foot of the walls.
  o += [[l - 3, 1], [r + 2, 0.8]].map(([x, s]) => [[-5, 0, 5], [1, -3, 6], [7, 0, 5]].map(([dx, dy, rr]) => dotSvg(x + dx * s, 78 + dy * s, rr * s, k("#5aa052", "#2f6047"))).join("") + dotSvg(x - 1, 74.5, 1, k("#ffffff", "#aab6cc")) + dotSvg(x + 4, 77, 1, k("#ffd1dc", "#aab6cc"))).join("");
  if (!some && people.every((q) => q.state === "away")) return o + `<g transform="translate(74 16) scale(.8)">${catSvg(k, 346, true)}</g>`;
  return o + (some ? `<g transform="translate(110.5 20) scale(.75)">${catSvg(k, 440, false)}</g>` : "");
};
