// note: envelope-name
(function (root, factory) {
  if (typeof module === "object" && module.exports) { module.exports = factory(); }
  else { root.Addressee = factory(); }
}(typeof self !== "undefined" ? self : this, function () {
  var MAX = 50;
  var CONTROL = new RegExp("[" + String.fromCharCode(0) + "-" + String.fromCharCode(31) + String.fromCharCode(127) + "]", "g");
  // note: hidden-letters
  var HIDDEN = /[‎‏‪-‮⁦-⁩﻿\u0080-\u009F­]/g;
  // note: name-letters
  var ALLOWED = null;
  try { ALLOWED = new RegExp("^[\\p{L}\\p{M}\\u200C\\u200D '\\u2019&.,\\-]+$", "u"); } catch (e) { ALLOWED = null; }

  // note: clean-name
  function clean(raw) {
    if (typeof raw !== "string") { return null; }
    // whitespace first (a tab is a control character too) so "a\tb" keeps its gap
    var s = raw.replace(/\s+/g, " ").replace(CONTROL, "").replace(HIDDEN, "").replace(/\s+/g, " ").trim();
    if (!s || s.length > MAX) { return null; }
    if (ALLOWED && !ALLOWED.test(s)) { return null; }
    if (/\.\S/.test(s)) { return null; }   // "free.gift.example" is a link, not a name
    return s;
  }

  // note: name-size
  function sizeClass(name) {
    var n = ("for " + (name || "")).length;
    if (n <= 18) { return ""; }
    if (n <= 28) { return "long"; }
    return "xlong";
  }

  return { clean: clean, sizeClass: sizeClass, MAX: MAX };
}));
