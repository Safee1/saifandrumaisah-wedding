"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const BlessingsData = require("../js/blessings-data.js");

test("validate: a proper blessing passes", () => {
  assert.equal(BlessingsData.validate({ name: "Auntie Asma", message: "May your life together be full of light." }), null);
});

test("validate: missing name or message is named plainly", () => {
  assert.match(BlessingsData.validate({ name: "  ", message: "hi" }), /your name/);
  assert.match(BlessingsData.validate({ name: "Abu", message: "   " }), /few words/);
});

test("validate: length limits match the database constraints", () => {
  assert.equal(BlessingsData.validate({ name: "x".repeat(60), message: "y".repeat(280) }), null);
  assert.match(BlessingsData.validate({ name: "x".repeat(61), message: "fine" }), /60/);
  assert.match(BlessingsData.validate({ name: "Abu", message: "y".repeat(281) }), /280/);
});

test("validate: surrounding whitespace does not count against the limits", () => {
  assert.equal(BlessingsData.validate({ name: "  Abu  ", message: "  " + "y".repeat(280) + "  " }), null);
});

// Regression (25 Sep 2026): the page accepted emails the DB check refuses,
// so the whole blessing failed. The page rule now matches the DB exactly.
test("validate: emails the DB would refuse are caught on the page", () => {
  for (const bad of ["o'brien@example.com", "josé@example.com", "a@b.c", "a b@example.com"]) {
    assert.ok(BlessingsData.validate({ name: "A", message: "Hi", email: bad }), bad);
  }
  for (const ok of ["aunt.z@example.co.uk", "A+b@Example.COM"]) {
    assert.equal(BlessingsData.validate({ name: "A", message: "Hi", email: ok }), null, ok);
  }
});

test("problemField: names the box that needs attention, in step with validate", () => {
  const f = BlessingsData.problemField;
  assert.equal(f({ name: " ", message: "" }), "name");
  assert.equal(f({ name: "x".repeat(61), message: "hi" }), "name");
  assert.equal(f({ name: "Abu", message: "" }), "message");
  assert.equal(f({ name: "Abu", message: "y".repeat(281) }), "message");
  assert.equal(f({ name: "Abu", message: "hi", email: "no" }), "email");
  assert.equal(f({ name: "Abu", message: "hi" }), null);
});

test("displayName: a plain name shows the first word only", () => {
  assert.equal(BlessingsData.displayName("Fatima Khan"), "Fatima");
  assert.equal(BlessingsData.displayName("  Fatima  "), "Fatima");
  assert.equal(BlessingsData.displayName(""), "Someone");
  assert.equal(BlessingsData.displayName(undefined), "Someone");
});

test("displayName: a family word keeps the name after it", () => {
  const d = BlessingsData.displayName;
  assert.equal(d("Auntie Nasreen"), "Auntie Nasreen");
  assert.equal(d("uncle Tariq Khan"), "uncle Tariq");
  for (const w of ["Aunty", "Aunt", "Khala", "Chacha"]) { assert.equal(d(w + " Sana Ali"), w + " Sana"); }
  assert.equal(d("Auntie Nasreen, Leeds"), "Auntie Nasreen");
  assert.equal(d("Auntie"), "Auntie");
  assert.equal(d("Uncle and Auntie Khan"), "Uncle");
  assert.equal(d("Auntie & Uncle"), "Auntie");
});

test("displayName: a title keeps the next word only when a further name follows", () => {
  const d = BlessingsData.displayName;
  assert.equal(d("Dr Ahmed Khan"), "Dr Ahmed");
  assert.equal(d("Mrs. Sana Ali"), "Mrs. Sana");
  for (const w of ["Mr", "Ms", "Miss", "Prof."]) { assert.equal(d(w + " Sam Lee"), w + " Sam"); }
});

test("displayName: never adds a surname where there is only a surname", () => {
  const d = BlessingsData.displayName;
  assert.equal(d("Dr Khan"), "Dr");
  assert.equal(d("Mrs Khan and family"), "Mrs");
  assert.equal(d("Mrs Khan & family"), "Mrs");
  assert.equal(d("Mr & Mrs Khan"), "Mr");
  assert.equal(d("Mr and Mrs Khan"), "Mr");
  assert.equal(d("Dr Khan (Leeds)"), "Dr");
  assert.equal(d("The Khan family"), "The");
  assert.equal(d("Nana Mensah"), "Nana");
});
