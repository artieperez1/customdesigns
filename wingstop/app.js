{
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const VERSIONS = [
  { id: 'dip', n: 'The Dip', best: 'A brand launch where the food does the talking', why: 'Scroll slowly through the first screen.', parts: ['nav-split', 'dip-hero', 'dip-switch', 'dip-rail', 'find', 'footer'] },
  { id: 'heat', n: 'Heat Check', best: 'Markets that don’t know the flavours yet', why: 'Drag the dial, or swipe the wing.', parts: ['nav-bar', 'heat-hero', 'heat-find', 'heat-duel', 'find', 'footer'] },
  { id: 'crew', n: 'Crew Table', best: 'Group orders and bigger baskets', why: 'Change the crew size and watch the tray.', parts: ['nav-bar', 'crew-hero', 'crew-seats', 'crew-packs', 'find', 'footer'] },
  { id: 'wall', n: 'The Wall', best: 'Cities where street culture leads', why: 'Grab the top poster and throw it.', parts: ['nav-split', 'wall-hero', 'wall-type', 'wall-reel', 'find', 'footer'] },
  { id: 'order', n: 'Order First', best: 'Markets with stores open and orders to win', why: 'Pick a store, then build a box. Stores and delivery apps are samples.', parts: ['nav-dock', 'ord-hero', 'ord-build', 'ord-ways', 'footer'] },
  { id: 'open', n: 'Opening Night', best: 'The weeks before the first store opens', why: 'Reload to see the board flip, then scratch the card. Cities, dates and offer are samples.', parts: ['nav-bar', 'open-hero', 'open-scratch', 'open-first', 'footer'] }
];
const OVER = ['dip-hero', 'heat-hero', 'wall-hero', 'open-hero'];           // heroes that run up behind the navigation
const STARTER = ['nav-split', 'dip-hero', 'dip-rail', 'heat-find', 'crew-packs', 'ord-ways', 'find', 'footer'];
const HEAD = { 'dip-hero': 'dip1', 'dip-rail': 'railH', 'heat-hero': 'heatH', 'heat-find': 'findH', 'heat-duel': 'duelH', 'crew-hero': 'crewH', 'crew-seats': 'seatH', 'crew-packs': 'packH', 'wall-hero': 'wallH', 'wall-type': 'typeH', 'wall-reel': 'reelH', 'ord-hero': 'ordH', 'open-hero': 'openH', 'open-scratch': 'scrH', 'open-first': 'firstH', find: 'findW' };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('ws-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('ws-' + k, JSON.stringify(v)); } catch {} } };
let picks = store.get('picks', STARTER).filter(p => PARTS[p]), theme = store.get('theme', 'dark'), full = false, clean = false, view = 'today', mk = 'uk', live = false;
let cleanup = [];

const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200); };
const on = (el, ev, fn) => { el.addEventListener(ev, fn); cleanup.push(() => el.removeEventListener(ev, fn)); };
const tick = fn => { let id; const loop = () => { fn(); id = requestAnimationFrame(loop); }; loop(); cleanup.push(() => cancelAnimationFrame(id)); };
const strip = s => s.replace(/<[^>]+>/g, '');

const context = root => {
  const m = MARKETS[mk], L = a => a[m.i];
  const chev = d => `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="${d}"/></svg>`;
  return { m, L, root, on, tick, t: k => { if (!T[k]) { console.error('missing string', k); return k; } return L(T[k]); },
    arrows: () => `<div class="arrows"><button type="button" data-go="-1" aria-label="${L(T.prev)}">${chev('M13 3 6 10l7 7')}</button><button type="button" data-go="1" aria-label="${L(T.next)}">${chev('m7 3 7 7-7 7')}</button></div>`,
    snap(el) { const s = $('.snap', el), go = d => s.scrollBy({ left: d * (m.dir === 'rtl' ? -1 : 1) * Math.max(260, s.clientWidth * .6), behavior: 'smooth' }); $$('[data-go]', el).forEach(b => on(b, 'click', () => go(+b.dataset.go))); } };
};
/* renders a list of parts as one website */
function site(host, ids) {
  const m = MARKETS[mk], root = document.createElement('div'); root.className = `site${ids.includes('nav-dock') ? ' hasdock' : ''}${full && view === 'heat' ? ' fullcolour' : ''}`; root.dataset.theme = theme; root.dir = m.dir; root.lang = m.lang; host.append(root);
  const jobs = [];
  ids.forEach((id, i) => { const P = PARTS[id], nav = id.startsWith('nav-'), s = document.createElement(nav || id === 'footer' ? 'div' : 'section'), c = { ...context(root), sec: s, cta: ids.includes('open-hero') ? 'join' : 'order' };
    s.className = 'part' + (nav ? ' isnav' + (OVER.includes(ids[i + 1]) ? ' over' : '') : '') + (OVER.includes(id) && (ids[i - 1] || '').startsWith('nav-') ? ' under' : ''); s.id = 'p-' + id; s.innerHTML = P.html(c);
    if (!nav && view !== 'build') s.insertAdjacentHTML('beforeend', `<div class="tag" lang="en"><span>${P.name}</span><button type="button" data-add="${id}"></button></div>`);
    root.append(s); if (P.run) jobs.push(() => P.run(s, c)); });
  const hero = ids.find(i => OVER.includes(i)); if (hero === 'heat-hero' || hero === 'wall-hero') root.style.setProperty('--navbase', 'var(--ws-gray-800)');
  jobs.forEach(j => j()); marks();
  const dip = $('#p-dip-hero', root), nx = dip && dip.nextElementSibling; // the ranch floods into whatever colour comes next
  if (nx) { const bg = e => getComputedStyle(e).backgroundColor, a = bg(nx.firstElementChild), b = a === 'rgba(0, 0, 0, 0)' ? bg(root) : a; if (b !== bg($('.stage', dip))) dip.style.setProperty('--flood', b); }
}
function marks() { $$('[data-add]').forEach(b => { const inn = picks.includes(b.dataset.add); b.classList.toggle('in', inn); b.textContent = b.closest('.cat') ? b.dataset.name : inn ? 'In build' : 'Add to build'; if (b.closest('.cat')) b.insertAdjacentHTML('beforeend', `<span>${inn ? '✓ In' : 'Add'}</span>`); b.setAttribute('aria-pressed', inn); }); const n = $('#bn'); if (n) n.textContent = `Build (${picks.length})`; }
function add(id) {
  if (picks.includes(id)) { picks = picks.filter(p => p !== id); toast(`${PARTS[id].name} removed`); }
  else { if (id.startsWith('nav-')) picks = [id, ...picks.filter(p => !p.startsWith('nav-'))];
    else { const f = picks.indexOf('footer'); f >= 0 && id !== 'footer' ? picks.splice(f, 0, id) : picks.push(id); } toast(`${PARTS[id].name} added to your build`); }
  store.set('picks', picks); marks();
}

/* ---------- top bar ---------- */
const TABS = [['today', 'Today'], ...VERSIONS.map((v, i) => [v.id, `${i + 1}. ${v.n}`]), ['build', 'Build']];
function bar() {
  $('#bar').innerHTML = `<nav id="tabs" aria-label="Versions">${TABS.map(([id, n]) => `<a href="#${id}/${mk}" ${id === view ? 'aria-current="page"' : ''} ${id === 'build' ? 'id="bn"' : ''}>${n}</a>`).join('')}</nav>
    <select id="tabsel" aria-label="Version">${TABS.map(([id, n]) => `<option value="${id}" ${id === view ? 'selected' : ''}>${n}</option>`).join('')}</select>
    <button type="button" id="th">${theme === 'dark' ? 'Light mode' : 'Dark mode'}</button><label class="sw"><input type="checkbox" id="cl" ${clean ? 'checked' : ''}> Hide notes</label>
    <label><span class="vh">Market</span><select id="mk">${Object.entries(MARKETS).map(([k, m]) => `<option value="${k}" ${k === mk ? 'selected' : ''}>${m.label}</option>`).join('')}</select></label>`;
  $('#mk').onchange = e => { location.hash = `${view}/${e.target.value}`; }; $('#tabsel').onchange = e => { location.hash = `${e.target.value}/${mk}`; };
  $('#th').onclick = e => { theme = theme === 'dark' ? 'light' : 'dark'; store.set('theme', theme); e.target.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode'; $$('.site').forEach(s => { s.dataset.theme = theme; }); };
  $('#cl').onchange = e => { clean = e.target.checked; document.body.classList.toggle('clean', clean); };
  const cur = $('#tabs [aria-current]'); if (cur && cur.offsetLeft + cur.offsetWidth > $('#tabs').clientWidth) $('#tabs').scrollLeft = cur.offsetLeft - 40; marks();
}

/* ---------- today ---------- */
function today(el) {
  const mx = Math.max(...TODAY.map(t => t.mb));
  el.innerHTML = `<div class="today"><div class="intro wrap"><h1>Ten Wingstop home pages, seven different setups</h1><p>The POC is at the top for comparison. Each page was opened in the same browser at the same width. Pick a country to scroll the real page, and compare how much a visitor downloads to see it.</p><p><a class="pdf" href="Wingstop-International-Template-Guide.pdf" download>Download the guide (PDF, 5 MB)</a></p></div>
  <div class="live wrap"><div><div class="lh"><span>Country</span><span>Home page download</span></div><ul class="ls">${TODAY.map((t, i) => `<li><button type="button" data-i="${i}"><b>${t.n}</b><i style="--w:${t.mb / mx * 100}%"></i><em>${t.mb} MB</em><small>${t.s}</small></button></li>`).join('')}</ul></div>
  <div class="brow"><div class="ad"><span class="ur"></span></div><div class="vp" tabindex="0" role="region" aria-label="Page capture"><img alt=""></div><p class="fact"></p></div></div>
  <div class="kf"><div class="wrap"><h2>What the new template has to fix</h2><ul>${LESSONS.map(([a, b, c]) => `<li><b>${a}</b><p>${b}</p><p class="fx">${c}</p></li>`).join('')}</ul></div></div>
  <p class="mth wrap">Measured 22 December 2026 in headless Chrome at 1280px, scrolling each page once, including video that loaded on its own. Sizes change as the sites change.</p></div>`;
  const set = i => { const t = TODAY[i]; $$('.ls button', el).forEach((b, n) => { b.classList.toggle('on', n === i); b.setAttribute('aria-pressed', n === i); }); $('.ur', el).textContent = t.u; $('.fact', el).textContent = t.p; const im = $('.brow img', el); im.src = `assets/today/${t.id}.webp`; im.alt = `Full capture of the ${t.n} home page`; $('.vp', el).scrollTop = 0; };
  $$('.ls button', el).forEach(b => on(b, 'click', () => set(+b.dataset.i))); set(1);
}

/* ---------- build ---------- */
const slug = id => 'sections.' + id;
function payload() {
  const m = MARKETS[mk];
  return { data: { title: `Wingstop ${m.label} home`, slug: 'home', sections: picks.map(id => { const o = { __component: slug(id) }; if (HEAD[id] && PARTS[id].fields.some(f => f[0] === 'heading')) o.heading = strip(T[HEAD[id]][m.i]); if (id === 'ord-ways') o.mode = m.ordering === 'own' ? 'both' : 'partners'; return o; }) } };
}
function build(el) {
  const groups = [['Shared', ['nav-split', 'nav-bar', 'nav-dock', 'find', 'footer']], ...VERSIONS.map((v, i) => [`${i + 1}. ${v.n}`, v.parts.filter(p => PARTS[p].v && !['nav-split', 'nav-bar', 'nav-dock'].includes(p))])];
  el.innerHTML = `<div class="build"><div class="wrap"><h1>Build the final site</h1><p class="sub">Choose parts from any version, and put them in order. They all use the same Wingstop design system, so any mix fits together. The page below is the result, and the export is what Strapi would store.</p>
    <div class="cx"><div><h2>Parts</h2><div class="cat">${groups.map(([n, ids]) => `<div><h3>${n}</h3>${ids.map(id => `<button type="button" data-add="${id}" data-name="${PARTS[id].name}" title="${PARTS[id].what}"></button>`).join('')}</div>`).join('')}</div></div>
    <div class="pl"><h2>Your page</h2><ol class="ls2"></ol><div class="ctl"><button type="button" id="see" class="pri">See the page</button><button type="button" id="cp">Copy for Strapi</button><button type="button" id="rs">Start over</button></div><details><summary>Show the Strapi export</summary><pre tabindex="0"></pre></details></div></div></div></div><div id="out"></div>`;
  const base = cleanup; const out = $('#out', el);
  const draw = () => { const mine = cleanup; cleanup = []; (draw.old || []).forEach(f => f()); out.replaceChildren();
    if (picks.length) site(out, picks); draw.old = cleanup; cleanup = mine; if (!mine.includes(stop)) mine.push(stop);
    $('.ls2', el).innerHTML = picks.length ? picks.map((id, i) => `<li><span><b>${PARTS[id].name}</b><small>${PARTS[id].fields.map(f => f[0].replace(/_/g, ' ')).join(', ')}</small></span><span class="mv"><button type="button" data-m="-1" data-i="${i}" aria-label="Move ${PARTS[id].name} up" ${i ? '' : 'disabled'}>↑</button><button type="button" data-m="1" data-i="${i}" aria-label="Move ${PARTS[id].name} down" ${i < picks.length - 1 ? '' : 'disabled'}>↓</button><button type="button" data-m="0" data-i="${i}" aria-label="Remove ${PARTS[id].name}">×</button></span></li>`).join('') : '<li class="emp">Nothing here yet. Add a part from the list, or start over with the suggested page.</li>';
    $('pre', el).textContent = JSON.stringify(payload(), null, 2); marks(); };
  const stop = () => (draw.old || []).forEach(f => f());
  build.draw = draw;
  on($('.ls2', el), 'click', e => { const b = e.target.closest('[data-m]'); if (!b) return; const i = +b.dataset.i, d = +b.dataset.m; if (!d) picks.splice(i, 1); else [picks[i], picks[i + d]] = [picks[i + d], picks[i]]; store.set('picks', picks); draw(); const f = $(`.ls2 [data-i="${Math.min(Math.max(i + d, 0), picks.length - 1)}"][data-m="${d}"]`, el); if (f && !f.disabled) f.focus(); });
  on($('#see', el), 'click', () => out.scrollIntoView({ behavior: 'smooth' }));
  on($('#rs', el), 'click', () => { picks = [...STARTER]; store.set('picks', picks); draw(); });
  on($('#cp', el), 'click', async () => { const s = $('pre', el).textContent; try { await navigator.clipboard.writeText(s); toast('Copied. Post it to /api/pages.'); } catch { $('details', el).open = true; getSelection().selectAllChildren($('pre', el)); toast('Selected below. Press copy.'); } });
  draw();
}

/* ---------- router ---------- */
function show() {
  const [a, b] = location.hash.slice(1).split('/'); const same = a === view && live; view = TABS.some(t => t[0] === a) ? a : 'today'; mk = Object.hasOwn(MARKETS, b) ? b : 'uk'; const y = scrollY;
  cleanup.forEach(f => f()); cleanup = []; bar(); const el = $('#view'); el.replaceChildren();
  document.documentElement.lang = 'en';
  if (view === 'today') today(el); else if (view === 'build') build(el);
  else { const i = VERSIONS.findIndex(v => v.id === view), v = VERSIONS[i], nav = v.parts[0];
    el.insertAdjacentHTML('beforeend', `<div class="note-strip"><div><b>${v.best}.</b><span>${v.why}</span><button type="button" data-add="${nav}"></button><span class="nn">${PARTS[nav].name}</span></div></div>`); if (view === 'heat') { $('.note-strip span', el).insertAdjacentHTML('afterend', `<button type="button" id="fc" aria-pressed="${full}">${full ? 'Back to brand colours' : 'Try full colour rooms'}</button>`); on($('#fc'), 'click', () => { full = !full; show(); }); } const apps = MARKETS[mk].ordering === 'partners' && view === 'order'; if (apps) $('.note-strip span', el).textContent = 'This market orders through delivery apps, so the box builder is hidden.'; site(el, apps ? v.parts.filter(p => p !== 'ord-build') : v.parts); el.lastElementChild.classList.add('with-strip'); }
  document.title = `${TABS.find(t => t[0] === view)[1]} | Wingstop international template`;
  scrollTo(0, same ? y : 0); live = true;
}
document.addEventListener('click', e => { const s = e.target.closest('[data-add]'); if (s) { add(s.dataset.add); if (view === 'build') build.draw(); return; } const a = e.target.closest('[data-stub]'); if (a) { e.preventDefault(); toast('Links are off in this preview'); } });
document.addEventListener('submit', e => { if (e.target.matches('[data-stubform]')) { e.preventDefault(); toast('Search is off in this preview'); } });
addEventListener('hashchange', show); show();
}
