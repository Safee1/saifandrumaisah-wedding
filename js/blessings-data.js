(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.BlessingsData = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var SUPABASE_URL = "https://rfopieelzxvnmfhdvqqf.supabase.co";
  var SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJmb3BpZWVsenh2bm1maGR2cXFmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY3NDA4MDcsImV4cCI6MjEwMjMxNjgwN30.B7QgmJbG4CC457U4KP3OtCjrveJ7kpFjk2y2GtL5b24";

  // Every network call gets a time limit (js/net.js). If a page has not
  // loaded net.js, fall back to the plain call so nothing breaks.
  var globalRoot = typeof self !== "undefined" ? self : this;
  var Net = (globalRoot && globalRoot.Net) || (typeof require === "function" ? require("./net.js") : null);
  function guarded(run, ms) {
    return Net ? Net.withTimeout(run, ms) : Promise.resolve().then(function () { return run(undefined); });
  }

  function restHeaders(extra) {
    var h = {
      "apikey": SUPABASE_ANON_KEY,
      "Authorization": "Bearer " + SUPABASE_ANON_KEY,
      "Content-Type": "application/json"
    };
    if (extra) { for (var k in extra) { h[k] = extra[k]; } }
    return h;
  }

  function failure(r) {
    return r.json().catch(function () { return null; }).then(function (body) {
      var msg = (body && (body.message || body.hint)) || ("Request failed (" + r.status + ")");
      var err = new Error(msg);
      err.status = r.status;
      err.code = body && body.code;
      throw err;
    });
  }

  function newId() {
    if (typeof crypto !== "undefined" && crypto.randomUUID) { return crypto.randomUUID(); }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0, v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  // Pure validation, shared with tests: null when fine, otherwise the box
  // that is wrong and a human sentence naming the problem.
  function check(row) {
    var name = (row.name || "").trim();
    var message = (row.message || "").trim();
    var email = (row.email || "").trim();
    if (!name) { return { field: "name", text: "Please tell us your name." }; }
    if (name.length > 60) { return { field: "name", text: "That name is a little long — 60 letters at most." }; }
    if (!message) { return { field: "message", text: "Please write a few words first." }; }
    if (message.length > 280) { return { field: "message", text: "Please keep it under 280 letters — short and sweet." }; }
    if (email) {
      if (email.length > 200) { return { field: "email", text: "That email is a little long." }; }
      // Same rule as the DB check on blessings.email, so a guest gets this
      // message instead of the whole blessing failing server-side.
      if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email)) { return { field: "email", text: "That email doesn't look quite right — or just leave it blank." }; }
    }
    return null;
  }

  function validate(row) {
    var problem = check(row);
    return problem ? problem.text : null;
  }

  // "name", "message", "email", or null when nothing is wrong.
  function problemField(row) {
    var problem = check(row);
    return problem ? problem.field : null;
  }

  // What the wall calls someone. A plain name shows the first word only.
  // A family word keeps the word after it ("Auntie Nasreen"). A formal title
  // keeps the next word only when a further name follows ("Dr Ahmed Khan" is
  // "Dr Ahmed", "Dr Khan, Leeds" is "Dr"), also after a family word ("Uncle
  // Dr Ahmed"). It goes by the words alone, so "Dr Khan Leeds" still passes.
  // Words that can also be first names (Nana, Mama, Taya) are left off.
  var FAMILY_WORD = /^(auntie|aunty|aunt|uncle|khala|khalu|khalo|chacha|chachu|chachi|mamu|mamoo|mumani|phupho|phupo|phuppo|phupha|phuppa|tayi|masi|massi|mausi|baji|bhabi|bhabhi|cousin)$/i;
  // the same in Arabic and Urdu script, compared without vowel marks
  var FAMILY_WORD_ARABIC = /^(خالة|خاله|خالہ|خالتو|خالو|خال|عمة|عمه|عمتو|عمو|عم|آنٹی|انکل|چچا|چاچا|چاچو|چچی|چاچی|ماموں|مامو|مامی|ممانی|پھوپھو|پھوپھی|پھپھو|پھوپھا|تایا|تائی|ماسی|باجی|بھابھی|بھابی)$/;
  var MARKS = /[\u0640\u064b-\u065f\u0670]/g;
  var TITLE = /^(dr|mr|mrs|ms|miss|prof)\.?$/i;
  var JOINER = /^(&.*|\+.*|and|family|\(.*|و|اور)$/i;
  // words that follow a name but are not one
  var NOT_A_NAME = /^(from|in|of|at|on|the|with|for|to|wife|husband|kids|children|jr|jnr|sr|snr|junior|senior)\b/i;
  function looksLikeName(word) {
    // not a joiner, and not starting with a digit, punctuation or an emoji
    return !!word && !JOINER.test(word) && !NOT_A_NAME.test(word) &&
      !/^[!-@\[-`{-~\u2000-\u2bff\ud800-\udfff\u060c]/.test(word);
  }
  function isFamilyWord(word) {
    return FAMILY_WORD.test(word) || FAMILY_WORD_ARABIC.test(word.replace(MARKS, ""));
  }
  // a comma, dash or full stop (not after an initial) closes the name there
  function endsName(word) { return /([,;:\u060c\u06d4\-\u2013\u2014\/|]|..\.)$/.test(word); }
  function bare(word) { return word.replace(/[,;:.\u060c\u06d4\-\u2013\u2014\/|]+$/, ""); }
  function displayName(fullName) {
    var words = String(fullName || "").trim().split(/\s+/);
    var first = words[0];
    if (!first) { return "Someone"; }
    var family = isFamilyWord(first);
    var i = family ? 1 : 0;
    while (TITLE.test(words[i] || "")) { i++; }
    var name = words[i];
    if (i > (family ? 1 : 0)) {
      return looksLikeName(name) && !endsName(name) && looksLikeName(words[i + 1]) ?
        words.slice(0, i).concat(bare(name)).join(" ") : first;
    }
    return family && looksLikeName(name) ? first + " " + bare(name) : first;
  }

  function fetchApproved() {
    return guarded(function (signal) {
      return fetch(SUPABASE_URL + "/rest/v1/blessings?select=id,name,message,created_at,theme&status=eq.approved&order=created_at.desc&limit=60", {
        headers: restHeaders(),
        signal: signal
      }).then(function (r) {
        if (!r.ok) { throw new Error("Request failed (" + r.status + ")"); }
        return r.json();
      }).then(function (list) {
        if (!Array.isArray(list)) { throw new Error("Unexpected response"); }
        return list;
      });
    });
  }

  // A retry after a timeout reuses the id of the try that may already have
  // been saved, so the database can tell it is the same blessing (a 409 on
  // that id then counts as saved). Different wording gets a new id, and the
  // id is forgotten once a save succeeds.
  var pending = null;
  function idFor(body) {
    var key = JSON.stringify([body.name, body.message, body.email || ""]);
    if (!pending || pending.key !== key) { pending = { key: key, id: newId() }; }
    return pending.id;
  }

  // Pending rows aren't visible under the public SELECT policy, so we
  // generate the id client-side and skip RETURNING (same pattern as
  // tree-data.js). A saved row answers 201 (or 204); any other 2xx is not
  // a save. 409 + code 23505 means this very id is already stored.
  function submit(row) {
    var problem = validate(row);
    if (problem) { return Promise.reject(new Error(problem)); }
    var name = row.name.trim();
    var message = row.message.trim();
    var email = (row.email || "").trim();
    var body = { name: name, message: message };
    if (email) { body.email = email; }
    var id = idFor(body);
    body = { id: id, name: name, message: message };
    if (email) { body.email = email; }
    return guarded(function (signal) {
      return fetch(SUPABASE_URL + "/rest/v1/blessings", {
        method: "POST",
        headers: restHeaders({ "Prefer": "return=minimal" }),
        body: JSON.stringify(body),
        signal: signal
      }).then(function (r) {
        if (r.status === 201 || r.status === 204) { return true; }
        if (r.ok) { throw new Error("Unexpected response (" + r.status + ")"); }
        return failure(r).catch(function (err) {
          if (err.status === 409 && err.code === "23505") { return true; }
          throw err;
        });
      });
    }).then(function () {
      pending = null;
      // Server-side moderation decides held vs auto-approved; the guest
      // never learns which — same warm message either way.
      notify({ kind: "blessing_submitted", summary: "New blessing from " + name });
      if (email) {
        notify({ kind: "blessing_thanks", email: email, name: name, message: message });
      }
      return { id: id };
    });
  }

  // Fire-and-forget email calls; activity_log is already written server-side
  // by a DB trigger regardless of this call, so a failure here is harmless
  // and never blocks or fails the guest's own submission.
  function notify(payload) {
    try {
      guarded(function (signal) {
        return fetch(SUPABASE_URL + "/functions/v1/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: signal
        });
      }, 10000).catch(function () {});
    } catch (e) {}
  }

  function rpc(fn, args) {
    return guarded(function (signal) {
      return fetch(SUPABASE_URL + "/rest/v1/rpc/" + fn, {
        method: "POST",
        headers: restHeaders(),
        body: JSON.stringify(args || {}),
        signal: signal
      }).then(function (r) {
        if (!r.ok) { return failure(r); }
        return r.text().then(function (text) { return text ? JSON.parse(text) : null; });
      });
    });
  }

  return { validate: validate, problemField: problemField, displayName: displayName, fetchApproved: fetchApproved, submit: submit, rpc: rpc };
});
