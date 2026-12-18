/* Contact journey — one question at a time, sent with EmailJS at the end. */
(() => {
  const form = document.querySelector('[data-journey-form]');
  if (!form) return;

  const steps = Array.from(form.querySelectorAll('.journey-step'));
  const fill = form.querySelector('[data-journey-fill]');
  const count = form.querySelector('[data-journey-count]');
  const backBtn = form.querySelector('[data-journey-back]');
  const nextBtn = form.querySelector('[data-journey-next]');
  const statusBox = document.getElementById('formStatus');
  const total = steps.length;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0;
  let service = '';
  let started = false;

  const fieldMessages = {
    service: 'Please choose an option to continue.',
    message: 'Please tell us a little about the project.',
    name: 'Please enter your name.',
    email: 'Please enter an email address, like name@example.org.'
  };

  const setNextLabel = (label) => {
    nextBtn.querySelectorAll('.flip-label').forEach((el) => { el.textContent = label; });
    nextBtn.setAttribute('aria-label', label);
  };

  const clearError = (step) => {
    step.querySelector('.field-error')?.remove();
    step.querySelectorAll('[aria-invalid]').forEach((f) => {
      f.removeAttribute('aria-invalid');
      f.removeAttribute('aria-describedby');
    });
  };

  const showError = (step, text, field) => {
    clearError(step);
    const p = document.createElement('p');
    p.className = 'field-error';
    p.textContent = text;
    if (field) {
      p.id = field.id + '-error';
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-describedby', p.id);
    }
    step.appendChild(p);
  };

  const show = (i, focus = true) => {
    index = Math.max(0, Math.min(i, total - 1));
    steps.forEach((step, n) => {
      const active = n === index;
      step.hidden = !active;
      step.classList.remove('is-entering');
      if (active && !reduceMotion && started) {
        // restart the entrance animation
        void step.offsetWidth;
        step.classList.add('is-entering');
      }
    });
    fill.style.width = (((index + 1) / total) * 100) + '%';
    count.textContent = 'Question ' + (index + 1) + ' of ' + total;
    backBtn.hidden = index === 0;
    setNextLabel(index === total - 1 ? 'Send enquiry' : 'Continue');
    if (focus) {
      const target = steps[index].querySelector(
        'input, textarea, .journey-option[aria-pressed="true"], .journey-option'
      );
      target?.focus({ preventScroll: true });
    }
    if (started) {
      // Keep the question and progress in view under the fixed header.
      count.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    started = true;
  };

  // Step 1: tap an option, it selects and moves on by itself.
  const options = Array.from(form.querySelectorAll('.journey-option'));
  options.forEach((btn) => {
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', () => {
      options.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      service = btn.dataset.value;
      clearError(steps[0]);
      window.setTimeout(() => { if (index === 0) show(1); }, reduceMotion ? 0 : 280);
    });
  });

  // /contact?service=education preselects School communications.
  if (new URLSearchParams(location.search).get('service')?.toLowerCase() === 'education') {
    const match = options.find((b) => b.dataset.value === 'School communications');
    if (match) {
      match.setAttribute('aria-pressed', 'true');
      service = match.dataset.value;
    }
  }

  const validate = (step) => {
    if (step.dataset.step === 'service') {
      if (!service) { showError(step, fieldMessages.service); return false; }
      return true;
    }
    const field = step.querySelector('input, textarea');
    if (!field) return true;
    if (field.required && (field.value.trim() === '' || !field.checkValidity())) {
      showError(step, fieldMessages[step.dataset.step] || 'Please fill in this field.', field);
      field.focus({ preventScroll: true });
      return false;
    }
    clearError(step);
    return true;
  };

  backBtn.addEventListener('click', () => show(index - 1));

  // Cmd/Ctrl+Enter continues from the project textarea.
  form.querySelector('#j-message')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      form.requestSubmit();
    }
  });

  // Clear an error as soon as the answer becomes valid.
  form.addEventListener('input', (e) => {
    const field = e.target;
    const step = field.closest?.('.journey-step');
    if (step && field.getAttribute('aria-invalid') === 'true' && field.value.trim() !== '' && field.checkValidity()) {
      clearError(step);
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const step = steps[index];
    if (!validate(step)) return;
    if (index < total - 1) { show(index + 1); return; }

    if (nextBtn.disabled) return;
    const emailConfig = window.qrateEmailJs || {};
    const publicKey = emailConfig.publicKey || 'YOUR_PUBLIC_KEY';
    const serviceId = emailConfig.serviceId || 'YOUR_SERVICE_ID';
    const templateId = emailConfig.templateId || 'YOUR_TEMPLATE_ID';
    const originalMarkup = nextBtn.innerHTML;

    nextBtn.disabled = true;
    nextBtn.setAttribute('aria-busy', 'true');
    nextBtn.classList.add('is-sending');
    nextBtn.innerHTML = '<span class="sending-label">Sending...</span>';

    try {
      if (!window.emailjs || !window.emailjs.send) {
        throw new Error('EmailJS library not loaded');
      }
      if (publicKey.includes('YOUR_') || serviceId.includes('YOUR_') || templateId.includes('YOUR_')) {
        throw new Error('EmailJS config missing');
      }

      const templateParams = {
        name: form.querySelector('#j-name')?.value.trim() || '',
        email: form.querySelector('#j-email')?.value.trim() || '',
        organisation: form.querySelector('#j-org')?.value.trim() || 'Not provided',
        service: service || 'Not specified',
        message: form.querySelector('#j-message')?.value.trim() || ''
      };

      await emailjs.send(serviceId, templateId, templateParams, { publicKey: publicKey });

      form.classList.add('is-done');
      if (statusBox) {
        statusBox.innerHTML = `
          <div class="form-status-panel success" role="alert" aria-live="polite">
            <div class="form-status-icon">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>
            </div>
            <div class="form-status-copy">
              <strong>Enquiry sent</strong>
              <p>Thank you${templateParams.name ? ', ' + templateParams.name.split(' ')[0] : ''}. We read every enquiry and will reply to ${templateParams.email || 'your email'} soon.</p>
            </div>
          </div>
        `;
        statusBox.querySelector('.form-status-panel')?.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    } catch (err) {
      if (statusBox) {
        statusBox.innerHTML = `
          <div class="form-status-panel error" role="alert" aria-live="assertive">
            <div class="form-status-icon error-icon">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 7v6M12 17h.01"/><circle cx="12" cy="12" r="9.5"/></svg>
            </div>
            <div class="form-status-copy">
              <strong>Could not send</strong>
              <p>Please email us directly at <a href="mailto:comms@qrate.rw">comms@qrate.rw</a>.</p>
            </div>
          </div>
        `;
      }
    } finally {
      nextBtn.disabled = false;
      nextBtn.removeAttribute('aria-busy');
      nextBtn.classList.remove('is-sending');
      nextBtn.innerHTML = originalMarkup;
      setNextLabel(index === total - 1 ? 'Send enquiry' : 'Continue');
    }
  });

  show(0, false);
})();
