// "Copy my reply": when a reply will not send, the guest can paste it into a
// message instead. Nothing is stored on the device (it can hold health
// details); the text is built from the boxes at the moment it is asked for.
(function (root, factory) {
  if (typeof module === "object" && module.exports) { module.exports = factory(); }
  else { root.RsvpCopy = factory(); }
}(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // f: the boxes as typed; likelihood and consent are the words on the page.
  function summary(f) {
    var lines = ["RSVP for Saif & Rumaisah"];
    function add(label, value) {
      var text = String(value || "").trim();
      if (text) { lines.push(label + " " + text); }
    }
    add("Name:", f.name);
    add("Email or phone:", f.contact);
    add("Can you come?", f.likelihood);
    if (!f.declined) {
      add("Adults:", f.adults);
      add("Children:", f.children);
      if (parseInt(f.children, 10) > 0) { add("Children's ages:", f.childrenAges); }
      add("Dietary requirements / allergies:", f.dietary);
      if (String(f.dietary || "").trim()) { add("Ticked:", f.consent); }
    }
    add("A note for the couple:", f.note);
    return lines.join("\n");
  }

  function panel(doc) {
    var box = doc.getElementById("helpPanel");
    var result = doc.getElementById("copyResult");
    var text = doc.getElementById("copyText");

    function value(id) { return doc.getElementById(id).value; }
    function words(selector) {
      var el = doc.querySelector(selector);
      return el ? el.textContent.trim() : "";
    }
    function current() {
      var pick = doc.querySelector('input[name="likelihood"]:checked');
      return summary({
        name: value("name"),
        contact: value("contact"),
        likelihood: pick ? words('label[for="' + pick.id + '"]') : "",
        declined: !!pick && pick.value === "no",
        adults: value("adults"),
        children: value("children"),
        childrenAges: value("childrenAges"),
        dietary: value("dietary"),
        consent: doc.getElementById("dietaryConsent").checked ? words("#consentRow") : "",
        note: value("note")
      });
    }

    // the box grows to hold every line, so one press selects the lot
    function fill() {
      text.value = current();
      text.style.height = "auto";
      text.style.height = (text.scrollHeight + 2) + "px";
    }

    function refused() {
      text.hidden = false;
      fill();
      result.textContent = "Press and hold the text below to copy it.";
    }

    doc.getElementById("copyBtn").addEventListener("click", function () {
      var clip = typeof navigator !== "undefined" && navigator.clipboard;
      if (!clip || !clip.writeText) { refused(); return; }
      var copied;
      // called straight from the tap: Safari refuses a later write
      try { copied = clip.writeText(current()); } catch (e) { refused(); return; }
      copied.then(function () {
        text.hidden = true;
        result.textContent = "Copied. Paste it in a message to Saif or Rumaisah.";
      }, refused);
    });

    return {
      show: function () { box.hidden = false; result.textContent = ""; text.hidden = true; },
      hide: function () { box.hidden = true; },
      // after an edit: the shown text follows the boxes; "Copied" goes, because
      // the clipboard still holds the old answers
      refresh: function () {
        if (text.hidden) { result.textContent = ""; } else { fill(); }
      }
    };
  }

  return { summary: summary, panel: panel };
}));
