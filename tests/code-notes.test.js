// The long comments live in docs/CODE-NOTES.md so the first load stays small.
// A comment such as "note: offline" stands in for each one. Both ends are
// checked here: a note nobody points to, or a pointer to nothing, is a lost
// explanation.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");

test("every named note is written once and pointed to once, from the file it is filed under", () => {
  const filed = [];
  for (const part of read("docs/CODE-NOTES.md").split(/^## /m).slice(1)) {
    const file = part.match(/^[^\s,]+/)[0];
    for (const m of part.matchAll(/^- note: ([\w-]+), at /gm)) { filed.push(file + " " + m[1]); }
  }
  const files = ["index.html"].concat(fs.readdirSync(path.join(root, "js")).map((f) => "js/" + f));
  const used = [];
  for (const f of files) {
    const text = read(f);
    for (const m of text.matchAll(/(?:\/\/|<!--) note: ([\w-]+)/g)) { used.push(f + " " + m[1]); }
    assert.doesNotMatch(text, /(?:\/\/|<!--) note \d/, f + " points to a note by number: use its name");
  }
  assert.ok(filed.length > 60, "expected the notes, found " + filed.length);
  assert.strictEqual(new Set(filed.map((n) => n.split(" ")[1])).size, filed.length, "two notes share a name");
  assert.deepStrictEqual(used.sort(), filed.sort());
});
