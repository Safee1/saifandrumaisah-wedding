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

// a label whose line count and height follow its type size, as the real one does
function fakeLabel(textWidthAt1px, shown) {
  const resize = [];
  const win = {
    addEventListener: (type, fn) => { if (type === "resize") { resize.push(fn); } },
    getComputedStyle: () => ({ fontSize: label.style.fontSize || "20px", lineHeight: size() + "px", paddingTop: "0px", paddingBottom: "0px" })
  };
  const size = () => parseFloat(label.style.fontSize || "20");
  const lines = () => Math.ceil(textWidthAt1px * size() / 200);
  const label = {
    style: { fontSize: "" },
    ownerDocument: { defaultView: win },
    get clientHeight() { return lines() * size(); },
    get offsetHeight() { return shown ? this.clientHeight : 0; },
    get offsetTop() { return 100 - this.clientHeight; }
  };
  const seal = { offsetTop: 30, offsetHeight: 40 };   // foot of the wax at 51
  return { label, seal, lines, size, resize };
}

test("fitName leaves a name that already fits at the stylesheet's size", () => {
  const f = fakeLabel(15, true);
  Opening.fitName(f.label, f.seal);
  assert.equal(f.label.style.fontSize, "");
});

test("fitName steps a wide name down to two lines, and again on resize", () => {
  const f = fakeLabel(24, true);
  Opening.fitName(f.label, f.seal);
  assert.equal(f.lines(), 2);
  assert.equal(f.size(), 16.5);   // the first step at which it is two lines
  f.label.style.fontSize = "30px";
  f.resize.forEach((fn) => fn());
  assert.equal(f.size(), 16.5);
});

test("fitName steps down for a box under the seal, stops at its floor, and skips a hidden one", () => {
  const under = fakeLabel(12, true);
  under.seal.offsetTop = 62;          // two lines of 20px would start at 60, wax ends at 83
  Opening.fitName(under.label, under.seal);
  assert.ok(under.label.offsetTop >= 83 || under.size() === 8);
  const huge = fakeLabel(500, true);
  Opening.fitName(huge.label, huge.seal);
  assert.equal(huge.size(), 8);
  const hidden = fakeLabel(500, false);
  Opening.fitName(hidden.label, hidden.seal);
  assert.equal(hidden.label.style.fontSize, "");
});

test("the page fits the name it puts on the envelope", () => {
  assert.match(read("index.html"), /Opening\.fitName\(envTo, document\.getElementById\("seal"\)\)/);
});
