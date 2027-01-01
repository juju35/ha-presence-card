// ---------------------------------------------------------------------------
// People
// ---------------------------------------------------------------------------
import { haversine } from "./helpers.js";

// `entities` items: "person.x" or { entity: "person.x", name: "…", picture: "…", travel_time: "sensor.…", battery: "sensor.…", tracker: "device_tracker.…", figure: "woman" }.
export const normalize = (items) =>
  (Array.isArray(items) ? items : [])
    .map((e) => (typeof e === "string" ? { entity: e } : e))
    .filter((e) => e?.entity);

// People found automatically, cached on the states object (replaced by Home Assistant on every state
// change): `_signature()` and `_render()` both walk the list on every `set hass`, compute it once.
export let _people = { states: null, ids: [] };
export const listPeople = (hass) => {
  if (_people.states !== hass.states) {
    const ids = Object.keys(hass.states)
      .filter((id) => id.startsWith("person."))
      .sort((a, b) =>
        String(hass.states[a].attributes?.friendly_name || a).localeCompare(String(hass.states[b].attributes?.friendly_name || b))
      );
    _people = { states: hass.states, ids };
  }
  return _people.ids;
};

// The zones, looked for once per states object too: each person is measured against them.
let _zones = { states: null, ids: [] };
const listZones = (hass) => {
  if (_zones.states !== hass.states) _zones = { states: hass.states, ids: Object.keys(hass.states).filter((id) => id.startsWith("zone.")) };
  return _zones.ids;
};

// Battery sensors by device id, cached on the entity registry object (replaced only when it changes).
export let _batteries = { entities: null, byDevice: new Map() };
export const RE_BATTERY = /^sensor\..*battery(?:_level)?(?:_\d+)?$/;
export const batteriesByDevice = (hass) => {
  if (_batteries.entities !== hass.entities) {
    const byDevice = new Map();
    for (const [id, e] of Object.entries(hass.entities || {})) {
      if (!e?.device_id || !RE_BATTERY.test(id) || byDevice.has(e.device_id)) continue;
      byDevice.set(e.device_id, id);
    }
    _batteries = { entities: hass.entities, byDevice };
  }
  return _batteries.byDevice;
};

// Device trackers of a person: the one in use first (`source`), then the others.
export const trackersOf = (st) => [...new Set([st.attributes?.source, ...(st.attributes?.device_trackers || [])].filter(Boolean))];

// What a tracker's device is, from its model or name: a phone (iPhone, "… Phone") or a tablet, computer or watch (iPad,
// Galaxy Tab, MacBook, Watch…); anything else is unknown.
export const RE_PHONE = /phone/i;
export const RE_NOT_PHONE = /ipad|tablet|\btab\b|mac|book|laptop|\bpc\b|computer|desktop|watch/i;
export const deviceRank = (hass, tr) => {
  const dev = hass.devices?.[hass.entities?.[tr]?.device_id];
  const text = `${dev?.model ?? ""} ${dev?.name_by_user ?? ""} ${dev?.name ?? ""}`;
  return RE_PHONE.test(text) ? 0 : RE_NOT_PHONE.test(text) ? 2 : 1;
};

// Trackers to read the battery from: phones first, then the devices it can't tell, then tablets, computers and
// watches — the latest tracker to update (`source`) is often a tablet or a laptop. Within each, the person's order.
export const batteryTrackersOf = (hass, st) =>
  trackersOf(st)
    .map((tr, i) => ({ tr, i, rank: deviceRank(hass, tr) }))
    .sort((a, b) => a.rank - b.rank || a.i - b.i)
    .map((t) => t.tr);

// Battery level of an entity: a sensor's state, or the battery attribute of a tracker (its state otherwise).
export const batteryValue = (st) => {
  const a = st?.attributes || {};
  const attr = parseFloat(a.battery_level ?? a.battery);
  return !String(st?.entity_id).startsWith("sensor.") && Number.isFinite(attr) ? attr : parseFloat(st?.state);
};

// Phone battery: the `battery` entity set for the person, otherwise the battery sensor of a tracker's device,
// or the tracker's own battery attribute.
export const batteryOf = (hass, st, item = {}) => {
  if (item.battery) {
    const v = batteryValue(hass.states[item.battery]);
    return Number.isFinite(v) ? { value: v, entity: item.battery } : null;
  }
  for (const tr of batteryTrackersOf(hass, st)) {
    const dev = hass.entities?.[tr]?.device_id;
    const id = dev && batteriesByDevice(hass).get(dev);
    const v = id ? parseFloat(hass.states[id]?.state) : NaN;
    if (Number.isFinite(v)) return { value: v, entity: id };
    const a = hass.states[tr]?.attributes;
    const attr = parseFloat(a?.battery_level ?? a?.battery);
    if (Number.isFinite(attr)) return { value: attr, entity: tr };
  }
  return null;
};

// Proximity integration (core): for each tracked person, a direction of travel sensor and a distance sensor,
// named "<proximity> <person> Direction of travel" / "… Distance" (sensor.home_alex_direction_of_travel in
// English, translated in other languages). Found in the entity registry by platform and translation key, a
// pair per proximity entry (its device); without registry, by the English entity ids.
export const DIRECTIONS = ["towards", "away_from", "stationary"];
export const PROX_KEYS = { dir_of_travel: "direction", dist_to_zone: "distance" };
export const RE_PROX = /^sensor\.(.+)_(direction_of_travel|distance)$/;
export let _prox = { entities: null, states: null, list: [] };
export const proximitySensors = (hass) => {
  if (_prox.entities === hass.entities && (_prox.registry || _prox.states === hass.states)) return _prox.list;
  let list = Object.entries(hass.entities || {})
    .filter(([, e]) => e?.platform === "proximity" && PROX_KEYS[e.translation_key])
    .map(([id, e]) => ({ id, key: PROX_KEYS[e.translation_key], group: e.device_id || "" }));
  // A registry without Proximity sensors has none to find in the states either: its empty result is kept
  // until the registry changes, instead of scanning the states at each update.
  const registry = list.length > 0 || Object.keys(hass.entities || {}).length > 0;
  if (!registry)
    list = Object.keys(hass.states).flatMap((id) => {
      const m = RE_PROX.exec(id);
      // Only a distance sensor next to a direction of travel sensor: any other "_distance" sensor is not one.
      if (!m || (m[2] === "distance" && !hass.states[`sensor.${m[1]}_direction_of_travel`])) return [];
      return [{ id, key: m[2] === "distance" ? "distance" : "direction", group: m[1] }];
    });
  _prox = { entities: hass.entities, states: hass.states, registry, list };
  return list;
};

// Entity id form of a name, as Home Assistant builds it ("Jean-Pierre" → "jean_pierre").
export const slugify = (v) =>
  String(v ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

// The Proximity sensors of a person: { direction, distance } entity ids, set in the configuration
// (`proximity_direction`, `proximity_distance`) or found by the person's id or name in the sensors' ids.
export const proximityOf = (hass, item) => {
  if (item.proximity_direction || item.proximity_distance)
    return { direction: item.proximity_direction || null, distance: item.proximity_distance || null };
  const names = [item.entity.split(".")[1], slugify(hass.states[item.entity]?.attributes?.friendly_name)].filter(Boolean);
  // The person's part comes after the proximity's name: of two sensors matching in one entry (a proximity
  // named after a person), the one with the name furthest in its id.
  const groups = new Map();
  for (const s of proximitySensors(hass)) {
    const id = `_${s.id.slice(7)}_`;
    const at = Math.max(...names.map((n) => id.lastIndexOf(`_${n}_`)));
    if (at < 0) continue;
    const g = groups.get(s.group) ?? { direction: null, distance: null, at: {} };
    if (!(g.at[s.key] >= at)) {
      g[s.key] = s.id;
      g.at[s.key] = at;
    }
    groups.set(s.group, g);
  }
  const found = [...groups.values()].find((g) => g.direction) ?? [...groups.values()][0];
  return found ? { direction: found.direction, distance: found.distance } : null;
};

// A distance sensor's value in km, from its unit (meters by default, or the unit chosen for it).
export const TO_KM = { mm: 1e-6, cm: 1e-5, m: 1e-3, km: 1, in: 2.54e-5, ft: 3.048e-4, yd: 9.144e-4, mi: 1.609344 };
export const distanceKm = (st) => {
  const v = parseFloat(st?.state);
  const k = TO_KM[st?.attributes?.unit_of_measurement ?? "m"];
  return Number.isFinite(v) && k ? Math.max(0, v * k) : null;
};

// The kind of a person's or a tracker's state.
export const kindOf = (state) => (state === "home" ? "home" : state === "not_home" ? "away" : /^(unknown|unavailable|undefined|)$/.test(state) ? "unknown" : "zone");

// A duration as a number of seconds, "HH:MM:SS" or { hours, minutes, seconds }: in seconds, null when there is none
// (0 is none too, but where it is a choice: `zero`).
export const spanSeconds = (v, zero = false) => {
  let s = null;
  if (typeof v === "number") s = v;
  else if (typeof v === "string" && v.trim()) s = v.trim().split(":").reduce((n, part) => n * 60 + Number(part), 0);
  else if (v && typeof v === "object") s = Number(v.days || 0) * 86400 + Number(v.hours || 0) * 3600 + Number(v.minutes || 0) * 60 + Number(v.seconds || 0);
  return Number.isFinite(s) && (s > 0 || (zero && s === 0)) ? s : null;
};

// What tells whether a position can be believed (#88), for a person with a `tracker` or a `position_max_age` (their own
// or the card's): the age of the last reading of the reference tracker (else of the one in use), its GPS accuracy, and
// what the reference says when it disagrees with Home Assistant for longer than `position_grace`. The state shown is
// never changed. A tracker that only knows home or not (a router, Bluetooth) agrees with any zone while it says away.
export const POSITION_GRACE = 15 * 60;

// The zone whose edge runs through the circle of a GPS reading (`zone_edge`, #88): the one the person is in, else any
// around. Its distance to the edge, in metres; null when the position is clear of it, or cannot tell.
const edgeOf = (hass, tr, state) => {
  const { latitude, longitude, gps_accuracy } = tr?.attributes || {};
  const accuracy = Number.parseFloat(gps_accuracy);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !(accuracy > 0)) return null;
  const kind = kindOf(state);
  let near = null;
  for (const id of listZones(hass)) {
    const z = hass.states[id].attributes || {};
    if (z.passive || !(z.radius > 0) || !Number.isFinite(z.latitude) || !Number.isFinite(z.longitude)) continue;
    if (kind === "home" ? id !== "zone.home" : kind === "zone" && z.friendly_name !== state) continue;
    const metres = Math.abs(haversine(latitude, longitude, z.latitude, z.longitude) * 1000 - z.radius);
    if (metres <= accuracy && (!near || metres < near.metres)) near = { metres, home: id === "zone.home", name: String(z.friendly_name || id) };
  }
  return near;
};
// Without a `position_max_age`, a reading is recent enough for that under an hour.
const EDGE_MAX_AGE = 3600;
export const positionOf = (hass, item, st, config = {}, now = Date.now()) => {
  const maxAge = spanSeconds(item.position_max_age ?? config.position_max_age);
  if (!item.tracker && maxAge === null && !config.zone_edge) return null;
  const id = item.tracker || trackersOf(st)[0];
  const tr = hass.states[id];
  const state = String(tr?.state ?? "unavailable");
  const read = state === "unavailable" ? Number.NaN : Date.parse(tr.last_reported || tr.last_updated || tr.last_changed);
  const age = Number.isFinite(read) ? Math.max(0, Math.floor((now - read) / 1000)) : null;
  const accuracy = Number.parseFloat(tr?.attributes?.gps_accuracy);
  const kind = kindOf(state);
  const own = kindOf(String(st.state));
  const gps = tr?.attributes?.source_type === "gps" || Number.isFinite(tr?.attributes?.latitude);
  const same = state === st.state || (!gps && kind === "away" && own === "zone");
  // Since both hold their state: a tracker always moves a little before or after the person.
  const apart = Math.min(...[tr?.last_changed, st.last_changed].map((d) => (now - Date.parse(d)) / 1000));
  const grace = spanSeconds(item.position_grace ?? config.position_grace, true) ?? POSITION_GRACE;
  const disagrees = !!item.tracker && kind !== "unknown" && own !== "unknown" && !same && apart >= grace;
  const old = own !== "unknown" && ((age === null && (!!item.tracker || maxAge !== null)) || (maxAge !== null && age > maxAge));
  const recent = age !== null && age <= (maxAge ?? EDGE_MAX_AGE);
  return {
    entity: tr ? id : null,
    name: item.tracker ? String(tr?.attributes?.friendly_name || id) : null,
    kind,
    zone: kind === "zone" ? state : null,
    since: Number.isFinite(apart) ? Math.max(0, Math.floor((now - Date.parse(tr.last_changed)) / 1000)) : null,
    age,
    accuracy: Number.isFinite(accuracy) && accuracy > 0 ? accuracy : null,
    old,
    disagrees,
    check: old || disagrees,
    edge: config.zone_edge && own !== "unknown" && recent ? edgeOf(hass, tr, String(st.state)) : null,
  };
};

export const ORDER = { home: 0, zone: 1, away: 2, unknown: 3 };

// How a person is shown: their kind, "unavailable" apart from "unknown".
export const lookOf = (p) => (p.unavailable ? "unavailable" : p.kind);

/** What the card shows for one person. */
export const personInfo = (hass, item, now = Date.now(), config = {}) => {
  const st = hass.states[item.entity];
  if (!st) return null;
  const state = String(st.state);
  const kind = kindOf(state);
  const a = st.attributes || {};
  const homeZone = hass.states["zone.home"]?.attributes;
  let km = null;
  // Unknown / unavailable: the last GPS fix and the Proximity sensors are stale, no distance or direction.
  const located = kind === "away" || kind === "zone";
  if (located && Number.isFinite(a.latitude) && Number.isFinite(a.longitude) && homeZone) {
    km = haversine(a.latitude, a.longitude, homeZone.latitude, homeZone.longitude);
  }
  // Proximity sensors, when the person has some: their direction of travel, and their distance first.
  const prox = located ? proximityOf(hass, item) : null;
  const dir = prox?.direction ? hass.states[prox.direction]?.state : null;
  const proxKm = prox?.distance ? distanceKm(hass.states[prox.distance]) : null;
  if (proxKm !== null) km = proxKm;
  const changed = Date.parse(st.last_changed);
  return {
    id: item.entity,
    name: String(item.name || a.friendly_name || item.entity.split(".")[1]),
    picture: item.picture || a.entity_picture || null,
    kind,
    // Unknown as well, but told apart on screen: the entity itself is not available.
    unavailable: state === "unavailable",
    zone: kind === "zone" ? state : null,
    since: Number.isFinite(changed) ? Math.max(0, Math.floor((now - changed) / 1000)) : null,
    km,
    direction: DIRECTIONS.includes(dir) ? dir : null,
    battery: batteryOf(hass, st, item),
    position: positionOf(hass, item, st, config, now),
    travel: located ? travelMinutes(hass.states[item.travel_time]) : null,
  };
};

// Travel time home, in minutes, from a travel time sensor (Waze, Google Maps…: `travel_time` of a person), whatever
// its unit; null when unknown.
export const TRAVEL_FACTORS = { s: 1 / 60, min: 1, h: 60, d: 1440 };
export const travelMinutes = (st) => {
  const v = st ? Number.parseFloat(st.state) : Number.NaN;
  if (!Number.isFinite(v) || v < 0) return null;
  return Math.round(v * (TRAVEL_FACTORS[st.attributes?.unit_of_measurement] ?? 1));
};

// Movements of the people from their state changes (any order): arrivals at home or in a zone, departures. A
// person going from a zone straight to "away" left that zone; unknown / unavailable states are skipped.
// Events at or before `start` (the state each person was in when the window opened) are not movements
// themselves, only what the first movement is read against: leaving Work early in the window is "left Work".
export const MOVES_MAX = 8;
export const MOVES_HOURS = 24;
export const movesFrom = (events, names, start = Number.NEGATIVE_INFINITY) => {
  const prev = {};
  const out = [];
  const whenOf = (ev) => (typeof ev?.when === "number" ? ev.when * 1000 : Date.parse(ev?.when));
  // Oldest first, whatever order the events came in: each movement is read against the state before it.
  const sorted = [...(events || [])].sort((a, b) => whenOf(a) - whenOf(b));
  for (const ev of sorted) {
    const id = ev?.entity_id;
    const state = ev?.state;
    if (!id || !(id in names) || !state || state === "unknown" || state === "unavailable") continue;
    const when = whenOf(ev);
    if (!Number.isFinite(when)) continue;
    const before = prev[id];
    prev[id] = state;
    if (before === state || when <= start) continue;
    let kind;
    let zone = "";
    if (state === "home") kind = "moved_home";
    else if (state === "not_home") {
      if (before && before !== "home") {
        kind = "left_zone";
        zone = before;
      } else kind = "moved_away";
    } else {
      kind = "moved_zone";
      zone = state;
    }
    out.push({ id, name: names[id], kind, zone, when });
  }
  return out.reverse().slice(0, MOVES_MAX);
};

// The answer of history/history_during_period (compressed: {entity: [{s, lu, lc?}]}, times in seconds) as
// the events movesFrom reads.
export const historyEvents = (history) =>
  Object.entries(history || {}).flatMap(([entity_id, rows]) =>
    (Array.isArray(rows) ? rows : []).map((r) => ({ entity_id, state: r?.s, when: r?.lc ?? r?.lu }))
  );

export const sortPeople = (people, sort) => {
  const pos = new Map(people.map((p, i) => [p.id, i]));
  if (sort === "config") return people;
  if (sort === "name") return [...people].sort((a, b) => String(a.name).localeCompare(String(b.name)));
  return [...people].sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || pos.get(a.id) - pos.get(b.id));
};

// Same values, compared by identity: used to skip a render when nothing the card shows has changed.
export const sameSig = (a, b) => !!a && !!b && a.length === b.length && a.every((v, i) => v === b[i]);

// Patch the shadow DOM in place from the new HTML: nodes whose tag is unchanged are kept, so keyboard
// focus, hover, embedded pictures and CSS transitions survive an update, and only the changed text and
// attributes are written. Rows of a list carry a data-key (their entity or row id) and are matched by it,
// wherever they moved, so a focused row keeps its own data when the list is reordered (a node matched by
// position would be rewritten with the row taking its place, and Enter would act on that row). Nodes
// without a data-key are matched by position.
export const patchAttrs = (cur, next) => {
  for (const { name } of [...cur.attributes]) if (!next.hasAttribute(name)) cur.removeAttribute(name);
  for (const { name, value } of next.attributes) if (cur.getAttribute(name) !== value) cur.setAttribute(name, value);
};
export const keyOf = (n) => (n.nodeType === 1 ? n.getAttribute("data-key") : null);
export const sameNode = (a, b) => !!a && a.nodeType === b.nodeType && a.nodeName === b.nodeName;
// Moves a kept node. moveBefore (where supported) keeps its focus; insertBefore drops it, which is safe:
// Enter then does nothing rather than act on another row.
export const place = (parent, node, ref) => {
  if (node === ref) return;
  try {
    if (parent.moveBefore && node.parentNode === parent) return parent.moveBefore(node, ref);
  } catch (_e) {
    /* fall back to insertBefore */
  }
  parent.insertBefore(node, ref);
};
export const patchChildren = (cur, next) => {
  const old = [...cur.childNodes];
  const fresh = [...next.childNodes];
  const byKey = new Map();
  for (const o of old) {
    const k = keyOf(o);
    if (k !== null && !byKey.has(k)) byKey.set(k, o);
  }
  const used = new Set();
  fresh.forEach((n, i) => {
    const k = keyOf(n);
    let o = k !== null ? byKey.get(k) : old[i];
    if (!sameNode(o, n) || used.has(o) || (k === null && keyOf(o) !== null)) o = null;
    const ref = cur.childNodes[i] ?? null;
    if (!o) {
      cur.insertBefore(n, ref);
      return;
    }
    used.add(o);
    place(cur, o, ref);
    if (n.nodeType === 1) {
      patchAttrs(o, n);
      patchChildren(o, n);
    } else if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue;
  });
  while (cur.childNodes.length > fresh.length) cur.removeChild(cur.lastChild);
};
export const morph = (root, html) => {
  const tpl = document.createElement("template");
  tpl.innerHTML = html;
  patchChildren(root, tpl.content);
};

export const fireMoreInfo = (node, entityId) => {
  if (!entityId) return;
  node.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
};
