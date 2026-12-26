// Structural checks on index.html that CI can run offline: the things
// that have broken the live site before (mismatched cache stamps) and
// the envelope/seal markup the intro's CSS relies on.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

test("every js/ and css/ reference on the page carries the same ?v= stamp", () => {
  const stamps = [...html.matchAll(/(?:src|href)="(?:js|css)\/[^"?]+\?v=(\d+)"/g)].map((m) => m[1]);
  assert.ok(stamps.length >= 6, "expected stamped script/style tags, found " + stamps.length);
  assert.strictEqual(new Set(stamps).size, 1, "stamps differ: " + stamps.join(","));
});

test("the tree drawings wait for the unlock button, exist and carry the shared stamp", () => {
  const list = html.match(/id="unlockFamily"[^>]*data-art="([^"]+)"|data-art="([^"]+)"[^>]*id="unlockFamily"/);
  assert.ok(list, "the unlock button names its drawings");
  const shared = html.match(/js\/tree-gate\.js\?v=(\d+)/)[1];
  const files = (list[1] || list[2]).split(" ");
  assert.strictEqual(files.length, 4);   // one stylesheet; the pen, the card frames and the tree itself
  for (const f of files) {
    const [name, stamp] = f.split("?v=");
    assert.strictEqual(stamp, shared, name + " has another stamp");
    assert.ok(fs.existsSync(path.join(root, name)), name + " is missing");
    assert.ok(!html.includes('src="' + name) && !html.includes('href="' + name), name + " must not be part of the first load");
  }
});

test("every stamped js/ and css/ file exists in the repo", () => {
  const files = [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"?]+)\?v=\d+"/g)].map((m) => m[1]);
  for (const f of files) {
    assert.ok(fs.existsSync(path.join(root, f)), f + " is referenced but missing");
  }
});

test("the envelope CSS is no longer duplicated inline", () => {
  assert.match(html, /<link rel="stylesheet" href="css\/envelope\.css\?v=\d+">/);
  const inlineStyle = html.slice(html.indexOf("<style>"), html.indexOf("</style>"));
  for (const sel of [".env-wrap", ".env-flap", ".seal {", ".mini-card"]) {
    assert.ok(!inlineStyle.includes(sel), sel + " still defined inline as well as in css/envelope.css");
  }
});

test("the wax seal is a labelled button holding two clipped halves", () => {
  const seal = html.match(/<button class="seal" id="seal"[^>]*>[\s\S]*?<\/button>/);
  assert.ok(seal, "seal button missing");
  assert.match(seal[0], /aria-label="[^"]*seal[^"]*"/i);
  assert.strictEqual((seal[0].match(/class="wax wax-[lr]" aria-hidden="true"/g) || []).length, 2);
});

test("the flap is a two-faced sheet so the liner shows once it turns over", () => {
  const flap = html.match(/<div class="env-flap"[^>]*>[\s\S]*?<\/div>\s*<\/div>/);
  assert.ok(flap, "env-flap missing");
  assert.match(flap[0], /class="flap-face"/);
  assert.match(flap[0], /class="flap-liner"/);
});

test("envelope.css keeps the flap faces one-sided and the halves clipped", () => {
  const css = fs.readFileSync(path.join(root, "css", "envelope.css"), "utf8");
  assert.match(css, /\.flap-face, \.flap-liner \{[^}]*backface-visibility: hidden/);
  assert.match(css, /\.flap-liner \{[^}]*rotateX\(180deg\)/);
  assert.match(css, /\.wax-l \{ clip-path: polygon/);
  assert.match(css, /\.wax-r \{ clip-path: polygon/);
  assert.match(css, /\.opened \.wax-l \{ animation: crackL/);
  assert.match(css, /\.opened \.wax-r \{ animation: crackR/);
});

test("blessing form: anti-bot gate starts at first input and shows a friendly message", () => {
  assert.match(html, /var loadedAt = null;/);
  assert.match(html, /form\.addEventListener\("input"[^\n]*loadedAt = Date\.now\(\)/);
  const idx = html.indexOf("loadedAt === null || Date.now() - loadedAt < 2000");
  assert.ok(idx > -1);
  const nearby = html.slice(idx, idx + 300);
  assert.match(nearby, /Please wait a moment and try again/);
  assert.doesNotMatch(nearby, /on their way to us/);
});

test("tryCode forgets the saved family code only on a wrong-code (400) answer", () => {
  const html = fs.readFileSync(path.join(root, "js", "tree-gate.js"), "utf8");
  assert.match(html, /if \(quiet && err && err\.status === 400\) \{ try \{ sessionStorage\.removeItem\("familyCode"\)/);
  assert.doesNotMatch(html, /if \(quiet\) \{ try \{ sessionStorage\.removeItem/);
});

test("the family tree wiring is in js/tree-gate.js, loaded after the tree it drives, not inline", () => {
  const at = (name) => html.indexOf('<script src="js/' + name + '?v=');
  assert.ok(at("family-tree.js") > -1 && at("tree-gate.js") > at("family-tree.js"), "tree-gate.js must follow family-tree.js");
  assert.ok(html.indexOf("function revealOnScroll") < at("tree-gate.js"), "revealOnScroll must exist before tree-gate.js runs");
  assert.doesNotMatch(html, /function tryCode|function unlock\(/);
});

test("invitation card: complete sealed sentence, and the venue label keeps its space", () => {
  assert.match(html, /id="revealText">The rest is still sealed<\/p>/);
  assert.match(html, /content: "venue \\2014\\00a0revealing soon"/);
});

test("the intro: remembered in localStorage, replayable, and not hidden from screen readers", () => {
  assert.match(html, /localStorage\.setItem\("introSeen", "1"\)/);
  assert.doesNotMatch(html, /sessionStorage\.\w+\("introSeen"/);
  assert.match(html, /<div class="story" id="story">/);
  assert.match(html, /id="replayIntro">Replay the opening<\/button>/);
  assert.match(html, /<button type="button" class="cap cap4" id="openCaption">/);
  assert.match(html, /Tap the wax seal to open/);
});

test("teaser line, and no animation repaints the venue bar", () => {
  assert.match(html, /id="revealTeaser">Please tell us if you hope to come\. We will share the exact day and venue as soon as we can\.<\/p>/);
  const shimmer = html.match(/@keyframes shimmer \{([^\n]*)\}/)[1];
  assert.match(shimmer, /transform: translateX/);
  assert.doesNotMatch(shimmer, /background/);
});

test("closing picture: labelled, one ring, painted with the opening's gradients", () => {
  const svg = html.match(/<svg class="moment rv"[^>]*>[\s\S]*?<\/svg>/)[0];
  assert.match(svg, /role="img" aria-label="Saif placing a ring on Rumaisah's finger"/);
  assert.equal((svg.match(/class="mo-ring"/g) || []).length, 1);
  const css = fs.readFileSync(path.join(root, "css", "facts-closing.css"), "utf8");
  for (const [part, paint] of [["mo-coat", "g-coat"], ["mo-gown", "g-gown"]]) {
    assert.ok(svg.includes('class="' + part + '"'), part + " not drawn");
    assert.ok(css.includes("." + part + " { fill: url(#" + paint + "); }"), part + " not painted");
    assert.equal(html.split('<linearGradient id="' + paint + '"').length, 2, paint + " missing or doubled");
  }
});

test("facts and closing-picture styles live in css/facts-closing.css, not inline", () => {
  assert.match(html, /<link rel="stylesheet" href="css\/facts-closing\.css\?v=\d+">/);
  const inline = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("");
  for (const sel of [".facts-section", ".facts a", ".moment {", ".mo-", ".close-names"]) {
    assert.ok(!inline.includes(sel), sel + " still inline");
  }
});

// What is in the page itself: no styles, scripts or comments.
const markup = html.replace(/<!--[\s\S]*?-->|<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, "");
const ids = [...markup.matchAll(/\sid=(?:"([^"]+)"|([^\s">]+))/g)].map((m) => m[1] || m[2]);

test("no id is used twice", () => {
  // a second shape with a taken id is never drawn: the browser uses the first
  const twice = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.ok(ids.length > 200, "expected the drawings' ids, found " + ids.length);
  assert.deepStrictEqual(twice, []);
});

test("every shape, paint and mask a drawing asks for is in the page", () => {
  const asked = [...markup.matchAll(/href="?#([\w-]+)|url\(#([\w-]+)\)/g)].map((m) => m[1] || m[2]);
  assert.ok(asked.length > 500, "expected the drawings' references, found " + asked.length);
  assert.deepStrictEqual([...new Set(asked)].filter((id) => !ids.includes(id)), []);
});

test("the flap keeps its two leafy scrolls", () => {
  // they are drawn in place, so nothing refers to them; once lost in a tidy-up
  const half = markup.match(/<g id=ev-g4h>([\s\S]*?)<\/g><\/g><\/g>/);
  assert.ok(half, "the half of the flap's ornament that is mirrored");
  assert.match(half[1], /M1016 466c/);
  assert.match(markup, /<use href=#ev-g4h transform=matrix\(-1,/);
});
