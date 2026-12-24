// Looks shared by every page: the real bold range of the self-hosted serif,
// lining figures, field edges a guest can see, and two small page finishes.
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const PAGES = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html"));

test("every page declares the normal serif with the file's whole 300-700 weight range", () => {
  for (const page of PAGES) {
    assert.match(read(page), /font-style:normal;font-weight:300 700;font-display:swap;src:url\(\/fonts\/cormorant-garamond-latin-normal\.woff2\)/, page);
  }
});

test("every page asks for lining figures, and tabular figures keep them", () => {
  for (const page of PAGES) {
    const html = read(page);
    assert.match(html, /body, input, select, textarea \{ font-variant-numeric: lining-nums; \}/, page);
    assert.doesNotMatch(html, /font-variant-numeric:\s*tabular-nums/, page + " drops the lining figures");
  }
});

test("the 404 link uses the site's serif", () => {
  assert.match(read("404.html"), /\n\s*a \{ font-family: 'Cormorant Garamond', Georgia, serif;/);
});

test("privacy page: eyebrow and title are centred", () => {
  assert.match(read("privacy.html"), /\.eyebrow, h1 \{ text-align: center; \}/);
});
