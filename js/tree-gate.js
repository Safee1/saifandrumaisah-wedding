// note: way-in
(function () {
  var container = document.getElementById("treeContainer");
  var calm = function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; };
  var legend = document.querySelector(".legend");
  var actions = document.querySelector(".tree-actions");
  var unlockBtn = document.getElementById("unlockFamily");
  var hint = document.getElementById("treeHint");
  var toggle = document.getElementById("viewToggle");
  var loading = false;
  var codeBox = document.getElementById("familyCode");
  var codeOpen = document.getElementById("familyCodeOpen");
  var codeForm = document.getElementById("familyCodeForm");
  var codeInput = document.getElementById("familyCodeInput");
  var codeGo = document.getElementById("familyCodeGo");
  var codeStatus = document.getElementById("familyCodeStatus");
  var full = false, wired = false;

  // note: any-shut
  function familiesClosed() {
    var shut = container.querySelectorAll('.has-fold[aria-expanded="false"]');
    for (var i = 0; i < shut.length; i++) {
      var fold = document.getElementById(shut[i].getAttribute("aria-controls"));
      if (!(fold && fold.getAttribute("data-keep-open") && !fold.foldTouched)) { return true; }
    }
    return false;
  }
  // note: controls
  function syncControls(keepStill) {
    var closed = familiesClosed();
    var sides = container.querySelector(".sides");
    // side by side, the whole-family view changes the layout even with all open
    var stacked = !!sides && window.getComputedStyle(sides).flexDirection === "column";
    toggle.hidden = !(full || (!!container.querySelector(".fold") && (closed || !stacked)));
    if (hint.hidden === !closed) { return; }
    var before = container.getBoundingClientRect().top;
    hint.hidden = !closed;
    var moved = container.getBoundingClientRect().top - before;
    if (keepStill && moved) { window.scrollBy({ top: moved, behavior: "instant" }); }
  }
  function focusQuietly(el) {
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  }

  // draws the tree (the public one, or the family one with real names)
  function paint(data) {
    FamilyTree.render(container, data, {
      captions: { saif: "brothers & sisters", rumaisah: "sisters" },
      onRendered: revealOnScroll
    });
    var sides = container.querySelector(".sides");
    if (sides) { sides.hidden = false; }
    syncControls(false);
    legend.hidden = false;
    actions.hidden = false;
    codeBox.hidden = false;
    unlockBtn.hidden = true;
    var els = container.querySelectorAll(".rv, .rv-draw");
    for (var i = 0; i < els.length; i++) {
      els[i].style.transitionDelay = Math.min(i * 45, 500) + "ms";
      els[i].classList.add("in");
    }
    FamilyTree.redraw(container);
    if (full) { FamilyTree.setFullView(container, true); }
  }

  // a repaint keeps the families the guest had open, their place and the page's
  function repaint(data) {
    var state = FamilyTree.getOpenState(container);
    var y = window.pageYOffset;
    // stops the page jumping up while the new tree is still folded
    container.style.minHeight = container.offsetHeight + "px";
    paint(data);
    FamilyTree.restoreOpenState(container, state);
    container.style.minHeight = "";
    syncControls(false);
    // Safari and Firefox move the page to follow what was just redrawn
    if (window.pageYOffset !== y) { window.scrollTo({ top: y, behavior: "instant" }); }
  }

  function wireToggle() {
    if (wired) { return; }
    wired = true;
    var recheck = function () { syncControls(true); };
    container.addEventListener(FamilyTree.TOGGLE_EVENT, recheck);
    // pinning a card that hover had already opened says nothing, so look again
    container.addEventListener("click", recheck);
    container.addEventListener("keydown", recheck);
    window.addEventListener("resize", function () { syncControls(false); });
    toggle.addEventListener("click", function () {
      full = !full;
      FamilyTree.setFullView(container, full);
      toggle.textContent = full ? "back to the picture" : "see the whole family";
      syncControls(false);
      // note: back-to-top
      FamilyFolds.afterPaint(function () {
        container.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
      });
    });
  }

  // the family code: right = the tree again with real names; wrong = a plain message
  function tryCode(code, quiet) {
    codeGo.disabled = true;
    if (!quiet) { codeStatus.textContent = "checking\u2026"; }
    return Promise.resolve().then(function () { return TreeData.fetchFamilyTree(code); }).then(function (data) {
      repaint(data);
      try { sessionStorage.setItem("familyCode", code); } catch (e) {}
      codeForm.hidden = true;
      codeOpen.hidden = true;
      codeStatus.textContent = "The children\u2019s names are now showing.";
      if (!quiet) { focusQuietly(codeStatus); }
    }).catch(function (err) {
      // forget the saved code only when the server said it is wrong, not on network or other errors
      if (quiet && err && err.status === 400) { try { sessionStorage.removeItem("familyCode"); } catch (e) {} }
      codeStatus.textContent = quiet ? "" : (err && err.status === 429
        ? "The family code is resting for a few minutes after some wrong tries. Your code may be fine. Please try again in 15 minutes."
        : err && err.status === 400
        ? "That code isn\u2019t right. Please check it with the family."
        : "Couldn\u2019t check the code right now. Please try again in a few minutes.");
    }).then(function () {
      codeGo.disabled = false;
      // the button lost focus while it was disabled: give it back
      if (!quiet && !codeForm.hidden && document.activeElement === document.body) { focusQuietly(codeGo); }
    });
  }
  codeOpen.addEventListener("click", function () { codeForm.hidden = false; codeInput.focus(); });
  codeForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var code = codeInput.value.trim();
    if (!code) { codeStatus.textContent = "Please type the family code."; return; }
    tryCode(code, false);
  });

  // the line in the tree's place while it loads, or when it could not
  function treeLine(role, text) {
    container.textContent = "";
    var line = document.createElement("p");
    line.className = "status";
    line.setAttribute("role", role);
    container.appendChild(line);
    line.textContent = text;
  }

  // note: fetch-art
  var art = null;
  function loadArt() {
    art = art || new Promise(function (done) {
      setTimeout(done, 2500);
      function lost() { art = null; done(); }
      function lay(tag, set, then) {
        var el = document.createElement(tag), sheet = tag === "link" && document.querySelector('link[href*="family-tree.css"]');
        el.onerror = lost;
        el.onload = then;
        set(el);
        document.head.insertBefore(el, sheet ? sheet.nextSibling : null);
      }
      // a missing piece leaves the plain tree: the drawing starts only when all three are here
      var files = unlockBtn.getAttribute("data-art").split(" "), left = files.length;
      function here() {
        left -= 1;
        if (left) { return; }
        window.FamilyArt = window.FamilyArtKit;
        FamilyArt.ready(unlockBtn.closest(".family-section"));
        // came later than the tree: dress what is already standing
        if (container.querySelector(".sides")) { FamilyArt.dress(container); FamilyTree.redraw(container); }
        done();
      }
      files.forEach(function (file) {
        if (/\.css/.test(file)) { lay("link", function (el) { el.rel = "stylesheet"; el.href = file; }, here); }
        else { lay("script", function (el) { el.async = false; el.src = file; }, here); }
      });
    });
    return art;
  }

  // note: no-early-load
  function unlock(auto) {
    if (loading) { return; }
    loading = true;
    unlockBtn.disabled = true;
    treeLine("status", "unlocking the families…");

    var drawn = loadArt();
    Promise.resolve().then(function () { return TreeData.fetchApprovedTree(); }).then(function (rows) {
      return drawn.then(function () { return rows; });
    }).then(function (rows) {
      paint(rows);
      try { sessionStorage.setItem("treeOpen", "1"); } catch (e) {}
      wireToggle();
      if (!auto) {
        var target = hint.hidden ? container : hint;
        target.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
        focusQuietly(target);
      }
      // a code typed earlier in this visit is tried again quietly
      var saved = null;
      try { saved = sessionStorage.getItem("familyCode"); } catch (e) {}
      if (saved) { tryCode(saved, true); }
    }).catch(function () {
      treeLine("alert", window.Net && Net.isOffline()
        ? "You seem to be offline. Tap again when you\u2019re connected."
        : "We couldn\u2019t load the tree just now. Please tap the button to try again.");
      unlockBtn.hidden = false;
      unlockBtn.disabled = false;
      loading = false;
      if (!auto) { focusQuietly(unlockBtn); }
    });
  }
  unlockBtn.addEventListener("click", function () { unlock(false); });
  // fetched as the button comes into view, so the tap does not wait for them
  if ("IntersectionObserver" in window) {
    var near = new IntersectionObserver(function (seen) {
      if (seen.some(function (e) { return e.isIntersecting; })) { near.disconnect(); loadArt(); }
    }, { rootMargin: "200px" });
    near.observe(unlockBtn);
  }

  // "Back to the tree" from another page: open it again in the same tab
  var seen = null;
  try { seen = sessionStorage.getItem("treeOpen"); } catch (e) {}
  if (seen === "1" && window.location.hash === "#family") { unlock(true); }
})();
