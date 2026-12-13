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

    /* ---------- pause button: stops every looping animation (WCAG 2.2.2), remembered on this device */
    var still = D.querySelector('.still-btn');
    function setStill(on) {
      html.classList.toggle('still', on);
      if (still) { still.setAttribute('aria-pressed', on ? 'true' : 'false'); still.setAttribute('aria-label', on ? 'Play animations' : 'Pause animations'); }
      try { if (on) localStorage.pxStill = '1'; else localStorage.removeItem('pxStill'); } catch (e) {}
    }
    if (still) { setStill(html.classList.contains('still')); still.addEventListener('click', function () { setStill(!html.classList.contains('still')); }); }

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
          var ta = D.querySelector('.tva'); if (ta) { ta.style.setProperty('--mx', mx.toFixed(3)); ta.style.setProperty('--my', my.toFixed(3)); }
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

    /* ---------- scroll journey (2026-12-12, pass 2): Pip rides a trail that draws itself from the first section down to the
       footer wordmark, landing there on the last scroll; on wide screens the four "how it works" steps deal in one by one
       while that section holds still. Nothing here runs under reduced motion. */
    if (!reduce && D.body.animate) {
      var mainEl = D.querySelector('main'), PCOL = ['#EC612C', '#89CFF0', '#90EE90', '#FFD23F'];

      // pinned steps: wide screens only, and only when the section's content fits one screen with room to spare
      var how = D.getElementById('how'), howLi = how ? [].slice.call(how.querySelectorAll('.steps>li')) : [], howT = [];
      function pinCheck() {
        var w = how && how.querySelector('.wrap');
        if (!w || howLi.length < 2) return;
        var a = w.firstElementChild, b = w.lastElementChild, hc = b.offsetTop + b.offsetHeight - a.offsetTop; // layout sizes, no transforms
        var ok = !lite() && hc + 140 < W.innerHeight - 84;
        if (ok !== how.classList.contains('pin')) { how.classList.toggle('pin', ok); howT = []; }
        howTop = absPos(how)[1]; howH = how.offsetHeight;
      }
      var howTop = 0, howH = 1;
      function pinUpdate(sy, vh) {
        if (!how || !how.classList.contains('pin')) return;
        var sp = Math.max(0, Math.min(1, (sy - howTop) / Math.max(1, howH - vh)));
        for (var i = 0; i < howLi.length; i++) {
          var t = Math.max(0, Math.min(1, (sp - 0.03 - i * 0.2) / 0.2));
          t = Math.round((1 - Math.pow(1 - t, 3)) * 1000) / 1000; // ease out
          if (t !== howT[i]) { howT[i] = t; howLi[i].style.setProperty('--t', t); }
        }
      }

      // Pip and the trail
      var trail = D.createElement('div'), pg = D.createElement('div');
      trail.className = 'trail'; trail.setAttribute('aria-hidden', 'true');
      pg.className = 'pipgo'; pg.setAttribute('aria-hidden', 'true');
      pg.innerHTML = '<svg viewBox="64 118 272 266"><path class="pg-body" d="M200 132c78 0 122 58 122 134s-50 106-122 106S78 342 78 266s44-134 122-134z" stroke="#1A120B" stroke-width="11"/>' +
        '<path d="M118 182c12-18 32-30 54-35" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".55"/>' +
        '<g class="pip-eyes"><ellipse cx="160" cy="244" rx="25" ry="30" fill="#fff" stroke="#1A120B" stroke-width="9"/><ellipse cx="240" cy="244" rx="25" ry="30" fill="#fff" stroke="#1A120B" stroke-width="9"/>' +
        '<g class="pg-look"><circle cx="160" cy="248" r="13" fill="#1A120B"/><circle cx="240" cy="248" r="13" fill="#1A120B"/></g></g>' +
        '<circle cx="128" cy="300" r="15" fill="#FFD23F"/><circle cx="272" cy="300" r="15" fill="#FFD23F"/><path d="M168 304q32 32 64 0" fill="none" stroke="#1A120B" stroke-width="10" stroke-linecap="round"/></svg>' +
        '<span class="pg-hi">hi!</span>';
      body.appendChild(trail); body.appendChild(pg);

      var JX = [], JY = [], JL = [], JU = [], JS = [], JC = [], pieces = [], stars = [], jU = 1, jY0 = 0, jYE = 1, jMax = 1, jR0 = 0.6, jR1 = 0.5, jOn = false;
      var uc = -1, jRaf = 0, pX = 0, pY = 0, lean = 0, landed = false, jCi = -1, sparkN = 0;
      function absPos(el) { var t = 0, l = 0; while (el) { t += el.offsetTop; l += el.offsetLeft; el = el.offsetParent; } return [l, t]; }
      function jSpark(x, y, n, d0, d1) {
        for (var k = 0; k < n; k++) {
          var s = D.createElement('i'), a = k / n * Math.PI * 2 + Math.random() * 0.6, d = d0 + Math.random() * d1;
          s.className = 'spark'; s.setAttribute('aria-hidden', 'true');
          s.style.cssText = 'left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;background:' + PCOL[(k + sparkN) % 4];
          body.appendChild(s);
          s.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: 'translate(' + (Math.cos(a) * d).toFixed(1) + 'px,' + (Math.sin(a) * d).toFixed(1) + 'px) scale(0)' }],
            { duration: 480 + Math.random() * 260, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = (function (el) { return function () { el.remove(); }; })(s);
        }
      }

      function jBuild() {
        jOn = false; pg.classList.remove('on'); trail.style.height = '0px'; trail.textContent = ''; pieces = []; stars = [];
        var secs = mainEl ? [].filter.call(mainEl.children, function (el) { return (el.tagName === 'SECTION' || el.classList.contains('sec')) && el.offsetHeight > 0; }) : [];
        var ft = D.querySelector('.ftr'), vw = html.clientWidth, vh = W.innerHeight, sy = W.scrollY || html.scrollTop;
        jMax = body.offsetHeight - vh;
        if (secs.length < 2 || !ft || jMax < vh * 1.2) return; // short pages keep still
        secs = secs.slice(1); // the trail starts under the hero
        var wrap = D.querySelector('main .sec .wrap, main .close .wrap'); if (!wrap) return;
        var wp = absPos(wrap), wcs = getComputedStyle(wrap);
        var gl = wp[0] + parseFloat(wcs.paddingLeft), gr = vw - wp[0] - wrap.offsetWidth + parseFloat(wcs.paddingRight), gut = Math.min(gl, gr);
        var pz = Math.round(Math.max(20, Math.min(64, gut * 0.84))), big = vw >= 900;
        var xl = Math.max(gl / 2, pz / 2 + 1), xr = vw - Math.max(gr / 2, pz / 2 + 1), amp = Math.max(0, Math.min(gut / 2 - pz / 2 - 6, 36));
        pg.style.setProperty('--pz', pz + 'px');
        // each block in page coordinates; the trail runs down the side gutters and crosses between blocks in their padding
        var bl = secs.concat([ft]).map(function (el) {
          var et = absPos(el)[1], cs = getComputedStyle(el), pinned = el.classList.contains('pin');
          return { t: et, b: et + el.offsetHeight, pt: pinned ? 92 : parseFloat(cs.paddingTop) || 60, pb: pinned ? 32 : parseFloat(cs.paddingBottom) || 60 };
        });
        var n = bl.length - 1, side = function (i) { return i % 2 ? xr : xl; };
        // landing spot: on top of the footer wordmark's last letter when that shows on the last screen, else a pad on the last screen
        var mk = ft.querySelector('.ftr-mark .mark'), ex = 0, ey = 0, onMark = false;
        if (mk) {
          var mp = absPos(mk), fs = parseFloat(getComputedStyle(mk).fontSize);
          ex = mp[0] + mk.offsetWidth * 0.86; ey = mp[1] + fs * 0.3 - pz * 0.44;
          onMark = ey - jMax > vh * 0.1 && ey - jMax < vh * 0.88;
        }
        if (!onMark) { ex = side(n); ey = jMax + vh * 0.62; }
        // gutters narrower than Pip (phones): it would sit on the footer text, so the trail comes down the right gutter and
        // hooks into the first spot left of it where Pip and its "hi!" stay clear of every footer text line
        var hook = 0;
        if (!onMark && gut < pz + 12) {
          var tl = [], tw = D.createTreeWalker(ft, NodeFilter.SHOW_TEXT), tn, rg = D.createRange(), hx = vw - pz * 0.22 - 44;
          while ((tn = tw.nextNode())) if (tn.data.trim()) { rg.selectNodeContents(tn); [].push.apply(tl, rg.getClientRects()); }
          // shortcut: text boxes come from the screen, which is right while footer text has no scroll animation
          [0.62, 0.52, 0.72, 0.44, 0.8].some(function (f) {
            var y = jMax + vh * f - sy, l = hx - pz / 2 - 6, r = hx + pz * 0.22 + 40, t = y - pz / 2 - 26, b = y + pz / 2 + 6;
            if (tl.some(function (q) { return q.right > l && q.left < r && q.bottom > t && q.top < b; })) return false;
            ex = hx; ey = y + sy; hook = Math.min(64, vh * 0.08); return true;
          });
        }

        var X = [], Y = [], L = [], U = [], S = [], C = [], spin = 0;
        function add(x, y, ci) {
          var m = X.length;
          if (m) {
            var dx = x - X[m - 1], dy = y - Y[m - 1], dl = Math.sqrt(dx * dx + dy * dy);
            if (dl < 0.5) return;
            L.push(L[m - 1] + dl); U.push(U[m - 1] + Math.max(dy, dl * 0.22)); // scroll "budget": downhill by height, sideways and uphill by a share of length
          } else { L.push(0); U.push(0); }
          X.push(x); Y.push(y); S.push(spin); C.push(ci);
        }
        function cubic(p, ci) {
          var est = Math.hypot(p[2] - p[0], p[3] - p[1]) + Math.hypot(p[4] - p[2], p[5] - p[3]) + Math.hypot(p[6] - p[4], p[7] - p[5]);
          for (var k = 1, m = Math.max(4, Math.ceil(est / 5)); k <= m; k++) {
            var t = k / m, q = 1 - t, a = q * q * q, b = 3 * q * q * t, c = 3 * q * t * t, d = t * t * t;
            add(a * p[0] + b * p[2] + c * p[4] + d * p[6], a * p[1] + b * p[3] + c * p[5] + d * p[7], ci);
          }
        }
        function loop(cx, cy, r, dir, ci) { // a loop-the-loop that starts and ends at (cx, cy), heading dir
          var s0 = spin;
          for (var k = 1, m = Math.max(16, Math.ceil(2 * Math.PI * r / 5)); k <= m; k++) {
            var t = k / m, ph = Math.PI / 2 - dir * 2 * Math.PI * t;
            spin = s0 - dir * 360 * t;
            add(cx + r * Math.cos(ph), cy - r + r * Math.sin(ph), ci);
          }
        }
        function run(x, ya, yb, ci) { // down a gutter, with a gentle wave where the gutter is wide
          if (yb < ya + 4) return;
          for (var k = 1, m = amp ? Math.ceil((yb - ya) / 6) : 1; k <= m; k++) {
            var y = ya + (yb - ya) * k / m, e = Math.sin(Math.PI * (y - ya) / (yb - ya));
            add(x + (x < vw / 2 ? 1 : -1) * amp * e * e * Math.sin((y - ya) / 560 * Math.PI * 2), y, ci);
          }
        }

        var y0 = bl[0].t + bl[0].pt * 0.45, ends = [];
        add(xl, y0, 0);
        for (var i = 0; i < n; i++) {
          var A = bl[i].b - bl[i].pb, B = bl[i + 1].t + bl[i + 1].pt, last = i === n - 1;
          var ya = A + (B - A) * 0.12, ym = A + (B - A) * 0.5, yb = last ? ey - hook : A + (B - A) * 0.88;
          var xa = side(i), xb = last ? (hook ? xr : ex) : side(i + 1), xm = (xa + xb) / 2, r = Math.max(0, Math.min(56, (ym - A - 6) / 2, xm - 4, vw - xm - 4));
          var k0 = X.length - 1;
          run(xa, Y[k0], ya, i);
          if (X.length - 1 > k0) pieces.push({ k0: k0, k1: X.length - 1 });
          k0 = X.length - 1;
          cubic([xa, Math.max(ya, Y[k0]), xa, ym, xa + (xm - xa) * 0.45, ym, xm, ym], i);
          if (r > 12) { loop(xm, ym, r, xb > xa ? 1 : -1, i + 1); stars.push({ x: xm, y: ym - r, r: r, k: X.length - 1 }); }
          cubic([xm, ym, xm + (xb - xm) * 0.55, ym, xb, ym, xb, yb], i + 1);
          if (last && hook) cubic([xr, yb, xr, ey - hook * 0.2, xr - (xr - ex) * 0.3, ey, ex, ey], i + 1);
          pieces.push({ k0: k0, k1: X.length - 1 }); ends.push(X.length - 1);
        }
        // each section's run plus its crossing gets exactly its own height of scroll, so Pip never drifts far from mid-screen
        for (var e = 0, kp = 0, V = U.slice(); e < ends.length; e++) {
          var ke = ends[e], sc = (Y[ke] - Y[kp]) / Math.max(1, V[ke] - V[kp]);
          for (var q = kp + 1; q <= ke; q++) U[q] = U[kp] + (V[q] - V[kp]) * sc;
          kp = ke;
        }

        var H = body.offsetHeight, wO = big ? 7 : 5, wC = big ? 3.5 : 2.5, out = '';
        pieces.forEach(function (p) {
          var d = 'M' + X[p.k0].toFixed(1) + ' ' + Y[p.k0].toFixed(1);
          for (var k = p.k0 + 1; k <= p.k1; k++) d += 'L' + X[k].toFixed(1) + ' ' + Y[k].toFixed(1);
          out += '<g class="tr-p off"><path class="tr-o" d="' + d + '" pathLength="1" stroke-dasharray="1 1" stroke-width="' + wO + '"/>' +
            '<path class="tr-c" d="' + d + '" pathLength="1" stroke-dasharray="1 1" stroke-width="' + wC + '"/></g>';
        });
        stars.forEach(function (s, k) {
          out += '<g class="tr-star" transform="translate(' + s.x.toFixed(1) + ' ' + s.y.toFixed(1) + ') scale(' + (s.r / 30).toFixed(3) + ')"><g>' +
            '<path d="M20 2c2 11 7 16 18 18-11 2-16 7-18 18-2-11-7-16-18-18C13 18 18 13 20 2z" transform="translate(-20 -20)" fill="' + PCOL[(k + 1) % 4] + '" stroke="#1A120B" stroke-width="2.5" stroke-linejoin="round"/></g></g>';
        });
        out += '<circle class="tr-pad" cx="' + xl.toFixed(1) + '" cy="' + y0.toFixed(1) + '" r="' + (pz * 0.62).toFixed(1) + '"/>';
        if (!onMark) out += '<circle class="tr-pad" cx="' + ex.toFixed(1) + '" cy="' + ey.toFixed(1) + '" r="' + (pz * 0.62).toFixed(1) + '"/>';
        trail.style.height = H + 'px';
        trail.innerHTML = '<svg width="' + vw + '" height="' + H + '" viewBox="0 0 ' + vw + ' ' + H + '">' + out + '</svg>';
        var gs = trail.querySelectorAll('.tr-p'), ss = trail.querySelectorAll('.tr-star');
        pieces.forEach(function (p, k) { p.el = gs[k]; p.f = -1; });
        stars.forEach(function (s, k) { s.el = ss[k]; s.hit = false; });
        JX = X; JY = Y; JL = L; JU = U; JS = S; JC = C; jU = U[U.length - 1]; jY0 = y0; jYE = ey;
        jR0 = big ? 0.6 : 0.56; jR1 = Math.max(0.1, Math.min(0.9, (ey - jMax) / vh));
        jOn = true; uc = -1; jCi = -1; landed = false; pg.classList.remove('landed'); pg.classList.add('on');
        jKick();
      }

      // section transitions: each section shrinks into a rounded card on a dark stage as it leaves (held at its bottom edge)
      // and grows back from a card as it arrives (held at its top edge), so every seam turns into two cards passing
      var stage = [];
      function secMeasure() {
        stage = mainEl ? [].filter.call(mainEl.children, function (el) { return el.tagName === 'SECTION' && el.offsetHeight > 0; })
          .map(function (el) { return { el: el, t: absPos(el)[1], h: el.offsetHeight, k: '' }; }) : [];
        if (stage.length < 2) stage = [];
        html.classList.toggle('stage', stage.length > 0);
      }
      function secUpdate(sy, vh) {
        var band = vh * 0.5, sk = lite() ? 0.07 : 0.11, sr = lite() ? 22 : 40;
        for (var i = 0; i < stage.length; i++) {
          var s = stage[i], top = s.t - sy, bot = top + s.h;
          var a = i ? Math.max(0, Math.min(1, (top - vh + band) / band)) : 0, b = Math.max(0, Math.min(1, (vh - bot) / band));
          var e = Math.max(a, b); e = Math.round(e * e * (3 - 2 * e) * 1000) / 1000;
          var vis = top < vh && bot > 0, key = e + (b > a ? 'b' : 't') + (vis ? 1 : 0);
          if (key === s.k) continue;
          s.k = key;
          var st = s.el.style;
          if (!e) { st.scale = st.clipPath = st.transformOrigin = st.willChange = ''; continue; }
          st.willChange = vis ? 'transform' : '';
          st.transformOrigin = b > a ? '50% 100%' : '50% 0';
          st.scale = (1 - sk * e).toFixed(4);
          st.clipPath = 'inset(0 round ' + (sr * e).toFixed(1) + 'px)';
        }
      }

      // the film reel: rolls along the bottom of the screen from the first scroll to the last (turning by the distance it travels)
      // and lays a film strip behind it
      var reel = D.createElement('div');
      reel.className = 'reel'; reel.setAttribute('aria-hidden', 'true');
      reel.innerHTML = '<div class="reel-lay"><i class="reel-film"></i></div><div class="reel-w"><svg viewBox="-50 -50 100 100">' +
        '<circle r="45" fill="#EC612C" stroke="#1A120B" stroke-width="6"/><circle r="33" fill="none" stroke="#FFD23F" stroke-width="5" stroke-dasharray="9 7"/>' +
        [0, 72, 144, 216, 288].map(function (d) { var a = d / 57.2958; return '<circle cx="' + (Math.cos(a) * 22).toFixed(1) + '" cy="' + (Math.sin(a) * 22).toFixed(1) + '" r="9.5" fill="#FFF4E8" stroke="#1A120B" stroke-width="4"/>'; }).join('') +
        '<circle r="7" fill="#1A120B"/><circle r="2.6" fill="#FFF4E8"/></svg></div>';
      body.appendChild(reel);
      var rLay = reel.firstChild, rFilm = rLay.firstChild, rW = reel.lastChild, rSvg = rW.firstChild, rR = 32, rEnd = 0, rVW = 0, rMax = 1, rc = NaN, rLast = '', rDone = false;
      var rCb = null, rObs = 'ResizeObserver' in W && new ResizeObserver(function () { reelMeasure(); jKick(); }); // the chat button's width settles when its font loads
      function reelMeasure() {
        rVW = html.clientWidth; rR = rVW < 900 ? 22 : 32; rMax = Math.max(1, body.offsetHeight - W.innerHeight); // layout height: scroll scenes below the screen overhang it until they settle
        var cb = D.getElementById('pc-launch');
        if (cb && cb !== rCb && rObs) { rCb = cb; rObs.observe(cb); }
        rEnd = cb && cb.offsetWidth ? cb.offsetLeft - rR - 12 : rVW - rR - 16; // stops short of the chat button
        reel.style.setProperty('--rd', rR * 2 + 'px');
        reel.classList.toggle('on', rMax > W.innerHeight * 0.5);
        rc = NaN; rLast = '';
      }
      function reelUpdate(sy) {
        if (!reel.classList.contains('on')) return false;
        var p = Math.max(0, Math.min(1, sy / rMax)), xt = -rR + (rEnd + rR) * p;
        rc = rc !== rc ? xt : rc + (xt - rc) * 0.2;
        if (Math.abs(xt - rc) < 0.3) rc = xt;
        var k = rc.toFixed(1);
        if (k !== rLast) {
          rLast = k;
          rW.style.transform = 'translate3d(' + k + 'px,0,0)';
          rSvg.style.rotate = (rc / rR * 57.2958).toFixed(1) + 'deg'; // rolls without slipping
          rLay.style.transform = 'translate3d(' + (rc - rVW).toFixed(1) + 'px,0,0)'; rFilm.style.transform = 'translate3d(' + (rVW - rc).toFixed(1) + 'px,0,0)';
        }
        var done = p > 0.995; if (done !== rDone) { rDone = done; reel.classList.toggle('done', done); }
        return rc !== xt;
      }

      // the travelling phone (2026-12-13): the hero phone leaves the hero and lands beside each section in turn (the empty
      // .tv-dock boxes), flipping and rolling between them, changing its screen to match the section and coming apart layer by
      // layer while the steps deal in; it ends on its back beside the footer wordmark. Spots are measured from layout
      // (offsetTop) and then put through the same shrink secUpdate gives their section, so the phone lines up with the page.
      var tvHero = html.classList.contains('tv') ? D.querySelector('.hero-obj[data-tv]') : null, tv = null, tvP, tvFl, tvFi, tvD = [], tvOn = false;
      var TVP = { hero: [0, 0, 0], feed: [7, -18, 4], steps: [-90, -26, 14, 1, 1], video: [-5, 16, 0], hi: [-13, 12, 0], chat: [5, -14, 4], home: [9, 180, 8] }; // turn z, y, x; landscape; comes apart
      var TVSPIN = [[360, 0], [0, -360], [-360, 0], [0, 360], [360, 0], [360, 0]]; // the extra turn on each flight (y, x)
      if (tvHero) {
        var tvPost = function (c) { return '<div class="tvp" style="--c:var(--' + c + ')"><span></span><i></i><em></em></div>'; };
        var tvPosts = ['lime', 'sky', 'sun', 'orange', 'sky', 'lime'].map(tvPost).join('');
        var tvCells = function (k) { return new Array(k + 1).join('<i></i>'); };
        tv = D.createElement('div'); tv.className = 'tva'; tv.setAttribute('aria-hidden', 'true');
        tv.innerHTML = '<i class="tv-blob"></i><div class="tv-pose"></div>';
        tvP = tv.lastChild;
        tvFl = tvHero.querySelector('.flip').cloneNode(true);
        tvFl.innerHTML = tvFl.innerHTML.replace(/id="(scr|pb-p)"/g, 'id="tv-$1"').replace(/#(scr|pb-p)\b/g, '#tv-$1').replace(/ role="img" aria-label="[^"]*"/, '');
        tvFi = tvFl.querySelector('.flip-in');
        tvFl.querySelector('.face.front').insertAdjacentHTML('beforeend', '<div class="tv-scr">' +
          '<div class="tv-s tv-feed"><div class="tvf-bar"><b></b><span>pipix</span></div><div class="tvf-col"><div class="tvf-run">' + tvPosts + tvPosts + '</div></div></div>' +
          '<div class="tv-s tv-steps"><div class="tv-l">' +
            '<div class="tvs tvs1"><p class="tvs-h"><b>1</b>Tell us about your brand</p><div class="tvs-f">' + tvCells(3) + '</div><span class="tvs-go">Send</span></div>' +
            '<div class="tvs tvs2" style="--c:var(--sky);--n:var(--white)"><p class="tvs-h"><b>2</b>We talk and plan</p><div class="tvs-cal">' + tvCells(21) + '</div></div>' +
            '<div class="tvs tvs3" style="--c:var(--ink);--n:var(--lime)"><p class="tvs-h"><b>3</b>We make it</p><span class="tvs-vf"></span><span class="tvs-rec">REC</span><span class="tvs-pip"></span></div>' +
            '<div class="tvs tvs4" style="--c:var(--lime);--n:var(--sun)"><p class="tvs-h"><b>4</b>It goes live</p><span class="tvs-ok">Posted</span><span class="tvs-post"></span>' + '<i class="tvs-hz"></i><i class="tvs-hz"></i><i class="tvs-hz"></i></div>' +
          '</div></div>' +
          '<div class="tv-s tv-vid"><div class="tvv-bars">' + tvCells(3) + '</div>' +
            '<div class="tvv" style="--c:var(--lime)"><span class="tvv-ic ic-feed">' + tvCells(9) + '</span><b>feed</b></div>' +
            '<div class="tvv" style="--c:var(--sky)"><span class="tvv-ic ic-shelf"></span><b>shelf</b></div>' +
            '<div class="tvv" style="--c:var(--sun)"><span class="tvv-ic ic-screen"></span><b>screen</b></div></div>' +
          '<div class="tv-s tv-hi"><b>Case studies</b><div class="tvh-g">' + tvCells(6) + '</div><span class="tvh-p">On their way</span></div>' +
          '<div class="tv-s tv-chat"><div class="tvc-top"><i></i>Pipix</div><div class="tvc-list"><p class="me">What does Pipix do?</p><p class="us">Social media, branding and shoots.</p>' +
            '<p class="me">Can I hire you for just one?</p><p class="us">Yes. Plenty of brands start with one.</p><span class="tvc-dots">' + tvCells(3) + '</span></div></div>' +
          '</div>');
        tvP.appendChild(tvFl); body.appendChild(tv);
      }
      function tvSec(el) { for (var i = 0; i < stage.length; i++) if (stage[i].el.contains(el)) return i; return -1; }
      function tvMeasure() {
        if (!tv) return;
        var vh = W.innerHeight, maxS = Math.max(1, body.offsetHeight - vh), els = D.querySelectorAll('[data-tv]'), i;
        tvVW = html.clientWidth; tvLite = lite(); // read here, not per frame: after the section transforms are written they would force a layout
        tvD = [];
        for (i = 0; i < els.length; i++) {
          var el = els[i], key = el.getAttribute('data-tv');
          if (!TVP[key] || !el.offsetHeight) continue;
          var pv = tvD[tvD.length - 1]; // two last spots: keep the first if it is on the last screen, else take the second
          if (key === 'home' && pv && pv.k === 'home') { if (pv.y + pv.h / 2 - maxS >= vh * 0.15) continue; tvD.pop(); }
          var x = el.offsetLeft, y = el.offsetTop, p = el.offsetParent, st = null;
          while (p) { if (getComputedStyle(p).position === 'sticky') { st = p; break; } x += p.offsetLeft; y += p.offsetTop; p = p.offsetParent; }
          var d = { k: key, ps: TVP[key], x: x, y: y, w: el.offsetWidth, h: el.offsetHeight, sec: tvSec(el), st: !!st };
          if (st) { // inside a pinned (sticky) box: y is measured from that box, which holds still while its parent scrolls past
            var par = st.parentElement, pcs = getComputedStyle(par), pt = absPos(par)[1];
            d.x += absPos(st)[0]; d.n0 = pt + parseFloat(pcs.paddingTop); d.sT = parseFloat(getComputedStyle(st).top) || 0;
            d.lim = pt + par.offsetHeight - parseFloat(pcs.paddingBottom) - st.offsetHeight;
          }
          // the phone sits on a spot while the spot's middle is in the middle 44% of the screen (or the spot is pinned)
          var c = d.y + d.h / 2, lo = vh * 0.72, hi = vh * 0.28;
          if (!d.st) { d.hA = c - lo; d.hB = c - hi; }
          else { var P = d.sT + c, nC = d.n0 + c, s2 = d.lim - d.sT; d.hA = P <= lo ? nC - lo : s2 + P - lo; d.hB = P >= hi ? s2 + P - hi : nC - hi; }
          tvD.push(d);
        }
        var n = tvD.length;
        if (n < 2) { html.classList.remove('tv'); tv.remove(); tv = null; tvOn = false; return; }
        tvD[0].hA = -1e9; tvD[n - 1].hB = 1e9; tvD[n - 1].hA = Math.min(tvD[n - 1].hA, maxS - 2); // lands by the last scroll
        for (i = 1; i < n; i++) { // every flight gets at least 36% of a screen of scrolling
          var a = tvD[i - 1], b = tvD[i], g = vh * 0.36;
          if (b.hA - a.hB < g) { b.hA = Math.min((a.hB + b.hA + g) / 2, i === n - 1 ? maxS - 2 : 1e9); a.hB = b.hA - g; }
        }
        // the side spot for long gaps (it never leaves the screen): in the right-hand margin when that is wide enough,
        // else peeking in from the right edge
        var wr = D.querySelector('main section .wrap'), gut = wr ? (tvVW - wr.clientWidth) / 2 + parseFloat(getComputedStyle(wr).paddingRight) : 16;
        var kR = tvLite ? 0.27 : 0.34, wR = 320 * kR;
        tvR = [gut >= wR + 30 ? tvVW - gut / 2 : tvVW + wR / 2 - Math.max(gut - 8, wR * (tvLite ? 0.5 : 0.62)), vh * 0.5, kR];
        tvOn = true; tvS = NaN; tvK = '';
      }
      function tvScale(i, sy, vh) { // the shrink secUpdate gives section i: [scale, its origin's y on screen]
        var s = stage[i], top = s.t - sy, bot = top + s.h, band = vh * 0.5;
        var a = i ? Math.max(0, Math.min(1, (top - vh + band) / band)) : 0, b = Math.max(0, Math.min(1, (vh - bot) / band)), e = Math.max(a, b);
        e = e * e * (3 - 2 * e);
        return [1 - (tvLite ? 0.07 : 0.11) * e, b > a ? bot : top];
      }
      function tvPlace(d, sy, vh, vw) { // where a spot is on screen now: [centre x, centre y, phone scale]
        var c = d.y + d.h / 2, cy, cx = d.x + d.w / 2, w = d.w, h = d.h;
        if (d.st) { var v = d.n0 - sy; if (v < d.sT) v = Math.min(d.sT, d.lim - sy); cy = v + c; } else cy = c - sy;
        if (d.sec >= 0 && stage[d.sec]) { var q = tvScale(d.sec, sy, vh); cx = vw / 2 + (cx - vw / 2) * q[0]; cy = q[1] + (cy - q[1]) * q[0]; w *= q[0]; h *= q[0]; }
        var k = d.ps[3] ? Math.min(w / 600, h / 320) : Math.min(w / 320, h / 600);
        return [cx, cy, d.k === 'hero' ? k : k * (d.ps[4] ? 0.8 : 0.86)]; // room for the turn (and the layers coming apart) inside the spot
      }
      var TVR = [-8, 180, 6], tvR = [0, 0, 0.3], tvVW = 0, tvLite = false, tvS = NaN, tvK = '', tvCalmed = false, tvGo = -1, tvE = -1, tvHome = false, tvOut = null, tvEx = null, tvFly = null, tvRest = null;
      function tvCalm(on) { // away from the hero the phone stops its own 9s flip (from wherever it is), so its screens stay readable
        if (on === tvCalmed) return;
        tvCalmed = on;
        if (!on) { tvFi.classList.remove('calm'); tvFi.classList.add('again'); return; }
        var m = getComputedStyle(tvFi).transform, a = 0;
        if (m && m !== 'none' && W.DOMMatrixReadOnly) { var M = new DOMMatrixReadOnly(m); a = Math.atan2(-M.m13, M.m11) * 57.2958; }
        tvFi.classList.remove('again'); tvFi.classList.add('calm');
        if (Math.abs(a) > 1) tvFi.animate([{ transform: 'rotateY(' + a.toFixed(1) + 'deg)' }, { transform: 'rotateY(0deg)' }], { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
      function tvSm(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
      function tvUpdate(sy, vh) {
        if (!tvOn || !tv) return false;
        tvS = tvS !== tvS ? sy : tvS + (sy - tvS) * 0.16; // the flights lag the scroll a little; a landed phone sticks to its spot
        if (Math.abs(sy - tvS) < 0.5) tvS = sy;
        var n = tvD.length, j = 0, vw = tvVW;
        while (j < n - 1 && tvS > tvD[j].hB) j++;
        var b = tvD[j], a = b, f = 0, u = 0, G = 0, leg = -1;
        if (tvS < b.hA) { a = tvD[j - 1]; leg = j - 1; G = Math.max(1, b.hA - a.hB); u = Math.max(0, Math.min(1, (tvS - a.hB) / G)); }
        var A = tvPlace(a, sy, vh, vw), B = leg < 0 ? A : tvPlace(b, sy, vh, vw);
        if (leg >= 0) { A[1] = Math.max(A[1], 0); B[1] = Math.min(B[1], vh); } // the ends of a flight stay on screen, so the phone never leaves it
        // every bit of scroll moves the phone: a flight is scrubbed along the whole gap; a long gap goes out to the side spot,
        // turns to its logo side and rocks there as you scroll (never edge-on, so it never thins to a sliver), then comes in
        // again; a landed phone rocks as its section scrolls past
        var P0 = A, P1 = B, r0 = a.ps, r1 = b.ps, q = 0, sp = [0, 0], wob = 0, bob = 0, rest = false;
        if (leg >= 0 && G > vh) {
          var L = Math.min(0.45, vh * 0.42 / G), m = Math.max(1, Math.round(G / (0.7 * vh)));
          if (u < L) { q = tvSm(u / L); P1 = tvR; r1 = TVR; }
          else if (u > 1 - L) { q = tvSm((u - 1 + L) / L); P0 = tvR; r0 = TVR; }
          else { P0 = P1 = tvR; r0 = r1 = TVR; rest = true; }
          f = u; wob = Math.sin(2 * Math.PI * m * u); sp = [wob * (tvLite ? 12 : 32), 0]; bob = wob * vh * 0.02; wob *= 6; // its screen changes at the middle, back to you
        } else if (leg >= 0) { f = q = tvSm(u); sp = TVSPIN[leg % TVSPIN.length]; sp = [sp[0] * q, sp[1] * q]; }
        else if (b.k !== 'hero' && b.k !== 'home') { var sw = Math.sin(2 * Math.PI * Math.max(0, Math.min(1, (tvS - b.hA) / Math.max(1, b.hB - b.hA)))); sp = [sw * (b.ps[4] ? 8 : 12), 0]; wob = sw * 3; }
        var sn = Math.sin(Math.PI * q), dir = P1[0] < P0[0] ? -1 : 1; // bulge towards the side it is heading for
        var cx = P0[0] + (P1[0] - P0[0]) * q + sn * vw * 0.06 * dir, cy = P0[1] + (P1[1] - P0[1]) * q + bob, kk = (P0[2] + (P1[2] - P0[2]) * q) * (1 + 0.18 * sn);
        var rz = r0[0] + (r1[0] - r0[0]) * q + sn * 14 * dir + wob, ry = r0[1] + (r1[1] - r0[1]) * q + sp[0], rx = r0[2] + (r1[2] - r0[2]) * q + sp[1];
        var key = cx.toFixed(1) + ',' + cy.toFixed(1) + ',' + kk.toFixed(4) + ',' + rz.toFixed(1) + ',' + ry.toFixed(1) + ',' + rx.toFixed(1);
        if (key !== tvK) {
          tvK = key;
          tv.style.transform = 'translate3d(' + (cx - 160).toFixed(1) + 'px,' + (cy - 300).toFixed(1) + 'px,0) scale(' + kk.toFixed(4) + ')';
          tvP.style.transform = 'rotateY(' + ry.toFixed(1) + 'deg) rotateX(' + rx.toFixed(1) + 'deg) rotateZ(' + rz.toFixed(1) + 'deg)';
        }
        // on the steps spot: the layers come apart, and the screen shows the step that is dealing in
        var E = 0, ni = 0;
        if (leg < 0 && b.ps[4]) {
          var hp = Math.max(0, Math.min(1, (tvS - b.hA) / Math.max(1, b.hB - b.hA)));
          E = tvSm(hp / 0.16) * (1 - tvSm((hp - 0.84) / 0.16));
          if (how && how.classList.contains('pin')) ni = Math.floor((Math.max(0, Math.min(1, (sy - howTop) / Math.max(1, howH - vh))) - 0.13) / 0.2);
          else ni = Math.floor(hp * 4);
          ni = Math.max(0, Math.min(3, ni));
        } else if (a.ps[4]) ni = 3; // leaving the steps: keep the last step on screen
        E = Math.round(E * 100) / 100;
        if (E !== tvE) { tvE = E; tvFl.style.setProperty('--t', (12 + E * 46).toFixed(1) + 'px'); }
        var ex = E > 0.12; if (ex !== tvEx) { tvEx = ex; tv.classList.toggle('ex', ex); }
        var scr = f < 0.5 ? a.k : b.k;
        if (tv.getAttribute('data-s') !== scr) tv.setAttribute('data-s', scr);
        if (tv.getAttribute('data-n') !== '' + ni) tv.setAttribute('data-n', '' + ni);
        var out = !(leg < 0 && b.k === 'hero');
        if (out !== tvOut) { tvOut = out; tv.classList.toggle('out', out); }
        if ((leg >= 0) !== tvFly) { tvFly = leg >= 0; tv.classList.toggle('fly', tvFly); }
        if (rest !== tvRest) { tvRest = rest; tv.classList.toggle('rest', rest); }
        tvCalm(out);
        var go = leg === 0 ? Math.round(f * 100) / 100 : (out ? 1 : 0);
        if (go !== tvGo) { tvGo = go; tvHero.style.setProperty('--go', go); }
        var home = leg < 0 && j === n - 1 && b.k === 'home';
        if (home !== tvHome) { tvHome = home; tv.classList.toggle('home', home); if (home) jSpark(cx, cy, 14, 30, 50); }
        return tvS !== sy;
      }

      function jFrame() {
        jRaf = 0;
        var sy = W.scrollY || html.scrollTop, vh = W.innerHeight;
        pinUpdate(sy, vh); secUpdate(sy, vh);
        var more = reelUpdate(sy);
        more = tvUpdate(sy, vh) || more;
        if ((jOn && jRide(sy, vh)) || more) jRaf = requestAnimationFrame(jFrame);
      }
      function jRide(sy, vh) {
        // where Pip should be: a point that rides a little below mid-screen and reaches the landing spot exactly at the last scroll
        var p = Math.max(0, Math.min(1, sy / jMax));
        var ut = jU * Math.max(0, Math.min(1, (sy + vh * (jR0 + (jR1 - jR0) * p) - jY0) / (jYE - jY0)));
        uc = uc < 0 ? ut : uc + (ut - uc) * 0.2;
        if (Math.abs(ut - uc) < 0.5) uc = ut;
        var lo = 0, hi = JU.length - 1;
        while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (JU[mid] <= uc) lo = mid; else hi = mid; }
        var t = JU[hi] > JU[lo] ? Math.max(0, Math.min(1, (uc - JU[lo]) / (JU[hi] - JU[lo]))) : 0;
        var x = JX[lo] + (JX[hi] - JX[lo]) * t, y = JY[lo] + (JY[hi] - JY[lo]) * t, l = JL[lo] + (JL[hi] - JL[lo]) * t, sp = JS[lo] + (JS[hi] - JS[lo]) * t;
        // the trail draws itself up to Pip (only pieces whose share changed are touched)
        for (var i = 0; i < pieces.length; i++) {
          var pc = pieces[i], f = Math.max(0, Math.min(1, (l - JL[pc.k0]) / Math.max(1, JL[pc.k1] - JL[pc.k0])));
          f = Math.round(f * 2000) / 2000;
          if (f !== pc.f) { pc.f = f; pc.el.style.setProperty('--o', (1 - f).toFixed(4)); pc.el.classList.toggle('off', f <= 0); }
        }
        for (i = 0; i < stars.length; i++) { var h = lo >= stars[i].k; if (h !== stars[i].hit) { stars[i].hit = h; stars[i].el.classList.toggle('hit', h); } }
        // Pip leans into its direction, stretches with speed, flips through each loop and looks where it is going
        var dx = x - pX, dy = y - pY, v = Math.sqrt(dx * dx + dy * dy), sx = y - sy; pX = x; pY = y;
        if (v > 400) { dx = dy = v = 0; } // a rebuild or a jump: no stretch
        lean += (Math.max(-28, Math.min(28, dx * 1.6)) - lean) * 0.25;
        var k = Math.min(0.32, v / 70), th = Math.atan2(dy, dx) * 57.2958;
        var tr = 'translate3d(' + x.toFixed(1) + 'px,' + sx.toFixed(1) + 'px,0)';
        if (k > 0.01) tr += ' rotate(' + th.toFixed(1) + 'deg) scale(' + (1 + k).toFixed(3) + ',' + (1 - k * 0.55).toFixed(3) + ') rotate(' + (-th).toFixed(1) + 'deg)';
        pg.style.transform = tr + ' rotate(' + (lean + sp).toFixed(1) + 'deg)';
        if (v > 0.3) { pg.style.setProperty('--lx', (dx / v * 11).toFixed(1) + 'px'); pg.style.setProperty('--ly', (dy / v * 11).toFixed(1) + 'px'); }
        var ci = JC[lo]; if (ci !== jCi) { jCi = ci; pg.style.setProperty('--pc', PCOL[ci % PCOL.length]); }
        var end = uc >= jU - 1;
        if (end !== landed) { landed = end; pg.classList.toggle('landed', end); if (end) { sparkN++; jSpark(x, sx, 14, 30, 40); } }
        if (v > 12 && !lite() && ++sparkN % 3 === 0) jSpark(x - dx, sx - dy, 2, 8, 14);
        return uc !== ut || Math.abs(lean) > 0.4 || v > 0.05;
      }
      function jKick() { if (!jRaf) jRaf = requestAnimationFrame(jFrame); }
      var jT = 0, lastBH = 0;
      function jLater() { clearTimeout(jT); jT = setTimeout(function () { pinCheck(); secMeasure(); tvMeasure(); reelMeasure(); jBuild(); jKick(); }, 180); }
      W.addEventListener('scroll', jKick, { passive: true });
      W.addEventListener('resize', jLater);
      W.addEventListener('load', jLater);
      if (D.fonts && D.fonts.ready) D.fonts.ready.then(jLater);
      if ('ResizeObserver' in W) new ResizeObserver(function () { var bh = body.offsetHeight; if (Math.abs(bh - lastBH) > 2) { lastBH = bh; jLater(); } }).observe(body);
      pinCheck(); secMeasure(); tvMeasure(); reelMeasure(); jBuild(); jKick();
    } else html.classList.remove('tv');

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
