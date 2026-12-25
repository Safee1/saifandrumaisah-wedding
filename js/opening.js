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

  // The name on the envelope has two lines between the wax seal and the foot of
  // the paper. A size class cannot know how wide a name really is, so step the
  // type down from the stylesheet's size until this one fits. Layout offsets are
  // used, which the envelope's flight and the seal's pulse do not change.
  var SMALLEST = 8;       // px; only a name made of the widest letters gets near
  var ONE_LINE = 0.82;    // a name that only just runs over may shrink this far to stay on one line
  function fitName(label, seal) {
    var doc = label.ownerDocument;
    var win = doc.defaultView;
    var paper = label.parentNode;   // it carries the marks css/envelope.css dresses the label by
    function mark(name, on) {
      if (paper && paper.classList) { paper.classList.toggle(name, on); }
    }
    function lines() {
      var c = win.getComputedStyle(label);
      var text = label.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom);
      return Math.round(text / parseFloat(c.lineHeight));
    }
    function crowded() {
      var n = lines();
      mark("ev-two", n > 1);        // two lines have room of their own above and below
      // the seal is centred on its offsetTop and swells by 5% as it pulses
      var sealFoot = seal.offsetTop + seal.offsetHeight * 0.525;
      return n > 2 || label.offsetTop < sealFoot;
    }
    // A wrapped label stays as wide as the paper allows. Draw it in to its words.
    function hug() {
      if (!doc.createRange || lines() < 2) { return; }
      var words = doc.createRange();
      words.selectNodeContents(label);
      var c = win.getComputedStyle(label);
      // the envelope may be in mid-flight, scaled: measure against the label itself
      var scale = label.getBoundingClientRect().width / label.offsetWidth || 1;
      var text = words.getBoundingClientRect().width / scale;
      label.style.width = Math.ceil(text + parseFloat(c.paddingLeft) + parseFloat(c.paddingRight)) + 1 + "px";
    }
    function fit() {
      label.style.fontSize = "";
      label.style.width = "";
      if (!label.offsetHeight) { return; }   // the story is not on screen
      var start = parseFloat(win.getComputedStyle(label).fontSize);
      var size = start;
      if (lines() === 2) {
        while (size - 0.5 >= start * ONE_LINE && lines() > 1) {
          size -= 0.5;
          label.style.fontSize = size + "px";
        }
        if (lines() > 1) { size = start; label.style.fontSize = ""; }
      }
      while (crowded() && size > SMALLEST) {
        size = Math.max(SMALLEST, size - 0.5);
        label.style.fontSize = size + "px";
      }
      hug();
      // a wide label needs the foot of the paper to itself: the lower sprays give way
      mark("ev-wide", lines() > 1 || label.offsetWidth > 0.47 * (paper ? paper.offsetWidth : Infinity));
    }
    fit();
    // again once the script face is in, and whenever the phone is turned
    if (doc.fonts) {
      doc.fonts.ready.then(fit);
      if (doc.fonts.addEventListener) { doc.fonts.addEventListener("loadingdone", fit); }
    }
    win.addEventListener("resize", fit);
  }

  return { shouldPlay: shouldPlay, lastName: lastName, rememberName: rememberName, guard: guard, fitName: fitName };
}));
