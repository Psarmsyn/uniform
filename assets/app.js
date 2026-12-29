(() => {
  'use strict';
  const DATA = window.SOMW_DATA;
  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const FESTIVALS = {
    1: { title: 'Hallelujah Challenge Festival', sub: 'February 2027 · Uniform to be communicated' },
    9: { title: 'Hallelujah Challenge Festival', sub: 'Oct / Nov 2027 · Uniform to be communicated' }
  };
  const RULES = [
    ['Skirt & dress length', 'No skirt or dress should be above the knee or have long slits.'],
    ['Collars', 'Brothers, always button your shirt up to the collar, with or without a necktie.'],
    ['Modesty', 'Let us all remember to be modest in our dress.'],
    ['Compliance', 'Every uniform on the roster is essential. Anyone not in the correct uniform will not minister.'],
    ['Adjustments', 'All uniforms listed here are subject to adjustment by the uniform team.']
  ];
  const TBC = [
    ['Jan 10', 'Oasis Thanksgiving', 'Dress Royal', 'Confirm'],
    ['Feb', 'Hallelujah Challenge Festival', 'Uniform for the festival', 'Coming'],
    ['Mar 21', 'Brothers’ tie', 'With powder blue suit & black shirt', 'To be given'],
    ['May 16', 'Sisters’ yellow beret', 'With monochrome skirt', 'Tentative'],
    ['Oct 17', 'Brothers’ matching tie', 'With purple pants', 'To be given'],
    ['Oct/Nov', 'Hallelujah Challenge Festival', 'Uniform for the festival', 'Coming']
  ];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('somw:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('somw:' + k, JSON.stringify(v)); } catch {} }
  };

  // ---------- dates ----------
  const parse = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
  DATA.forEach((e, i) => { e.i = i; e.d = parse(e.date); e.m = e.d.getMonth(); });

  function today() {
    const q = new URLSearchParams(location.search).get('date'); // ?date=2027-05-10 for previewing
    const t = q ? parse(q) : new Date();
    return new Date(t.getFullYear(), t.getMonth(), t.getDate());
  }
  const TODAY = today();
  const dayDiff = d => Math.round((d - TODAY) / 864e5);
  const NEXT = DATA.find(e => e.d >= TODAY) || null;

  function relLabel(e) {
    const n = dayDiff(e.d);
    if (n === 0) return 'Today';
    if (n === 1) return 'Tomorrow';
    if (n < 0) return 'Done';
    if (n < 7) return `In ${n} days`;
    const w = Math.round(n / 7);
    return n < 14 ? 'Next week' : `In ${w} weeks`;
  }
  function whenLabel(e) {
    const n = dayDiff(e.d);
    if (n === 0) return 'This is today’s uniform';
    if (n <= 6) return 'This Sunday';
    return 'Next on the roster';
  }

  // ---------- outfit text → checklist ----------
  function splitItems(text) {
    // protect commas / "on" inside brackets from splitting
    const safe = text.replace(/\s+/g, ' ').trim().replace(/\(([^)]*)\)/g, m => m.replace(/,/g, '\u0001').replace(/ on /g, ' \u0002 '));
    const parts = safe.split(/(,\s*|\s+on\s+)/i).map(x => x.replace(/\u0001/g, ',').replace(/\u0002/g, 'on'));
    const chunks = []; // [text, sepBefore]
    for (let i = 0; i < parts.length; i += 2) chunks.push([parts[i].trim(), parts[i - 1] || '']);
    const out = [];
    for (let i = 0; i < chunks.length; i++) {
      let [t] = chunks[i];
      if (!t) continue;
      while (i + 1 < chunks.length && (t.split(' ').length < 2 || /^or\b/i.test(chunks[i + 1][0]))) {
        i++; t += chunks[i][1] + chunks[i][0];
      }
      t = t.replace(/^(and|on)\s+/i, '').replace(/^dress up$/i, '').trim();
      if (!t) continue;
      out.push(t.charAt(0).toUpperCase() + t.slice(1));
    }
    return out;
  }
  function tagify(t) {
    return esc(t).replace(/\s*\(([^)]+)\)/g, (m, inner) => {
      const k = inner.toLowerCase();
      if (k === 'new') return ' <span class="tag new">New</span>';
      if (/tentative|to be given/.test(k)) return ` <span class="tag wait">${inner}</span>`;
      if (/compulsory/.test(k)) return ' <span class="tag must">Compulsory</span>';
      if (/optional/.test(k)) return ' <span class="tag">Optional</span>';
      return ` (${inner})`;
    });
  }

  // ---------- pieces ----------
  const fmtShort = e => `${e.d.getDate()} ${MONTHS[e.m].slice(0, 3)}`;
  const imgSrc = (e, small) => `assets/img/${e.img}${small ? '-s' : ''}.webp`;
  // soften very dark / very light outfit colours so the wash stays airy
  const wash = hex => {
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255;
    const L = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    const a = L < .2 ? .42 : L > .93 ? .0 : 1;
    return a === 0 ? 'rgba(214,200,178,.7)' : `rgba(${r},${g},${b},${a})`;
  };
  const tint = e => `--c1:${wash(e.colors[0])};--c2:${wash(e.colors[1])}`;
  const ICON_INFO = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>';
  const CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  function outfitCard(e, who) {
    const label = who === 'b' ? 'Brothers' : 'Sisters';
    const text = who === 'b' ? e.brothers : e.sisters;
    const items = splitItems(text);
    const key = `chk:${e.date}:${who}`;
    const saved = store.get(key, []);
    const doneN = items.filter((_, i) => saved.includes(i)).length;
    const color = e.colors[who === 'b' ? 0 : 1];
    return `<article class="outfit" data-who="${who}" data-key="${key}" data-n="${items.length}">
      <div class="outfit-h"><h3>${label}</h3><span class="sw"><i style="background:${color}"></i></span></div>
      <p class="prog ${doneN === items.length ? 'done' : ''}">${progText(doneN, items.length)}</p>
      <ul class="items">${items.map((t, i) => `<li><label><input type="checkbox" data-i="${i}" ${saved.includes(i) ? 'checked' : ''}><span class="box">${CHECK}</span><span class="txt">${tagify(t)}</span></label></li>`).join('')}</ul>
    </article>`;
  }
  const progText = (n, t) => n === t ? 'All set' : n ? `${n} of ${t} ready` : `${t} pieces`;

  function detail(e, opts = {}) {
    const pref = store.get('focus', 'both');
    const focusIdx = { both: 0, b: 1, s: 2 }[pref];
    const isEvent = !e.brothers;
    const order = pref === 's' ? ['s', 'b'] : ['b', 's'];
    const look = String(e.i + 1).padStart(2, '0');
    const rel = relLabel(e);
    return `<div class="detail">
      <div class="d-head">
      <div class="when">
        <p class="eyebrow">${opts.eyebrow || DAYS[0]}</p>
        <span class="pill ${dayDiff(e.d) === 0 ? 'dark' : ''}">${dayDiff(e.d) >= 0 ? '<span class="dot"></span>' : ''}${rel}</span>
      </div>
      <div class="dateline">
        <span class="num">${e.d.getDate()}</span>
        <span class="meta"><b>${MONTHS[e.m]}</b><span>Sunday · 2027</span></span>
      </div>
      </div>
      <div class="d-stage"><div class="stage" data-focus="${pref === 'both' ? '' : pref}" style="${tint(e)}">
        <div class="stage-bg"></div>
        <div class="stage-meta"><span>${isEvent ? 'Special service' : 'Uniform'}</span><span class="look">No. ${look}</span></div>
        <div class="figures"><img src="${imgSrc(e)}" alt="Uniform illustration for ${fmtShort(e)}: brothers on the left, sisters on the right" ${opts.eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></div>
        <div class="seg" data-i="${focusIdx}" role="group" aria-label="Show">
          <span class="ink"></span>
          <button data-f="both" aria-pressed="${pref === 'both'}">Both</button>
          <button data-f="b" aria-pressed="${pref === 'b'}">Brothers</button>
          <button data-f="s" aria-pressed="${pref === 's'}">Sisters</button>
        </div>
      </div></div>
      <div class="d-body">
      <div class="outfits">
        ${isEvent ? eventCard(e) : order.map(w => outfitCard(e, w)).join('')}
      </div>
      ${e.note ? `<div class="note">${ICON_INFO}<span>${esc(e.note)}</span></div>` : ''}
      ${isEvent && e.date === '2027-01-03' ? `<div class="note">${ICON_INFO}<span>Colours and styles shown are examples.</span></div>` : ''}
      </div>
    </div>`;
  }
  function eventCard(e) {
    const [title, attire] = e.event.split(' · ');
    const m = title.match(/^(.*?)\s*\((.*)\)$/);
    const name = m ? m[1] : title;
    const dress = attire || (m ? m[2] : '');
    return `<article class="outfit event-card">
      <div class="outfit-h"><h3>Brothers & Sisters</h3></div>
      <p>${esc(name)}</p>
      <p class="big">${esc(dress)}</p>
    </article>`;
  }

  // ---------- NEXT view ----------
  function renderNext() {
    const v = $('#view-next');
    if (!NEXT) {
      const last = DATA[DATA.length - 1];
      v.innerHTML = `<div class="end-card"><p class="eyebrow" style="color:rgba(243,239,232,.55)">Season complete</p>
        <h2>That’s a wrap on 2027.</h2><p>Festival uniform to be communicated.</p></div>
        <div class="sec-h"><h2>Last Sunday</h2></div>${detail(last, { eyebrow: 'Final Sunday' })}`;
      return;
    }
    const upcoming = DATA.slice(NEXT.i + 1, NEXT.i + 7);
    v.innerHTML = detail(NEXT, { eyebrow: whenLabel(NEXT), eager: true }) + `
      <div class="sec-h"><h2>Coming up</h2><button data-goto="months">Full roster →</button></div>
      <div class="rail">${upcoming.map(e => `
        <button class="mini" data-open="${e.i}" style="${tint(e)}">
          <div class="ph"><img src="${imgSrc(e, true)}" alt="" loading="lazy"></div>
          <div class="cap"><b>${fmtShort(e)}</b><span>${relLabel(e)}</span></div>
        </button>`).join('')}</div>`;
  }

  // ---------- MONTHS view ----------
  const monthList = [...new Set(DATA.map(e => e.m))];
  let curMonth = NEXT ? NEXT.m : monthList[monthList.length - 1];
  if (TODAY < DATA[0].d) curMonth = DATA[0].m;

  function renderChips() {
    $('#monthChips').innerHTML = monthList.map(m =>
      `<button class="chip ${m === curMonth ? 'is-active' : ''} ${NEXT && NEXT.m === m ? 'is-now' : ''}" data-m="${m}">${MONTHS[m].slice(0, 3)}</button>`).join('');
  }
  function shortLine(t) { return esc(t); }
  function renderMonth(dir) {
    const list = DATA.filter(e => e.m === curMonth);
    const fest = FESTIVALS[curMonth];
    let k = 0;
    const html = `
      <div class="month-title"><h2>${MONTHS[curMonth]}</h2><span>${list.length} Sundays</span></div>
      <div class="sundays">${list.map(e => {
        const past = e.d < TODAY, next = NEXT && e.i === NEXT.i;
        const badge = next ? `<span class="badge">${relLabel(e)}</span>` : past ? '<span class="badge past">Done</span>' : !e.brothers ? '<span class="badge ev">Special</span>' : '';
        const rows = e.brothers
          ? `<div class="row"><i>B</i><p>${shortLine(e.brothers)}</p></div><div class="row"><i>S</i><p>${shortLine(e.sisters)}</p></div>`
          : `<div class="row solo"><i>✦</i><p>${esc(e.event)}</p></div>`;
        return `<button class="sunday ${past ? 'is-past' : ''} ${next ? 'is-next' : ''}" data-open="${e.i}" style="${tint(e)};--i:${k++}">
          <div class="ph"><img src="${imgSrc(e, true)}" alt="" loading="lazy"></div>
          <div class="bd"><div class="top"><div class="d"><b>${e.d.getDate()}</b><span>${MONTHS[e.m].slice(0, 3)}</span></div>${badge}</div>${rows}</div>
        </button>`;
      }).join('')}
      ${fest ? `<div class="festival" style="--i:${k}"><span class="star">✦</span><span><b>${fest.title}</b><span>${fest.sub}</span></span></div>` : ''}
      </div>`;
    const st = $('#monthStage');
    st.innerHTML = `<div class="${dir ? (dir > 0 ? 'month-anim-l' : 'month-anim-r') : ''}">${html}</div>`;
    renderChips();
    const chip = $(`.chip[data-m="${curMonth}"]`);
    chip && chip.scrollIntoView({ inline: 'center', block: 'nearest', behavior: dir ? 'smooth' : 'auto' });
  }
  function goMonth(m, dir) {
    if (m === curMonth || !monthList.includes(m)) return;
    dir = dir ?? (m > curMonth ? 1 : -1);
    curMonth = m; renderMonth(dir);
    const top = $('#view-months .month-chips').offsetTop - 70;
    if (window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
  }

  // swipe months
  (() => {
    let x0 = null, y0 = 0;
    const st = $('#monthStage');
    st.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    st.addEventListener('touchend', e => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) * .7) return;
      const i = monthList.indexOf(curMonth) + (dx < 0 ? 1 : -1);
      if (i >= 0 && i < monthList.length) goMonth(monthList[i], dx < 0 ? 1 : -1);
    });
  })();

  // ---------- RULES view ----------
  function renderRules() {
    $('#view-rules').innerHTML = `<div class="rules-grid">
      <div class="rules-hero">
        <p class="eyebrow">Rules for every service</p>
        <h1>Dressed to <em>minister.</em></h1>
                <img src="assets/img/cover.webp" alt="Choir members in a range of roster uniforms" loading="lazy">
      </div>
      <div class="rules-side">
      <div class="panel">${RULES.map((r, i) => `<div class="rule"><span class="n">0${i + 1}</span><div><h3>${r[0]}</h3><p>${r[1]}</p></div></div>`).join('')}</div>
      <div class="sec-h"><h2>Still to be confirmed</h2></div>
      <div class="panel">${TBC.map(t => `<div class="tbc"><span class="dt">${t[0]}</span><span>${t[1]}<small>${t[2]}</small></span><span class="tag wait">${t[3]}</span></div>`).join('')}</div>
      <p class="blessing">God bless us all as we comply.</p>
      </div></div>`;
  }

  // ---------- sheet ----------
  const sheet = $('#sheet');
  let sheetEntry = null;
  function openSheet(i) {
    const e = DATA[i];
    sheetEntry = e;
    $('#sheetBody').innerHTML = detail(e, { eager: true, eyebrow: NEXT && e.i === NEXT.i ? whenLabel(e) : (e.d < TODAY ? 'Past Sunday' : 'Upcoming') });
    $('#sheetBody').scrollTop = 0;
    sheet.classList.add('is-open'); sheet.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    history.pushState({ sheet: i }, '');
  }
  function closeSheet(fromPop) {
    if (!sheet.classList.contains('is-open')) return;
    sheet.classList.remove('is-open'); sheet.setAttribute('aria-hidden', 'true');
    document.documentElement.style.overflow = '';
    sheetEntry = null;
    if (!fromPop && history.state && history.state.sheet != null) history.back();
  }
  window.addEventListener('popstate', () => closeSheet(true));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') return closeSheet();
    if (sheet.classList.contains('is-open') || !$('#view-months').classList.contains('is-active')) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const i = monthList.indexOf(curMonth) + (e.key === 'ArrowRight' ? 1 : -1);
    if (i >= 0 && i < monthList.length) goMonth(monthList[i], e.key === 'ArrowRight' ? 1 : -1);
  });
  // drag down to close
  (() => {
    const panel = $('.sheet-panel'), body = $('#sheetBody');
    let y0 = null, dy = 0;
    panel.addEventListener('touchstart', e => { if (body.scrollTop > 0 && !e.target.closest('.sheet-grab')) return; y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
    panel.addEventListener('touchmove', e => {
      if (y0 == null) return; dy = e.touches[0].clientY - y0;
      if (dy > 0) { panel.style.transition = 'none'; panel.style.transform = `translateY(${dy}px)`; }
    }, { passive: true });
    panel.addEventListener('touchend', () => {
      if (y0 == null) return; y0 = null;
      panel.style.transition = ''; panel.style.transform = '';
      if (dy > 110) closeSheet();
    });
  })();

  // ---------- tabs ----------
  const VIEWS = ['next', 'months', 'rules'];
  function showView(name, push = true) {
    const i = VIEWS.indexOf(name);
    $$('.view').forEach(v => v.classList.toggle('is-active', v.id === 'view-' + name));
    $$('.tab').forEach(t => t.classList.toggle('is-active', t.dataset.view === name));
    $('.tabbar').dataset.i = i;
    window.scrollTo(0, 0);
    if (name === 'months') renderMonth(0);
    if (push) history.replaceState(history.state, '', name === 'next' ? location.pathname + location.search : '#' + name);
  }

  // ---------- events ----------
  document.addEventListener('click', ev => {
    const t = ev.target;
    const tab = t.closest('.tab'); if (tab) return showView(tab.dataset.view);
    const go = t.closest('[data-goto]'); if (go) return showView(go.dataset.goto);
    const op = t.closest('[data-open]'); if (op) return openSheet(+op.dataset.open);
    const chip = t.closest('.chip'); if (chip) return goMonth(+chip.dataset.m);
    if (t.closest('[data-close]')) return closeSheet();
    const seg = t.closest('.seg button');
    if (seg) {
      const f = seg.dataset.f; store.set('focus', f);
      $$('.seg').forEach(s => {
        s.dataset.i = { both: 0, b: 1, s: 2 }[f];
        $$('button', s).forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
        s.closest('.stage').dataset.focus = f === 'both' ? '' : f;
        // bring the chosen card to the top
        const wrap = $('.outfits', s.closest('.detail'));
        const card = wrap && $(`.outfit[data-who="${f}"]`, wrap);
        if (card && wrap.firstElementChild !== card) {
          const first = wrap.firstElementChild.getBoundingClientRect().top;
          wrap.prepend(card);
          card.animate([{ transform: `translateY(${card.offsetHeight / 2}px)`, opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.22,1,.36,1)' });
        }
      });
      navigator.vibrate && navigator.vibrate(6);
      return;
    }
    if (t.closest('#shareBtn')) return share();
  });

  document.addEventListener('change', ev => {
    const cb = ev.target.closest('.items input'); if (!cb) return;
    const card = cb.closest('.outfit');
    const key = card.dataset.key, n = +card.dataset.n;
    const checked = $$('.items input', card).filter(x => x.checked).map(x => +x.dataset.i);
    store.set(key, checked);
    // sync twin copies (next view + sheet)
    $$(`.outfit[data-key="${key}"]`).forEach(c => {
      $$('.items input', c).forEach(x => { x.checked = checked.includes(+x.dataset.i); });
      const p = $('.prog', c); p.textContent = progText(checked.length, n); p.classList.toggle('done', checked.length === n);
    });
    navigator.vibrate && navigator.vibrate(checked.length === n ? [8, 40, 8] : 5);
    if (checked.length === n) toast('All set ✓');
  });

  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 1800);
  }

  async function share() {
    const e = sheetEntry || NEXT || DATA[DATA.length - 1];
    const head = `SOMW uniform · Sunday ${e.d.getDate()} ${MONTHS[e.m]} 2027`;
    const body = e.brothers ? `Brothers: ${e.brothers}\nSisters: ${e.sisters}` : e.event;
    const text = `${head}\n\n${body}${e.note ? '\n\nNote: ' + e.note : ''}`;
    const url = location.origin + location.pathname + (sheetEntry ? '#' + e.date : '');
    try {
      if (navigator.share) { await navigator.share({ title: head, text, url }); return; }
      await navigator.clipboard.writeText(text + '\n' + url); toast('Copied to clipboard');
    } catch (err) { if (err && err.name !== 'AbortError') toast('Couldn’t share'); }
  }

  // ---------- boot ----------
  renderNext(); renderRules(); renderChips();
  const h = location.hash.slice(1);
  const deep = DATA.find(e => e.date === h);
  showView(VIEWS.includes(h) ? h : deep ? 'months' : 'next', false);
  if (deep) { curMonth = deep.m; renderMonth(0); openSheet(deep.i); }
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
