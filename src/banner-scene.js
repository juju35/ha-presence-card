// ---------------------------------------------------------------------------
// The household of the header, from the state of its people
// ---------------------------------------------------------------------------
import { lookOf } from "./people.js";
import { householdScene } from "./scene-household.js";
import { WALLS, countIds, lawnSvg, scenePalette, skySvg } from "./scene-kit.js";
import { PEOPLE_FIGURES } from "./scene-people.js";

// The figure of each person, in the order of `entities` unless `figure` picks one: it stays theirs, at home or away.
export const FIGURES = Object.keys(PEOPLE_FIGURES);

// What is on the window of a person out of the house: their zone, on their way back, unknown, unavailable.
const zoneGlyph = (hass, zone) => {
  const at = Object.values(hass?.states || {}).find((s) => s?.entity_id?.startsWith("zone.") && s.attributes?.friendly_name === zone);
  const what = `${at?.attributes?.icon || ""} ${at?.entity_id || ""} ${zone}`.toLowerCase();
  if (/school|universi|college|kita|kinderg|creche|crèche|[ée]cole|lyc[ée]e|coll[èe]ge|schule|escuela|scuola/.test(what)) return "school";
  if (/work|office|briefcase|domain|factory|travail|bureau|boulot|arbeit|b[üu]ro|trabajo|lavoro|ufficio/.test(what)) return "work";
  return "place";
};
export const figuresOf = (hass, items, people) =>
  items.flatMap((item, i) => {
    const p = people.find((q) => q.id === item.entity);
    if (!p) return [];
    const back = p.kind !== "home" && p.kind !== "unknown" && p.direction === "towards";
    const state = back ? "back" : lookOf(p);
    return [{ figure: FIGURES.includes(item.figure) ? item.figure : FIGURES[i % FIGURES.length], state, badge: { zone: () => zoneGlyph(hass, p.zone), back: () => "walk", unknown: () => "help", unavailable: () => "off" }[state]?.() ?? "" }];
  });

// The picture is drawn once for each state of the household: the cards are redrawn at every state change of the house.
const drawn = new Map();
const once = (layer, key, draw) => {
  if (!drawn.has(key)) {
    if (drawn.size > 60) drawn.clear();
    countIds(layer);
    // Half a hundredth of a pixel is enough.
    drawn.set(key, draw().replace(/-?\d*\.\d{3,}/g, (v) => String(Number(Number(v).toFixed(2)))));
  }
  return drawn.get(key);
};

// The sky and the lawn over the whole banner, and the house with everyone at their window at its right edge.
export const presenceScene = (figures, night) => {
  const k = scenePalette(WALLS.sky, night);
  const walls = once("w", `sky ${night}`, () => skySvg(k) + lawnSvg(k));
  const art = once("s", JSON.stringify([night, figures]), () => householdScene(k, figures));
  return `<svg class="pr-walls" width="100%" height="90" aria-hidden="true" focusable="false"><svg x="100%" overflow="visible"><g transform="translate(-456 0)">${walls}</g></svg></svg>
    <svg class="pr-scene" viewBox="200 -30 256 120" aria-hidden="true" focusable="false">${art}</svg>`;
};
