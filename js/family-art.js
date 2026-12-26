/* The family tree's drawings: trunk, leaves, cards. Notes: docs/CODE-NOTES.md */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./family-pen.js"));
  } else {
    root.FamilyArtKit = factory(root.FamilyPen);
  }
})(typeof self !== "undefined" ? self : this, function (Pen) {
  "use strict";

  var NS = "http://www.w3.org/2000/svg", NAVY = Pen.NAVY, GOLD = Pen.GOLD, DEFS = Pen.DEFS;
  var r1 = Pen.r1, seeded = Pen.seeded, curve = Pen.curve, stem = Pen.stem, use = Pen.use, tendril = Pen.tendril;
  var grow = Pen.grow, svg = Pen.svg, sprig = Pen.sprig, uri = Pen.picture;

  // note 98
  function trunk(container) {
    container.closest(".family-section").classList.toggle("ft-whole", container.classList.contains("tree-full"));
    var couple = container.querySelector(".couple-node"), sides = container.querySelectorAll(".side");
    var old = container.querySelector(".ft-trunk");
    if (!couple || !sides.length || !couple.offsetWidth || !sides[0].offsetWidth) { if (old) { old.remove(); } return; }
    var cards = couple.querySelectorAll(".cn-person"), a = cards[0], b = cards[1];
    var stacked = sides.length < 2 || sides[1].offsetTop >= sides[0].offsetTop + sides[0].offsetHeight - 1;
    function end(i) {
      var label = sides[i] && sides[i].querySelector(".side-label");
      return label ? [sides[i].offsetLeft + sides[i].offsetWidth / 2, sides[i].offsetTop + label.offsetTop - 11] : null;
    }
    // measured from the couple's row, which carries the drawing along if the page above it grows
    var left = couple.offsetLeft, top = couple.offsetTop, W = couple.offsetWidth;
    var gapL = a.offsetLeft + a.offsetWidth, gapR = b.offsetLeft, cx = (gapL + gapR) / 2, G = gapR - gapL;
    var H = couple.offsetHeight, mid = H / 2, base = H;
    var ends = [end(0), end(1)].map(function (e) { return e && [e[0] - left, e[1] - top]; });
    var key = [W, cx, G, H, stacked, ends].join();
    if (old && old.ftKey === key) { return; }
    if (old) { old.remove(); }
    var el = svg("ft-trunk", W, r1(ends[0][1] + 2), "", stacked ? twist(cx, G, mid, base, ends[0]) : tree(cx, G, mid, base, ends));
    el.ftKey = key;
    couple.insertBefore(el, couple.firstChild);
  }

  // the two stems: out from behind the cards, over and under below the heart, then apart
  function strands(cx, G, mid, base, y0, n, g) {
    var r = Math.min(7, G / 8), c1 = mid + 19, c2 = base + 15;
    function heads(s) {
      return [[cx + s * (G / 2 + 12), mid + y0], [cx + s * (G / 2 - 5), mid + y0 + 3.5], [cx, c1], [cx - s * r, (c1 + c2) / 2], [cx, c2]];
    }
    return { n: curve(heads(-1).concat(n), 7), g: curve(heads(1).concat(g), 7) };
  }
  function braid(pn, pg, on, og) {
    var N = stem(NAVY, pn, on), O = stem(GOLD, pg, og);
    // the navy stem passes over at the first crossing, under at the second
    var over = pn.filter(function (p, i) { return i >= 9 && i <= 19; });
    return { n: N, g: O, art: N.art + O.art + stem(NAVY, over, on).art };
  }

  function tree(cx, G, mid, base, ends) {
    var k = (cx - ends[0][0]) / 252, y = base, e = ends[0], f = ends[1], edge = G / 2 + cardWidth, low = "", high = "";
    function X(s, u) { return cx + s * u * k; }
    var S = strands(cx, G, mid, base, 9,
      [[X(-1, 24), y + 33], [X(-1, 72), y + 44], [X(-1, 128), y + 38], [X(-1, 184), y + 33], [X(-1, 235), y + 49], [e[0] - 2, e[1] - 34], e],
      [[X(1, 28), y + 35], [X(1, 80), y + 42], [X(1, 136), y + 33], [X(1, 190), y + 35], [X(1, 238), y + 54], [f[0] + 2, f[1] - 32], f]);
    var B = braid(S.n, S.g, { w0: 8.8, w1: 1.5, pow: 0.8, seed: 11, knots: [0.53, 0.755] }, { w0: 8.8, w1: 1.5, pow: 0.8, seed: 29, knots: [0.6] });
    // twigs: [side, from, points, leaves]
    [[-1, NAVY, B.n], [1, GOLD, B.g]].forEach(function (z) {
      var s = z[0], pal = z[1], st = z[2], v = s > 0, u = -s;   // u: which way is up on this bough
      low += twig(pal, st, v ? 0.5 : 0.52, v ? [[62, 60], [92, 74], [124, 77]] : [[84, 63], [108, 80], [140, 84]],
        [[0.3, -u, 48, 15], [0.42, u, 44, 17], [0.62, -u, 42, 16], [0.74, u, 38, 14, "curl"], [0.9, -u, 46, 12, "small"], [1, u, v ? 8 : 4, v ? 15 : 14, "bud", 3]]);
      low += twig(pal, st, v ? 0.72 : 0.7, v ? [[190, 58], [202, 72]] : [[178, 56], [190, 73]],
        [[0.4, u, 46, 13], [0.62, -u, 50, 14], [1, -u, 10, 15, "tendril"]]);
      if (252 * k - edge > 60) {
        low += twig(pal, st, v ? 0.745 : 0.725, v ? [[212, 14], [222, -6], [217, -25]] : [[204, 12], [219, -6], [218, -28]],
          [[0.28, -s, 40, 15], [0.42, s, 46, 17], [0.62, -s, 44, 16], [0.78, s, 42, 14, "curl"], [0.92, -s, 50, 12, "small"], [1, s, 8, v ? 19 : 21, "jas", 9, 20]]);
        low += twig(pal, st, 0.83, [[266, 40], [283, 45], [296, 40]], [[0.4, u, 42, 14], [0.7, -u, 40, 14], [1, u, 10, 13, "bud", 2]]);
      }
      high += grow(pal, st, v ?
        [[0.468, -1, 50, 17], [0.492, 1, 54, 21], [0.555, -1, 46, 19, "curl"], [0.585, 1, 50, 20], [0.655, -1, 52, 17], [0.688, 1, 44, 21], [0.79, -1, 48, 19], [0.805, 1, 56, 18],
          [0.862, 1, 46, 17], [0.885, -1, 44, 18], [0.93, 1, 40, 15], [0.955, -1, 42, 13], [1, 1, 34, 10, "small", 0], [1, -1, 28, 10, "small", 0]] :
        [[0.462, -1, 52, 20], [0.482, 1, 48, 16], [0.548, -1, 50, 21], [0.572, 1, 46, 18], [0.625, -1, 46, 19, "curl"], [0.662, 1, 52, 17], [0.772, 1, 50, 20], [0.79, -1, 54, 18],
          [0.85, -1, 46, 18], [0.872, 1, 46, 17], [0.925, -1, 42, 15], [0.95, 1, 38, 13], [1, 1, 30, 10, "small", 0], [1, -1, 36, 10, "small", 0]]);
    });
    function twig(pal, st, t, P, items) {
      var p = st.pts.reduce(function (b, q) { return Math.abs(q.t - t) < Math.abs(b.t - t) ? q : b; });
      var s = pal === GOLD ? 1 : -1;
      return sprig(pal, [[p.x, p.y]].concat(P.map(function (q) { return [X(s, q[0]), y + q[1]]; })), 3, 1, items);
    }
    return '<g class="ft-late">' + low + '</g><g class="ft-stem">' + B.art + '</g><g class="ft-leaves">' + high + "</g>" +
      cradle(cx, G, mid) + bow(cx, base + 20, 25);
  }
  var cardWidth = 138;

  // two little shoots that hold the heart
  function cradle(cx, G, mid) {
    var g = Math.min(1, G / 58);
    function shoot(pal, s) {
      return sprig(pal, [[cx - s * 1, mid + 19], [cx + s * 9 * g, mid + 13], [cx + s * 16 * g, mid + 2], [cx + s * 17 * g, mid - 10]], 2, 0.8,
        [[0.42, s, 44, 8.5 * g, "small", 0], [0.6, s, 42, 9.5 * g, "small", 0], [0.72, -s, 40, 7.5 * g, "small", 0], [0.86, s, 40, 8 * g, "small", 0], [1, s, 4, 9 * g, "tip", 0]]);
    }
    return '<g class="ft-late">' + shoot(NAVY, -1) + shoot(GOLD, 1) + "</g>";
  }
  // the flower where the two boughs part
  function bow(x, y, size) {
    var q = size / 25;
    return '<g class="ft-leaves">' + use("orn-lf", x - 4 * q, y + 3 * q, 146, 0.5 * q, -0.5 * q) + use("ft-gl", x + 4 * q, y + 3 * q, 38, 0.48 * q, 0.48 * q) +
      use("orn-lc", x - 1, y + 5 * q, 103, 0.42 * q, -0.42 * q) + use("orn-ja", x, y, 12, size / 36, size / 36) + "</g>";
  }

  function twist(cx, G, mid, base, e) {
    var S = strands(cx, G, mid, base, 9, [[cx - 6, base + 27], [cx - 4, e[1] - 16], e], [[cx + 13, base + 26], [cx + 25, base + 34], [cx + 40, base + 31]]);
    var B = braid(S.n, S.g, { w0: 6.4, w1: 1.3, seed: 11, pow: 0.9 }, { w0: 6.4, w1: 1.2, seed: 5, pow: 0.9 });
    return '<g class="ft-stem">' + B.art + '</g><g class="ft-leaves">' +
      grow(NAVY, B.n, [[0.72, 1, 52, 15], [0.8, -1, 46, 13], [0.88, 1, 44, 12, "small"], [0.94, -1, 40, 10, "small"], [1, 1, 34, 9, "small", 0], [1, -1, 30, 9, "small", 0]].map(function (i) { i[1] = -i[1]; return i; })) +
      grow(GOLD, B.g, [[0.74, -1, 46, 14], [0.82, 1, 48, 14], [0.9, -1, 42, 11, "small"], [1, -1, 6, 12, "bud", 1]]) + "</g>" +
      cradle(cx, G, mid) + bow(cx, base + 17, 17);
  }

  // note 100
  function chart(el, lines) {
    var gold = !!el.closest(".side-rumaisah"), pal = gold ? GOLD : NAVY, W = lines.width.baseVal.value;
    var solid = [], cards = el.querySelectorAll(".k-node, .p-node, .fu-cap, .fu-rootdot"), runs = [], caps = [], art = "", count = 0;
    function box(n) {
      var x = 0, y = 0, w = n.offsetWidth, h = n.offsetHeight;
      while (n && n !== el) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      return [x, y, x + w, y + h];
    }
    cards.forEach(function (n) { if (n.offsetWidth) { solid.push(box(n)); if (n.classList.contains("fu-cap")) { caps.push(box(n)); } } });
    lines.querySelectorAll("path").forEach(function (l) {
      var c = l.getAttribute("d").match(/-?\d+(\.\d+)?/g).map(Number);
      runs.push({ cls: l.getAttribute("class"), a: c });
    });
    // free paper: 3px clear of every card and caption, 1.5px clear of every line, inside the chart
    function clear(pts, own) {
      return pts.every(function (p) {
        return p[0] >= 1 && p[0] <= W - 1 && p[1] >= 0 &&
          !solid.some(function (b) { return p[0] > b[0] - 3 && p[0] < b[2] + 3 && p[1] > b[1] - 3 && p[1] < b[3] + 3; }) &&
          !runs.some(function (r) {
            return r !== own && p[0] > Math.min(r.a[0], r.a[2]) - 1.5 && p[0] < Math.max(r.a[0], r.a[2]) + 1.5 &&
              p[1] > Math.min(r.a[1], r.a[3]) - 1.5 && p[1] < Math.max(r.a[1], r.a[3]) + 1.5;
          });
      });
    }
    // what a leaf-shaped thing covers, from a third of the way along to its tip
    function shape(x, y, deg, len, half) {
      var c = Math.cos(deg / 57.3), n = Math.sin(deg / 57.3);
      return [[0.36, -half], [0.36, half], [0.7, -half], [0.7, half], [1.02, 0]].map(function (q) {
        return [x + q[0] * len * c - q[1] * n, y + q[0] * len * n + q[1] * c];
      });
    }
    function claim(pts) {
      solid.push([Math.min.apply(null, pts.map(function (p) { return p[0]; })) + 2, Math.min.apply(null, pts.map(function (p) { return p[1]; })) + 2,
        Math.max.apply(null, pts.map(function (p) { return p[0]; })) - 2, Math.max.apply(null, pts.map(function (p) { return p[1]; })) - 2]);
      count++;
    }
    function leaf(x, y, deg, len, own, kind) {
      var c = Math.cos(deg / 57.3), n = Math.sin(deg / 57.3), q = shape(x, y, deg, len, kind === "tip" ? len * 0.26 : len * 0.2);
      if (count > 240 || !clear(q, own)) { return false; }
      claim(q);
      art += kind === "tip" ? use(pal.tip, x + c * 1.5, y + n * 1.5, deg + 90, len / 21, len / 21) :
        use(pal.small, x - c * 0.6, y - n * 0.6, deg, len / 41, c < 0 ? -len / 41 : len / 41);
      return true;
    }
    function curl(x, y, dir, len) {
      var q = [[x + dir * len * 0.5, y - len * 0.1], [x + dir * len, y - len * 0.2], [x + dir * len, y - len * 0.85], [x + dir * len * 0.4, y - len * 0.85]];
      if (count > 240 || !clear(q)) { return; }
      claim(q);
      art += tendril(pal, x, y, dir > 0 ? 0 : 180, len, dir < 0);
    }
    var rnd = seeded(17 + runs.length * 31 + Math.round(W));
    function of(cls) { return runs.filter(function (r) { return r.cls === cls; }); }
    // flowers first: they mark where the branches part
    lines.querySelectorAll(".ln-dot").forEach(function (d) {
      var x = +d.getAttribute("cx"), y = +d.getAttribute("cy");
      art += use(pal.bloom, x, y, 12, 0.36, 0.36);
      solid.push([x - 4, y - 4, x + 4, y + 4]);
    });
    of("ln-bar").forEach(function (r) {
      var y = r.a[1], x1 = r.a[0], x2 = r.a[2], stops = [x1, x2], trunk = null;
      of("ln-spine").forEach(function (s) {
        if (Math.abs(s.a[3] - y) < 1 && s.a[0] >= x1 - 1 && s.a[0] <= x2 + 1) { trunk = s.a[0]; stops.push(trunk); }
      });
      of("ln-tick").forEach(function (t) { if (Math.abs(t.a[1] - y) < 1 && t.a[0] >= x1 - 1 && t.a[0] <= x2 + 1) { stops.push(t.a[0]); } });
      stops.sort(function (p, q) { return p - q; });
      if (trunk === null) { trunk = (x1 + x2) / 2; }
      [[x1, -1], [x2, 1]].forEach(function (z) {
        if (Math.abs(z[0] - trunk) > 20) { curl(z[0], y, z[1], 14.5 + rnd() * 2); }
      });
      for (var i = 1; i < stops.length; i++) {
        var span = stops[i] - stops[i - 1], mid = (stops[i] + stops[i - 1]) / 2, out = mid < trunk ? -1 : 1;
        if (span < 34) { continue; }
        var at = out < 0 ? stops[i] : stops[i - 1], n = span > 96 ? 3 : span > 58 ? 2 : 1;
        for (var j = 0; j < n; j++) {
          var x = at + out * span * ((j + 0.42 + rnd() * 0.16) / (n + 0.2)), tilt = 34 + rnd() * 14, len = 13.5 + rnd() * 3;
          leaf(x, y, out > 0 ? -tilt : 180 + tilt, len, r);
          leaf(x + out * (5 + rnd() * 3), y, out > 0 ? 28 : 152, 9 + rnd() * 1.5, r);
        }
      }
    });
    of("ln-spine").forEach(function (r) {
      var x = r.a[0], y1 = r.a[1], y2 = r.a[3], side = rnd() > 0.5 ? 1 : -1;
      for (var y = y2 - 15; y > y1 + 3; y -= 9) {
        // a stub above or below a caption is too short for a leaf to look at home
        var from = y1, to = y2;
        caps.forEach(function (c) { if (c[0] < x && c[2] > x) { if (c[3] <= y) { from = Math.max(from, c[3]); } else if (c[1] >= y) { to = Math.min(to, c[1]); } } });
        if (to - from < 30) { continue; }
        // a pair at a time, one a little lower than its fellow, then a rest
        var tilt = 40 + rnd() * 12, len = 13 + rnd() * 2.5, a = leaf(x, y, side > 0 ? tilt : 180 - tilt, len, r) || leaf(x, y, side > 0 ? tilt + 8 : 172 - tilt, len - 4, r);
        var b = leaf(x, y - 4, side > 0 ? 180 - tilt - 6 : tilt + 6, len - 1.5, r) || leaf(x, y - 4, side > 0 ? 170 - tilt : tilt + 10, len - 4.5, r);
        if (a || b) { y -= 20; side = -side; }
      }
    });
    of("ln-tick").forEach(function (r) {
      if (r.a[3] - r.a[1] > 22) { leaf(r.a[0], r.a[1] + 9, 42, 12, r); }
    });
    el.querySelectorAll(".fu-rootdot").forEach(function (n) {
      var b = n.offsetWidth && box(n);
      if (b) { art += '<use href="#orn-star8" x="' + r1((b[0] + b[2]) / 2 - 7.5) + '" y="' + r1(b[3] - 11) + '" width="15" height="15"/>'; }
    });
    of("ln-marriage").forEach(function (r) {
      // beside the highlighted person the rings are smaller and stand clear of the double line
      var by = el.querySelector(".is-anchor"), b = by && box(by), near = b && r.a[1] > b[1] && r.a[1] < b[3] ? (Math.abs(b[2] - r.a[0]) < 2 ? 1 : Math.abs(b[0] - r.a[2]) < 2 ? -1 : 0) : 0;
      if (r.a[2] - r.a[0] >= 9) { art += use("ft-ring", (r.a[0] + r.a[2]) / 2 + near * 1.6, r.a[1], 0, near ? 0.78 : 1, near ? 0.78 : 1); }
    });
    var g = document.createElementNS(NS, "g");
    g.setAttribute("class", "ft-late");
    g.innerHTML = art;
    lines.appendChild(g);
    var card = el.closest(".fold-card");
    if (card) { card.classList.toggle("ft-wide", card.offsetWidth - el.offsetWidth > 330); }
  }

  // ---- art for the stylesheet: the same leaves, sent as pictures ----
  function flip(w, art) { return '<g transform="translate(' + w + ' 0) scale(-1 1)">' + art + "</g>"; }

  // sprigs that lie along the lower edge of a card and turn up its side
  function parentCorner(pal) {
    return sprig(pal, [[2.6, 17.4], [9, 16.2], [16, 17.6], [25, 16.4]], 1.3, 0.7,
      [[0.2, -1, 40, 7, "small", 0], [0.42, -1, 34, 6.8, "small", 0], [0.62, 1, 20, 5.5, "small", 0], [0.74, -1, 36, 6.4, "small", 0], [1, -1, 6, 6.5, "tip", 0]]) +
      sprig(pal, [[2.6, 17.4], [3.5, 12.5], [2.6, 8.5]], 1.2, 0.7,
        [[0.4, 1, 32, 5.4, "small", 0], [0.98, 1, 4, 5.4, "small", 0]]) +
      use("orn-fs", 4.6, 15.6, 10, 0.22, 0.22);
  }
  function childCorner(pal) {
    return sprig(pal, [[2, 10.6], [7.5, 9.8], [14.5, 10.6]], 1.1, 0.6, [[0.12, -1, 58, 6.6, "small", 0], [0.42, -1, 34, 6.4, "small", 0], [0.95, -1, 6, 5.6, "small", 0]]);
  }
  function laurel() {
    var leaves = [], i;
    for (i = 0; i < 6; i++) { leaves.push([0.12 + i * 0.16, 1, 34, 6.2, "small", 0], [0.18 + i * 0.16, -1, 30, 5, "small", 0]); }
    return sprig(GOLD, [[37, 17.2], [24, 16.8], [11, 15.4], [4, 10.4], [3.2, 4.5]], 1.3, 0.7, leaves);
  }
  // the couple's corner spray, and the sprig beneath a heading
  function coupleCorner(pal) {
    return sprig(pal, [[6, 6], [13, 3.8], [21, 6], [29, 3.6], [36, 4.4]], 1.4, 0.6,
      [[0.26, -1, 40, 6, "small", 0], [0.36, 1, 44, 7.4, "small", 0], [0.52, -1, 34, 6, "small", 0], [0.64, 1, 42, 6.8, "small", 0], [0.8, 1, 30, 5.6, "small", 0], [0.84, -1, 28, 5, "small", 0], [1, -1, 6, 7.5, "tip", 0]]) +
      sprig(pal, [[6, 6], [3.8, 12], [5, 18], [3.4, 24]], 1.4, 0.6,
        [[0.3, 1, 40, 6, "small", 0], [0.42, -1, 40, 6.4, "small", 0], [0.66, 1, 34, 5.6, "small", 0], [0.72, -1, 36, 5.5, "small", 0]]) +
      use(pal.small, 7, 7, 44, 0.24, 0.24) + use("orn-fs", 6.4, 6.4, 14, 0.32, 0.32);
  }
  function headSprig(pal) {
    function arm(s) {
      return sprig(pal, [[46 + s * 3, 8], [46 + s * 13, 9.4], [46 + s * 25, 6.6], [46 + s * 38, 7.6]], 1.4, 0.5,
        [[0.26, -s, 40, 8.6, "small", 0], [0.4, s, 38, s > 0 ? 8 : 7, "small", 0], [0.6, -s, 36, s > 0 ? 7 : 8, "small", 0], [0.72, s, 34, 6.4, "small", 0]]) +
        '<circle cx="' + (46 + s * 40.4) + '" cy="7.6" r="1.3" fill="url(#orn-bead-g)" stroke="#7d5f2a" stroke-width=".3"/><circle cx="' + (46 + s * 44) + '" cy="7.6" r=".8" fill="#b99668"/>';
    }
    return arm(-1) + arm(1) + use(pal.small, 46, 9, -128, 0.2, -0.2) + use(pal.small, 46, 9, -52, 0.2, 0.2) + use(pal.tip, 46, 10.4, 0, 0.5, 0.5);
  }
  // fine repeats for the bands at the top of a card
  function band(ink, light, h) {
    return h > 5 ? '<path d="M0 6.4h12" stroke="' + ink + '" stroke-width=".7"/><path fill="' + ink + '" d="M6 .9 8.6 3 6 5.1 3.4 3z"/><path fill="' + light + '" d="M6 .9V3H3.4z"/><circle cy="3" r=".9" fill="' + ink + '"/><circle cx="12" cy="3" r=".9" fill="' + ink + '"/>'
      : '<path d="M0 3.5h6" stroke="' + ink + '" stroke-width=".6"/><circle cx="3" cy="1.5" r=".7" fill="' + ink + '"/>';
  }
  function starBand(ink, light) {
    return '<path d="M0 8.5h16" stroke="' + ink + '" stroke-width=".8"/><path fill="' + ink + '" d="M8 .3 9.3 1.7h1.9v1.9L12.6 4.9 11.2 6.2v1.9H9.3z"/><path fill="' + ink + '" d="M8 .8 9.2 2h1.7v1.7L12.1 4.9 10.9 6.1v1.7H9.2L8 9 6.8 7.8H5.1V6.1L3.9 4.9 5.1 3.7V2h1.7z"/><path fill="' + light + '" d="M8 2.7l.7 1.5 1.5.7-1.5.7L8 7.1l-.7-1.5-1.5-.7 1.5-.7z"/><path fill="none" stroke="' + ink + '" stroke-width=".7" d="M0 3.3 1.6 4.9 0 6.5M16 3.3 14.4 4.9 16 6.5"/>';
  }
  function keyline(ink, op) {
    return '<path fill="none" stroke="' + ink + '" stroke-opacity="' + op + '" stroke-width=".8" d="M7 .5h22a6.5 6.5 0 0 0 6.5 6.5v22a6.5 6.5 0 0 0-6.5 6.5H7A6.5 6.5 0 0 0 .5 29V7A6.5 6.5 0 0 0 7 .5z"/>';
  }
  function cartouche() {
    return '<path fill="none" stroke="url(#f)" stroke-width="1.2" d="M11 .8h26a10 10 0 0 0 10.2 10.2v26A10 10 0 0 0 37 47.2H11A10 10 0 0 0 .8 37V11A10 10 0 0 0 11 .8z"/><path fill="none" stroke="#b99668" stroke-width=".6" d="M12.5 3.4h23a10.5 10.5 0 0 0 9.1 9.1v23a10.5 10.5 0 0 0-9.1 9.1h-23a10.5 10.5 0 0 0-9.1-9.1v-23a10.5 10.5 0 0 0 9.1-9.1z"/>';
  }
  // a mitred corner for the opened sheets, turned four ways
  function sheet(pal) {
    var c = '<path fill="none" stroke="#b99668" stroke-width=".7" d="M42 5.5H30c-1.6 0-1.6 3.5-4 4.5s-5-1-5-4.5M5.5 42V30c0-1.6 3.5-1.6 4.5-4s-1-5-4.5-5"/><path stroke="#b99668" stroke-width=".6" d="M1 1l8.5 8.5"/>' +
      '<g transform="translate(9 9)">' + sprig(pal, [[0, 0], [7, -3.4], [14, -4.6], [19, -4]], 1.2, 0.5, [[0.3, 1, 44, 7.5, "small", 0], [0.55, -1, 26, 5, "small", 0], [0.72, 1, 36, 6, "small", 0], [1, 1, 8, 5.5, "small", 0]]) +
      sprig(pal, [[0, 0], [-3.4, 7], [-4.6, 14], [-4, 19]], 1.2, 0.5, [[0.34, -1, 44, 7.5, "small", 0], [0.57, 1, 26, 5, "small", 0], [0.75, -1, 36, 6, "small", 0], [1, -1, 8, 5.5, "small", 0]]) +
      use(pal.small, 1, 1, 45, 0.3, 0.3) + use("orn-fs", 0, 0, 8, 0.27, 0.27) + "</g>";
    return '<rect x=".8" y=".8" width="82.4" height="82.4" fill="none" stroke="url(#f)" stroke-width="1.3"/><g id="c">' + c + "</g>" +
      ["84 0) scale(-1 1", "0 84) scale(1 -1", "84 84) scale(-1 -1"].map(function (t) { return '<use href="#c" transform="translate(' + t + ')"/>'; }).join("");
  }

  // one tall branch, printed very pale at the edges of the page and of a wide sheet
  function branch() {
    var main = curve([[-4, 446], [30, 372], [22, 300], [46, 236], [38, 170], [66, 108], [70, 52], [96, 12]], 6), o = { w0: 6, w1: 1.3, seed: 41, knots: [0.36] };
    var st = stem(NAVY, main, o), out = "";
    [[0.3, [[62, 268], [96, 254], [122, 262]]], [0.56, [[70, 150], [104, 150], [130, 132]]], [0.44, [[14, 186], [6, 160], [12, 138]]], [0.72, [[48, 66], [34, 46], [36, 26]]], [0.14, [[58, 346], [84, 342], [104, 350]]]].forEach(function (z, i) {
      var p = main.reduce(function (b, q) { return Math.abs(q.t - z[0]) < Math.abs(b.t - z[0]) ? q : b; }), s = i === 2 || i === 3 ? 1 : -1;
      out += sprig(NAVY, [[p.x, p.y]].concat(z[1]), 2.6, 0.9, [[0.36, s, 46, 24], [0.5, -s, 44, 26], [0.68, s, 42, 22], [0.82, -s, 40, 20, "curl"], [1, s, 6, i % 2 ? 24 : 22, i % 2 ? "bud" : "jas", 8, 15]]);
    });
    return out + grow(NAVY, st, [[0.08, 1, 48, 30], [0.12, -1, 44, 26], [0.2, -1, 50, 30], [0.25, 1, 46, 28], [0.37, -1, 44, 30, "curl"], [0.42, 1, 50, 28], [0.5, -1, 46, 26], [0.52, 1, 48, 30],
      [0.63, 1, 46, 28], [0.67, -1, 50, 26], [0.78, 1, 44, 26], [0.84, -1, 46, 24], [0.9, 1, 40, 22], [0.95, -1, 38, 20], [1, 1, 6, 22, "bud", 2]]) + st.art;
  }
  function branchSvg(cls) { return svg(cls, 156, 460, "0 -14 156 460", '<use href="#ft-br"/>'); }

  var kept = [];
  // the frames and sprigs as plain rules: passed down as custom properties they cost a phone several times as long
  function paint(pics) {
    var rules = [], el = document.createElement("style"), after = document.querySelector('link[href*="family-art.css"]');
    function rule(sel, prop, names) { rules.push(sel + "{" + prop + ":" + names.split(" ").map(function (n) { return pics[n]; }).join() + "}"); }
    [["n", ".t1", ""], ["g", ".t2", ".side-rumaisah "]].forEach(function (z) {
      var c = z[0], t = z[1], edge = "border-image-source", back = "background-image";
      rule(t + ".cn-person::after", back, c + "star " + c + "cl " + c + "cr");
      rule(t + ".p-node::after", back, c + "band " + c + "pl " + c + "pr");
      rule(t + ".k-node::before", edge, c + "key");
      rule(t + ".k-node::after", back, c + "line " + c + "kr");
      rule(t + ".k-node:nth-child(even)::after", back, c + "line " + c + "kl");
      rule(t + ".is-anchor.is-anchor::after", back, c + "line ll lr");
      rule("#family " + z[2] + ".fold-card::after", edge, c + "sheet");
      rule(".ft-on " + z[2] + ".side-label::after,.ft-on " + z[2] + ".fold-card .tw-title::after", back, c + "head");
    });
    rule(".cn-person::before", "border-image-source", "cart");
    rule(".p-node::before", "border-image-source", "key");
    el.textContent = rules.join("\n");
    after.parentNode.insertBefore(el, after.nextSibling);
    // opened one at a time while nothing else is going on, so the tap finds them ready
    var list = Object.keys(pics).map(function (n) { return pics[n].slice(5, -2); });
    (function next() {
      if (!list.length) { return; }
      var img = new Image();
      img.src = list.pop();
      kept.push(img);
      setTimeout(next, 16);
    })();
  }

  // note 101
  function ready(home) {
    if (!document.getElementById("ft-defs")) {
      var d = svg("", 0, 0, "", "<defs>" + DEFS + '<g id="ft-br">' + branch() + "</g></defs>");
      d.id = "ft-defs";
      d.style.cssText = "position:absolute";
      document.body.insertBefore(d, document.body.firstChild);
      var pics = {}, put = function (name, w, h, art) { pics[name] = uri(w, h, art); };
      [["n", NAVY, "#5b7ba3", "#d5deea"], ["g", GOLD, "#a07a3e", "#f6e7c4"]].forEach(function (z) {
        put(z[0] + "pl", 30, 20, parentCorner(z[1]));
        put(z[0] + "pr", 30, 20, flip(30, parentCorner(z[1])));
        put(z[0] + "kl", 20, 13, childCorner(z[1]));
        put(z[0] + "kr", 20, 13, flip(20, childCorner(z[1])));
        put(z[0] + "band", 12, 7, band(z[2], z[3], 7));
        put(z[0] + "line", 6, 4, band(z[2], z[3], 4));
        put(z[0] + "star", 16, 9, starBand(z[2], z[3]));
        put(z[0] + "head", 92, 14, headSprig(z[1]));
        put(z[0] + "key", 36, 36, keyline(z[2], 0.42));
        put(z[0] + "sheet", 84, 84, sheet(z[1]));
        put(z[0] + "cl", 40, 34, coupleCorner(z[1]));
        put(z[0] + "cr", 40, 34, '<g transform="rotate(180 20 17)">' + coupleCorner(z[1]) + "</g>");
      });
      put("ll", 40, 20, laurel());
      put("lr", 40, 20, flip(40, laurel()));
      put("key", 36, 36, keyline("#b99668", 0.85));
      put("cart", 48, 48, cartouche());
      paint(pics);
      home.classList.add("ft-on");
    }
  }
  function dress(container) {
    var home = container.closest(".family-section");
    ready(home);
    if (!home.querySelector(".ft-margin")) {
      home.insertBefore(branchSvg("ft-margin"), home.firstChild);
      home.insertBefore(branchSvg("ft-margin ft-right"), home.firstChild);
    }
    container.querySelectorAll(".fold-card").forEach(function (c) {
      if (!c.querySelector(".ft-inner")) { c.appendChild(branchSvg("ft-inner")); c.appendChild(branchSvg("ft-inner ft-right")); }
    });
    var hers = container.querySelector(".side-rumaisah");
    if (hers && !hers.querySelector(".ft-hers")) {
      hers.appendChild(svg("ft-hers", 60, 34, "0 0 60 34", sprig(GOLD, [[20, 11], [28, 8.5], [34, 13], [29, 22], [30, 32]], 3, 1,
        [[0.36, -1, 56, 13], [0.5, 1, 50, 13], [0.62, -1, 46, 13], [0.74, 1, 44, 12, "small"], [0.84, -1, 40, 10, "small"], [0.02, 1, 178, 11, "tendril"], [0.24, -1, 44, 10, "small"], [1, 1, 30, 8, "small", 0], [1, -1, 30, 8, "small", 0]]) + use("orn-fs", 20, 11, 8, 0.34, 0.34)));
    }
    if (!home.ftGrown) {
      home.ftGrown = true;
      home.classList.add("ft-grow");
      setTimeout(function () { home.classList.remove("ft-grow"); }, 1600);
    }
  }

  return { ready: ready, dress: dress, chart: chart, trunk: trunk };
});
