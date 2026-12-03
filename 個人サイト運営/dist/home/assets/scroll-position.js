"use strict";

(() => {
  const page = document.scrollingElement;
  const forcedColors = matchMedia("(forced-colors: active)");
  if (!page || !CSS.supports("scrollbar-width: none")) return;

  const ruler = document.createElement("div");
  ruler.className = "portfolio-scroll-ruler";
  ruler.hidden = true;
  ruler.innerHTML = `
    <div class="portfolio-scroll-track">
      <div class="portfolio-scroll-ticks" aria-hidden="true">
        <i></i><i></i><i></i><i></i><i></i>
      </div>
      <progress max="100" value="0" aria-hidden="true"></progress>
      <input type="range" min="0" max="100" value="0" aria-orientation="vertical">
    </div>
    <span aria-hidden="true">00%</span>`;
  const meter = ruler.querySelector("progress");
  const control = ruler.querySelector("input");
  const number = ruler.querySelector("span");
  control.setAttribute("aria-label", document.documentElement.lang.startsWith("ja") ? "ページ内のスクロール位置" : "Scroll position");
  document.body.append(ruler);

  let frame = 0;
  function update() {
    frame = 0;
    const travel = page.scrollHeight - page.clientHeight;
    const visible = travel > 0 && !forcedColors.matches && getComputedStyle(ruler).position === "fixed";
    ruler.hidden = !visible;
    page.classList.toggle("has-portfolio-scroll-ruler", visible);
    if (!visible) return;
    const value = Math.round(Math.max(0, Math.min(100, page.scrollTop * 100 / travel)));
    const label = String(value).padStart(2, "0") + "%";
    meter.value = value;
    if (!control.matches(":active")) control.value = String(value);
    control.setAttribute("aria-valuetext", label);
    number.textContent = label;
  }

  function queue() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  control.addEventListener("input", () => {
    page.scrollTo({ top: (page.scrollHeight - page.clientHeight) * control.valueAsNumber / 100, behavior: "instant" });
    queue();
  });
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  window.addEventListener("pageshow", queue);
  forcedColors.addEventListener("change", queue);
  if ("ResizeObserver" in window) new ResizeObserver(queue).observe(document.body);
  update();
})();
