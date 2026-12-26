/* How a branch is drawn: stems, leaves, sprigs. Notes: docs/CODE-NOTES.md */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.FamilyPen = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // the two inks and the gold twins of the kit's leaves. Fetched with js/family-art.js, never
  // on first load
  var NS = "http://www.w3.org/2000/svg";
  var NAVY = { edge: "#1b2740", body: "url(#ft-nv)", dark: "#16213a", lit: "#b9c9dd", vein: "#d5deea", flat: "#40587a", line: "#5b7ba3", stalk: "#34507a",
    leaf: "orn-lf", small: "orn-ls", curl: "orn-lc", bud: "orn-bu", tip: "orn-bs", bloom: "orn-fs" };
  var GOLD = { edge: "#7d5f2a", body: "url(#orn-foil-u)", dark: "#6b4f20", lit: "#fff8e6", vein: "#7d5f2a", flat: "#b99668", line: "#b99668", stalk: "#9c7638",
    leaf: "ft-gl", small: "ft-gs", curl: "ft-gc", bud: "ft-gb", tip: "ft-gb", bloom: "orn-fs" };

  // the gold twins of the kit's slate leaves and bud, on the same outlines
  var UP = "M0 0C6.4-6.6 17.6-9 40-1 27-.2 13-.8 0 0z", DOWN = "M0 0c13-.8 27-.2 40-1C25 6.8 8.6 7.8 0 0z";
  var DEFS = '<linearGradient id="ft-nv" gradientUnits="userSpaceOnUse" x2="46" y2="38" spreadMethod="reflect"><stop stop-color="#5b7ba3"/><stop offset=".55" stop-color="#40587a"/><stop offset="1" stop-color="#2c4a73"/></linearGradient>' +
    '<linearGradient id="ft-ga" x2="1"><stop stop-color="#c39f64"/><stop offset=".6" stop-color="#f1dfb8"/><stop offset="1" stop-color="#dcc08e"/></linearGradient>' +
    '<linearGradient id="ft-gd" x2="1"><stop stop-color="#8f6c33"/><stop offset="1" stop-color="#cfae78"/></linearGradient>' +
    '<g id="ft-gl"><path fill="url(#ft-ga)" d="' + UP + '"/><path fill="url(#ft-gd)" d="' + DOWN + '"/>' +
    '<path fill="none" stroke="#7d5f2a" stroke-width=".55" stroke-linejoin="round" d="M0 0C6.4-6.6 17.6-9 40-1 25 6.8 8.6 7.8 0 0z"/>' +
    '<path fill="none" stroke="#a07a3e" stroke-width=".45" stroke-linecap="round" d="M7-.5C8.2-2.4 9.7-3.8 11.8-5m.8 4.6c1.6-2.2 3.6-3.8 6.2-4.8m-.2 4.8c1.8-2 4-3.4 6.6-4.2m-.4 4.2C26.6-2 28.6-3 31-3.5"/>' +
    '<path fill="none" stroke="#6b4f20" stroke-width=".45" stroke-linecap="round" stroke-opacity=".8" d="M6.4 0c1.8 1.8 3.6 3.1 5.8 4m-.4-3.9c2 2.2 4.2 3.7 7 4.5m-1-4.5c2.2 2.1 4.6 3.4 7.4 3.8M24 0c2 1.7 4.2 2.5 6.8 2.5"/>' +
    '<path fill="#7d5f2a" d="M-.2-.3C10-1.4 26 .1 38.6-1 26 .9 10 .3-.2.5z"/><path fill="none" stroke="#fffaf0" stroke-width=".7" stroke-linecap="round" stroke-opacity=".85" d="M4.4-3.1C10.6-6.8 19-7.2 31-3.4"/></g>' +
    '<g id="ft-gs"><path fill="#e6cf9f" d="' + UP + '"/><path fill="#ab8649" d="' + DOWN + '"/><path fill="none" stroke="#7d5f2a" stroke-width="1" stroke-linejoin="round" d="M0 0C6.4-6.6 17.6-9 40-1 25 6.8 8.6 7.8 0 0z"/><path stroke="#7d5f2a" stroke-width=".9" d="M0 0q20-1 34-.8"/></g>' +
    '<g id="ft-gc"><path fill="url(#ft-gd)" d="M0 0C5-5 13-6.6 21-5.4c7 1 13 3.8 19 8.8-9-1.8-16-1-23 .2C10 4.6 4 3.6 0 0z"/><path fill="url(#ft-ga)" d="M0 0C5-5 13-6.6 21-5.4c7 1 13 3.8 19 8.8-8-5.6-17-5.8-25-4C9 .8 4 1.2 0 0z"/><path fill="none" stroke="#7d5f2a" stroke-width=".55" stroke-linejoin="round" d="M0 0C5-5 13-6.6 21-5.4c7 1 13 3.8 19 8.8-9-1.8-16-1-23 .2C10 4.6 4 3.6 0 0c4 1.2 9 .8 15-.6 8-1.8 17-1.6 25 4"/><path fill="none" stroke="#fffaf0" stroke-width=".7" stroke-linecap="round" d="M5-3.4c4.6-1.9 10-2.2 15-1"/></g>' +
    '<g id="ft-gb" fill="none" stroke="#7d5f2a" stroke-width=".5" stroke-linejoin="round" stroke-linecap="round"><path fill="#f3e3bd" d="M-.2-.4c-5.2-2.6-6.4-9.6-1-17.6C2.4-15.8 6.8-7.4.4-.4z"/><path fill="#a07a3e" fill-opacity=".6" d="M-1.2-18C2.4-15.8 6.8-7.4.4-.4 3-6.4 1-12.4-1.2-18z"/><path d="M-1.2-18c2 5 2.8 11.2 1 17.6M-2-15.4C-3.8-11-3.8-6.4-2-2.4M-3.4-12.4c-1.2 3.4-1 6.4 0 8.6"/>' +
    '<path fill="url(#ft-gd)" d="M0 2c-6.5-.9-6.8-8-4.4-12.8.6 3.4 1.8 5.6 3.4 7C-.8-5.8-.2-7.6.8-9.4c.8 2 1 3.8.8 5.6 1.6-1.2 2.8-3 3.8-5.2C6.4-3.4 4.6 1.4 0 2z"/><path d="M.6-7.4C.6-4.4.4-2 0 .6M4.8-6.8C4.2-3.4 2.6-.8.6 1.2"/><path stroke="#fff8e6" d="M-4.9-6.4c0 2.8 1.1 5.4 2.9 6.6"/></g>' +
    // the pair of rings on a marriage line, and the flower where branches part
    '<g id="ft-ring" fill="none"><g stroke="#7d5f2a" stroke-width="1.5"><circle cx="-1.7" r="2.35"/><circle cx="1.7" r="2.35"/></g><g stroke="#e6cf9f" stroke-width=".7"><circle cx="-1.7" r="2.35"/><circle cx="1.7" r="2.35"/></g><path stroke="#7d5f2a" stroke-width="1.5" d="M.1-1.5A2.35 2.35 0 0 1 .6.5"/><path stroke="#e6cf9f" stroke-width=".7" d="M-.1-1.7A2.35 2.35 0 0 1 .5.7"/></g>';

  // a tenth of a pixel on the page; finer for the small pictures, which are looked at closely
  var grain = 10;
  function r1(n) { return Math.round(n * grain) / grain; }
  function fine(on) { grain = on ? 100 : 10; }
  // the same small "chance" every time: leaves never jump on a redraw
  function seeded(s) {
    return function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
  }

  // a smooth line through a few points, as { x, y, t, tx, ty } samples
  function curve(P, m) {
    var out = [], n = P.length, i, k;
    function at(j) {
      if (j < 0) { return [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]]; }
      if (j >= n) { return [2 * P[n - 1][0] - P[n - 2][0], 2 * P[n - 1][1] - P[n - 2][1]]; }
      return P[j];
    }
    for (i = 0; i < n - 1; i++) {
      var a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
      for (k = 0; k < m || (i === n - 2 && k === m); k++) {
        // closer together towards the tip, where the line runs out
        var u = i === n - 2 ? 1 - Math.pow(1 - k / m, 1.6) : k / m, q = [0, 1].map(function (j) {
          return 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u +
            (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u);
        });
        out.push({ x: q[0], y: q[1], t: (i + u) / (n - 1) });
      }
    }
    return measure(out);
  }
  // which way the line runs at each sample, how far along it is, and how far it has to go
  function measure(out) {
    out.forEach(function (p, j) {
      var f = out[Math.max(0, j - 1)], g = out[Math.min(out.length - 1, j + 1)];
      var l = Math.hypot(g.x - f.x, g.y - f.y) || 1;
      p.tx = (g.x - f.x) / l; p.ty = (g.y - f.y) / l;
      p.s = j ? f.s + Math.hypot(p.x - f.x, p.y - f.y) : 0;
    });
    out.forEach(function (p) { p.left = out[out.length - 1].s - p.s; });
    return out;
  }
  function smooth(q, first) {
    var d = first + r1(q[0][0]) + " " + r1(q[0][1]);
    for (var i = 0; i < q.length - 1; i++) {
      var a = q[i - 1] || q[i], b = q[i], c = q[i + 1], e = q[i + 2] || c;
      d += "C" + [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map(r1).join(" ");
    }
    return d;
  }
  function offset(pts, f) {
    return pts.map(function (p) { var o = f(p); return [p.x - p.ty * o, p.y + p.tx * o]; });
  }
  function ribbon(pts, a, b) {
    return smooth(offset(pts, a), "M") + smooth(offset(pts, b).reverse(), "L") + "Z";
  }
  function fill(d, paint, op) {
    return '<path fill="' + paint + '"' + (op ? ' fill-opacity="' + op + '"' : "") + ' d="' + d + '"/>';
  }
  function hair(d, paint, w, op) {
    return '<path fill="none" stroke-linecap="round" stroke="' + paint + '" stroke-width="' + w + '"' + (op ? ' stroke-opacity="' + op + '"' : "") + ' d="' + d + '"/>';
  }

  // a tapered stem: a soft edge, the body, a shaded side and a lit side. Knots swell it where
  // a twig leaves. It thins to a point over its last few pixels (`end` keeps some width for a
  // bud, `start` thins the other end too, `collar` widens the foot of a twig)
  function stem(pal, pts, o) {
    var rim = o.w0 > 4 ? 0.45 : o.w0 > 2.5 ? 0.35 : 0.2, w0 = o.w0 / 2, w1 = o.w1 / 2, knots = o.knots || [];
    var run = o.run || 4 * o.w1 + 3;
    // how much of its width is left: a stem runs out to a point, or to the neck of the bud it carries
    function thin(p) {
      var v = (o.end || 0) + (1 - (o.end || 0)) * Math.pow(Math.min(1, p.left / run), 0.72);
      return o.start ? v * Math.pow(Math.min(1, p.s / o.start), 0.72) : v;
    }
    function h(p) {
      var w = w1 + (w0 - w1) * Math.pow(1 - p.t, o.pow || 1.3);
      knots.forEach(function (k) { w += 0.9 * (w0 / 4.5) * Math.exp(-Math.pow((p.t - k) / 0.018, 2)); });
      if (o.collar) { w += o.collar * Math.exp(-p.s / 3.2); }
      return w * thin(p);
    }
    function edge(p) { return h(p) + rim * thin(p); }
    function shade(p) { return -p.ty * 0.5 + p.tx * 0.87; }   // above 0: this side is turned from the light
    function k(v) { return Math.max(0, v); }
    var s = fill(ribbon(pts, edge, function (p) { return -edge(p); }), pal.edge);
    s += fill(ribbon(pts, h, function (p) { return -h(p); }), o.w0 > 4 ? pal.body : pal.flat);
    if (o.w0 > 2) {   // a card's little sprigs are too fine to show it
      s += fill(ribbon(pts, h, function (p) { return h(p) * (1 - 1.05 * k(shade(p))); }) +
        ribbon(pts, function (p) { return -h(p); }, function (p) { return -h(p) * (1 - 1.05 * k(-shade(p))); }), pal.dark, ".34");
    }
    if (o.w0 > 4) {
      s += fill(ribbon(pts, h, function (p) { return h(p) * (1 - 0.42 * k(shade(p))); }) +
        ribbon(pts, function (p) { return -h(p); }, function (p) { return -h(p) * (1 - 0.42 * k(-shade(p))); }), pal.dark, ".3");
      var rnd = seeded(o.seed || 7), t = (o.from || 0) + 0.02;
      while (t < 0.86) {
        var len = 0.05 + rnd() * 0.07, off = -0.62 + rnd() * 1.24, a = t, b = t + len, tint = rnd() > 0.42 ? pal.dark : pal.lit;
        var part = pts.filter(function (p) { return p.t >= a && p.t <= b; });
        if (part.length > 1) {
          s += hair(smooth(offset(part, function (p) { return off * h(p) * (1 - 0.25 * Math.sin((p.t - a) / len * 3.14)); }), "M"), tint, 0.45, ".6");
        }
        t += 0.024 + rnd() * 0.03;
      }
      knots.forEach(function (kt) {
        var p = pts.filter(function (q) { return q.t >= kt; })[0];
        if (!p || pts[0].t > kt) { return; }
        var deg = r1(Math.atan2(p.ty, p.tx) * 57.3), q = h(p);
        s += '<g transform="translate(' + r1(p.x) + " " + r1(p.y) + ") rotate(" + deg + ')" fill="none" stroke="' + pal.dark + '" stroke-width=".45"><ellipse rx="' + r1(q * 0.95) + '" ry="' + r1(q * 0.52) + '" fill="' + pal.dark + '" fill-opacity=".28"/><ellipse rx="' + r1(q * 0.45) + '" ry="' + r1(q * 0.22) + '" fill="' + pal.dark + '"/><path stroke-opacity=".7" d="M' + r1(-q * 1.7) + " " + r1(q * 0.2) + "Q0 " + r1(-q * 1.25) + " " + r1(q * 1.7) + " " + r1(q * 0.1) + '"/></g>';
      });
    }
    var g = o.w0 > 4 ? 0.5 : 0.62;
    s += fill(ribbon(pts, function (p) { return h(p) * 0.8; }, function (p) { return h(p) * (0.8 - g * k(-shade(p))); }) +
      ribbon(pts, function (p) { return -h(p) * 0.8; }, function (p) { return -h(p) * (0.8 - g * k(shade(p))); }), pal.lit, ".72");
    return { art: s, h: h, pts: pts };
  }

  function use(id, x, y, deg, sx, sy, extra) {
    return '<use href="#' + id + '" transform="translate(' + r1(x) + " " + r1(y) + ") rotate(" + r1(deg) + ") scale(" + Math.round(sx * 1000) / 1000 + (sy === sx ? "" : " " + Math.round(sy * 1000) / 1000) + ')"' + (extra || "") + "/>";
  }
  // one curl, drawn large: it leaves a line at the line's own width, winds up tighter and tighter, and ends in a bead
  var CURL = { h: 0, pts: null };
  DEFS += (function () {
    var x = 0, y = 0, pts = [], i, n = 34, far = 0, high = 0;
    for (i = 0; i <= n; i++) {
      var a = -8.3 * Math.pow(i / n, 1.75) + 0.5 * Math.sin(i / n * 5.2) * (1 - i / n), step = 1 - 0.68 * i / n;
      pts.push({ x: x, y: y, tx: Math.cos(a), ty: Math.sin(a), t: i / n });
      far = Math.max(far, x); high = Math.min(high, y);
      x += Math.cos(a) * step; y += Math.sin(a) * step;
    }
    pts.forEach(function (p) { p.x *= 40 / far; p.y *= 40 / far; });
    CURL.h = -high * 40 / far;
    CURL.pts = pts;
    var tip = pts[n], w = function (p) { return 2 - 1.35 * p.t; };
    return '<g id="ft-tn">' + fill(ribbon(pts, w, function (p) { return -w(p); }), "currentColor") +
      '<circle cx="' + r1(tip.x) + '" cy="' + r1(tip.y) + '" r="3.3" fill="url(#orn-bead-g)" stroke="#7d5f2a" stroke-width=".7"/></g>' +
      // where a trunk narrows to the line that meets a card
      '<path id="ft-nd" fill="currentColor" d="M-.9-7C-.9-3-1.9-2.6-1.9-.4-1.9 1.4-.7 2.2-.6 6.5H.6C.7 2.2 1.9 1.4 1.9-.4 1.9-2.6.9-3 .9-7z"/>';
  })();
  function tendril(pal, x, y, deg, len, flip, ink) {
    return use("ft-tn", x, y, deg, len / 40, flip ? -len / 40 : len / 40, ' color="' + (ink || pal.flat) + '"');
  }

  // sets leaves, buds and flowers along a stem: place, side, angle, length, kind, bend. A
  // stalk starts at the bark, so draw what this returns before the stem. A bud, flower or curl
  // at the very end sits on the tip
  function grow(pal, st, items) {
    return items.map(function (it) {
      var p = st.pts.reduce(function (best, q) { return Math.abs(q.t - it[0]) < Math.abs(best.t - it[0]) ? q : best; });
      var side = it[1], ang = it[2] / 57.3, len = it[3], kind = it[4] || "leaf";
      var dx = Math.cos(ang) * p.tx - side * Math.sin(ang) * p.ty, dy = Math.cos(ang) * p.ty + side * Math.sin(ang) * p.tx;
      var deg = Math.atan2(dy, dx) * 57.3, s = len / 40, away = it[5] === undefined ? 2 : it[5];
      var e = st.h(p) * 0.7, bx = p.x - p.ty * side * e, by = p.y + p.tx * side * e;
      var x = bx + dx * away, y = by + dy * away;
      // what ends a stem is seated on it: a bud a little way down over the neck, a curl straight on
      if (it[0] === 1 && kind === "tendril") { return tendril(pal, p.x - dx * 0.8, p.y - dy * 0.8, deg, len, side < 0 !== (it[6] === 1)); }
      if (it[0] === 1 && (kind === "bud" || kind === "tip")) { return use(pal[kind], p.x - dx * len * 0.06, p.y - dy * len * 0.06, deg + 90, len / 20, len / 20); }
      if (kind === "tendril") { return tendril(pal, bx, by, deg, len, side < 0 !== (it[6] === 1)); }
      var reach = kind === "bloom" || kind === "jas" ? away : away + 1;
      // the stalk leaves the bark with a wide foot and thins to the leaf
      var foot = Math.min(1.7, 0.5 + len * 0.06), ex = bx + dx * reach, ey = by + dy * reach, mx = bx + dx * reach * 0.45, my = by + dy * reach * 0.45;
      function pt(a, b) { return r1(a) + " " + r1(b); }
      var stalk = away > 0 ? fill("M" + pt(bx - p.tx * foot, by - p.ty * foot) + "Q" + pt(mx + dy * 0.45, my - dx * 0.45) + " " + pt(ex + dy * 0.3, ey - dx * 0.3) +
        "L" + pt(ex - dy * 0.3, ey + dx * 0.3) + "Q" + pt(mx - dy * 0.45, my + dx * 0.45) + " " + pt(bx + p.tx * foot, by + p.ty * foot) + "Z", pal.stalk) : "";
      if (kind === "bloom") { return stalk + use(pal.bloom, x, y, it[6] || 0, len / 34, len / 34); }
      if (kind === "jas") { return stalk + use("orn-ja", x, y, it[6] || 0, len / 34, len / 34); }
      if (kind === "bud" || kind === "tip") { return stalk + use(pal[kind], x, y, deg + 90, len / 20, len / 20); }
      return stalk + use(pal[kind], x, y, deg, s, dx < 0 ? -s : s);   // the pale half stays uppermost
    }).join("");
  }

  function svg(cls, w, h, box, art) {
    var el = document.createElementNS(NS, "svg");
    el.setAttribute("class", cls);
    el.setAttribute("width", w);
    el.setAttribute("height", h);
    if (box) { el.setAttribute("viewBox", box); }
    el.setAttribute("aria-hidden", "true");
    el.setAttribute("focusable", "false");
    el.innerHTML = art;
    return el;
  }

  // a stem with its leaves in one go
  function sprig(pal, P, w0, w1, items, more) {
    var o = more || {};
    o.w0 = w0; o.w1 = w1;
    function caps(it) { return it[0] === 1 && /bud|tip|jas|bloom|tendril/.test(it[4]); }
    var top = items.filter(caps), side = items.filter(function (it) { return !caps(it); });
    if (top.length && o.end === undefined) { o.end = top[0][4] === "tendril" ? 0.95 : 0.7; }
    var line = curve(P, o.m || (w0 > 2 ? 6 : 4)), bead = "";
    if (top.length && top[0][4] === "tendril") {   // the twig itself winds up into the curl: one line, thinner all the way
      var e = line[line.length - 1], k = top[0][3] / 40, turn = top[0][1];
      CURL.pts.slice(1).forEach(function (c) { line.push({ x: e.x + (e.tx * c.x - e.ty * c.y * turn) * k, y: e.y + (e.ty * c.x + e.tx * c.y * turn) * k, t: 1 }); });
      measure(line);
      o.end = 0.3;
      o.run = line[line.length - 1].s - e.s;
      e = line[line.length - 1];
      bead = '<circle cx="' + r1(e.x) + '" cy="' + r1(e.y) + '" r="' + r1(3.6 * k) + '" fill="url(#orn-bead-g)" stroke="#7d5f2a" stroke-width=".35"/>';
      top = [];
    }
    var st = stem(pal, line, o);
    return grow(pal, st, side) + st.art + bead + grow(pal, st, top);
  }

  // ---- the same leaves as pictures for a stylesheet ----
  var SMALL = '<g id="orn-ls"><path fill="#a9bbd1" d="' + UP + '"/><path fill="#40587a" d="' + DOWN + '"/><path fill="none" stroke="#40587a" stroke-width="1.1" stroke-linejoin="round" d="M0 0C6.4-6.6 17.6-9 40-1 25 6.8 8.6 7.8 0 0z"/></g>' +
    '<g id="orn-bs" fill="none" stroke="#40587a" stroke-width=".7" stroke-linejoin="round" stroke-linecap="round"><path fill="#fffdf9" d="M-.2-.4c-5.2-2.6-6.4-9.6-1-17.6C2.4-15.8 6.8-7.4.4-.4z"/><path fill="#a9bbd1" d="M-1.2-18C2.4-15.8 6.8-7.4.4-.4 3-6.4 1-12.4-1.2-18z"/><path stroke="#7d95b5" stroke-width=".6" d="M-2.4-14.8C-4-10.6-3.8-6.4-2-2.4"/><path fill="#5b7ba3" stroke="#223049" d="M0 2c-6.5-.9-6.8-8-4.4-12.8.6 3.4 1.8 5.6 3.4 7C-.8-5.8-.2-7.6.8-9.4c.8 2 1 3.8.8 5.6 1.6-1.2 2.8-3 3.8-5.2C6.4-3.4 4.6 1.4 0 2z"/><path stroke="#d5deea" d="M-4.6-6c0 2.6 1 4.8 2.8 6"/></g>' +
    '<g id="orn-fs"><g fill="#fdf8ef" stroke="#40587a" stroke-width="1.1"><path id="a" d="M0-1C-3-5-9-8-8.4-14c.6-4.4 5-5.4 8-3 2.8-2.8 7.8-1.4 8.4 3.4C8.4-8 3-5 0-1z"/><use href="#a" transform="rotate(72)"/><use href="#a" transform="rotate(144)"/><use href="#a" transform="rotate(216)"/><use href="#a" transform="rotate(288)"/></g><circle r="3.8" fill="#cfae78" stroke="#7d5f2a" stroke-width=".8"/></g>';
  var FOIL = '<linearGradient id="f" gradientUnits="userSpaceOnUse" x2="60" y2="60" spreadMethod="reflect"><stop stop-color="#9c7638"/><stop offset=".22" stop-color="#cfae78"/><stop offset=".42" stop-color="#f6e7c4"/><stop offset=".58" stop-color="#c9a56c"/><stop offset=".8" stop-color="#a07a3e"/><stop offset="1" stop-color="#d9bd8a"/></linearGradient>';
  var BEAD = '<radialGradient id="orn-bead-g" cx=".35" cy=".3" r=".8"><stop stop-color="#fbf0d4"/><stop offset=".45" stop-color="#cfae78"/><stop offset="1" stop-color="#7d5f2a"/></radialGradient>';
  // each picture carries only the shapes and shades it uses: whole kits in every one made the styles 360 KB
  var parts = null;
  function kit(art, got) {
    var out = "";
    if (!parts) {
      parts = {};
      Array.prototype.forEach.call(svg("", 0, 0, "", FOIL + BEAD + DEFS + SMALL).children, function (el) { parts[el.id] = el.outerHTML; });
    }
    (art.match(/#[a-z][\w-]*(?=[")])/g) || []).forEach(function (ref) {
      var id = ref.slice(1);
      if (!parts[id] || got[id]) { return; }
      got[id] = true;
      out += kit(parts[id], got) + parts[id];
    });
    return out;
  }
  function picture(w, h, art) {
    var pic = '<svg xmlns="' + NS + '" width="' + w + '" height="' + h + '"><defs>' + kit(art, {}) + "</defs>" + art + "</svg>";
    return 'url("data:image/svg+xml,' + pic.replace(/"/g, "'").replace(/[%#<>]/g, encodeURIComponent) + '")';
  }

  return {
    NAVY: NAVY, GOLD: GOLD, UP: UP, DOWN: DOWN, DEFS: DEFS, CURL: CURL, r1: r1, fine: fine, smooth: smooth, offset: offset, fill: fill, seeded: seeded, curve: curve, stem: stem,
    use: use, tendril: tendril, grow: grow, svg: svg, sprig: sprig, picture: picture
  };
});
