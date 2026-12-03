(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const scrollRoot = document.scrollingElement;

  function setupExperienceBar() {
    const rail = document.createElement('aside');
    rail.className = 'xp-rail';
    rail.hidden = true;
    rail.innerHTML = `
      <span class="xp-level" aria-hidden="true">0</span>
      <div class="xp-track">
        <span class="xp-fill" aria-hidden="true"></span>
        <span class="xp-cursor" aria-hidden="true"></span>
        <input class="xp-range" type="range" min="0" max="1000" value="0" aria-label="ページのスクロール（経験値）">
      </div>`;
    document.body.append(rail);
    const level = rail.querySelector('.xp-level');
    const track = rail.querySelector('.xp-track');
    const range = rail.querySelector('.xp-range');
    const activeOrbs = new Set();
    let previousProgress = 0;
    let frame = 0;
    let allowOrbs = false;
    let pageReady = false;

    const maxScroll = () => Math.max(0, scrollRoot.scrollHeight - scrollRoot.clientHeight);

    function releaseOrbs(amount, progress) {
      if (reducedMotion.matches || typeof rail.animate !== 'function') return;
      const rect = track.getBoundingClientRect();
      const endX = rect.x + rect.width / 2;
      const endY = rect.y + rect.height * progress;
      const count = Math.min(amount, 4, 8 - activeOrbs.size);
      for (let i = 0; i < count; i++) {
        const size = 10 + Math.random() * 9;
        const startX = Math.max(18, endX - 32 - Math.random() * Math.min(490, innerWidth * .72));
        const startY = Math.max(30, Math.min(innerHeight - 24, endY + (Math.random() < .5 ? -1 : 1) * (32 + Math.random() * 100)));
        const orb = document.createElement('span');
        orb.className = 'xp-orb';
        orb.setAttribute('aria-hidden', 'true');
        orb.style.setProperty('--orb-size', `${size}px`);
        document.body.append(orb);
        activeOrbs.add(orb);
        const animation = orb.animate([
          { transform: `translate(${startX}px,${startY}px) scale(.6)`, opacity: .32 },
          { transform: `translate(${startX + (endX - startX) * .51}px,${endY - 15}px) scale(1)`, opacity: 1, offset: .58 },
          { transform: `translate(${endX - size / 2}px,${endY - size / 2}px) scale(.18)`, opacity: .08 }
        ], { duration: 420 + Math.random() * 350, easing: 'ease-in', fill: 'both' });
        function remove() {
          activeOrbs.delete(orb);
          orb.remove();
        }
        animation.onfinish = remove;
        animation.oncancel = remove;
      }
    }

    function update(collect) {
      const max = maxScroll();
      rail.hidden = max <= 1;
      document.documentElement.classList.toggle('world-xp-ready', !rail.hidden);
      const progress = max <= 1 ? 0 : max - scrollRoot.scrollTop <= 1 ? 1 : Math.max(0, scrollRoot.scrollTop / max);
      const nextMilestone = Math.floor(progress * 30);
      const crossed = nextMilestone - Math.floor(previousProgress * 30);
      track.style.setProperty('--xp-progress', `${progress * 100}%`);
      range.value = String(Math.round(progress * 1000));
      range.setAttribute('aria-valuetext', `${Math.round(progress * 100)}%`);
      level.textContent = String(nextMilestone);
      rail.classList.toggle('xp-complete', progress === 1);
      if (collect && pageReady && crossed > 0 && !rail.hidden) releaseOrbs(crossed, progress);
      previousProgress = progress;
    }

    function schedule(collect = false) {
      allowOrbs ||= collect;
      if (!frame) {
        frame = requestAnimationFrame(() => {
          update(allowOrbs);
          allowOrbs = false;
          frame = 0;
        });
      }
    }

    range.addEventListener('input', () => {
      window.scrollTo({ top: maxScroll() * Number(range.value) / 1000, behavior: 'instant' });
    });
    reducedMotion.addEventListener('change', event => {
      if (event.matches) {
        for (const orb of activeOrbs) {
          for (const animation of orb.getAnimations()) animation.cancel();
        }
      }
    });
    window.addEventListener('scroll', () => schedule(true), { passive: true });
    window.addEventListener('resize', () => schedule(), { passive: true });
    window.addEventListener('pageshow', () => {
      pageReady = true;
      update(false);
    });
    if ('ResizeObserver' in window) new ResizeObserver(() => schedule()).observe(document.body);
    update(false);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      pageReady = true;
      update(false);
    }));
  }

  function addDecorations() {
    const scenes = [
      ['#hero', [
        ['creeper', 'peek', 'peek', 92],
        ['iron_pickaxe', 'left hero', 'loot', 54], ['diamond', 'right hero', 'loot', 36]
      ]],
      ['#about', [['chicken', 'left', 'flee', 59], ['poppy', 'right high', 'loot', 35]]],
      ['#history', [['fox', 'right', 'flee', 76]]],
      ['#redstone', [['redstone', 'right high', 'loot', 43]]],
      ['#bgm', [['music_disc_cat', 'left high', 'loot', 40], ['note_block', 'right', 'loot', 32]]],
      ['#mods', [['amethyst_shard', 'right high', 'loot', 39], ['bee', 'left', 'flee', 64]]],
      ['.music-hero:not(.sounds-hero, .history-hero, .circuit-hero)', [['diamond', 'left hero', 'loot', 33], ['amethyst_shard', 'right hero', 'loot', 46], ['creeper', 'peek', 'peek', 79]]],
      ['.sounds-hero', [['allay', 'right hero', 'flee', 79], ['note_block', 'left hero', 'loot', 39]]],
      ['#mob-sounds', [['frog', 'right high', 'flee', 65]]],
      ['.circuit-hero', [['redstone', 'left hero', 'loot', 34], ['magma_cube', 'right hero', 'flee', 58], ['slime_ball', 'right high', 'loot', 35]]],
      ['.history-hero', [['fox', 'right hero', 'flee', 72], ['gold_ingot', 'left hero', 'loot', 36]]],
      ['.guide-hero', [['amethyst_shard', 'right hero', 'loot', 40], ['bee', 'peek', 'peek', 77]]],
      ['.guide-section#explore', [['ender_eye', 'right', 'loot', 29]]]
    ];
    for (const [selector, props] of scenes) {
      const scene = document.querySelector(selector);
      if (!scene) continue;
      if (getComputedStyle(scene).position === 'static') scene.classList.add('world-scene');
      for (const [name, position, behavior, size] of props) {
        const sprite = document.createElement('span');
        sprite.className = ['world-prop', ...new Set([behavior, ...position.split(' ')].map(kind => `world-prop--${kind}`))].join(' ');
        sprite.style.setProperty('--prop-size', `${size}px`);
        sprite.setAttribute('aria-hidden', 'true');
        if (behavior !== 'loot') sprite.dataset.worldMob = behavior;
        const image = document.createElement('img');
        image.src = `assets/world/${name}.png`;
        image.alt = '';
        image.decoding = 'async';
        if (selector.startsWith('#') && selector !== '#hero') image.loading = 'lazy';
        sprite.append(image);
        scene.append(sprite);
      }
    }
  }

  function setupMobReactions() {
    const sprites = [...document.querySelectorAll('[data-world-mob]')];
    if (!sprites.length) return;
    const reactions = new WeakMap();
    let pointer;
    let pointerFrame = 0;

    function react(sprite, x, rect) {
      if (reactions.has(sprite) || reducedMotion.matches) return;
      const away = x < rect.left + rect.width / 2 ? 1 : -1;
      sprite.style.setProperty('--world-away', `${away * Math.min(85, innerWidth * .18)}px`);
      sprite.classList.remove('world-resting');
      sprite.classList.add('world-reacting');
      reactions.set(sprite, window.setTimeout(() => {
        sprite.classList.remove('world-reacting');
        sprite.classList.add('world-resting');
        reactions.delete(sprite);
      }, sprite.dataset.worldMob === 'peek' ? 800 : 1150));
    }
    function nearSprites(x, y, radius) {
      for (const sprite of sprites) {
        const rect = sprite.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > innerHeight) continue;
        const dx = Math.max(rect.left - x, 0, x - rect.right);
        const dy = Math.max(rect.top - y, 0, y - rect.bottom);
        if (Math.hypot(dx, dy) <= radius) react(sprite, x, rect);
      }
    }
    window.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
      pointer = event;
      if (!pointerFrame) pointerFrame = requestAnimationFrame(() => {
        nearSprites(pointer.clientX, pointer.clientY, 54);
        pointerFrame = 0;
      });
    }, { passive: true });
    window.addEventListener('pointerup', event => {
      if (event.pointerType !== 'mouse') nearSprites(event.clientX, event.clientY, 15);
    }, { passive: true });
  }

  if (scrollRoot) setupExperienceBar();
  addDecorations();
  setupMobReactions();
})();
