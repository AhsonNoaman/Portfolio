{
const $ = (s, r = document) => r.querySelector(s);
const DAY = 864e5, MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONTH = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const days = (a, b) => Math.round((b - a) / DAY);
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const short = d => `${MON[d.getMonth()]} ${d.getDate()}`;
const span = (a, b) => a.getMonth() === b.getMonth() ? `${short(a)} – ${b.getDate()}` : `${short(a)} – ${short(b)}`;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pct = x => `${Math.round(x * 100)}%`;
const store = { get() { try { return JSON.parse(localStorage.getItem('preseason:starred')) || []; } catch { return []; } },
                set(v) { try { localStorage.setItem('preseason:starred', JSON.stringify(v)); } catch {} } };

const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
const ROLES = ['Software', 'Product', 'AI & data', 'Quant', 'Hardware', 'Business'];
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.7l-5.8 3.1 1.1-6.5L2.6 9.7l6.5-.9z"/></svg>';
let D, rows, view, role = 'All', q = '', starred = new Set(store.get()), week = 0, end, bins = [], open = null, touched = false;

const boot = window.PRESEASON ? Promise.resolve(window.PRESEASON) : fetch('/preseason/data.json').then(r => r.json());
boot.then(start).catch(() => { $('#list').innerHTML = '<div class="empty"><h2>The openings didn\'t load</h2><p>Check your connection and reload the page.</p></div>'; });

function start(data) {
  D = data;
  rows = D.rows.map(r => {
    const o = { ...r, id: `${r.company}|${r.role}` };
    for (const k of ['watch', 'from', 'best', 'to', 'end']) o[k] = parse(r[k]);
    return o;
  }).filter(r => r.end >= today);                       // only what's ahead
  rows.forEach(r => { r.sort = r.best < today ? today : r.best; });
  rows.sort((a, b) => a.sort - b.sort || a.best - b.best || a.company.localeCompare(b.company));
  end = new Date(Math.max(...rows.map(r => +r.to))); end = new Date(end.getFullYear(), end.getMonth() + 1, 1);
  const cos = [...new Set(rows.map(r => r.company))].sort((a, b) => a.localeCompare(b));
  $('#sub').textContent = `Date ranges for ${rows.length} competitive internships at ${cos.length} companies that haven't opened yet, worked out from six years of past openings.`;
  $('#names').innerHTML = cos.map(c => `<option value="${esc(c)}">`).join('');
  $('#stamp').textContent = `Updated ${MONTH[parse(D.updated).getMonth()]} ${parse(D.updated).getDate()}, ${parse(D.updated).getFullYear()}`;
  chips(); proof(); refresh();
  $('#roles').onclick = e => { const b = e.target.closest('button'); if (b) { role = b.dataset.r; chips(); touched = false; refresh(); } };
  $('#q').oninput = e => { q = e.target.value.trim().toLowerCase(); touched = false; refresh(); };
  $('#q').onkeydown = e => { if (e.key === 'Enter') { $('#openings').scrollIntoView(); e.target.blur(); } };
  $('#scrub').oninput = e => { touched = true; week = +e.target.value; ball(); };
  const W = $('#wave'); let drag = false;
  const at = e => { touched = true; const b = W.getBoundingClientRect(); week = Math.max(0, Math.min(bins.length - 1, Math.round((e.clientX - b.left) / b.width * (bins.length - 1)))); ball(); };
  W.onpointerdown = e => { drag = true; at(e); try { W.setPointerCapture(e.pointerId); } catch {} };
  W.onpointermove = e => { if (drag || e.pointerType === 'mouse') at(e); };
  W.onpointerup = W.onpointercancel = () => { drag = false; };
  $('#list').onclick = click;
  let w = 0;
  const seen = new ResizeObserver(() => { const n = $('#wave').clientWidth; if (n !== w) { w = n; sea(); hist(); } });
  seen.observe($('#wave'));
}

function chips() {
  const n = r => r === 'Starred' ? starred.size : 0;
  $('#roles').innerHTML = ['All', ...ROLES, 'Starred'].map(r =>
    `<button data-r="${esc(r)}" aria-pressed="${r === role}">${r === 'All' ? 'All roles' : esc(r)}${n(r) ? ` ${n(r)}` : ''}</button>`).join('');
}

function refresh() {
  view = rows.filter(r => (role === 'All' || (role === 'Starred' ? starred.has(r.id) : r.role === role)) && (!q || r.company.toLowerCase().includes(q)));
  count(); sea(); list();
}

/* ---------- the wave: expected openings per week ---------- */
function count() {
  const n = Math.ceil(days(today, end) / 7) + 1;
  bins = Array.from({ length: n }, () => 0);
  for (const r of view) {
    // the range as a density: 25% of the chance sits in each stretch between its marks
    const k = [r.watch, r.from, r.best, r.to, r.end].map(d => days(today, d));
    let left = 0; const put = [];
    for (let i = 0; i < 4; i++) {
      const a = k[i], b = Math.max(k[i + 1], a + 1), m = [.15, .25, .25, .15][i] / (b - a);
      for (let d = a; d < b; d++) if (d >= 0) { put.push([d, m]); left += m; }
    }
    for (const [d, m] of put) { const w = Math.floor(d / 7); if (w < n) bins[w] += m / left * r.odds; }
  }
  bins = bins.map((v, i) => ((bins[i - 1] ?? v) + 2 * v + (bins[i + 1] ?? v)) / 4);
  if (!touched) week = bins.indexOf(Math.max(...bins));
  Object.assign($('#scrub'), { max: n - 1, value: week });
}
let pts = [];
function sea() {
  const el = $('#sea'), w = el.clientWidth, h = el.clientHeight; if (!w) return;
  const base = 46, top = w < 700 ? 140 : 126, mx = Math.max(...bins, .01), X = i => i / (bins.length - 1) * w;
  pts = bins.map((v, i) => [X(i), h - base - v / mx * (h - base - top)]);
  let p = `M0 ${h}L0 ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], z = pts[i - 2] || a, y = pts[i + 1] || b;
    p += `C${a[0] + (b[0] - z[0]) / 6} ${a[1] + (b[1] - z[1]) / 6} ${b[0] - (y[0] - a[0]) / 6} ${b[1] - (y[1] - a[1]) / 6} ${b[0]} ${b[1]}`;
  }
  const ticks = [];
  for (let d = new Date(today.getFullYear(), today.getMonth() + 1, 1); d < end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    const x = days(today, d) / days(today, end) * w;
    ticks.push(`<line class="tick" x1="${x}" x2="${x}" y1="${top - 20}" y2="${h}"/>`);
    const jan = d.getMonth() === 0, t = jan ? `Jan ${d.getFullYear()}` : MON[d.getMonth()];
    if ((w >= 700 || d.getMonth() % 3 === 0) && x < w - (jan ? 66 : 34)) ticks.push(`<text class="mo" x="${x + 6}" y="${h - 14}">${t}</text>`);
  }
  const lines = ticks.filter(t => t.startsWith('<line')).join(''), text = ticks.filter(t => t.startsWith('<text')).join('');
  el.innerHTML = `${lines}<path class="sea" d="${p}L${w} ${h}Z"/>${text}<line class="drop"/><g class="ball"><circle r="17"/><path d="M-11 -11.5C-3 -6 -3 6 -11 11.5M11 -11.5C3 -6 3 6 11 11.5"/></g>`;
  ball();
}
function ball() {
  if (!pts.length) return;
  week = Math.min(week, pts.length - 1);
  const [x, y] = pts[week], h = $('#sea').clientHeight, w = $('#sea').clientWidth, say = $('#say');
  const bx = Math.max(18, Math.min(w - 18, x));
  $('.ball').setAttribute('transform', `translate(${bx} ${y - 17}) rotate(${week * 24})`);
  for (const [k, v] of Object.entries({ x1: bx, x2: bx, y1: y + 4, y2: h - 34 })) $('.drop').setAttribute(k, v);
  const a = plus(today, week * 7), b = plus(a, 6);
  const near = view.filter(r => r.from <= b && r.to >= a).sort((p, r) => Math.abs(p.best - a) - Math.abs(r.best - a));
  const names = [...new Set(near.map(r => r.company))], n = names.length;
  const head = week === 0 ? 'This week' : `Week of ${short(a)}${a.getFullYear() > today.getFullYear() + 1 ? `, ${a.getFullYear()}` : ''}`;
  const line = !view.length ? 'Nothing matches yet.' : !n ? 'Nothing likely this week.' :
    `${near.length === 1 ? '1 role is in its' : `${near.length} roles are in their`} likely window${n > 4 ? ` at ${n} companies, like ${names.slice(0, 2).join(', ')} and ${names[2]}` : `: ${names.join(', ')}`}.`;
  say.innerHTML = `<b>${esc(head)}</b><span>${esc(line)}</span>`;
  const sw = say.offsetWidth, sh = say.offsetHeight, m = Math.max(16, w * .05);
  say.style.left = `${Math.max(m, Math.min(w - sw - m, bx - sw / 2))}px`;
  say.style.top = `${Math.max(10, Math.min(y - 44 - sh, h - 200))}px`;
  $('#scrub').value = week; $('#scrub').setAttribute('aria-valuetext', `${head}. ${line}`);
}

/* ---------- the list ---------- */
const X = d => Math.max(0, Math.min(100, days(today, d) / days(today, end) * 100));
const place = (a, b) => `left:${X(a)}%;width:${Math.max(0, X(b) - X(a))}%`;
const likely = r => r.from <= today ? (r.to <= today ? 'Any day now' : `Now – ${short(r.to)}`) : span(r.from, r.to);

function list() {
  const m = [];
  for (let d = new Date(today.getFullYear(), today.getMonth() + 1, 1), i = 0; d < end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1), i++)
    m.push(`<i style="left:${X(d)}%">${innerWidth < 1100 && i % (innerWidth < 760 ? 3 : 2) ? '' : MON[d.getMonth()]}</i>`);
  $('#axis').innerHTML = `<div>${m.join('')}</div>`;
  if (!view.length) {
    const none = role === 'Starred' && !q;
    $('#list').innerHTML = `<div class="empty"><h2>${none ? 'Star the ones you want' : 'No prediction for that one'}</h2><p>${none ? 'Tap the star beside any opening and it will wait for you here, on this device.' :
      'Either it isn\'t on the list of companies tracked, or its past dates are too few or too scattered to give an honest range.'}</p><button data-reset>Show every opening</button></div>`;
    return;
  }
  const groups = new Map();
  for (const r of view) { const k = `${r.sort.getFullYear()}-${r.sort.getMonth()}`; (groups.get(k) || groups.set(k, []).get(k)).push(r); }
  let html = '', said = false;
  for (const g of groups.values()) {
    const d = g[0].sort, late = g[0].summer === D.summer, note = late && !said
      ? `Last calls for summer ${D.summer}. Only ${D.late.opened} of ${D.late.predictions} roles this late in past years did open, so treat these as maybes.` : `${g.length} expected, for summer ${g[0].summer}`;
    said ||= late;
    html += `<div class="month"><h2>${MONTH[d.getMonth()]} ${d.getFullYear()}</h2><p>${note}</p></div>` + g.map(item).join('');
  }
  $('#list').innerHTML = html;
  if (open) { const r = view.find(r => r.id === open); r ? more(r) : open = null; }
}
const item = r => `<div class="item" data-id="${esc(r.id)}"><div class="row">
  <button class="who" aria-expanded="false"><span class="co">${esc(r.company)}</span><span class="ro">${esc(r.role)}</span></button>
  <div class="when"><b>${likely(r)}</b><span>${r.watch <= today ? 'Start watching now' : `Watch from ${short(r.watch)}`}</span></div>
  <div class="track" title="${esc(`Best guess ${short(r.best)}. Likely ${likely(r)}. Could be ${span(r.watch, r.end)}.`)}"><u style="${place(r.watch, r.end)}"></u><s style="${place(r.from, r.to)}"></s><em style="left:${X(r.best)}%"></em></div>
  <button class="star" aria-pressed="${starred.has(r.id)}" aria-label="Star ${esc(r.company)}, ${esc(r.role)}">${STAR}</button></div></div>`;

function click(e) {
  if (e.target.closest('[data-reset]')) { role = 'All'; q = ''; $('#q').value = ''; chips(); return refresh(); }
  const it = e.target.closest('.item'); if (!it || e.target.closest('.more')) return;
  const r = rows.find(r => r.id === it.dataset.id), s = e.target.closest('.star');
  if (s) {
    starred.has(r.id) ? starred.delete(r.id) : starred.add(r.id); store.set([...starred]);
    s.setAttribute('aria-pressed', starred.has(r.id)); chips(); if (role === 'Starred') refresh(); return;
  }
  const was = it.querySelector('.more');
  document.querySelectorAll('.more').forEach(m => { m.previousElementSibling.querySelector('.who').setAttribute('aria-expanded', false); m.remove(); });
  open = was ? null : r.id; if (!was) more(r);
}

function more(r) {
  const it = [...document.querySelectorAll('.item')].find(i => i.dataset.id === r.id);
  it.querySelector('.who').setAttribute('aria-expanded', true);
  // every season on one scale: the same day of the year sits in the same place
  const shift = (iso, y) => { const d = parse(iso); return new Date(d.getFullYear() + r.summer - y, d.getMonth(), d.getDate()); };
  const past = r.past.map(([y, d]) => ({ y, d: parse(d), at: shift(d, y) }));
  const lo = Math.min(r.watch, ...past.map(p => +p.at)) - 12 * DAY, hi = Math.max(r.end, ...past.map(p => +p.at)) + 12 * DAY, P = d => (d - lo) / (hi - lo) * 100;
  const zone = `<i class="z" style="left:${P(r.from)}%;width:${P(r.to) - P(r.from)}%"></i>`;
  const n = past.length, d8 = d => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const day = r.watch <= today ? plus(today, 1) : r.watch, text = `Start watching ${r.company} (${r.role} internship)`;
  const info = `Likely to open ${likely(r)}. Best guess ${short(r.best)}. Forecast from Preseason, based on ${n} past seasons.`;
  const cal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(text)}&dates=${d8(day)}/${d8(plus(day, 1))}&details=${encodeURIComponent(info)}`;
  const odds = r.summer === D.summer ? `<b>It might not open.</b> ${D.late.opened} of ${D.late.predictions} roles still missing this late in past years went on to open.`
    : `<b>${pct(r.odds)} chance it's back.</b> That's how often companies with a similar track record opened the role again the next year.`;
  it.insertAdjacentHTML('beforeend', `<div class="more"><div><h3>When it opened before</h3>${past.map(p =>
    `<div class="yr"><span>For ${p.y}</span><div class="t">${zone}<i class="d" style="left:${P(p.at)}%"></i></div><span>${short(p.d)}</span></div>`).join('')}
    <div class="yr next"><span>For ${r.summer}</span><div class="t">${zone}<i class="d g" style="left:${P(r.best)}%"></i></div><span>${short(r.best)}</span></div></div>
    <div class="tell"><h3>${r.grade === 'steady' ? 'Its dates are steady' : 'Its dates move around'}</h3>
    <p>Best guess is ${short(r.best)}, ${r.best.getFullYear()}. It's likely to open between ${short(r.from)} and ${short(r.to)}, and could be as early as ${short(r.watch)} or as late as ${short(r.end)}.</p>
    <p>${odds}</p>${r.title ? `<p>The first role to show up last time was "${esc(r.title)}".</p>` : ''}
    <div class="act"><a href="${esc(cal)}" target="_blank" rel="noopener">Remind me ${short(day)}</a></div></div></div>`);
}

/* ---------- the test ---------- */
function proof() {
  const t = D.test;
  $('#t-med').textContent = Math.round(t.median_miss_days); $('#t-n').textContent = t.predictions; $('#m-open').textContent = D.openings.toLocaleString('en-US');
  $('#facts').innerHTML = [
    [pct(t.in_likely), `opened inside the likely range, the solid bar. It's built to catch half.`],
    [pct(t.in_wide), `opened inside the full range, the pale bar. It's built to catch 80%.`],
    [pct(t.after_watch), `opened on or after "watch from", so starting then would have caught nearly all of them.`],
    [`${Math.round(t.baseline_last_year)} days`, `is also the typical miss if you just reuse last year's date. The single guess is no better than that. What this adds is knowing how far to trust it.`],
  ].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
}
function hist() {
  const el = $('#hist'), w = el.clientWidth, h = el.clientHeight, N = 10; if (!w) return;
  const b = Array(2 * N + 1).fill(0); for (const m of D.misses) b[Math.max(-N, Math.min(N, Math.round(m / 7))) + N]++;
  const bw = w / b.length, mx = Math.max(...b), base = h - 34, H = v => v / mx * (base - 34);
  el.innerHTML = b.map((v, i) => `<rect x="${i * bw + 1}" y="${base - H(v)}" width="${bw - 2}" height="${H(v)}" rx="3"><title>${v} openings, ${i === N ? 'within 3 days' : `about ${Math.abs(i - N)}${Math.abs(i - N) === N ? ' or more' : ''} weeks ${i < N ? 'early' : 'late'}`}</title></rect>`).join('')
    + `<line x1="0" x2="${w}" y1="${base}" y2="${base}"/>`
    + [[-N, `${N}+ weeks early`, 'start'], [0, 'On the guess', 'middle'], [N, `${N}+ weeks late`, 'end']].map(([i, t, a]) => `<text x="${a === 'start' ? 0 : a === 'end' ? w : (i + N + .5) * bw}" y="${h - 10}" text-anchor="${a}">${t}</text>`).join('')
    + `<g class="ball" transform="translate(${(N + .5) * bw} ${base - H(b[N]) - 16}) scale(.8)"><circle r="17" style="stroke:#0c1524"/><path d="M-11 -11.5C-3 -6 -3 6 -11 11.5M11 -11.5C3 -6 3 6 11 11.5"/></g>`;
}
addEventListener('claude:export', e => e.detail.setRows('#list', rows.map(r => ({ Company: r.company, Role: r.role, 'For summer': String(r.summer), 'Watch from': r.watch.toDateString(), 'Likely from': r.from.toDateString(), 'Best guess': r.best.toDateString(), 'Likely to': r.to.toDateString(), Starred: starred.has(r.id) ? 'yes' : '' }))));
}
