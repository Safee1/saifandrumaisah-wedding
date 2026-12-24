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

// The serif used to be declared 300-500, so the browser faked a bold at 600.
// With the real range a 600 is a lighter semibold, so stand-out text is 700.
test("no page or stylesheet leaves stand-out text at 600", () => {
  const css = fs.readdirSync(path.join(ROOT, "css")).map((f) => "css/" + f);
  for (const file of [...PAGES, ...css]) {
    assert.doesNotMatch(read(file), /font-weight:\s*600\b|\bfont:\s*600\b/, file);
  }
});

test("headcount number, relation tags, sealed day and checklist titles are 700", () => {
  const rules = [
    ["rsvp.html", /\.headcount strong \{[^}]*font-weight: 700;/],
    ["index.html", /\.tag-rel \{[^}]*font-weight: 700;/],
    ["index.html", /\.redact-day \{[^}]*font-weight: 700;/],
    ["index.html", /\.reveal-day-known \{[^}]*font-weight: 700;/],
    ["css/travel.css", /\.ti-title \{[^}]*font-weight: 700;/]
  ];
  for (const [file, rule] of rules) assert.match(read(file), rule, file + " " + rule);
});
