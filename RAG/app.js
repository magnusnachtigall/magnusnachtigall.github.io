import { N, CH, MACHINES, simulate, analyse, status, search, BAND, DOCS } from './core.js';
import { car, head, cutter, spindle, table as bench, frame } from './model.js';
import { Wire } from './wire.js';

const API = '';   // Adresse des Vercel-Projekts, z. B. https://….vercel.app/api/rag
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const de = (x, d = 1) => x.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let acts = [], runs = []; const build = () => { runs = MACHINES.map(m => simulate(m.kind, m.seed, acts.filter(a => a.m === m.id))); }; build();
const by = Object.fromEntries(DOCS.map(d => [d.id, d]));
let n = 170, sel = 1, timer = null, A = null;

/* ---------- 3D ---------- */
function stage(canvas, build, frameFn, cam) {
  let w; try { w = new Wire(canvas, build()); } catch { canvas.remove(); return; }
  let on = false, last = 0, drag = null, dirty = true; const loop = t => { if (!on) return; const dt = Math.min(.05, (t - last) / 1000); last = t; const moving = frameFn(w.parts.map(p => p.p), cam, still ? 0 : dt, !!drag); if (moving || dirty || drag) { w.draw(cam, innerWidth < 700 ? 1 : 1.2); dirty = false; } requestAnimationFrame(loop); };
  new IntersectionObserver(e => { const v = e[0].isIntersecting; if (v && !on) { on = true; dirty = true; last = performance.now(); requestAnimationFrame(loop); } else if (!v) on = false; }).observe(canvas);
  addEventListener('resize', () => { dirty = true; }); canvas.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!drag) return; cam.yaw -= (e.clientX - drag[0]) * .006; cam.pitch = Math.max(.02, Math.min(1.35, cam.pitch + (e.clientY - drag[1]) * .005)); drag = [e.clientX, e.clientY]; });
  for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { drag = null; }); return () => { dirty = true; };
}
const narrow = innerWidth < 700;
stage($('car'), () => { const c = car(); return [c.body, c.engine]; }, (p, c, dt, drag) => { if (!drag) c.yaw += dt * .16; c.fov = innerWidth < innerHeight ? .95 : .5; return dt > 0; }, { yaw: Math.PI - .7, pitch: .2, dist: narrow ? 9.6 : 6.3, fov: .5, target: [0, 0, narrow ? .7 : .52] });
let px = -.3, dir = 1;
const redrawMill = stage($('mill'), () => [frame(), bench(), head(), cutter(), spindle()], (p, c, dt) => {
  const v = A && !A.waiting ? Math.max(0, A.channels.vib.now - 1.4) : 0; px += dir * dt * .11; if (px > .3) dir = -1; if (px < -.3) dir = 1;
  const s = v * .0016, x = dt ? px : -.1, j = () => dt ? (Math.random() - .5) * s : 0; p[3].pos = [x + j(), j(), .1115 + j()]; p[4].pos = [x + j() * .4, j() * .4, .1115]; p[3].rot += dt * 9; return dt > 0;
}, { yaw: -1.08, pitch: .42, dist: 1.75, fov: .5, target: [0, .02, .16] });

/* ---------- Spektrum: eine Linie je fünf Teile. Drehzahl 6000/min, 10 Schneiden, also Zahneingriff bei 1 kHz ---------- */
const hash = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
function ridge() {
  const c = $('ridge'), d = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight, g = c.getContext('2d'); if (c.width !== Math.round(W * d)) { c.width = W * d; c.height = H * d; } g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const kind = MACHINES[sel].kind, rows = runs[sel].rows, L = 48, P = Math.min(420, Math.round(W / 3));
  for (let i = 0; i < L; i++) {
    const part = i * 5, live = part < n, r = rows[part], sev = Math.max(0, r.vib - 1.4), rough = Math.max(0, r.ra - .82), y0 = H * (.16 + .82 * i / (L - 1)), pk = [[1, .075 + .03 * sev + .16 * rough, .022], [2, .038 + .1 * rough, .026], [3, .022 + .07 * rough, .03]];
    if (kind === 'ausbruch') for (let h = 1; h < 10; h++) pk.push([h * .1, .04 * sev, .012]); if (kind === 'lager') pk.push([1.43, .075 * sev, .03], [2.86, .06 * sev, .04], [3.4, .03 * sev, .05]); if (kind === 'aufbau') pk.push([.55, .18 * rough, .16]);
    g.beginPath(); for (let k = 0; k <= P; k++) { const f = k / P * 4; let a = .006 + .009 * hash(i, k); for (const [m, s, w] of pk) a += s * Math.exp(-(((f - m) / w) ** 2)) * (.75 + .5 * hash(i, m * 77)); k ? g.lineTo(k / P * W, y0 - a * H) : g.moveTo(0, y0 - a * H); }
    g.lineTo(W, H + 2); g.lineTo(0, H + 2); g.closePath(); g.fillStyle = '#000'; g.fill(); g.strokeStyle = live ? '#fff' : '#333'; g.lineWidth = live ? 1.1 : .7; g.stroke();
  }
}

/* ---------- Linie ---------- */
$('mach').innerHTML = MACHINES.map((m, i) => `<button type="button" data-i="${i}"><b>${m.id}</b><span>${m.op}</span><span class="st"></span></button>`).join('');
$('charts').innerHTML = Object.entries(CH).map(([c, d]) => `<figure class="chart" data-c="${c}"><figcaption><span>${d.name}</span><b></b></figcaption><svg role="img"></svg></figure>`).join('');
const ICON = { play: '<svg viewBox="0 0 16 16"><path d="M3 1l11 7-11 7z"/></svg>', stop: '<svg viewBox="0 0 16 16"><path d="M2 1h4v14H2zM10 1h4v14h-4z"/></svg>' };
function chart(fig) {
  const c = fig.dataset.c, d = CH[c], svg = fig.querySelector('svg'), W = Math.max(220, svg.clientWidth || 400), H = 150, l = 34, b = 18, x = runs[sel].rows.map(r => r[c]), v = A.channels[c], hi = Math.max(d.limit * 1.1, ...x), lo = c === 'dia' ? Math.min(-4, ...x) : 0, X = i => l + i / (N - 1) * (W - l), Y = y => 4 + (hi - y) / (hi - lo) * (H - b - 4);
  let s = ''; for (const t of c === 'dia' ? [0, d.limit] : [0, d.limit]) s += `<text x="${l - 8}" y="${Y(t) + 4}" text-anchor="end">${t.toLocaleString('de-DE')}</text>`;
  for (const t of [1, 120, 240]) s += `<text x="${X(t - 1)}" y="${H - 1}" text-anchor="${t === 1 ? 'start' : t === 240 ? 'end' : 'middle'}">${t}</text>`;
  s += `<path d="M${l} ${Y(lo)}H${W}" stroke="#444"/><path d="M${l} ${Y(d.limit)}H${W}" stroke="#fff" stroke-dasharray="4 4"/>`; if (v) { const w = BAND * v.sd; s += `<rect x="${l}" width="${W - l}" y="${Y(v.mean + w)}" height="${Math.max(2, Y(v.mean - w) - Y(v.mean + w))}" fill="#fff" opacity=".16"/>`; }
  const mine = acts.filter(a => a.m === MACHINES[sel].id && a.at <= n); if (A.change && !mine.some(a => a.at === A.change)) s += `<path d="M${X(A.change)} 4V${H - b}" stroke="#999" stroke-dasharray="1 3"/><text x="${X(A.change) + 5}" y="14">Wechsel</text>`;
  mine.forEach((a, i) => { s += `<path d="M${X(a.at)} 4V${H - b}" stroke="#fff"/><text x="${X(a.at) + 4}" y="${H - b - 6}" style="fill:#fff">${i + 1}</text>`; });
  s += `<path d="${x.slice(0, n).map((y, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(y).toFixed(1)}`).join('')}" fill="none" stroke="#777" stroke-width=".8"/>`; if (v) s += `<path d="${v.ewma.map((y, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(y).toFixed(1)}`).join('')}" fill="none" stroke="#fff" stroke-width="2"/>`;
  if (v && v.first !== null) { const q = X(v.first), y = Y(v.ewma[v.first]) - 9; s += `<path d="M${q} ${y}l-6-10h12z" fill="#fff"/>`; }
  s += `<path class="cur" stroke="#fff" d=""/>`; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s; svg.setAttribute('aria-label', `${d.name}, ${MACHINES[sel].id}, bis Teil ${n}`);
  const out = fig.querySelector('b'), now = () => { out.textContent = v ? `${de(v.now, d.dec)} ${d.unit}` : d.unit; }; now();
  svg.onpointermove = e => { const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width * W - l) / (W - l) * (N - 1)))); svg.querySelector('.cur').setAttribute('d', `M${X(i)} 4V${H - b}`); out.textContent = `Teil ${i + 1}: ${de(x[i], d.dec)} ${d.unit}`; }; svg.onpointerleave = () => { svg.querySelector('.cur').setAttribute('d', ''); now(); };
}
function render() {
  $('pos').value = n; $('pos').style.setProperty('--p', `${(n - 10) / 2.3}%`); $('posOut').textContent = `Teil ${n} / ${N}`; const as = runs.map(r => analyse(r, n)); A = as[sel];
  $('mach').querySelectorAll('button').forEach((b, i) => { const a = as[i], s = status(a); b.className = s === 'warn' || s === 'limit' ? 'al' : ''; b.setAttribute('aria-pressed', i === sel); b.lastChild.textContent = s === 'ok' ? 'ok' : s === 'fixed' ? 'behoben' : s === 'wait' ? '…' : `${s === 'limit' ? 'Grenzwert' : 'Alarm'} ab ${a.alarm + 1}`; });
  document.querySelectorAll('.chart').forEach(chart); ridge();
  $('table').innerHTML = `<table><thead><tr><th>Teil</th>${Object.values(CH).map(d => `<th>${{ Spindelleistung: 'Leistung', 'Abweichung Durchmesser': 'Durchm.', 'Rauheit Ra': 'Rauheit' }[d.name] || d.name}<br>${d.unit}</th>`).join('')}<th>Temp.<br>°C</th></tr></thead><tbody>${runs[sel].rows.slice(0, n).map((r, i) => `<tr><td>${i + 1}</td>${Object.entries(CH).map(([c, d]) => `<td${!A.waiting && A.channels[c].first !== null && i >= A.channels[c].first && Math.abs(A.channels[c].ewma[i] - A.channels[c].mean) > BAND * A.channels[c].sd ? ' class="over"' : ''}><span>${de(r[c], d.dec)}</span></td>`).join('')}<td>${de(r.temp, 1)}</td></tr>`).reverse().join('')}</tbody></table>`;
  $('q').placeholder = `Kümmer dich um ${MACHINES[sel].id}`; $('reset').hidden = !acts.length;
}
function stop() { clearInterval(timer); timer = null; $('play').innerHTML = ICON.play; $('play').setAttribute('aria-label', 'Abspielen'); }
$('play').onclick = () => { if (timer) return stop(); if (n >= N) n = 10; $('play').innerHTML = ICON.stop; $('play').setAttribute('aria-label', 'Anhalten'); timer = setInterval(() => { n = Math.min(N, n + (still ? 10 : 1)); render(); if (n >= N) stop(); }, still ? 700 : 80); };
$('reset').onclick = () => { stop(); acts = []; n = 170; build(); render(); };
$('pos').oninput = e => { stop(); n = +e.target.value; render(); }; $('mach').onclick = e => { const b = e.target.closest('button'); if (b) { sel = +b.dataset.i; render(); redrawMill && redrawMill(); } };

/* ---------- PDFs ---------- */
const bars = (d, m) => (m || []).map(k => { const [a, b, c, e] = d.lines[k]; return `<i style="left:${(a - .004) * 100}%;top:${(b - .002) * 100}%;width:${(c - a + .008) * 100}%;height:${(e - b + .004) * 100}%"></i>`; }).join('');
$('docs').innerHTML = DOCS.map(d => `<button type="button" data-id="${d.id}"${d.ratio > 1 ? ' class="q"' : ''}><img src="img/${d.id}-s.webp" width="620" height="${Math.round(620 / d.ratio)}" alt="" loading="lazy" decoding="async"><span><b>${d.id}</b><br>${esc(d.title)}</span></button>`).join('');
function open(id, m) {
  const d = by[id]; if (!d) return; $('vt').textContent = `${d.id}  ${d.title}`; $('vp').href = `pdf/${d.id}.pdf`; $('sheet').style.cssText = `aspect-ratio:${d.ratio};width:min(${d.ratio > 1 ? '94vw' : '900px'}, 94vw)`; $('sheet').innerHTML = `<img src="img/${d.id}.webp" alt="${esc(d.lines.map(l => l[4]).join(' '))}">${bars(d, m)}`; if (!$('view').open) $('view').showModal(); $('view').scrollTop = 0;
}
$('docs').onclick = e => { const b = e.target.closest('button'); if (b) open(b.dataset.id); }; $('vc').onclick = () => $('view').close(); $('view').onclick = e => { if (e.target === $('view')) $('view').close(); };

/* ---------- Fragen ---------- */
let seen = {}, ctl = null;
function pages(list) { for (const h of list) { const d = by[h.id]; if (!d || seen[h.id]) continue; seen[h.id] = h.marks || []; $('hits').insertAdjacentHTML('beforeend', `<button type="button" class="page" data-id="${d.id}" style="aspect-ratio:${d.ratio}" aria-label="${d.id} ${esc(d.title)}"><img src="img/${d.id}.webp" alt="">${bars(d, h.marks)}</button>`); } }
const cite = t => esc(t).replace(/\[([^\]]{3,60})\]/g, (m, x) => x.split(/\s*,\s*/).every(i => /^[A-Z0-9]{2}-\d+$/.test(i)) ? x.split(/\s*,\s*/).map(i => seen[i] ? `<a role="button" tabindex="0" data-id="${i}">${i}</a>` : `<s>${i}</s>`).join(', ') : m).replace(/\*\*/g, '');
$('out').onclick = e => { const b = e.target.closest('[data-id]'); if (b) open(b.dataset.id, seen[b.dataset.id]); }; $('out').onkeydown = e => { if (e.key === 'Enter' && e.target.matches('a[data-id]')) e.target.click(); };
const run = to => new Promise(ok => { if (still) { n = to; render(); return ok(); } const t = setInterval(() => { if (n >= to) { clearInterval(t); return ok(); } n++; render(); }, 70); });
const log = t => $('steps').insertAdjacentHTML('beforeend', `<li>${esc(t)}</li>`);
$('ask').onsubmit = async e => {
  e.preventDefault(); if (ctl) ctl.abort(); const my = ctl = new AbortController(), q = $('q').value.trim() || $('q').placeholder; $('q').value = q; stop(); seen = {}; $('steps').innerHTML = ''; $('hits').innerHTML = ''; $('ans').innerHTML = ''; $('out').hidden = false; $('ans').className = 'busy'; let text = '';
  try {
    if (!API) throw Object.assign(new Error('Haiku ist noch nicht verbunden. Rechts stehen die Treffer aus der Suche.'), { local: true });
    const r = await fetch(API, { method: 'POST', signal: my.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ frage: q, maschine: MACHINES[sel].id, teil: n, eingriffe: acts }) });
    if (!r.ok) throw Object.assign(new Error((await r.json().catch(() => ({}))).error || 'Haiku antwortet gerade nicht.'), { local: true });
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '';
    for (;;) { const { done, value } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true }); let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); if (!l) continue; const m = JSON.parse(l);
      if (m.t === 'text') { text += m.d; $('ans').innerHTML = cite(text); } else if (m.t === 'clear') { text = ''; $('ans').innerHTML = ''; } else if (m.t === 'tool' && m.act) { const a = m.act; sel = MACHINES.findIndex(x => x.id === a.m); log(`${a.m}: ${a.text}${a.lock ? `, ${a.lock} gesperrt` : ''}`); acts.push({ m: a.m, at: a.at, art: a.art }); n = a.at; build(); render(); await run(a.n); log(`${a.m} nach 15 Teilen: ${a.ok ? 'wieder in Ordnung' : 'Alarm bleibt'}`); } else if (m.t === 'tool') { if (!m.docs && m.name === 'eingriff') { log(m.note); continue; } log(m.name === 'linie' ? 'Linie gelesen' : m.name === 'messwerte' ? `${m.input.maschine}: ${m.note}` : `Suche: ${m.input.anfrage}`); if (m.docs) pages(m.docs); } else if (m.t === 'error') throw Object.assign(new Error(m.d), { local: !Object.keys(seen).length }); } }
    if (!text) throw new Error('Haiku hat keine Antwort geliefert.');
  } catch (x) {
    if (x.name === 'AbortError') return; if (x.local || x instanceof TypeError) { const a = analyse(runs[sel], n), m = MACHINES[sel].id, about = /\bM[1-6]\b/i.test(q) && !a.waiting && a.findings.length, qq = about ? a.findings.join('. ') : q; if (about) log(`${m}: ${a.findings.join(', ')}`); log(`Suche: ${qq}`); pages(search(qq, 4)); }
    $('ans').textContent = x instanceof TypeError ? 'Haiku ist nicht erreichbar. Rechts stehen die Treffer aus der Suche.' : x.message;
  } finally { if (ctl === my) { ctl = null; $('ans').className = ''; } }
};

stop(); render(); let rw = innerWidth; addEventListener('resize', () => { if (rw !== innerWidth) { rw = innerWidth; render(); } });
