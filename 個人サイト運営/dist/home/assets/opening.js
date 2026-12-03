"use strict";

(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const navigation = performance.getEntriesByType("navigation")[0];
  if (navigation?.type === "back_forward" || (location.hash && navigation?.type !== "reload")) return;

  const root = document.documentElement;
  root.classList.add("has-opening");
  const listeners = new AbortController();
  function finish() {
    root.classList.remove("has-opening");
    listeners.abort();
  }
  const options = { capture: true, passive: true, signal: listeners.signal };
  for (const event of ["keydown", "pointerdown", "wheel", "touchstart", "hashchange", "pagehide"]) {
    window.addEventListener(event, finish, options);
  }
  window.addEventListener("animationend", event => {
    if (event.animationName === "opening-fade") finish();
  }, options);
})();
