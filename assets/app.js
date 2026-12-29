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
  const HOME = NEXT || DATA[DATA.length - 1];
  const EASE = 'cubic-bezier(.22,1,.36,1)';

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
  const tint = e => `--c1:${e.fields[0]};--c2:${e.fields[1]}`;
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

  // ---------- WhatsApp: questions go to the uniform team ----------
  const WA_NUM = '2347088253228';
  const WA_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';
  const waLink = e => 'https://wa.me/' + WA_NUM + '?text=' + encodeURIComponent(e
    ? `Hello, I have a question about the SOMW uniform for Sunday ${e.d.getDate()} ${MONTHS[e.m]} 2027.`
    : 'Hello, I have a question about the SOMW choir uniform.');
  const ask = (e, title, sub) => `<a class="ask" href="${waLink(e)}" target="_blank" rel="noopener">
      <span class="wa">${WA_ICON}</span><span class="ask-t"><b>${title}</b><small>${sub}</small></span>
      <svg class="ask-go" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></a>`;
  const CHEV = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
  const STAR = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 3l2.4 5.1 5.6.7-4.1 3.9 1 5.5L12 15.6 7.1 18.2l1-5.5L4 8.8l5.6-.7z"/></svg>';

  function eyebrowFor(e, inSheet) {
    if (NEXT && e.i === NEXT.i) return whenLabel(e);
    return e.d < TODAY ? 'Past Sunday' : 'Upcoming';
  }
  function headHTML(e, inSheet) {
    const rel = relLabel(e), away = !inSheet && e.i !== HOME.i;
    return `<div class="when">
        <p class="eyebrow">${eyebrowFor(e, inSheet)}</p>
        <span class="right">
          ${away ? `<button class="back" data-home>${NEXT ? 'This Sunday' : 'Last Sunday'}</button>` : ''}
          <span class="pill ${dayDiff(e.d) === 0 ? 'dark' : ''}">${dayDiff(e.d) >= 0 ? '<span class="dot"></span>' : ''}${rel}</span>
        </span>
      </div>
      <div class="dateline">
        <span class="num">${e.d.getDate()}</span>
        <span class="meta"><b>${MONTHS[e.m]}</b><span>Sunday · 2027</span></span>
      </div>`;
  }
  function bodyHTML(e) {
    const pref = store.get('focus', 'both');
    const order = pref === 's' ? ['s', 'b'] : ['b', 's'];
    return `<div class="outfits">${e.brothers ? order.map(w => outfitCard(e, w)).join('') : eventCard(e)}</div>
      ${e.note ? `<div class="note">${ICON_INFO}<span>${esc(e.note)}</span></div>` : ''}
      ${e.date === '2027-01-03' ? `<div class="note">${ICON_INFO}<span>Colours and styles shown are examples.</span></div>` : ''}
      ${ask(e, 'Questions about this uniform?', 'Chat with the uniform team on WhatsApp')}`;
  }
  const altText = e => `Uniform illustration for ${fmtShort(e)}: brothers on the left, sisters on the right`;

  function detail(e, opts = {}) {
    const pref = store.get('focus', 'both');
    const focusIdx = { both: 0, b: 1, s: 2 }[pref];
    return `<div class="detail" data-i="${e.i}" data-sheet="${opts.sheet ? 1 : 0}">
      <div class="d-head">${headHTML(e, opts.sheet)}</div>
      <div class="d-stage"><div class="stage" data-focus="${pref === 'both' ? '' : pref}" style="${tint(e)}">
        <div class="stage-bg"></div>
        <div class="stage-meta"><span>${!e.brothers ? 'Special service' : 'Uniform'}</span><span class="look">No. ${String(e.i + 1).padStart(2, '0')}</span></div>
        <div class="figures"><div class="fig"><img src="${imgSrc(e)}" alt="${altText(e)}" ${opts.eager ? 'fetchpriority="high"' : ''} decoding="async"></div></div>
        <button class="pn prev" data-step="-1" aria-label="Previous Sunday" ${e.i === 0 ? 'disabled' : ''}>${CHEV(-1)}</button>
        <button class="pn next" data-step="1" aria-label="Next Sunday" ${e.i === DATA.length - 1 ? 'disabled' : ''}>${CHEV(1)}</button>
        <div class="seg" data-i="${focusIdx}" role="group" aria-label="Show">
          <span class="ink"></span>
          <button data-f="both" aria-pressed="${pref === 'both'}">Both</button>
          <button data-f="b" aria-pressed="${pref === 'b'}">Brothers</button>
          <button data-f="s" aria-pressed="${pref === 's'}">Sisters</button>
        </div>
      </div></div>
      <div class="d-body">${bodyHTML(e)}</div>
    </div>`;
  }
  function eventCard(e) {
    const [title, attire] = e.event.split(' · ');
    const m = title.match(/^(.*?)\s*\((.*)\)$/);
    return `<article class="outfit event-card">
      <div class="outfit-h"><h3>Brothers & Sisters</h3></div>
      <p>${esc(m ? m[1] : title)}</p>
      <p class="big">${esc(attire || (m ? m[2] : ''))}</p>
    </article>`;
  }

  // ---------- move the stage to another Sunday ----------
  function setLook(det, j, dir) {
    const stage = $('.stage', det), figs = $('.figures', stage);
    if (j < 0 || j >= DATA.length || +det.dataset.i === j) {
      const f = $('.fig:last-child', figs);
      f && f.animate([{ transform: `translateX(${-dir * 6}%)` }, { transform: 'none' }], { duration: 380, easing: EASE });
      return;
    }
    const e = DATA[j], inSheet = det.dataset.sheet === '1';
    det.dataset.i = j;
    stage.style.setProperty('--c1', e.fields[0]);
    stage.style.setProperty('--c2', e.fields[1]);
    $('.look', stage).textContent = 'No. ' + String(j + 1).padStart(2, '0');
    $('.stage-meta span', stage).textContent = !e.brothers ? 'Special service' : 'Uniform';

    const head = $('.d-head', det);
    head.innerHTML = headHTML(e, inSheet);
    head.animate([{ opacity: 0, transform: `translateX(${dir * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 520, easing: EASE });

    $$('.fig', figs).forEach(old => {
      old.animate([{ transform: old.style.transform || 'none', opacity: 1 }, { transform: `translateX(${-dir * 60}%)`, opacity: 0 }],
        { duration: 360, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).onfinish = () => old.remove();
    });
    const nf = document.createElement('div');
    nf.className = 'fig swap';
    nf.innerHTML = `<img src="${imgSrc(e)}" alt="${altText(e)}" decoding="async">`;
    figs.append(nf);
    nf.animate([{ transform: `translateX(${dir * 60}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: 90, easing: EASE, fill: 'backwards' });

    $('.pn.prev', stage).disabled = j === 0;
    $('.pn.next', stage).disabled = j === DATA.length - 1;
    const body = $('.d-body', det);
    body.innerHTML = bodyHTML(e);
    body.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: EASE });

    if (inSheet) { sheetEntry = e; history.replaceState(history.state, '', '#' + e.date); }
    [j - 1, j + 1].forEach(k => { if (DATA[k]) new Image().src = imgSrc(DATA[k]); });
    navigator.vibrate && navigator.vibrate(4);
  }
  const step = (det, d) => setLook(det, +det.dataset.i + d, d);

  { // swipe the stage sideways to change Sunday
    let s = null;
    document.addEventListener('touchstart', ev => {
      const stage = ev.target.closest('.stage');
      if (!stage || ev.target.closest('.seg,.pn')) return;
      s = { stage, x: ev.touches[0].clientX, y: ev.touches[0].clientY, dx: 0, axis: null };
    }, { passive: true });
    document.addEventListener('touchmove', ev => {
      if (!s) return;
      s.dx = ev.touches[0].clientX - s.x;
      const dy = ev.touches[0].clientY - s.y;
      if (!s.axis && (Math.abs(s.dx) > 8 || Math.abs(dy) > 8)) s.axis = Math.abs(s.dx) > Math.abs(dy) ? 'x' : 'y';
      if (s.axis !== 'x') return;
      const i = +s.stage.closest('.detail').dataset.i;
      const edge = (s.dx > 0 && i === 0) || (s.dx < 0 && i === DATA.length - 1);
      const f = $('.fig:last-child', s.stage);
      if (f) f.style.transform = `translateX(${s.dx * (edge ? .18 : .55)}px)`;
    }, { passive: true });
    document.addEventListener('touchend', () => {
      if (!s) return;
      const { stage, dx, axis } = s; s = null;
      if (axis !== 'x') return;
      if (Math.abs(dx) > 50) return step(stage.closest('.detail'), dx < 0 ? 1 : -1);
      const f = $('.fig:last-child', stage);
      if (f) { f.animate([{ transform: f.style.transform }, { transform: 'none' }], { duration: 300, easing: EASE }); f.style.transform = ''; }
    });
  }

  // ---------- NEXT view ----------
  function renderNext() {
    const v = $('#view-next');
    if (!NEXT) {
      v.innerHTML = `<div class="end-card"><p class="eyebrow" style="color:rgba(243,239,232,.6)">Season complete</p>
        <h2>That’s a wrap on 2027.</h2><p>Festival uniform to be communicated.</p></div>
        <div class="sec-h"><h2>Last Sunday</h2></div>${detail(HOME)}`;
      return;
    }
    const upcoming = DATA.slice(NEXT.i + 1, NEXT.i + 7);
    v.innerHTML = detail(NEXT, { eager: true }) + `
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
          : `<div class="row solo"><i>${STAR}</i><p>${esc(e.event)}</p></div>`;
        return `<button class="sunday ${past ? 'is-past' : ''} ${next ? 'is-next' : ''}" data-open="${e.i}" style="${tint(e)};--i:${k++}">
          <div class="ph"><img src="${imgSrc(e, true)}" alt="" loading="lazy"></div>
          <div class="bd"><div class="top"><div class="d"><b>${e.d.getDate()}</b><span>${MONTHS[e.m].slice(0, 3)}</span></div>${badge}</div>${rows}</div>
        </button>`;
      }).join('')}
      ${fest ? `<div class="festival" style="--i:${k}"><span class="star">${STAR}</span><span><b>${fest.title}</b><span>${fest.sub}</span></span></div>` : ''}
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
      ${ask(null, 'Any question about the uniform?', 'Chat on WhatsApp · 0708 825 3228')}
      <p class="blessing">God bless us all as we comply.</p>
      </div></div>`;
  }

  // ---------- sheet ----------
  const sheet = $('#sheet');
  let sheetEntry = null;
  function openSheet(i) {
    const e = DATA[i];
    sheetEntry = e;
    $('#sheetBody').innerHTML = detail(e, { eager: true, sheet: true });
    $('#sheetBody').scrollTop = 0;
    sheet.classList.add('is-open'); sheet.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    history.pushState({ sheet: i }, '', '#' + e.date);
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
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const d = e.key === 'ArrowRight' ? 1 : -1;
    if (sheet.classList.contains('is-open')) return step($('#sheetBody .detail'), d);
    if ($('#view-next').classList.contains('is-active')) return step($('#view-next .detail'), d);
    if (!$('#view-months').classList.contains('is-active')) return;
    const i = monthList.indexOf(curMonth) + d;
    if (i >= 0 && i < monthList.length) goMonth(monthList[i], d);
  });
  // drag down to close
  (() => {
    const panel = $('.sheet-panel'), body = $('#sheetBody');
    let y0 = null, x0 = 0, dy = 0;
    panel.addEventListener('touchstart', e => { if (body.scrollTop > 0 && !e.target.closest('.sheet-grab')) return; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; dy = 0; }, { passive: true });
    panel.addEventListener('touchmove', e => {
      if (y0 == null) return; dy = e.touches[0].clientY - y0;
      if (Math.abs(e.touches[0].clientX - x0) > Math.abs(dy)) { y0 = null; panel.style.transform = ''; return; }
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
    const stp = t.closest('[data-step]'); if (stp) return step(stp.closest('.detail'), +stp.dataset.step);
    const home = t.closest('[data-home]');
    if (home) { const det = home.closest('.detail'); return setLook(det, HOME.i, HOME.i > +det.dataset.i ? 1 : -1); }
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
    if (checked.length === n) toast('All set. See you on Sunday.');
  });

  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 1800);
  }

  async function share() {
    const det = sheetEntry ? $('#sheetBody .detail') : $('#view-next').classList.contains('is-active') ? $('#view-next .detail') : null;
    const e = det ? DATA[+det.dataset.i] : HOME;
    const head = `SOMW uniform · Sunday ${e.d.getDate()} ${MONTHS[e.m]} 2027`;
    const body = e.brothers ? `Brothers: ${e.brothers}\nSisters: ${e.sisters}` : e.event;
    const text = `${head}\n\n${body}${e.note ? '\n\nNote: ' + e.note : ''}`;
    const url = location.origin + location.pathname + '#' + e.date;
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
