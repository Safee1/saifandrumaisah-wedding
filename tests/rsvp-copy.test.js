// js/rsvp-copy.js: the plain text a guest pastes when a reply will not send.
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const Copy = require("../js/rsvp-copy.js");

const full = {
  name: " Sana Ali ", contact: "sana@example.com", likelihood: "Definitely coming", declined: false,
  adults: "2", children: "1", childrenAges: "7", dietary: "No nuts", consent: "Keep it", note: "See you"
};

test("every filled box is in the summary", () => {
  assert.equal(Copy.summary(full), [
    "RSVP for Saif & Rumaisah", "Name: Sana Ali", "Email or phone: sana@example.com",
    "Can you come? Definitely coming", "Adults: 2", "Children: 1", "Children's ages: 7",
    "Dietary requirements / allergies: No nuts", "Ticked: Keep it", "A note for the couple: See you"
  ].join("\n"));
});

test("empty boxes are left out, and a decline carries no counts or dietary", () => {
  assert.equal(Copy.summary({ name: "Sana", likelihood: "", adults: "1", children: "0", childrenAges: "7" }),
    "RSVP for Saif & Rumaisah\nName: Sana\nAdults: 1\nChildren: 0");
  const no = Copy.summary(Object.assign({}, full, { declined: true }));
  assert.doesNotMatch(no, /Adults|Children|Dietary|Ticked/);
});

test("the reply is never stored on the device", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "js", "rsvp-copy.js"), "utf8");
  const html = fs.readFileSync(path.join(__dirname, "..", "rsvp.html"), "utf8");
  assert.doesNotMatch(src + html, /localStorage|sessionStorage|indexedDB|document\.cookie/);
});
