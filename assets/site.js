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
    var band = D.querySelector('.marquee'), lastO = -1, lastB = -1;
    function onScroll() {
      ticking = false;
      var y = W.scrollY || html.scrollTop, vh = W.innerHeight;
      var bandTop = band ? band.getBoundingClientRect().top : 0; // read before any style write
      var o = reduce ? 0 : Math.round(Math.min(1, y / (vh * 0.5)) * 100) / 100;
      if (hero && o !== lastO) { lastO = o; hero.style.setProperty('--out', o); }
      var b = reduce ? 1 : Math.round(Math.max(0, Math.min(1, (vh - bandTop) / (vh * 0.45))) * 100) / 100;
      if (band && b !== lastB) { lastB = b; band.style.setProperty('--in', b); }
      var maxY = html.scrollHeight - W.innerHeight; // short pages that barely scroll still get the corner widgets
      body.classList.toggle('scrolled', maxY < 40 || y > Math.min(W.innerHeight * 0.2, (maxY - 20) * 0.5));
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

    /* ---------- playful motion (all of it rests under reduced motion) */
    var fine = W.matchMedia && W.matchMedia('(hover:hover) and (pointer:fine)').matches;
    function words(el, cls) { // wrap each word in a span, keeping inline children like <em> as one unit
      var i = 0;
      [].slice.call(el.childNodes).forEach(function (n) {
        if (n.nodeType === 1) { n.classList.add('w'); n.style.setProperty('--i', i++); return; }
        if (n.nodeType !== 3 || !n.textContent.trim()) return;
        var frag = D.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (t) {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.appendChild(D.createTextNode(t)); return; }
          var w = D.createElement('span'); w.className = 'w'; w.textContent = t; w.style.setProperty('--i', i++); frag.appendChild(w);
        });
        n.parentNode.replaceChild(frag, n);
      });
      el.classList.add(cls);
      return el.querySelectorAll('.w');
    }
    if (!reduce) {
      // headings: words hop in one by one
      var heads = [].filter.call(D.querySelectorAll('.sec-head h2,.close h2,.nf h1,.phero h1,.split h2'), function (h) { return !h.children.length; });
      if ('IntersectionObserver' in W) {
        var hio = new IntersectionObserver(function (es) {
          es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('go'); hio.unobserve(en.target); } });
        }, { threshold: 0.3 });
        heads.forEach(function (h) {
          h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
          var j = 0;
          [].forEach.call(words(h, 'cpop'), function (w) {
            w.setAttribute('aria-hidden', 'true');
            var t = w.textContent; w.textContent = '';
            for (var k = 0; k < t.length; k++) { var c = D.createElement('span'); c.className = 'c'; c.textContent = t[k]; c.style.setProperty('--j', Math.min(j++, 40)); w.appendChild(c); }
          });
          hio.observe(h);
        });
      }

      // statement: words light up as it scrolls through
      var st = D.querySelector('.statement-t'), stW = st ? words(st, 'wlit') : [], lit = -1;
      function light() {
        if (!stW.length) return;
        var r = st.getBoundingClientRect(), vh = W.innerHeight;
        var p = Math.max(0, Math.min(1, (vh * 0.88 - r.top) / (vh * 0.55)));
        var n = Math.round(p * stW.length);
        if (n === lit) return; lit = n;
        for (var k = 0; k < stW.length; k++) stW[k].classList.toggle('on', k < n);
      }

      // marquee: runs faster and leans while you scroll
      var mq = D.querySelector('.marquee-track'), mqA = mq && mq.getAnimations ? mq.getAnimations()[0] : null;
      var lastY = W.scrollY, lastT = performance.now(), vel = 0, spin = false, xbA = [];
      function kick() {
        var now = performance.now(), dy = W.scrollY - lastY, dt = Math.max(16, now - lastT);
        lastY = W.scrollY; lastT = now;
        vel = Math.max(-60, Math.min(60, vel * 0.6 + (dy / dt) * 16 * 0.4));
        if (!spin && (mqA || xbA.length)) { spin = true; requestAnimationFrame(settle); }
      }
      function settle() {
        vel *= 0.92;
        var rate = 1 + Math.min(5, Math.abs(vel) / 8), sk = (Math.max(-8, Math.min(8, -vel / 4))).toFixed(2) + 'deg';
        if (mqA) { mqA.playbackRate = rate; mq.style.setProperty('--sk', sk); }
        for (var q = 0; q < xbA.length; q++) { xbA[q].a.playbackRate = rate; xbA[q].el.style.setProperty('--sk', sk); }
        if (Math.abs(vel) > 0.05) requestAnimationFrame(settle);
        else {
          spin = false; vel = 0;
          if (mqA) { mqA.playbackRate = 1; mq.style.setProperty('--sk', '0deg'); }
          for (var q = 0; q < xbA.length; q++) { xbA[q].a.playbackRate = 1; xbA[q].el.style.setProperty('--sk', '0deg'); }
        }
      }
      W.addEventListener('scroll', function () { light(); kick(); }, { passive: true });
      W.addEventListener('resize', light);
      light();

      // desktop with a mouse: stickers and the pipix layers follow the cursor, big buttons pull toward it
      if (fine) {
        var mx = 0, my = 0, raf = 0, lastM = '', pips = D.querySelectorAll('.art-pip');
        D.addEventListener('pointermove', function (e) {
          mx = e.clientX / W.innerWidth * 2 - 1; my = e.clientY / W.innerHeight * 2 - 1;
          if (!raf) raf = requestAnimationFrame(follow);
        }, { passive: true });
        function follow() {
          raf = 0;
          var key = mx.toFixed(2) + ',' + my.toFixed(2);
          if (key === lastM) return; lastM = key; // skip writes when nothing moved
          var pl = D.getElementById('pc-launch'); // the chat button's eyes look at the cursor
          if (pl) { pl.style.setProperty('--mx', mx.toFixed(2)); pl.style.setProperty('--my', my.toFixed(2)); }
          for (var q = 0; q < pips.length; q++) { pips[q].style.setProperty('--mx', mx.toFixed(2)); pips[q].style.setProperty('--my', my.toFixed(2)); }
          if (lite() || !hero || W.scrollY > hero.offsetHeight) return;
          hero.style.setProperty('--mx', mx.toFixed(3)); hero.style.setProperty('--my', my.toFixed(3));
        }
        [].forEach.call(D.querySelectorAll('.btn-lg,.close .btn,.hdr-cta'), function (b) {
          b.classList.add('mag');
          b.addEventListener('pointermove', function (e) {
            if (lite()) return;
            var r = b.getBoundingClientRect();
            b.style.setProperty('--tx', ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + 'px');
            b.style.setProperty('--ty', ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + 'px');
          });
          b.addEventListener('pointerleave', function () { b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty', '0px'); });
        });
      }
    }

    /* ---------- animation-heavy layer (2026-12-12); nothing here runs under reduced motion */
    if (!reduce) {
      // two crossing marquee bands ride over the top of the footer (added here so they stay out of the page text)
      var ftr = D.querySelector('.ftr');
      if (ftr) {
        var XW = ['Social media', 'Branding', 'Shoots', 'Reels', 'Logos', 'Content calendars', 'Product photos', 'Ad films'];
        var xrow = function (ws) { return '<span>' + ws.join(' <i>✦</i> ') + ' <i>✦</i></span>'; };
        var xb = D.createElement('div'); xb.className = 'xbands'; xb.setAttribute('aria-hidden', 'true');
        xb.innerHTML = '<div class="xb xb1"><div class="xb-track">' + Array(7).join(xrow(XW)) + '</div></div>' +
          '<div class="xb xb2"><div class="xb-track">' + Array(7).join(xrow(XW.slice().reverse())) + '</div></div>';
        ftr.parentNode.insertBefore(xb, ftr);
      }
      // marquee bands react to scroll speed like the hero band
      [].forEach.call(D.querySelectorAll('.xb-track'), function (t) {
        var a = t.getAnimations ? t.getAnimations()[0] : null; if (a) xbA.push({ el: t, a: a, base: a.playbackRate });
      });

      // footer wordmark: letters hop once when it comes into view
      var fm = D.querySelector('.ftr-mark');
      [].forEach.call(D.querySelectorAll('.logo .mark>span,.ftr-mark .mark>span'), function (s) {
        var t = s.textContent; s.textContent = '';
        for (var k = 0; k < t.length; k++) { var b = D.createElement('b'); b.textContent = t[k]; b.style.setProperty('--k', k); s.appendChild(b); }
      });
      if (fm && 'IntersectionObserver' in W) {
        var fio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { fm.classList.add('go'); fio.disconnect(); } }, { threshold: 0.6 });
        fio.observe(fm);
      }

      // links roll their text on hover
      [].forEach.call(D.querySelectorAll('.ftr ul a,.m-links a'), function (a) {
        if (a.children.length || !a.textContent.trim()) return;
        var t = a.textContent.trim(), r = D.createElement('span'), s1 = D.createElement('span'), s2 = D.createElement('span');
        r.className = 'roll'; s1.textContent = t; s2.textContent = t; s2.setAttribute('aria-hidden', 'true');
        r.appendChild(s1); r.appendChild(s2); a.textContent = ''; a.appendChild(r);
      });

      // floating shapes in each section's top and bottom padding
      var SH = [
        '<path d="M20 2c2 11 7 16 18 18-11 2-16 7-18 18-2-11-7-16-18-18C13 18 18 13 20 2z" fill="F" stroke="#1A120B" stroke-width="2.5" stroke-linejoin="round"/>',
        '<circle cx="20" cy="20" r="13" fill="none" stroke="F" stroke-width="7"/><circle cx="20" cy="20" r="16.5" fill="none" stroke="#1A120B" stroke-width="1.6"/><circle cx="20" cy="20" r="9.5" fill="none" stroke="#1A120B" stroke-width="1.6"/>',
        '<path d="M4 26c5-10 9-10 12 0s7 10 12 0 7-10 10-2" fill="none" stroke="#1A120B" stroke-width="7" stroke-linecap="round"/><path d="M4 26c5-10 9-10 12 0s7 10 12 0 7-10 10-2" fill="none" stroke="F" stroke-width="3.6" stroke-linecap="round"/>',
        '<path d="M15 3h10v12h12v10H25v12H15V25H3V15h12z" fill="F" stroke="#1A120B" stroke-width="2.5" stroke-linejoin="round"/>'
      ], COL = ['#FFD23F', '#90EE90', '#89CFF0', '#FFFFFF', '#EC612C'];
      [].forEach.call(D.querySelectorAll('.sec,.close,.phero'), function (sec, i) {
        sec.classList.add('fx-host');
        var spots = sec.classList.contains('phero') ? [['b', 'left:5%'], ['b', 'right:7%'], ['b', 'left:46%']] : [['t', 'left:4%'], ['b', 'right:5%'], ['t', 'right:22%']];
        spots.forEach(function (sp, k) {
          var c = COL[(i + k * 2) % COL.length], d = D.createElement('div');
          if (sec.classList.contains('close') && c === '#EC612C') c = '#FFFFFF';
          d.innerHTML = '<svg class="fx-sh ' + sp[0] + ' s' + (k + 1) + '" style="' + sp[1] + '" viewBox="0 0 40 40" aria-hidden="true">' + SH[(i + k) % SH.length].replace(/"F"/g, '"' + c + '"') + '</svg>';
          sec.insertBefore(d.firstChild, sec.firstChild);
        });
      });

      // a spinning badge by each closing call to action
      [].forEach.call(D.querySelectorAll('.close'), function (c, i) {
        var d = D.createElement('div');
        d.innerHTML = '<svg class="cbadge" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="cb' + i + '" d="M60 60m-42 0a42 42 0 1 1 84 0a42 42 0 1 1-84 0"/></defs>' +
          '<circle cx="60" cy="60" r="57" fill="#FFD23F" stroke="#1A120B" stroke-width="3"/><text font-family="Bricolage Grotesque,sans-serif" font-weight="800" font-size="12.5" fill="#1A120B">' +
          '<textPath href="#cb' + i + '" textLength="262" lengthAdjust="spacing">TELL US ABOUT YOUR BRAND ✦ </textPath></text>' +
          '<path d="M60 40c1.6 9 6 13.4 15 15-9 1.6-13.4 6-15 15-1.6-9-6-13.4-15-15 9-1.6 13.4-6 15-15z" fill="#EC612C" stroke="#1A120B" stroke-width="2.5" stroke-linejoin="round"/></svg>';
        c.appendChild(d.firstChild);
      });

      // a tap on a button throws a few sparks
      var SPK = ['#EC612C', '#FFD23F', '#90EE90', '#89CFF0', '#FFFFFF'];
      D.addEventListener('pointerdown', function (e) {
        if (!D.body.animate || !e.target.closest || !e.target.closest('.btn,.menu-btn,.logo,.svc-card,.m-tile')) return;
        for (var k = 0; k < 10; k++) {
          var s = D.createElement('i'), a = k / 10 * Math.PI * 2 + Math.random() * 0.4, d = 34 + Math.random() * 34;
          s.className = 'spark'; s.setAttribute('aria-hidden', 'true');
          s.style.cssText = 'left:' + e.clientX + 'px;top:' + e.clientY + 'px;background:' + SPK[k % 5];
          D.body.appendChild(s);
          s.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: 'translate(' + (Math.cos(a) * d).toFixed(1) + 'px,' + (Math.sin(a) * d).toFixed(1) + 'px) scale(0)' }],
            { duration: 520 + Math.random() * 200, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = (function (el) { return function () { el.remove(); }; })(s);
        }
      }, { passive: true });

      if (fine) {
        // cards lean toward the mouse with a shine where it points
        [].forEach.call(D.querySelectorAll('.svc-card,.card:not([data-reveal]),.m-tile'), function (c) {
          c.classList.add('tilt');
          c.addEventListener('pointermove', function (e) {
            if (lite()) return;
            var r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
            c.style.setProperty('--ry', ((px - 0.5) * 12).toFixed(2) + 'deg'); c.style.setProperty('--rx', ((0.5 - py) * 9).toFixed(2) + 'deg');
            c.style.setProperty('--gx', (px * 100).toFixed(1) + '%'); c.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
          });
          c.addEventListener('pointerleave', function () { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
        });

        // cursor follower: lags, stretches along its path, swells over links and buttons
        var cur = D.createElement('div'); cur.className = 'cur'; cur.setAttribute('aria-hidden', 'true'); body.appendChild(cur);
        var cx = -99, cy = -99, tx = -99, ty = -99, big = 0, bigT = 0, cRaf = 0;
        D.addEventListener('pointermove', function (e) {
          if (e.pointerType !== 'mouse') return;
          tx = e.clientX; ty = e.clientY; if (cx < -90) { cx = tx; cy = ty; }
          bigT = e.target.closest && e.target.closest('a,button,summary,label,[role="button"]') ? 1 : 0;
          cur.classList.add('on');
          if (!cRaf) cRaf = requestAnimationFrame(cLoop);
        }, { passive: true });
        html.addEventListener('mouseleave', function () { cur.classList.remove('on'); });
        function cLoop() {
          cRaf = 0;
          var dx = tx - cx, dy = ty - cy; cx += dx * 0.22; cy += dy * 0.22; big += (bigT - big) * 0.2;
          var v = Math.min(1, Math.sqrt(dx * dx + dy * dy) / 90), s = 1 + big * 2.6;
          cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0) rotate(' + (Math.atan2(dy, dx) * 57.3).toFixed(1) + 'deg) scale(' +
            (s * (1 + v * 0.6)).toFixed(3) + ',' + (s * (1 - v * 0.35)).toFixed(3) + ')';
          if (Math.abs(dx) + Math.abs(dy) > 0.4 || Math.abs(bigT - big) > 0.01) cRaf = requestAnimationFrame(cLoop); // rests when the mouse rests
        }
      }
    }

    /* ---------- confetti (a sent enquiry, a chat lead) */
    function confetti(from) {
      if (reduce || !D.body.animate) return;
      var r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : { left: W.innerWidth / 2, top: W.innerHeight / 2, width: 0, height: 0 };
      var x = r.left + r.width / 2, y = r.top + r.height / 2, cols = ['#EC612C', '#FFD23F', '#90EE90', '#89CFF0', '#FFFFFF'];
      for (var k = 0; k < 36; k++) {
        var c = D.createElement('i'); c.className = 'confetti'; c.setAttribute('aria-hidden', 'true');
        c.style.cssText = 'left:' + x + 'px;top:' + y + 'px;background:' + cols[k % 5] + (k % 3 ? '' : ';border-radius:50%');
        D.body.appendChild(c);
        var a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 220, dx = Math.cos(a) * d, dy = Math.sin(a) * d - 120;
        c.animate([{ transform: 'translate(-50%,-50%) rotate(0)', opacity: 1 },
          { transform: 'translate(' + dx + 'px,' + (dy + 260) + 'px) rotate(' + (Math.random() * 720 - 360) + 'deg)', opacity: 0 }],
          { duration: 1100 + Math.random() * 700, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = (function (el) { return function () { el.remove(); }; })(c);
      }
    }
    W.pipConfetti = confetti;

    /* ---------- scroll progress stripe */
    var bar = D.createElement('div'); bar.className = 'progress'; bar.setAttribute('aria-hidden', 'true'); body.appendChild(bar);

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
              confetti(sendBtn);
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
