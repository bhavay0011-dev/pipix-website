/* Pipix — site.js: menu, scroll state, hero words, reveals, enquiry form */
(function () {
  'use strict';
  window.__pipix = true; // tells the head script that JS loaded (content stays visible otherwise)
  var D = document, W = window, html = D.documentElement;
  var reduce = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function lite() { return W.innerWidth < 900; } // phones: width only, never hover:none
  function track(name, params) { if (typeof W.ivTrack === 'function') W.ivTrack(name, params || {}); }

  D.addEventListener('DOMContentLoaded', function () {
    var body = D.body;

    /* ---------- menu */
    var btn = D.querySelector('.menu-btn'), menu = D.getElementById('menu'), txt = btn && btn.querySelector('.menu-txt'), closeT;
    function setMenu(open) {
      if (!btn || !menu) return;
      clearTimeout(closeT);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (txt) txt.textContent = open ? 'Close' : 'Menu';
      body.classList.toggle('menu-open', open);
      if (open) {
        menu.hidden = false;
        void menu.offsetWidth; // let the fade start from hidden
        menu.classList.add('open');
        var first = menu.querySelector('a'); if (first) first.focus({ preventScroll: true });
      } else {
        menu.classList.remove('open');
        closeT = setTimeout(function () { menu.hidden = true; }, reduce ? 0 : 360);
      }
    }
    if (btn && menu) {
      btn.addEventListener('click', function () { setMenu(btn.getAttribute('aria-expanded') !== 'true'); });
      menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
      D.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setMenu(false); btn.focus(); }
      });
    }

    /* ---------- scroll: corner widgets wait for the first scroll; hero side words slide in (desktop) */
    var hero = D.querySelector('.hero'), lastP = -1, ticking = false;
    function onScroll() {
      ticking = false;
      var y = W.scrollY || html.scrollTop;
      body.classList.toggle('scrolled', y > W.innerHeight * 0.2);
      if (hero && !reduce && !lite()) {
        var p = Math.max(0, Math.min(1, y / (hero.offsetHeight * 0.45)));
        p = Math.round(p * 100) / 100;
        if (p !== lastP) { lastP = p; hero.style.setProperty('--p', p); } // skip writes when nothing moved
      } else if (hero && lastP !== 1) { lastP = 1; hero.style.setProperty('--p', 1); }
    }
    W.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    W.addEventListener('resize', onScroll);
    onScroll();

    /* ---------- reveal on scroll (phones too, lighter distance in CSS) */
    var items = [].slice.call(D.querySelectorAll('[data-reveal]'));
    items.forEach(function (el) {
      var sibs = [].filter.call(el.parentElement.children, function (c) { return c.hasAttribute('data-reveal'); });
      var i = sibs.indexOf(el);
      if (i > 0) el.style.transitionDelay = Math.min(i, 4) * 90 + 'ms';
      // list items: stagger by their position in the list
      if (el.tagName === 'LI') el.style.transitionDelay = Math.min([].indexOf.call(el.parentElement.children, el), 4) * 90 + 'ms';
    });
    if (reduce || !('IntersectionObserver' in W)) {
      items.forEach(function (el) { el.classList.add('in'); });
    } else {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
      items.forEach(function (el) { io.observe(el); });
    }

    /* ---------- FAQ opens */
    D.addEventListener('toggle', function (e) {
      var d = e.target; if (d.classList && d.classList.contains('faq-item') && d.open) track('faq_open', { question: d.querySelector('summary').textContent.trim().slice(0, 60) });
    }, true);

    /* ---------- year */
    [].forEach.call(D.querySelectorAll('[data-year]'), function (el) { el.textContent = new Date().getFullYear(); });

    /* ---------- enquiry form */
    var form = D.getElementById('enquiry-form');
    if (form) {
      var status = form.querySelector('.form-status');
      var endpoint = (form.getAttribute('data-endpoint') || '').trim();
      var mail = (form.getAttribute('data-email') || '').trim();
      function say(msg, ok) { status.textContent = msg; status.className = 'form-status ' + (ok ? 'ok' : 'bad'); status.focus(); }
      function check() {
        var bad = null;
        [].forEach.call(form.querySelectorAll('[required]'), function (f) {
          var wrap = f.closest('.field'), err = wrap && wrap.querySelector('.err'), v = f.value.trim(), msg = '';
          if (!v) msg = 'Please fill this in.';
          else if (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = 'Please check this email address.';
          if (wrap) wrap.classList.toggle('bad', !!msg);
          f.setAttribute('aria-invalid', msg ? 'true' : 'false');
          if (err) err.textContent = msg;
          if (msg && !bad) bad = f;
        });
        if (bad) bad.focus();
        return !bad;
      }
      form.addEventListener('input', function (e) {
        var wrap = e.target.closest('.field');
        if (wrap && wrap.classList.contains('bad')) { wrap.classList.remove('bad'); var err = wrap.querySelector('.err'); if (err) err.textContent = ''; e.target.setAttribute('aria-invalid', 'false'); }
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (form.querySelector('[name=_gotcha]').value) return; // bot trap
        if (!check()) return;
        var fd = new FormData(form), services = fd.getAll('services').join(', ') || 'Not sure yet';
        var sendBtn = form.querySelector('button[type=submit]');
        var lead = { method: 'enquiry_form', service: services.slice(0, 80) };
        if (endpoint) {
          sendBtn.disabled = true; sendBtn.setAttribute('aria-busy', 'true');
          fetch(endpoint, { method: 'POST', body: fd, headers: { Accept: 'application/json' } })
            .then(function (r) { if (!r.ok) throw new Error(r.status); })
            .then(function () {
              track('generate_lead', lead);
              form.reset();
              say('Thanks! Your enquiry is with us. We\'ll get back to you soon.', true);
            })
            .catch(function () { say('Sorry, that didn\'t send. Please try again' + (mail ? ', or email us at ' + mail + '.' : ' in a moment.'), false); })
            .then(function () { sendBtn.disabled = false; sendBtn.removeAttribute('aria-busy'); });
        } else if (mail) {
          // no form service connected yet: open the visitor's email app with the enquiry filled in
          var bodyTxt = 'Name: ' + fd.get('name') + '\nEmail: ' + fd.get('email') + '\nPhone / WhatsApp: ' + (fd.get('phone') || '-') +
            '\nBrand: ' + (fd.get('brand') || '-') + '\nInterested in: ' + services + '\n\n' + fd.get('message');
          track('generate_lead', { method: 'enquiry_email', service: lead.service });
          location.href = 'mailto:' + mail + '?subject=' + encodeURIComponent('Enquiry from ' + fd.get('name')) + '&body=' + encodeURIComponent(bodyTxt);
          say('Your email app should open with your enquiry filled in. Press send there and it reaches us.', true);
        } else {
          say('Sorry, this form isn\'t connected yet. Please message us on our social pages for now.', false);
        }
      });
    }
  });
})();
