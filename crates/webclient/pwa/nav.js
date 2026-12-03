// Back, wherever it's pressed: the arrow in the app, the browser's own
// button, a mouse's thumb button, Android's back gesture.
//
// The app keeps the trail of screens you came through itself. Each step
// into it is mirrored here as a history entry stamped with how long the
// trail is, so the browser has something to go back through. When the
// browser steps back (or forward), this clicks the app's hidden hook and
// the app catches up to wherever the browser now is.
//
// The address never changes: freshen.js re-fetches "./" to notice a new
// build, and that has to keep resolving to /app/.
window.ndNav = (() => {
  // Where the browser landed on its last back or forward.
  let landed = 0;
  // A reload starts the trail over, so the entry it loaded on is the bottom
  // of the new one, whatever an earlier life of the page stamped on it.
  try {
    history.replaceState({ nd: 0 }, "");
  } catch (_) {}

  function depthNow() {
    const s = history.state;
    return s && typeof s.nd === "number" ? s.nd : 0;
  }

  window.addEventListener("popstate", () => {
    landed = depthNow();
    const hook = document.getElementById("nd-back-hook");
    if (hook) hook.click();
  });

  return {
    // A step in: the trail is now `depth` long.
    push(depth) {
      try {
        history.pushState({ nd: depth }, "");
      } catch (_) {}
    },
    // The app moved back on its own (its arrow), or the browser got ahead
    // of it: bring the browser to `depth` so its back button doesn't then
    // replay a step the app already took.
    settle(depth) {
      const at = depthNow();
      if (at > depth) history.go(depth - at);
    },
    landed() {
      return landed;
    },
  };
})();
