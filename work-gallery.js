/* Homepage "What we make" photo-card carousel.
   Native scroll-snap does the work; GSAP (when present and motion is allowed)
   adds eased glides, mouse dragging, an entrance as the section scrolls in, and caption reveals. */
(() => {
  const gallery = document.querySelector('[data-work-gallery]');
  if (!gallery) return;
  const track = gallery.querySelector('.wm-track');
  const cards = [...track.querySelectorAll('.wm-card')];
  if (cards.length < 2) return;
  const bar = gallery.querySelector('.wm-progress span');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let glide, aim = 0, active = 0;

  const canAnimate = () => !!window.gsap && !reduce.matches;
  const max = () => Math.max(0, track.scrollWidth - track.clientWidth);
  const leftOf = i => Math.min(max(), cards[i].offsetLeft - cards[0].offsetLeft);
  const indexAt = left => {
    if (left >= max() - 2) return cards.length - 1;
    let best = 0;
    cards.forEach((c, i) => { if (Math.abs(leftOf(i) - left) < Math.abs(leftOf(best) - left)) best = i; });
    return best;
  };

  const reveal = card => {
    if (!canAnimate()) return;
    const bits = card.querySelectorAll('.wm-client, h3, .wm-copy, .wm-chips li, .wm-link');
    gsap.killTweensOf(bits);
    gsap.fromTo(bits, { y: 16, autoAlpha: 0 }, {
      y: 0, autoAlpha: 1, duration: .6, ease: 'power3.out', stagger: .05, delay: .25,
      clearProps: 'transform,opacity,visibility',
    });
  };

  const sync = () => {
    const left = glide ? aim : track.scrollLeft;
    const i = indexAt(left);
    const p = max() ? track.scrollLeft / max() : 1;
    bar.style.transform = `scaleX(${1 / cards.length + p * (1 - 1 / cards.length)})`;
    if (i !== active) { active = i; if (!glide) reveal(cards[i]); }
    cards.forEach((c, n) => { c.classList.toggle('is-active', n === active); c.classList.toggle('is-before', n < active); });
  };

  const stopGlide = () => {
    if (!glide) return;
    glide.kill();
    glide = null;
    track.style.scrollSnapType = '';
  };
  const goTo = (i, duration = .9) => {
    i = Math.max(0, Math.min(cards.length - 1, i));
    const left = leftOf(i);
    if (!canAnimate()) {
      track.scrollTo({ left, behavior: reduce.matches ? 'auto' : 'smooth' });
      return;
    }
    stopGlide();
    aim = left;
    const target = indexAt(left);
    if (target !== active) { active = target; reveal(cards[target]); }
    track.style.scrollSnapType = 'none';
    glide = gsap.to(track, {
      scrollLeft: left, duration, ease: 'power3.inOut',
      onUpdate: sync,
      onComplete: () => { glide = null; track.style.scrollSnapType = ''; sync(); },
    });
    sync();
  };
  const current = () => indexAt(glide ? aim : track.scrollLeft);
  const move = dir => {
    const left = glide ? aim : track.scrollLeft;
    if ((dir < 0 && left <= 2) || (dir > 0 && left >= max() - 2)) return;
    goTo(current() + dir);
  };

  const manual = dir => move(dir);

  // A card at the side comes into focus first; a second click opens it.
  cards.forEach((card, i) => card.addEventListener('click', e => {
    const r = card.getBoundingClientRect(), t = track.getBoundingClientRect();
    if (i === active || (r.left >= t.left - 2 && r.right <= t.right + 2 && i > active)) return; // fully in view: open it
    e.preventDefault();
    goTo(i);
  }));
  track.addEventListener('scroll', () => { if (!glide) sync(); }, { passive: true });
  track.addEventListener('pointerdown', stopGlide, { passive: true });
  track.addEventListener('wheel', e => { if (e.deltaX || e.shiftKey) stopGlide(); }, { passive: true });
  track.addEventListener('keydown', e => {
    if (e.target !== track || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    manual(e.key === 'ArrowLeft' ? -1 : 1);
  });

  /* Mouse drag (touch and trackpads scroll natively) */
  let drag = null, dragged = false;
  track.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, left: track.scrollLeft, moved: false, start: active };
    dragged = false;
  });
  window.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    if (!drag.moved) { drag.moved = true; track.classList.add('is-dragging'); }
    track.scrollLeft = drag.left - dx;
  });
  window.addEventListener('pointerup', e => {
    if (!drag) return;
    const { moved, x, start } = drag;
    drag = null;
    track.classList.remove('is-dragging');
    if (!moved) return;
    dragged = true;
    const dx = e.clientX - x, from = indexAt(track.scrollLeft);
    goTo(Math.abs(dx) > 60 ? (dx < 0 ? Math.max(from, start + 1) : Math.min(from, start - 1)) : from);
  });
  track.addEventListener('click', e => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
  track.addEventListener('dragstart', e => e.preventDefault());

  reduce.addEventListener('change', e => { if (e.matches) stopGlide(); });
  new ResizeObserver(sync).observe(track);

  /* Entrance: cards rise in one after another the first time the section shows */
  let entered = false;
  const enter = () => {
    if (entered || !canAnimate()) return;
    entered = true;
    gsap.from(cards, { y: 70, autoAlpha: 0, duration: 1.1, ease: 'power3.out', stagger: .1, clearProps: 'transform,opacity,visibility,transition',
      onStart() { cards.forEach(c => { c.style.transition = 'none'; }); } });
    cards.forEach((c, i) => {
      const img = c.querySelector('.wm-img');
      const z = parseFloat(getComputedStyle(img).getPropertyValue('--z')) || 1.12;
      gsap.fromTo(img, { scale: z + .25, transition: 'none' },
        { scale: z, duration: 1.7, ease: 'expo.out', delay: i * .1, clearProps: 'transform,transition' });
    });
  };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) enter();
    }, { threshold: 0 }).observe(track);
  }

  gallery.classList.add('wm-ready');
  sync();
})();
