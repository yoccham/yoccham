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

  const size = 19;
  const cell = 7;
  const palette = {
    water: ["#254753", "#396574", "#487883"],
    shore: ["#928a54", "#b4a368"],
    meadow: ["#6e8a4c", "#7e9855", "#8aa15f"],
    forest: ["#365948", "#447455", "#527e57"],
    ridge: ["#8c7a60", "#a29478", "#b5a88d"]
  };

  function terrain(x, y) {
    const channel = 8.7 + Math.sin(y * .31 + .1) * 2.1 + Math.cos(y * .18) * 1.1;
    const distance = Math.abs(x - channel);
    const grain = (x * 97 + y * 53 + x * y * 31) % 101 / 101;
    const height = Math.sin(x * .32 + y * .18) * .52 + Math.cos(y * .42 - x * .16) * .38;
    const zone = distance < 1.20 ? "water" : distance < 2.08 ? "shore" :
      height + grain * .18 > .58 ? "ridge" :
      height < .03 ? "forest" : "meadow";
    return palette[zone][Math.floor(grain * palette[zone].length)];
  }

  const tiles = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - 8;
      const dy = y - 12;
      const rank = Math.hypot(dx, dy) + ((x * 29 + y * 17) % 8) * .23;
      tiles.push({ x, y, color: terrain(x, y), rank });
    }
  }
  tiles.sort((a, b) => a.rank - b.rank);

  function draw(until) {
    if (!context) return;
    while (drawn < until) {
      const tile = tiles[drawn++];
      context.fillStyle = tile.color;
      context.fillRect(tile.x * cell, tile.y * cell, cell - 1, cell - 1);
    }
  }

  const start = performance.now();
  const minimum = reduced ? 0 : 1050;
  const latest = 2750;
  let drawn = 0;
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
    const portion = reduced || canEnter ? 1 :
      Math.min(.94, .08 + .86 * elapsed / 1400);
    draw(Math.floor(tiles.length * portion));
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
