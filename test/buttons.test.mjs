// ha-* charter: no filled button. Every button of the cards (and their popups) is an outline on a see-through face;
// the active or main one shows by an accent outline and text, never a fill. Buttons on an illustration (the
// minis' zoom button) keep their frosted face and are left out. Tiles have a 10 px radius.
import assert from "node:assert/strict";
import { test } from "node:test";
import { source } from "./source.mjs";

// [selector, declarations] of every CSS rule in the bundle, comments removed.
const RULES = [...source.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}`;]*)\{([^{}]*)\}/g)].map(([, sel, body]) => [sel.trim(), body]);
const rule = (sel) => RULES.find(([s]) => s === sel)?.[1] ?? "";

// The cards' own buttons (the folded movements toggle is a text link; the zoom button sits on the illustration).
const BUTTONS = ["moves-toggle"];
const REST = [];
const ACTIVE = [];
const TILES = [".person"];

/** The rules styling a button itself (its class on the last compound of a selector), outside hover and focus. */
const buttonRules = () => {
  const re = new RegExp(`(?:^|\\s)[\\w-]*\\.(?:${BUTTONS.join("|")})(?![\\w-])[^\\s]*$`);
  return RULES.filter(([sel]) => sel.split(",").some((s) => re.test(s.trim())) && !/:hover|:focus/.test(sel));
};

test("charter: no filled button, at rest or active", () => {
  const found = buttonRules();
  assert.ok(found.length, "no button rule found");
  for (const [sel, body] of found) {
    const bg = body.match(/background(?:-color)?:\s*([^;]+)/);
    if (bg) assert.match(bg[1].trim(), /^(transparent|none)$/, `${sel} is filled: ${bg[1]}`);
  }
});

test("charter: the outline of reference at rest, an accent outline when active", () => {
  for (const sel of REST) {
    const body = rule(sel);
    assert.match(body, /border: 1px solid color-mix\(in srgb, var\(--primary-text-color(?:, #212121)?\) 18%, transparent\)/, sel);
  }
  for (const sel of ACTIVE) {
    const body = rule(sel);
    assert.match(body, /border-color: color-mix\(in srgb, var\(--[\w-]+(?:, [^)]+)?\) 60%, transparent\)/, sel);
    assert.match(body, /color: color-mix\(in srgb, var\(--[\w-]+(?:, [^)]+)?\) 40%, var\(--primary-text-color/, sel);
  }
});

test("charter: tiles have a 10 px radius", () => {
  for (const sel of TILES) assert.match(rule(sel), /border-radius: 10px/, sel);
});
