"use strict";

(() => {
  const exhibits = [...document.querySelectorAll("[data-slideshow]")];
  if (!exhibits.length) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const updates = new Map();
  function watchVisibility(threshold) {
    if (!("IntersectionObserver" in window)) return null;
    return new IntersectionObserver(entries => {
      for (const entry of entries) updates.get(entry.target)(entry.intersectionRatio >= threshold);
    }, { threshold });
  }
  const photoObserver = watchVisibility(.22);
  const bookObserver = watchVisibility(.4);

  function prepareBook(exhibit) {
    const left = exhibit.querySelector("[data-book-left]");
    const still = exhibit.querySelector("[data-book-still]");
    const shadow = exhibit.querySelector("[data-book-shadow]");
    const leaf = exhibit.querySelector("[data-book-leaf]");
    const front = leaf.querySelector("[data-book-front]");
    const back = leaf.querySelector("[data-book-back]");
    let turning;
    let lighting;

    function printPage(page, artwork, detail) {
      const photo = artwork.cloneNode(true);
      const image = photo.matches("img") ? photo : photo.querySelector("img");
      photo.hidden = false;
      image.loading = "eager";
      if (page.hasAttribute("aria-hidden") || page !== left) image.alt = "";
      page.classList.toggle("book-detail", detail);
      page.replaceChildren(photo);
    }

    function settle() {
      turning?.cancel();
      lighting?.cancel();
      turning = undefined;
      lighting = undefined;
      leaf.hidden = true;
      still.hidden = true;
      shadow.hidden = true;
      for (const page of [front, back, still]) page.replaceChildren();
    }

    function turn(step, previous, next) {
      settle();
      printPage(left, next.left, true);
      if (reducedMotion.matches || typeof leaf.animate !== "function") return;

      const forward = step > 0;
      exhibit.classList.toggle("turn-backward", !forward);
      printPage(still, forward ? previous.left : previous.right, forward);
      printPage(front, forward ? previous.right : previous.left, !forward);
      printPage(back, forward ? next.left : next.right, forward);
      still.hidden = false;
      leaf.hidden = false;
      shadow.hidden = false;
      const angle = forward ? -180 : 180;
      const duration = 860;
      const animation = leaf.animate([
        { transform: "rotateY(0deg)" },
        { transform: `rotateY(${angle * .49}deg) translateZ(2px)`, offset: .46 },
        { transform: `rotateY(${angle}deg)` },
      ], { duration, easing: "cubic-bezier(.38, .05, .25, 1)", fill: "forwards" });
      lighting = shadow.animate([
        { opacity: 0, transform: "scaleX(.15)" },
        { opacity: .72, transform: "scaleX(.75)", offset: .56 },
        { opacity: 0, transform: "scaleX(1)" },
      ], { duration, fill: "both" });
      turning = animation;
      animation.finished.then(() => {
        if (turning === animation) settle();
      }, () => {});
    }

    return { turn, settle };
  }

  for (const exhibit of exhibits) {
    const slides = [...exhibit.querySelectorAll("[data-slide]")];
    const aperture = exhibit.querySelector(".exhibit-aperture");
    const controls = exhibit.querySelector("[data-controls]");
    const caption = exhibit.querySelector("[data-slide-caption]");
    const count = exhibit.querySelector("[data-slide-count]");
    const status = exhibit.querySelector("[data-slide-status]");
    const auto = exhibit.querySelector("[data-auto]");
    const gallery = exhibit.hasAttribute("data-gallery-photos");
    const interval = Number(exhibit.dataset.interval);
    const autoDelay = Number.isFinite(interval) && interval >= 1000 ? interval : (gallery ? 4000 : 6500);
    const book = exhibit.hasAttribute("data-book") ? prepareBook(exhibit) : null;
    const pairedBook = exhibit.hasAttribute("data-book-pairs");
    const observer = gallery ? photoObserver : bookObserver;
    const observed = gallery ? aperture : exhibit;
    const picks = exhibit.querySelector("[data-photo-picks]");
    const pickButtons = [...(picks?.querySelectorAll("[data-photo-index]") || [])];
    let current = 0;
    let transition;
    let timer;
    let inView = false;
    let paused = false;
    let hovering = false;

    function canAdvance() {
      const focus = document.activeElement;
      const focusPauses = !gallery || focus?.matches(":focus-visible");
      return inView && !paused && !hovering && !exhibit.hidden && !document.hidden && !reducedMotion.matches &&
        !(focusPauses && ((focus !== auto && controls.contains(focus)) || picks?.contains(focus)));
    }

    function schedule() {
      window.clearTimeout(timer);
      if (!canAdvance()) return;
      timer = window.setTimeout(() => {
        if (canAdvance()) advance(1);
      }, autoDelay);
    }

    function preloadAdjacent() {
      const next = slides[(current + 1) % slides.length];
      for (const image of next.querySelectorAll("img")) image.loading = "eager";
      if (book || gallery) {
        const previous = slides[(current + slides.length - 1) % slides.length];
        for (const image of previous.querySelectorAll("img")) image.loading = "eager";
      }
    }

    function spread(index) {
      const slide = slides[index];
      return {
        right: slide.firstElementChild,
        left: pairedBook ? slide.querySelector("[data-book-pair-left]") : slides[(index + 1) % slides.length].firstElementChild,
      };
    }

    function settle() {
      const running = transition;
      transition = undefined;
      running?.cancel();
      slides.forEach((slide, index) => {
        slide.hidden = index !== current;
        slide.classList.remove("is-incoming");
      });
    }

    function advance(step, announce = false) {
      const previous = current;
      if (gallery) settle();
      current = (current + step + slides.length) % slides.length;
      const slide = slides[current];
      if (current === previous) return;
      slides[previous].classList.remove("is-changing");
      slide.hidden = false;
      if (gallery && !reducedMotion.matches && typeof slide.animate === "function") {
        slide.classList.add("is-incoming");
        slides[previous].setAttribute("aria-hidden", "true");
        const animation = slide.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 560, easing: "cubic-bezier(.22, 1, .36, 1)",
        });
        transition = animation;
        animation.finished.then(() => {
          if (transition === animation) settle();
        }, () => {});
      } else {
        slides[previous].hidden = true;
        if (book) book.turn(step, spread(previous), spread(current));
        else slide.classList.add("is-changing");
      }
      slide.removeAttribute("aria-hidden");
      pickButtons[previous]?.setAttribute("aria-pressed", "false");
      pickButtons[current]?.setAttribute("aria-pressed", "true");
      caption.textContent = slide.dataset.caption;
      count.textContent = `${current + 1} / ${slides.length}`;
      if (announce) {
        const description = slide.dataset.caption || slide.querySelector("img").alt;
        status.textContent = [count.textContent, description].filter(Boolean).join(" · ");
      }
      if (inView) preloadAdjacent();
      schedule();
    }

    function updateAutoControl() {
      auto.hidden = !observer || reducedMotion.matches;
      const label = paused ? auto.dataset.play : auto.dataset.pause;
      if (gallery) {
        auto.setAttribute("aria-label", label);
        auto.toggleAttribute("data-paused", paused);
      } else {
        auto.textContent = label;
      }
      schedule();
    }

    controls.querySelector("[data-previous]").addEventListener("click", () => advance(-1, true));
    controls.querySelector("[data-next]").addEventListener("click", () => advance(1, true));
    for (const pick of pickButtons) {
      pick.addEventListener("click", () => advance(Number(pick.dataset.photoIndex) - current, true));
    }
    auto.addEventListener("click", () => {
      paused = !paused;
      updateAutoControl();
    });
    const artwork = book ? exhibit.querySelector(".book-spread") : aperture;
    if (book || gallery) {
      let touch;
      artwork.addEventListener("pointerdown", event => {
        if (event.pointerType === "touch" && event.isPrimary) {
          touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
        }
      });
      artwork.addEventListener("pointerup", event => {
        if (touch?.id !== event.pointerId) return;
        const horizontal = event.clientX - touch.x;
        const vertical = event.clientY - touch.y;
        touch = undefined;
        if (Math.abs(horizontal) >= Math.max(38, Math.abs(vertical) * 1.4)) {
          advance(horizontal < 0 ? 1 : -1, true);
        }
      });
      artwork.addEventListener("pointercancel", () => { touch = undefined; });
    }
    if (!gallery) {
      artwork.addEventListener("pointerenter", event => {
        if (event.pointerType !== "mouse") return;
        hovering = true;
        schedule();
      });
      artwork.addEventListener("pointerleave", () => {
        hovering = false;
        schedule();
      });
    }
    controls.addEventListener("focusin", schedule);
    controls.addEventListener("focusout", () => queueMicrotask(schedule));
    picks?.addEventListener("focusin", schedule);
    picks?.addEventListener("focusout", () => queueMicrotask(schedule));
    document.addEventListener("visibilitychange", schedule);
    reducedMotion.addEventListener("change", event => {
      if (event.matches) {
        book?.settle();
        if (gallery) settle();
      }
      updateAutoControl();
    });
    if (observer) {
      updates.set(observed, visible => {
        inView = visible;
        if (inView) preloadAdjacent();
        schedule();
      });
      observer.observe(observed);
    }
    updateAutoControl();
    controls.hidden = false;
    if (gallery) count.hidden = false;
    if (picks) picks.hidden = false;
  }
})();
