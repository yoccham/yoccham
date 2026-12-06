"use strict";

(() => {
  const entry = document.querySelector("[data-world-entry]");
  if (!entry || location.hash || document.visibilityState === "hidden") return;

  const hero = document.querySelector("#hero .hero-scene");
  const canvas = entry.querySelector("canvas");
  const percent = entry.querySelector("[data-world-entry-percent]");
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
      const dx = x - center;
      const dy = y - center;
      const ring = Math.max(Math.abs(dx), Math.abs(dy)) / (center - border);
      const area = Math.sin(dx * .49 + dy * .23) * .7 + Math.cos(dy * .43 - dx * .19) * .3;
      const detail = ((x * 19 + y * 37 + x * y * 11) % 17) / 17;
      // Nearby tiles tend to advance together, while different sides lag or catch up.
      const grayAt = ring * (.26 + .07 * area + .05 * detail);
      const wave = .12 + ring * .72 + Math.min(1, ring * 3) * (.18 * area + .05 * detail);
      const whiteAt = Math.max(grayAt + .07, Math.floor(wave * 12) / 12 + .035 * detail);
      const greenAt = Math.max(grayAt, whiteAt - (.07 + .09 * detail));
      tiles.push({ x, y, grayAt, greenAt, whiteAt, shade: -1 });
    }
  }
  const lastTile = Math.max(...tiles.map(tile => tile.whiteAt));
  let completed = 0;
  let displayed = 0;

  function draw(progress) {
    for (const tile of tiles) {
      if (progress < tile.grayAt) continue;
      const shade = progress >= tile.whiteAt ? 2 : progress >= tile.greenAt ? 1 : 0;
      if (shade === tile.shade) continue;
      tile.shade = shade;
      if (shade === 2) completed++;
      if (context) {
        context.fillStyle = palette[shade];
        context.fillRect(tile.x * cell, tile.y * cell, cell, cell);
      }
    }
    const value = Math.floor(completed * 100 / tiles.length);
    if (value !== displayed) {
      displayed = value;
      percent.textContent = `${value}%`;
    }
  }

  const start = performance.now();
  const duration = 4000;
  const fillDuration = duration - 220;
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
    const canEnter = reduced ? ready : elapsed >= duration;
    const progress = reduced ? 1 : Math.min(1, elapsed / fillDuration);
    draw(progress * lastTile);
    if (canEnter) close();
    else frame = requestAnimationFrame(tick);
  }

  skip.addEventListener("click", close, { once: true });
  window.addEventListener("keydown", dismissOnEscape);
  entry.hidden = false;
  deadline = window.setTimeout(close, reduced ? 7000 : duration + 500);
  if (reduced && hero) {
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
