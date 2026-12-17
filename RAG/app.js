import { N, CH, STATIONS, actText, simulate, analyse, alarmAt, caseOf, valid, bad, BAND } from './sim.js';
import { search, DOCS } from './search.js';
import { car } from './model.js';
import { Wire } from './wire.js';
import { SCENES, swap } from './stations.js';
import { netz } from './netz.js';
import { faultNode, actNode } from './onto.js';

const API = 'https://standzeit.vercel.app/api/rag';   // Adresse des Vercel-Projekts, z. B. https://….vercel.app/api/rag
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const de = (x, d = 1) => x.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }), still = matchMedia('(prefers-reduced-motion: reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms)), by = Object.fromEntries(DOCS.map(d => [d.id, d]));
let id, fault, halt, runs, base, n, sel, ctl = null, gen = 0;

/* ---------- 3D ---------- */
function stage(canvas, parts, tick, cam, drag = false) {
  let w; try { w = new Wire(canvas, parts()); } catch { return; } let on = false, last = 0, grab = null, dirty = true;
  const loop = t => { if (!on) return; const dt = Math.min(.05, (t - last) / 1000); last = t; const m = tick(w.parts.map(p => p.p), cam, dt, !!grab); if (m || dirty || grab) { w.draw(cam, innerWidth < 700 ? 1 : 1.15); dirty = false; } requestAnimationFrame(loop); };
  new IntersectionObserver(e => { const v = e[e.length - 1].isIntersecting; if (v && !on) { on = true; dirty = true; last = performance.now(); requestAnimationFrame(loop); } else if (!v) on = false; }).observe(canvas); new ResizeObserver(() => { dirty = true; }).observe(canvas);
  if (!drag) return; canvas.onpointerdown = e => { grab = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); }; canvas.onpointermove = e => { if (!grab) return; cam.yaw -= (e.clientX - grab[0]) * .006; cam.pitch = Math.max(.02, Math.min(1.35, cam.pitch + (e.clientY - grab[1]) * .005)); grab = [e.clientX, e.clientY]; }; canvas.onpointerup = canvas.onpointercancel = () => { grab = null; };
}
const narrow = innerWidth < 700;
stage($('car'), () => { const c = car(); return [c.body, c.engine]; }, (p, c, dt, g) => { if (!g && !still) c.yaw += dt * .16; c.fov = innerWidth < innerHeight ? .95 : .5; return !still; }, { yaw: Math.PI - .7, pitch: .2, dist: narrow ? 9.6 : 6.6, fov: .5, target: [0, 0, narrow ? .6 : .42] }, true);
const shake = m => { const r = runs[m].rows[Math.min(N, n) - 1], s = Math.max(0, r.vib - 1.5) * .0017; return () => still ? 0 : (Math.random() - .5) * s; };
const act = { m: -1, art: '', t0: 0 };
function drop(c) { const g = c.getContext('webgl2'), x = g && g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
function scene(canvas, get) { let time = 0, cur = -1; return () => { const m = get(); if (m === cur) return; cur = m; const S = SCENES[m], c = canvas(); stage(c, S.parts, (p, cam, dt) => { if (!still) time += dt; const u = act.m === m ? (performance.now() - act.t0) / 2600 : 2; if (u > 0 && u < 1) { S.move(p, time, () => 0); swap(S, p, act.art, u, m); time -= dt; } else { p.forEach(x => { x.k = 1; }); S.move(p, time, shake(m)); } return !still || u < 1; }, { ...S.cam }); }; }

/* ---------- Spektrum ---------- */
const hash = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
function ridge() {
  const c = $('ridge'), d = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight, g = c.getContext('2d'); if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); } g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const rows = runs[sel].rows, L = 26, P = Math.min(420, Math.round(W / 3)), from = Math.max(0, n - L * 5), kind = sel === fault.m ? fault.kind : '';
  for (let i = 0; i < L; i++) {
    const part = from + i * 5 + 4, r = rows[Math.min(part, n - 1)], sev = Math.max(0, r.vib - 1.45), rough = Math.max(0, r.ra - .86), y0 = H * (.34 + .64 * i / (L - 1)), pk = STATIONS[sel].hz.map((f, k) => [f, (.13 + .06 * sev + .24 * rough) / (1 + k * .55), .026 + .006 * k]);
    if (kind === 'ausbruch') for (let h = 1; h < 10; h++) pk.push([h * .1, .05 * sev, .012]); if (kind === 'lager') pk.push([1.36, .13 * sev, .03], [2.72, .1 * sev, .04]); if (kind === 'kegel') pk.push([.1, .13 * sev, .02], [.2, .08 * sev, .02]);
    g.beginPath(); for (let k = 0; k <= P; k++) { const f = k / P * 4; let a = .012 + .016 * hash(part, k); for (const [q, s, w] of pk) a += s * Math.exp(-(((f - q) / w) ** 2)) * (.75 + .5 * hash(part, q * 77)); k ? g.lineTo(k / P * W, y0 - a * H) : g.moveTo(0, y0 - a * H); }
    g.lineTo(W, H + 2); g.lineTo(0, H + 2); g.closePath(); g.fillStyle = '#000'; g.fill(); g.strokeStyle = `rgba(255,255,255,${.25 + .75 * i / L})`; g.lineWidth = 1.1; g.stroke();
  }
}

/* ---------- Linie ---------- */
$('mach').innerHTML = STATIONS.map((s, i) => `<button type="button" data-i="${i}"><b>${s.name}</b><small>${s.job}</small><em></em></button>`).join('');
$('stage').innerHTML = STATIONS.map(s => `<canvas hidden role="img" aria-label="Animation ${s.name}"></canvas>`).join('');
$('charts').innerHTML = Object.entries(CH).map(([c, d]) => `<figure class="chart" data-c="${c}"><figcaption><span>${d.name}<small>${d.note}</small></span><b></b></figcaption><svg role="img"></svg></figure>`).join('');
function plot(svg, c, { run, a, upto, ghost, marks = [], H }) {
  const d = CH[c], W = Math.max(200, svg.clientWidth || 300), l = 30, b = 16, x = run.rows.map(r => r[c]), all = ghost ? x.concat(ghost.rows.map(r => r[c])) : x, hi = Math.max(d.limit * 1.1, ...all) * (ghost ? 1.12 : 1), lo = c === 'dia' ? Math.min(-3, ...all) : 0, X = i => l + i / (N - 1) * (W - l), Y = y => 6 + (hi - y) / (hi - lo) * (H - b - 6), v = a && a.channels[c], path = y => y.map((q, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(q).toFixed(1)}`).join('');
  let s = `<path d="M${l} ${Y(lo)}H${W}" stroke="#444"/><path d="M${l} ${Y(d.limit)}H${W}" stroke="#fff" stroke-dasharray="4 4"/><text x="${l - 6}" y="${Y(d.limit) + 4}" text-anchor="end">${d.limit.toLocaleString('de-DE')}</text><text x="${l - 6}" y="${Y(0) + 4}" text-anchor="end">0</text><text x="${l}" y="${H - 1}">Teil 1</text><text x="${W}" y="${H - 1}" text-anchor="end">${N}</text>`;
  if (v) { const w = BAND * v.sd; s += `<rect x="${l}" width="${W - l}" y="${Y(v.mean + w)}" height="${Math.max(2, Y(v.mean - w) - Y(v.mean + w))}" fill="#fff" opacity=".16"/>`; }
  if (ghost) s += `<path d="${path(ghost.rows.map(r => r[c]))}" fill="none" stroke="#8a8a8a" stroke-width="1.2" stroke-dasharray="2 3"/><text x="${W - 4}" y="${Math.max(14, Y(Math.max(...ghost.rows.slice(-30).map(r => r[c]))) - 8)}" text-anchor="end">ohne Eingriff</text>`;
  marks.forEach((m, i) => { s += `<path d="M${X(m)} 4V${H - b}" stroke="#fff"/><text x="${X(m) + 5}" y="${H - b - 8}" style="fill:#fff">${marks.length > 1 ? i + 1 : 'Eingriff'}</text>`; });
  s += `<path d="${path(x.slice(0, upto))}" fill="none" stroke="${ghost ? '#fff' : '#777'}" stroke-width="${ghost ? 1.8 : .8}"/>`; if (v && !ghost) s += `<path d="${path(v.ewma)}" fill="none" stroke="#fff" stroke-width="2"/>`;
  if (v && v.first !== null) { const q = X(v.first), y = Y(Math.max(v.ewma[v.first], x[v.first])) - 8; s += `<path d="M${q} ${y}l-6-10h12z" fill="#fff"/>`; }
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
}
function render() {
  const as = runs.map(r => analyse(r, n)), al = as.findIndex(a => a.active), A = as[sel];
  $('mach').querySelectorAll('button').forEach((b, i) => { b.className = as[i].active ? 'al' : ''; b.querySelector('em').textContent = as[i].active ? `▲ Alarm ab Teil ${as[i].alarm + 1}` : 'in Ordnung'; b.setAttribute('aria-pressed', i === sel); }); look();
  document.querySelectorAll('.chart').forEach(f => { const c = f.dataset.c, s = f.querySelector('svg'), v = A.channels[c]; plot(s, c, { run: runs[sel], a: A.waiting ? null : A, upto: n, H: s.clientHeight || 112 }); s.setAttribute('aria-label', `${CH[c].name} ${STATIONS[sel].name} bis Teil ${n}`); f.querySelector('b').textContent = v ? `${de(v.now, CH[c].dec)} ${CH[c].unit}` : ''; });
  $('specName').textContent = `Schwingungen beim ${STATIONS[sel].name}, 0 bis 4 kHz, neueste Teile vorn`; ridge();
  $('state').textContent = al >= 0 ? `Alarm beim ${STATIONS[al].name}` : 'Kein Alarm mehr';
}
const built = []; function look() { $('stage').querySelectorAll('canvas').forEach((c, i) => { c.hidden = i !== sel; if (i === sel && !built[i]) { built[i] = 1; scene(() => c, () => i)(); } }); }
function button() { const g = $('go'); if (ctl) { g.disabled = true; g.textContent = 'Agent arbeitet …'; } else { g.disabled = false; g.textContent = $('ana').hidden ? 'Was muss ausgetauscht werden?' : 'Neuer Fall'; } }
function load(next) {
  gen++; if (ctl) ctl.abort(); ctl = null; act.m = -1; id = next; fault = caseOf(id); runs = STATIONS.map((_, m) => simulate(id, m)); base = runs[fault.m]; halt = alarmAt(base); n = halt; sel = fault.m;
  $('case').textContent = `Fall ${id}, Teil ${halt} von ${N}`; $('ana').hidden = true; net.clear(); render(); button();
}
function fresh() { let x, t = 0; do x = 1000 + Math.floor(Math.random() * 9000); while ((!valid(x) || fault && caseOf(x).m === fault.m && caseOf(x).fix === fault.fix) && t++ < 200); load(x); }
$('new').onclick = fresh; $('mach').onclick = e => { const b = e.target.closest('button'); if (b) { sel = +b.dataset.i; render(); } };

/* ---------- PDFs ---------- */
const bars = (d, m) => (m || []).map(k => { const [a, b, c, e] = d.lines[k]; return `<i style="left:${(a - .004) * 100}%;top:${(b - .002) * 100}%;width:${(c - a + .008) * 100}%;height:${(e - b + .004) * 100}%"></i>`; }).join(''), page = (d, m, small) => `<button type="button" class="page" data-id="${d.id}" style="aspect-ratio:${d.ratio}" aria-label="${d.id} ${esc(d.title)}"><img src="img/${d.id}${small ? '-s' : ''}.webp" alt="">${bars(d, m)}</button>`;
$('docs').innerHTML = DOCS.map(d => `<button type="button" data-id="${d.id}"${d.ratio > 1 ? ' class="q"' : ''}><img src="img/${d.id}-s.webp" width="620" height="${Math.round(620 / d.ratio)}" alt="" loading="lazy" decoding="async"><span><b>${d.id}</b><br>${esc(d.title)}</span></button>`).join('');
let seen = {};
function open(i, m) { const d = by[i]; if (!d) return; $('vt').textContent = `${d.id}  ${d.title}`; $('vp').href = `pdf/${d.id}.pdf`; $('sheet').style.cssText = `aspect-ratio:${d.ratio};width:min(${d.ratio > 1 ? '94vw' : '900px'}, 94vw)`; $('sheet').innerHTML = `<img src="img/${d.id}.webp" alt="${esc(d.lines.map(l => l[4]).join(' '))}">${bars(d, m)}`; if (!$('view').open) $('view').showModal(); $('view').scrollTop = 0; }
$('docs').onclick = e => { const b = e.target.closest('button'); if (b) open(b.dataset.id); }; $('ana').onclick = e => { const b = e.target.closest('[data-id]'); if (b) open(b.dataset.id, seen[b.dataset.id]); }; $('ana').onkeydown = e => { if (e.key === 'Enter' && e.target.matches('a[data-id]')) e.target.click(); }; $('vc').onclick = () => $('view').close(); $('view').onclick = e => { if (e.target === $('view')) $('view').close(); };

/* ---------- Ontologie ---------- */
const net = netz({ open: i => open(i, seen[i]) });
function trail() { const a = acts[acts.length - 1], f = faultNode(fault.m, fault.kind), k = actNode[a.art], c = Object.keys(CH).filter(x => { const v = analyse(base, halt).channels[x]; return v && v.over; }), s = 's' + fault.m; if (!f || a.art !== fault.fix || !c.length) return; net.show({ title: `Fall ${id}`, ids: new Set([s, ...c, f, k, a.doc]), edges: [...c.flatMap(x => [[s, x], [x, f]]), [f, k], [a.doc, k]], steps: [['Alarm bei', s], ...c.map(x => ['auffällig', x]), ['dazu passt', f], ['belegt durch', a.doc], ['behoben mit', k]] }); $('tonet').hidden = false; }
$('tonet').onclick = () => $('onto').scrollIntoView({ behavior: still ? 'auto' : 'smooth' });

/* ---------- Agent ---------- */
const step = (t, p = '') => { $('steps').querySelectorAll('.wait').forEach(x => x.remove()); $('steps').insertAdjacentHTML('beforeend', `<li><b>${esc(t)}</b>${p}</li><li class="wait"></li>`); }, calm = () => $('steps').querySelectorAll('.wait').forEach(x => x.remove());
const cite = t => esc(t).replace(/\[([^\]]{3,60})\]/g, (m, x) => x.split(/\s*,\s*/).every(i => /^[A-Z0-9]{2}-\d+$/.test(i)) ? x.split(/\s*,\s*/).map(i => seen[i] ? `<a role="button" tabindex="0" data-id="${i}">${i}</a>` : `<s>${i}</s>`).join(', ') : m).replace(/\*\*/g, '');
let fixScene = null, crit = 'ra';
function found(docs) { docs.forEach(h => { if (!seen[h.id]) seen[h.id] = h.marks || []; }); return `<div class="row">${docs.map(h => page(by[h.id], [], true)).join('')}</div>`; }
function show(i) { const d = by[i]; $('sheet0').innerHTML = page(d, seen[i]); $('sheet0').style.aspectRatio = d.ratio > 1 ? d.ratio : d.ratio / Math.min(1, Math.max(...d.lines.slice(0, -2).filter(l => !/^Blatt|^[A-Z0-9]{2}-\d+$/.test(l[4])).map(l => l[3])) + .05); document.querySelectorAll('.row .page').forEach(p => p.classList.toggle('use', p.dataset.id === i)); }
function compare(upto) { const s = $('cmpc').querySelector('svg'); plot(s, crit, { run: runs[fault.m], a: null, upto, ghost: base, marks: acts.map(a => a.at), H: s.clientHeight || 320 }); }
let acts = [];
async function handle(e, my) {
  const ok = () => my === gen; if (!ok()) return;
  if (e.t === 'read') step(`${STATIONS[e.m].name} geprüft`, `<p>${esc(e.f.join('. ') || 'in Ordnung')}</p>`);
  else if (e.t === 'search') { step('Unterlagen durchsucht', `<p>${esc(e.q)}</p>${found(e.docs)}`); if (e.docs[0]) show(e.docs[0].id); }
  else if (e.t === 'act') {
    show(e.doc); step(actText(e.m, e.art), `<p>Grundlage: ${e.doc}, ${esc(by[e.doc].title)}</p>`); acts.push({ m: e.m, at: e.at, art: e.art, doc: e.doc }); runs[e.m] = simulate(id, e.m, acts.filter(a => a.m === e.m)); sel = e.m; $('did').textContent = actText(e.m, e.art); $('res').hidden = false;
    if (!fixScene) fixScene = scene(() => { const o = $('fix'), c = o.cloneNode(); o.replaceWith(c); if (o.dataset.on) drop(o); c.dataset.on = 1; return c; }, () => acts[acts.length - 1].m); fixScene(); Object.assign(act, { m: e.m, art: e.art, t0: performance.now() + 500 });
    $('cmpc').querySelector('figcaption').textContent = `${CH[crit].name} in ${CH[crit].unit}`; compare(e.at); if (!still) $('did').scrollIntoView({ behavior: 'smooth', block: 'center' }); await wait(still ? 0 : 2900);
    while (n < e.n && ok()) { n++; compare(n); if (n % 3 === 0) render(); await wait(still ? 0 : 70); } if (!ok()) return; render(); step(e.ok ? 'Alarm ist weg' : 'Alarm bleibt, neue Suche');
  }
}
async function analyseCase() {
  const my = ++gen; ctl = new AbortController(); button(); seen = {}; acts = []; $('steps').innerHTML = '<li class="wait"></li>'; $('sheet0').innerHTML = ''; $('ans').innerHTML = ''; $('sum').innerHTML = ''; $('cost').textContent = ''; $('tonet').hidden = true; net.clear(); $('res').hidden = true; $('ana').hidden = false; $('ana').scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
  crit = Object.keys(CH).map(c => [base.rows.filter(r => r[c] > CH[c].limit).length, c]).sort((a, b) => b[0] - a[0])[0][1]; const fail = t => { calm(); $('steps').insertAdjacentHTML('beforeend', `<li><b>${esc(t)}</b></li>`); }; let text = '';
  try {
    if (!API) throw Object.assign(new Error('Haiku ist noch nicht verbunden'), { off: 1 });
    const r = await fetch(API, { method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fall: id }) }); if (!r.ok) throw Object.assign(new Error((await r.json().catch(() => ({}))).error || 'Haiku antwortet gerade nicht.'), { off: 1 });
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', end = null;
    for (;;) { const { done, value } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true }); let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); if (!l) continue; const e = JSON.parse(l); if (my !== gen) return; if (e.t === 'text') { text += e.d; if (acts.length) $('ans').innerHTML = cite(text); } else if (e.t === 'clear') { text = ''; $('ans').innerHTML = ''; } else if (e.t === 'error') throw new Error(e.d); else if (e.t === 'end') end = e; else await handle(e, my); } }
    calm(); if (!acts.length) return fail(text || 'Haiku hat keine Maßnahme gefunden.');
    while (n < N && my === gen) { n = Math.min(N, n + 2); compare(n); if (n % 6 === 0 || n === N) render(); await wait(still ? 0 : 30); } if (my !== gen) return;
    trail(); $('sum').innerHTML = `<div><dt>Ausschuss ohne Eingriff</dt><dd>${bad(base, halt)} Teile</dd></div><div><dt>mit Eingriff</dt><dd>${bad(runs[fault.m], halt)} Teile</dd></div>`; if (end) $('cost').textContent = `Claude Haiku 5.5, ${end.tokens.toLocaleString('de-DE')} Tokens, ${de(end.cent, 3)} US-Cent`;
  } catch (x) {
    if (x.name === 'AbortError' || my !== gen) return; if (x.off || x instanceof TypeError) { const a = analyse(base, halt), q = `${STATIONS[fault.m].name} ${a.findings.join('. ')}`, h = search(q, 4); step(`${STATIONS[fault.m].name} geprüft`, `<p>${esc(a.findings.join('. '))}</p>`); step('Unterlagen durchsucht', found(h)); show(h[0].id); }
    fail(x instanceof TypeError ? 'Haiku ist nicht erreichbar' : x.message);
  } finally { if (my === gen) { ctl = null; button(); } }
}
$('go').onclick = () => { if ($('ana').hidden) analyseCase(); else { fresh(); $('line').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); } };

const want = +new URLSearchParams(location.search).get('fall'); if (want >= 1000 && want <= 9999 && valid(want)) load(want); else fresh();

let rw = innerWidth; addEventListener('resize', () => { if (rw !== innerWidth) { rw = innerWidth; render(); if (acts.length && !$('ana').hidden) compare(n); } });
