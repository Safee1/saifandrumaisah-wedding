/* The family tree's drawings: trunk, leaves, pale branches. Notes: docs/CODE-NOTES.md */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./family-pen.js"), require("./family-frames.js"));
  } else {
    root.FamilyArtKit = factory(root.FamilyPen, root.FamilyFrames);
  }
})(typeof self !== "undefined" ? self : this, function (Pen, Frames) {
  "use strict";

  var NS = "http://www.w3.org/2000/svg", NAVY = Pen.NAVY, GOLD = Pen.GOLD, DEFS = Pen.DEFS;
  var r1 = Pen.r1, seeded = Pen.seeded, curve = Pen.curve, stem = Pen.stem, use = Pen.use, tendril = Pen.tendril;
  var grow = Pen.grow, svg = Pen.svg, sprig = Pen.sprig;

  // the trunk under the couple: two stems, navy and gold, that twist once and part. Drawn in
  // real pixels from where the cards stand, and only again when those change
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
    var over = pn.slice(0, 20);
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
      low += twig(pal, st, v ? 0.505 : 0.52, v ? [[62, 60], [92, 74], [124, 77]] : [[84, 63], [108, 80], [140, 84]],
        [[0.3, -u, 48, 15], [0.42, u, 44, 17], [0.62, -u, 42, 16], [0.74, u, 38, 14, "curl"], [0.9, -u, 46, 12, "small"], [1, u, v ? 8 : 4, v ? 15 : 14, "bud", 3]]);
      low += twig(pal, st, v ? 0.72 : 0.7, v ? [[190, 58], [202, 72]] : [[178, 56], [190, 73]],
        [[0.4, u, 46, 13], [0.62, -u, 50, 14], [1, -u, 0, 16, "tendril"]]);
      if (252 * k - edge > 60) {
        low += twig(pal, st, v ? 0.745 : 0.725, v ? [[212, 14], [222, -6], [217, -25]] : [[204, 12], [219, -6], [218, -28]],
          [[0.28, -s, 40, 15], [0.42, s, 46, 17], [0.62, -s, 44, 16], [0.78, s, 42, 14, "curl"], [0.92, -s, 50, 12, "small"], [1, s, 8, v ? 19 : 21, "jas", 9, 20]]);
        low += twig(pal, st, 0.83, [[266, 40], [283, 45], [296, 40]], [[0.4, u, 42, 14], [0.7, -u, 40, 14], [1, u, 10, 13, "bud", 2]]);
      }
      high += grow(pal, st, v ?
        [[0.468, -1, 50, 17], [0.462, 1, 52, 16], [0.555, -1, 46, 19, "curl"], [0.585, 1, 50, 20], [0.655, -1, 52, 17], [0.688, 1, 44, 21], [0.79, -1, 48, 19], [0.805, 1, 56, 18],
          [0.862, 1, 46, 17], [0.885, -1, 44, 18], [0.925, 1, 40, 15], [0.95, -1, 42, 13], [0.985, 1, 38, 10, "small", 0], [0.99, -1, 34, 10.5, "small", 0], [1, 1, 3, 10, "small", 0]] :
        [[0.462, -1, 52, 20], [0.482, 1, 48, 16], [0.572, 1, 46, 18], [0.612, -1, 46, 19, "curl"], [0.662, 1, 52, 17], [0.772, 1, 50, 20], [0.79, -1, 54, 18],
          [0.85, -1, 46, 18], [0.872, 1, 46, 17], [0.92, -1, 42, 15], [0.945, 1, 38, 13], [0.985, 1, 36, 10.5, "small", 0], [0.99, -1, 40, 10, "small", 0], [1, -1, 4, 10, "small", 0]]);
    });
    function twig(pal, st, t, P, items) {
      var p = st.pts.reduce(function (b, q) { return Math.abs(q.t - t) < Math.abs(b.t - t) ? q : b; });
      var s = pal === GOLD ? 1 : -1;
      return sprig(pal, [[p.x, p.y]].concat(P.map(function (q) { return [X(s, q[0]), y + q[1]]; })), 3, 1.1, items, { collar: 1.5 });
    }
    // everything that grows starts behind the bark
    return '<g class="ft-late">' + low + cradle(cx, G, mid) + '</g><g class="ft-leaves">' + high + '</g><g class="ft-stem">' + B.art + "</g>" + bow(cx, base + 20, 25);
  }
  var cardWidth = 138;

  // two little shoots that hold the heart, each from the back of its own stem
  function cradle(cx, G, mid) {
    var g = Math.min(1, G / 58);
    function shoot(pal, s, up) {
      return sprig(pal, [[cx + s * 7 * g, mid + 17], [cx + s * 12.5 * g, mid + 8.5], [cx + s * 16.6 * g, mid + 0.5], [cx + s * (16.4 + up * 0.6) * g, mid - 9.5 - up]], 2.4, 1,
        [[0.34, s, 46, 8.6 * g, "small", 0], [0.5, s, 42, 9.6 * g, "small", 0], [0.6, -s, 34, 6.4 * g, "small", 0], [0.72, s, 40, 8.4 * g, "small", 0], [0.86, -s, 36, 6.6 * g, "small", 0], [0.9, s, 34, 6.6 * g, "small", 0], [1, s, 3, 9.5 * g, "tip", 0]], { collar: 1 });
    }
    return shoot(NAVY, -1, 0) + shoot(GOLD, 1, 1.4);
  }
  // the flower where the two boughs part
  function bow(x, y, size) {
    var q = size / 25;
    return '<g class="ft-leaves">' + use("orn-lf", x - 4 * q, y + 3 * q, 146, 0.5 * q, -0.5 * q) + use("ft-gl", x + 4 * q, y + 3 * q, 38, 0.48 * q, 0.48 * q) +
      use("orn-lc", x - 1, y + 5 * q, 103, 0.42 * q, -0.42 * q) + use("orn-ja", x, y, 12, size / 36, size / 36) + "</g>";
  }

  function twist(cx, G, mid, base, e) {
    var S = strands(cx, G, mid, base, 9, [[cx - 6, base + 27], [cx - 4, e[1] - 16], e], [[cx + 13, base + 26], [cx + 25, base + 34], [cx + 40, base + 31]]);
    var B = braid(S.n, S.g, { w0: 6.4, w1: 1.3, seed: 11, pow: 0.9 }, { w0: 6.4, w1: 1.3, seed: 5, pow: 0.9, end: 0.75 });
    return '<g class="ft-late">' + cradle(cx, G, mid) + '</g><g class="ft-leaves">' +
      grow(NAVY, B.n, [[0.72, -1, 52, 15], [0.8, 1, 46, 13], [0.88, -1, 44, 12, "small"], [0.935, 1, 40, 10.5, "small"], [0.985, -1, 38, 9, "small", 0], [1, 1, 12, 9.5, "small", 0]]) +
      grow(GOLD, B.g, [[0.74, -1, 46, 14], [0.82, 1, 48, 14], [0.9, -1, 42, 11, "small"]]) + '</g><g class="ft-stem">' + B.art + '</g><g class="ft-leaves">' +
      grow(GOLD, B.g, [[1, -1, 6, 12, "bud", 0]]) + "</g>" + bow(cx, base + 17, 17);
  }

  // leaves, blossom and tendrils on a family's lines. The lines themselves are never moved.
  // Every piece is tried against the cards, the captions and the other lines first, and left
  // out if it would touch. Two trunks close together take turns with small upright leaves, and
  // a very long chart is leafed more thinly. The order is fixed, so a redraw puts back the
  // same leaves. On an opened sheet the pieces also keep 3px clear of its frame; a trunk close
  // beside the frame takes the inner side rules away (`ft-snug`), and pale sprays fill the
  // sides, or the space beside the couple, wherever there is real room (`ft-wide`)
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
    // on an opened sheet, its frame too: 3px clear of the inner rule and of the corner sprays. Where a trunk
    // runs close beside that rule the sheet leaves its side rules out, or the two read as one thick line
    var card = el.closest(".fold-card"), from = 1, to = W - 1, taken = solid.slice();
    if (card) {
      var ox = 0, oy = 0, cw = card.offsetWidth, ch = card.offsetHeight;
      for (var n = el; n && n !== card; n = n.offsetParent) { ox += n.offsetLeft; oy += n.offsetTop; }
      var snug = runs.some(function (r) { return r.cls === "ln-spine" && (r.a[0] + ox < 20 || r.a[0] + ox > cw - 20); }), rule = snug ? 9 : 13;
      card.classList.toggle("ft-snug", snug);
      from = Math.max(from, rule - ox);
      to = Math.min(to, cw - rule - ox);
      [[0, 0, 42, 14], [0, 0, 14, 44], [cw - 26, 0, cw, 26], [0, ch - 26, 26, ch], [cw - 40, ch - 14, cw, ch], [cw - 14, ch - 42, cw, ch]].forEach(function (b) {
        solid.push([b[0] - ox, b[1] - oy, b[2] - ox, b[3] - oy]);
      });
    }
    // free paper: 3px clear of every card and caption, 2px clear of every line, inside the chart
    function clear(pts, own) {
      return pts.every(function (p) {
        return p[0] >= from && p[0] <= to && p[1] >= 0 &&
          !solid.some(function (b) { return p[0] > b[0] - 3 && p[0] < b[2] + 3 && p[1] > b[1] - 3 && p[1] < b[3] + 3; }) &&
          !runs.some(function (r) {
            return r !== own && p[0] > Math.min(r.a[0], r.a[2]) - 2 && p[0] < Math.max(r.a[0], r.a[2]) + 2 &&
              p[1] > Math.min(r.a[1], r.a[3]) - 2 && p[1] < Math.max(r.a[1], r.a[3]) + 2;
          });
      });
    }
    // what a leaf-shaped thing covers, from a third of the way along to its tip: close enough together that no line slips between
    function shape(x, y, deg, len, half) {
      var c = Math.cos(deg / 57.3), n = Math.sin(deg / 57.3), out = [];
      for (var u = 0.34; u < 1.05; u += 0.17) {
        [-1, 0, 1].forEach(function (k) {
          var a = u * len, b = k * half * Math.sin(Math.min(1, u) * 3.14 * 0.9 + 0.3);
          out.push([x + a * c - b * n, y + a * n + b * c]);
        });
      }
      return out;
    }
    function claim(pts) {
      solid.push([Math.min.apply(null, pts.map(function (p) { return p[0]; })) + 2, Math.min.apply(null, pts.map(function (p) { return p[1]; })) + 2,
        Math.max.apply(null, pts.map(function (p) { return p[0]; })) - 2, Math.max.apply(null, pts.map(function (p) { return p[1]; })) - 2]);
      count++;
    }
    function leaf(x, y, deg, len, own) {
      var c = Math.cos(deg / 57.3), n = Math.sin(deg / 57.3), q = shape(x, y, deg, len, len * 0.2);
      if (count > 360 || !clear(q, own)) { return false; }
      claim(q);
      art += use(pal.small, x - c * 0.6, y - n * 0.6, deg, len / 41, c < 0 ? -len / 41 : len / 41);
      return true;
    }
    // a curl needs its whole square of paper, not just a few points of it
    function curl(x, y, dir, len) {
      var tall = len * Pen.CURL.h / 40, a = Math.min(x + dir * 2.2, x + dir * len), b = Math.max(x + dir * 2.2, x + dir * len), c = y - tall, d = y + 1, q = [];
      for (var i = 0; i < 5; i++) { for (var j = 0; j < 4; j++) { q.push([a + (b - a) * i / 4, c + (d - 1.5 - c) * j / 3]); } }
      var hit = runs.some(function (r) {
        return Math.min(r.a[0], r.a[2]) < b + (dir > 0 ? 4 : 0) && Math.max(r.a[0], r.a[2]) > a - (dir > 0 ? 0 : 4) && Math.min(r.a[1], r.a[3]) < d && Math.max(r.a[1], r.a[3]) > c - 2;
      });
      if (count > 360 || hit || !clear(q)) { return false; }
      claim(q);
      art += tendril(pal, x, y, dir > 0 ? 0 : 180, len, dir < 0, pal.line);
      return true;
    }
    var rnd = seeded(17 + runs.length * 31 + Math.round(W));
    function of(cls) { return runs.filter(function (r) { return r.cls === cls; }); }
    // flowers first: they mark where the branches part
    lines.querySelectorAll(".ln-dot").forEach(function (d) {
      var x = +d.getAttribute("cx"), y = +d.getAttribute("cy");
      art += use(pal.bloom, x, y, 12, 0.36, 0.36);
      solid.push([x - 4, y - 4, x + 4, y + 4]);
    });
    // a trunk that runs straight into one last card: a knot and two leaves where it narrows
    of("ln-spine").forEach(function (r) {
      var x = r.a[2], y = r.a[3];
      if (of("ln-bar").some(function (b) { return Math.abs(b.a[1] - y) < 1 && b.a[0] <= x + 1 && b.a[2] >= x - 1; }) ||
        !of("ln-tick").some(function (t) { return Math.abs(t.a[0] - x) < 1 && Math.abs(t.a[1] - y) < 1; })) { return; }
      if (solid.some(function (b) { return x > b[0] && x < b[2] && y > b[1] && y < b[3]; })) { return; }   // the flower sits here
      var own = { a: r.a.slice(0, 3).concat(y + 14) };
      runs.forEach(function (t) { if (Math.abs(t.a[0] - x) < 1 && Math.abs(t.a[1] - y) < 1) { own = t; } });
      [[-38, 12.5], [218, 11.5]].forEach(function (z) { pairLeaf(x, y + 1, z[0], z[1], r, own); });
      art += '<use href="#ft-nd" x="' + r1(x) + '" y="' + r1(y) + '" color="' + pal.line + '"/>';
    });
    // a very long chart is leafed more thinly, so its last branch is as green as its first
    var rest = Math.max(1, of("ln-spine").reduce(function (n, r) { return n + r.a[3] - r.a[1]; }, 0) / 2600);
    function pairLeaf(x, y, deg, len, r, t) {
      var keep = runs;
      runs = runs.filter(function (q) { return q !== r && q !== t; });
      leaf(x, y, deg, len);
      runs = keep;
    }
    // the longest first: if the leaves run out, it is the short twigs that go without
    of("ln-spine").sort(function (p, q) { return (q.a[3] - q.a[1]) - (p.a[3] - p.a[1]); }).forEach(function (r, nth) {
      var x = r.a[0], y1 = r.a[1], y2 = r.a[3], side = rnd() > 0.5 ? 1 : -1;
      // two trunks side by side: few, small, upright leaves, taking turns
      function close(y) {
        return runs.some(function (q) { return q !== r && q.cls === "ln-spine" && Math.abs(q.a[0] - x) > 1 && Math.abs(q.a[0] - x) < 24 && q.a[1] < y + 8 && q.a[3] > y - 8; });
      }
      for (var y = y2 - 15 - (nth % 2) * 6; y > y1 + 3; y -= 9) {
        // a stub above or below a caption is too short for a leaf to look at home
        var from = y1, to = y2;
        caps.forEach(function (c) { if (c[0] < x && c[2] > x) { if (c[3] <= y) { from = Math.max(from, c[3]); } else if (c[1] >= y) { to = Math.min(to, c[1]); } } });
        if (to - from < 30) { continue; }
        if (close(y)) {
          var steep = 62 + rnd() * 8, small = 9.5 + rnd();
          if (leaf(x, y, side > 0 ? steep : 180 - steep, small, r) || leaf(x, y, side > 0 ? 180 - steep : steep, small, r)) { y -= 38 * rest; side = -side; }
          continue;
        }
        // a pair at a time, one a little lower than its fellow, then a rest
        var tilt = 40 + rnd() * 12, len = 13 + rnd() * 2.5, a = leaf(x, y, side > 0 ? tilt : 180 - tilt, len, r) || leaf(x, y, side > 0 ? tilt + 8 : 172 - tilt, len - 4, r);
        var b = leaf(x, y - 4, side > 0 ? 180 - tilt - 6 : tilt + 6, len - 1.5, r) || leaf(x, y - 4, side > 0 ? 170 - tilt : tilt + 10, len - 4.5, r);
        if (a || b) { y -= 20 * rest * (a && b ? 1 : 1.3); side = -side; }
      }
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
        var size = 14.5 + rnd() * 2;
        if (Math.abs(z[0] - trunk) > 20 && !curl(z[0], y, z[1], size)) { curl(z[0], y, z[1], 9.5); }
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
    if (card) {
      // a pale spray on either side, whole and clear of the corners: beside the family if there is room, or up beside the couple
      var first = Math.min.apply(null, of("ln-bar").map(function (r) { return r.a[1] + oy; }).concat(ch)), best = null;
      [[ch * 0.12, ch * 0.88], [44, first - 22]].forEach(function (z) {
        var side = cw / 2 - 185;   // the title keeps its place
        taken.concat(runs.map(function (r) { return r.a; })).forEach(function (b) {
          if (b[1] + oy < z[1] && b[3] + oy > z[0]) { side = Math.min(side, b[0] + ox, cw - b[2] - ox); }
        });
        var w = Math.min(262, side - 42), size = Math.min(w / 150, (z[1] - z[0]) / 100);
        if (!best || size > best.size) { best = { size: size, w: w, top: z[0], h: z[1] - z[0] }; }
      });
      card.classList.toggle("ft-wide", best.size > 0.72);
      [["side", best.w], ["top", best.top], ["tall", best.h]].forEach(function (v) { card.style.setProperty("--ft-" + v[0], Math.round(Math.max(0, v[1])) + "px"); });
    }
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
  // a short spray that begins and ends on the paper, for the free sides of an opened sheet
  function spray() {
    var main = curve([[7, 73], [30, 63], [56, 65], [82, 54], [104, 36], [133, 27]], 6), st = stem(NAVY, main, { w0: 4.2, w1: 1.1, seed: 23, start: 7, end: 0.7 }), out = "";
    [[0.3, [[38, 47], [47, 28]], [[0.45, -1, 48, 17], [0.7, 1, 46, 15], [1, 1, 6, 21, "jas", 7, 12]]],
      [0.52, [[82, 72], [103, 79]], [[0.35, 1, 44, 17], [0.62, -1, 42, 16], [0.8, 1, 40, 13], [1, 1, 4, 17, "bud"]]],
      [0.7, [[94, 26], [92, 12]], [[0.42, -1, 46, 15], [0.62, 1, 44, 14], [1, 1, 4, 13, "small", 0]]]].forEach(function (z) {
      var p = main.reduce(function (b, q) { return Math.abs(q.t - z[0]) < Math.abs(b.t - z[0]) ? q : b; });
      out += sprig(NAVY, [[p.x, p.y]].concat(z[1]), 2.4, 0.9, z[2], { collar: 1.2 });
    });
    return out + grow(NAVY, st, [[0.12, -1, 50, 18], [0.19, 1, 46, 17], [0.4, 1, 44, 18], [0.45, -1, 48, 19], [0.62, 1, 48, 18, "curl"], [0.8, 1, 44, 18], [0.86, -1, 42, 16], [0.94, 1, 38, 13]]) + st.art + grow(NAVY, st, [[1, 1, 4, 18, "bud"]]);
  }
  function spraySvg(cls) { return svg(cls, 150, 100, "0 0 150 100", '<use href="#ft-sp"/>'); }
  function branchSvg(cls) {
    var el = svg(cls, 156, 460, "0 -14 156 460", '<use href="#ft-br"/>');
    el.setAttribute("preserveAspectRatio", "xMinYMax");   // it grows out of the corner, however wide its box
    return el;
  }

  // once, before the tap: the shapes the drawings share, and the card frames. `dress` then
  // adds the sprigs and margin branches, once per drawing of the tree. It grows in once per
  // visit to the page
  function ready(home) {
    if (!document.getElementById("ft-defs")) {
      var d = svg("", 0, 0, "", "<defs>" + DEFS + '<g id="ft-br">' + branch() + '</g><g id="ft-sp">' + spray() + "</g></defs>");
      d.id = "ft-defs";
      d.style.cssText = "position:absolute";
      document.body.insertBefore(d, document.body.firstChild);
      Frames.hang();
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
      if (!c.querySelector(".ft-inner")) { c.appendChild(spraySvg("ft-inner")); c.appendChild(spraySvg("ft-inner ft-right")); }
    });
    var hers = container.querySelector(".side-rumaisah");
    if (hers && !hers.querySelector(".ft-hers")) {
      // one light arch over her name: a flower near the top of it, single leaves with air between them, a curl and a bud to end
      hers.appendChild(svg("ft-hers", 84, 34, "0 0 84 34",
        sprig(GOLD, [[37, 9], [50, 8], [62, 13], [71, 22]], 2.4, 0.9, [[0.36, -1, 42, 12.5], [0.52, 1, 46, 12], [0.7, -1, 40, 11.5], [0.84, 1, 40, 10], [1, 1, 4, 11, "bud"]], { collar: 0.8 }) +
        sprig(GOLD, [[37, 9], [25, 9.5], [15, 15]], 2.2, 0.9, [[0.42, 1, 44, 12.5], [0.6, -1, 44, 11.5], [0.88, 1, 42, 10], [1, -1, 0, 10, "tendril"]], { collar: 0.8 }) +
        use("ft-gl", 39, 11, 74, 0.26, 0.26) + use("orn-ja", 37, 9.4, 14, 0.4, 0.4)));
    }
    if (!home.ftGrown) {
      home.ftGrown = true;
      home.classList.add("ft-grow");
      setTimeout(function () { home.classList.remove("ft-grow"); }, 1600);
    }
  }

  return { ready: ready, dress: dress, chart: chart, trunk: trunk };
});
