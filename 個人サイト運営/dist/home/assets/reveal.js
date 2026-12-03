"use strict";

const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

if (!motion.matches && "IntersectionObserver" in window) {
  const works = [...document.querySelectorAll("[data-reveal]")];
  const pending = new Set();
  let nextStart = 0;

  const observer = new IntersectionObserver(entries => {
    const entering = new Set(entries.filter(entry => entry.isIntersecting).map(entry => entry.target));
    const now = performance.now();
    for (const work of works) {
      if (!entering.has(work) || !pending.delete(work)) continue;
      observer.unobserve(work);
      work.classList.remove("reveal-pending");
      const start = Math.max(now, nextStart);
      work.style.setProperty("--reveal-delay", (start - now) + "ms");
      work.classList.add("is-revealing");
      nextStart = start + 80;
    }
  }, { threshold: .12 });

  function showImmediately(work) {
    if (!work) return;
    if (pending.delete(work)) observer.unobserve(work);
    work.classList.remove("reveal-pending", "is-revealing");
    work.style.removeProperty("--reveal-delay");
  }

  for (const work of works) {
    if (work.getBoundingClientRect().top < window.innerHeight || work.matches(":focus-within, :target")) continue;
    pending.add(work);
    work.classList.add("reveal-pending");
    observer.observe(work);
  }

  document.addEventListener("focusin", event => showImmediately(event.target.closest("[data-reveal]")));
  window.addEventListener("hashchange", () => showImmediately(document.querySelector(":target")?.closest("[data-reveal]")));
  document.addEventListener("animationend", event => {
    if (event.animationName === "project-enter") showImmediately(event.target);
  });
  motion.addEventListener("change", event => {
    if (!event.matches) return;
    observer.disconnect();
    works.forEach(showImmediately);
  });
}
