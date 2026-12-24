// Rules for the opening (the story over the invitation): when it plays, what
// sits out of reach behind it, and what happens when it has gone. The first
// part is pure logic for node tests; index.html drives the rest.
(function (root, factory) {
  if (typeof module === "object" && module.exports) { module.exports = factory(); }
  else { root.Opening = factory(); }
}(typeof self !== "undefined" ? self : this, function () {
  // Should the story play? A link to a part of the page never does. Otherwise
  // it plays on a first visit, and again when the link carries a name this
  // device has not opened an envelope for.
  function shouldPlay(seen, name, lastName, hash) {
    if (/^#(family|travel|blessings)$/.test(hash || "")) { return false; }
    return !seen || (!!name && name !== lastName);
  }

  function lastName() {
    try { return localStorage.getItem("introFor"); } catch (e) { return null; }
  }
  function rememberName(name) {
    if (!name) { return; }
    try { localStorage.setItem("introFor", name); } catch (e) {}
  }

  // While the story covers the page, keyboard and screen reader stay out of
  // what is behind it. Reduced motion hides the story by CSS alone, so ask
  // what is really on screen instead of assuming there is an overlay.
  // Returns done(): the story has gone; free the page and move to the names.
  function guard(doc, story) {
    var win = doc.defaultView;
    var behind = doc.querySelectorAll("main, footer");
    var over = false;
    function set(on) {
      Array.prototype.forEach.call(behind, function (el) {
        if (on) { el.setAttribute("inert", ""); } else { el.removeAttribute("inert"); }
      });
    }
    function sync() { set(!over && win.getComputedStyle(story).display !== "none"); }
    function done() {
      over = true;
      set(false);
      var title = doc.querySelector("h1");
      if (!title) { return; }
      title.setAttribute("tabindex", "-1");
      title.focus({ preventScroll: true });
    }
    sync();
    if (win.matchMedia) {
      var calm = win.matchMedia("(prefers-reduced-motion: reduce)");
      if (calm.addEventListener) { calm.addEventListener("change", sync); }
      else if (calm.addListener) { calm.addListener(sync); }
    }
    // once it has faded out, take the hidden scene away so it stops animating
    story.addEventListener("animationend", function (e) {
      if (e.target !== story || e.animationName !== "storyOut") { return; }
      story.style.display = "none";
      doc.documentElement.classList.add("story-done");
      done();
    });
    return done;
  }

  return { shouldPlay: shouldPlay, lastName: lastName, rememberName: rememberName, guard: guard };
}));
