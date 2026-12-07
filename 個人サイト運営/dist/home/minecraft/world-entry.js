"use strict";

(() => {
  const entry = document.querySelector("[data-world-entry]");
  if (!entry || location.hash || document.visibilityState === "hidden") return;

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
  const greenRadius = 5;
  const whiteRadius = 3;
  const whiteTiles = (whiteRadius * 2 + 1) ** 2;
  const palette = ["#929a95", "#74b468", "#e7ebe3"];
  const tiles = [];
  let lastTile = 0;

  for (let y = border; y < size - border; y++) {
    for (let x = border; x < size - border; x++) {
      const dx = x - center;
      const dy = y - center;
      const distance = Math.max(Math.abs(dx), Math.abs(dy));
      const ring = distance / (center - border);
      const area = Math.sin(dx * .49 + dy * .23) * .7 + Math.cos(dy * .43 - dx * .19) * .3;
      const detail = ((x * 19 + y * 37 + x * y * 11) % 17) / 17;
      // Nearby tiles tend to advance together, while different sides lag or catch up.
      const grayAt = ring * (.26 + .07 * area + .05 * detail);
      const stages = [grayAt];
      if (distance <= greenRadius) {
        const greenAt = .12 + (distance / greenRadius) * (.38 + .11 * area) + .045 * detail;
        stages.push(Math.max(grayAt + .05, greenAt));
      }
      if (distance <= whiteRadius) {
        const wave = .18 + (distance / whiteRadius) * (.60 + .24 * area + .045 * detail);
        const whiteAt = Math.floor(wave * 12) / 12 + .06 * detail;
        stages.push(Math.max(stages[1] + .08, whiteAt));
      }
      lastTile = Math.max(lastTile, stages.at(-1));
      tiles.push({ x, y, stages, shade: -1 });
    }
  }
  let completed = 0;
  let displayed = 0;

  function draw(progress) {
    for (const tile of tiles) {
      let shade = tile.shade;
      while (shade + 1 < tile.stages.length && progress >= tile.stages[shade + 1]) shade++;
      if (shade === tile.shade) continue;
      tile.shade = shade;
      if (shade === 2) completed++;
      if (context) {
        context.fillStyle = palette[shade];
        context.fillRect(tile.x * cell, tile.y * cell, cell, cell);
      }
    }
    const value = Math.floor(completed * 100 / whiteTiles);
    if (value !== displayed) {
      displayed = value;
      percent.textContent = `${value}%`;
    }
  }

  const start = performance.now();
  const duration = 4000;
  const fillDuration = duration - 220;
  let ready = !reduced;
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
  function waitForHero(now) {
    const hero = document.querySelector("#hero .hero-scene");
    if (!hero && document.readyState === "loading") {
      frame = requestAnimationFrame(waitForHero);
      return;
    }
    const markReady = () => { ready = true; };
    if (!hero) markReady();
    else if (typeof hero.decode === "function") hero.decode().then(markReady, markReady);
    else if (hero.complete) markReady();
    else {
      hero.addEventListener("load", markReady, { once: true });
      hero.addEventListener("error", markReady, { once: true });
    }
    tick(now);
  }

  frame = requestAnimationFrame(reduced ? waitForHero : tick);
})();
