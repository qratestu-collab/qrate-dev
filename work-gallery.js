/* Homepage "What we make": expanding photo panels.
   Desktop: the active panel opens wide, the others wait as photo strips; hovering
   or clicking a strip opens it. Phone (760px and below): a native scroll-snap row
   of cards you swipe. Both advance on their own every few seconds and pause on
   hover, keyboard focus, a hidden tab, off-screen, or the pause button.
   Reduced motion starts paused. No library needed. */
(() => {
  const gallery = document.querySelector('[data-work-gallery]');
  if (!gallery) return;
  const row = gallery.querySelector('.wm-track');
  const panels = [...row.querySelectorAll('.wm-panel')];
  const n = panels.length;
  if (n < 2) return;
  const dots = gallery.querySelector('.wm-dots');
  const pauseBtn = gallery.querySelector('.wm-pause');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = matchMedia('(max-width: 760px)');
  const DUR = 6000;

  dots.innerHTML = panels.map(p => {
    const name = p.querySelector('.wm-client').textContent.trim();
    return `<button type="button" aria-label="Show ${name}"></button>`;
  }).join('');
  const dotBtns = [...dots.children];

  let cur = 0, elapsed = 0, last = performance.now(), programmatic = false, scrollTimer;
  let userPaused = reduce.matches;
  const holds = new Set();

  const mark = i => {
    panels.forEach((p, k) => {
      p.classList.toggle('is-active', k === i);
      if (k !== i) p.style.removeProperty('--p');
      p.querySelector('.wm-body').inert = !phone.matches && k !== i;
    });
    dotBtns.forEach((d, k) => { d.classList.toggle('is-active', k === i); d.setAttribute('aria-current', k === i ? 'true' : 'false'); });
  };
  const padLeft = () => parseFloat(getComputedStyle(row).paddingLeft) || 0;
  const show = (i, scroll = true) => {
    i = (i + n) % n;
    elapsed = 0;
    if (i === cur && panels[i].classList.contains('is-active')) return;
    cur = i;
    mark(i);
    if (phone.matches && scroll) {
      programmatic = true;
      row.scrollTo({ left: panels[i].offsetLeft - padLeft(), behavior: reduce.matches ? 'auto' : 'smooth' });
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => { programmatic = false; }, 800);
    }
  };

  /* Desktop: hover or click a strip to open it */
  panels.forEach((p, i) => {
    p.addEventListener('pointerenter', e => { if (!phone.matches && e.pointerType === 'mouse') show(i); });
    p.addEventListener('click', e => { if (!phone.matches && i !== cur) { e.preventDefault(); show(i); } });
  });
  dotBtns.forEach((d, i) => d.addEventListener('click', () => show(i)));

  /* Phone: a swipe of the user's own decides which card is current */
  row.addEventListener('scroll', () => {
    if (!phone.matches || programmatic) return;
    const x = row.scrollLeft + padLeft();
    let best = 0;
    panels.forEach((p, k) => { if (Math.abs(p.offsetLeft - x) < Math.abs(panels[best].offsetLeft - x)) best = k; });
    if (best !== cur) { cur = best; mark(best); }
    elapsed = 0;
  }, { passive: true });
  phone.addEventListener('change', () => mark(cur));

  /* Arrow keys */
  gallery.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.target.closest('input, textarea')) return;
    e.preventDefault();
    show(cur + (e.key === 'ArrowRight' ? 1 : -1));
  });

  /* Autoplay */
  const hold = (k, on) => { if (on) holds.add(k); else holds.delete(k); };
  gallery.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hold('hover', true); });
  gallery.addEventListener('pointerleave', () => hold('hover', false));
  row.addEventListener('touchstart', () => hold('touch', true), { passive: true });
  row.addEventListener('touchend', () => { hold('touch', false); elapsed = 0; }, { passive: true });
  gallery.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) hold('focus', true); });
  gallery.addEventListener('focusout', e => { if (!gallery.contains(e.relatedTarget)) hold('focus', false); });
  document.addEventListener('visibilitychange', () => hold('hidden', document.hidden));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([en]) => hold('off', !en.isIntersecting), { threshold: .25 });
    io.observe(row);
  }
  const syncPause = () => {
    gallery.classList.toggle('is-paused', userPaused);
    pauseBtn.setAttribute('aria-label', userPaused ? 'Play the slideshow' : 'Pause the slideshow');
  };
  pauseBtn.hidden = false;
  pauseBtn.addEventListener('click', () => { userPaused = !userPaused; syncPause(); });
  reduce.addEventListener('change', e => { if (e.matches) { userPaused = true; syncPause(); } });

  const tick = now => {
    if (!userPaused && holds.size === 0) {
      elapsed += now - last;
      if (elapsed >= DUR) show(cur + 1);
    }
    last = now;
    panels[cur].style.setProperty('--p', Math.min(1, elapsed / DUR));
    requestAnimationFrame(tick);
  };

  mark(0);
  syncPause();
  gallery.classList.add('wm-ready');
  requestAnimationFrame(tick);
})();
