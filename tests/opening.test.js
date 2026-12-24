// The opening's rules: when the story plays (pure logic), and the few lines in
// the pages and stylesheets that only a source check can pin.
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const Opening = require("../js/opening.js");

const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8").replace(/\r\n/g, "\n");

test("shouldPlay: a first visit plays, a repeat visit does not", () => {
  assert.equal(Opening.shouldPlay(false, null, null, ""), true);
  assert.equal(Opening.shouldPlay(true, null, null, ""), false);
  assert.equal(Opening.shouldPlay(true, null, "Ammi", ""), false);
});

test("shouldPlay: a new name on the link plays again, the same one does not", () => {
  assert.equal(Opening.shouldPlay(true, "Ammi", null, ""), true);
  assert.equal(Opening.shouldPlay(true, "Ammi", "Abu", ""), true);
  assert.equal(Opening.shouldPlay(true, "Ammi", "Ammi", ""), false);
});

test("shouldPlay: links to a part of the page always skip", () => {
  ["#family", "#travel", "#blessings"].forEach((hash) => {
    assert.equal(Opening.shouldPlay(false, "Ammi", null, hash), false, hash);
  });
  assert.equal(Opening.shouldPlay(false, null, null, "#other"), true);
});

test("the name is kept under introFor, and a storage error does no damage", () => {
  assert.equal(Opening.lastName(), null);
  assert.doesNotThrow(() => Opening.rememberName("Ammi"));
  assert.match(read("js/opening.js"), /localStorage\.setItem\("introFor", name\)/);
});

test("envelope styles: the V keeps its layer and the liner waits for the flap", () => {
  const css = read("css/envelope.css");
  assert.match(css, /\.env-pocket \{[^}]*will-change: transform;/);
  assert.match(css, /\.flap-liner \{[^}]*visibility: hidden;/);
  assert.match(css, /\.opened \.flap-liner \{ animation: linerShow 0s linear 0\.93s forwards; \}/);
  assert.match(css, /@keyframes linerShow \{ to \{ visibility: visible; \} \}/);
});

test("the instruction is balanced over its lines", () => {
  assert.match(read("index.html"), /\.cap4 \.tap \{[^}]*text-wrap: balance;/);
});
