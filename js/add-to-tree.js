// add-to-tree.html: the public "add someone" form. Loads the approved tree
// for the "Connected to" list and sends one pending person plus how they
// connect. Loaded after js/net.js and js/tree-data.js.
(function () {
  "use strict";

  var form = document.getElementById("addForm");
  var nameInput = document.getElementById("name");
  var linkTo = document.getElementById("linkTo");
  var relTypeSel = document.getElementById("relType");
  var side = document.getElementById("side");
  var isKidBox = document.getElementById("isKid");
  var submitBtn = document.getElementById("submitBtn");
  var retryBtn = document.getElementById("retryBtn");
  var statusMsg = document.getElementById("statusMsg");
  var loadErr = document.getElementById("loadErr");
  var peopleById = {};
  var loading = false;

  function offline() { return !!(window.Net && Net.isOffline()); }

  function say(kind, text) {
    statusMsg.className = kind ? "status " + kind : "status";
    statusMsg.textContent = text;
  }

  function personLabel(p) {
    return p.name + " (" + (p.side === "saif" ? "Saif's side" : "Rumaisah's side") + ")";
  }

  // one greyed, selected line in the "Connected to" list
  function placeholder(text) {
    linkTo.innerHTML = "";
    var opt = document.createElement("option");
    opt.value = "";
    opt.textContent = text;
    opt.disabled = true;
    opt.defaultSelected = true;
    linkTo.appendChild(opt);
  }

  // retry: the guest tapped "Try again". Nothing they typed is touched.
  function loadTree(retry) {
    if (loading) { return; }
    loading = true;
    if (retry) { say("", ""); loadErr.hidden = true; placeholder("Loading the tree…"); }

    Promise.resolve().then(function () { return TreeData.fetchApprovedTree(); }).then(function (data) {
      // children all read "Little one", so they cannot be told apart in a list
      var people = data.people.filter(function (p) { return !p.is_kid; })
        .sort(function (a, b) { return a.name.localeCompare(b.name); });
      // WebKit does not focus a clicked button, so focus is on the page then;
      // a guest who has moved on to another field is left where they are
      var takeFocus = retry && (document.activeElement === retryBtn || document.activeElement === document.body);
      retryBtn.hidden = true;
      if (!people.length) {
        placeholder("No one on the tree yet — check back soon");
        return;
      }
      placeholder("Choose a person");
      people.forEach(function (p) {
        peopleById[p.id] = p;
        var opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = personLabel(p);
        linkTo.appendChild(opt);
      });
      submitBtn.disabled = false;
      if (takeFocus) { linkTo.focus(); }
    }).catch(function () {
      var message = offline()
        ? "You seem to be offline. Tap Try again when you're connected."
        : "Couldn't load the tree right now — please try again shortly.";
      say("err", message);
      placeholder("Couldn't load the tree — refresh the page to try again");
      retryBtn.hidden = false;
      // the status line is far below the button, so say it beside the button too
      loadErr.textContent = message;
      loadErr.hidden = false;
      if (retry) { loadErr.scrollIntoView({ block: "nearest" }); }
    }).then(function () { loading = false; });
  }
  retryBtn.addEventListener("click", function () { loadTree(true); });
  loadTree(false);

  // a young-child tick changed while a send is under way is for the next person
  var kidChanged = false;
  isKidBox.addEventListener("change", function () { kidChanged = true; });

  linkTo.addEventListener("change", function () {
    var p = peopleById[linkTo.value];
    if (p) { side.value = p.side; }
  });

  // one message at a time, beside the first field that still needs filling in
  var checks = [
    { el: nameInput, message: "Please fill in their name." },
    { el: linkTo, message: "Please choose who they are connected to.", hint: "linkHint" },
    { el: relTypeSel, message: "Please choose how they are related." },
    { el: side, message: "Please choose a side of the family." }
  ];
  var marked = null;

  function missing(check) { return !check.el.value.trim(); }

  function clearError() {
    if (!marked) { return; }
    marked.el.removeAttribute("aria-invalid");
    if (marked.hint) { marked.el.setAttribute("aria-describedby", marked.hint); }
    else { marked.el.removeAttribute("aria-describedby"); }
    var note = document.getElementById(marked.el.id + "Err");
    if (note) { note.parentNode.removeChild(note); }
    say("", "");
    marked = null;
  }

  function showError(check) {
    var note = document.createElement("p");
    note.className = "field-err";
    note.id = check.el.id + "Err";
    note.textContent = check.message;
    check.el.parentNode.insertBefore(note, check.el.nextSibling);
    check.el.setAttribute("aria-invalid", "true");
    check.el.setAttribute("aria-describedby", (check.hint ? check.hint + " " : "") + note.id);
    say("err", check.message);
    marked = check;
    check.el.focus({ preventScroll: true });
    check.el.parentNode.scrollIntoView({ block: "center" });
  }

  // the message goes as soon as the field is put right
  function recheck() { if (marked && !missing(marked)) { clearError(); } }

  // the 2 second anti-bot gate starts at the first keystroke, not at page load
  var loadedAt = null;
  form.addEventListener("input", function () { if (loadedAt === null) { loadedAt = Date.now(); } });
  form.addEventListener("input", recheck);
  form.addEventListener("change", recheck);

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    // honeypot filled: obviously a bot, swallow silently
    if (document.getElementById("fx_extra").value) {
      say("ok", "Thank you — sent for approval.");
      form.reset();
      return;
    }

    clearError();
    var gap = checks.filter(missing)[0];
    if (gap) { showError(gap); return; }

    // faster than a human could fill the form: say so, don't fake success
    if (loadedAt === null || Date.now() - loadedAt < 2000) {
      say("err", "Please wait a moment and try again.");
      return;
    }

    var typed = nameInput.value;
    var name = typed.trim();
    var relType = relTypeSel.value;
    var sideValue = side.value;
    var isKid = isKidBox.checked;
    kidChanged = false;
    var note = document.getElementById("note").value.trim();
    var anchorId = linkTo.value;

    submitBtn.disabled = true;
    say("", "Sending…");
    var slow = setTimeout(function () { say("", "Still sending…"); }, 5000);

    // person + relationship land together server-side, one gated call
    var relArgs;
    if (relType === "child") {
      relArgs = { from_person: anchorId, to_person: "NEW", type: "parent_of" };
    } else if (relType === "parent") {
      relArgs = { from_person: "NEW", to_person: anchorId, type: "parent_of" };
    } else if (relType === "sibling") {
      relArgs = { from_person: anchorId, to_person: "NEW", type: "sibling_of" };
    } else {
      relArgs = { from_person: anchorId, to_person: "NEW", type: "spouse_of" };
    }

    Promise.resolve().then(function () { return TreeData.submitOpen({ name: name, side: sideValue, is_kid: isKid, note: note || null }, relArgs); })
      .then(function () {
        clearTimeout(slow);
        TreeData.notify("tree_submitted", name + " added to the tree (" + sideValue + " side) — awaiting approval");
        say("ok", "Thank you — sent for approval.");
        // ready for the next relative: the sender, the person, how and the
        // side stay. A next name typed while this one was sending stays too.
        if (!kidChanged) { isKidBox.checked = false; }
        if (nameInput.value === typed) { nameInput.value = ""; }
        // the time gate restarts only for an empty box: a name already typed
        // fires no new input event, so Send would stay refused
        if (!nameInput.value.trim()) { loadedAt = null; }
        submitBtn.disabled = false;
        // no jump to the name box; then just enough scroll to show the thank-you
        nameInput.focus({ preventScroll: true });
        statusMsg.scrollIntoView({ block: "nearest" });
      })
      .catch(function (err) {
        clearTimeout(slow);
        say("err", err && err.timeout
          ? "This is taking longer than usual. Your entry may already have reached us. It will not show on the tree until we approve it, so please ask Saif or Rumaisah before sending it again."
          : offline() ? "You seem to be offline. What you typed is still here. Press Send when you're back online."
          : (err && /Too many submissions/.test(err.message || "")) ? "We are getting a lot of replies right now — please wait a few minutes, then try again."
          : "Something went wrong — please try again.");
        submitBtn.disabled = false;
      });
  });
})();
