(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./family-lines.js"));
  } else {
    root.FamilyFolds = factory(root.FamilyLines);
  }
})(typeof self !== "undefined" ? self : this, function (FamilyLines) {
  "use strict";

  // ---------------------------------------------------------------
  // How a tucked-away family opens and closes: the plus by a name,
  // where its card sits (floating, or in the page), and the
  // whole-family view. js/family-tree.js draws the boxes and cards
  // and hands each pair to attachFoldToggle.
  // ---------------------------------------------------------------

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
  // fired on a card (it bubbles) whenever it opens or closes
  var TOGGLE_EVENT = "familytree:toggle";

  function intersectsView(el) {
    var r = el.getBoundingClientRect();
    return r.height > 0 && r.bottom > 0 && r.top < window.innerHeight;
  }
  function overlap(a, b) {
    return a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
  }

  // after an in-page card shuts: its owner's box back on screen and focused,
  // with no animated travel (Safari otherwise leaves the page far down)
  function landOn(node) {
    node.foldQuietUntil = Date.now() + 500;   // not a hover: don't peek it open again
    try { node.focus({ preventScroll: true }); } catch (e) { node.focus(); }
    var r = node.getBoundingClientRect();
    if (r.top >= 8 && r.bottom <= window.innerHeight - 8) { return; }
    window.scrollBy({ top: r.top + r.height / 2 - window.innerHeight / 2, behavior: "instant" });
  }

  // one Escape for every open card; lands on the in-page one being looked at
  function onEscape(e) {
    if (fullMode || e.key !== "Escape") { return; }
    var active = document.activeElement;
    var typing = !!active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName);
    var folds = document.querySelectorAll(".fold"), closing = [], held = null, seen = null;
    for (var i = 0; i < folds.length; i++) {
      var wrap = folds[i];
      if (wrap.hidden || !wrap.foldEscapes || !wrap.foldEscapes()) { continue; }
      if (wrap.foldInPage()) {
        if (wrap.contains(active) || wrap.foldOwner === active) { held = wrap; }
        // off the screen, or someone is typing: shutting it would move the page
        else if (typing || !intersectsView(wrap)) { continue; }
        else if (!seen) { seen = wrap; }
      }
      closing.push(wrap);
    }
    closing.forEach(function (w) { w.foldShut(); });
    if (held || seen) { landOn((held || seen).foldOwner); }
  }
  var escapeWired = false;

  // Where an open card sits: floating just beneath its owner, or in the page.
  // A card too tall for its own side of the tree would cover whatever follows,
  // and a floating card must never sit on another open family
  function canFloat(wrap) { return !!wrap.foldOwner && !fullMode && !wrap.getAttribute("data-keep-open"); }
  function isSunk(wrap) { return wrap.getAttribute("data-inflow") === "1"; }
  function sink(wrap) { wrap.setAttribute("data-inflow", "1"); wrap.style.top = ""; }
  function floatUp(side, wrap) {
    var nb = offsetWithin(wrap.foldOwner, side);
    wrap.removeAttribute("data-inflow");
    wrap.style.top = (nb.y + nb.h + 4) + "px";
  }
  function boxIn(el, side) {
    var o = offsetWithin(el, side);
    return { left: o.x, right: o.x + o.w, top: o.y, bottom: o.y + o.h };
  }
  // does every floating card on this side fit, clear of the other open families?
  function allClear(side) {
    var open = side.querySelectorAll(".fold:not([hidden])");
    for (var i = 0; i < open.length; i++) {
      var a = open[i];
      if (!canFloat(a) || isSunk(a)) { continue; }
      if (a.offsetTop + a.offsetHeight > side.offsetHeight + 1) { return false; }
      var mine = boxIn(a.firstChild, side);
      for (var j = 0; j < open.length; j++) {
        var b = open[j];
        if (b !== a && (overlap(mine, boxIn(b.firstChild, side)) ||
            (b.foldOwner && overlap(mine, boxIn(b.foldOwner, side))))) { return false; }
      }
    }
    return true;
  }
  // place every open card on a side; `opened` has just been asked for. All that
  // may float start in the page, then lift one at a time, each only if the whole
  // side is still clear. One already in the page stays there until it is shut or
  // the window changes width, so nothing jumps up from under a finger
  function settle(side, opened) {
    if (!side || !side.offsetHeight) { return; }
    var open = side.querySelectorAll(".fold:not([hidden])");
    var resized = side.foldWidth !== window.innerWidth;
    side.foldWidth = window.innerWidth;
    var floating = [], asked = [], sunk = [], i;
    for (i = 0; i < open.length; i++) {
      var w = open[i];
      if (!canFloat(w)) {
        if (w.foldOwner) { w.removeAttribute("data-inflow"); w.style.top = ""; }
      } else if (w === opened) { asked.push(w); }
      else if (!isSunk(w)) { floating.push(w); }
      else if (resized) { sunk.push(w); }
    }
    var trying = floating.concat(asked, sunk);
    trying.forEach(sink);
    trying.forEach(function (w) {
      floatUp(side, w);
      if (!allClear(side)) { sink(w); }
    });
    for (i = 0; i < open.length; i++) { if (open[i].foldCaret) { open[i].foldCaret(); } }
  }
  function placeAll(scope) {
    var sides = scope.querySelectorAll(".side");
    for (var i = 0; i < sides.length; i++) { settle(sides[i]); }
  }

  // whose cards are open, and whose box or card holds the focus
  function getOpenState(container) {
    var folds = container.querySelectorAll(".fold"), state = { open: [], focus: null };
    var active = document.activeElement;
    for (var i = 0; i < folds.length; i++) {
      var wrap = folds[i];
      if (!wrap.foldOwner) { continue; }
      var id = wrap.foldOwner.getAttribute("data-person-id");
      // a family that starts open counts, even before its first frame
      if ((!wrap.hidden && wrap.getAttribute("data-pinned") === "1") ||
          (wrap.getAttribute("data-keep-open") && !wrap.foldTouched)) { state.open.push(id); }
      if (active && (wrap.foldOwner === active || wrap.contains(active))) { state.focus = id; }
    }
    return state;
  }

  // put back what getOpenState read, on a freshly drawn tree
  function restoreOpenState(container, state) {
    if (!state) { return; }
    var folds = container.querySelectorAll(".fold"), focusNode = null;
    for (var i = 0; i < folds.length; i++) {
      var wrap = folds[i];
      if (!wrap.foldOwner) { continue; }
      var id = wrap.foldOwner.getAttribute("data-person-id");
      wrap.foldSet(fullMode || state.open.indexOf(id) !== -1);
      if (state.focus === id) { focusNode = wrap.foldOwner; }
    }
    placeAll(container);
    if (focusNode) { try { focusNode.focus({ preventScroll: true }); } catch (e) { focusNode.focus(); } }
  }

  // label: { what: "own family", title: "Arisha's own family" }
  function attachFoldToggle(node, wrap, label) {
    if (!escapeWired) { escapeWired = true; document.addEventListener("keydown", onEscape); }
    foldSeq++;
    wrap.id = wrap.id || ("fold-" + foldSeq);
    node.classList.add("has-fold");
    node.setAttribute("role", "button");
    node.setAttribute("tabindex", "0");
    node.setAttribute("aria-expanded", "false");
    node.setAttribute("aria-controls", wrap.id);
    node.setAttribute("title", label.title);
    var name = node.querySelector(".node-name");
    // .node-name can carry a trailing relation-tag <span> (e.g. "sibling")
    // appended as a sibling DOM node — only the leading text node is the
    // person's own name, so read that instead of the whole textContent
    // (which would wrongly concatenate the tag's text, e.g. "Arishasibling").
    var ownName = name && name.firstChild && name.firstChild.nodeType === 3 ? name.firstChild.nodeValue : (name ? name.textContent : "");
    var keepOpen = !!name && KEEP_OPEN.indexOf(ownName.trim().toLowerCase()) !== -1;
    // the spoken name starts with the words on the box, so voice control can say them
    var tag = name && name.querySelector(".tag");
    node.setAttribute("aria-label", [ownName.trim(), tag ? tag.textContent : "", label.what]
      .filter(Boolean).join(", "));
    if (keepOpen) { wrap.setAttribute("data-keep-open", "1"); }
    if (name) { name.appendChild(svgUse("plus-mark", "0 0 24 24", "#plus-shape", 13)); }

    var card = wrap.firstChild;
    var caret = makeEl("span", "fold-caret");
    caret.setAttribute("aria-hidden", "true");
    card.appendChild(caret);
    // shown by CSS only on a card that sits in the page
    var closeBtn = makeEl("button", "fold-close", "Close this family");
    closeBtn.type = "button";
    closeBtn.addEventListener("click", function () { setOpen(false); landOn(node); });
    card.appendChild(closeBtn);

    function isInFlow() { return isSunk(wrap); }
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
    function announce(open) {
      wrap.dispatchEvent(new CustomEvent(TOGGLE_EVENT, {
        bubbles: true, detail: { id: node.getAttribute("data-person-id"), open: open }
      }));
    }
    function setOpen(open, pinned) {
      cancelClose();
      wrap.foldTouched = true;
      var changed = wrap.hidden === open;
      wrap.hidden = !open;
      node.setAttribute("aria-expanded", open ? "true" : "false");
      var side = wrap.parentNode;
      if (!open) {
        wrap.removeAttribute("data-pinned");
        settle(side);
        if (changed) { announce(false); }
        return;
      }
      if (pinned) { wrap.setAttribute("data-pinned", "1"); } else { wrap.removeAttribute("data-pinned"); }
      if (!pinned && canFloat(wrap)) {
        // a hover peek floats or does not happen: nothing else moves, nothing is said
        floatUp(side, wrap);
        if (!allClear(side)) {
          wrap.hidden = true;
          node.setAttribute("aria-expanded", "false");
          return;
        }
      } else {
        settle(side, changed ? wrap : null);
      }
      if (changed) { announce(true); }
      afterPaint(function () {
        if (!wrap.getAttribute("data-bloomed")) { wrap.setAttribute("data-bloomed", "1"); bloom(); }
        FamilyLines.drawAll(wrap);
        placeCaret();
      });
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
      if (!wrap.hidden || node.foldQuietUntil > Date.now()) { return; }
      setOpen(true, false);   // only ever a floating card: it never shoves the page about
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
    wrap.foldOwner = node;
    wrap.foldEscapes = function () { return !(keepOpen && isPinned()); };
    wrap.foldInPage = function () { return keepOpen || isInFlow(); };
    wrap.foldShut = function () { setOpen(false); };
    wrap.foldSet = function (open) {
      wrap.foldTouched = true;
      if (open) { setOpen(true, true); } else if (!wrap.hidden) { setOpen(false); }
    };
    wrap.foldOpen = function () { setOpen(true, true); };
    wrap.foldClose = function () { if (keepOpen) { setOpen(true, true); } else { setOpen(false); } };
    wrap.foldTouched = false;
    if (keepOpen) { afterPaint(function () { if (!wrap.foldTouched) { setOpen(true, true); } }); }
    wrap.foldCaret = placeCaret;
  }

  function setFullMode(on) { fullMode = !!on; }

  return {
    TOGGLE_EVENT: TOGGLE_EVENT,
    attachFoldToggle: attachFoldToggle,
    placeAll: placeAll,
    getOpenState: getOpenState,
    restoreOpenState: restoreOpenState,
    setFullMode: setFullMode,
    makeEl: makeEl,
    svgUse: svgUse,
    afterPaint: afterPaint
  };
});
