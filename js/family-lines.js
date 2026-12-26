(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.FamilyLines = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // note: lines

  var NS = "http://www.w3.org/2000/svg";
  var BAR_GAP = 14;   // px between the children's bar and their boxes
  var GUTTER_GAP = 8; // px between a margin trunk and the row it passes

  function box(el, chart) {
    var x = 0, y = 0, n = el;
    while (n && n !== chart) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight, cx: x + el.offsetWidth / 2 };
  }

  function children(el, selector) {
    var out = [];
    for (var i = 0; i < el.children.length; i++) {
      var c = el.children[i];
      if (!selector || c.matches(selector)) { out.push(c); }
    }
    return out;
  }

  // note: anchor-box
  function anchorBox(el) {
    if (el.classList.contains("fu")) {
      var couple = children(el, ".fu-couple")[0];
      return couple ? children(couple, ".k-node, .p-node")[0] : null;
    }
    return el;
  }

  function path(d, cls) {
    var p = document.createElementNS(NS, "path");
    p.setAttribute("d", d);
    if (cls) { p.setAttribute("class", cls); }
    return p;
  }
  function dot(x, y) {
    var c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", x); c.setAttribute("cy", y); c.setAttribute("r", 2.6);
    c.setAttribute("class", "ln-dot");
    return c;
  }

  function coupleGeometry(couple, nodes, rootDot, chart) {
    if (nodes.length === 2) {
      var a = box(nodes[0], chart);
      var b = box(nodes[1], chart);
      return { a: a, b: b, x: (a.x + a.w + b.x) / 2, y: a.y + a.h / 2 };
    }
    if (nodes.length === 1) {
      var s = box(nodes[0], chart);
      return { x: s.cx, y: s.y + s.h };              // below the box
    }
    if (rootDot) {
      var r = box(rootDot, chart);
      return { x: r.cx, y: r.y + r.h };
    }
    return null;
  }

  function nudge(el, dx) {
    if (!el) { return; }
    var cur = parseFloat(el.style.left) || 0;
    el.style.position = "relative";
    el.style.left = (cur + dx) + "px";
  }

  // note: nearest-gap
  function nearestGap(row, x) {
    var b = (row.boxes || []).slice().sort(function (p, q) { return p.x - q.x; });
    var best = null, bestD = Infinity;
    for (var i = 1; i < b.length; i++) {
      var left = b[i - 1].x + b[i - 1].w, right = b[i].x;
      if (right - left >= 4) {
        var gx = (left + right) / 2, d = Math.abs(gx - x);
        if (d < bestD) { bestD = d; best = gx; }
      }
    }
    return best;
  }

  // note: routes
  function routeRows(rows, startX, startY) {
    var out = [], dotAt = null, trunkX = startX, prevBarY = startY;
    rows.forEach(function (row, idx) {
      var barY = row.top - BAR_GAP;
      var minX = Math.min.apply(null, row.xs.concat([trunkX]));
      var maxX = Math.max.apply(null, row.xs.concat([trunkX]));
      // where the trunk leaves this row for the next one
      var nextTrunk = null;
      if (idx < rows.length - 1) {
        nextTrunk = nearestGap(row, trunkX);
        if (nextTrunk === null) { nextTrunk = Math.max(3, row.lx - GUTTER_GAP); }
        minX = Math.min(minX, nextTrunk);
        maxX = Math.max(maxX, nextTrunk);
      }
      out.push({ cls: "ln-spine", d: "M" + trunkX + " " + prevBarY + " L" + trunkX + " " + barY });
      // note: sway
      if (idx && row.xs.length === 1 && nextTrunk === null && maxX - minX > 0.5 && maxX - minX < 7) {
        var x = row.xs[0];
        out.push({ cls: "ln-tick", d: "M" + trunkX + " " + barY + " M" + x + " " + row.top +
          " C" + x + " " + (barY + 8) + " " + trunkX + " " + (barY + 9) + " " + trunkX + " " + (barY + 4) + " L" + trunkX + " " + barY });
        prevBarY = barY;
        return;
      }
      if (maxX - minX > 0.5) {
        out.push({ cls: "ln-bar", d: "M" + minX + " " + barY + " L" + maxX + " " + barY });
      }
      row.xs.forEach(function (x) {
        out.push({ cls: "ln-tick", d: "M" + x + " " + barY + " L" + x + " " + row.top });
      });
      if (idx === 0) { dotAt = { x: startX, y: barY }; }
      prevBarY = barY;
      if (nextTrunk !== null) { trunkX = nextTrunk; }
    });
    return { paths: out, dot: dotAt };
  }

  function drawUnit(fu, chart, svg) {
    var couple = children(fu, ".fu-couple")[0];
    var kidsEl = children(fu, ".fu-kids")[0];
    if (!couple) { return; }
    var nodes = children(couple, ".k-node, .p-node");
    var rootDot = children(couple, ".fu-rootdot")[0];
    var g = coupleGeometry(couple, nodes, rootDot, chart);
    if (!g) { return; }

    var kids = kidsEl ? children(kidsEl, ".k-node, .fu") : [];
    // note: rows
    var rows = [];
    kids.forEach(function (k) {
      if (!k.offsetWidth) { return; }   // folded away (e.g. a family shown elsewhere)
      var ab = anchorBox(k);
      if (!ab) { return; }
      var bb = box(ab, chart);
      var full = k === ab ? bb : box(k, chart);
      var top = Math.round(bb.y);
      var row = null;
      for (var i = 0; i < rows.length; i++) { if (Math.abs(rows[i].top - top) < 6) { row = rows[i]; break; } }
      if (!row) { row = { top: top, xs: [], lx: full.x, boxes: [] }; rows.push(row); }
      row.xs.push(bb.cx);
      row.boxes.push({ x: full.x, w: full.w });
      if (full.x < row.lx) { row.lx = full.x; }
    });
    rows.sort(function (p, q) { return p.top - q.top; });

    // the couple sits exactly over the middle of their children's bar
    if (rows.length) {
      var first = rows[0];
      var barMid = (Math.min.apply(null, first.xs) + Math.max.apply(null, first.xs)) / 2;
      // ...but never pushed outside its own family's width
      var dx = Math.max(-couple.offsetLeft,
        Math.min(barMid - g.x, fu.offsetWidth - couple.offsetLeft - couple.offsetWidth));
      if (Math.abs(dx) > 0.5) {
        nudge(couple, dx);
        nudge(children(fu, ".fu-cap")[0], dx);
        g = coupleGeometry(couple, nodes, rootDot, chart);
      }
    }

    if (g.a && g.b) {
      // marriage line between the two seals
      svg.appendChild(path("M" + (g.a.x + g.a.w) + " " + g.y + " L" + g.b.x + " " + g.y, "ln-marriage"));
    }
    if (!rows.length) { return; }

    var plan = routeRows(rows, g.x, g.y);
    plan.paths.forEach(function (p) { svg.appendChild(path(p.d, p.cls)); });
    if (plan.dot) { svg.appendChild(dot(plan.dot.x, plan.dot.y)); }
  }

  function draw(chart) {
    if (!chart || !chart.offsetWidth) { return; }
    var svg = chart.querySelector(":scope > svg.lines");
    if (!svg) {
      svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", "lines");
      svg.setAttribute("aria-hidden", "true");
      chart.insertBefore(svg, chart.firstChild);
    }
    while (svg.firstChild) { svg.removeChild(svg.firstChild); }
    // note: old-nudges
    var nudged = chart.querySelectorAll(".fu-couple, .fu-cap");
    for (var n = 0; n < nudged.length; n++) { nudged[n].style.left = ""; }
    // note: shrink-first
    svg.setAttribute("width", 0);
    svg.setAttribute("height", 0);
    // note: safari-width
    svg.style.display = "none";
    var w = chart.scrollWidth, h = chart.scrollHeight;
    svg.setAttribute("width", w);
    svg.setAttribute("height", h);
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    svg.style.display = "";
    // note: deepest-first
    var units = chart.querySelectorAll(".fu");
    for (var i = units.length - 1; i >= 0; i--) {
      if (units[i].offsetWidth) { drawUnit(units[i], chart, svg); }
    }
    if (art()) { art().chart(chart, svg); }
  }

  // the leaves and flowers (js/family-art.js) arrive with the tree; without them the lines still stand
  function art() { return typeof self !== "undefined" && self.FamilyArt; }

  function drawAll(scope) {
    var charts = scope.querySelectorAll(".chart");
    for (var i = 0; i < charts.length; i++) { draw(charts[i]); }
  }

  // note: two-legs
  function drawFlow(scope) {
    var svg = scope.querySelector("svg.flow-link");
    var cols = scope.querySelectorAll(".side");
    if (!svg || !cols.length || !cols[0].offsetWidth) { return; }
    var stacked = cols.length < 2 ||
      cols[1].getBoundingClientRect().top >= cols[0].getBoundingClientRect().bottom - 1;
    svg.classList.toggle("is-stem", stacked);
    // a stem is squat: its box no longer keeps the drawing's proportions
    var frame = svg.getBoundingClientRect();
    var sx = frame.width / 120, sy = frame.height / 56;
    if (!sx || !sy) { return; }
    var legs = [svg.querySelector(".leg-saif"), svg.querySelector(".leg-rumaisah")];
    legs.forEach(function (leg, i) {
      var col = scope.querySelector(i ? ".side-rumaisah" : ".side-saif");
      if (stacked) { col = i ? null : cols[0]; }
      leg.style.display = col ? "" : "none";
      if (!col) { return; }
      var r = col.getBoundingClientRect();
      var heading = col.querySelector(".side-label");
      // offsetTop, not the heading's rect: it may still be growing in
      var x = stacked ? 60 : (r.left + r.width / 2 - frame.left) / sx;
      var y = (r.top + (heading ? heading.offsetTop : 0) - 8 - frame.top) / sy;
      leg.setAttribute("d", stacked ? "M60 2 L60 " + y : "M60 2 L60 22 L" + x + " 22 L" + x + " " + y);
    });
    if (art()) { art().trunk(scope); }
  }

  return { drawFlow: drawFlow, draw: draw, drawAll: drawAll, routeRows: routeRows, nearestGap: nearestGap };
});
