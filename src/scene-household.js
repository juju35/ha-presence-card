// ---------------------------------------------------------------------------
// The picture of the header: the house and everyone in it
// ---------------------------------------------------------------------------
import { dotSvg, glowSvg, glyphSvg, labelSvg, mixHex, muted, pairs, pathSvg, rectSvg, seq, shadowSvg } from "./scene-kit.js";

// [height, hair, skin, clothes, long hair]
export const PEOPLE_FIGURES = {
  "man": [1, "#4a3324", "#f2c9a0", "#2f80ed", 0],
  "woman": [0.96, "#b5651d", "#e8b48c", "#e5484d", 1],
  "boy": [0.78, "#2b2b2b", "#c68a5e", "#43a047", 0],
  "girl": [0.66, "#e0b04a", "#f5d3b3", "#f5a623", 1],
  "grandfather": [1, "#6b6f76", "#eec39a", "#7f77dd", 0],
  "grandmother": [0.9, "#b9bec8", "#d9a273", "#00a3a3", 1],
};
const LEGS = "M-6 -30h12v25q0 3 -2.6 3h-1.8q-1.4 0 -1.6 -3l-.4 -13h-.8l-.4 13q-.2 3 -1.6 3h-1.8q-2.6 0 -2.6 -3Z";
const TORSO = "M-11 -44q0 -6 6 -6h10q6 0 6 6l1 15q0 2.4 -2 2.4t-2.2 -2.2l-.9 -9v12q0 1.6 -1.6 1.6h-10.6q-1.6 0 -1.6 -1.6v-12l-.9 9q-.2 2.2 -2.2 2.2t-2 -2.4Z";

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

// A person, standing at x: in colour at home; an outline otherwise, dashed when away or unknown.
export const figureSvg = (k, x, f, st, big) => {
  let o, g;
  const [h, hair, skin, shirt, long_] = f;
  const z_ = h * big;
  const y = 80;
  if (st === "home") {
    o = `${shadowSvg(x, 11 * z_, k)}<g transform="translate(${x} ${y}) scale(${z_})"><g class="pr-body">`;
    if (long_) {
      o += pathSvg("M-8 -46v-10a8 8.4 0 0 1 16 0v10q-8 3 -16 0Z", hair);
    }
    o += pathSvg(LEGS, k("#33475f", "#2a3b55")) + pathSvg("M0 -26v24", "none", k("#22324a", "#1a2740"), 1) + rectSvg(-6.6, -3.4, 6.4, 3.8, "#6b4630", 1.6) +
      rectSvg(0.2, -3.4, 6.4, 3.8, "#6b4630", 1.6) + pathSvg("M-6.4 0h6M.4 0h6", "none", "#f3ede2", 1) + pathSvg(TORSO, shirt) +
      pathSvg("M-5.4 -42v12M5.4 -42v12", "none", mixHex(shirt, "#000000", 0.2), 0.9) + pathSvg("M-3.2 -49.6q3.2 4 6.4 0", "none", mixHex(shirt, "#ffffff", 0.45), 1.5) +
      (!long_ ? rectSvg(1.6, -42, 3.6, 3.6, mixHex(shirt, "#ffffff", 0.25), 0.6) : pathSvg("M-6 -34h12", "none", mixHex(shirt, "#ffffff", 0.4), 1.6)) +
      dotSvg(-11.4, -27.6, 1.9, skin) + dotSvg(11.4, -27.6, 1.9, skin) + rectSvg(-2.2, -52, 4.4, 4, skin) + dotSvg(0, -56, 6.8, skin) +
      pathSvg("M-7.2 -56q-.8 -8.8 7.2 -8.8t7.2 8.8q-1.6 -4.6 -5 -5q-5 1.4 -9.4 5Z", hair) + dotSvg(-4.2, -53.4, 1.3, "#ff8f7a", 'opacity=".45"') +
      dotSvg(4.2, -53.4, 1.3, "#ff8f7a", 'opacity=".45"') + dotSvg(-2.5, -55.4, 0.95, "#2b2118") + dotSvg(2.5, -55.4, 0.95, "#2b2118") +
      pathSvg("M-2.3 -52.6q2.3 2 4.6 0", "none", "#8a3d32", 1);
    return `${o}</g></g>`;
  }
  const c = { away: k("#8592a5", "#7c8aa3"), zone: "#0a84d6", back: "#2e9e44", unknown: "#f59e0b" }[st];
  const fl = mixHex(k.wall, c, st === "away" ? 0.16 : 0.34);
  if (st === "away" || st === "unknown") {
    g = pathSvg("M-6 -27l-4.4 -1.2q-1.8 -.6 -1.6 -2.6l1 -13q0 -6 6 -6h1a7.4 7.4 0 1 1 8 0h1q6 0 6 6l1 13q.2 2 -1.6 2.6l-4.4 1.2v24q0 2 -2 2h-3l-1 -15l-1 15h-3q-2 0 -2 -2Z", fl, c, 1.9, 'stroke-dasharray="3.2 3"');
  } else {
    g = pathSvg(LEGS, c, c, 3.4) + pathSvg(TORSO, c, c, 3.4) + dotSvg(0, -56, 8.6, c) + pathSvg(LEGS, fl) + pathSvg(TORSO, fl) + dotSvg(0, -56, 6.8, fl);
  }
  return `<g transform="translate(${x} ${y}) scale(${z_})">${g}</g>`;
};

// Where someone is, on their outline.
export const badgeSvg = (x, y, ic, c, k) =>
  dotSvg(x, y, 10.5, c, `stroke="${k("#ffffff", "#1b2235")}" stroke-width="2"`) + glyphSvg(ic, x - 6.8, y - 6.8, 13.6, "#fff");

// The household: the house, a quiet shape lit from inside as soon as someone is home, and everyone in it.
export const householdScene = (k, sts) => {
  let x, f, top;
  const n = sts.length;
  const hm = [...sts].filter((q) => q.state === "home").map((q) => q).length;
  const wm = k("#fff0b0", "#ffcf6b");
  const rf = muted(k, "#c8694c", 0.3);
  const rd = mixHex(rf, "#000000", 0.2);
  let o = muted(k, rectSvg(386, -4, 13, 24, "#b5694f") + pathSvg("M386 3h13M386 10h13M392 -4v7M390 3v7", "none", "#8f4c3a", 0.8), 0.25);
  o += muted(k, [203, 427, 436, 445].map((x) => pathSvg(`M${x} 80V67h2l2 -4l2 4h2V80Z`, "#ffffff")).join("") + pathSvg("M200 71h14M425 71h31M200 76h14M425 76h31", "none", "#e6ebf0", 1.6), k(0.1, 0.4));
  o += pathSvg("M216 80V38L318 -7L420 38V80Z", k("#e9dfcf", "#1a2030")) + pathSvg(seq(4).map((j) => `M224 ${46 + j * 7}H412`).join(""), "none", k.t, 0.6);
  if (hm) {
    o += pathSvg("M222 80V41L318 -1L414 41V80Z", wm, null, 1, `opacity="${k(0.34, 0.1) + 0.05 * Math.min(hm, 4) * k(1, 0.5)}"`) + glowSvg(318, 46, 125, wm, k(0.9, 0.42), 64);
  }
  o += muted(k, rectSvg(232, 46, 17, 15, "#9fcdec", 0.6, 'stroke="#ffffff" stroke-width="1.8"') + pathSvg("M240.5 46v15", "none", "#ffffff", 1.2) + rectSvg(388, 46, 17, 13, "#ffffff", 0.6, 'stroke="#c99a68" stroke-width="1.4"') + pathSvg("M390 57l5 -6l3 3l3 -3l3 6Z", "#8fcb9f") + pathSvg("M318 2v9", "none", "#59636f", 1.2) + pathSvg("M309 17q0 -7 9 -7t9 7Z", "#e8705a"), k(0.35, 0.4)) +
    (hm ? glowSvg(318, 18, 26, "#ffe39a", 0.8) : "") + `<ellipse cx="318" cy="80.4" rx="86" ry="2" fill="${muted(k, "#d98b6a", 0.35)}"/>`;
  o += pathSvg("M206 41L318 -11L430 41L424 45L318 -4L212 45Z", rf) + pathSvg(seq(12).map((j) => `M${214 + j * 9} ${42.2 - j * 4.18}l-1 -4M${422 - j * 9} ${42.2 - j * 4.18}l1 -4`).join(""), "none", rd, 1);
  const sp = { 1: 0, 2: 52, 3: 44, 4: 40, 5: 34, 6: 29 }[Math.min(n, 6)];
  const w = sp * (Math.min(n, 6) - 1);
  const cx = 318 - (n > 1 ? 6 : 0);
  const x0 = cx - w / 2;
  const big = n <= 4 ? 1.15 : 1.06;
  if (hm === 0 && [...sts].every((q) => q.state === "away")) {
    return o + rectSvg(292, 68, 76, 11, k.t2, 5.5) + catSvg(k, 330, true);
  }
  for (const [i, q] of pairs([...sts.slice(0, 6)])) {
    x = x0 + i * sp;
    f = PEOPLE_FIGURES[q.figure];
    o += figureSvg(k, x, f, q.state, big);
    top = 80 - f[0] * big * 63;
    if (q.badge) {
      o += badgeSvg(x + 10, Math.max(top + 30, 30), q.badge, { zone: "#0a84d6", back: "#2e9e44", unknown: "#b45309" }[q.state], k);
    }
  }
  if (n <= 4 && hm) {
    o += catSvg(k, n > 1 ? x0 + w + 31 : 368, false);
  }
  return o;
};
