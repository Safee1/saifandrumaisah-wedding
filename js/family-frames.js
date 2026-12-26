/* The frames, bands and corner sprigs of the family cards. Notes: docs/CODE-NOTES.md */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./family-pen.js"));
  } else {
    root.FamilyFrames = factory(root.FamilyPen);
  }
})(typeof self !== "undefined" ? self : this, function (Pen) {
  "use strict";

  // the card frames, bands and corner sprigs, sent to the stylesheet as pictures. Safari
  // spends about 4 ms opening each of the forty or so, so they are opened one by one before
  // the tap. The couple's own are on at once; the families' are switched on when all have been
  // opened, so a tap in the first half second shows the tree without waiting for them. Keep
  // each corner sprig inside its picture, and each frame's corner inside the cut of its border
  // picture: what crosses the edge is chopped or stretched. Frame inks are solid and a whole
  // pixel wide, because Safari laps the slices and anything see-through shows a dark tick
  // there. At 340px and under the children's frames have no side rules
  var NAVY = Pen.NAVY, GOLD = Pen.GOLD, r1 = Pen.r1, use = Pen.use, sprig = Pen.sprig, uri = Pen.picture;

  // ---- art for the stylesheet: the same leaves, sent as pictures ----
  function flip(w, art) { return '<g transform="translate(' + w + ' 0) scale(-1 1)">' + art + "</g>"; }

  // paper left clear around a sprig, so a frame passes behind it with a small gap. The cards deepen towards the right, so each side has its own shade
  var LEFT = "#fffdf9", RIGHT = "#fcf7ee";
  function gap(P, w, paper) {
    return '<path fill="none" stroke="' + paper + '" stroke-width="' + w + '" stroke-linecap="round" d="' + Pen.smooth(P, "M") + '"/>';
  }
  // and the notch of the frame, taken away where a sprig sits on it
  function clean(x, y, r, paper) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + paper + '"/>'; }
  function parentCorner(pal, twin) {
    var arm = twin ? [[4.6, 15.8], [10.5, 14.6], [17, 16.4], [22, 15.2]] : [[4.6, 15.8], [11, 15], [17.5, 16.6], [24.6, 15]], up = twin ? [[4.4, 15.6], [3.4, 11.5], [4, 8.6]] : [[4.4, 15.6], [4.2, 11], [3.4, 6.6]], paper = twin ? RIGHT : LEFT;
    return clean(3.5, 16.5, 7.4, paper) + gap(arm, 5, paper) + gap(up, 4.4, paper) + sprig(pal, arm, 1.4, 0.9, twin ?
      [[0.3, -1, 38, 6.6, "small", 0], [0.46, 1, 24, 5, "small", 0], [0.6, -1, 36, 6.4, "small", 0], [0.86, -1, 30, 5, "small", 0], [1, -1, 6, 6.4, "tip", 0]] :
      [[0.24, -1, 42, 7, "small", 0], [0.44, -1, 34, 6.4, "small", 0], [0.58, 1, 18, 5.2, "small", 0], [0.72, -1, 38, 6, "small", 0], [0.9, 1, 20, 4.4, "small", 0], [1, -1, 6, 5.6, "tip", 0]]) +
      sprig(pal, up, 1.3, 0.8, [[0.4, 1, 34, 5.2, "small", 0], [0.7, -1, 24, 3.6, "small", 0], [1, 1, 4, twin ? 5.4 : 4.8, "small", 0]]) +
      use("orn-fs", 4.7, 15.4, twin ? 40 : 10, 0.22, 0.22);
  }
  function childCorner(pal, paper) {
    var P = [[2, 10.4], [7, 9.6], [13.4, 10.5]];
    return clean(2.5, 10.5, 8, paper) + gap(P, 4, paper) + sprig(pal, P, 1.2, 0.7, [[0.16, -1, 58, 6.4, "small", 0], [0.44, -1, 36, 6.2, "small", 0], [0.62, 1, 16, 3.8, "small", 0], [0.8, -1, 30, 4.6, "small", 0], [1, -1, 5, 5.4, "small", 0]], { start: 2 });
  }
  function laurel(paper) {
    var leaves = [[1, 1, 6, 4.8, "small", 0]], i, P = [[37.5, 16.4], [25, 16.3], [13, 14.8], [6.2, 10.6], [4.8, 5.8]];
    for (i = 0; i < 6; i++) { leaves.push([0.1 + i * 0.155, 1, 36, 5.8 - i * 0.12, "small", 0], [0.17 + i * 0.15, -1, i > 3 ? 22 : 24, 3.9, "small", 0]); }
    return gap([[36, 17.4], [24, 17.4], [12, 16.4], [4.4, 12.4], [2.8, 6]], 5.6, paper) + sprig(GOLD, P, 1.4, 0.8, leaves, { start: 6 });
  }
  // the couple's corner sprays: two of a kind, not a pair of copies
  function coupleCorner(pal, twin) {
    var arm = twin ? [[8, 8], [15, 5.2], [22, 6.8], [31.4, 5]] : [[8, 8], [14.4, 5.4], [21, 7.2], [27.4, 5.2], [32, 5.6]];
    var up = twin ? [[8, 8], [5.4, 13], [6, 18.4]] : [[8, 8], [5.4, 14], [6.8, 20], [5.6, 25.4]], paper = twin ? RIGHT : "#fffefa";
    return clean(5, twin ? 5 : 3, 14.5, paper) + gap(arm, 8.6, paper) + gap(up, 7.4, paper) + sprig(pal, arm, 1.6, 0.9, twin ?
      [[0.3, 1, 42, 7, "small", 0], [0.42, -1, 32, 5.4, "small", 0], [0.58, 1, 38, 6.4, "small", 0], [0.72, -1, 30, 5, "small", 0], [0.84, 1, 34, 5.4, "small", 0], [1, 1, 5, 7, "tip", 0]] :
      [[0.26, -1, 34, 5.2, "small", 0], [0.32, 1, 46, 7.2, "small", 0], [0.5, -1, 32, 5.6, "small", 0], [0.6, 1, 42, 6.6, "small", 0], [0.76, -1, 28, 4.6, "small", 0], [0.84, 1, 34, 5.4, "small", 0], [1, -1, 5, 6.6, "tip", 0]]) +
      sprig(pal, up, 1.6, 0.8, twin ?
        [[0.45, -1, 40, 6.2, "small", 0], [0.62, 1, 32, 4.4, "small", 0], [1, 1, 5, 5.4, "small", 0]] :
        [[0.36, -1, 42, 6.6, "small", 0], [0.48, 1, 34, 4.8, "small", 0], [0.7, -1, 38, 5.6, "small", 0], [0.8, 1, 30, 4, "small", 0], [1, 1, 5, 5.4, "small", 0]]) +
      use(pal.small, 9, 9, twin ? 52 : 40, 0.24, 0.24) + use("orn-fs", 8, 8, twin ? 50 : 14, 0.33, 0.33);
  }
  // the sprig beneath a heading: two arms from under one bud
  function headSprig(pal) {
    function arm(s) {
      return sprig(pal, [[46, 10.2], [46 + s * 6, 9.8], [46 + s * 15, 8.8], [46 + s * 26, 6.8], [46 + s * 39, 7.6]], 1.7, 0.7,
        [[0.26, -s, 34, 7, "small", 0], [0.42, -s, 40, 8.4, "small", 0], [0.52, s, 38, s > 0 ? 8 : 7, "small", 0], [0.66, -s, 36, s > 0 ? 7 : 8, "small", 0], [0.78, s, 34, 6.2, "small", 0], [0.86, -s, 30, 5, "small", 0]], { m: 5 }) +
        '<circle cx="' + (46 + s * 40.6) + '" cy="7.7" r="1.3" fill="url(#orn-bead-g)" stroke="#7d5f2a" stroke-width=".3"/><circle cx="' + (46 + s * 44) + '" cy="7.7" r=".8" fill="#b99668"/>';
    }
    return arm(-1) + arm(1) + use(pal.small, 46, 10.6, -140, 0.2, -0.2) + use(pal.small, 46, 10.6, -40, 0.2, 0.2) + use(pal.tip, 46, 11.2, 0, 0.56, 0.56);
  }
  // fine repeats for the bands at the top of a card
  function band(ink, light, h) {
    return h > 5 ? '<path fill="' + ink + '" d="M6 .9 8.6 3 6 5.1 3.4 3z"/><path fill="' + light + '" d="M6 .9V3H3.4z"/><circle cy="3" r=".9" fill="' + ink + '"/><circle cx="12" cy="3" r=".9" fill="' + ink + '"/>'
      : '<circle cx="3" cy="1.5" r=".7" fill="' + ink + '"/>';
  }
  // the eight-point star: two squares, one turned
  function star(x, y, r, waist) {
    var d = "";
    for (var i = 0; i < 16; i++) { var a = i * Math.PI / 8, q = i % 2 ? r * waist : r; d += (i ? "L" : "M") + r1(x + q * Math.sin(a)) + " " + r1(y - q * Math.cos(a)); }
    return d + "z";
  }
  function starBand(ink, light) {
    return '<path fill="' + ink + '" d="' + star(8, 4.4, 3.7, 0.765) + '"/><path fill="none" stroke="' + light + '" stroke-width=".45" d="' + star(8, 4.4, 2.7, 0.765) + '"/><path fill="' + light + '" d="' + star(8, 4.4, 1.7, 0.42) + '"/>' +
      '<path fill="none" stroke="' + ink + '" stroke-width=".65" d="M0 2.5 1.7 4.4 0 6.3M16 2.5 14.3 4.4 16 6.3"/><circle cy="4.4" r=".6" fill="' + ink + '"/><circle cx="16" cy="4.4" r=".6" fill="' + ink + '"/>';
  }
  // frames: the notched corners lie wholly inside the cut of the border picture, so only straight line is stretched
  // the ink is mixed beforehand and fills whole pixels: a see-through line, or a soft edge, shows darker where Safari laps two slices of the picture
  // `top`: a laurel takes the place of the two lower corners
  function keyline(ink, top) {
    return '<path fill="none" stroke="' + ink + '" d="' + (top ? "M.5 32V7A6.5 6.5 0 0 0 7 .5h26a6.5 6.5 0 0 0 6.5 6.5v25M9 39.5h22" : "M7 .5h26a6.5 6.5 0 0 0 6.5 6.5v26a6.5 6.5 0 0 0-6.5 6.5H7A6.5 6.5 0 0 0 .5 33V7A6.5 6.5 0 0 0 7 .5z") + '"/>';
  }
  // the smallest phones have no room for side rules beside a long name: each notch ends in a bead instead
  function openKey(ink, top) {
    var out = '<path fill="none" stroke="' + ink + '" d="M1 5.2A4.8 4.8 0 0 0 5.6.5h28.8A4.8 4.8 0 0 0 39 5.2' + (top ? "M9 39.5h22" : "M1 34.8a4.8 4.8 0 0 1 4.6 4.7h28.8a4.8 4.8 0 0 1 4.6-4.7") + '"/>';
    (top ? [5.2] : [5.2, 34.8]).forEach(function (y) { [1.1, 38.9].forEach(function (x) { out += '<circle cx="' + x + '" cy="' + y + '" r=".9" fill="' + ink + '"/>'; }); });
    return out;
  }
  function cartouche() {
    return '<path fill="none" stroke="url(#f)" stroke-width="1.2" d="M11 .8h34a10 10 0 0 0 10.2 10.2v34A10 10 0 0 0 45 55.2H11A10 10 0 0 0 .8 45V11A10 10 0 0 0 11 .8z"/><path fill="none" stroke="#b99668" stroke-width=".6" d="M12.5 3.4h31a10.5 10.5 0 0 0 9.1 9.1v31a10.5 10.5 0 0 0-9.1 9.1h-31a10.5 10.5 0 0 0-9.1-9.1v-31a10.5 10.5 0 0 0 9.1-9.1z"/>';
  }
  // an opened sheet: a full spray at two corners, a lighter bud and notch at the others. The inner rule stops where a spray takes over
  function sheet(pal, snug) {
    var lit = '" r="1.1" fill="url(#orn-bead-g)" stroke="#7d5f2a" stroke-width=".3"/>';
    function spray(v) {
      var top = v ? [[10, 10], [17.5, 6], [24, 7.4], [30.4, 5.6]] : [[10, 10], [16.4, 6.4], [23, 7.8], [29.4, 5.6], [32.4, 5.5]], down = v ? [[10, 10], [6.2, 16.5], [7.8, 23.5], [5.6, 29]] : [[10, 10], [6.4, 17], [8, 24.6], [5.6, 31], [5.5, 34]];
      return '<path stroke="#b99668" stroke-width=".7" d="M46 5.5h-' + (v ? 7 : 10.6) + (snug ? "" : "M5.5 46v-" + (v ? 8.6 : 9)) + '"/>' +
        sprig(pal, top, 1.7, 0.7, v ? [[0.3, 1, 46, 8.4, "small", 0], [0.42, -1, 30, 5, "small", 0], [0.6, 1, 40, 7, "small", 0], [0.72, -1, 28, 4.6, "small", 0], [0.84, 1, 34, 5.6, "small", 0], [1, 1, 4, 7, "tip", 0]] :
          [[0.26, 1, 48, 8, "small", 0], [0.34, -1, 30, 4.8, "small", 0], [0.5, 1, 40, 7.4, "small", 0], [0.6, -1, 28, 5, "small", 0], [0.72, 1, 36, 6, "small", 0], [0.86, 1, 28, 4.6, "small", 0]]) +
        sprig(pal, down, 1.7, 0.7, v ? [[0.32, -1, 46, 8, "small", 0], [0.46, 1, 30, 5, "small", 0], [0.64, -1, 40, 6.6, "small", 0], [0.82, 1, 28, 4.4, "small", 0], [1, -1, 6, 6.4, "small", 0]] :
          [[0.24, -1, 48, 8, "small", 0], [0.36, 1, 30, 4.8, "small", 0], [0.48, -1, 42, 7.6, "small", 0], [0.6, 1, 28, 5, "small", 0], [0.72, -1, 38, 6.2, "small", 0], [0.86, -1, 28, 4.6, "small", 0]]) +
        use(pal.small, 11, 11, v ? 52 : 38, 0.34, 0.34) + use("orn-fs", 10, 10, v ? 44 : 8, 0.36, 0.36);
    }
    function light(v) {
      return '<path fill="none" stroke="#b99668" stroke-width=".7" d="M46 5.5H20.5A14.5 14.5 0 0 1 5.5 20.5' + (snug ? "" : "V46") + '"/><path fill="none" stroke="#b99668" stroke-width=".5" stroke-opacity=".7" d="M23.5 8.3A17.5 17.5 0 0 1 8.3 23.5"/>' +
        sprig(pal, [[3.4, 3.4], [6.4, 7], [10.6, 10.6]], 1.3, 0.8, [[0.3, -1, 46, 6.4, "small", 0], [0.36, 1, 46, 6.4, "small", 0], [0.62, v ? 1 : -1, 40, 5.4, "small", 0], [0.7, v ? -1 : 1, 38, 5, "small", 0], [1, 1, 3, 8, "tip", 0]], { start: 1.5 }) +
        '<circle cx="20.5" cy="5.5' + lit + '<circle cx="5.5" cy="20.5' + lit;
    }
    return '<rect x=".8" y=".8" width="90.4" height="90.4" fill="none" stroke="url(#f)" stroke-width="1.3"/>' + spray(0) + '<g transform="rotate(180 46 46)">' + spray(1) + "</g>" +
      '<g transform="translate(92 0) scale(-1 1)">' + light(0) + '</g><g transform="translate(0 92) scale(1 -1)">' + light(1) + "</g>";
  }

  var kept = [];
  // the frames and sprigs as plain rules: passed down as custom properties they cost a phone several times as long
  function paint(pics) {
    var rules = [], first = document.createElement("style"), rest = document.createElement("style"), after = document.querySelector('link[href*="family-art.css"]');
    function rule(sel, prop, names) { rules.push(sel + "{" + prop + ":" + names.split(" ").map(function (n) { return pics[n] || n; }).join() + "}"); }
    function small(sel, name) { rules.push("@media (max-width:340px){" + sel + "{border-image-source:" + pics[name] + "}}"); }
    [["n", ".t1", ""], ["g", ".t2", ".side-rumaisah "]].forEach(function (z) {
      var c = z[0], t = z[1], edge = "border-image-source", back = "background-image", rule1 = "var(--rule)", cap = rule1 + " var(--cap)";
      rule(t + ".cn-person::after", back, c + "star " + c + "cl " + c + "cr " + cap);
      rule(t + ".p-node::after", back, c + "band " + c + "pl " + c + "pr " + cap);
      rule(t + ".k-node::before", edge, c + "key");
      rule(t + ".k-node::after", back, c + "line " + c + "kr " + cap);
      rule(t + ".k-node:nth-child(even)::after", back, c + "line " + c + "kl " + cap);
      rule(t + ".is-anchor.is-anchor::before", edge, "laurel");
      rule(t + ".is-anchor.is-anchor::after", back, c + "line ll lr " + rule1);
      rule("#family " + z[2] + ".fold-card::after", edge, c + "sheet");
      rule("#family " + z[2] + ".ft-snug.fold-card::after", edge, c + "snug");
      small(t + ".k-node::before", c + "open");
      rule(".ft-on " + z[2] + ".side-label::after,.ft-on " + z[2] + ".fold-card .tw-title::after", back, c + "head");
    });
    small(".is-anchor.is-anchor.is-anchor::before", "open");
    rule(".cn-person::before", "border-image-source", "cart");
    rule(".p-node::before", "border-image-source", "key");
    // the couple's own frames at once; the families' when they have been opened below, so a quick tap never waits for them
    function mine(r) { return /cn-|label/.test(r); }
    first.textContent = rules.filter(mine).join("\n");
    rest.textContent = rules.filter(function (r) { return !mine(r); }).join("\n");
    rest.media = "not all";
    after.parentNode.insertBefore(rest, after.nextSibling);
    after.parentNode.insertBefore(first, rest);
    // opened one at a time while nothing else is going on, so the tap finds them ready
    var list = Object.keys(pics).map(function (n) { return pics[n].slice(5, -2); });
    (function next() {
      if (!list.length) { rest.removeAttribute("media"); return; }
      var img = new Image();
      img.src = list.pop();
      kept.push(img);
      setTimeout(next, 16);
    })();
  }

  function hang() {
    var pics = {}, put = function (name, w, h, art) { pics[name] = uri(w, h, art); };
    Pen.fine(true);
    [["n", NAVY, "#5b7ba3", "#d5deea", "#c3cedb"], ["g", GOLD, "#a07a3e", "#f6e7c4", "#dccdb4"]].forEach(function (z) {
      put(z[0] + "pl", 32, 20, parentCorner(z[1]));
      put(z[0] + "pr", 32, 20, flip(32, parentCorner(z[1], true)));
      put(z[0] + "kl", 20, 13, childCorner(z[1], LEFT));
      put(z[0] + "kr", 20, 13, flip(20, childCorner(z[1], RIGHT)));
      put(z[0] + "band", 12, 7, band(z[2], z[3], 7));
      put(z[0] + "line", 6, 4, band(z[2], z[3], 4));
      put(z[0] + "star", 16, 10, starBand(z[2], z[3]));
      put(z[0] + "head", 92, 14, headSprig(z[1]));
      put(z[0] + "key", 40, 40, keyline(z[4]));
      put(z[0] + "open", 40, 40, openKey(z[4]));
      put(z[0] + "sheet", 92, 92, sheet(z[1]));
      put(z[0] + "snug", 92, 92, sheet(z[1], true));
      put(z[0] + "cl", 42, 34, coupleCorner(z[1]));
      put(z[0] + "cr", 42, 34, '<g transform="rotate(180 21 17)">' + coupleCorner(z[1], true) + "</g>");
    });
    put("ll", 40, 20, laurel("#fdfaf3"));
    put("lr", 40, 20, flip(40, laurel("#fcf6ec")));
    put("key", 40, 40, keyline("#cbb08c"));
    put("laurel", 40, 40, keyline("#cbb08c", true));
    put("open", 40, 40, openKey("#cbb08c", true));
    put("cart", 56, 56, cartouche());
    Pen.fine(false);
    paint(pics);
  }

  return { hang: hang };
});
