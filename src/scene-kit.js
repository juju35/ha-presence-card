// ---------------------------------------------------------------------------
// What the header is drawn with: shapes, lights, the sky and the lawn.
// A scene is 256 × 90 (x 200 to 456), standing on the ground at y 80.
// ---------------------------------------------------------------------------
// Ids of the gradients and masks: counted again for each scene, so that the same scene always gives the same markup
// (a card lives in its own shadow root, where its ids cannot clash with another's). `prefix` tells its drawings apart.
let idPrefix = "";
let idCount = 0;
export const countIds = (prefix) => {
  idPrefix = prefix;
  idCount = 0;
};
export const nextId = () => `sc-${idPrefix}${++idCount}`;
export const seq = (a, b, step = 1) => {
  const [from, to] = b === undefined ? [0, a] : [a, b];
  return Array.from({ length: Math.max(0, Math.ceil((to - from) / step)) }, (_, i) => from + i * step);
};
export const pairs = (list) => list.map((v, i) => [i, v]);

// The day or night colours of a scene: called with the two values, it gives the one to use. `t`, `t2` and `hi` are quiet
// tones of the wall, for what must stay behind the subject.
export const scenePalette = ([day, dark, ground, darkGround], night) => {
  const k = (d, n) => (night ? n : d);
  k.n = night;
  k.wall = night ? dark : day;
  k.floor = night ? darkGround : ground;
  k.t = night ? mixHex(k.wall, "#ffffff", 0.075) : mixHex(k.wall, "#40526a", 0.115);
  k.t2 = night ? mixHex(k.wall, "#ffffff", 0.13) : mixHex(k.wall, "#40526a", 0.2);
  k.hi = night ? mixHex(k.wall, "#ffffff", 0.04) : mixHex(k.wall, "#ffffff", 0.55);
  return k;
};
export const mixHex = (a, b, t) => {
  const at = (c, i) => Number.parseInt(c.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(at(a, i) + (at(b, i) - at(a, i)) * t).toString(16).padStart(2, "0")).join("")}`;
};
const greyed = (c, t) => {
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16));
  const y = Math.round(0.3 * r + 0.59 * g + 0.11 * b).toString(16).padStart(2, "0");
  return mixHex(c, `#${y}${y}${y}`, t);
};

// Pulls every colour of a drawing towards the wall, `m` from 0 (as it is) to 1 (the wall).
export const muted = (k, svg, m = k(0.56, 0.6)) =>
  svg.replace(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi, (c) => {
    const full = c.length === 4 ? `#${[...c.slice(1)].map((x) => x + x).join("")}` : c;
    return full === "#000000" ? full : mixHex(greyed(full, 0.42), k.wall, m);
  });

// Material Design Icons of the badges.
export const GLYPHS = {"work": "M10,2H14A2,2 0 0,1 16,4V6H20A2,2 0 0,1 22,8V19A2,2 0 0,1 20,21H4C2.89,21 2,20.1 2,19V8C2,6.89 2.89,6 4,6H8V4C8,2.89 8.89,2 10,2M14,6V4H10V6H14Z", "school": "M12,3L1,9L12,15L21,10.09V17H23V9M5,13.18V17.18L12,21L19,17.18V13.18L12,17L5,13.18Z", "walk": "M20,9V15H12V19.84L4.16,12L12,4.16V9H20Z", "help": "M10,19H13V22H10V19M12,2C17.35,2.22 19.68,7.62 16.5,11.67C15.67,12.67 14.33,13.33 13.67,14.17C13,15 13,16 13,17H10C10,15.33 10,13.92 10.67,12.92C11.33,11.92 12.67,11.33 13.5,10.67C15.92,8.43 15.32,5.26 12,5A3,3 0 0,0 9,8H6A6,6 0 0,1 12,2Z", "place": "M12 11.5A2.5 2.5 0 0 1 9.500 9A2.5 2.5 0 0 1 12 6.500A2.5 2.5 0 0 1 14.500 9A2.5 2.5 0 0 1 12 11.500M12 2A7 7 0 0 0 5 9C5 14.250 12 22 12 22C12 22 19 14.250 19 9A7 7 0 0 0 12 2Z"};

// Shapes, as markup.
export const rectSvg = (x, y, w, h, f, rx = 0, e = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${rx ? ` rx="${rx}"` : ""} ${e}/>`;

// A shape filled with one colour fading from `o1` to `o2`: light spilling on the floor, a beam.
export const fadeSvg = (d, c, o1, o2, x1 = 0, y1 = 0, x2 = 0, y2 = 1) => {
  const i = nextId();
  return `<linearGradient id="${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${c}" stop-opacity="${o1}"/><stop offset="1" stop-color="${c}" stop-opacity="${o2}"/></linearGradient><path d="${d}" fill="url(#${i})"/>`;
};
export const dotSvg = (x, y, r, f, e = "") =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
export const pathSvg = (d, f = "none", s = null, w = 2, e = "") =>
  `<path d="${d}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"` : ""} ${e}/>`;

// Fades a drawing in from x `a` to x `b_`.
export const fadedIn = (g, a = 202, b_ = 262) => {
  const i = nextId();
  return `<linearGradient id="${i}l" gradientUnits="userSpaceOnUse" x1="${a}" y1="0" x2="${b_}" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="${i}" maskUnits="userSpaceOnUse" x="150" y="-20" width="320" height="120"><rect x="150" y="-20" width="320" height="120" fill="url(#${i}l)"/></mask><g mask="url(#${i})">${g}</g>`;
};

// A halo around (x, y), in the colour of a light.
export const glowSvg = (x, y, r, c, o = 0.6, ry = null) => {
  const i = nextId();
  return `<radialGradient id="${i}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset=".45" stop-color="${c}" stop-opacity="${o * 0.45}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry || r}" fill="url(#${i})"/>`;
};
export const labelSvg = (x, y, t, sz, f, a = "middle", w = 700) =>
  `<text x="${x}" y="${y}" font-family="Roboto, sans-serif" font-size="${sz}" font-weight="${w}" fill="${f}" text-anchor="${a}">${t}</text>`;

// The contact shadow of something standing on the floor.
export const shadowSvg = (x, w, k) =>
  `<ellipse cx="${x}" cy="81.5" rx="${w}" ry="2.6" fill="#000" opacity="${k(0.16, 0.4)}"/>`;
export const glyphSvg = (n, x, y, s, f) =>
  `<g transform="translate(${x} ${y}) scale(${s / 24})"><path d="${GLYPHS[n]}" fill="${f}"/></g>`;

// Sky and lawn, by day and by night.
export const WALLS = { sky: ["#dbeefb", "#16233d", "#67b946", "#2c5a3f"] };
export const band = (y, h, c) =>
  rectSvg(-1200, y, 1656, h, c);
export const tiled = (w, h, inner, x, y, ww, hh, e = "") => {
  const i = nextId();
  return `<pattern id="${i}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${inner}</pattern><rect x="${x}" y="${y}" width="${ww}" height="${hh}" fill="url(#${i})" ${e}/>`;
};
export const cloudSvg = (x, y, z, k, o = 1) => {
  const c = k("#ffffff", "#3b4c6c");
  const d = k("#c3dcef", "#2a3a57");
  return `<g transform="translate(${x} ${y}) scale(${z})" opacity="${o}">` + [[-17, 0, 7.5], [-8, -7, 9.5], [5, -10, 12], [17, -3, 9], [25, 2, 5.6]].map(([a, b_, r]) => dotSvg(a, b_, r, c)).join("") +
    rectSvg(-25, -2, 56, 9.6, c, 4.8) + pathSvg("M-7 3a7 7 0 0 1 9 -5M9 4a8 8 0 0 1 9 -6", "none", d, 1.5) + pathSvg("M-15 -6a9 9 0 0 1 9 -7M-1 -17a11 11 0 0 1 9 -2.4", "none", "#ffffff", 1.5, `opacity="${k(0.9, 0.2)}"`) +
    "</g>";
};
export const treeSvg = (x, y, z, k, kind = 0) => {
  const [a, b_, t] = [k("#86bd78", "#2a5a45"), k("#a3d093", "#356a52"), k("#a5815c", "#4b3d33")];
  if (kind) {
    return `<g transform="translate(${x} ${y}) scale(${z})">` + rectSvg(-1.5, -7, 3, 7, t) + [[20, 10, a], [27, 8, b_], [33, 5.6, a]].map(([h, w, c]) => pathSvg(`M0 ${-h}L${w} ${-h + 13}H${-w}Z`, c)).join("") +
      "</g>";
  }
  return `<g transform="translate(${x} ${y}) scale(${z})">` + rectSvg(-1.6, -12, 3.2, 12, t) + dotSvg(-6, -15, 7, a) +
    dotSvg(6, -15, 7, a) + dotSvg(0, -22, 9, a) + dotSvg(-3, -24, 5, b_) + dotSvg(4, -17, 3.4, b_) + "</g>";
};
export const skySvg = (k) => {
  const w = k.wall;
  let o = band(0, 80.5, w);
  o += fadeSvg("M-1200 0H456V80H-1200Z", k("#8fc9f2", "#0c1730"), 0.75, 0);
  if (k.n) {
    o += tiled(290, 80, [[26, 10, 0.8, 0.8], [52, 22, 0.6, 0.6], [82, 7, 0.9, 0.9], [116, 18, 0.6, 0.6], [192, 9, 0.8, 0.8], [224, 24, 0.7, 0.7], [258, 12, 0.9, 0.9], [4, 30, 0.6, 0.5], [150, 8, 0.6, 0.4]].map(([x, y, r, a]) => dotSvg(x, y, r, "#fff", `opacity="${a}"`)).join(""), -1200, 0, 1656, 40);
  }
  o += cloudSvg(232, 17, 0.5, k, 0.9) + cloudSvg(424, 20, 0.62, k, 0.85);
  let g = pathSvg("M180 80Q230 50 292 60T402 54T470 58V80Z", mixHex(w, k("#7fbf6d", "#2b5e46"), k(0.4, 0.5))) + pathSvg("M180 80Q250 64 316 70T470 66V80Z", mixHex(w, k("#69b25a", "#2f6a4c"), k(0.6, 0.62)));
  for (const [x, y, z, kd] of [[214, 68, 0.62, 1], [226, 70, 0.8, 0], [424, 64, 0.75, 0], [440, 68, 0.7, 1], [450, 68, 0.9, 1]]) {
    g += `<g opacity="${k(0.75, 0.8)}">${treeSvg(x, y, z, k, kd)}</g>`;
  }
  o += fadedIn(g, 176, 250);
  return o;
};
export const tuftSvg = (x, y, c, z = 1) =>
  pathSvg(`M${x} ${y}q${-1 * z} ${-4 * z} ${-3 * z} ${-5 * z}M${x} ${y}v${-6.5 * z}M${x} ${y}q${1 * z} ${-4 * z} ${3 * z} ${-5 * z}`, "none", c, 1.1);
export const lawnSvg = (k) => {
  const c = k.floor;
  const hi = mixHex(c, "#ffffff", k(0.25, 0.12));
  let o = band(80, 10, c);
  o += tiled(40, 90, pathSvg("M10 80h20l-6 10h-20Z", mixHex(c, "#ffffff", 0.12)), -1200, 80, 1656, 10) + [[206, 0.9], [236, 0.7], [284, 0.8], [398, 0.9], [420, 0.7], [446, 1]].map(([x, z]) => tuftSvg(x, 82, mixHex(c, k("#2f7d22", "#6fbf83"), 0.45), z)).join("");
  return o + band(80, 1.2, hi) + [[222, 84, "#fff"], [262, 86, "#ffe27a"], [412, 85, "#ff9fb5"], [436, 87, "#fff"]].map(([x, y, q]) => dotSvg(x, y, 1.2, q, `opacity="${k(1, 0.6)}"`)).join("");
};
