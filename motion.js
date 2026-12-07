/* Qrate site motion. See DESIGN.md §5.
   Needs vendor/gsap.min.js + vendor/ScrollTrigger.min.js; uses vendor/lenis.min.js when present.
   With prefers-reduced-motion, or if GSAP is missing, everything is shown as-is. */
(() => {
  const root = document.documentElement;
  const done = () => root.classList.remove('m-pre');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !window.gsap || !window.ScrollTrigger) { done(); return; }

  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const main = document.querySelector('main');
  if (!main) { done(); return; }
  const animated = new WeakSet();
  const claim = (els) => els.filter((el) => el && !animated.has(el) && (animated.add(el), true));

  /* ---------- Smooth scrolling ---------- */
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href').length < 2) return;
      const target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: -80, duration: 1.2 });
      history.pushState(null, '', a.getAttribute('href'));
    });
    // Pause smooth scroll while a modal/menu locks the body
    new MutationObserver(() => {
      const locked = getComputedStyle(document.body).overflow === 'hidden';
      locked ? lenis.stop() : lenis.start();
    }).observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] });
  }

  /* ---------- Progress bar ---------- */
  const bar = document.createElement('div');
  bar.className = 'ds-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 } });

  /* ---------- Word splitting (keeps inline elements like .hq-hl) ---------- */
  const splitWords = (el) => {
    if (el.dataset.splitDone) return $$('.ds-split-word', el);
    const label = el.dataset.label || el.textContent.replace(/\s+/g, ' ').trim();
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            const outer = document.createElement('span');
            outer.className = 'ds-split-line';
            outer.style.display = 'inline-block';
            outer.setAttribute('aria-hidden', 'true');
            const w = document.createElement('span');
            w.className = 'ds-split-word';
            w.textContent = p;
            outer.appendChild(w);
            frag.appendChild(outer);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && (child.hasAttribute('data-no-split') || child.classList.contains('sr-only'))) {
          // left whole: it animates itself (homepage rotating word)
        } else if (child.nodeType === 1 && !/^(BR|SVG|IMG)$/.test(child.tagName)) {
          walk(child);
        }
      });
    };
    walk(el);
    el.setAttribute('aria-label', label);
    el.dataset.splitDone = '1';
    return $$('.ds-split-word', el);
  };

  /* ---------- 1. Page intro: the first section's heading, copy and media ---------- */
  const hero = main.querySelector(':scope > section');
  if (hero) {
    const h1 = hero.querySelector('h1');
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, delay: 0.05 });
    if (h1) {
      const words = splitWords(h1);
      claim([h1]);
      tl.from(words, { yPercent: 110, duration: 1.1, stagger: 0.06 }, 0);
    }
    const eyebrow = claim($$('.ds-eyebrow', hero));
    if (eyebrow.length) tl.from(eyebrow, { y: 16, autoAlpha: 0, duration: 0.7 }, 0);
    const copy = claim($$(':is(.ds-lede, .hq-lede, .ds-actions, .hq-actions, .services-lead p, .studio-jump, .editorial-links, .ds-hero-side > *, h1 ~ p)', hero)
      .filter((el) => !el.closest('.ds-hero-media, .hero-art, .work-viewer, figure')));
    if (copy.length) tl.from(copy, { y: 28, autoAlpha: 0, duration: 0.9, stagger: 0.08 }, 0.35);
    const media = claim($$(':is(.ds-hero-media, .hero-art, .work-viewer, .about-film, .hq-viewfinder, .hq-frame, .viewer-screen)', hero)).slice(0, 1);
    media.forEach((m) => {
      tl.fromTo(m, { clipPath: 'inset(12% 8% 0% 8% round 28px)', y: 40 },
        { clipPath: 'inset(0% 0% 0% 0% round 28px)', y: 0, duration: 1.4, ease: 'expo.out', clearProps: 'clipPath' }, 0.2);
      const img = m.querySelector('img, video');
      if (img) tl.from(img, { scale: 1.18, duration: 1.8, ease: 'expo.out', clearProps: 'transform' }, 0.2);
    });
    const facts = claim($$('.ds-fact, .hq-thumb, .hq-clients', hero));
    // fromTo with clearProps: the thumbnails have a CSS opacity transition, which made a plain .from() settle at 0
    if (facts.length) tl.fromTo(facts, { y: 24, autoAlpha: 0, transition: 'none' },
      { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.08, clearProps: 'transform,opacity,visibility,transition' }, 0.7);
    // Hero media drifts slower than the page
    const drift = hero.querySelector('.ds-hero-media');
    if (drift) {
      const inner = drift.querySelectorAll('.ds-slide img, :scope > img');
      gsap.to(inner, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: drift, start: 'top 60%', end: 'bottom top', scrub: true } });
    }
  }
  requestAnimationFrame(done);

  /* ---------- 2. Section headings: words rise in ---------- */
  claim($$('main section:not(:first-child) :is(h2, .ds-statement)')).forEach((h) => {
    if (h.closest('[data-no-motion], .qr-track, .wm-track, dialog')) return;
    if (h.classList.contains('ds-statement')) return; // handled by scrub below
    const words = splitWords(h);
    gsap.from(words, {
      yPercent: 110, duration: 1, ease: 'power3.out', stagger: 0.045,
      scrollTrigger: { trigger: h, start: 'top 88%', once: true },
    });
  });

  /* ---------- 3. Statement: words light up as you scroll ---------- */
  $$('.ds-statement').forEach((s) => {
    const words = splitWords(s);
    gsap.fromTo(words, { opacity: 0.16 }, {
      opacity: 1, ease: 'none', stagger: 0.1,
      scrollTrigger: { trigger: s, start: 'top 80%', end: 'bottom 45%', scrub: true },
    });
  });

  /* ---------- 4. Image shutters + parallax ---------- */
  const mediaSel = [
    '.ds-media', '.qr-story-photo', '.hq-film', '.about-story-photo', '.services-featured figure',
    '.partner-image', '.photo-frame', '.work-card-media', '.case-media', 'main figure:not(.qrate-logo-tile)',
  ].join(',');
  claim($$(mediaSel, main).filter((m) => !m.closest('main > section:first-child, .qr-track, .wm-track, .ds-card, .qrate-team, .ds-viewer, dialog, .qrate-marquee')))
    .forEach((m) => {
      const img = m.querySelector('img, video');
      gsap.fromTo(m, { clipPath: 'inset(18% 10% 18% 10% round 24px)' }, {
        clipPath: 'inset(0% 0% 0% 0% round 20px)', duration: 1.4, ease: 'expo.out', clearProps: 'clipPath',
        scrollTrigger: { trigger: m, start: 'top 85%', once: true },
      });
      if (img) {
        gsap.from(img, { scale: 1.25, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: m, start: 'top 85%', once: true } });
        if (m.classList.contains('ds-media')) {
          gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: m, start: 'top bottom', end: 'bottom top', scrub: true } });
        }
      }
    });

  /* ---------- 5. Groups: cards, rows, list items rise in sequence ---------- */
  const groupSel = [
    '.ds-cards', '.ds-index', '.ds-facts', '.ds-checks', '.ds-faq', '.ds-chips', '.ds-plans', '.ds-principles',
    '.hq-steps', '.hq-process-list', '.qrate-team-grid', '.services-featured', '.rule-list', '.editorial-rows',
    '.editorial-faq', '.work-grid', '.resource-grid', '.plans-grid', '.scope-grid', '.guide-grid', '.philosophy-grid',
  ].join(',');
  $$(groupSel, main).forEach((g) => {
    if (g.closest('main > section:first-child, .qr-track, .wm-track')) return;
    const items = claim([...g.children].filter((c) => c.offsetParent !== null || c.tagName === 'DETAILS'));
    if (!items.length) return;
    gsap.from(items, {
      y: 44, autoAlpha: 0, duration: 0.95, ease: 'power3.out', stagger: g.classList.contains('ds-chips') ? 0.04 : 0.09,
      clearProps: 'transform,opacity,visibility',
      scrollTrigger: { trigger: g, start: 'top 86%', once: true },
    });
  });

  /* ---------- 6. Loose copy: paragraphs, links and buttons after headings ---------- */
  claim($$('main section:not(:first-child) :is(p, .ds-links, .ds-actions, .hq-actions, .ds-link, .hq-link, .editorial-links)', main)
    .filter((el) => !el.closest('.qr-track, .wm-track, .ds-card, .ds-index, .ds-faq, .ds-checks, .ds-fact, .qrate-team-grid, dialog, details, figure, .ds-media, li, dd')))
    .forEach((el) => {
      gsap.from(el, { y: 24, autoAlpha: 0, duration: 0.9, ease: 'power3.out', clearProps: 'transform,opacity,visibility', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
    });

  /* ---------- 7. Dark bands and the closing band scale up as they enter ---------- */
  $$('.ds-band, main > .hq-close, .hq-story, .qr-story').forEach((b) => {
    gsap.fromTo(b, { scale: 0.94, borderRadius: '48px' }, {
      scale: 1, borderRadius: '28px', ease: 'none', clearProps: 'borderRadius',
      scrollTrigger: { trigger: b, start: 'top bottom', end: 'top 45%', scrub: true },
    });
  });

  /* ---------- 8. Steps: the line draws as you scroll ---------- */
  $$('.ds-steps').forEach((s) => {
    const line = s.querySelector('.ds-steps-line i');
    const vertical = matchMedia('(max-width: 960px)').matches;
    if (line) gsap.fromTo(line, vertical ? { scaleY: 0, scaleX: 1 } : { scaleX: 0 }, {
      [vertical ? 'scaleY' : 'scaleX']: 1, ease: 'none',
      scrollTrigger: { trigger: s, start: 'top 75%', end: 'bottom 55%', scrub: true },
    });
    $$('.ds-step-dot', s).forEach((d) => gsap.from(d, {
      scale: 0, duration: 0.7, ease: 'back.out(2)', scrollTrigger: { trigger: d, start: 'top 80%', once: true },
    }));
  });

  /* ---------- 9. Counters ---------- */
  $$('[data-count]').forEach((el) => {
    const end = parseFloat(el.dataset.count);
    const obj = { v: 0 };
    gsap.to(obj, {
      v: end, duration: 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(obj.v) + (el.dataset.suffix || ''); },
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    });
  });

  /* ---------- 10. FAQ: animate height ---------- */
  $$('.ds-faq details').forEach((d) => {
    const summary = d.querySelector('summary');
    const panel = d.querySelector('.ds-faq-a');
    if (!summary || !panel) return;
    summary.addEventListener('click', (e) => {
      e.preventDefault();
      if (d.open) {
        gsap.to(panel, { height: 0, opacity: 0, duration: 0.45, ease: 'power2.inOut', onComplete: () => { d.open = false; gsap.set(panel, { clearProps: 'all' }); } });
      } else {
        d.open = true;
        gsap.from(panel, { height: 0, opacity: 0, duration: 0.55, ease: 'power3.out', clearProps: 'all' });
      }
    });
  });

  /* ---------- 11. Index list: a small preview slides between rows, in its own column ---------- */
  if (finePointer) {
    $$('.ds-index[data-preview]').forEach((list) => {
      const rows = $$('.ds-index-row[data-img]', list);
      if (!rows.length || !rows[0].querySelector('.ds-index-slot')) return;
      const preview = document.createElement('div');
      preview.className = 'ds-preview';
      preview.setAttribute('aria-hidden', 'true');
      const imgs = rows.map((row) => {
        const img = new Image();
        img.src = row.dataset.img; img.alt = ''; img.decoding = 'async';
        preview.appendChild(img);
        return [row, img];
      });
      list.appendChild(preview);
      const yTo = gsap.quickTo(preview, 'y', { duration: 0.6, ease: 'power3' });
      const xTo = gsap.quickTo(preview, 'x', { duration: 0.8, ease: 'power3' });
      const rTo = gsap.quickTo(preview, 'rotation', { duration: 0.8, ease: 'power3' });
      let baseX = 0, shown = false;
      const place = (row) => {
        const L = list.getBoundingClientRect(), S = row.querySelector('.ds-index-slot').getBoundingClientRect(), R = row.getBoundingClientRect();
        baseX = S.left - L.left + (S.width - preview.offsetWidth) / 2;
        return R.top - L.top + (R.height - preview.offsetHeight) / 2;
      };
      imgs.forEach(([row, img]) => {
        row.addEventListener('pointerenter', () => {
          if (getComputedStyle(preview).display === 'none') return;
          imgs.forEach(([, i]) => i.classList.toggle('is-on', i === img));
          const y = place(row);
          if (!shown) { gsap.set(preview, { x: baseX, y }); gsap.to(preview, { autoAlpha: 1, scale: 1, duration: 0.4, ease: 'power3.out' }); shown = true; }
          else yTo(y);
        });
        // A little life: it leans toward the pointer without leaving its column
        row.addEventListener('pointermove', (e) => {
          const R = row.getBoundingClientRect();
          const dx = gsap.utils.clamp(-1, 1, (e.clientX - (R.left + R.width / 2)) / (R.width / 2));
          xTo(baseX + dx * 14); rTo(dx * 4);
        });
      });
      list.addEventListener('pointerleave', () => { shown = false; rTo(0); gsap.to(preview, { autoAlpha: 0, scale: 0.85, duration: 0.3, ease: 'power2.in' }); });
    });

    /* ---------- 12. Magnetic buttons ---------- */
    $$('.ds-btn, .hq-btn, .nav-action-flip').forEach((btn) => {
      const xTo = gsap.quickTo(btn, 'x', { duration: 0.5, ease: 'power3' });
      const yTo = gsap.quickTo(btn, 'y', { duration: 0.5, ease: 'power3' });
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.25);
        yTo((e.clientY - r.top - r.height / 2) * 0.35);
      });
      btn.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });

    /* ---------- 13. Cards tilt slightly toward the pointer ---------- */
    $$('.ds-card, .qr-card').forEach((card) => {
      const media = card.querySelector('img');
      if (!media) return;
      const xTo = gsap.quickTo(media, 'xPercent', { duration: 0.8, ease: 'power3' });
      const yTo = gsap.quickTo(media, 'yPercent', { duration: 0.8, ease: 'power3' });
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        xTo(((e.clientX - r.left) / r.width - 0.5) * -4);
        yTo(((e.clientY - r.top) / r.height - 0.5) * -4);
      });
      card.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  /* Recalculate once images and fonts settle */
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();

/* Services hero: format tabs (works with or without motion) */
(() => {
  const reduceViewer = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  $$('.ds-viewer').forEach((viewer) => {
    const tabs = $$('[role="tab"]', viewer);
    const slides = $$('.ds-slide', viewer);
    let timer;
    const show = (i, focus) => {
      tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(i === j)); t.tabIndex = i === j ? 0 : -1; });
      slides.forEach((s, j) => { s.classList.toggle('is-active', i === j); s.hidden = false; s.setAttribute('aria-hidden', String(i !== j)); });
      const cap = slides[i].querySelector('figcaption');
      if (cap && window.gsap && !reduceViewer) gsap.fromTo(cap.children, { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.08, ease: 'power3.out', delay: 0.15 });
      if (focus) tabs[i].focus();
    };
    const auto = () => { clearInterval(timer); timer = setInterval(() => show((tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true') + 1) % tabs.length), 6000); };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { show(i); clearInterval(timer); });
      t.addEventListener('keydown', (e) => {
        if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
        e.preventDefault(); clearInterval(timer);
        show((i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length, true);
      });
    });
    viewer.addEventListener('pointerenter', () => clearInterval(timer));
    if (!reduceViewer) auto();
  });

})();
