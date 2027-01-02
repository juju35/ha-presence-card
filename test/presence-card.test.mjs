import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./load.mjs";

const { personInfo, positionOf, sortPeople, fmtDuration, fmtDistance, haversine, batteryOf, cssUrl, lang, PresenceCard, PresenceMiniCard, PresenceCardEditor, PresenceMiniCardEditor, STRINGS, movesFrom, proximityOf, distanceKm, intlLang, proximitySensors } =
  load("presence-card.js", [
    "intlLang",
    "proximitySensors",
    "proximityOf",
    "distanceKm",
    "personInfo",
    "positionOf",
    "sortPeople",
    "fmtDuration",
    "fmtDistance",
    "haversine",
    "batteryOf",
    "cssUrl",
    "lang",
    "PresenceCard",
    "PresenceMiniCard",
    "PresenceCardEditor",
    "PresenceMiniCardEditor",
    "STRINGS",
    "movesFrom",
  ]);

const NOW = Date.parse("2026-10-25T12:00:00Z");
const ago = (min) => new Date(NOW - min * 60000).toISOString();
const person = (id, state, attributes = {}, min = 30) => ({
  entity_id: `person.${id}`,
  state,
  last_changed: ago(min),
  attributes: { friendly_name: id[0].toUpperCase() + id.slice(1), ...attributes },
});
const HOME = { "zone.home": { entity_id: "zone.home", state: "0", attributes: { latitude: 48.1173, longitude: -1.6778 } } };
const tr = (k) => STRINGS.en[k];

test("state kinds: home, away, zone and unknown", () => {
  const states = {
    ...HOME,
    "person.a": person("a", "home"),
    "person.b": person("b", "not_home"),
    "person.c": person("c", "Work"),
    "person.d": person("d", "unavailable"),
  };
  const kinds = ["a", "b", "c", "d"].map((id) => personInfo({ states }, { entity: `person.${id}` }, NOW));
  assert.deepEqual(
    kinds.map((p) => [p.kind, p.zone]),
    [
      ["home", null],
      ["away", null],
      ["zone", "Work"],
      ["unknown", null],
    ]
  );
  assert.equal(kinds[0].since, 1800);
});

test("distance from home only when away, from the person's coordinates", () => {
  const states = {
    ...HOME,
    "person.a": person("a", "home", { latitude: 48.1173, longitude: -1.6778 }),
    "person.b": person("b", "not_home", { latitude: 48.2154, longitude: -1.5622 }),
  };
  assert.equal(personInfo({ states }, { entity: "person.a" }, NOW).km, null);
  const km = personInfo({ states }, { entity: "person.b" }, NOW).km;
  assert.ok(km > 13 && km < 14, `got ${km}`);
  assert.equal(fmtDistance(km, false), `${Math.round(km)} km`);
  assert.equal(fmtDistance(0.42, false), "420 m");
  assert.equal(fmtDistance(16.09344, true), "10 mi");
  assert.equal(Math.round(haversine(0, 0, 0, 1)), 111);
});

test("name, picture and order from the configuration override the entity", () => {
  const states = { "person.a": person("a", "home", { entity_picture: "/api/a.png" }) };
  const p = personInfo({ states }, { entity: "person.a", name: "Me", picture: "/local/me.png" }, NOW);
  assert.equal(p.name, "Me");
  assert.equal(p.picture, "/local/me.png");
});

test("presence order: home, then zones, then away, keeping the configured order within a group", () => {
  const ps = [
    { id: "1", name: "Z", kind: "away" },
    { id: "2", name: "Y", kind: "home" },
    { id: "3", name: "X", kind: "zone" },
    { id: "4", name: "W", kind: "home" },
  ];
  assert.deepEqual([...sortPeople(ps, undefined).map((p) => p.id)], ["2", "4", "3", "1"]);
  assert.deepEqual([...sortPeople(ps, "name").map((p) => p.id)], ["4", "3", "2", "1"]);
  assert.deepEqual([...sortPeople(ps, "config").map((p) => p.id)], ["1", "2", "3", "4"]);
});

test("name sort accepts a non-string YAML name", () => {
  const states = { "person.a": person("a", "home"), "person.b": person("b", "home") };
  const a = personInfo({ states }, { entity: "person.a", name: 2024 }, NOW);
  const b = personInfo({ states }, { entity: "person.b" }, NOW);
  assert.equal(a.name, "2024");
  assert.deepEqual([...sortPeople([b, a], "name").map((p) => p.id)], ["person.a", "person.b"]);
  // Even when a raw number reaches the sort.
  assert.doesNotThrow(() => sortPeople([{ id: "x", name: 7 }, { id: "y", name: "Y" }], "name"));
});

test("photo URL for CSS url(): quotes, parentheses, backslashes and spaces are percent-encoded, not dropped", () => {
  assert.equal(cssUrl("/local/people/Jean Pierre.jpg"), "/local/people/Jean%20Pierre.jpg");
  assert.equal(cssUrl("/local/photo (2).jpg"), "/local/photo%20%282%29.jpg");
  assert.equal(cssUrl("/local/Zoé's.jpg"), "/local/Zoé%27s.jpg");
  assert.equal(cssUrl('a"b\\c\nd'), "a%22b%5Cc%0Ad");
  // Nothing left that could close the url('…') string once the browser decodes the attribute's entities.
  assert.doesNotMatch(cssUrl("x'); background:url(https://evil/"), /['"()\\\s]/);
});

test("durations", () => {
  assert.equal(fmtDuration(30, tr), "just now");
  assert.equal(fmtDuration(12 * 60, tr), "12 min");
  assert.equal(fmtDuration(3 * 3600 + 5 * 60, tr), "3 h 5 min");
  assert.equal(fmtDuration(2 * 86400 + 4 * 3600, tr), "2 d 4 h");
  assert.equal(fmtDuration(86400, tr), "1 d");
});

test("battery: sensor of the tracker's device first, else the tracker attribute", () => {
  const tracker = { entity_id: "device_tracker.p", state: "home", attributes: { battery_level: 50 } };
  const st = person("a", "home", { source: "device_tracker.p" });
  const states = { "device_tracker.p": tracker, "sensor.phone_battery_level": { state: "81" } };
  assert.deepEqual({ ...batteryOf({ states }, st) }, { value: 50, entity: "device_tracker.p" });
  const entities = {
    "device_tracker.p": { device_id: "dev1" },
    "sensor.phone_battery_level": { device_id: "dev1" },
    "sensor.phone_battery_state": { device_id: "dev1" },
  };
  assert.deepEqual({ ...batteryOf({ states, entities }, st) }, { value: 81, entity: "sensor.phone_battery_level" });
});

test("battery: the phone's, not the latest location source's (#77)", () => {
  const st = person("alex", "home", {
    device_trackers: ["device_tracker.alex_macbook", "device_tracker.alex_iphone", "device_tracker.alex_ipad"],
    source: "device_tracker.alex_ipad",
  });
  const states = {
    "sensor.alex_iphone_battery_level": { state: "70" },
    "sensor.alex_ipad_battery_level": { state: "1" },
    "sensor.alex_macbook_battery_level": { state: "40" },
  };
  const entities = {};
  const devices = {};
  for (const [n, model] of [["iphone", "iPhone15,2"], ["ipad", "iPad13,1"], ["macbook", "MacBookPro18,3"]]) {
    entities[`device_tracker.alex_${n}`] = { device_id: n };
    entities[`sensor.alex_${n}_battery_level`] = { device_id: n };
    devices[n] = { model, name: `Alex ${n}` };
  }
  // A phone first, whatever the source.
  assert.deepEqual({ ...batteryOf({ states, entities, devices }, st) }, { value: 70, entity: "sensor.alex_iphone_battery_level" });
  // A phone whose model doesn't say so (Pixel, Galaxy): before the tablet and the laptop, even when they are the source.
  devices.iphone.model = "Pixel 8";
  devices.iphone.name = "Alex Pixel";
  assert.deepEqual({ ...batteryOf({ states, entities, devices }, st) }, { value: 70, entity: "sensor.alex_iphone_battery_level" });
  // Nothing known about the devices: the source first, as before.
  assert.deepEqual({ ...batteryOf({ states, entities }, st) }, { value: 1, entity: "sensor.alex_ipad_battery_level" });
  devices.iphone.model = "iPhone15,2";
  // A `battery` set for the person wins: a sensor, or a tracker's attribute.
  const item = { entity: "person.alex", battery: "sensor.alex_ipad_battery_level" };
  assert.deepEqual({ ...batteryOf({ states, entities, devices }, st, item) }, { value: 1, entity: "sensor.alex_ipad_battery_level" });
  states["device_tracker.alex_iphone"] = { entity_id: "device_tracker.alex_iphone", state: "home", attributes: { battery_level: 66 } };
  const viaTracker = { ...item, battery: "device_tracker.alex_iphone" };
  assert.deepEqual({ ...batteryOf({ states }, st, viaTracker) }, { value: 66, entity: "device_tracker.alex_iphone" });
  assert.equal(batteryOf({ states }, st, { ...item, battery: "sensor.missing" }), null);
});

const render = (Cls, config, states) => {
  const el = new Cls();
  el._config = config;
  el._hass = { states, language: "en" };
  return el._render();
};

test("all person entities by default, summary in the header", () => {
  const states = { ...HOME, "person.a": person("a", "home"), "person.b": person("b", "not_home"), "light.x": { state: "on" } };
  const html = render(PresenceCard, {}, states);
  assert.match(html, /1 of 2 at home/);
  assert.match(html, /data-entity="person\.a"/);
  assert.match(html, /data-entity="person\.b"/);
  assert.match(render(PresenceCard, {}, { ...states, "person.b": person("b", "home") }), /Everyone is home/);
});

test("the subtitle names who is away beside the count pill, instead of repeating the count", () => {
  const states = { ...HOME, "person.a": person("a", "home"), "person.b": person("b", "not_home"), "person.c": person("c", "not_home") };
  const sub = (html) => html.match(/<div class="sub">(?:<span>)?([^<]*)</)[1];
  for (const Cls of [PresenceCard, PresenceMiniCard]) {
    const html = render(Cls, {}, states);
    assert.match(html, /<span class="txt">1\/3<\/span>/);
    assert.match(html, /title="1 of 3 at home"/, "the count's summary stays in the pill's tooltip");
    assert.equal(sub(html), `Away: ${states["person.b"].attributes.friendly_name}, ${states["person.c"].attributes.friendly_name}`);
  }
  assert.match(render(PresenceCard, { illustration: false }, states), /<div class="sub">Away: /);
  const all = { ...states, "person.b": person("b", "home"), "person.c": person("c", "home") };
  assert.equal(sub(render(PresenceCard, {}, all)), "Everyone is home");
  const none = { ...states, "person.a": person("a", "not_home") };
  assert.equal(sub(render(PresenceCard, {}, none)), "Nobody home");
});

test("people whose presence is unknown are told apart from the people away in the header (#83)", () => {
  const house = (...list) => ({ ...HOME, ...Object.fromEntries(list.map((s, i) => [`person.${"abc"[i]}`, person("abc"[i], s)])) });
  const read = (Cls, states, config = {}) => {
    const html = render(Cls, config, states);
    return [html.match(/<div class="sub">(?:<span[^>]*>)?(?:<span class="dot"><\/span>)?([^<]*)</)[1], html.match(/<span class="txt">([^<]*\/\d)</)?.[1], html.match(/class="chip[^>]*title="([^"]*)"/)?.[1]];
  };
  for (const [states, ...expected] of [
    [["home", "unknown"], "Unknown: B", "1/2", "1 of 2 at home · Unknown: 1"],
    [["home", "not_home", "unavailable"], "Unknown: C · Away: B", "1/3", "1 of 3 at home · Unknown: 1"],
    [["not_home", "Work", "unknown"], "Unknown: C · Away: B, A", "0/3", "0 of 3 at home · Unknown: 1"],
    [["unknown", "unavailable"], "Presence unknown", "?/2", "Presence unknown"],
    [["unavailable"], "Presence unknown", "?/1", "Presence unknown"],
    [["not_home", "Work"], "Nobody home", "0/2", "Nobody home"],
  ]) {
    for (const config of [{}, { illustration: false }]) assert.deepEqual(read(PresenceCard, house(...states), config), expected, states.join());
    assert.deepEqual(read(PresenceMiniCard, house(...states)), expected, states.join());
    // The classic mini card has the summary under its title, no pill.
    assert.equal(read(PresenceMiniCard, house(...states), { illustration: false })[0], expected[2], states.join());
  }
  // The classic header's count has the color of its house icon.
  assert.match(render(PresenceCard, { illustration: false }, house("Work", "unknown")), /class="logo zone"[\s\S]*class="chip zone"/);
  assert.match(render(PresenceMiniCard, { illustration: false }, house("Work", "unknown")), /class="logo zone"[\s\S]*class="st zone"/);
  assert.match(render(PresenceCard, { illustration: false }, house("not_home", "unknown")), /class="chip unknown"/);
  assert.match(render(PresenceMiniCard, { illustration: false }, house("unknown", "unknown")), /class="st unknown"/);
  assert.match(render(PresenceMiniCard, { illustration: false }, house("not_home", "not_home")), /class="st away"/);
});

test("an unavailable person is told apart from an unknown one on their row and avatar, not in the summary", () => {
  const states = { ...HOME, "person.a": person("a", "unknown"), "person.b": person("b", "unavailable") };
  const full = render(PresenceCard, {}, states);
  assert.match(full, /class="person clickable unknown"[\s\S]*?class="avatar unknown"[\s\S]*?title="Unknown"/);
  assert.match(full, /class="person clickable unavailable"[\s\S]*?class="avatar unavailable"[\s\S]*?title="Unavailable"/);
  assert.match(full, /Presence unknown/);
  assert.match(render(PresenceMiniCard, {}, states), /title="B · Unavailable"/);
});

test("show_away: false hides people away, a missing person is reported", () => {
  const states = { "person.a": person("a", "home"), "person.b": person("b", "not_home") };
  assert.doesNotMatch(render(PresenceCard, { show_away: false }, states), /data-entity="person\.b"/);
  assert.match(render(PresenceCard, { entities: ["person.a", "person.zz"] }, states), /Person not found: person\.zz/);
  assert.match(render(PresenceCard, {}, {}), /No person found/);
});

test("a configured person that no longer exists is reported on its own line, the others stay shown", () => {
  const states = { ...HOME, "person.a": person("a", "home"), "person.b": person("b", "not_home") };
  const config = { entities: ["person.a", "person.zz", "person.b"] };
  const full = render(PresenceCard, config, states);
  assert.match(full, /data-entity="person\.a"/);
  assert.match(full, /data-entity="person\.b"/);
  assert.match(full, /class="banner/);
  assert.match(full, /1 of 2 at home/);
  assert.equal(full.match(/class="warning[ "]/g).length, 1);
  assert.match(full, /Person not found: person\.zz/);
  const mini = render(PresenceMiniCard, config, states);
  assert.equal(mini.match(/class="face /g).length, 2);
  assert.match(mini, /Person not found: person\.zz/);
  // Two missing: one line each; all missing: the warning alone, every missing one listed.
  const two = render(PresenceCard, { entities: ["person.a", "person.x", "person.y"] }, states);
  assert.match(two, /Person not found: person\.x[\s\S]*Person not found: person\.y/);
  const none = render(PresenceCard, { entities: ["person.x", "person.y"] }, states);
  assert.doesNotMatch(none, /class="(header|banner)/);
  assert.match(none, /Person not found: person\.x[\s\S]*Person not found: person\.y/);
  // show_away: false never hides the warning.
  assert.match(render(PresenceCard, { ...config, show_away: false }, states), /Person not found: person\.zz/);
});

test("mini card: one face per person, the zoom button switches to the full card", () => {
  const states = { "person.a": person("a", "home"), "person.b": person("b", "Work") };
  const el = new PresenceMiniCard();
  el._config = { illustration: false };
  el._hass = { states, language: "en" };
  const mini = el._render();
  assert.equal(mini.match(/class="face /g).length, 2);
  assert.match(mini, /class="zoom"/);
  // One row like the alarm mini card: the summary in color under the title, no chip, the faces before
  // the zoom button, on the row when the card is wide enough for two faces.
  assert.match(mini, /class="st home"><span class="dot"><\/span>1 of 2 at home/);
  assert.doesNotMatch(mini, /class="chip/);
  assert.match(mini, /class="faces">[\s\S]*class="zoom"/);
  // Faces on the title row until the card is measured too narrow for them.
  assert.match(mini, /class="mini row"/);
  el._inline = false;
  assert.match(el._render(), /class="mini">/);
  el._inline = true;
  el._zoomed = true;
  assert.match(el._render(), /class="person /);
  el._config = { zoom: false, illustration: false };
  el._zoomed = false;
  assert.doesNotMatch(el._render(), /class="zoom"/);
});

test("editor keeps the YAML name/picture entity objects when the form re-emits plain ids", () => {
  const editor = new PresenceCardEditor();
  const events = [];
  editor.dispatchEvent = (ev) => events.push(ev);
  editor.setConfig({ entities: [{ entity: "person.a", name: "Me", picture: "/local/me.png" }, "person.b"] });
  editor.hass = { states: {}, language: "en" };
  // The entity selector works on plain ids: person.b removed, person.c added.
  editor._form.listeners["value-changed"]({
    stopPropagation() {},
    detail: { value: { entities: ["person.a", "person.c"], sort: "presence", show_since: true, show_distance: true, show_battery: true, show_away: true } },
  });
  // JSON comparison: the config objects were created in the card's realm, with its own Object prototype.
  assert.equal(
    JSON.stringify(events[0].detail.config),
    JSON.stringify({ entities: [{ entity: "person.a", name: "Me", picture: "/local/me.png" }, "person.c"] })
  );
});

test("editor: a state update alone does not rebuild the form's data and schema", () => {
  const editor = new PresenceCardEditor();
  editor.setConfig({ entities: ["person.a"] });
  editor.hass = { states: {}, language: "en" };
  const { data, schema } = editor._form;
  editor.hass = { states: { "person.a": {} }, language: "en" };
  assert.equal(editor._form.data, data);
  assert.equal(editor._form.schema, schema);
  editor.setConfig({ entities: ["person.a"], title: "T" });
  assert.notEqual(editor._form.data, data);
  assert.equal(editor._form.schema, schema);
  editor.hass = { states: {}, language: "fr" };
  assert.notEqual(editor._form.schema, schema);
  assert.equal(editor._form.schema[2].selector.select.options[0].label, STRINGS.fr.sort_presence);
});

const LANGS = ["fr", "de", "es", "sr", "sr-Latn", "it", "nl", "pt", "pl", "ro", "da", "sv", "bg", "ru", "uk", "hu", "sk", "cs", "sl", "lv", "el"];

test("every supported language has a dictionary", () => {
  assert.deepEqual(Object.keys(STRINGS).sort(), ["en", ...LANGS].sort());
});

for (const l of LANGS) {
  test(`${l} strings cover exactly the English keys, same placeholders, no empty value`, () => {
    assert.deepEqual(Object.keys(STRINGS[l]).sort(), Object.keys(STRINGS.en).sort());
    for (const [k, v] of Object.entries(STRINGS.en)) {
      const ph = (x) => (x.match(/\{\w+\}/g) || []).sort();
      assert.deepEqual(ph(STRINGS[l][k]), ph(v), `${l}.${k} placeholders`);
      assert.ok(String(STRINGS[l][k]).trim(), `${l}.${k} is empty`);
    }
  });
}

test("language: full tag if translated, else the part before the dash, else English", () => {
  const of = (language) => lang({ language }, {});
  assert.equal(of("fr-FR"), "fr");
  assert.equal(of("de-CH"), "de");
  assert.equal(of("sr-Latn"), "sr-Latn");
  assert.equal(of("sr"), "sr");
  assert.equal(of("it-IT"), "it");
  assert.equal(of("nl-BE"), "nl");
  assert.equal(of("pt"), "pt");
  // Brazilian Portuguese falls back to European Portuguese, on purpose.
  assert.equal(of("pt-BR"), "pt");
  assert.equal(of("pl-PL"), "pl");
  assert.equal(of("ro-RO"), "ro");
  assert.equal(of("sv-SE"), "sv");
  assert.equal(of("uk-UA"), "uk");
  assert.equal(of("cs-CZ"), "cs");
  assert.equal(of("el-GR"), "el");
  assert.equal(of("ja"), "en");
  // Priority unchanged: the card's language, then the user's locale, then the server language.
  assert.equal(lang({ language: "fr", locale: { language: "sr-Latn" } }, {}), "sr-Latn");
  assert.equal(lang({ language: "fr", locale: { language: "sr-Latn" } }, { language: "de" }), "de");
});

// Same key paths as English, arrays of the same length, same placeholders.
const paths = (o, pre = "") =>
  Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === "object" ? [`${pre}${k}${Array.isArray(v) ? `[${v.length}]` : ""}`, ...paths(v, `${pre}${k}.`)] : [`${pre}${k}`]
  );
for (const l of LANGS) {
  test(`${l} strings cover exactly the English key paths`, () => {
    assert.deepEqual(paths(STRINGS[l]).sort(), paths(STRINGS.en).sort());
  });
}

test("Serbian scripts: no Latin letters in sr, units included, no Cyrillic in sr-Latn (placeholders aside)", () => {
  for (const [k, v] of Object.entries(STRINGS.sr)) assert.doesNotMatch(v.replace(/\{\w+\}/g, ""), /[A-Za-z]/, `sr.${k}`);
  for (const [k, v] of Object.entries(STRINGS["sr-Latn"])) assert.doesNotMatch(v, /[\u0400-\u04FF]/, `sr-Latn.${k}`);
});

test("editor offers Serbian in Cyrillic and Latin script", () => {
  const editor = new PresenceCardEditor();
  editor.setConfig({});
  editor.hass = { states: {}, language: "sr-Latn" };
  const options = editor._form.schema.find((s) => s.name === "language").selector.select.options;
  const serbian = options.filter((o) => o.value.startsWith("sr")).map((o) => `${o.value}=${o.label}`);
  assert.equal(serbian.join(", "), "sr=Српски, sr-Latn=Srpski (latinica)");
  assert.equal(editor._form.schema[2].selector.select.options[0].label, STRINGS["sr-Latn"].sort_presence);
});

test("editor: schema and labels set again once the language's translations are in", () => {
  // Until its file has loaded, a language reads the English texts (scripts/i18n-split.mjs).
  const fr = { ...STRINGS.fr };
  for (const k of Object.keys(fr)) STRINGS.fr[k] = STRINGS.en[k];
  try {
    const editor = new PresenceCardEditor();
    const config = { type: "custom:presence-card", language: "fr" };
    editor.setConfig(config);
    editor.hass = { states: {}, language: "en" };
    const form = editor._form;
    const [schema, label] = [form.schema, form.computeLabel];
    assert.equal(label({ name: "sort" }), STRINGS.en.sort);
    Object.assign(STRINGS.fr, fr);
    // The redraw the translations loader asks for once the file is in.
    editor.setConfig(config);
    assert.notEqual(form.schema, schema);
    assert.notEqual(form.computeLabel, label);
    assert.ok(JSON.stringify(form.schema).includes(JSON.stringify(fr.sort_presence)));
    assert.equal(form.computeLabel({ name: "sort" }), fr.sort);
  } finally {
    Object.assign(STRINGS.fr, fr);
  }
});

test("editor offers every language, after Serbian, with its native name", () => {
  const editor = new PresenceCardEditor();
  editor.setConfig({});
  editor.hass = { states: {}, language: "pl" };
  const options = editor._form.schema.find((s) => s.name === "language").selector.select.options;
  assert.equal(options.map((o) => o.value).join(","), ",en,fr,de,es,sr,sr-Latn,it,nl,pt,pl,ro,da,sv,bg,ru,uk,hu,sk,cs,sl,lv,el");
  assert.equal(
    options.slice(7, 11).map((o) => o.label).join(", "),
    "Italiano, Nederlands, Português (Portugal), Polski"
  );
  assert.equal(
    options.slice(-12).map((o) => o.label).join(", "),
    "Română, Dansk, Svenska, Български, Русский, Українська, Magyar, Slovenčina, Čeština, Slovenščina, Latviešu, Ελληνικά"
  );
  assert.equal(options[0].label, STRINGS.pl.lang_auto);
  for (const o of options.slice(1)) assert.ok(STRINGS[o.value], `no dictionary for ${o.value}`);
});


test("movements: arrivals, departures and zones from the logbook, newest first", () => {
  const t0 = Date.parse("2026-10-25T07:00:00Z") / 1000;
  const events = [
    { entity_id: "person.a", state: "home", when: t0 },
    { entity_id: "person.a", state: "not_home", when: t0 + 600 },
    { entity_id: "person.a", state: "Work", when: t0 + 1800 },
    { entity_id: "person.a", state: "unavailable", when: t0 + 2000 },
    { entity_id: "person.a", state: "not_home", when: t0 + 30000 },
    { entity_id: "person.b", state: "home", when: t0 + 31000 },
    { entity_id: "person.b", state: "home", when: t0 + 32000 },
    { entity_id: "light.x", state: "on", when: t0 + 33000 },
  ];
  const moves = movesFrom(events, { "person.a": "A", "person.b": "B" });
  assert.deepEqual(
    JSON.parse(JSON.stringify(moves.map((m) => [m.name, m.kind, m.zone]))),
    [
      ["B", "moved_home", ""],
      ["A", "left_zone", "Work"],
      ["A", "moved_zone", "Work"],
      ["A", "moved_away", ""],
      ["A", "moved_home", ""],
    ]
  );
  assert.equal(moves[0].when, (t0 + 31000) * 1000);
});

test("movements: the state at the start of the window is read against, not shown", () => {
  const start = Date.parse("2026-10-25T07:00:00Z");
  const t0 = start / 1000;
  const events = [
    // At Work when the window opened, then away: left Work, not left home.
    { entity_id: "person.a", state: "Work", when: t0 },
    { entity_id: "person.a", state: "not_home", when: t0 + 600 },
    // Home all along: no movement.
    { entity_id: "person.b", state: "home", when: t0 - 3600 },
  ];
  const moves = movesFrom(events, { "person.a": "A", "person.b": "B" }, start);
  assert.deepEqual(
    JSON.parse(JSON.stringify(moves.map((m) => [m.name, m.kind, m.zone]))),
    [["A", "left_zone", "Work"]]
  );
});

test("movements section: folded by default, read from the history once unfolded", async () => {
  const states = { ...HOME, "person.a": person("a", "home") };
  const el = new PresenceCard();
  el._config = {};
  const calls = [];
  el._hass = {
    states,
    language: "en",
    callWS: async (msg) => {
      calls.push(msg);
      // Compressed history: the start-time state (stamped with the start), then the changes.
      const start = Date.parse(msg.start_time) / 1000;
      return {
        "person.a": [
          { s: "Work", lu: start },
          { s: "not_home", lu: Date.now() / 1000 - 600 },
          { s: "home", lu: Date.now() / 1000 - 60 },
        ],
      };
    },
  };
  el._update = () => {};
  let html = el._render();
  assert.match(html, /class="moves-toggle" aria-expanded="false"/);
  assert.doesNotMatch(html, /class="mlist"/);
  assert.equal(calls.length, 0);
  el._movesOpen = true;
  el._render();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].type, "history/history_during_period");
  assert.deepEqual([...calls[0].entity_ids], ["person.a"]);
  assert.equal(calls[0].include_start_time_state, true);
  assert.equal(calls[0].no_attributes, true);
  await new Promise((r) => setTimeout(r, 0));
  html = el._render();
  assert.match(html, /class="move moved_home"/);
  assert.match(html, /A arrived home/);
  assert.match(html, /A left Work/);
  assert.doesNotMatch(html, /A left home/);
  assert.doesNotMatch(html, /A arrived at Work/);
  // Unchanged people: the history is not read again.
  assert.equal(calls.length, 1);
  assert.doesNotMatch(render(PresenceCard, { show_moves: false }, states), /class="moves-toggle"/);
});

// Proximity sensors as the core integration creates them: one pair per tracked person and proximity entry.
const prox = (id, state, attributes = {}) => ({ entity_id: id, state, attributes });

test("proximity: sensors found in the entity registry by platform and translation key, whatever their language", () => {
  const states = {
    ...HOME,
    "person.alex": person("alex", "not_home", { friendly_name: "Alex", latitude: 48.2154, longitude: -1.5622 }),
    "person.jean": person("jean", "not_home", { friendly_name: "Jean-Pierre" }),
    "sensor.maison_alex_direction_de_deplacement": prox("sensor.maison_alex_direction_de_deplacement", "towards"),
    "sensor.maison_alex_distance": prox("sensor.maison_alex_distance", "2.5", { unit_of_measurement: "km" }),
    "sensor.maison_jean_pierre_direction_de_deplacement": prox("sensor.maison_jean_pierre_direction_de_deplacement", "away_from"),
    "sensor.maison_plus_proche_direction": prox("sensor.maison_plus_proche_direction", "towards"),
  };
  const entities = {
    "sensor.maison_alex_direction_de_deplacement": { platform: "proximity", translation_key: "dir_of_travel", device_id: "p1" },
    "sensor.maison_alex_distance": { platform: "proximity", translation_key: "dist_to_zone", device_id: "p1" },
    "sensor.maison_jean_pierre_direction_de_deplacement": { platform: "proximity", translation_key: "dir_of_travel", device_id: "p1" },
    // The "nearest" sensors of the entry are not a person's.
    "sensor.maison_plus_proche_direction": { platform: "proximity", translation_key: "nearest_dir_of_travel", device_id: "p1" },
  };
  const hass = { states, entities };
  assert.deepEqual(
    { ...proximityOf(hass, { entity: "person.alex" }) },
    { direction: "sensor.maison_alex_direction_de_deplacement", distance: "sensor.maison_alex_distance" }
  );
  // Matched by the person's name when its id differs.
  assert.equal(proximityOf(hass, { entity: "person.jean" }).direction, "sensor.maison_jean_pierre_direction_de_deplacement");
  const p = personInfo(hass, { entity: "person.alex" }, NOW);
  assert.equal(p.direction, "towards");
  // The Proximity distance comes before the one computed from the coordinates.
  assert.equal(p.km, 2.5);
  // At home: neither direction nor distance.
  const home = personInfo({ ...hass, states: { ...states, "person.alex": person("alex", "home") } }, { entity: "person.alex" }, NOW);
  assert.equal(home.direction, null);
  assert.equal(home.km, null);
});

test("proximity: without registry, the English entity ids; a proximity named after a person keeps each one's sensors", () => {
  const states = {
    "person.alex": person("alex", "not_home"),
    "person.sam": person("sam", "Work"),
    "sensor.alex_alex_direction_of_travel": prox("sensor.alex_alex_direction_of_travel", "stationary"),
    "sensor.alex_alex_distance": prox("sensor.alex_alex_distance", "1200", { unit_of_measurement: "m" }),
    "sensor.alex_sam_direction_of_travel": prox("sensor.alex_sam_direction_of_travel", "away_from"),
    "sensor.alex_sam_distance": prox("sensor.alex_sam_distance", "3", { unit_of_measurement: "mi" }),
    // A distance sensor of another integration is not a Proximity one.
    "sensor.car_alex_distance": prox("sensor.car_alex_distance", "99"),
  };
  assert.deepEqual(
    { ...proximityOf({ states }, { entity: "person.alex" }) },
    { direction: "sensor.alex_alex_direction_of_travel", distance: "sensor.alex_alex_distance" }
  );
  assert.deepEqual(
    { ...proximityOf({ states }, { entity: "person.sam" }) },
    { direction: "sensor.alex_sam_direction_of_travel", distance: "sensor.alex_sam_distance" }
  );
  assert.equal(personInfo({ states }, { entity: "person.alex" }, NOW).km, 1.2);
  const sam = personInfo({ states }, { entity: "person.sam" }, NOW);
  assert.equal(sam.direction, "away_from");
  assert.ok(Math.abs(sam.km - 4.828032) < 1e-9);
  // No sensor for that person.
  assert.equal(proximityOf({ states }, { entity: "person.robin" }), null);
});

test("proximity: sensors set in the configuration, unknown states ignored, distances converted to km", () => {
  const states = {
    ...HOME,
    "person.a": person("a", "not_home", { latitude: 48.2154, longitude: -1.5622 }),
    "sensor.my_dir": prox("sensor.my_dir", "arrived"),
    "sensor.my_dist": prox("sensor.my_dist", "unknown", { unit_of_measurement: "m" }),
  };
  const item = { entity: "person.a", proximity_direction: "sensor.my_dir", proximity_distance: "sensor.my_dist" };
  assert.deepEqual({ ...proximityOf({ states }, item) }, { direction: "sensor.my_dir", distance: "sensor.my_dist" });
  const p = personInfo({ states }, item, NOW);
  // "arrived" and "unknown" show nothing; an unknown distance falls back to the coordinates.
  assert.equal(p.direction, null);
  assert.ok(p.km > 13 && p.km < 14);
  assert.equal(distanceKm(prox("x", "500", { unit_of_measurement: "m" })), 0.5);
  assert.equal(distanceKm(prox("x", "500")), 0.5);
  assert.equal(distanceKm(prox("x", "1", { unit_of_measurement: "parsec" })), null);
});

test("proximity: direction icon and label in the row and the mini card's face, show_direction: false hides it", () => {
  const states = {
    ...HOME,
    "person.alex": person("alex", "not_home"),
    "sensor.home_alex_direction_of_travel": prox("sensor.home_alex_direction_of_travel", "towards"),
    "sensor.home_alex_distance": prox("sensor.home_alex_distance", "3400", { unit_of_measurement: "m" }),
  };
  const html = render(PresenceCard, {}, states);
  assert.match(html, /class="dir towards" title="Arriving · from home"><svg class="icon" viewBox="0 0 24 24" role="img" aria-label="Arriving">/);
  assert.match(html, /3\.4 km<\/span>/);
  // Distance hidden: the direction keeps its label.
  assert.match(render(PresenceCard, { show_distance: false }, states), /class="dir towards" title="Arriving">[\s\S]*?<\/svg>Arriving<\/span>/);
  const off = render(PresenceCard, { show_direction: false }, states);
  assert.doesNotMatch(off, /class="dir /);
  assert.match(off, /class="dist" title="from home">/);
  assert.match(render(PresenceMiniCard, {}, states), /title="Alex · Away · Arriving"/);
  assert.match(render(PresenceMiniCard, { show_direction: false }, states), /title="Alex · Away"/);
  // Every direction is translated in every language.
  for (const l of Object.keys(STRINGS)) for (const d of ["towards", "away_from", "stationary"]) assert.ok(STRINGS[l][`dir_${d}`], `${l}.dir_${d}`);
});

test("proximity: a change of direction re-renders the card", () => {
  const states = {
    "person.alex": person("alex", "not_home"),
    "sensor.home_alex_direction_of_travel": prox("sensor.home_alex_direction_of_travel", "towards"),
  };
  const el = new PresenceCard();
  el._config = { show_since: false };
  el._hass = { states, language: "en" };
  const before = el._signature();
  el._hass = { states: { ...states, "sensor.home_alex_direction_of_travel": prox("sensor.home_alex_direction_of_travel", "away_from") }, language: "en" };
  assert.notDeepEqual(el._signature(), before);
});

test("unknown / unavailable person: no distance from the last GPS fix", () => {
  const gps = { latitude: 48.2154, longitude: -1.5622 };
  const states = { ...HOME, "person.a": person("a", "unknown", gps), "person.b": person("b", "unavailable", gps) };
  assert.equal(personInfo({ states }, { entity: "person.a" }, NOW).km, null);
  assert.equal(personInfo({ states }, { entity: "person.b" }, NOW).km, null);
});

test("header logo: aria-label in the card's language", () => {
  const states = { ...HOME, "person.a": person("a", "home") };
  for (const Card of [PresenceCard, PresenceMiniCard]) {
    const html = render(Card, { language: "fr" }, states);
    assert.match(html, new RegExp(`role="img" aria-label="${STRINGS.fr.title}"`));
    assert.doesNotMatch(render(Card, { language: "de" }, states), /aria-label="Presence"/);
  }
});

// A card with the movements unfolded and already read, rendered without the history being read again.
const movesCard = (config, hass, moves) => {
  const el = new PresenceCard();
  el._config = config;
  el._hass = { states: { ...HOME, "person.a": person("a", "home") }, ...hass };
  el._update = () => {};
  el._movesOpen = true;
  el._loadMoves = () => {};
  el._moves = moves;
  return el._render();
};

test("movements: entries older than 24 hours are dropped at render", () => {
  const html = movesCard({}, { language: "en" }, [
    { id: "person.a", name: "A", kind: "moved_home", zone: "", when: Date.now() - 3600000 },
    { id: "person.a", name: "A", kind: "moved_away", zone: "", when: Date.now() - 25 * 3600000 },
  ]);
  assert.match(html, /A arrived home/);
  assert.doesNotMatch(html, /A left home/);
});

test("movements: read again each hour, not only when someone moves", () => {
  const el = new PresenceCard();
  el._config = {};
  let calls = 0;
  el._hass = { states: { ...HOME, "person.a": person("a", "home") }, language: "en", callWS: async () => {
      calls++;
      return {};
    },
  };
  const people = [{ id: "person.a", name: "A" }];
  const realNow = Date.now;
  try {
    Date.now = () => NOW;
    el._loadMoves(people);
    el._loadMoves(people);
    assert.equal(calls, 1);
    Date.now = () => NOW + 3600000;
    el._loadMoves(people);
    assert.equal(calls, 2);
  } finally {
    Date.now = realNow;
  }
});

test("movements: times follow the profile's time format and the card's language", () => {
  const when = Date.now() - 60000;
  const m = [{ id: "person.a", name: "A", kind: "moved_home", zone: "", when }];
  const time = (locale, hour12) => new Date(when).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hour12 });
  // (Ends with: a weekday comes first just after midnight.)
  const mtime = (html) => html.match(/class="mtime">([^<]*)</)[1];
  assert.ok(mtime(movesCard({}, { language: "en", locale: { language: "en", time_format: "24" } }, m)).endsWith(time("en", false)));
  assert.ok(mtime(movesCard({}, { language: "fr", locale: { language: "fr", time_format: "12" } }, m)).endsWith(time("fr", true)));
  // The card's language wins over Home Assistant's.
  assert.ok(mtime(movesCard({ language: "de" }, { language: "en", locale: { language: "en", time_format: "language" } }, m)).endsWith(new Date(when).toLocaleTimeString("de", { hour: "2-digit", minute: "2-digit" })));
});

test("distances in the locale's number format", () => {
  const nf = (locale, unit, digits, v) =>
    new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "short", maximumFractionDigits: digits }).format(v);
  assert.equal(fmtDistance(2.54, false, "fr"), nf("fr", "kilometer", 1, 2.54));
  assert.match(fmtDistance(2.54, false, "fr"), /^2,5\s?km$/);
  assert.equal(fmtDistance(2.54, false, "en"), "2.5 km");
  assert.equal(fmtDistance(12345.6, false, "de"), nf("de", "kilometer", 0, 12345.6));
  assert.match(fmtDistance(12345.6, false, "de"), /^12\.346\s?km$/);
  assert.equal(fmtDistance(0.42, false, "fr"), nf("fr", "meter", 0, 420));
  assert.equal(fmtDistance(3, true, "en"), "1.9 mi");
  // The row follows the card's language.
  const states = { ...HOME, "person.b": person("b", "not_home", { latitude: 48.1273, longitude: -1.6778 }) };
  const html = render(PresenceCard, { entities: ["person.b"], language: "fr" }, states);
  assert.ok(html.includes(nf("fr", "kilometer", 1, personInfo({ states }, { entity: "person.b" }, NOW).km)));
});

test("Intl locale: Home Assistant's region kept, a bare pt is European Portuguese", () => {
  assert.equal(intlLang({ locale: { language: "pt" } }, {}), "pt-PT");
  assert.equal(intlLang({ locale: { language: "en" } }, { language: "pt" }), "pt-PT");
  assert.equal(intlLang({ locale: { language: "pt-BR" } }, {}), "pt-BR");
  assert.equal(intlLang({ locale: { language: "fr-CA" } }, {}), "fr-CA");
  assert.equal(intlLang({ locale: { language: "fr-CA" } }, { language: "de" }), "de");
  assert.equal(intlLang({ locale: { language: "sr-Latn" } }, {}), "sr-Latn");
  // A language the card does not translate keeps its own formats (texts in English).
  assert.equal(intlLang({ locale: { language: "ja" } }, {}), "ja");
  assert.equal(intlLang({ locale: { language: "zh-Hant" } }, {}), "zh-Hant");
  assert.equal(intlLang({ language: "fi" }, {}), "fi");
  assert.equal(intlLang({ locale: { language: "ja" } }, { language: "de" }), "de");
  assert.equal(intlLang({}, {}), "en");
});

test("proximity: a registry without Proximity sensors is not searched again in the states at each update", () => {
  let scans = 0;
  const counted = (states) =>
    new Proxy(states, {
      ownKeys(t) {
        scans++;
        return Reflect.ownKeys(t);
      },
    });
  const entities = { "sensor.phone_battery": { platform: "mobile_app", device_id: "d1" } };
  const states = { "person.alex": person("alex", "not_home") };
  assert.deepEqual([...proximitySensors({ entities, states: counted(states) })], []);
  assert.deepEqual([...proximitySensors({ entities, states: counted({ ...states }) })], []);
  assert.equal(scans, 0);
  // Without registry, the states are read (and again when they change).
  proximitySensors({ states: counted(states) });
  proximitySensors({ states: counted({ ...states }) });
  assert.equal(scans, 2);
});

test("travel time home from the person's travel_time sensor, only while away", () => {
  const states = {
    ...HOME,
    "person.a": person("a", "not_home"),
    "person.b": person("b", "home"),
    "sensor.a_to_home": { entity_id: "sensor.a_to_home", state: "0.4", attributes: { unit_of_measurement: "h" } },
  };
  assert.equal(personInfo({ states }, { entity: "person.a", travel_time: "sensor.a_to_home" }, NOW).travel, 24);
  assert.equal(personInfo({ states }, { entity: "person.b", travel_time: "sensor.a_to_home" }, NOW).travel, null);
  assert.equal(personInfo({ states }, { entity: "person.a" }, NOW).travel, null);

  const el = new PresenceCard();
  el._config = {};
  el._hass = { states, language: "en" };
  const p = personInfo({ states }, { entity: "person.a", travel_time: "sensor.a_to_home" }, NOW);
  assert.match(el._row(p), /<span class="eta" title="Travel time home">.*24 min<\/span>/);
  el._config = { show_travel: false };
  assert.doesNotMatch(el._row(p), /class="eta"/);
});

test("folding: a tap elsewhere (pointer) folds the movements and collapses the mini card, not a press in the card released outside; leaving the page folds back too", () => {
  const outside = { composedPath: () => [{ tagName: "DIV" }] };
  const el = new PresenceCard();
  el._config = {};
  el._hass = { states: { ...HOME, "person.a": person("a", "home") }, language: "en" };
  el._update = () => {};
  el.connectedCallback();
  el._movesOpen = true;
  // Pressed in the card and released outside: the movements stay unfolded.
  el._foldMovesWatch.tap({ composedPath: () => [el] });
  assert.equal(el._movesOpen, true);
  // A tap on a spot that sends no click (iOS): the pointer alone folds them.
  el._foldMovesWatch.tap(outside);
  assert.equal(el._movesOpen, false);
  // Left unfolded and back on the page: folded.
  el._movesOpen = true;
  el.disconnectedCallback();
  el.connectedCallback();
  assert.equal(el._movesOpen, false);
  el.disconnectedCallback();
  // The mini card comes back compact.
  const mini = new PresenceMiniCard();
  mini._config = {};
  mini._hass = el._hass;
  mini._update = () => {};
  mini.connectedCallback();
  mini._zoomed = true;
  mini._onOutsideWatch.tap(outside);
  assert.equal(mini._zoomed, false);
  mini._zoomed = true;
  mini.disconnectedCallback();
  mini.connectedCallback();
  assert.equal(mini._zoomed, false);
  mini.disconnectedCallback();
});

test("illustrated header: a window for everyone, lit with them at it when home, dark otherwise", () => {
  const scene = (html) => html.slice(html.indexOf('<svg class="pr-scene"'), html.indexOf('<div class="htext">'));
  const count = (html, re) => (scene(html).match(re) || []).length;
  const home = /class="pr-body" data-figure=/g;
  const two = { ...HOME, "person.a": person("a", "home"), "person.b": person("b", "home"), "person.c": person("c", "not_home") };
  const html = render(PresenceCard, {}, two);
  assert.match(html, /class="banner"/);
  assert.equal(count(html, home), 2);
  assert.equal(count(html, /<clipPath id="[^"]+"><rect /g), 3, "a window each, the dark one of the person away included");
  // The first of the configuration is at the first window, wherever the list sorts them.
  const first = (config, states) => scene(render(PresenceCard, config, states)).match(/data-figure="(\w+)"/)?.[1];
  assert.equal(first({ entities: ["person.c", "person.a"] }, two), "woman", "the second one, home");
  assert.equal(first({ entities: ["person.a", "person.c"] }, two), "man");
  assert.equal(first({ entities: [{ entity: "person.a", figure: "woman" }] }, two), "woman");
  assert.equal(first({ entities: [{ entity: "person.a", figure: "nobody" }] }, two), "man", "an unknown figure is ignored");
  // Nobody home: the cat asleep, alone.
  const none = render(PresenceCard, {}, { ...HOME, "person.a": person("a", "not_home") });
  assert.equal(count(none, home), 0);
  assert.match(none, /class="pr-cat asleep"/);
  // Never more than six people.
  const many = Object.fromEntries(["a", "b", "c", "d", "e", "f", "g"].map((id) => [`person.${id}`, person(id, "home")]));
  assert.equal(count(render(PresenceCard, {}, many), home), 6);
  // The mini card has the same banner, its faces under it.
  const mini = render(PresenceMiniCard, {}, two);
  assert.match(mini, /class="banner"[\s\S]*class="faces"/);
  // illustration: false keeps the classic header.
  const classic = render(PresenceCard, { illustration: false }, two);
  assert.doesNotMatch(classic, /class="banner/);
  assert.match(classic, /class="header"/);
});

test("illustrated header: in a zone, on the way back, unknown; clean markup with ids of its own", () => {
  for (const night of ["day", "night"]) {
    const drawn = ["home", "not_home", "Work", "unknown", "unavailable"].map((state) => {
      const html = render(PresenceCard, { illustration_theme: night }, { ...HOME, "person.a": person("a", state), "person.b": person("b", "home") });
      const art = html.slice(html.indexOf('<svg class="pr-walls"'), html.indexOf('<div class="htext">'));
      assert.doesNotMatch(art, /undefined|NaN|null/, state);
      const ids = [...art.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
      assert.equal(new Set(ids).size, ids.length, state);
      for (const [, ref] of art.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(ref), `${state}: ${ref}`);
      return art;
    });
    assert.equal(new Set(drawn).size, 5);
    assert.match(drawn[2], /#0a84d6/);
    // The shadow of the person, the sign of the state on it: nobody else's window has one.
    for (const [i, color] of [[3, "#b45309"], [4, night === "day" ? "#5a6d84" : "#6379a6"]]) {
      assert.equal(drawn[i].match(/data-shadow="man"/g).length, 1);
      assert.match(drawn[i], new RegExp(color));
      assert.equal(drawn[i].match(/data-figure=/g).length, 1, "only the person at home has a face");
    }
    for (const i of [0, 1, 2]) assert.doesNotMatch(drawn[i], /data-shadow/);
  }
});

test("illustrated header: the icon's color follows the house's status", () => {
  const icon = (states, config = {}) => render(PresenceCard, config, { ...HOME, ...states }).match(/class="logo ([a-z]+)"/)[1];
  assert.equal(icon({ "person.a": person("a", "home"), "person.b": person("b", "Work") }), "home");
  assert.equal(icon({ "person.a": person("a", "not_home"), "person.b": person("b", "Work") }), "zone");
  assert.equal(icon({ "person.a": person("a", "unavailable") }), "unknown");
  assert.equal(icon({ "person.a": person("a", "not_home") }), "away");
  assert.equal(icon({ "person.a": person("a", "not_home") }, { illustration: false }), "away");
});

test("illustrated header: night from illustration_theme, else the dark theme alone", () => {
  const states = { ...HOME, "person.a": person("a", "home") };
  const night = (config, extra = {}, hass = {}) => {
    const el = new PresenceCard();
    el._config = config;
    el._hass = { states: { ...states, ...extra }, language: "en", ...hass };
    return /class="banner night"/.test(el._render());
  };
  const sun = (state) => ({ "sun.sun": { entity_id: "sun.sun", state } });
  assert.equal(night({}), false);
  assert.equal(night({}, sun("below_horizon")), false, "light theme after sunset: day");
  assert.equal(night({}, sun("below_horizon"), { themes: { darkMode: true } }), true);
  assert.equal(night({}, sun("above_horizon"), { themes: { darkMode: true } }), true);
  assert.equal(night({}, sun("above_horizon"), { themes: { darkMode: false } }), false);
  assert.equal(night({ illustration_theme: "day" }, sun("above_horizon"), { themes: { darkMode: true } }), false);
  assert.equal(night({}, {}, { themes: { darkMode: true } }), true);
  assert.equal(night({ illustration_theme: "day" }, sun("below_horizon")), false);
  assert.equal(night({ illustration_theme: "night" }, sun("above_horizon")), true);
});

test("editor: illustration toggle and theme, defaults kept out of the YAML", () => {
  assert.equal(PresenceCardEditor.toggles[0], "illustration");
  const editor = new PresenceCardEditor();
  editor.setConfig({});
  editor.hass = { language: "en", states: {} };
  const names = editor._form.schema.map((s) => s.name);
  assert.ok(names.includes("illustration_theme"));
  assert.equal(editor._form.data.illustration, true);
  assert.equal(editor._form.data.illustration_theme, "auto");
  const changed = [];
  editor.dispatchEvent = (ev) => changed.push(ev.detail.config);
  editor._form.listeners["value-changed"]({ stopPropagation() {}, detail: { value: { illustration: true, illustration_theme: "auto" } } });
  editor._form.listeners["value-changed"]({ stopPropagation() {}, detail: { value: { illustration: false, illustration_theme: "night" } } });
  assert.equal(JSON.stringify(changed), JSON.stringify([{}, { illustration: false, illustration_theme: "night" }]));
});

test("illustration strings in every language", () => {
  for (const [l, s] of Object.entries(STRINGS))
    for (const k of ["illustration", "illustration_theme", "theme_auto", "theme_day", "theme_night"]) assert.ok(s[k], `${l}.${k}`);
});

test("mini card, classic header: the logo takes the house's status colour, the zoom button has a label", () => {
  const el = new PresenceMiniCard();
  el._config = { illustration: false };
  el._hass = { states: { "person.a": person("a", "Work"), "person.b": person("b", "not_home") }, language: "en" };
  assert.match(el._render(), /class="logo zone"/);
  el._hass = { states: { "person.a": person("a", "not_home") }, language: "en" };
  assert.match(el._render(), /class="logo away"/);
  assert.match(el._render(), /class="zoom" title="[^"]+" aria-label="[^"]+"/);
});

test("mini card grid: auto rows, compact and zoomed, like its siblings", () => {
  const mini = new PresenceMiniCard();
  assert.deepEqual({ ...mini.getGridOptions() }, { columns: 6, min_columns: 6, rows: "auto" });
  mini._zoomed = true;
  assert.equal(mini.getGridOptions().rows, "auto");
  assert.equal(mini.getGridOptions().columns, 12);
});

test("position to check: its age, its accuracy, and a reference tracker that disagrees for long (#88)", () => {
  const tracker = (state, min, attributes = {}) => ({ entity_id: "device_tracker.phone", state, last_changed: ago(min), last_updated: ago(min), attributes: { friendly_name: "Phone", source_type: "gps", gps_accuracy: 35, ...attributes } });
  const of = (who, tr, item = {}, config = {}) => {
    const st = { ...person("a", who, { source: "device_tracker.phone" }, 1500) };
    return positionOf({ states: { "person.a": st, "device_tracker.phone": tr } }, { entity: "person.a", ...item }, st, config, NOW);
  };
  assert.equal(of("home", tracker("home", 600)), null, "nothing without an option");
  // At home for a day: only the age of the reading counts
  for (const position_max_age of [3600, "3600", "01:00:00", { hours: 1 }]) {
    assert.equal(of("home", tracker("home", 5), {}, { position_max_age }).check, false);
    assert.deepEqual([of("home", tracker("home", 90), {}, { position_max_age }).check, of("home", tracker("home", 90), { position_max_age }).age], [true, 5400]);
  }
  assert.equal(of("home", tracker("home", 90), { position_max_age: 7200 }, { position_max_age: 3600 }).check, false, "a person's own limit");
  assert.equal(of("home", { ...tracker("home", 90), last_reported: ago(1) }, {}, { position_max_age: 3600 }).check, false, "the same position again is a reading");
  assert.equal(of("home", tracker("home", 5)?.attributes && tracker("home", 5), {}, { position_max_age: 60 }).accuracy, 35);
  assert.equal(of("home", tracker("home", 5, { gps_accuracy: 0 }), {}, { position_max_age: 60 }).accuracy, null);
  // The reference disagrees: after 15 minutes, or the time set
  const ref = { tracker: "device_tracker.phone" };
  assert.equal(of("home", tracker("not_home", 10), ref).check, false);
  assert.deepEqual([of("home", tracker("not_home", 25), ref).check, of("home", tracker("not_home", 25), ref).since], [true, 1500]);
  assert.equal(of("home", tracker("not_home", 25), { ...ref, position_grace: 3600 }).check, false);
  for (const position_grace of [0, "0", "00:00:00", { minutes: 0 }]) assert.equal(of("home", tracker("not_home", 1), { ...ref, position_grace }).check, true, "0: said at once");
  for (const position_grace of ["", null, "soon"]) assert.equal(of("home", tracker("not_home", 1), { ...ref, position_grace }).check, false);
  assert.equal(of("home", tracker("not_home", 25), {}, { position_max_age: 7200 }).check, false, "only a tracker chosen as the reference");
  assert.equal(of("Work", tracker("not_home", 25), ref).check, true);
  assert.equal(of("Work", tracker("not_home", 25, { source_type: "router" }), ref).check, false, "a router knows no zone");
  assert.equal(of("home", tracker("not_home", 25, { source_type: "router" }), ref).check, true);
  assert.deepEqual([of("home", tracker("unavailable", 25), ref).check, of("home", tracker("unavailable", 25), ref).age], [true, null]);
  assert.equal(of("home", undefined, ref).check, true, "a reference that is gone");
  // Unknown already says it
  assert.equal(of("unknown", tracker("not_home", 90), ref, { position_max_age: 60 }).check, false);
});

test("the row of a position to check: Home Assistant's state kept, the reason unfolded, never more-info (#88)", () => {
  const states = { ...HOME, "person.a": person("a", "home", {}, 1500), "device_tracker.ref": { entity_id: "device_tracker.ref", state: "not_home", last_changed: ago(25), last_updated: ago(360), attributes: { friendly_name: "<b>Phone", source_type: "gps", gps_accuracy: 35 } } };
  const now = Date.now;
  Date.now = () => NOW;
  try {
    const el = new PresenceCard();
    el._hass = { states, language: "en" };
    el._config = { entities: [{ entity: "person.a", tracker: "device_tracker.ref" }] };
    const row = () => el._row(personInfo(el._hass, el._config.entities[0], NOW, el._config));
    assert.match(row(), /class="txt">Home<[\s\S]*class="poschip"[^>]*aria-expanded="false"[\s\S]*Position to check/);
    assert.doesNotMatch(row(), /class="posd"/);
    el._positionOpen = "person.a";
    assert.match(row(), /data-entity="device_tracker\.ref"[\s\S]*Last position[\s\S]*6\u00a0h ago[\s\S]*± 35 m[\s\S]*&lt;b&gt;Phone \(reference\)[\s\S]*Away · for 25\u00a0min/);
    assert.doesNotMatch(row(), /<b>Phone/);
    el._config = { entities: ["person.a"] };
    assert.doesNotMatch(el._row(personInfo(el._hass, { entity: "person.a" }, NOW, {})), /data-position/, "nothing new without an option");
  } finally {
    Date.now = now;
  }
});

test("zone_edge: the circle of the accuracy crosses the edge of a zone, with a recent position only (#88)", () => {
  // Metres north of the centre of a zone at 48° N.
  const north = (metres) => 48 + (metres / 6371000) * (180 / Math.PI);
  const zone = (friendly_name, radius, more = {}) => ({ state: "0", attributes: { friendly_name, latitude: 48, longitude: 2, radius, ...more } });
  const zones = { "zone.home": zone("Home", 100), "zone.far": { state: "0", attributes: { friendly_name: "Far", latitude: 49, longitude: 2, radius: 50 } } };
  const of = (who, metres, { min = 5, accuracy = 25, config = {}, states = zones } = {}) => {
    const st = person("a", who, { source: "device_tracker.phone" }, 1500);
    const tr = { entity_id: "device_tracker.phone", state: who, last_changed: ago(min), last_updated: ago(min), attributes: { source_type: "gps", latitude: north(metres), longitude: 2, gps_accuracy: accuracy } };
    return positionOf({ states: { ...states, "person.a": st, "device_tracker.phone": tr } }, { entity: "person.a" }, st, { zone_edge: true, ...config }, NOW);
  };
  const edge = (...args) => !!of(...args).edge;
  assert.equal(Math.round(of("not_home", 110).edge.metres), 10);
  assert.deepEqual([edge("home", 110), edge("home", 90), edge("home", 60), edge("not_home", 130)], [true, true, false, false]);
  assert.equal(of("home", 110, { config: { zone_edge: false } }), null, "off by default");
  // The states are gone through once, whatever the number of people
  let walks = 0;
  const all = { ...zones, "person.a": person("a", "home", { source: "device_tracker.phone" }, 1500), "device_tracker.phone": { state: "home", last_updated: ago(5), attributes: { latitude: north(110), longitude: 2, gps_accuracy: 25 } } };
  const counted = { states: new Proxy(all, { ownKeys: (o) => (walks++, Reflect.ownKeys(o)) }) };
  for (let i = 0; i < 5; i++) assert.ok(positionOf(counted, { entity: "person.a" }, all["person.a"], { zone_edge: true }, NOW).edge);
  assert.equal(walks, 1);
  assert.deepEqual([0, null, "x"].map((accuracy) => edge("home", 110, { accuracy })), [false, false, false]);
  assert.deepEqual([edge("home", 110, { min: 90 }), edge("home", 110, { min: 90, config: { position_max_age: 7200 } })], [false, true], "one hour, or the card's own limit");
  assert.equal(edge("Work", 110), false, "the edge of the zone they are in, no other");
  assert.equal(edge("not_home", 110, { states: { "zone.p": zone("P", 100, { passive: true }) } }), false);
  assert.equal(edge("unknown", 110), false);
  assert.equal(of("home", 110, { min: 90 }).check, false, "the option alone says nothing of an old position");
  // On the row: the chip, and how far the edge is once unfolded.
  const el = new PresenceCard();
  el._config = { entities: ["person.a"], zone_edge: true };
  el._hass = { states: zones, language: "en" };
  const info = { ...personInfo({ states: { "person.a": person("a", "home") } }, { entity: "person.a" }, NOW), position: of("home", 110) };
  assert.match(el._row(info), /class="poschip edge"[\s\S]*At the edge of a zone/);
  el._positionOpen = "person.a";
  assert.match(el._row(info), /Edge of Home<\/dt><dd>10 m/);
});

test("confirm_absence: nobody home only when every position can be believed (#88)", () => {
  const tracker = (id, state, min) => ({ entity_id: id, state, last_changed: ago(min), last_updated: ago(min), attributes: { friendly_name: id, source_type: "gps" } });
  const now = Date.now;
  Date.now = () => NOW;
  try {
    // a: their position is 5 h old; b: recent; c: a reference that says home for 25 minutes.
    const card = (a, b, c, config = {}, Card = PresenceCard) => {
      const el = new Card();
      el._config = { position_max_age: 7200, confirm_absence: true, entities: ["person.a", "person.b", { entity: "person.c", tracker: "device_tracker.c" }], ...config };
      const who = (id, state) => person(id, state, { friendly_name: id.toUpperCase(), source: `device_tracker.${id}` }, 1500);
      el._hass = { language: "en", states: { ...HOME, "person.a": who("a", a), "person.b": who("b", b), "person.c": who("c", c.state), "device_tracker.a": tracker("device_tracker.a", a, 300), "device_tracker.b": tracker("device_tracker.b", b, 5), "device_tracker.c": c.tracker === null ? undefined : tracker("device_tracker.c", c.tracker ?? c.state, 25) } };
      return el;
    };
    const say = (...args) => {
      const el = card(...args);
      const { people } = el._people();
      return [el._summary(people).text, el._subtitle(people), el._status(people)];
    };
    const same = (text, status) => [text, text, status];
    const out = { state: "not_home" };
    assert.deepEqual(say("not_home", "not_home", out), same("Absence to confirm: A (old position)", "unknown"));
    assert.deepEqual(say("not_home", "not_home", out, { confirm_absence: undefined }), same("Nobody home", "away"), "off by default");
    assert.deepEqual(say("not_home", "not_home", out, { position_max_age: undefined }), same("Nobody home", "away"), "every position can be believed");
    assert.deepEqual(say("not_home", "not_home", { state: "not_home", tracker: "home" }), same("Absence to confirm: A (old position), C (tracker disagrees)", "unknown"));
    assert.deepEqual(say("not_home", "not_home", { state: "not_home", tracker: "home" }, { position_max_age: 60 })[0], "Absence to confirm: A (old position), B (old position), C (old position, tracker disagrees)");
    assert.deepEqual(say("not_home", "not_home", { state: "not_home", tracker: null }, { position_max_age: undefined })[0], "Absence to confirm: C (no reading)");
    assert.deepEqual(say("Work", "Work", { state: "Work" }), same("Absence to confirm: A (old position)", "unknown"), "someone in a zone is out");
    // Two places out are no doubt on the absence: only a tracker that says home is one.
    assert.deepEqual(say("not_home", "not_home", { state: "Work", tracker: "not_home" }, { position_max_age: undefined })[0], "Nobody home");
    assert.deepEqual(say("not_home", "not_home", { state: "not_home", tracker: "Work" }, { position_max_age: undefined })[0], "Nobody home");
    assert.deepEqual(say("not_home", "not_home", { state: "Work", tracker: "home" }, { position_max_age: undefined })[0], "Absence to confirm: C (tracker disagrees)");
    // Someone surely home stays shown as before, and so does one whose own position is to check.
    assert.deepEqual(say("not_home", "home", out), ["1 of 3 at home", "Away: A, C", "home"]);
    assert.deepEqual(say("home", "not_home", out), ["1 of 3 at home", "Away: B, C", "home"]);
    // Unknown is told apart, and is no position to check.
    assert.deepEqual(say("not_home", "unknown", out), same("Absence to confirm: A (old position) · Unknown: B", "unknown"));
    assert.deepEqual(say("unknown", "not_home", out), ["0 of 3 at home · Unknown: 1", "Unknown: A · Away: B, C", "unknown"]);
    // The header, the pill and its label say the same, in both cards and with both headers.
    for (const Card of [PresenceCard, PresenceMiniCard])
      for (const illustration of [true, false]) {
        const html = card("not_home", "not_home", out, { illustration }, Card)._render();
        assert.match(html, /class="logo unknown"/);
        assert.match(html, /class="sub">(<span[^>]*>)*(<span class="dot"><\/span>)?Absence to confirm: A \(old position\)</);
        if (illustration || Card === PresenceCard) assert.match(html, /class="chip (st )?unknown"[^>]*aria-label="Absence to confirm: A \(old position\)"/);
        assert.doesNotMatch(html, /Nobody home/);
      }
    // The edge of a zone alone is no doubt.
    const el = card("not_home", "not_home", out);
    const people = el._people().people.map((p) => ({ ...p, position: { check: false, edge: { metres: 10 } } }));
    assert.equal(el._summary(people).text, "Nobody home");
    // A name is text, whatever it holds.
    el._config.entities = [{ entity: "person.a", name: "<b>$&" }];
    assert.match(el._render(), /Absence to confirm: &lt;b&gt;\$&amp; \(old position\)/);
  } finally {
    Date.now = now;
  }
});

test("editor: confirm_absence is off by default, in both cards, and kept only when on (#88)", () => {
  for (const Editor of [PresenceCardEditor, PresenceMiniCardEditor]) {
    const editor = new Editor();
    const events = [];
    editor.dispatchEvent = (ev) => events.push(ev);
    editor.setConfig({});
    editor.hass = { states: {}, language: "en" };
    assert.ok(editor._form.schema.some((s) => s.name === "confirm_absence"));
    assert.equal(editor._form.data.confirm_absence, false);
    for (const confirm_absence of [true, false]) editor._form.listeners["value-changed"]({ stopPropagation() {}, detail: { value: { confirm_absence } } });
    assert.deepEqual(events.map((ev) => ev.detail.config.confirm_absence), [true, undefined]);
  }
});
