/*
 * Qrate visitor analytics (Google Analytics 4, optional Microsoft Clarity).
 *
 * Privacy rules (match /privacy#cookies):
 * - Nothing loads and no analytics cookie is set until the visitor presses
 *   "Accept" on the cookie banner (localStorage qrate_cookie_consent = "all").
 * - If they later choose "More Options" (essential only), tracking stops and
 *   the analytics cookies are removed.
 * - GA cookies expire after 90 days, IP-based location is country/city level
 *   only, and Google Signals / ad personalisation are off.
 *
 * To switch on: paste the IDs below. While an ID is empty, that tool does nothing.
 */
(function () {
  'use strict';

  var GA_MEASUREMENT_ID = '';   // Google Analytics 4, looks like "G-XXXXXXXXXX"
  var CLARITY_PROJECT_ID = '';  // Microsoft Clarity (optional), looks like "abcd1234ef"

  var CONSENT_KEY = 'qrate_cookie_consent';
  var NINETY_DAYS = 60 * 60 * 24 * 90;
  var gaLoaded = false;
  var clarityLoaded = false;

  function hasConsent() {
    try { return localStorage.getItem(CONSENT_KEY) === 'all'; } catch (e) { return false; }
  }

  function isLocal() {
    var h = location.hostname;
    return h === 'localhost' || h === '127.0.0.1' || h === '' || location.protocol === 'file:';
  }

  function loadScript(src) {
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }

  function loadGA() {
    if (gaLoaded || !GA_MEASUREMENT_ID) return;
    gaLoaded = true;
    window['ga-disable-' + GA_MEASUREMENT_ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    window.gtag('js', new Date());
    window.gtag('config', GA_MEASUREMENT_ID, {
      cookie_expires: NINETY_DAYS,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      // Lets you test from your own computer without polluting real numbers:
      // visits from localhost show up in GA's DebugView only.
      debug_mode: isLocal()
    });
    loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_MEASUREMENT_ID));
  }

  function loadClarity() {
    if (clarityLoaded || !CLARITY_PROJECT_ID) return;
    clarityLoaded = true;
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    loadScript('https://www.clarity.ms/tag/' + encodeURIComponent(CLARITY_PROJECT_ID));
    window.clarity('consent');
  }

  function clearCookies(prefixes) {
    var host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (!prefixes.some(function (p) { return name.indexOf(p) === 0; })) return;
      ['', '; domain=' + host, '; domain=.' + host].forEach(function (d) {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
      });
    });
  }

  function stopTracking() {
    if (GA_MEASUREMENT_ID) {
      window['ga-disable-' + GA_MEASUREMENT_ID] = true;
      if (window.gtag) window.gtag('consent', 'update', { analytics_storage: 'denied' });
    }
    if (window.clarity && clarityLoaded) window.clarity('consent', false);
    clearCookies(['_ga', '_clck', '_clsk']);
  }

  function start() {
    if (!hasConsent()) return;
    loadGA();
    loadClarity();
  }

  function track(eventName, params) {
    if (gaLoaded && window.gtag) window.gtag('event', eventName, params || {});
  }

  // Respond to the existing cookie banner buttons (script.js saves the choice first).
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#cookie-accept-all')) {
      setTimeout(start, 0);
    } else if (t.closest('#cookie-essential-only')) {
      setTimeout(stopTracking, 0);
    }

    // Useful extra events. GA's "enhanced measurement" already records page
    // views, scrolls, outbound links and file downloads.
    var a = t.closest('a[href]');
    if (a) {
      var href = a.getAttribute('href') || '';
      if (href.indexOf('mailto:') === 0) track('email_click', { link_url: href.replace('mailto:', '') });
      else if (href.indexOf('tel:') === 0) track('phone_click', {});
      else if (/wa\.me|whatsapp\.com/i.test(href)) track('whatsapp_click', {});
    }
  }, true);

  // script.js fires this after the contact form sends successfully.
  document.addEventListener('qrate:enquiry-sent', function (e) {
    track('generate_lead', { form: 'contact', service: (e.detail && e.detail.service) || 'Not specified' });
  });

  start();
})();
