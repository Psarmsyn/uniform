{
  'use strict';
  const DATA = window.SOMW_DATA;
  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const FESTIVALS = {
    1: ['Hallelujah Challenge Festival', 'February 2027. Uniform to be communicated.'],
    9: ['Hallelujah Challenge Festival', 'October / November 2027. Uniform to be communicated.']
  };
  const RULES = [
    ['Skirt and dress length', 'No skirt or dress should be above the knee or have long slits.'],
    ['Collars', 'Brothers, always button your shirt up to the collar, with or without a necktie.'],
    ['Modesty', 'Let us all remember to be modest in our dress.'],
    ['Compliance', 'Every uniform on the roster is essential. Anyone not in the correct uniform will not minister.'],
    ['Adjustments', 'All uniforms listed here are subject to adjustment by the uniform team.']
  ];
  const TBC = [
    ['Jan 10', 'Oasis Thanksgiving', 'Dress Royal (Traditional Attire)', 'To be confirmed'],
    ['Feb', 'Hallelujah Challenge Festival', 'Festival uniform', 'To be communicated'],
    ['Mar 21', 'Brothers’ tie', 'With powder blue suit and black shirt', 'To be given'],
    ['May 16', 'Sisters’ yellow beret', 'With monochrome skirt', 'Tentative'],
    ['Oct 17', 'Brothers’ matching tie', 'With purple pants', 'To be given'],
    ['Oct/Nov', 'Hallelujah Challenge Festival', 'Festival uniform', 'To be communicated']
  ];
  const EASE = 'cubic-bezier(.2,.8,.2,1)';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('somw:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('somw:' + k, JSON.stringify(v)); } catch {} }
  };
  const buzz = p => navigator.vibrate && navigator.vibrate(p);

  // ---------- dates ----------
  const parse = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
  DATA.forEach((e, i) => { e.i = i; e.d = parse(e.date); e.m = e.d.getMonth(); });
  const TODAY = (() => {
    const q = new URLSearchParams(location.search).get('date'); // ?date=2027-05-10 previews another day
    const t = q ? parse(q) : new Date();
    return new Date(t.getFullYear(), t.getMonth(), t.getDate());
  })();
  const dayDiff = d => Math.round((d - TODAY) / 864e5);
  const NEXT = DATA.find(e => e.d >= TODAY) || null;
  const HOME = NEXT || DATA[DATA.length - 1];

  function rel(e) {
    const n = dayDiff(e.d);
    if (n < 0) return 'Done';
    if (n === 0) return 'Today';
    if (n === 1) return 'Tomorrow';
    if (n < 7) return `In ${n} days`;
    return n < 14 ? 'Next week' : `In ${Math.round(n / 7)} weeks`;
  }
  function status(e) {
    const n = dayDiff(e.d);
    if (n < 0) return 'Past Sunday';
    if (n === 0) return 'Today';
    if (n === 1) return 'Tomorrow';
    if (n < 7) return `This Sunday, in ${n} days`;
    return rel(e);
  }

  const tint = e => `--b:${e.fields[0]};--s:${e.fields[1]}`;
  const img = (e, small) => `assets/img/${e.img}${small ? '-s' : ''}.webp`;
  const short = e => `${e.d.getDate()} ${MONTHS[e.m].slice(0, 3)}`;
  const alt = e => `Uniform for ${short(e)}: brothers on the left, sisters on the right`;

  // ---------- outfit text → checklist ----------
  function splitItems(text) {
    const safe = text.replace(/\s+/g, ' ').trim().replace(/\(([^)]*)\)/g, m => m.replace(/,/g, '\u0001').replace(/ on /g, ' \u0002 '));
    const parts = safe.split(/(,\s*|\s+on\s+)/i).map(x => x.replace(/\u0001/g, ',').replace(/\u0002/g, 'on'));
    const chunks = [];
    for (let i = 0; i < parts.length; i += 2) chunks.push([parts[i].trim(), parts[i - 1] || '']);
    const out = [];
    for (let i = 0; i < chunks.length; i++) {
      let [t] = chunks[i];
      if (!t) continue;
      while (i + 1 < chunks.length && (t.split(' ').length < 2 || /^or\b/i.test(chunks[i + 1][0]))) { i++; t += chunks[i][1] + chunks[i][0]; }
      t = t.replace(/^(and|on)\s+/i, '').replace(/^dress up$/i, '').trim();
      if (!t) continue;
      out.push(t.charAt(0).toUpperCase() + t.slice(1));
    }
    return out;
  }
  const flagged = t => esc(t).replace(/\s*\(([^)]+)\)/g, (m, inner) => {
    const k = inner.toLowerCase();
    if (k === 'new') return '<em class="flag">New</em>';
    if (/tentative/.test(k)) return '<em class="flag">Tentative</em>';
    if (/to be given/.test(k)) return '<em class="flag">To be given</em>';
    if (/compulsory/.test(k)) return '<em class="flag">Compulsory</em>';
    if (/optional/.test(k)) return '<em class="flag quiet">Optional</em>';
    return ` (${inner})`;
  });
  const plain = t => t.replace(/\s*\((new|tentatively|to be given|compulsory|optional)\)/ig, '');

  // ---------- pieces ----------
  const TICK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const CHEV = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
  // WhatsApp: uniform questions go to the uniform team
  const WA_NUM = '2347088253228';
  const WA_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';
  const waLink = e => 'https://wa.me/' + WA_NUM + '?text=' + encodeURIComponent(e
    ? `Hello, I have a question about the SOMW uniform for Sunday ${e.d.getDate()} ${MONTHS[e.m]} 2027.`
    : 'Hello, I have a question about the SOMW choir uniform.');
  const ask = (e, title, sub) => `<a class="ask" href="${waLink(e)}" target="_blank" rel="noopener">
      <span class="wa">${WA_ICON}</span>
      <span class="ask-t"><b>${title}</b><small>${sub}</small></span>
      <svg class="ask-go" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>
    </a>`;
  // ---------- install + reminders ----------
  const IOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const STANDALONE = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const PUSH_OK = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  let REMIND = false, deferredPrompt = null;
  const I_DL = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M12 7.5v7M9 11.8l3 3 3-3"/></svg>';
  const I_BELL = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>';
  const GO = '<svg class="ask-go" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';

  function acts(e) {
    return `<div class="acts">
      ${STANDALONE ? '' : `<button class="act" data-install>
        <span class="ic dl">${I_DL}</span><span class="ask-t"><b>Install the app</b><small>Add SOMW Uniform to your home screen</small></span>${GO}</button>`}
      <button class="act" data-remind role="switch" aria-checked="${REMIND}">
        <span class="ic bell">${I_BELL}</span><span class="ask-t"><b>Sunday reminders</b></span><span class="switch" aria-hidden="true"></span></button>
      <a class="act" href="${waLink(e)}" target="_blank" rel="noopener">
        <span class="ic wa">${WA_ICON}</span><span class="ask-t"><b>${e ? 'Questions about this uniform?' : 'Any question about the uniform?'}</b><small>${e ? 'Chat with the uniform team on WhatsApp' : 'WhatsApp · 0708 825 3228'}</small></span>${GO}</a>
    </div>`;
  }
  function paintRemind() { $$('[data-remind]').forEach(b => b.setAttribute('aria-checked', REMIND)); }

  const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
  async function toggleReminders() {
    if (!PUSH_OK) {
      if (IOS && !STANDALONE) return help('remind');
      return toast('This browser can’t show reminders');
    }
    const reg = await navigator.serviceWorker.ready;
    const btns = $$('[data-remind]'); btns.forEach(b => b.classList.add('busy'));
    try {
      const existing = await reg.pushManager.getSubscription();
      if (REMIND && existing) {
        await fetch('/api/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'unsubscribe', endpoint: existing.endpoint }) }).catch(() => {});
        await existing.unsubscribe();
        REMIND = false; paintRemind(); toast('Reminders off');
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return toast('Notifications are blocked. Allow them in your settings.');
      const { publicKey } = await (await fetch('/api/push')).json();
      const sub = existing || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(publicKey) });
      const r = await fetch('/api/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'subscribe', subscription: sub.toJSON() }) });
      if (!r.ok) throw new Error('subscribe failed');
      REMIND = true; paintRemind(); toast('Reminders on. Check your notifications.');
      buzz([8, 40, 8]);
    } catch (err) {
      toast('Couldn’t turn on reminders. Try again.');
    } finally { btns.forEach(b => b.classList.remove('busy')); }
  }

  async function install() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (outcome === 'accepted') $('#installBar').classList.remove('show');
      return;
    }
    help(IOS ? 'ios' : 'other');
  }
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); deferredPrompt = e;
    maybeShowBar();
  });
  addEventListener('appinstalled', () => { $('#installBar').classList.remove('show'); $$('[data-install]').forEach(b => b.remove()); toast('Installed. Find SOMW Uniform on your home screen.'); });

  function maybeShowBar() {
    if (STANDALONE) return;
    const closed = store.get('barClosed', 0);
    if (Date.now() - closed < 14 * 864e5) return;
    if (!IOS && !deferredPrompt) return;
    setTimeout(() => $('#installBar').classList.add('show'), 2500);
  }

  const SHARE_I = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5v11M7.5 8 12 3.5 16.5 8"/><path d="M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5"/></svg>';
  const PLUS_I = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>';
  function help(kind) {
    const el = $('#help');
    if (!kind) { el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); return; }
    const ios = [
      `Tap ${SHARE_I} <b>Share</b> in Safari’s toolbar.`,
      `Scroll down and tap ${PLUS_I} <b>Add to Home Screen</b>.`,
      'Open <b>SOMW Uniform</b> from your home screen.'
    ];
    const steps = kind === 'other'
      ? ['Open your browser menu <b>⋮</b>.', 'Tap <b>Install app</b> or <b>Add to Home screen</b>.', 'Open <b>SOMW Uniform</b> from your home screen.']
      : ios;
    const title = kind === 'remind' ? 'Get reminders on iPhone' : 'Install SOMW Uniform';
    const lead = kind === 'remind'
      ? 'On iPhone, reminders work once the app is on your home screen. It takes a few seconds.'
      : 'Keep the roster one tap away, even without data.';
    $('#helpBody').innerHTML = `<img class="help-ic" src="assets/icon-192.png" alt="" width="64" height="64">
      <h2>${title}</h2><p class="lead">${lead}</p>
      <ol>${steps.map(t => `<li>${t}</li>`).join('')}</ol>
      ${kind === 'remind' ? '<p class="fine">Then turn on <b>Sunday reminders</b> inside the app.</p>' : ''}
      <button class="help-ok" data-help-close>Got it</button>`;
    el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
  }

  const progText = (n, t) => n === t ? 'All set' : n ? `${n} of ${t} ready` : `${t} pieces`;

  function who(e, w) {
    const items = splitItems(w === 'b' ? e.brothers : e.sisters);
    const key = `chk:${e.date}:${w}`;
    const saved = store.get(key, []);
    const done = items.filter((_, i) => saved.includes(i)).length;
    return `<div class="who" data-who="${w}" data-key="${key}" data-n="${items.length}">
      <h2><span class="sw" style="background:${e.colors[w === 'b' ? 0 : 1]}"></span>${w === 'b' ? 'Brothers' : 'Sisters'}</h2>
      <p class="prog ${done === items.length ? 'done' : ''}">${progText(done, items.length)}</p>
      <ul class="items">${items.map((t, i) => `<li><label><input type="checkbox" id="c-${e.date}-${w}-${i}" data-i="${i}" ${saved.includes(i) ? 'checked' : ''}><span class="box">${TICK}</span><span class="txt">${flagged(t)}</span></label></li>`).join('')}</ul>
    </div>`;
  }
  function eventBlock(e) {
    const [title, attire] = e.event.split(' · ');
    const m = title.match(/^(.*?)\s*\((.*)\)$/);
    const am = attire && attire.match(/^(.*?)\s*\((.*)\)$/);
    return `<div class="event"><p>${esc(m ? m[1] : title)}</p><h2>${esc(am ? am[1] : attire || (m ? m[2] : ''))}</h2>${am ? `<p class="ev-sub">${esc(am[2])}</p>` : ''}</div>`;
  }
  function kitHTML(e) {
    const order = store.get('focus', 'both') === 's' ? ['s', 'b'] : ['b', 's'];
    const notes = [e.note, !e.brothers && 'Colours and styles shown are examples.'].filter(Boolean);
    return `<div class="kit">${e.brothers ? order.map(w => who(e, w)).join('') : eventBlock(e)}</div>
      ${notes.length ? `<div class="notes">${notes.map(n => `<p class="note">${esc(n)}</p>`).join('')}</div>` : ''}
      ${acts(e)}`;
  }
  function whenHTML(e, inSheet) {
    const away = !inSheet && e.i !== HOME.i;
    return `<p class="status ${dayDiff(e.d) < 0 ? 'past' : ''}"><span class="live"></span>${status(e)}
        ${away ? `<button class="back" data-home>${NEXT ? 'This Sunday' : 'Last Sunday'}</button>` : ''}</p>
      <h1 class="date" style="--len:${String(e.d.getDate()).length + 1 + MONTHS[e.m].length}"><span class="d">${e.d.getDate()}</span> <i class="m">${MONTHS[e.m]}</i></h1>`;
  }

  function detail(e, opts = {}) {
    const f = store.get('focus', 'both');
    const fi = { b: 0, both: 1, s: 2 }[f];
    return `<div class="detail" data-i="${e.i}" data-sheet="${opts.sheet ? 1 : 0}">
      <section class="look" data-focus="${f === 'both' ? '' : f}" aria-roledescription="carousel" aria-label="Sunday uniforms">
        <div class="fields"><i class="fb" style="background-color:${e.fields[0]}"></i><i class="fs" style="background-color:${e.fields[1]}"></i></div>
        <div class="when">${whenHTML(e, opts.sheet)}</div>
        <div class="figs"><div class="fig rise"><img src="${img(e)}" alt="${alt(e)}" ${opts.eager ? 'fetchpriority="high"' : ''} decoding="async"></div></div>
        <button class="pn prev" data-step="-1" aria-label="Previous Sunday" ${e.i === 0 ? 'disabled' : ''}>${CHEV(-1)}</button>
        <button class="pn next" data-step="1" aria-label="Next Sunday" ${e.i === DATA.length - 1 ? 'disabled' : ''}>${CHEV(1)}</button>
        <div class="seg" data-i="${fi}" role="group" aria-label="Show">
          <span class="knob"></span>
          <button data-f="b" aria-pressed="${f === 'b'}">Brothers</button>
          <button data-f="both" aria-pressed="${f === 'both'}">Both</button>
          <button data-f="s" aria-pressed="${f === 's'}">Sisters</button>
        </div>
      </section>
      <div>
        <div class="kitwrap">${kitHTML(e)}</div>
        ${opts.extra || ''}
      </div>
    </div>`;
  }

  // ---------- move a look to another Sunday ----------
  function setLook(det, j, dir) {
    const look = $('.look', det), fig = $('.fig', look);
    if (j < 0 || j >= DATA.length || +det.dataset.i === j) {
      if (fig) fig.animate([{ transform: `translateX(${-dir * 6}%)` }, { transform: 'none' }], { duration: 380, easing: EASE });
      return;
    }
    const e = DATA[j], inSheet = det.dataset.sheet === '1';
    det.dataset.i = j;
    $('.fb', look).style.backgroundColor = e.fields[0];
    $('.fs', look).style.backgroundColor = e.fields[1];

    const when = $('.when', look);
    when.innerHTML = whenHTML(e, inSheet);
    when.animate([{ opacity: 0, transform: `translateX(${dir * 28}px)` }, { opacity: 1, transform: 'none' }], { duration: 520, easing: EASE });

    const figs = $('.figs', look);
    $$('.fig', figs).forEach(old => {
      const x = old.style.transform || 'translateX(0px)';
      old.animate([{ transform: x, opacity: 1 }, { transform: `translateX(${-dir * 60}%)`, opacity: 0 }], { duration: 360, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' })
        .onfinish = () => old.remove();
    });
    const nf = document.createElement('div');
    nf.className = 'fig';
    nf.innerHTML = `<img src="${img(e)}" alt="${alt(e)}" decoding="async">`;
    figs.append(nf);
    nf.animate([{ transform: `translateX(${dir * 60}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: 90, easing: EASE, fill: 'backwards' });

    $('.pn.prev', look).disabled = j === 0;
    $('.pn.next', look).disabled = j === DATA.length - 1;
    const kw = $('.kitwrap', det);
    kw.innerHTML = kitHTML(e);
    kw.style.animation = 'none'; kw.offsetHeight; kw.style.animation = '';

    if (inSheet) { open = e; history.replaceState(history.state, '', '#' + e.date); }
    paintBar();
    [j - 1, j + 1].forEach(k => { if (DATA[k]) new Image().src = img(DATA[k]); });
    buzz(4);
  }
  const step = (det, d) => setLook(det, +det.dataset.i + d, d);

  { // swipe the look sideways to change Sunday
    let s = null;
    document.addEventListener('touchstart', ev => {
      const look = ev.target.closest('.look');
      if (!look || ev.target.closest('.seg,.pn,.back')) return;
      s = { look, x: ev.touches[0].clientX, y: ev.touches[0].clientY, dx: 0, axis: null };
    }, { passive: true });
    document.addEventListener('touchmove', ev => {
      if (!s) return;
      s.dx = ev.touches[0].clientX - s.x;
      const dy = ev.touches[0].clientY - s.y;
      if (!s.axis && (Math.abs(s.dx) > 8 || Math.abs(dy) > 8)) s.axis = Math.abs(s.dx) > Math.abs(dy) ? 'x' : 'y';
      if (s.axis !== 'x') return;
      const fig = $('.fig:last-child', s.look);
      const det = s.look.closest('.detail'), i = +det.dataset.i;
      const edge = (s.dx > 0 && i === 0) || (s.dx < 0 && i === DATA.length - 1);
      if (fig) fig.style.transform = `translateX(${s.dx * (edge ? .18 : .55)}px)`;
    }, { passive: true });
    document.addEventListener('touchend', () => {
      if (!s) return;
      const { look, dx, axis } = s; s = null;
      const fig = $('.fig:last-child', look);
      if (axis !== 'x') return;
      if (Math.abs(dx) > 50) return step(look.closest('.detail'), dx < 0 ? 1 : -1);
      if (fig) { fig.animate([{ transform: fig.style.transform }, { transform: 'none' }], { duration: 300, easing: EASE }); fig.style.transform = ''; }
    });
  }

  function tile(e, k, withPair) {
    const past = e.d < TODAY, isNext = NEXT && e.i === NEXT.i;
    const tag = isNext ? `<span class="tag hot">${rel(e)}</span>` : !e.brothers ? '<span class="tag">Special</span>' : '';
    const pair = !withPair ? '' : e.brothers
      ? `<span class="pair"><span>${esc(plain(splitItems(e.brothers)[0]))}</span><span>${esc(plain(splitItems(e.sisters)[0]))}</span></span>`
      : `<span class="pair"><span>${esc(e.event.split(' (')[0].split(' · ')[0])}</span></span>`;
    return `<button class="tile ${past ? 'past' : ''}" data-open="${e.i}" style="${tint(e)};--i:${k}">
      <span class="tf"><img src="${img(e, true)}" alt="" loading="lazy" decoding="async">${tag}</span>
      <span class="cap"><b>${short(e)}</b>${withPair ? pair : `<span>${rel(e)}</span>`}</span>
    </button>`;
  }

  // ---------- views ----------
  function renderNext() {
    const v = $('#view-next');
    if (!NEXT) {
      v.innerHTML = detail(HOME, { eager: true }) + `<div class="done-season"><h1>That’s a wrap on 2027.</h1><p>Festival uniform to be communicated.</p></div>`;
      return;
    }
    const up = DATA.slice(NEXT.i + 1, NEXT.i + 7);
    v.innerHTML = detail(NEXT, { eager: true, extra: up.length ? `
      <section class="next-up">
        <div class="sec"><h2>Coming up</h2><button class="link" data-goto="months">Full roster</button></div>
        <div class="strip">${up.map((e, k) => tile(e, k, false)).join('')}</div>
      </section>` : '' });
  }

  const monthList = [...new Set(DATA.map(e => e.m))];
  let cur = NEXT ? NEXT.m : monthList[monthList.length - 1];
  if (TODAY < DATA[0].d) cur = DATA[0].m;

  function renderMonth(dir) {
    $('#monthChips').innerHTML = `<div class="row">${monthList.map(m =>
      `<button class="mo ${m === cur ? 'on' : ''} ${NEXT && NEXT.m === m ? 'now' : ''}" data-m="${m}" aria-current="${m === cur}">${MONTHS[m].slice(0, 3)}</button>`).join('')}</div>`;
    const list = DATA.filter(e => e.m === cur);
    const fest = FESTIVALS[cur];
    $('#monthStage').innerHTML = `<div class="${dir ? (dir > 0 ? 'slide-l' : 'slide-r') : ''}">
      <div class="mtitle"><h2>${MONTHS[cur]}</h2><span>${list.length} Sundays</span></div>
      <div class="grid">${list.map((e, k) => tile(e, k, true)).join('')}
        ${fest ? `<div class="fest"><b>${fest[0]}</b><span>${fest[1]}</span></div>` : ''}
      </div></div>`;
    const on = $('.mo.on');
    on && on.scrollIntoView({ inline: 'center', block: 'nearest', behavior: dir ? 'smooth' : 'auto' });
  }
  function goMonth(m, dir) {
    if (m === cur || !monthList.includes(m)) return;
    dir = dir ?? (m > cur ? 1 : -1);
    cur = m; renderMonth(dir); buzz(4);
    const y = $('#monthChips').getBoundingClientRect().top + scrollY - $('.top').offsetHeight;
    if (scrollY > y) scrollTo({ top: y, behavior: 'smooth' });
  }
  const stepMonth = d => { const i = monthList.indexOf(cur) + d; if (i >= 0 && i < monthList.length) goMonth(monthList[i], d); };

  { // swipe between months
    let x0 = null, y0 = 0;
    const st = $('#monthStage');
    st.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    st.addEventListener('touchend', e => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 60 && Math.abs(dy) < Math.abs(dx) * .7) stepMonth(dx < 0 ? 1 : -1);
    });
  }

  function renderRules() {
    $('#view-rules').innerHTML = `
      <section class="ghero"><div class="wrap">
        <div><h1>Dressed to <i>minister</i></h1><p>Kindly review the uniform list and prepare accordingly.</p></div>
        <img src="assets/img/cover.webp" alt="Choir members in a range of roster uniforms" loading="lazy">
      </div></section>
      <div class="wrap">
        <p class="glabel">Rules for every service</p>
        <div class="group">${RULES.map(r => `<div class="rule"><h3>${r[0]}</h3><p>${r[1]}</p></div>`).join('')}</div>
        <div class="sec tbc-h"><h2>Still to be confirmed</h2></div>
        <div class="group">${TBC.map(t => `<div class="trow"><span class="dt">${t[0]}</span><span><b>${t[1]}</b><small>${t[2]}</small></span><em>${t[3]}</em></div>`).join('')}</div>
        ${acts(null)}
        <p class="amen">God bless us all as we comply.</p>
      </div>`;
  }

  // ---------- sheet ----------
  const sheet = $('#sheet');
  let open = null;
  function openSheet(i) {
    open = DATA[i];
    $('#sheetBody').innerHTML = detail(open, { eager: true, sheet: true });
    $('#sheetBody').scrollTop = 0;
    sheet.classList.add('open'); sheet.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    history.pushState({ sheet: i }, '', '#' + open.date);
    setTimeout(() => $('.panel', sheet).focus({ preventScroll: true }), 350);
    buzz(6);
  }
  function closeSheet(fromPop) {
    if (!sheet.classList.contains('open')) return;
    sheet.classList.remove('open'); sheet.setAttribute('aria-hidden', 'true');
    document.documentElement.style.overflow = '';
    open = null;
    if (!fromPop && history.state && history.state.sheet != null) history.back();
  }
  addEventListener('popstate', () => closeSheet(true));
  addEventListener('hashchange', () => {           // e.g. tapping a reminder while the app is open
    const i = DATA.findIndex(x => x.date === location.hash.slice(1));
    if (i > -1 && open !== DATA[i]) { if (open) closeSheet(true); openSheet(i); }
  });
  { // drag the sheet down to close (phones)
    const panel = $('.panel', sheet), body = $('#sheetBody');
    let y0 = null, x0 = 0, dy = 0;
    panel.addEventListener('touchstart', e => { if (innerWidth >= 700 || body.scrollTop > 0) return; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; dy = 0; }, { passive: true });
    panel.addEventListener('touchmove', e => {
      if (y0 == null) return;
      dy = e.touches[0].clientY - y0;
      if (Math.abs(e.touches[0].clientX - x0) > Math.abs(dy)) { y0 = null; panel.style.transform = ''; return; }
      if (dy > 0) { panel.style.transition = 'none'; panel.style.transform = `translateY(${dy}px)`; }
    }, { passive: true });
    panel.addEventListener('touchend', () => {
      panel.style.transition = ''; panel.style.transform = '';
      if (y0 == null) return; y0 = null;
      if (dy > 110) closeSheet();
    });
  }

  // ---------- navigation ----------
  const VIEWS = ['next', 'months', 'rules'];
  let view = 'next';
  function showView(name, push = true) {
    view = name;
    $$('.view').forEach(v => v.classList.toggle('on', v.id === 'view-' + name));
    $$('[data-view]').forEach(t => t.classList.toggle('on', t.dataset.view === name));
    scrollTo(0, 0);
    if (name === 'months') renderMonth(0);
    if (push) history.replaceState(history.state, '', name === 'next' ? location.pathname + location.search : '#' + name);
    paintBar();
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') return closeSheet();
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.target.closest('input')) return;
    const d = e.key === 'ArrowRight' ? 1 : -1;
    if (open) return step($('#sheetBody .detail'), d);
    if (view === 'months') return stepMonth(d);
    if (view === 'next') step($('#view-next .detail'), d);
  });

  document.addEventListener('click', ev => {
    const t = ev.target;
    const nav = t.closest('[data-view]'); if (nav) { buzz(4); return showView(nav.dataset.view); }
    const go = t.closest('[data-goto]'); if (go) return showView(go.dataset.goto);
    const op = t.closest('[data-open]'); if (op) return openSheet(+op.dataset.open);
    const mo = t.closest('.mo'); if (mo) return goMonth(+mo.dataset.m);
    const st = t.closest('[data-step]'); if (st) return step(st.closest('.detail'), +st.dataset.step);
    const home = t.closest('[data-home]');
    if (home) { const det = home.closest('.detail'); return setLook(det, HOME.i, HOME.i > +det.dataset.i ? 1 : -1); }
    if (t.closest('[data-close]')) return closeSheet();
    if (t.closest('#shareBtn')) return share();
    if (t.closest('[data-install]')) return install();
    if (t.closest('[data-remind]')) return toggleReminders();
    if (t.closest('[data-help-close]')) return help(false);
    if (t.closest('[data-bar-close]')) { store.set('barClosed', Date.now()); return $('#installBar').classList.remove('show'); }
    const fb = t.closest('.seg button');
    if (fb) {
      const f = fb.dataset.f; store.set('focus', f);
      $$('.look').forEach(look => {
        look.dataset.focus = f === 'both' ? '' : f;
        const seg = $('.seg', look);
        seg.dataset.i = { b: 0, both: 1, s: 2 }[f];
        $$('button', seg).forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
        const kit = $('.kit', look.closest('.detail'));
        const card = kit && $(`.who[data-who="${f}"]`, kit);
        if (card && kit.firstElementChild !== card) {
          kit.prepend(card);
          card.animate([{ opacity: .3, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: EASE });
        }
      });
      buzz(6);
    }
  });

  document.addEventListener('change', ev => {
    const cb = ev.target.closest('.items input'); if (!cb) return;
    const card = cb.closest('.who'), key = card.dataset.key, n = +card.dataset.n;
    const checked = $$('.items input', card).filter(x => x.checked).map(x => +x.dataset.i);
    store.set(key, checked);
    $$(`.who[data-key="${key}"]`).forEach(c => {
      $$('.items input', c).forEach(x => { x.checked = checked.includes(+x.dataset.i); });
      const p = $('.prog', c); p.textContent = progText(checked.length, n); p.classList.toggle('done', checked.length === n);
    });
    buzz(checked.length === n ? [8, 40, 8] : 5);
    if (checked.length === n) toast('All set. See you on Sunday.');
  });

  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2000);
  }

  async function share() {
    const det = open ? $('#sheetBody .detail') : view === 'next' ? $('#view-next .detail') : null;
    const e = det ? DATA[+det.dataset.i] : HOME;
    const head = `SOMW uniform, Sunday ${e.d.getDate()} ${MONTHS[e.m]} 2027`;
    const body = e.brothers ? `Brothers: ${e.brothers}\nSisters: ${e.sisters}` : e.event;
    const text = `${head}\n\n${body}${e.note ? '\n\nNote: ' + e.note : ''}`;
    const url = location.origin + location.pathname + '#' + e.date;
    try {
      if (navigator.share) { await navigator.share({ title: head, text, url }); return; }
      await navigator.clipboard.writeText(text + '\n' + url); toast('Copied to clipboard');
    } catch (err) { if (err && err.name !== 'AbortError') toast('Couldn’t share'); }
  }

  // ---------- app bar: clear over the hero on phones, tinted browser chrome ----------
  const bar = $('.top'), meta = $('#themeColor');
  function paintBar() {
    const phone = innerWidth < 700;
    const look = view === 'next' && $('#view-next .look');
    const over = phone && look && scrollY < look.offsetHeight - bar.offsetHeight - 8;
    bar.classList.toggle('over', !!over);
    bar.classList.toggle('scrolled', scrollY > 4);
    const det = look && look.closest('.detail');
    meta.content = over && det ? DATA[+det.dataset.i].fields[0] : (phone ? '#f3f2ef' : '#ffffff');
  }
  addEventListener('scroll', paintBar, { passive: true });
  addEventListener('resize', paintBar);

  // ---------- boot ----------
  renderNext(); renderRules();
  const h = location.hash.slice(1);
  const deep = DATA.find(e => e.date === h);
  showView(VIEWS.includes(h) ? h : deep ? 'months' : 'next', false);
  if (deep) { cur = deep.m; renderMonth(0); openSheet(deep.i); }
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').then(async reg => {
      if (!PUSH_OK || Notification.permission !== 'granted') return;
      const sub = await reg.pushManager.getSubscription();
      REMIND = !!sub; paintRemind();
    }).catch(() => {});
  }
  if (IOS) maybeShowBar();
}
