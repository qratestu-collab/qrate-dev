// Nonprofit starter workbook: a short sign-up on /resources that unlocks the download.
// The sign-up is emailed to Qrate through the same EmailJS template as the contact form.
(function () {
  var form = document.querySelector('[data-workbook-form]');
  var unlocked = document.querySelector('[data-workbook-unlocked]');
  if (!form || !unlocked) return;

  // Fan the covers out when the card scrolls into view.
  var card = form.closest('.wb-card');
  if (card && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    card.classList.add('wb-anim');
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (en) { return en.isIntersecting; })) { card.classList.add('is-in'); io.disconnect(); }
    }, { threshold: 0.25 });
    io.observe(card);
  }

  var KEY = 'qrate_workbook_unlocked';
  var messages = {
    name: 'Please enter your name.',
    email: 'Please enter an email address, like name@example.org.'
  };

  function showDownloads(firstName, focus) {
    form.hidden = true;
    unlocked.hidden = false;
    var thanks = unlocked.querySelector('[data-workbook-thanks]');
    if (thanks && firstName) thanks.textContent = 'Thank you, ' + firstName + '. Your workbook is ready.';
    if (focus) unlocked.focus();
  }

  try { if (localStorage.getItem(KEY) === '1') showDownloads('', false); } catch (e) {}

  function setError(field, text) {
    var id = field.id + '-error';
    var el = document.getElementById(id);
    if (!text) {
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('p');
      el.id = id;
      el.className = 'wb-error';
      field.insertAdjacentElement('afterend', el);
    }
    el.textContent = text;
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', id);
  }

  form.addEventListener('input', function (e) {
    var f = e.target;
    if (f.getAttribute('aria-invalid') === 'true' && f.value.trim() && f.checkValidity()) setError(f, '');
  });

  function send(params) {
    var cfg = window.qrateEmailJs || {};
    if (!window.emailjs || !window.emailjs.send || !cfg.publicKey) return Promise.reject(new Error('EmailJS not ready'));
    var timeout = new Promise(function (_, reject) { setTimeout(function () { reject(new Error('timeout')); }, 8000); });
    return Promise.race([window.emailjs.send(cfg.serviceId, cfg.templateId, params, { publicKey: cfg.publicKey }), timeout]);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var firstInvalid = null;
    form.querySelectorAll('[required]').forEach(function (f) {
      var ok = f.value.trim() !== '' && f.checkValidity();
      setError(f, ok ? '' : (messages[f.name] || 'Please fill in this field.'));
      if (!ok && !firstInvalid) firstInvalid = f;
    });
    if (firstInvalid) { firstInvalid.focus(); return; }

    var btn = form.querySelector('button[type="submit"]');
    if (btn.getAttribute('aria-busy') === 'true') return;
    btn.setAttribute('aria-busy', 'true');

    var data = new FormData(form);
    var name = String(data.get('name') || '').trim();
    var params = {
      name: name,
      email: String(data.get('email') || '').trim(),
      organisation: String(data.get('organization') || '').trim() || 'Not provided',
      service: 'Nonprofit starter workbook (download)',
      message: 'Downloaded the Nonprofit starter library workbook from the Resources page.'
    };

    // The visitor gets the workbook whether or not the email goes through.
    send(params).catch(function () {}).then(function () {
      btn.removeAttribute('aria-busy');
      try { localStorage.setItem(KEY, '1'); } catch (err) {}
      document.dispatchEvent(new CustomEvent('qrate:workbook-signup'));
      showDownloads(name.split(/\s+/)[0], true);
    });
  });

  unlocked.addEventListener('click', function (e) {
    var a = e.target.closest('[data-workbook-file]');
    if (a) document.dispatchEvent(new CustomEvent('qrate:workbook-download', { detail: { format: a.getAttribute('data-workbook-file') } }));
  });
})();
