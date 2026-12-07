/* Push-down menu (see nav.css). Builds the panel from the links already in
   #mobile-menu so every page keeps one list of links, swaps the old toggle for
   a Menu button, and pushes the rest of the page down while the menu is open. */
(() => {
  const header = document.getElementById('main-header');
  const oldMenu = document.getElementById('mobile-menu');
  if (!header || !oldMenu) return;

  const root = document.documentElement;
  const links = [...oldMenu.querySelectorAll('a.nav-link')];
  const here = location.pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/(.)\/$/, '$1') || '/';
  const norm = (href) => {
    const p = new URL(href, location.href).pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
    return p.replace(/(.)\/$/, '$1') || '/';
  };

  const arrow = '<svg class="qn-arrow" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';

  /* Panel */
  const drawer = document.createElement('div');
  drawer.className = 'qn-drawer';
  drawer.id = 'qn-menu';
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-modal', 'true');
  drawer.setAttribute('aria-label', 'Site menu');
  drawer.inert = true;
  drawer.innerHTML = `
    <nav aria-label="Main">
      <ul class="qn-links">
        ${links.map((a) => {
          const cur = norm(a.getAttribute('href')) === here ? ' aria-current="page"' : '';
          return `<li><a href="${a.getAttribute('href')}"${cur}><span>${a.textContent.trim()}</span>${arrow}</a></li>`;
        }).join('')}
      </ul>
    </nav>
    <div class="qn-side">
      <div class="qn-hide-sm">
        <h2>Qrate</h2>
        <p>A creative communications agency in Kigali. Film, design, campaigns and reporting for nonprofits, foundations, schools and social enterprises.</p>
      </div>
      <div>
        <h2>Say hello</h2>
        <a class="qn-line" href="mailto:comms@qrate.rw">comms@qrate.rw</a>
      </div>
      <div>
        <h2>Follow</h2>
        <div class="qn-social">
          <a class="qn-line" href="https://www.instagram.com/qrate_comms/" target="_blank" rel="noopener">Instagram</a>
          <a class="qn-line" href="https://www.youtube.com/@qratestu" target="_blank" rel="noopener">YouTube</a>
          <a class="qn-line" href="https://www.linkedin.com/company/qrate-rw/" target="_blank" rel="noopener">LinkedIn</a>
        </div>
      </div>
      <a class="qn-cta" href="/contact">Start a project ${arrow.replace('class="qn-arrow" ', '')}</a>
    </div>`;

  /* Menu button */
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'qn-toggle';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'qn-menu');
  toggle.innerHTML = '<span class="qn-toggle-label" aria-hidden="true"><span>Menu</span><span>Close</span></span><span class="qn-toggle-bars" aria-hidden="true"><i></i><i></i></span><span class="qn-sr">Open menu</span>';
  const srLabel = toggle.querySelector('.qn-sr');
  const oldToggle = header.querySelector('.mobile-nav-toggle');
  (oldToggle ? oldToggle.parentNode : header).insertBefore(toggle, oldToggle);

  const scrim = document.createElement('button');
  scrim.type = 'button';
  scrim.className = 'qn-scrim';
  scrim.tabIndex = -1;
  scrim.setAttribute('aria-hidden', 'true');

  /* Old drawer and toggle are replaced; remove them so nothing else binds to them */
  oldMenu.remove();
  oldToggle?.remove();
  header.after(drawer, scrim);
  root.classList.add('qn-ready');

  const skip = new Set([header, drawer, scrim]);
  const pushed = () => [...document.body.children].filter((el) =>
    !skip.has(el) && !/^(SCRIPT|STYLE|LINK|NOSCRIPT|TEMPLATE)$/.test(el.tagName) &&
    !el.matches('.skip-content, .ds-progress, #progress'));

  /* Panel height: CSS decides it; read it back so the page moves by the same amount */
  let isOpen = false;
  let lastFocus = null;
  const set = (open) => {
    if (open === isOpen) return;
    isOpen = open;
    if (open) lastFocus = document.activeElement;
    pushed().forEach((el) => { el.classList.add('qn-push'); el.inert = open; });
    root.classList.toggle('qn-open', open);
    drawer.inert = !open;
    toggle.setAttribute('aria-expanded', String(open));
    srLabel.textContent = open ? 'Close menu' : 'Open menu';
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      setTimeout(() => drawer.querySelector('a')?.focus({ preventScroll: true }), 350);
    } else if (lastFocus && document.contains(lastFocus)) {
      lastFocus.focus({ preventScroll: true });
    }
  };

  toggle.addEventListener('click', () => set(!isOpen));
  scrim.addEventListener('click', () => set(false));
  drawer.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a) return;
    if (a.getAttribute('aria-current') === 'page') { e.preventDefault(); set(false); return; }
    if (a.target === '_blank' || a.href.startsWith('mailto:') || e.metaKey || e.ctrlKey || e.shiftKey) return;
    // Let the panel close before the next page loads
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      e.preventDefault();
      set(false);
      setTimeout(() => { location.href = a.href; }, 420);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;
    if (e.key === 'Escape') { set(false); toggle.focus(); return; }
    if (e.key !== 'Tab') return;
    // Keep focus inside the header and the panel while open
    const items = [...header.querySelectorAll('a[href], button'), ...drawer.querySelectorAll('a[href]')]
      .filter((el) => el.offsetParent !== null);
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // Coming back with the browser's Back button should show the page, not the menu
  window.addEventListener('pageshow', () => set(false));
})();
