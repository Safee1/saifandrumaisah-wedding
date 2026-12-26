// note: time-limit
(function (root, factory) {
  if (typeof module === "object" && module.exports) { module.exports = factory(); }
  else { root.Net = factory(); }
}(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var DEFAULT_MS = 15000;

  // note: with-timeout
  function withTimeout(run, ms) {
    var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () {
        if (ctl) { try { ctl.abort(); } catch (e) { /* already settled */ } }
        var err = new Error("This is taking longer than usual.");
        err.timeout = true;
        reject(err);
      }, ms || DEFAULT_MS);
      Promise.resolve().then(function () { return run(ctl ? ctl.signal : undefined); }).then(
        function (value) { clearTimeout(timer); resolve(value); },
        function (error) { clearTimeout(timer); reject(error); }
      );
    });
  }

  function isTimeout(error) { return !!(error && error.timeout === true); }

  // note: offline
  function isOffline() {
    return typeof navigator !== "undefined" && !!navigator && navigator.onLine === false;
  }

  return { withTimeout: withTimeout, isTimeout: isTimeout, isOffline: isOffline, DEFAULT_MS: DEFAULT_MS };
}));
