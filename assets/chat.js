/* =====================================================================
   Pipix website chat assistant ("Pip")

   • Answers instantly from chat-kb.js, which build.py generates from the
     FAQs on the site, so it never says anything the site doesn't.
   • Contacts, the enquiry form address and the optional AI address come
     from site.json (build.py puts them on this script tag). Leave
     chat_ai_url empty to stay on the knowledge base; set it to a chat
     Worker's address to add AI answers (the AI key lives in the Worker,
     never in this website). If the AI fails, the chat falls back quietly.
   ===================================================================== */
(function () {
  'use strict';
  var D = document, W = window, S = D.currentScript || {}, ds = S.dataset || {};
  if (W.__pipChat) return; W.__pipChat = 1;
  var C = { email: ds.email || '', wa: ds.wa || '', form: ds.form || '', ai: (ds.ai || '').trim(), kb: ds.kb || '/assets/chat-kb.js' };

  function start() {
    var body = D.body, page = body.dataset.page || 'index';
    var track = function (n, p) { try { W.ivTrack && W.ivTrack(n, p || {}); } catch (e) {} };
    var SS = null; try { SS = W.sessionStorage; } catch (e) {}
    var sget = function (k) { try { return SS ? SS.getItem(k) : null; } catch (e) { return null; } };
    var sset = function (k, v) { try { SS && SS.setItem(k, v); } catch (e) {} };
    var HK = 'pip_hist';
    var HELLO = "Hi, I'm **Pip**, Pipix's assistant. Ask me about social media, branding, shoots, or how a project with Pipix works.";
    function human() { return C.wa ? 'https://wa.me/' + C.wa + '?text=' + encodeURIComponent('Hi Pipix, I have a question.') : C.email ? 'mailto:' + C.email : '/pipix-website/contact#enquiry'; }

    /* ---------------------------------------------- DOM */
    var EYES = '<span class="pip-face" aria-hidden="true"><i></i><i></i></span>';
    var launch = D.createElement('button');
    launch.id = 'pc-launch'; launch.type = 'button'; launch.className = 'corner';
    launch.setAttribute('aria-label', 'Open chat with Pip'); launch.setAttribute('aria-expanded', 'false'); launch.setAttribute('aria-controls', 'pc');
    launch.innerHTML = EYES + '<span class="nm">Ask Pip</span>';
    var box = D.createElement('div');
    box.id = 'pc'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Chat with Pip'); box.hidden = true;
    box.innerHTML =
      '<div class="pc-h"><span class="pc-av">' + EYES + '</span><div class="pc-t"><b>Pip <em>from Pipix</em></b><small>' + (C.ai ? 'AI assistant' : 'Instant answers') + '</small></div>' +
      '<button class="pc-hb" type="button" data-a="reset" aria-label="Start a new chat" title="New chat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/></svg></button>' +
      '<button class="pc-hb" type="button" data-a="close" aria-label="Close chat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="pc-m" aria-live="polite"></div><div class="pc-chips"></div>' +
      '<form class="pc-f" autocomplete="off"><textarea rows="1" maxlength="800" aria-label="Your message" placeholder="Ask Pip a question…"></textarea>' +
      '<button class="pc-send" type="submit" aria-label="Send" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>' +
      '<div class="pc-ft"><span>' + (C.ai ? 'AI can make mistakes. For quotes, ask the team.' : 'Answers from the Pipix website.') + '</span><a href="' + human() + '" data-a="human"' + (/^https/.test(human()) ? ' target="_blank" rel="noopener"' : '') + '>Talk to the team</a></div>';
    body.appendChild(box); body.appendChild(launch); body.classList.add('has-chat');
    var M = box.querySelector('.pc-m'), CH = box.querySelector('.pc-chips'), F = box.querySelector('.pc-f'), TA = F.querySelector('textarea'), SEND = F.querySelector('.pc-send');

    /* ---------------------------------------------- text helpers */
    function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function okUrl(u) { return /^(https:\/\/|mailto:|\/)/i.test(u); }
    function md(t) { // **bold**, [text](url), - lists, paragraphs
      var h = esc(t).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, txt, url) {
        url = url.replace(/&amp;/g, '&');
        if (!okUrl(url)) return txt;
        return '<a href="' + esc(url) + '"' + (/^https/.test(url) ? ' target="_blank" rel="noopener"' : '') + '>' + txt + '</a>';
      }).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      var out = [], list = false;
      h.split(/\n/).forEach(function (l) {
        var m = l.match(/^\s*[-•]\s+(.*)/);
        if (m) { if (!list) { out.push('<ul>'); list = true; } out.push('<li>' + m[1] + '</li>'); }
        else { if (list) { out.push('</ul>'); list = false; } if (l.trim()) out.push('<p>' + l + '</p>'); }
      });
      if (list) out.push('</ul>');
      return out.join('');
    }
    function plain(t) { return String(t).replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*/g, ''); }
    function scrub(t) { return String(t).replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]').replace(/\+?\d[\d\s-]{7,}\d/g, '[number]').slice(0, 90); }

    /* ---------------------------------------------- knowledge base */
    var KB = null, kbP = null, STOP = {}, N = 0, DF = {};
    function loadKB() {
      if (KB) return Promise.resolve(KB);
      if (kbP) return kbP;
      kbP = new Promise(function (res, rej) {
        if (W.PIPIX_KB) return res(W.PIPIX_KB);
        var s = D.createElement('script'); s.src = C.kb; s.async = true;
        s.onload = function () { W.PIPIX_KB ? res(W.PIPIX_KB) : rej(new Error('kb')); };
        s.onerror = function () { kbP = null; rej(new Error('kb')); };
        D.head.appendChild(s);
      }).then(function (kb) { index(kb); return KB; });
      return kbP;
    }
    function norm(s) { return String(s).toLowerCase().replace(/[’'`]/g, '').replace(/[^a-z0-9+\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
    function stem(w) {
      if (w.length > 4) {
        if (/ies$/.test(w)) return w.slice(0, -3) + 'y';
        if (/ing$/.test(w) && w.length > 6) return w.slice(0, -3);
        if (/s$/.test(w) && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
      }
      return w;
    }
    function toks(s) {
      var out = [];
      norm(s).split(' ').forEach(function (w) {
        if (!w || STOP[w]) return;
        var st = stem(w); if (out.indexOf(st) < 0) out.push(st);
        var syn = KB.syn[w] || KB.syn[st];
        if (syn) syn.split(' ').forEach(function (x) { x = stem(x); if (out.indexOf(x) < 0) out.push(x); });
      });
      return out;
    }
    function index(kb) {
      KB = kb; STOP = {}; String(kb.stop).split(' ').forEach(function (w) { STOP[w] = 1; });
      N = kb.entries.length; DF = {};
      kb.entries.forEach(function (e) {
        var w = {};
        toks(e.k).forEach(function (t) { w[t] = 3; });
        (e.q || []).forEach(function (q) { toks(q).forEach(function (t) { if (!w[t]) w[t] = 1.5; }); });
        e._w = w; e._n = Object.keys(w).length; e._q = (e.q || []).map(norm);
        Object.keys(w).forEach(function (t) { DF[t] = (DF[t] || 0) + 1; });
      });
    }
    function rank(text) {
      var nq = norm(text), q = toks(text);
      return KB.entries.map(function (e) {
        var s = 0;
        if (e._q.indexOf(nq) > -1) s = 100;
        else {
          q.forEach(function (t) { if (e._w[t]) s += e._w[t] * Math.log(1 + N / DF[t]); });
          s = s / Math.pow(Math.max(e._n, 4), 0.18);
        }
        if (e.svc === page) s *= 1.2;
        return { e: e, s: s };
      }).sort(function (a, b) { return b.s - a.s; });
    }
    function localAnswer(text) {
      var r = rank(text), best = r[0];
      if (!norm(text) || !best || best.s < 2.2) {
        track('chat_unanswered', { question: scrub(text) });
        return { id: 'fallback', t: KB.fallback, chips: ['lead:Tell us about your brand'].concat(KB.start['default'].slice(0, 2)) };
      }
      var e = best.e, chips = (e.chips || []).slice(), second = r[1];
      if (second && second.s > best.s * 0.8 && second.s < 100 && second.e.title && chips.length < 3) chips.push(second.e.title);
      if (!chips.length) chips = ['lead:Tell us about your brand'];
      return { id: e.id, t: e.a, chips: chips, go: e.link ? { href: e.link, label: e.lt || 'Open page' } : null, lead: e.act === 'lead' };
    }
    function context(text) {
      return rank(text).slice(0, 4).filter(function (x) { return x.s > 1; }).map(function (x) { return (x.e.title ? x.e.title + ': ' : '') + plain(x.e.a); }).join('\n---\n').slice(0, 6000);
    }
    function aiAnswer(text) {
      var msgs = hist.slice(-12).map(function (m) { return { role: m.r === 'u' ? 'user' : 'assistant', content: plain(m.t).slice(0, 1500) }; });
      var ctl = W.AbortController ? new AbortController() : null, to = setTimeout(function () { ctl && ctl.abort(); }, 25000);
      return fetch(C.ai, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl ? ctl.signal : undefined,
        body: JSON.stringify({ persona: 'pipix', page: { path: location.pathname, title: D.title }, messages: msgs, context: context(text) }) })
        .then(function (r) { clearTimeout(to); if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
        .then(function (j) {
          if (!j || typeof j.reply !== 'string' || !j.reply.trim()) throw new Error('empty');
          var t = j.reply.trim(), lead = /\[\[lead\]\]/i.test(t), loc = localAnswer(text);
          return { id: 'ai', ai: true, t: t.replace(/\s*\[\[lead\]\]\s*/gi, ' ').trim(), chips: loc.chips.slice(0, 3), go: loc.go, lead: lead };
        });
    }

    /* ---------------------------------------------- state + render */
    var hist = []; try { hist = JSON.parse(sget(HK) || '[]') || []; } catch (e) { hist = []; }
    var busy = false, opened = false;
    function save() { sset(HK, JSON.stringify(hist.slice(-40))); }
    function scrollEnd() { M.scrollTop = M.scrollHeight; }
    function addMsg(r, t, opts) {
      opts = opts || {};
      var el = D.createElement('div'); el.className = 'pc-msg ' + r;
      el.innerHTML = r === 'u' ? esc(t).replace(/\n/g, '<br>') : md(t);
      M.appendChild(el);
      if (opts.go && opts.go.href && opts.go.href !== location.pathname) { var a = D.createElement('a'); a.className = 'pc-go'; a.href = opts.go.href; a.textContent = opts.go.label + ' →'; M.appendChild(a); }
      if (!opts.nosave) { hist.push({ r: r, t: t, go: opts.go || null }); save(); }
      scrollEnd();
    }
    function setChips(list) {
      CH.innerHTML = '';
      (list || []).slice(0, 4).forEach(function (c) {
        var b = D.createElement('button'); b.type = 'button'; b.className = 'pc-chip';
        var lead = /^lead:/.test(c);
        b.textContent = lead ? c.slice(5) : c; b.dataset.kind = lead ? 'lead' : 'ask';
        if (lead) b.classList.add('hot');
        CH.appendChild(b);
      });
      scrollEnd(); // chips shrink the message area
    }
    function typing(on) {
      var t = M.querySelector('.pc-typing');
      if (on && !t) { t = D.createElement('div'); t.className = 'pc-typing'; t.innerHTML = '<i></i><i></i><i></i>'; M.appendChild(t); scrollEnd(); }
      if (!on && t) t.remove();
    }
    function startChips() { return KB.start[page] || KB.start['default']; }
    function greet() { addMsg('b', HELLO); setChips(startChips()); }

    function respond(text, via) {
      if (busy || !text.trim()) return;
      text = text.trim().slice(0, 800);
      busy = true; SEND.disabled = true;
      addMsg('u', text); setChips([]);
      var t0 = Date.now();
      track('chat_message', { mode: C.ai ? 'ai' : 'local', via: via || 'typed', length: text.length });
      loadKB().then(function () {
        typing(true);
        var local = localAnswer(text);
        var p = C.ai ? aiAnswer(text).catch(function () { return local; }) : Promise.resolve(local);
        return p.then(function (ans) {
          var wait = Math.max(0, (ans.ai ? 0 : 400 + Math.min(600, ans.t.length * 2)) - (Date.now() - t0));
          return new Promise(function (res) { setTimeout(function () { res(ans); }, wait); });
        });
      }).then(function (ans) {
        typing(false);
        addMsg('b', ans.t, { go: ans.go });
        var chips = ans.chips || [];
        if (ans.lead && !chips.some(function (c) { return /^lead:/.test(c); })) chips = ['lead:Tell us about your brand'].concat(chips);
        setChips(chips);
      }).catch(function () {
        typing(false);
        addMsg('b', 'Sorry, I couldn\'t load my answers just now. Please use the [enquiry form](/pipix-website/contact#enquiry) and the team will reply.', { nosave: true });
      }).then(function () { busy = false; SEND.disabled = !TA.value.trim(); });
    }

    /* ---------------------------------------------- lead: in-chat form when a form endpoint is set, else the contact page */
    function lead() {
      track('chat_quick_reply', { kind: 'lead' });
      if (!C.form) { sset('pc_reopen', '0'); location.href = '/pipix-website/contact#enquiry'; return; }
      if (M.querySelector('.pc-lead')) { M.querySelector('.pc-lead input').focus(); return; }
      var f = D.createElement('form'); f.className = 'pc-lead'; f.noValidate = true;
      f.innerHTML = '<b>Tell the Pipix team about your brand</b>' +
        '<label><span class="sr">Your name</span><input name="name" placeholder="Your name…" autocomplete="name" required></label>' +
        '<label><span class="sr">Email or WhatsApp number</span><input name="contact" placeholder="Email or WhatsApp number…" autocomplete="email" required></label>' +
        '<label><span class="sr">Brand (optional)</span><input name="brand" placeholder="Brand or business (optional)…" autocomplete="organization"></label>' +
        '<div class="row"><button type="submit">Send details</button><button type="button" class="x">Not now</button></div><p class="err" role="status"></p>';
      M.appendChild(f); scrollEnd();
      var E = f.elements;
      setTimeout(function () { E.name.focus({ preventScroll: true }); }, 200);
      f.querySelector('.x').onclick = function () { f.remove(); };
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = E.name.value.trim(), contact = E.contact.value.trim(), err = f.querySelector('.err');
        var isMail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact), isPhone = contact.replace(/\D/g, '').length >= 8;
        if (!name) { err.textContent = 'Please add your name.'; E.name.focus(); return; }
        if (!isMail && !isPhone) { err.textContent = 'Please add a valid email or phone number.'; E.contact.focus(); return; }
        err.textContent = '';
        var btn = f.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Sending…';
        var fd = new FormData();
        fd.append('_subject', 'New Pipix website chat enquiry');
        fd.append('name', name); fd.append('contact', contact); if (isMail) fd.append('email', contact);
        fd.append('brand', E.brand.value.trim()); fd.append('source', 'website chat'); fd.append('page', location.pathname);
        fd.append('transcript', hist.slice(-14).map(function (m) { return (m.r === 'u' ? 'Visitor: ' : 'Pip: ') + plain(m.t); }).join('\n').slice(0, 4000));
        try { var at = W.ivAttribution ? W.ivAttribution() : {}; Object.keys(at).forEach(function (k) { if (at[k] != null && at[k] !== '') fd.append(k, at[k]); }); } catch (x) {}
        fetch(C.form, { method: 'POST', body: fd, headers: { Accept: 'application/json' } }).then(function (r) {
          if (!r.ok) throw new Error('bad');
          track('generate_lead', { method: 'chat' }); track('chat_lead', { method: 'contact' });
          if (W.pipConfetti) W.pipConfetti(launch);
          f.remove();
          addMsg('b', 'Thanks, ' + name.split(' ')[0] + '. The Pipix team has your details and will get back to you.');
          setChips(['How do I start a project with Pipix?', 'Can I see your work?']);
        }).catch(function () {
          btn.disabled = false; btn.textContent = 'Try again';
          err.innerHTML = 'That didn\'t send. Please use the <a href="/pipix-website/contact#enquiry">enquiry form</a> instead.';
        });
      });
    }

    /* ---------------------------------------------- open / close */
    function open(how) {
      if (opened) return;
      opened = true; box.hidden = false;
      requestAnimationFrame(function () { box.classList.add('open'); });
      launch.classList.add('open'); body.classList.add('pc-open');
      launch.setAttribute('aria-expanded', 'true'); launch.setAttribute('aria-label', 'Close chat');
      track('chat_open', { via: how || 'launcher' }); sset('pc_opened', '1');
      loadKB().then(function () {
        if (!M.children.length) { if (hist.length) { hist.forEach(function (m) { addMsg(m.r, m.t, { nosave: true, go: m.go }); }); setChips(startChips()); } else greet(); }
      }).catch(function () { if (!M.children.length) addMsg('b', 'Please use the [enquiry form](/pipix-website/contact#enquiry) and the Pipix team will reply.', { nosave: true }); });
      if (innerWidth > 600) setTimeout(function () { TA.focus({ preventScroll: true }); }, 250);
    }
    function close() {
      if (!opened) return;
      opened = false; box.classList.remove('open'); launch.classList.remove('open'); body.classList.remove('pc-open');
      launch.setAttribute('aria-expanded', 'false'); launch.setAttribute('aria-label', 'Open chat with Pip');
      setTimeout(function () { if (!opened) box.hidden = true; }, 260);
      if (D.activeElement && box.contains(D.activeElement)) launch.focus({ preventScroll: true });
    }
    W.pipChat = { open: function (q) { open('api'); if (q) setTimeout(function () { respond(q, 'link'); }, 300); }, close: close,
      ask: function (q) { return loadKB().then(function () { return localAnswer(q); }); } };

    /* ---------------------------------------------- events */
    launch.addEventListener('click', function () { opened ? close() : open('launcher'); });
    launch.addEventListener('pointerenter', function () { loadKB().catch(function () {}); }, { once: true });
    box.addEventListener('click', function (e) {
      var a = e.target.closest('[data-a]');
      if (a && a.dataset.a === 'close') close();
      if (a && a.dataset.a === 'reset') { hist = []; save(); M.innerHTML = ''; CH.innerHTML = ''; greet(); }
      if (a && a.dataset.a === 'human') track('chat_handoff', { method: C.wa ? 'whatsapp' : C.email ? 'email' : 'form' });
      var chip = e.target.closest('.pc-chip');
      if (chip) {
        if (chip.dataset.kind === 'lead') lead();
        else { track('chat_quick_reply', { label: chip.textContent.slice(0, 60), kind: 'ask' }); respond(chip.textContent, 'chip'); }
      }
      var link = e.target.closest('.pc-m a[href^="/"]');
      if (link) sset('pc_reopen', '1');
    });
    F.addEventListener('submit', function (e) { e.preventDefault(); var v = TA.value; TA.value = ''; grow(); respond(v); });
    TA.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (TA.value.trim()) F.requestSubmit ? F.requestSubmit() : F.dispatchEvent(new Event('submit')); } });
    function grow() { TA.style.height = 'auto'; TA.style.height = Math.min(110, TA.scrollHeight) + 'px'; SEND.disabled = busy || !TA.value.trim(); }
    TA.addEventListener('input', grow);
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && opened) close(); });
    D.addEventListener('click', function (e) { // any [data-chat="question"] opens the chat and asks it
      var t = e.target.closest && e.target.closest('[data-chat]'); if (!t) return;
      e.preventDefault(); W.pipChat.open(t.dataset.chat || '');
    });
    if (sget('pc_reopen') === '1') { sset('pc_reopen', '0'); setTimeout(function () { open('restore'); }, 900); }
  }
  if (D.body) start(); else D.addEventListener('DOMContentLoaded', start);
})();
