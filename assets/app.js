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
    ['Jan 10', 'Oasis Thanksgiving', 'Dress Royal', 'To be confirmed'],
    ['Feb', 'Hallelujah Challenge Festival', 'Festival uniform', 'To be communicated'],
    ['Mar 21', 'Brothers’ tie', 'With powder blue suit and black shirt', 'To be given'],
    ['May 16', 'Sisters’ yellow beret', 'With monochrome skirt', 'Tentative'],
    ['Oct 17', 'Brothers’ matching tie', 'With purple pants', 'To be given'],
    ['Oct/Nov', 'Hallelujah Challenge Festival', 'Festival uniform', 'To be communicated']
  ];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('somw:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('somw:' + k, JSON.stringify(v)); } catch {} }
  };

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

  // ---------- colour fields from the uniform itself ----------
  function field(hex) {
    const n = parseInt(hex.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255];
    const L = (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
    if (L > 0.88) return '#ecebe6';
    const k = L < 0.2 ? 0.2 : 0.42;
    return 'rgb(' + c.map(v => Math.round(v * k + 255 * (1 - k))).join(',') + ')';
  }
  const tint = e => `--b:${field(e.colors[0])};--s:${field(e.colors[1])}`;
  const img = (e, small) => `assets/img/${e.img}${small ? '-s' : ''}.webp`;
  const short = e => `${e.d.getDate()} ${MONTHS[e.m].slice(0, 3)}`;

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
    return `<div class="event"><p>${esc(m ? m[1] : title)}</p><h2>${esc(attire || (m ? m[2] : ''))}</h2></div>`;
  }

  function detail(e, opts = {}) {
    const f = store.get('focus', 'both');
    const order = f === 's' ? ['s', 'b'] : ['b', 's'];
    const notes = [e.note, e.date === '2027-01-03' && 'Colours and styles shown are examples.'].filter(Boolean);
    return `<div class="detail">
      <section class="look" data-focus="${f === 'both' ? '' : f}" style="${tint(e)}">
        <div class="fields"><i class="fb"></i><i class="fs"></i></div>
        <div class="when">
          <p class="status ${dayDiff(e.d) < 0 ? 'past' : ''}"><span class="live"></span>${status(e)}</p>
          <h1 class="date" style="--len:${String(e.d.getDate()).length + 1 + MONTHS[e.m].length}"><span class="d">${e.d.getDate()}</span> <i class="m">${MONTHS[e.m]}</i></h1>
        </div>
        <div class="figs"><img src="${img(e)}" alt="Uniform for ${short(e)}: brothers on the left, sisters on the right" ${opts.eager ? 'fetchpriority="high"' : ''} decoding="async"></div>
        <div class="focus" role="group" aria-label="Show">
          <button data-f="b" aria-pressed="${f === 'b'}">Brothers</button>
          <button data-f="both" aria-pressed="${f === 'both'}">Both</button>
          <button data-f="s" aria-pressed="${f === 's'}">Sisters</button>
        </div>
      </section>
      <div>
        <div class="kit">${e.brothers ? order.map(w => who(e, w)).join('') : eventBlock(e)}</div>
        ${notes.length ? `<div class="notes">${notes.map(n => `<p class="note">${esc(n)}</p>`).join('')}</div>` : ''}
        ${opts.extra || ''}
      </div>
    </div>`;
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
      const last = DATA[DATA.length - 1];
      v.innerHTML = `<div class="done-season"><h1>That’s a wrap on 2027.</h1><p>Festival uniform to be communicated.</p></div>${detail(last)}`;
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
    cur = m; renderMonth(dir);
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
        <div class="rules">${RULES.map(r => `<div class="rule"><h3>${r[0]}</h3><p>${r[1]}</p></div>`).join('')}</div>
        <section class="tbc">
          <div class="sec"><h2>Still to be confirmed</h2></div>
          <div class="list">${TBC.map(t => `<div class="trow"><span class="dt">${t[0]}</span><span><b>${t[1]}</b><small>${t[2]}</small></span><em>${t[3]}</em></div>`).join('')}</div>
        </section>
        <p class="amen">God bless us all as we comply.</p>
      </div>`;
  }

  // ---------- sheet ----------
  const sheet = $('#sheet');
  let open = null;
  function openSheet(i) {
    open = DATA[i];
    $('#sheetBody').innerHTML = detail(open, { eager: true });
    $('#sheetBody').scrollTop = 0;
    sheet.classList.add('open'); sheet.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    history.pushState({ sheet: i }, '', '#' + open.date);
    setTimeout(() => $('.panel', sheet).focus({ preventScroll: true }), 350);
  }
  function closeSheet(fromPop) {
    if (!sheet.classList.contains('open')) return;
    sheet.classList.remove('open'); sheet.setAttribute('aria-hidden', 'true');
    document.documentElement.style.overflow = '';
    open = null;
    if (!fromPop && history.state && history.state.sheet != null) history.back();
  }
  addEventListener('popstate', () => closeSheet(true));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') return closeSheet();
    if (open || !$('#view-months').classList.contains('on')) return;
    if (e.key === 'ArrowRight') stepMonth(1);
    if (e.key === 'ArrowLeft') stepMonth(-1);
  });
  { // drag the sheet down to close (phones)
    const panel = $('.panel', sheet), body = $('#sheetBody');
    let y0 = null, dy = 0;
    panel.addEventListener('touchstart', e => { if (innerWidth >= 700 || body.scrollTop > 0) return; y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
    panel.addEventListener('touchmove', e => {
      if (y0 == null) return; dy = e.touches[0].clientY - y0;
      if (dy > 0) { panel.style.transition = 'none'; panel.style.transform = `translateY(${dy}px)`; }
    }, { passive: true });
    panel.addEventListener('touchend', () => {
      if (y0 == null) return; y0 = null;
      panel.style.transition = ''; panel.style.transform = '';
      if (dy > 110) closeSheet();
    });
  }

  // ---------- navigation ----------
  const VIEWS = ['next', 'months', 'rules'];
  function showView(name, push = true) {
    $$('.view').forEach(v => v.classList.toggle('on', v.id === 'view-' + name));
    $$('[data-view]').forEach(t => t.classList.toggle('on', t.dataset.view === name));
    scrollTo(0, 0);
    if (name === 'months') renderMonth(0);
    if (push) history.replaceState(history.state, '', name === 'next' ? location.pathname + location.search : '#' + name);
  }

  document.addEventListener('click', ev => {
    const t = ev.target;
    const nav = t.closest('[data-view]'); if (nav) return showView(nav.dataset.view);
    const go = t.closest('[data-goto]'); if (go) return showView(go.dataset.goto);
    const op = t.closest('[data-open]'); if (op) return openSheet(+op.dataset.open);
    const mo = t.closest('.mo'); if (mo) return goMonth(+mo.dataset.m);
    if (t.closest('[data-close]')) return closeSheet();
    if (t.closest('#shareBtn')) return share();
    const fb = t.closest('.focus button');
    if (fb) {
      const f = fb.dataset.f; store.set('focus', f);
      $$('.look').forEach(look => {
        look.dataset.focus = f === 'both' ? '' : f;
        $$('.focus button', look).forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
        const kit = $('.kit', look.closest('.detail'));
        const card = kit && $(`.who[data-who="${f}"]`, kit);
        if (card && kit.firstElementChild !== card) {
          kit.prepend(card);
          card.animate([{ opacity: .3, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' });
        }
      });
      navigator.vibrate && navigator.vibrate(6);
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
    navigator.vibrate && navigator.vibrate(checked.length === n ? [8, 40, 8] : 5);
    if (checked.length === n) toast('All set. See you on Sunday.');
  });

  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2000);
  }

  async function share() {
    const e = open || NEXT || DATA[DATA.length - 1];
    const head = `SOMW uniform, Sunday ${e.d.getDate()} ${MONTHS[e.m]} 2027`;
    const body = e.brothers ? `Brothers: ${e.brothers}\nSisters: ${e.sisters}` : e.event;
    const text = `${head}\n\n${body}${e.note ? '\n\nNote: ' + e.note : ''}`;
    const url = location.origin + location.pathname + '#' + e.date;
    try {
      if (navigator.share) { await navigator.share({ title: head, text, url }); return; }
      await navigator.clipboard.writeText(text + '\n' + url); toast('Copied to clipboard');
    } catch (err) { if (err && err.name !== 'AbortError') toast('Couldn’t share'); }
  }

  { // header hairline once scrolled
    const top = $('.top');
    const on = () => top.classList.toggle('scrolled', scrollY > 4);
    addEventListener('scroll', on, { passive: true }); on();
  }

  // ---------- boot ----------
  renderNext(); renderRules();
  const h = location.hash.slice(1);
  const deep = DATA.find(e => e.date === h);
  showView(VIEWS.includes(h) ? h : deep ? 'months' : 'next', false);
  if (deep) { cur = deep.m; renderMonth(0); openSheet(deep.i); }
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
}
