// Homepage viewfinder: pick a frame from the contact sheet to show it in the hero.
(() => {
  const root = document.querySelector('[data-viewfinder]');
  if (!root) return;
  const img = root.querySelector('[data-frame-img]');
  const caption = root.querySelector('[data-frame-caption]');
  const thumbs = [...root.querySelectorAll('.hq-thumb')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  const show = (thumb) => {
    if (thumb.getAttribute('aria-pressed') === 'true') return;
    thumbs.forEach((t) => t.setAttribute('aria-pressed', String(t === thumb)));
    const next = new Image();
    next.src = thumb.dataset.src;
    const apply = () => {
      img.src = thumb.dataset.src;
      img.srcset = `${thumb.dataset.src} 1000w, ${thumb.dataset.full} 1920w`;
      img.alt = thumb.dataset.alt;
      img.style.objectPosition = thumb.dataset.pos || '50% 50%';
      caption.textContent = thumb.dataset.alt;
      if (!reduce.matches) {
        img.classList.remove('is-swapping');
        void img.offsetWidth;
        img.classList.add('is-swapping');
      }
    };
    (next.decode ? next.decode() : Promise.resolve()).then(apply, apply);
  };

  thumbs.forEach((thumb, i) => {
    thumb.addEventListener('click', () => show(thumb));
    thumb.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const to = thumbs[(i + (e.key === 'ArrowRight' ? 1 : thumbs.length - 1)) % thumbs.length];
      to.focus();
      show(to);
    });
  });
})();

// Hero: the highlighted audience cycles through the kinds of clients Qrate works with.
(() => {
  const rot = document.querySelector('[data-rotator]');
  if (!rot) return;
  const items = [...rot.querySelectorAll('.hq-rot-w')];
  if (items.length < 2) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const hold = 2600;

  // Split each audience into words (kept whole for wrapping) and letters (for the morph).
  const letters = items.map((item) => {
    const hl = item.querySelector('.hq-hl');
    const words = hl.textContent.trim().split(/\s+/);
    hl.textContent = '';
    words.forEach((w, i) => {
      const word = document.createElement('span');
      word.className = 'hq-rot-word';
      [...w].forEach((c) => {
        const ch = document.createElement('span');
        ch.className = 'hq-rot-ch';
        ch.textContent = c;
        word.appendChild(ch);
      });
      hl.appendChild(word);
      if (i < words.length - 1) hl.appendChild(document.createTextNode(' '));
    });
    return [...hl.querySelectorAll('.hq-rot-ch')];
  });

  let i = 0, timer = null, visible = true;
  const swap = () => {
    const from = i, to = (i + 1) % items.length;
    i = to;
    const show = () => {
      items[from].classList.remove('is-on');
      items[to].classList.add('is-on');
    };
    if (!window.gsap || reduce.matches) { show(); return; }
    gsap.killTweensOf([...letters[from], ...letters[to]]);
    gsap.to(letters[from], {
      yPercent: -45, autoAlpha: 0, filter: 'blur(6px)', duration: .35, ease: 'power2.in', stagger: .012,
      onComplete() {
        gsap.set(letters[from], { clearProps: 'all' });
        show();
        gsap.fromTo(letters[to], { yPercent: 55, autoAlpha: 0, filter: 'blur(8px)' }, {
          yPercent: 0, autoAlpha: 1, filter: 'blur(0px)', duration: .6, ease: 'power3.out', stagger: .022,
          clearProps: 'transform,opacity,visibility,filter',
        });
      },
    });
  };
  const run = () => {
    clearInterval(timer);
    timer = null;
    if (visible && !document.hidden) timer = setInterval(swap, hold + 900);
  };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(rot);
  }
  document.addEventListener('visibilitychange', run);
  setTimeout(run, 1200); // let the headline arrive first
})();
