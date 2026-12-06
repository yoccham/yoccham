"use strict";

(() => {
  const entry = document.querySelector("[data-world-entry]");
  if (!entry || location.hash || document.visibilityState === "hidden") return;

  const hero = document.querySelector("#hero .hero-scene");
  const canvas = entry.querySelector("canvas");
  const skip = entry.querySelector("button");
  const context = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const navigation = performance.getEntriesByType("navigation")[0];
  if (navigation?.type === "back_forward") return;

  const size = 27;
  const cell = canvas.width / size;
  const center = (size - 1) / 2;
  const border = 2;
  const palette = ["#929a95", "#74b468", "#e7ebe3"];
  const tiles = [];

  for (let y = border; y < size - border; y++) {
    for (let x = border; x < size - border; x++) {
      const ring = Math.max(Math.abs(x - center), Math.abs(y - center)) / center;
      const offset = ((x * 19 + y * 37 + x * y * 11) % 17) / 17;
      tiles.push({ x, y, delay: ring * (.89 + .09 * offset), shade: -1 });
    }
  }

  function draw(progress) {
    if (!context) return;
    for (const tile of tiles) {
      const age = progress - tile.delay;
      if (age < 0) continue;
      const shade = age < .30 ? 0 : age < .42 ? 1 : 2;
      if (shade === tile.shade) continue;
      tile.shade = shade;
      context.fillStyle = palette[shade];
      context.fillRect(tile.x * cell, tile.y * cell, cell, cell);
    }
  }

  const start = performance.now();
  const minimum = reduced ? 0 : 5500;
  const latest = 7000;
  let ready = !hero;
  let frame = 0;
  let deadline = 0;
  let finished = false;

  function close() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(frame);
    clearTimeout(deadline);
    window.removeEventListener("keydown", dismissOnEscape);
    const moveFocus = document.activeElement === skip;
    entry.hidden = true;
    if (moveFocus) document.getElementById("nav-logo")?.focus({ preventScroll: true });
  }

  function dismissOnEscape(event) {
    if (event.key === "Escape") close();
  }

  function tick(now) {
    const elapsed = now - start;
    const canEnter = ready && elapsed >= minimum;
    const progress = reduced ? 1.11 : Math.min(1.11, .045 + elapsed / 5000);
    draw(progress);
    if (canEnter) close();
    else frame = requestAnimationFrame(tick);
  }

  skip.addEventListener("click", close, { once: true });
  window.addEventListener("keydown", dismissOnEscape);
  entry.hidden = false;
  deadline = window.setTimeout(close, latest);
  if (hero) {
    const markReady = () => { ready = true; };
    if (typeof hero.decode === "function") hero.decode().then(markReady, markReady);
    else if (hero.complete) markReady();
    else {
      hero.addEventListener("load", markReady, { once: true });
      hero.addEventListener("error", markReady, { once: true });
    }
  }
  frame = requestAnimationFrame(tick);
})();
