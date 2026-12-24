(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./family-plan.js"), require("./family-lines.js"));
  } else {
    root.FamilyTree = factory(root.FamilyPlan, root.FamilyLines);
  }
})(typeof self !== "undefined" ? self : this, function (FamilyPlan, FamilyLines) {
  "use strict";

  // ---------------------------------------------------------------
  // Renders the live database as one drawn family tree with the
  // couple large at its heart. Every family is a "unit": the couple
  // side by side joined by a marriage line, a spine dropping to a bar
  // across their children, a tick to each child — drawn by
  // js/family-lines.js from the laid-out DOM. The main picture holds
  // the two immediate families; everyone beyond lives behind a small
  // gold plus: a married sibling unfolds their own unit, a parent
  // unfolds the branch of their brothers & sisters — themselves
  // highlighted among them, each sibling with spouse and children.
  // Pure planning lives in js/family-plan.js (node-tested).
  // ---------------------------------------------------------------

  var TINTS = { saif: "t1", rumaisah: "t2" };
  var SIDE_LABELS = { saif: "Saif's side", rumaisah: "Rumaisah's side" };
  var SIDE_TAGS = { saif: "groom", rumaisah: "bride" };

  function makeEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) { el.className = className; }
    if (text != null) { el.textContent = text; }
    return el;
  }

  // size is a safety net: an explicit width/height attribute keeps the
  // glyph sane even if the page's CSS hasn't caught up (stale cache)
  function svgUse(className, viewBox, href, size) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", className);
    svg.setAttribute("viewBox", viewBox);
    svg.setAttribute("fill", "currentColor");
    svg.setAttribute("aria-hidden", "true");
    if (size) { svg.setAttribute("width", size); svg.setAttribute("height", size); }
    var use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", href);
    svg.appendChild(use);
    return svg;
  }

  function kidStar() {
    return svgUse("kid-star", "0 0 24 24", "#star-shape", 10);
  }

  // one person: a bordered box carrying their name (+ little-one star,
  // groom/bride tag, or their kinship label — everyone beyond the
  // immediate family wears one). big = a parent's box; isAnchor = the
  // person whose branch this fold belongs to, ringed in gold.
  function buildNode(person, crown, big, isAnchor) {
    var node = makeEl("div", (big ? "p-node" : "k-node") + " " + (TINTS[person.side] || "t1") + (isAnchor ? " is-anchor" : ""));
    // a long name shrinks rather than breaking mid-word (RUMAISA / H)
    var longest = String(person.name || "").split(/\s+/).reduce(function (m, w) { return Math.max(m, w.length); }, 0);
    var name = makeEl("p", "node-name" + (longest >= 10 ? " is-long" : ""), person.name);
    if (person.is_kid) { name.appendChild(kidStar()); }
    if (crown && (person.id === crown.a.id || person.id === crown.b.id)) {
      name.appendChild(makeEl("span", "tag", SIDE_TAGS[person.side] || ""));
    } else if (person.relation) {
      name.appendChild(makeEl("span", "tag tag-rel", person.relation));
    }
    node.appendChild(name);
    return node;
  }

  // the couple, always the tree's centre: two boxes joined by a marriage
  // line, larger and gold-bordered to stand apart from everyone else
  function buildCoupleNode(a, b) {
    var wrap = makeEl("div", "couple-node rv");
    var pa = makeEl("div", "cn-person " + (TINTS[a.side] || "t1"));
    pa.appendChild(makeEl("p", "cn-name", a.name));
    var pb = makeEl("div", "cn-person " + (TINTS[b.side] || "t1"));
    pb.appendChild(makeEl("p", "cn-name", b.name));
    wrap.appendChild(pa);
    wrap.appendChild(svgUse("cn-heart", "0 0 24 24", "#heart-shape", 18));
    wrap.appendChild(pb);
    return wrap;
  }

  // the couple's box splits into two square branches, one to each
  // family — a plain right-angle T, matching the tree's own connectors
  function buildFlowLink() {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "flow-link rv-draw");
    svg.setAttribute("viewBox", "0 0 120 56");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    // left leg = Saif's side, right leg = Rumaisah's: each takes that side's colour
    [
      { d: "M60 2 L60 22 L12 22 L12 54", side: "saif" },
      { d: "M60 2 L60 22 L108 22 L108 54", side: "rumaisah" }
    ].forEach(function (leg) {
      var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", leg.d);
      path.setAttribute("class", "leg-" + leg.side);
      path.setAttribute("pathLength", "100");
      svg.appendChild(path);
    });
    return svg;
  }

  function coupleCaption(members) {
    return members.map(function (m) { return m.name; }).join(" & ");
  }

  function afterPaint(fn) {
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(function () { requestAnimationFrame(fn); });
    } else {
      fn();
    }
  }

  // layout position of el within ancestor (transform-immune)
  function offsetWithin(el, ancestor) {
    var x = 0, y = 0, n = el;
    while (n && n !== ancestor) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight };
  }

  var foldSeq = 0;
  // "see the whole family": every fold opens inline and the popover
  // behaviours (hover-close, tap-away, Escape) stand down
  var fullMode = false;

  // A small gold plus by someone's name that unfolds a tucked-away
  // card just beneath their row. A mouse hover peeks (it folds away
  // again when the cursor moves on); a tap, click or Enter pins it
  // open until the next tap. Touch devices skip the hover peek
  // entirely — iOS cancels the tap's click when a hover handler
  // mutates the page, which would leave the fold unpinned.
  // A little caret on the card points back at its owner.
  // families that stay unfolded from the start — a tap on the owner
  // still folds them away, but tapping elsewhere or Escape won't
  var KEEP_OPEN = ["arisha", "tayyibah"];

  function attachFoldToggle(node, wrap, label) {
    foldSeq++;
    wrap.id = wrap.id || ("fold-" + foldSeq);
    node.classList.add("has-fold");
    node.setAttribute("role", "button");
    node.setAttribute("tabindex", "0");
    node.setAttribute("aria-expanded", "false");
    node.setAttribute("aria-controls", wrap.id);
    node.setAttribute("aria-label", label);
    node.setAttribute("title", label);
    var name = node.querySelector(".node-name");
    // .node-name can carry a trailing relation-tag <span> (e.g. "sibling")
    // appended as a sibling DOM node — only the leading text node is the
    // person's own name, so read that instead of the whole textContent
    // (which would wrongly concatenate the tag's text, e.g. "Arishasibling").
    var ownName = name && name.firstChild && name.firstChild.nodeType === 3 ? name.firstChild.nodeValue : (name ? name.textContent : "");
    var keepOpen = !!name && KEEP_OPEN.indexOf(ownName.trim().toLowerCase()) !== -1;
    if (keepOpen) { wrap.setAttribute("data-keep-open", "1"); }
    if (name) { name.appendChild(svgUse("plus-mark", "0 0 24 24", "#plus-shape", 13)); }

    var card = wrap.firstChild;
    var caret = makeEl("span", "fold-caret");
    caret.setAttribute("aria-hidden", "true");
    card.appendChild(caret);

    // the popover hangs just beneath its owner, wherever they sit. A family
    // too tall to float inside its own side of the tree would cover whatever
    // follows (the other side, the buttons, the blessings), so it takes its
    // place in the page instead, pushing the rest down
    function isInFlow() { return wrap.getAttribute("data-inflow") === "1"; }
    function placeFold() {
      if (fullMode || keepOpen) { wrap.removeAttribute("data-inflow"); wrap.style.top = ""; return; }
      var side = wrap.parentNode;
      if (!side || !wrap.offsetHeight) { return; }
      var nb = offsetWithin(node, side);
      var top = nb.y + nb.h + 4;
      // measured without leaving the flow and back, which could jolt the scroll
      var margins = parseFloat(window.getComputedStyle(wrap).marginTop) || 0;
      var sideHeight = side.offsetHeight - (isInFlow() ? wrap.offsetHeight + margins : 0);
      if (top + wrap.offsetHeight + margins > sideHeight + 1) {
        wrap.setAttribute("data-inflow", "1");
        wrap.style.top = "";
      } else {
        wrap.removeAttribute("data-inflow");
        wrap.style.top = top + "px";
      }
    }
    // an in-page card opens below the whole chart, often off the screen:
    // if so, bring its start up so the tap visibly did something
    function showInFlow() {
      var top = wrap.getBoundingClientRect().top;
      if (top <= window.innerHeight * 0.6) { return; }
      var by = top - 12;
      var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollBy({ top: by, behavior: calm ? "auto" : "smooth" });
    }
    function placeCaret() {
      var nr = node.getBoundingClientRect();
      var cr = card.getBoundingClientRect();
      if (!cr.width) { return; }
      var x = nr.left + nr.width / 2 - cr.left;
      x = Math.max(16, Math.min(cr.width - 16, x));
      card.style.setProperty("--caret-x", x + "px");
    }
    function bloom() {
      var parts = wrap.querySelectorAll(".rv, .rv-draw");
      for (var i = 0; i < parts.length; i++) {
        parts[i].style.transitionDelay = Math.min(i * 70, 400) + "ms";
        parts[i].classList.add("in");
      }
    }

    var closeTimer = null;
    function cancelClose() {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    }
    function setOpen(open, pinned) {
      cancelClose();
      wrap.hidden = !open;
      node.setAttribute("aria-expanded", open ? "true" : "false");
      if (!open) { wrap.removeAttribute("data-pinned"); replaceOthers(); return; }
      if (pinned) { wrap.setAttribute("data-pinned", "1"); } else { wrap.removeAttribute("data-pinned"); }
      placeFold();
      replaceOthers();
      afterPaint(function () {
        if (!wrap.getAttribute("data-bloomed")) { wrap.setAttribute("data-bloomed", "1"); bloom(); }
        FamilyLines.drawAll(wrap);
        placeCaret();
      });
    }
    // opening or closing one card changes how much room its neighbours have
    function replaceOthers() {
      var side = wrap.parentNode;
      var others = side ? side.querySelectorAll(".fold") : [];
      for (var i = 0; i < others.length; i++) {
        if (others[i] !== wrap && others[i].foldPlace) { others[i].foldPlace(); }
      }
    }
    function isPinned() { return wrap.getAttribute("data-pinned") === "1"; }
    function scheduleClose() {
      if (fullMode || wrap.hidden || isPinned()) { return; }
      cancelClose();
      closeTimer = setTimeout(function () { setOpen(false); }, 380);
    }
    function activate() {
      if (!wrap.hidden && isPinned()) { setOpen(false); return; }
      setOpen(true, true);
      if (isInFlow()) { afterPaint(showInFlow); }
    }

    node.addEventListener("click", activate);
    node.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        activate();
      }
    });

    var hasPE = typeof window !== "undefined" && "PointerEvent" in window;
    var enterEv = hasPE ? "pointerenter" : "mouseenter";
    var leaveEv = hasPE ? "pointerleave" : "mouseleave";
    function mouseOnly(fn) {
      return function (e) {
        if (hasPE && e.pointerType !== "mouse") { return; }
        fn();
      };
    }
    node.addEventListener(enterEv, mouseOnly(function () {
      cancelClose();
      if (!wrap.hidden) { return; }
      setOpen(true, false);
      // hover only peeks at a floating card: it must not shove the page about
      if (isInFlow()) { setOpen(false); }
    }));
    node.addEventListener(leaveEv, mouseOnly(scheduleClose));
    wrap.addEventListener(enterEv, mouseOnly(cancelClose));
    wrap.addEventListener(leaveEv, mouseOnly(scheduleClose));

    var downEv = hasPE ? "pointerdown" : "mousedown";
    document.addEventListener(downEv, function (e) {
      if (fullMode || wrap.hidden || ((keepOpen || isInFlow()) && isPinned())) { return; }
      if (node.contains(e.target) || wrap.contains(e.target)) { return; }
      setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (!fullMode && e.key === "Escape" && !wrap.hidden && !(keepOpen && isPinned())) { setOpen(false); }
    });
    wrap.foldOpen = function () { setOpen(true, true); };
    wrap.foldClose = function () { if (keepOpen) { setOpen(true, true); } else { setOpen(false); } };
    if (keepOpen) { afterPaint(function () { setOpen(true, true); }); }
    wrap.foldPlace = function () { if (!wrap.hidden) { placeFold(); placeCaret(); } };
  }

  function renderSide(sideEl, sidePeople, graph, crown, captionText) {
    var crownPersonId = null;
    if (crown) {
      crownPersonId = sidePeople.some(function (p) { return p.id === crown.a.id; }) ? crown.a.id
        : sidePeople.some(function (p) { return p.id === crown.b.id; }) ? crown.b.id : null;
    }
    var plan = FamilyPlan.planSide(sidePeople, graph, crownPersonId);
    var sideIds = {};
    sidePeople.forEach(function (p) { sideIds[p.id] = true; });

    function spouseOnSide(id) { var s = graph.spouseOf[id]; return (s != null && sideIds[s]) ? s : null; }
    function childrenOnSide(id) {
      return graph.childrenOf[id].filter(function (cid) { return sideIds[cid]; }).sort(plan.byOrder);
    }
    function familyOf(personId) {
      var spouseId = spouseOnSide(personId);
      var kidIds = childrenOnSide(personId).slice();
      if (spouseId) {
        childrenOnSide(spouseId).forEach(function (cid) {
          if (kidIds.indexOf(cid) === -1) { kidIds.push(cid); }
        });
        kidIds.sort(plan.byOrder);
      }
      return { spouseId: spouseId, kidIds: kidIds };
    }

    // A family unit: the couple (blood relative first), then their
    // children beneath — a child with their own family becomes a
    // nested unit, so the branches keep going.
    // opts.foldKids: in the main picture a married child gets a plus
    // and a popover instead of an inline subtree (collected in opts.folds)
    var onPath = {};   // people on the way down: a loop in the data must never recurse into them
    function buildUnit(members, kidIds, opts) {
      opts = opts || {};
      members.forEach(function (m) { onPath[m.id] = (onPath[m.id] || 0) + 1; });
      var fu = makeEl("div", "fu" + (opts.wrap ? " fu-wrap" : "") + (opts.dup ? " tw-dup" : ""));
      var couple = makeEl("div", "fu-couple");
      members.forEach(function (m) {
        couple.appendChild(buildNode(m, crown, !!opts.big, m.id === opts.anchorId));
      });
      fu.appendChild(couple);
      if (opts.caption) { fu.appendChild(makeEl("p", "fu-cap", opts.caption)); }
      if (!kidIds.length) { members.forEach(function (m) { onPath[m.id]--; }); return fu; }
      var kids = makeEl("div", "fu-kids");
      kidIds.forEach(function (cid) {
        if (onPath[cid]) { return; }   // loop in the data: already drawn above
        var child = graph.byId[cid];
        var f = familyOf(cid);
        var hasFamily = f.spouseId || f.kidIds.length;
        if (hasFamily && opts.foldKids) {
          var node = buildNode(child, crown, false, false);
          kids.appendChild(node);
          var fold = buildMiniFold(cid, f);
          opts.folds.push({ node: node, fold: fold, label: child.name + "'s own family" });
        } else if (hasFamily) {
          var cm = [child];
          if (f.spouseId) { cm.push(graph.byId[f.spouseId]); }
          kids.appendChild(buildUnit(cm, f.kidIds, { depth: (opts.depth || 0) + 1, dup: opts.dup }));
        } else {
          kids.appendChild(buildNode(child, crown, false, false));
        }
      });
      fu.appendChild(kids);
      members.forEach(function (m) { onPath[m.id]--; });
      return fu;
    }

    function foldShell(kind) {
      var wrap = makeEl("div", "fold " + kind);
      wrap.hidden = true;
      var card = makeEl("div", "fold-card rv");
      wrap.appendChild(card);
      return { wrap: wrap, card: card };
    }
    function chartIn(card) {
      var scroll = makeEl("div", "chart-scroll");
      var chart = makeEl("div", "chart");
      scroll.appendChild(chart);
      card.appendChild(scroll);
      return chart;
    }

    // a married sibling's own family, with them highlighted
    function buildMiniFold(personId, f) {
      var shell = foldShell("fold-mini");
      var members = [graph.byId[personId]];
      if (f.spouseId) { members.push(graph.byId[f.spouseId]); }
      chartIn(shell.card).appendChild(buildUnit(members, f.kidIds, { anchorId: personId }));
      return shell.wrap;
    }

    // a parent's brothers & sisters as one branch: an unnamed root
    // above, the siblings on one bar (the parent highlighted among
    // them), each married sibling with spouse and children beneath
    function buildSiblingFold(anchor, boughs) {
      var shell = foldShell("fold-twigs");
      shell.card.appendChild(makeEl("p", "tw-title", anchor.name + "'s brothers & sisters"));
      var chart = chartIn(shell.card);
      var rootUnit = makeEl("div", "fu fu-root");
      var couple = makeEl("div", "fu-couple");
      var dotEl = makeEl("span", "fu-rootdot");
      dotEl.setAttribute("aria-hidden", "true");
      couple.appendChild(dotEl);
      rootUnit.appendChild(couple);
      var kids = makeEl("div", "fu-kids");

      var entries = [{ id: anchor.id, self: true }];
      boughs.forEach(function (b) { entries.push({ id: b.members[0].id, bough: b }); });
      entries.sort(function (p, q) { return plan.byOrder(p.id, q.id); });
      var xrefs = [];
      entries.forEach(function (e) {
        if (e.self) {
          kids.appendChild(buildNode(anchor, crown, false, true));
          return;
        }
        // this parent's own sibling leads the couple; a cross-married household
        // is a full member of BOTH folds, so it is never dimmed — just cross-noted
        var members = FamilyPlan.orderForAnchor(graph, e.bough.members, anchor.id);
        kids.appendChild(buildUnit(members, plan.childrenOfHousehold(members), {}));
        (e.bough.anchors || []).forEach(function (other) {
          if (other.id !== anchor.id) { xrefs.push(coupleCaption(members) + " — also under " + other.name + "'s brothers & sisters"); }
        });
      });
      rootUnit.appendChild(kids);
      chart.appendChild(rootUnit);
      xrefs.forEach(function (t) { shell.card.appendChild(makeEl("p", "tw-xref", t)); });
      return shell.wrap;
    }

    var memberNodes = {};
    var folds = [];

    // the main picture: parents with the couple's brothers & sisters
    if (plan.primary) {
      var chart = makeEl("div", "chart chart-main rv");
      var unit = buildUnit(plan.primary, plan.childrenOfHousehold(plan.primary), {
        big: true, wrap: true, caption: captionText, foldKids: true, folds: folds
      });
      var pnodes = unit.querySelectorAll(":scope > .fu-couple > .p-node");
      plan.primary.forEach(function (m, i) { if (pnodes[i]) { memberNodes[m.id] = pnodes[i]; } });
      chart.appendChild(unit);
      sideEl.appendChild(chart);
    }
    plan.extras.forEach(function (members) {
      var extraChart = makeEl("div", "chart chart-main rv");
      extraChart.appendChild(buildUnit(members, plan.childrenOfHousehold(members), { big: true, wrap: true, foldKids: true, folds: folds }));
      sideEl.appendChild(extraChart);
    });
    folds.forEach(function (f) {
      sideEl.appendChild(f.fold);
      attachFoldToggle(f.node, f.fold, f.label);
    });

    // each parent with sibling households gets their own branch fold;
    // a cross-married household belongs to both parents' branches
    if (plan.boughs.length) {
      var groups = [];
      var groupByAnchor = {};
      plan.boughs.forEach(function (bough) {
        (bough.anchors || [bough.anchor]).forEach(function (anchor) {
          var g = groupByAnchor[anchor.id];
          if (!g) {
            g = { anchor: anchor, boughs: [] };
            groupByAnchor[anchor.id] = g;
            groups.push(g);
          }
          g.boughs.push(bough);
        });
      });
      groups.forEach(function (g) {
        var twigs = buildSiblingFold(g.anchor, g.boughs);
        var anchorNode = memberNodes[g.anchor.id];
        sideEl.appendChild(twigs);
        if (anchorNode) {
          attachFoldToggle(anchorNode, twigs, g.anchor.name + "'s brothers & sisters");
        } else {
          twigs.hidden = false; // never strand them unreachable
          twigs.setAttribute("data-inflow", "1");
        }
      });
    }

    if (plan.loners.length) {
      sideEl.appendChild(makeEl("p", "fu-cap loners-cap rv", "family & friends"));
      var lonersRow = makeEl("div", "kids-row rv");
      plan.loners.forEach(function (p) { lonersRow.appendChild(buildNode(p, crown, false, false)); });
      sideEl.appendChild(lonersRow);
    }
  }

  var resizeTimer = null;

  function redraw(container) {
    FamilyLines.drawAll(container);
    var folds = container.querySelectorAll(".fold");
    for (var i = 0; i < folds.length; i++) { if (folds[i].foldPlace) { folds[i].foldPlace(); } }
  }

  function render(container, data, options) {
    options = options || {};
    var captions = options.captions || {};
    container.textContent = "";

    if (!data.people.length) {
      container.appendChild(makeEl("p", "status", "the tree is just getting started…"));
      return;
    }

    var graph = FamilyPlan.buildGraph(data.people, data.relationships);
    var crown = FamilyPlan.findCrownCouple(data.relationships, graph.byId);

    if (crown) {
      container.appendChild(buildCoupleNode(crown.a, crown.b));
      container.appendChild(buildFlowLink());
    }

    var sides = makeEl("div", "sides");
    ["saif", "rumaisah"].forEach(function (sideKey) {
      var sidePeople = data.people.filter(function (p) { return p.side === sideKey; });
      if (!sidePeople.length) { return; }
      var sideEl = makeEl("div", "side side-" + sideKey);
      sideEl.appendChild(makeEl("h3", "side-label rv", SIDE_LABELS[sideKey] || sideKey));
      renderSide(sideEl, sidePeople, graph, crown, captions[sideKey]);
      sides.appendChild(sideEl);
    });
    container.appendChild(sides);

    FamilyLines.drawAll(container);
    // web fonts change name widths — redraw once they land, and on resize
    if (typeof document !== "undefined" && document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { redraw(container); });
    }
    if (typeof window !== "undefined" && window.addEventListener) {
      window.addEventListener("resize", function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () { redraw(container); }, 120);
      });
    }

    if (typeof options.onRendered === "function") { options.onRendered(container); }
  }

  // the whole family at once — every fold unfolded into the picture,
  // the couple still at its heart
  function setFullView(container, on) {
    fullMode = !!on;
    if (container.classList) {
      if (fullMode) { container.classList.add("tree-full"); } else { container.classList.remove("tree-full"); }
    }
    var folds = container.querySelectorAll(".fold");
    for (var i = 0; i < folds.length; i++) {
      if (fullMode && folds[i].foldOpen) { folds[i].foldOpen(); }
      else if (!fullMode && folds[i].foldClose) { folds[i].foldClose(); }
    }
    afterPaint(function () { redraw(container); });
  }

  return {
    render: render,
    redraw: redraw,
    setFullView: setFullView,
    buildGraph: FamilyPlan.buildGraph,
    findCrownCouple: FamilyPlan.findCrownCouple,
    planSide: FamilyPlan.planSide
  };
});
