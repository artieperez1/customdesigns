/* Every part is self-contained: html(c) returns markup, run(el, c) wires it up.
   c.t(key) and c.L([en, ar, es]) read content. c.on() listeners and c.tick() loops are cleaned up on view change. */
{
const F = window.FLAVOURS, D = window.DIPS, PR = window.PRODUCTS;
const img = n => `assets/img/${n}.webp`;
const wing = f => img('w-' + f.id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (p, a, b) => clamp((p - a) / (b - a));
const ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
const $ = (el, s) => el.querySelector(s), $$ = (el, s) => [...el.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const btn = (label, cls = '') => `<a class="btn ${cls}" href="#" data-stub>${label}</a>`;
const flames = (n, of) => `<span class="flames" role="img" aria-label="${of}">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
const seg = (name, opts, val, legend) => `<fieldset class="seg"><legend>${legend}</legend><div>${opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}" ${v === val ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>`;
const uid = () => 'u' + Math.random().toString(36).slice(2, 7);
/* progress of a tall section through the viewport, 0 to 1 */
const progress = el => { const r = el.getBoundingClientRect(), top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 0; return clamp((top - r.top) / Math.max(1, r.height - (innerHeight - top))); };
/* largest font size at which text fits the box */
const fit = (node, w, max) => { node.style.fontSize = '100px'; const n = node.scrollWidth || 1; node.style.fontSize = Math.min(max, 100 * w / n) + 'px'; };

const P = window.PARTS = {};

/* ---------- shared: navigation (three layouts) and footer ---------- */
const links = c => ['menu', 'flavours', 'locations'].map(k => `<a href="#" data-stub>${c.t(k)}</a>`).join('');
P['nav-split'] = { name: 'Centred logo header', v: 1, what: 'Logo in the middle, links and order button either side. Turns into logo, menu and order on phones.', fields: [['links', 'component, repeatable'], ['cta', 'component']],
  html: c => `<header class="nav split"><div><nav>${links(c)}</nav><details class="mm"><summary aria-label="${c.t('menu')}"><i></i><i></i></summary><div>${links(c)}</div></details></div><a href="#" data-stub class="mark">${LOGO}</a>${btn(c.t(c.cta || 'order'))}</header>` };
P['nav-bar'] = { name: 'Quiet header', v: 2, what: 'Transparent header that takes the colour of the section under it.', fields: [['links', 'component, repeatable'], ['cta', 'component']],
  html: c => `<header class="nav bar"><a href="#" data-stub class="mark">${LOGO}</a><nav>${links(c)}</nav>${btn(c.t(c.cta || 'order'), 'line')}<details class="mm"><summary aria-label="${c.t('menu')}"><i></i><i></i></summary><div>${links(c)}</div></details></header>` };
P['nav-dock'] = { name: 'Thumb dock', v: 5, what: 'Slim header plus a bottom dock on phones, so ordering is always one thumb away.', fields: [['links', 'component, repeatable'], ['fulfilment', 'enumeration']],
  html: c => `<header class="nav bar solid"><a href="#" data-stub class="mark">${LOGO}</a><nav>${links(c)}</nav>${btn(c.t(c.cta || 'order'))}</header><div class="dock"><a href="#" data-stub>${c.t('menu')}</a>${c.m.ordering === 'own' ? `<a href="#" data-stub class="main">${c.t('collect')}</a><a href="#" data-stub class="main">${c.t('delivery')}</a>` : `<a href="#" data-stub class="main">${c.t('order')}</a><a href="#" data-stub>${c.t('locations')}</a>`}</div>` };
P['footer'] = { name: 'Legal and language footer', v: 0, what: 'Allergens, legal links and market notes. Every market fills the same slots.', fields: [['legal_links', 'component, repeatable'], ['company_name', 'string']],
  html: c => `<footer class="foot"><div class="wrap">${LOGO}<ul>${T.legal.map(l => `<li><a href="#" data-stub>${c.L(l)}</a></li>`).join('')}</ul><p><bdi dir="ltr">${c.t('rights')} ${new Date().getFullYear()}</bdi></p></div></footer>` };
P['find'] = { name: 'Find a Wingstop band', v: 0, what: 'One field, one job. Works in any version.', fields: [['heading', 'string'], ['placeholder', 'string']],
  html: c => { const i = uid(); return `<div class="find"><div class="wrap"><h2>${c.t('findW')}</h2><form data-stubform><label class="vh" for="${i}">${c.t('ordQ')}</label><input id="${i}" placeholder="${c.t('ordQ')}" autocomplete="off"><button class="btn">${c.t('go')}</button></form></div></div>`; } };

/* ---------- 1. The Dip ---------- */
P['dip-hero'] = { name: 'Scroll dunk', v: 1, what: 'Scrolling lowers the wing into the ranch, lifts it out coated, then the ranch floods the screen into the next section.', fields: [['stages', 'component, repeatable (3)'], ['wing_before', 'media'], ['wing_after', 'media'], ['cup', 'media']],
  html: c => `<div class="dip"><div class="stage">
    <div class="copy">${[1, 2, 3].map(n => `<div class="say" data-n="${n}"><${n === 1 ? 'h1' : 'h2'}>${c.t('dip' + n)}</${n === 1 ? 'h1' : 'h2'}><p>${c.t('dip' + n + 's')}</p></div>`).join('')}<div class="acts">${btn(c.t('order'))}${btn(c.t('explore'), 'line')}</div></div>
    <div class="rig"><img class="cup" src="${img('cup')}" alt="${c.L(D[0].n)}"><i class="ring"></i><i class="ring two"></i><div class="mask"><div class="arm"><img src="${img('hand')}" alt="" class="a"><img src="${img('dipped')}" alt="" class="b"></div></div><svg class="lip" viewBox="-24 0 48 18" aria-hidden="true"><defs><clipPath id="lk"><path clip-rule="evenodd" d="M-24-4H24V20H-24ZM-17.60 5.00L-17.59 5.17 -17.55 5.34 -17.48 5.52 -17.38 5.71 -17.26 5.91 -17.11 6.11 -16.94 6.30 -16.74 6.50 -16.51 6.73 -16.26 7.03 -15.98 7.39 -15.68 7.71 -15.36 7.87 -15.01 7.93 -14.63 8.11 -14.24 8.34 -13.82 8.39 -13.38 8.47 -12.92 8.90 -12.45 9.17 -11.95 9.04 -11.43 9.06 -10.90 8.83 -10.35 8.36 -9.78 8.62 -9.20 8.79 -8.60 9.02 -7.99 9.44 -7.37 9.09 -6.74 9.37 -6.09 9.60 -5.44 10.22 -4.78 10.91 -4.11 10.69 -3.43 10.70 -2.75 10.07 -2.07 10.40 -1.38 10.27 -0.69 10.22 -0.00 9.60 0.69 9.06 1.38 9.24 2.07 9.44 2.75 10.14 3.43 9.83 4.11 10.04 4.78 9.86 5.44 10.41 6.09 10.73 6.74 10.52 7.37 10.30 7.99 9.44 8.60 9.37 9.20 9.20 9.78 9.05 10.35 9.09 10.90 8.48 11.43 8.16 11.95 8.13 12.45 7.94 12.92 8.13 13.38 8.44 13.82 8.34 14.24 8.14 14.63 8.08 15.01 7.92 15.36 7.61 15.68 7.36 15.98 7.25 16.26 7.18 16.51 7.04 16.74 6.83 16.94 6.60 17.11 6.36 17.26 6.14 17.38 5.92 17.48 5.69 17.55 5.47 17.59 5.23 17.60 5.00V-4H-17.6Z"/></clipPath><filter id="lb" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="1.1"/></filter><filter id="lc" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation=".28"/></filter></defs><g clip-path="url(#lk)" fill="none"><ellipse cx="0" cy="6.6" rx="18.6" ry="6.6" fill="#8a7f5e" opacity=".5" filter="url(#lb)"/><path d="M-17.60 5.00L-17.59 5.17 -17.55 5.34 -17.48 5.52 -17.38 5.71 -17.26 5.91 -17.11 6.11 -16.94 6.30 -16.74 6.50 -16.51 6.73 -16.26 7.03 -15.98 7.39 -15.68 7.71 -15.36 7.87 -15.01 7.93 -14.63 8.11 -14.24 8.34 -13.82 8.39 -13.38 8.47 -12.92 8.90 -12.45 9.17 -11.95 9.04 -11.43 9.06 -10.90 8.83 -10.35 8.36 -9.78 8.62 -9.20 8.79 -8.60 9.02 -7.99 9.44 -7.37 9.09 -6.74 9.37 -6.09 9.60 -5.44 10.22 -4.78 10.91 -4.11 10.69 -3.43 10.70 -2.75 10.07 -2.07 10.40 -1.38 10.27 -0.69 10.22 -0.00 9.60 0.69 9.06 1.38 9.24 2.07 9.44 2.75 10.14 3.43 9.83 4.11 10.04 4.78 9.86 5.44 10.41 6.09 10.73 6.74 10.52 7.37 10.30 7.99 9.44 8.60 9.37 9.20 9.20 9.78 9.05 10.35 9.09 10.90 8.48 11.43 8.16 11.95 8.13 12.45 7.94 12.92 8.13 13.38 8.44 13.82 8.34 14.24 8.14 14.63 8.08 15.01 7.92 15.36 7.61 15.68 7.36 15.98 7.25 16.26 7.18 16.51 7.04 16.74 6.83 16.94 6.60 17.11 6.36 17.26 6.14 17.38 5.92 17.48 5.69 17.55 5.47 17.59 5.23 17.60 5.00" stroke="#e4ded0" stroke-width="3" filter="url(#lc)"/><path d="M-17.60 5.00L-17.59 5.17 -17.55 5.34 -17.48 5.52 -17.38 5.71 -17.26 5.91 -17.11 6.11 -16.94 6.30 -16.74 6.50 -16.51 6.73 -16.26 7.03 -15.98 7.39 -15.68 7.71 -15.36 7.87 -15.01 7.93 -14.63 8.11 -14.24 8.34 -13.82 8.39 -13.38 8.47 -12.92 8.90 -12.45 9.17 -11.95 9.04 -11.43 9.06 -10.90 8.83 -10.35 8.36 -9.78 8.62 -9.20 8.79 -8.60 9.02 -7.99 9.44 -7.37 9.09 -6.74 9.37 -6.09 9.60 -5.44 10.22 -4.78 10.91 -4.11 10.69 -3.43 10.70 -2.75 10.07 -2.07 10.40 -1.38 10.27 -0.69 10.22 -0.00 9.60 0.69 9.06 1.38 9.24 2.07 9.44 2.75 10.14 3.43 9.83 4.11 10.04 4.78 9.86 5.44 10.41 6.09 10.73 6.74 10.52 7.37 10.30 7.99 9.44 8.60 9.37 9.20 9.20 9.78 9.05 10.35 9.09 10.90 8.48 11.43 8.16 11.95 8.13 12.45 7.94 12.92 8.13 13.38 8.44 13.82 8.34 14.24 8.14 14.63 8.08 15.01 7.92 15.36 7.61 15.68 7.36 15.98 7.25 16.26 7.18 16.51 7.04 16.74 6.83 16.94 6.60 17.11 6.36 17.26 6.14 17.38 5.92 17.48 5.69 17.55 5.47 17.59 5.23 17.60 5.00" transform="translate(0 .75)" stroke="#fffdf6" stroke-width=".7" filter="url(#lc)"/></g></svg><i class="drop"></i><i class="drop d2"></i></div>
    <p class="hint">${c.t('scroll')}<i></i></p>
    <svg class="flood" viewBox="0 0 1440 1300" preserveAspectRatio="none" aria-hidden="true"><path fill="var(--flood)" d="M0 120C120 40 230 40 330 110S520 210 640 130 850 10 980 80s200 120 290 70 130-60 170-50V1300H0Z"/></svg>
  </div></div>`,
  run(el, c) {
    const dip = $(el, '.dip'), rig = $(el, '.rig'), arm = $(el, '.arm'), b = $(el, '.b'), says = $$(el, '.say'), flood = $(el, '.flood'), hint = $(el, '.hint'), lip = $(el, '.lip'), rings = $$(el, '.ring'), drops = $$(el, '.drop'), cup = $(el, '.cup'), copy = $(el, '.copy');
    let last = -1;
    c.tick(() => {
      const p = progress(dip); if (Math.abs(p - last) < .0004) return; last = p;
      const down = ease(span(p, .1, .4)), up = ease(span(p, .46, .68)), depth = down - up;     // 0 = above, 1 = fully dunked
      arm.style.transform = `translate3d(0,${-16 + depth * 47.5 - 5 * up}%,0) rotate(${(1 - down) * -5 + up * 4}deg)`;
      b.style.opacity = p > .42 ? 1 : 0;
      const wet = span(depth, .5, .62);
      lip.style.opacity = wet; lip.style.transform = `translateX(-50%) scale(${.42 + .58 * span(depth, .5, .95)})`;
      rings.forEach((r, i) => { const q = clamp(span(p, .27 + i * .05, .46 + i * .05)); r.style.opacity = q > 0 && q < 1 ? (1 - q) * .55 : 0; r.style.transform = `translate(-50%,-50%) scale(${.35 + q * .75})`; });
      drops.forEach((d, i) => { const q = span(p, .62 + i * .05, .7 + i * .05); d.style.opacity = q > 0 && q < 1 ? 1 : 0; d.style.setProperty('--q', q * q); });
      cup.style.transform = `scale(${1 + .03 * depth})`;
      const n = p < .24 ? 1 : p < .52 ? 2 : 3; says.forEach(s => s.classList.toggle('on', +s.dataset.n === n));
      hint.style.opacity = 1 - span(p, .02, .08);
      copy.classList.toggle('bye', p > .8); const nx = c.sec.nextElementSibling, st = dip.firstElementChild.getBoundingClientRect(); flood.style.transform = `translate3d(0,${nx ? nx.getBoundingClientRect().top - st.top - st.height * .205 : st.height}px,0)`;
    });
  } };
P['dip-switch'] = { name: 'Dip picker', v: 1, what: 'Three columns of sauce. The open one dunks a wing when you pick it.', fields: [['dips', 'relation (many)']],
  html: c => `<div class="dipsw"><div class="wrap"><h2>${c.t('dipPick')}</h2></div><div class="cols">${D.map((d, i) => `<button type="button" class="col ${i ? '' : 'on'}" aria-expanded="${!i}" style="--c:${d.bg};--ci:${d.ink};--tint:${d.tint}"><span class="nm">${c.L(d.n)}</span><span class="ds">${c.L(d.d)}</span><span class="pot"><span class="cupw"><img src="${img('cup')}" alt=""><i></i><span class="wgw"><img class="wg" src="${img('w-plain')}" alt=""></span></span></span></button>`).join('')}</div></div>`,
  run(el, c) { const cs = $$(el, '.col'); cs.forEach(b => c.on(b, 'click', () => { cs.forEach(x => { const o = x === b; x.classList.toggle('on', o); x.setAttribute('aria-expanded', o); x.classList.remove('dunk'); }); void b.offsetWidth; b.classList.add('dunk'); })); } };
P['dip-rail'] = { name: 'Menu rail', v: 1, what: 'Product cut-outs sitting in a line of ranch. They dunk on hover. Swipes on phones.', fields: [['heading', 'string'], ['products', 'relation (many)']],
  html: c => `<div class="rail"><div class="wrap head"><h2>${c.t('railH')}</h2>${c.arrows()}</div><ul class="snap" tabindex="0" aria-label="${c.t('railH')}">${PR.map(p => `<li><a href="#" data-stub><span class="im"><img src="${img(p.img)}" alt="" loading="lazy"></span><b>${c.L(p.n)}</b><span>${c.L(p.d)}</span><small>${c.t('serves')} <bdi dir="ltr">${p.serves}</bdi></small></a></li>`).join('')}</ul></div>`,
  run(el, c) { c.snap(el); } };

/* ---------- 2. Heat Check ---------- */
P['heat-hero'] = { name: 'Heat dial', v: 2, what: 'Slide from no heat to Atomic. The flavour name gets heavier as the wing gets hotter.', fields: [['heading', 'string'], ['flavours', 'relation (many), sorted by heat']],
  html: c => { const i = uid(); return `<div class="heat"><h1>${c.t('heatH')}</h1><div class="mid"><p class="big" aria-live="polite"></p><div class="show"><img alt=""></div></div><div class="info"><p class="d"></p><div class="meta"></div>${btn(c.t('orderF'))}</div><div class="dial"><label class="vh" for="${i}">${c.t('heatH')}</label><input id="${i}" type="range" min="0" max="${F.length - 1}" step="1" value="2"><div class="ends"><span>${c.t('noheat')}</span><span>${c.t('allheat')}</span></div></div></div>`; },
  run(el, c) {
    const box = $(el, '.heat'), big = $(el, '.big'), show = $(el, '.show'), r = $(el, 'input'); let cur = -1;
    F.forEach(f => { new Image().src = wing(f); });
    const size = () => fit(big, box.clientWidth * .92, innerHeight * .36);
    const set = (n, dir) => {
      n = clamp(n, 0, F.length - 1); if (n === cur) return; const f = F[n], old = show.lastElementChild; r.value = n;
      box.style.setProperty('--fb', f.bg); box.style.setProperty('--fi', f.ink); box.style.setProperty('--h', f.heat); c.sec.style.setProperty('--fi', f.ink); c.root.style.setProperty('--navink', f.ink);
      big.textContent = c.L(f.n); big.style.fontWeight = [300, 500, 700, 800, 900, 900][f.heat]; size();
      $(el, '.d').textContent = c.L(f.d); $(el, '.meta').innerHTML = `<span>${c.t(f.wet ? 'sauced' : 'seasoned')}</span>${flames(f.heat, `${c.t('heatL')} ${f.heat} ${c.t('of5')}`)}<b>${c.L(T.heatW[f.heat])}</b>`;
      r.setAttribute('aria-valuetext', c.L(f.n));
      const im = new Image(); im.src = wing(f); im.alt = c.L(f.n); const s = dir || (n > cur ? 1 : -1);
      if (cur < 0 || calm) { show.replaceChildren(im); } else { im.style.setProperty('--s', s); im.className = 'in'; show.append(im); if (old) { old.style.setProperty('--s', s); old.className = 'out'; setTimeout(() => old.remove(), 420); } }
      cur = n;
    };
    set(2); c.on(r, 'input', () => set(+r.value)); c.on(window, 'resize', size); document.fonts && document.fonts.ready.then(size);
    let x0 = null, n0; c.on(show, 'pointerdown', e => { x0 = e.clientX; n0 = cur; show.setPointerCapture(e.pointerId); }); const rtl = c.m.dir === 'rtl' ? -1 : 1;
    c.on(show, 'pointermove', e => { if (x0 !== null) set(n0 - Math.round((e.clientX - x0) * rtl / 90)); }); ['pointerup', 'pointercancel'].forEach(v => c.on(show, v, () => { x0 = null; }));
  } };
P['heat-find'] = { name: 'Flavour finder', v: 2, what: 'Three taps narrow eleven wings to one. Always gives an answer, never an empty state.', fields: [['heading', 'string'], ['flavours', 'relation (many) with taste, style, heat']],
  html: c => { const n = uid(); return `<div class="finder wrap"><div class="qs"><h2>${c.t('findH')}</h2>${seg(n + 'a', [['sweet', c.t('sweet')], ['savoury', c.t('savoury')], ['zesty', c.t('zesty')]], 'sweet', c.t('qTaste'))}${seg(n + 'b', [['1', c.t('sauced')], ['0', c.t('seasoned')]], '1', c.t('qStyle'))}${seg(n + 'c', [['0', c.t('mild')], ['3', c.t('some')], ['5', c.t('all')]], '3', c.t('qHeat'))}<p class="ans" aria-live="polite"></p>${btn(c.t('orderF'))}</div><div class="grid" aria-hidden="true">${F.map((f, i) => `<div class="g" style="--fb:${f.bg};--fi:${f.ink}"><img src="${wing(f)}" alt="" loading="lazy"><span><i></i>${c.L(f.n)}</span></div>`).join('')}</div></div>`; },
  run(el, c) {
    const gs = $$(el, '.g'); const go = () => { const [a, b, h] = $$(el, 'input:checked').map(x => x.value);
      const sc = F.map(f => (f.taste === a ? 3 : 0) + (+b === f.wet ? 2 : 0) - Math.abs(f.heat - h) * .9), top = Math.max(...sc), k = sc.indexOf(top);
      gs.forEach((g, i) => { g.classList.toggle('win', i === k); g.classList.toggle('dim', sc[i] < top - 2.2); });
      $(el, '.ans').innerHTML = `${c.t('yours')} <b>${c.L(F[k].n)}</b>`; };
    $$(el, 'input').forEach(i => c.on(i, 'change', go)); go();
  } };
P['heat-duel'] = { name: 'Split the box', v: 2, what: 'Drag the line between two flavours. The order updates with how many wings each side gets.', fields: [['heading', 'string'], ['box_size', 'integer'], ['default_flavours', 'relation (2)']],
  html: c => { const s = (id, k, v) => `<label class="pick ${id}"><span class="vh">${c.t(k)}</span><select>${F.map((f, i) => `<option value="${i}" ${i === v ? 'selected' : ''}>${c.L(f.n)}</option>`).join('')}</select></label>`; const i = uid();
    return `<div class="duel"><div class="half a"><img alt=""></div><div class="half b"><img alt=""></div><div class="top"><h2>${c.t('duelH')}</h2><p>${c.t('duelS')}</p></div>${s('pa', 'sideA', 2)}${s('pb', 'sideB', 10)}<b class="na"></b><b class="nb"></b><i class="line"></i><label class="vh" for="${i}">${c.t('split')}</label><input id="${i}" type="range" min="1" max="9" step="1" value="5">${btn(c.t('addBox'))}</div>`; },
  run(el, c) {
    const d = $(el, '.duel'), r = $(el, 'input'), [sa, sb] = $$(el, 'select'), [ia, ib] = $$(el, '.half img');
    const go = () => { const a = F[sa.value], b = F[sb.value], v = +r.value; d.style.setProperty('--cut', v * 10 + '%'); d.style.setProperty('--ca', a.bg); d.style.setProperty('--cb', b.bg); d.style.setProperty('--ia', a.ink); d.style.setProperty('--ib', b.ink); d.style.setProperty('--sa', .7 + v * .06); d.style.setProperty('--sb', .7 + (10 - v) * .06); if (!ia.src.endsWith(wing(a))) ia.src = wing(a); if (!ib.src.endsWith(wing(b))) ib.src = wing(b); $(el, '.na').textContent = v; $(el, '.nb').textContent = 10 - v; r.setAttribute('aria-valuetext', `${v} ${c.L(a.n)}, ${10 - v} ${c.L(b.n)}`); };
    [r, sa, sb].forEach(x => c.on(x, 'input', go)); go();
  } };

/* ---------- 3. Crew Table ---------- */
P['crew-hero'] = { name: 'Wing calculator tray', v: 3, what: 'The Wing Calculator as the hero. Change the crew or the hunger and wings land on the tray.', fields: [['heading', 'string'], ['wings_per_person', 'component: snacky, hungry, starving']],
  html: c => { const n = uid(); return `<div class="crew"><div class="ticket"><h1>${c.t('crewH')}</h1><fieldset class="step"><legend>${c.t('crewN')}</legend><div><button type="button" data-d="-1" aria-label="${c.t('fewer')}">−</button><output aria-live="polite">7</output><button type="button" data-d="1" aria-label="${c.t('more')}">+</button></div></fieldset>${seg(n, [['4', c.t('snacky')], ['7', c.t('hungry')], ['10', c.t('starving')]], '7', c.t('crewHu'))}<p class="tot" aria-live="polite"><b></b> ${c.t('wings')}</p>${btn(c.t('crewOrder'))}</div><div class="tray" aria-hidden="true"><div class="liner"></div>${LOGO}</div></div>`; },
  run(el, c) {
    const tray = $(el, '.liner'), out = $(el, 'output'), tot = $(el, '.tot b'); let n = 7; const list = [];
    const rnd = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
    const go = () => { const per = +$(el, '.seg input:checked').value, want = n * per; out.textContent = n; tot.textContent = want; c.root.dispatchEvent(new CustomEvent('crew', { detail: n })); const vis = Math.min(want, 84);
      while (list.length > vis) { const w = list.pop(); w.classList.add('gone'); setTimeout(() => w.remove(), 260); }
      const box = tray.getBoundingClientRect(), start = list.length, s = clamp(Math.sqrt(1.75 / vis), .15, .36);
      while (list.length < vis) { const i = list.length, w = new Image(); w.src = wing(F[Math.floor(rnd(i) * F.length)]); w.alt = ''; w.style.animationDelay = (i - start) * (vis > 40 ? 9 : 26) + 'ms'; w.dataset.i = i; tray.append(w); list.push(w); }
      const ar = box.width / box.height, cols = Math.max(2, Math.round(Math.sqrt(vis * ar))), rows = Math.ceil(vis / cols);
      const ww = s * Math.min(box.width, box.height * 1.25), hx = ww * 46 / box.width, hy = ww * 46 / box.height; list.forEach((w, i) => { const cx = (i % cols + .5) / cols, cy = (Math.floor(i / cols) + .5) / rows, k = .32 / Math.max(cols, 3); w.style.left = (hx + (100 - 2 * hx) * clamp(cx + (rnd(i + 3) - .5) * k * 2)) + '%'; w.style.top = (hy + (100 - 2 * hy) * clamp(cy + (rnd(i + 9) - .5) * k * 2.4)) + '%'; w.style.width = ww + 'px'; w.style.setProperty('--r', rnd(i + 21) * 360 + 'deg'); }); };
    $$(el, '[data-d]').forEach(b => c.on(b, 'click', () => { n = clamp(n + +b.dataset.d, 1, 12); go(); })); $$(el, '.seg input').forEach(i => c.on(i, 'change', go)); c.on(window, 'resize', go); requestAnimationFrame(go);
  } };
P['crew-seats'] = { name: 'Everybody picks', v: 3, what: 'A group order round one table. Each tap changes a seat. It warns you when the box cannot take another flavour.', fields: [['heading', 'string'], ['max_flavours', 'integer'], ['seats', 'integer']],
  html: c => `<div class="seats"><div class="wrap two"><div class="txt"><h2>${c.t('seatH')}</h2><p>${c.t('seatS')}</p><ul class="sum"></ul><p class="note" aria-live="polite"></p>${btn(c.t('order'))}</div><div class="round"><div class="top"></div>${Array.from({ length: 8 }, (_, i) => `<button type="button" style="--a:${i * 45}deg"><img alt=""><span class="vh"></span></button>`).join('')}</div></div></div>`,
  run(el, c) {
    const bs = $$(el, '.round button'), pick = [2, 2, 3, 6, 2, 3, 9, 6]; let seats = 8; const sit = n => { seats = clamp(n, 1, 8); bs.forEach((b, i) => { b.hidden = i >= seats; b.style.setProperty('--a', i * 360 / seats + 'deg'); }); go(); };
    const go = () => { bs.forEach((b, i) => { const f = F[pick[i]]; const im = $(b, 'img'); if (!im.src.endsWith(wing(f))) im.src = wing(f); b.style.setProperty('--fb', f.bg); $(b, 'span').textContent = `${c.t('seat')} ${i + 1}: ${c.L(f.n)}`; });
      const m = new Map(); pick.slice(0, seats).forEach(p => m.set(p, (m.get(p) || 0) + 1)); $(el, '.sum').innerHTML = [...m].sort((a, b) => b[1] - a[1]).map(([p, n]) => `<li style="--fb:${F[p].bg};--fi:${F[p].ink}"><b>${n}</b><i></i>${c.L(F[p].n)}</li>`).join(''); const ok = m.size <= 4; const nt = $(el, '.note'); nt.textContent = c.t(ok ? 'seatOk' : 'seatNo'); nt.classList.toggle('no', !ok); };
    bs.forEach((b, i) => c.on(b, 'click', () => { pick[i] = (pick[i] + 1) % F.length; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); go(); })); sit(8); c.on(c.root, 'crew', e => sit(e.detail));
  } };
P['crew-packs'] = { name: 'Packs to scale', v: 3, what: 'Bundles drawn to scale, so the right size is obvious before anyone reads a word.', fields: [['heading', 'string'], ['products', 'relation (many) with serves']],
  html: c => `<div class="packs"><div class="wrap"><h2>${c.t('packH')}</h2></div><ul>${[0, 3, 4, 5].map((k, i) => { const p = PR[k]; return `<li style="--w:${[13, 22, 28, 30][i]}"><a href="#" data-stub><img src="${img(p.img)}" alt="" loading="lazy"><span class="n"><bdi dir="ltr">${p.serves}</bdi> <small>${c.t('people')}</small></span><b>${c.L(p.n)}</b><span class="d">${c.L(p.d)}</span></a></li>`; }).join('')}</ul></div>` };

/* ---------- 4. The Wall ---------- */
const poster = (c, i) => [
  `<div class="po ph" style="background-image:url(${img('flash')})"><b class="btm">${c.t('p1')}</b></div>`,
  `<div class="po" style="--pb:#00813F;--pi:#fff"><b class="xl">${c.t('p2')}</b><img src="${img('w-atomic')}" alt=""></div>`,
  `<div class="po rep" style="--pb:#006938;--pi:#fff">${Array(7).fill(`<b>${c.t('p3')}</b>`).join('')}</div>`,
  `<div class="po ph" style="background-image:url(${img('table')})"><b class="topp">${c.t('p4')}</b></div>`,
  `<div class="po" style="--pb:#000;--pi:#fff"><b class="xl">${c.t('p5')}</b><img src="${img('w-hickory-bbq')}" alt=""></div>`][i];
P['wall-hero'] = { name: 'Poster stack', v: 4, what: 'A pile of fly posters you can grab and throw. Local teams add their own campaign posters.', fields: [['heading', 'string'], ['posters', 'component, repeatable (image, line, colours)']],
  html: c => `<div class="wall"><div class="tx"><h1>${c.t('wallH')}</h1><p>${c.t('wallS')}</p><div class="acts">${btn(c.t('order'))}<button type="button" class="btn line nx">${c.t('nextP')}</button></div></div><div class="stack">${[4, 3, 2, 1, 0].map(i => `<div class="pw">${poster(c, i)}</div>`).join('')}</div></div>`,
  run(el, c) {
    const st = $(el, '.stack'); let g = null; const tilt = [-3, 2.5, -1.5, 4, -5];
    const lay = () => [...st.children].reverse().forEach((p, i) => { p.style.transition = ''; p.style.zIndex = 9 - i; p.style.transform = `translate(${i * 3 - 4}%,${i * -1.6}%) rotate(${tilt[i]}deg)`; p.style.opacity = 1; });
    const toss = (p, x, y) => { p.style.transform = `translate(${x}px,${y}px) rotate(${x > 0 ? 28 : -28}deg)`; p.style.opacity = 0; setTimeout(() => { p.style.transition = 'none'; st.prepend(p); lay(); }, calm ? 0 : 320); };
    c.on(st, 'pointerdown', e => { const p = st.lastElementChild; if (!p.contains(e.target)) return; g = { p, x: e.clientX, y: e.clientY }; p.style.transition = 'none'; st.setPointerCapture(e.pointerId); });
    c.on(st, 'pointermove', e => { if (g) g.p.style.transform = `translate(${e.clientX - g.x}px,${e.clientY - g.y}px) rotate(${(e.clientX - g.x) / 18}deg) scale(1.03)`; });
    const end = e => { if (!g) return; const x = e.clientX - g.x, y = e.clientY - g.y, p = g.p; g = null; p.style.transition = ''; Math.hypot(x, y) > 90 ? toss(p, x * 3.2, y * 3.2) : lay(); };
    c.on(st, 'pointerup', end); c.on(st, 'pointercancel', () => { g = null; lay(); }); c.on($(el, '.nx'), 'click', () => toss(st.lastElementChild, (c.m.dir === 'rtl' ? -1 : 1) * 700, -60)); lay();
  } };
P['wall-type'] = { name: 'Loud list', v: 4, what: 'The flavour menu as one huge list. The wing follows the cursor on desktop and tracks the scroll on phones.', fields: [['heading', 'string'], ['flavours', 'relation (many)']],
  html: c => `<div class="loud"><h2 class="vh">${c.t('typeH')}</h2><ul>${F.map((f, i) => `<li><a href="#" data-stub style="--fb:${f.bg};--fi:${f.ink}" data-i="${i}"><span>${c.L(f.n)}</span></a></li>`).join('')}</ul><img class="fly" alt=""></div>`,
  run(el, c) {
    const box = $(el, '.loud'), as = $$(el, 'a'), fly = $(el, '.fly'), touch = matchMedia('(hover: none)').matches; let k = -1, x = 0, y = 0, tx = 0, ty = 0;
    const set = i => { if (i === k) return; k = i; as.forEach((a, n) => a.classList.toggle('on', n === i)); if (i >= 0) { fly.src = wing(F[i]); fly.classList.add('on'); fly.style.setProperty('--sp', (i % 2 ? 1 : -1) * 14 + 'deg'); } else fly.classList.remove('on'); };
    as.forEach((a, i) => { c.on(a, 'pointerenter', e => { if (e.pointerType === 'mouse') set(i); }); c.on(a, 'focus', () => { set(i); const r = a.getBoundingClientRect(), b = box.getBoundingClientRect(); tx = b.width * .7; ty = r.top - b.top + r.height / 2; }); });
    c.on(box, 'pointermove', e => { const b = box.getBoundingClientRect(); tx = e.clientX - b.left; ty = e.clientY - b.top; }); if (!touch && innerWidth >= 760) requestAnimationFrame(() => { const r = as[2].getBoundingClientRect(), b = box.getBoundingClientRect(); x = tx = b.width * (c.m.dir === 'rtl' ? .24 : .76); y = ty = r.top - b.top + r.height / 2; set(2); });
    c.tick(() => { if (touch || innerWidth < 760) { const mid = innerHeight * .55; let best = -1, bd = 1e9; as.forEach((a, i) => { const r = a.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = i; } }); const b = box.getBoundingClientRect(); if (bd < 90) { set(best); tx = b.width * (c.m.dir === 'rtl' ? .2 : .8); ty = mid - b.top; } }
      x += (tx - x) * (calm ? 1 : .16); y += (ty - y) * (calm ? 1 : .16); fly.style.translate = `${x}px ${y}px`; });
  } };
P['wall-reel'] = { name: 'Contact sheet', v: 4, what: 'Local photography in one swipeable strip. Mixed widths, no captions needed.', fields: [['heading', 'string'], ['photos', 'media (multiple)']],
  html: c => `<div class="reel"><div class="wrap head"><h2>${c.t('reelH')}</h2>${c.arrows()}</div><ul class="snap" tabindex="0" aria-label="${c.t('reelH')}">${[['flash', 1.1], ['spread', 1.1], ['burger', 1.75], ['table', 1.1], ['sauced', 1.75], ['pile', 1.1], ['trays', 1.75]].map(([n, r]) => `<li style="--ar:${r}"><img src="${img(n)}" alt="" loading="lazy"></li>`).join('')}</ul></div>`,
  run(el, c) { c.snap(el); } };

/* ---------- 5. Order First ---------- */
const nowIn = h => { const [a, b] = h.split('–').map(Number), n = new Date().getHours(); return n >= a && n < b; };
P['ord-hero'] = { name: 'Store finder hero', v: 5, what: 'Search, store list and map on the first screen. Shows which stores are open right now.', fields: [['heading', 'string'], ['stores', 'relation (many)'], ['fulfilment', 'enumeration (multiple)']],
  html: c => { const i = uid(), n = uid(), own = c.m.ordering === 'own'; return `<div class="ord"><div class="pane"><h1>${c.t('ordH')}</h1>${own ? seg(n, [['c', c.t('collect')], ['d', c.t('delivery')]], 'c', '').replace('<legend></legend>', `<legend class="vh">${c.t('order')}</legend>`) : ''}<label class="vh" for="${i}">${c.t('ordQ')}</label><input id="${i}" type="search" placeholder="${c.t('ordQ')}" autocomplete="off"><ul class="stores">${c.m.stores.map((s, k) => `<li><button type="button" data-k="${k}"><b>${s[0]}</b><span>${s[1]}</span><em class="${nowIn(s[2]) ? 'yes' : ''}">${c.t(nowIn(s[2]) ? 'open' : 'closed')}</em><small>${c.t('hours')} <bdi dir="ltr">${s[2]}</bdi></small></button></li>`).join('')}</ul><p class="none" hidden>${c.t('none')}</p><a class="btn go" href="#" data-stub></a></div>
    <div class="map" dir="ltr"><svg viewBox="0 0 800 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="800" height="800" fill="var(--map)"/><path d="M-20 560C120 500 180 640 330 600S560 470 830 540V640C600 560 470 700 330 700S120 610-20 660Z" fill="var(--water)"/><path d="M520 90h170v120H520zM90 230h120v90H90zM610 660h130v90H610z" fill="var(--park)"/><g fill="none" stroke="var(--road)" stroke-width="9"><path d="M-20 180 820 90M-20 400 820 330M120-20 200 820M420-20 370 820M640-20 700 820M-20 40 500 820M820 200 240 820"/></g><g fill="none" stroke="var(--road)" stroke-width="4"><path d="M-20 290 820 210M-20 490 820 430M270-20 290 820M530-20 540 820M-20 740 820 760M0 120 300 0M560 820 820 560"/></g></svg>${c.m.stores.map((s, k) => `<button type="button" class="pin" data-k="${k}" style="left:${s[3]}%;top:${s[4]}%" aria-label="${s[0]}, ${s[1]}"><i></i><b dir="auto">${s[0]}</b></button>`).join('')}<small dir="auto">${c.t('sampleS')}</small></div></div>`; },
  run(el, c) {
    const it = $$(el, '[data-k]'), q = $(el, 'input[type=search]'), go = $(el, '.go'), map = $(el, '.map'); let k = 0;
    const set = n => { k = n; it.forEach(b => { const o = +b.dataset.k === n; b.classList.toggle('on', o); b.setAttribute('aria-pressed', o); }); go.textContent = `${c.t('startAt')} ${c.m.stores[n][0]}`; const s = c.m.stores[n]; map.style.setProperty('--px', (50 - s[3]) * .35 + '%'); map.style.setProperty('--py', (50 - s[4]) * .35 + '%'); };
    it.forEach(b => c.on(b, 'click', () => set(+b.dataset.k)));
    c.on(q, 'input', () => { const v = q.value.trim().toLowerCase(); let f = -1; c.m.stores.forEach((s, n) => { const hit = !v || (s[0] + ' ' + s[1]).toLowerCase().includes(v); it.filter(b => +b.dataset.k === n).forEach(b => { (b.closest('li') || b).hidden = !hit; }); if (hit && f < 0) f = n; }); $(el, '.none').hidden = f >= 0; go.hidden = f < 0; if (f >= 0) set(f); }); set(0);
  } };
P['ord-build'] = { name: 'Box builder', v: 5, what: 'Pieces, flavours, dip. The box fills as you choose, so mistakes are visible before checkout.', fields: [['sizes', 'json'], ['flavours', 'relation (many)'], ['dips', 'relation (many)'], ['max_flavours', 'integer']],
  html: c => { const n = uid(); return `<div class="bld wrap"><div class="vis" aria-hidden="true"><div class="heap"></div><img class="box" src="${img('p-wings')}" alt=""><div class="pot"><img src="${img('cup')}" alt=""><i></i></div></div><div class="form"><h2>${c.t('bldH')}</h2>${seg(n + 's', [['8', '8'], ['10', '10'], ['12', '12']], '10', c.t('size'))}<fieldset class="chips"><legend>${c.t('upto2')}</legend><div>${F.map((f, i) => `<label style="--fb:${f.bg};--fi:${f.ink}"><input type="checkbox" value="${i}" ${i === 2 || i === 6 ? 'checked' : ''}><span><i></i>${c.L(f.n)}</span></label>`).join('')}</div></fieldset>${seg(n + 'd', D.map((d, i) => ['' + i, c.L(d.n)]), '0', c.t('dipL'))}<p class="line" aria-live="polite"></p><button type="button" class="btn add">${c.t('addO')}</button><small>${c.t('priceN')}</small></div></div>`; },
  run(el, c) {
    const heap = $(el, '.heap'), order = [2, 6]; const add = $(el, '.add');
    const go = () => { const [s, d] = $$(el, '.seg input:checked').map(x => +x.value); $$(el, '.chips input').forEach(i => { i.checked = order.includes(+i.value); });
      const list = Array.from({ length: s }, (_, i) => F[order[i * order.length / s | 0]]); const row = Math.ceil(s / 2);
      heap.innerHTML = list.map((f, i) => { const back = i % 2, k = Math.floor(i / 2); return `<img src="${wing(f)}" alt="" style="left:${10 + (k + (back ? .5 : 0)) * (80 / row)}%;bottom:${back ? 34 : 4}%;--r:${(i * 47 % 50) - 60}deg;z-index:${back ? 1 : 2}">`; }).join('');
      $(el, '.pot').style.setProperty('--tint', D[d].tint); $(el, '.line').textContent = `${s} ${c.t('wings')}: ${order.map(o => c.L(F[o].n)).join(' + ')}. ${c.L(D[d].n)}.`; add.textContent = c.t('addO'); add.classList.remove('done'); };
    $$(el, '.chips input').forEach(i => c.on(i, 'change', () => { const v = +i.value, at = order.indexOf(v); if (at >= 0) { if (order.length > 1) order.splice(at, 1); } else { order.push(v); if (order.length > 2) order.shift(); } go(); }));
    $$(el, '.seg input').forEach(i => c.on(i, 'change', go)); c.on(add, 'click', () => { add.textContent = c.t('added'); add.classList.add('done'); }); go();
  } };
P['ord-ways'] = { name: 'Ordering channels', v: 5, what: 'One switch in the CMS: own ordering, delivery apps, or both. Built for markets that launch before their own checkout is ready.', fields: [['mode', 'enumeration: own, partners, both'], ['partners', 'component, repeatable (name, url, logo)']],
  html: c => { const own = c.m.ordering === 'own', ps = c.m.partners || ['Uber Eats', 'Deliveroo', 'Just Eat']; return `<div class="ways"><div class="wrap"><h2>${c.t('chH')}</h2><div class="pr ${own ? '' : 'solo'}">${own ? `<div class="own"><h3>${c.t('chOwn')}</h3><p>${c.t('chOwnS')}</p><div class="acts">${btn(c.t('collect'))}${btn(c.t('delivery'), 'line')}</div></div>` : ''}<div class="apps"><h3>${c.t('chPar')}</h3><p>${c.t('chParS')}</p><ul>${ps.map(p => `<li><a href="#" data-stub><bdi>${p}</bdi><span>${c.t('openApp')}</span></a></li>`).join('')}</ul></div></div></div></div>`; } };

/* ---------- 6. Opening Night ---------- */
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
P['open-hero'] = { name: 'Departures board', v: 6, what: 'A split-flap board of cities with a live countdown and an email list. The page a market runs before it has a single store.', fields: [['heading', 'string'], ['cities', 'component, repeatable (name, status)'], ['opens_at', 'datetime'], ['signup_list', 'string']],
  html: c => { const i = uid(); return `<div class="opn"><h1>${c.t('openH')}</h1><div class="board" role="table" aria-label="${c.t('openH')}">${c.m.board.map((b, r) => `<div role="row" class="r"><span role="cell" class="fl" data-n="9" aria-label="${b}" data-s="${b}"></span><span role="cell" class="fl st" data-n="13" aria-label="${c.L(T.st[r])}" data-s="${c.L(T.st[r])}"></span></div>`).join('')}</div><div class="low"><div class="cd" role="timer" aria-label="${c.t('openH')}">${['days', 'hrs', 'min', 'sec'].map(k => `<div><b dir="ltr" data-u="${k}"></b><span>${c.t(k)}</span></div>`).join('')}</div><form novalidate><label for="${i}">${c.t('email')}</label><div><input id="${i}" type="email" autocomplete="email" dir="ltr"><button class="btn">${c.t('join')}</button></div><p class="msg" aria-live="polite"></p></form></div></div>`; },
  run(el, c) {
    const rtl = c.m.dir === 'rtl';
    $$(el, '.fl').forEach((f, fi) => { const s = f.dataset.s.toUpperCase();
      if (rtl) { f.innerHTML = `<i class="w">${f.dataset.s}</i>`; f.classList.add('whole'); if (!calm) f.firstChild.animate([{ transform: 'rotateX(-90deg)' }, { transform: 'none' }], { duration: 420, delay: fi * 110, fill: 'backwards' }); return; }
      const n = Math.max(+f.dataset.n, s.length); f.innerHTML = Array.from({ length: n }, (_, i) => `<i>${calm ? s[i] || '' : ''}</i>`).join(''); if (calm) return;
      [...f.children].forEach((t, i) => { const goal = s[i] || '', turns = goal && goal !== ' ' ? 5 + (i * 3 + fi * 4) % 9 : 0; let k = 0; const step = () => { if (!t.isConnected) return; t.textContent = k >= turns ? goal : ABC[(k * 7 + i * 5 + fi) % ABC.length]; t.classList.remove('tk'); void t.offsetWidth; if (turns) t.classList.add('tk'); if (k++ < turns) setTimeout(step, 62); }; setTimeout(step, 120 * (fi >> 1) + i * 34); }); });
    const end = new Date(); end.setDate(end.getDate() + 24); end.setHours(11, 0, 0, 0); let ls = '';
    c.tick(() => { const s = Math.max(0, Math.floor((end - Date.now()) / 1000)); if (s === ls) return; ls = s; const v = { days: s / 86400 | 0, hrs: s % 86400 / 3600 | 0, min: s % 3600 / 60 | 0, sec: s % 60 }; for (const k in v) { const n = $(el, `[data-u=${k}]`), z = String(v[k]).padStart(2, '0'); if (n.textContent !== z) { n.textContent = z; n.classList.remove('tk'); void n.offsetWidth; n.classList.add('tk'); } } });
    const fm = $(el, 'form'), m = $(el, '.msg'), inp = $(el, 'input'); c.on(fm, 'submit', e => { e.preventDefault(); const ok = /^\S+@\S+\.\S{2,}$/.test(inp.value.trim()); m.textContent = c.t(ok ? 'joined' : 'bad'); m.classList.toggle('no', !ok); inp.setAttribute('aria-invalid', !ok); if (ok) fm.reset(); else inp.focus(); });
  } };
P['open-scratch'] = { name: 'Scratch card', v: 6, what: 'Rub off the green to see the opening offer. Has a button for keyboards and anyone who would rather not scratch.', fields: [['heading', 'string'], ['offers', 'component, repeatable (text, weight, ends_at)'], ['terms', 'rich text']],
  html: c => `<div class="scr"><div class="wrap two"><div class="txt"><h2>${c.t('scrH')}</h2><p>${c.t('scrS')}</p><button type="button" class="btn rv">${c.t('reveal')}</button></div><div class="card"><div class="un"><img src="${img('cup')}" alt=""><b>${c.t('offer')}</b><small>${c.t('sampleO')}</small></div><canvas aria-hidden="true"></canvas></div></div></div>`,
  run(el, c) {
    const cv = $(el, 'canvas'), g = cv.getContext('2d', { willReadFrequently: true }), b = $(el, '.rv'), un = $(el, '.un'); let done = false, down = false, lx, ly, moves = 0;
    const paint = () => { const r = { width: cv.clientWidth, height: cv.clientHeight }; if (!r.width) return; const s = Math.min(devicePixelRatio || 1, 2); cv.width = r.width * s; cv.height = r.height * s; g.setTransform(s, 0, 0, s, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#006938'; g.fillRect(0, 0, r.width, r.height); g.save(); g.fillStyle = 'rgba(255,255,255,.2)'; g.font = '900 27px "Roc Grotesk", sans-serif'; g.rotate(-.18); for (let y = -20, k = 0; y < r.height + 160; y += 32, k++) for (let x = -80 - (k % 2) * 70; x < r.width + 80; x += 372) g.fillText('WINGS SIDES FRIES REPEAT', x, y); g.restore(); done = false; cv.classList.remove('off'); b.textContent = c.t('reveal'); un.setAttribute('aria-hidden', 'true'); };
    const open = () => { done = true; cv.classList.add('off'); b.textContent = c.t('again'); un.removeAttribute('aria-hidden'); };
    const pt = e => [e.offsetX, e.offsetY];
    c.on(cv, 'pointerdown', e => { down = true; [lx, ly] = pt(e); cv.setPointerCapture(e.pointerId); }); ['pointerup', 'pointercancel'].forEach(v => c.on(cv, v, () => { down = false; }));
    c.on(cv, 'pointermove', e => { if (!down || done) return; const [x, y] = pt(e); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 52; g.lineCap = 'round'; g.beginPath(); g.moveTo(lx, ly); g.lineTo(x, y); g.stroke(); lx = x; ly = y; if (++moves % 12 === 0) { const d = g.getImageData(0, 0, cv.width, cv.height).data; let n = 0, t = 0; for (let i = 3; i < d.length; i += 1600) { t++; if (d[i] < 60) n++; } if (n / t > .45) open(); } });
    c.on(b, 'click', () => done ? paint() : open()); (document.fonts ? document.fonts.load('900 27px "Roc Grotesk"') : Promise.resolve()).then(() => cv.isConnected && paint()); let w = innerWidth; c.on(window, 'resize', () => { if (innerWidth !== w) { w = innerWidth; paint(); } });
  } };
P['open-first'] = { name: 'First-timer guide', v: 6, what: 'Three cards that stack as you scroll. Teaches a new country how to order wings.', fields: [['heading', 'string'], ['steps', 'component, repeatable (title, text, image)']],
  html: c => `<div class="first"><div class="wrap"><h2>${c.t('firstH')}</h2></div><ol>${[['#fff', '#000', `<span class="tri"><img src="${img('p-wings')}" alt="" loading="lazy"><img src="${img('p-tenders')}" alt="" loading="lazy"></span>`], ['#006938', '#fff', `<span class="fan">${[2, 3, 6, 7, 10].map((k, i) => `<img src="${wing(F[k])}" alt="" style="--i:${i - 2}" loading="lazy">`).join('')}</span>`], ['#000', '#fff', `<span class="dp"><img src="${img('dipped')}" alt="" loading="lazy"></span>`]].map(([b, k, v], i) => `<li style="--cb:${b};--ck:${k};--n:${i}"><div class="tx"><span class="no">${i + 1}</span><h3>${c.t('f' + (i + 1))}</h3><p>${c.t('f' + (i + 1) + 's')}</p></div>${v}</li>`).join('')}</ol></div>` };
}
