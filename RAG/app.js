import { N, CH, MACHINES, simulate, analyse, status, search, diagnose, evalSearch, evalRuns, BAND } from './core.js';
import { DOCS, CAUSES } from './data.js';
import { ask, docById } from './agent.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const de = (x, d = 1) => x.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = x => `${Math.round(x * 100)} %`;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const runs = MACHINES.map(m => simulate(m.kind, m.seed));
let n = 160, sel = 1, mode = 'local', timer = null, ctl = null;

/* ---------- Titelbild: ein Schwingungsspektrum je Teil, mit wachsendem Verschleiß ---------- */
function ridge(c) {
  const b = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), W = b.width, H = b.height;
  c.width = W * d; c.height = H * d; const g = c.getContext('2d'); g.scale(d, d);
  const L = 46, P = 220, noise = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < L; i++) {
    const t = i / (L - 1), w = t * t, y0 = H * (.2 + .74 * t);
    g.beginPath();
    for (let k = 0; k <= P; k++) {
      const x = k / P; let a = .012 * noise(i, k);
      for (const [f, amp, s] of [[.3, .10, .012], [.46, .06, .014], [.61, .17, .011], [.78, .08, .016], [.9, .05, .02]]) a += amp * (.14 + 1.15 * w) * Math.exp(-(((x - f) / (s * (1 + w))) ** 2)) * (.7 + .6 * noise(i, f * 999));
      a += .03 * w * noise(i + 9, k);
      k ? g.lineTo(x * W, y0 - a * H) : g.moveTo(0, y0 - a * H);
    }
    g.lineTo(W, H + 4); g.lineTo(0, H + 4); g.closePath(); g.fillStyle = '#2350D8'; g.fill();
    g.strokeStyle = `rgba(244,246,255,${.35 + .6 * t})`; g.lineWidth = 1.3; g.stroke();
  }
}

/* ---------- Maschinen ---------- */
const ST = { ok: '✓ unauffällig', warn: '▲ Alarm', limit: '▲ über Grenzwert', wait: '… lernt Referenz' };
$('mach').innerHTML = MACHINES.map((m, i) => `<button type="button" data-i="${i}"><b>${m.id}</b><span class="st"></span><span class="op">${m.op}</span></button>`).join('');
$('charts').innerHTML = Object.entries(CH).map(([c, d]) => `<figure class="chart" data-c="${c}"><figcaption><span>${d.name}</span><span></span></figcaption><svg role="img"></svg><div class="tip" hidden></div></figure>`).join('');

function drawChart(fig, a) {
  const c = fig.dataset.c, d = CH[c], svg = fig.querySelector('svg'), W = Math.max(260, svg.clientWidth || 500), H = 170, l = 34, b = 20, rows = runs[sel].rows;
  const all = rows.map(r => r[c]), dia = c === 'dia', hi = Math.max(d.limit * 1.12, ...all), lo = dia ? Math.min(-4, ...all) : 0;
  const X = i => l + i / (N - 1) * (W - l - 4), Y = v => 6 + (hi - v) / (hi - lo) * (H - b - 6), v = a.channels[c];
  let s = `<line x1="${l}" x2="${W}" y1="${Y(lo)}" y2="${Y(lo)}" stroke="rgba(244,246,255,.3)"/>`;
  for (const t of dia ? [0, d.limit] : [0, d.limit / 2, d.limit]) s += `<text x="${l - 8}" y="${Y(t) + 4}" text-anchor="end">${t.toLocaleString('de-DE', { maximumFractionDigits: 2 })}</text>`;
  for (const t of [1, 60, 120, 180, 240]) s += `<text x="${X(t - 1)}" y="${H - 3}" text-anchor="${t === 1 ? 'start' : t === 240 ? 'end' : 'middle'}">${t === 1 ? 'Teil 1' : t}</text>`;
  if (v) { const w = BAND * v.sd; s += `<rect x="${l}" width="${W - l}" y="${Y(v.mean + w)}" height="${Math.max(2, Y(v.mean - w) - Y(v.mean + w))}" fill="#F4F6FF" opacity=".14"/>`; }
  s += `<line x1="${l}" x2="${W}" y1="${Y(d.limit)}" y2="${Y(d.limit)}" stroke="#F4F6FF" stroke-dasharray="5 4" opacity=".85"/>`;
  if (a.change) s += `<line x1="${X(a.change)}" x2="${X(a.change)}" y1="6" y2="${H - b}" stroke="#F4F6FF" stroke-width="2" stroke-dasharray="2 3" opacity=".8"/>`;
  for (let i = 0; i < Math.min(n, N); i++) s += `<circle cx="${X(i).toFixed(1)}" cy="${Y(all[i]).toFixed(1)}" r="1.3" fill="#F4F6FF" opacity=".42"/>`;
  if (v) s += `<path d="${v.ewma.map((y, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(y).toFixed(1)}`).join('')}" fill="none" stroke="#F4F6FF" stroke-width="2" stroke-linejoin="round"/>`;
  if (v && v.first !== null) { const x = X(v.first), y = Y(v.ewma[v.first]) - 10; s += `<path d="M${x} ${y - 11}l7 12h-14z" fill="#FFE27A" stroke="#2350D8" stroke-width="2" paint-order="stroke"/>`; }
  s += `<line class="cur" y1="6" y2="${H - b}" stroke="#F4F6FF" hidden visibility="hidden"/>`;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
  svg.setAttribute('aria-label', `${d.name} der Maschine ${MACHINES[sel].id} bis Teil ${n}${v && v.first !== null ? `, Alarm ab Teil ${v.first + 1}` : ', kein Alarm'}`);
  fig.querySelector('figcaption span:last-child').textContent = v ? `${de(v.now, d.dec)} ${d.unit}` : d.unit;
  const tip = fig.querySelector('.tip'), cur = svg.querySelector('.cur');
  svg.onpointermove = e => {
    const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width * W - l) / (W - l - 4) * (N - 1))));
    cur.setAttribute('x1', X(i)); cur.setAttribute('x2', X(i)); cur.setAttribute('visibility', 'visible'); cur.removeAttribute('hidden');
    tip.hidden = false; tip.textContent = `Teil ${i + 1}: ${de(all[i], d.dec)} ${d.unit}`; tip.style.left = `${Math.max(70, Math.min(r.width - 70, X(i) / W * r.width))}px`;
  };
  svg.onpointerleave = () => { tip.hidden = true; cur.setAttribute('visibility', 'hidden'); };
}
function table() {
  if (!document.querySelector('.data').open) return;
  $('table').innerHTML = `<table><thead><tr><th>Teil</th>${Object.values(CH).map(d => `<th>${d.name} (${d.unit})</th>`).join('')}</tr></thead><tbody>${runs[sel].rows.slice(0, n).map((r, i) => `<tr><td>${i + 1}</td>${Object.entries(CH).map(([c, d]) => `<td>${de(r[c], d.dec)}</td>`).join('')}</tr>`).reverse().join('')}</tbody></table>`;
}
function render() {
  $('pos').value = n; $('posOut').textContent = `Teil ${n} von ${N}`;
  const as = runs.map(r => analyse(r, n));
  $('mach').querySelectorAll('button').forEach((b, i) => { const s = status(as[i]); b.className = s; b.setAttribute('aria-pressed', i === sel); b.querySelector('.st').textContent = ST[s]; });
  const a = as[sel], m = MACHINES[sel];
  $('detName').textContent = `${m.id}, ${m.op}`;
  const next = Object.entries(a.channels).filter(([c, v]) => v.eta !== null && v.eta > 0 && v.eta < 300).sort((x, y) => x[1].eta - y[1].eta)[0];
  $('detText').textContent = a.waiting ? 'Die Referenz aus den ersten Teilen fehlt noch.' : a.alarm === null ? 'Alle Werte liegen im normalen Bereich.' : `Alarm ab Teil ${a.alarm + 1}. ${a.findings.join('. ')}.${next ? ` Geht es so weiter, erreicht ${CH[next[0]].name} in etwa ${next[1].eta} Teilen den Grenzwert.` : ''}`;
  document.querySelectorAll('.chart').forEach(f => drawChart(f, a)); table(); formText();
}
function stop() { clearInterval(timer); timer = null; $('play').textContent = 'Abspielen'; }
$('play').onclick = () => { if (timer) return stop(); if (n >= N) n = 10; $('play').textContent = 'Anhalten'; timer = setInterval(() => { n = Math.min(N, n + (still ? 10 : 1)); render(); if (n >= N) stop(); }, still ? 700 : 70); };
$('pos').oninput = e => { stop(); n = +e.target.value; render(); };
$('mach').onclick = e => { const b = e.target.closest('button'); if (b) { sel = +b.dataset.i; $('q').value = ''; render(); } };
document.querySelector('.data').ontoggle = table;

/* ---------- Agent ---------- */
function formText() {
  const id = MACHINES[sel].id;
  $('go').textContent = ctl ? 'Abbrechen' : mode === 'local' ? `${id} untersuchen` : 'Claude fragen';
  $('modeHint').textContent = mode === 'local' ? 'Fester Ablauf, sofort und kostenlos. Die gefundenen Dokumente stimmen über die Ursache ab.' : 'Claude wählt selbst, welche Daten es ansieht und wonach es sucht.';
  $('claudeBox').hidden = mode === 'local';
  $('q').placeholder = `Was ist mit ${id} los und was soll ich tun?`;
}
document.querySelector('.seg').onclick = e => { const b = e.target.closest('button'); if (!b || ctl) return; mode = b.dataset.mode; document.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-pressed', x === b)); formText(); };
const cite = (id, seen) => { const ok = docById(id) && (!seen || seen.has(id)); return ok ? `<button type="button" class="cite" data-doc="${id}">${id}</button>` : `<span class="cite bad" title="Dieses Dokument wurde nicht gefunden">${esc(id)}</span>`; };
const step = (k, title, text) => `<li><span class="n">${k}</span><div><b>${esc(title)}</b><p>${text}</p></div></li>`;
const wait = ms => new Promise(r => setTimeout(r, still ? 0 : ms));
// Erster Satz nach "Maßnahme:" im Dokument, also ein wörtlicher Auszug
const action = d => { const m = d.text.match(/(?:Maßnahme|Abstellmaßnahme): (.+)$/); return m ? m[1] : null; };

async function local() {
  const a = analyse(runs[sel], n), m = MACHINES[sel], out = $('out'); out.innerHTML = '<ol class="steps"></ol>'; const ol = out.firstChild;
  if (a.waiting || a.alarm === null) { ol.innerHTML = step(1, 'Messwerte ausgewertet', a.waiting ? 'Noch zu wenige Teile für eine Referenz.' : 'Keine Messgröße ist auffällig.'); out.insertAdjacentHTML('beforeend', `<div class="ans"><h3>${a.waiting ? 'Noch keine Aussage möglich' : 'Kein Handlungsbedarf'}</h3><p>${a.waiting ? 'Spul weiter vor, bis mindestens 30 Teile gefertigt sind.' : `${m.id} läuft bis Teil ${n} unauffällig.`}</p></div>`); return; }
  ol.innerHTML = step(1, 'Messwerte ausgewertet', `Alarm ab Teil ${a.alarm + 1}`); await wait(350);
  ol.insertAdjacentHTML('beforeend', step(2, 'Suchanfrage gebildet', esc(a.findings.join('. ')))); await wait(350);
  const r = diagnose(a); ol.insertAdjacentHTML('beforeend', step(3, 'Dokumente gefunden', r.hits.map(h => cite(h.doc.id)).join(' '))); await wait(350);
  const top = r.votes[0], src = r.hits.filter(h => h.doc.cause === r.cause), act = src.find(h => action(h.doc)), sure = top.share >= .5;
  out.insertAdjacentHTML('beforeend', `<div class="ans"><h3>${sure ? '' : 'Unklar, am ehesten: '}${CAUSES[r.cause]}</h3>${sure ? '' : '<p>Die Dokumente deuten in verschiedene Richtungen. Mehr Teile abwarten oder vor Ort prüfen.</p>'}<div class="votes" style="margin-top:1rem">${r.votes.map(v => `<div class="vote"><span>${CAUSES[v.cause]}</span><span>${pct(v.share)}</span><i style="width:${v.share * 100}%"></i></div>`).join('')}</div>${act ? `<p><b>Empfehlung aus ${cite(act.doc.id)}</b><br>${esc(action(act.doc))}</p>` : ''}<p class="fine">Prozentwerte sind Stimmanteile der gefundenen Dokumente, keine Wahrscheinlichkeiten. Entscheiden muss ein Mensch.</p></div>`);
}
const TN = { uebersicht: 'Übersicht abgerufen', maschinendaten: 'Messdaten ausgewertet', werkzeughistorie: 'Werkzeughistorie geprüft', wissen_suchen: 'Wissensbasis durchsucht' };
function md(t, seen) {
  const inl = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]/g, (m, x) => /^[A-Z0-9]{2}-\d+(\s*,\s*[A-Z0-9]{2}-\d+)*$/.test(x) ? x.split(/\s*,\s*/).map(i => cite(i, seen)).join(' ') : m);
  const item = /^\s*([-*]|\d+\.)\s+/; let h = '', list = false;
  for (const line of t.split('\n')) {
    const li = item.test(line); if (list && !li) { h += '</ul>'; list = false; }
    if (!line.trim()) continue;
    if (li) { if (!list) { h += '<ul class="dots">'; list = true; } h += `<li>${inl(line.replace(item, ''))}</li>`; }
    else h += `<p>${inl(line.replace(/^#+\s*/, ''))}</p>`;
  }
  return h + (list ? '</ul>' : '');
}
async function claude() {
  const key = $('key').value.trim(), out = $('out');
  if (!key) { out.innerHTML = '<p class="err">Für Claude brauchst du einen API-Key. Ohne Key geht „Ohne KI-Modell“.</p>'; $('key').focus(); return; }
  out.innerHTML = '<ol class="steps"></ol><p class="hint" id="busy">Claude arbeitet …</p>'; const ol = out.firstChild; let k = 0;
  ctl = new AbortController(); formText();
  try {
    const r = await ask({ key, model: $('model').value, signal: ctl.signal, ctx: { runs, n }, question: `${$('q').value.trim() || $('q').placeholder}\n\nIm Blick ist gerade Maschine ${MACHINES[sel].id}, Stand Teil ${n}.`,
      onStep: (name, input, res) => ol.insertAdjacentHTML('beforeend', step(++k, TN[name] || name, name === 'wissen_suchen' ? `„${esc(input.anfrage)}“<br>${res.map(d => cite(d.nummer)).join(' ')}` : name === 'maschinendaten' ? `${esc(input.maschine)}: ${esc((res.auffaelligkeiten || []).join('. ') || res.hinweis || 'unauffällig')}` : name === 'werkzeughistorie' ? `${esc(input.maschine)}: ${res.wechsel && res.wechsel.length ? `Wechsel vor Teil ${res.wechsel[0].vor_teil}, Schwingung ${de(res.wechsel[0].schwingung_davor, 2)} → ${res.wechsel[0].schwingung_danach === null ? '?' : de(res.wechsel[0].schwingung_danach, 2)} mm/s` : 'kein Wechsel'}` : 'Alle sechs Maschinen')) });
    out.insertAdjacentHTML('beforeend', `<div class="ans">${md(r.text, r.seen)}<p class="fine">${r.cut ? 'Die Antwort wurde wegen der Länge abgeschnitten. ' : ''}${r.tokens.toLocaleString('de-DE')} Tokens verbraucht. Claude kann sich irren, entscheiden muss ein Mensch.</p></div>`);
  } catch (e) { out.insertAdjacentHTML('beforeend', `<p class="err">${e.name === 'AbortError' ? 'Abgebrochen.' : e instanceof TypeError ? 'Keine Verbindung zu Anthropic.' : esc(e.message)}</p>`); }
  finally { const b = $('busy'); if (b) b.remove(); ctl = null; formText(); }
}
let busy = false;
$('form').onsubmit = async e => { e.preventDefault(); if (ctl) return ctl.abort(); if (busy) return; busy = true; stop(); try { await (mode === 'local' ? local() : claude()); } finally { busy = false; } };

/* ---------- Wissensbasis ---------- */
let showAll = false;
function docs(openId) {
  const q = $('s').value.trim(), hits = q ? search(q, 6) : null;
  const list = hits || (showAll ? DOCS : DOCS.slice(0, 5)).map(doc => ({ doc }));
  $('docs').innerHTML = list.length ? list.map(h => `<details id="d-${h.doc.id}"${h.doc.id === openId ? ' open' : ''}><summary><span class="num">${h.doc.id}</span><b>${h.doc.title}</b><span class="why">${hits ? `Wörter: ${h.word ? `Platz ${h.word}` : '–'}, Wortteile: ${h.gram ? `Platz ${h.gram}` : '–'}` : h.doc.type}</span></summary><p>${h.doc.text}</p></details>`).join('') : '<p style="padding:1rem 0">Dazu steht nichts in der Wissensbasis.</p>';
  $('more').hidden = !!hits || showAll;
}
$('docCount').textContent = `${DOCS.length} kurze Dokumente, wie sie in einer Fertigung anfallen. Such so, wie man es in der Werkstatt sagen würde.`;
$('sugg').innerHTML = ['Fräser braucht immer mehr Strom', 'Vibration geht nach dem Werkzeugtausch nicht weg', 'Bohrung morgens zu groß'].map(x => `<button type="button">${x}</button>`).join('');
$('sugg').onclick = e => { const b = e.target.closest('button'); if (b) { $('s').value = b.textContent; docs(); } };
$('s').oninput = () => docs(); $('more').onclick = () => { showAll = true; docs(); };
document.addEventListener('click', e => { const c = e.target.closest('[data-doc]'); if (!c) return; $('s').value = ''; showAll = true; docs(c.dataset.doc); $(`d-${c.dataset.doc}`).scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); });

/* ---------- Auswertung ---------- */
function evaluate() {
  const s = evalSearch(), r = evalRuns(50), C = Object.entries(r.causes), tot = C.length * r.per, sum = k => C.reduce((x, [, v]) => x + v[k], 0);
  $('figs').innerHTML = `<div><b>${sum('found')} / ${tot}</b><p>Fehler erkannt, bei ${r.falseAlarms} ${r.falseAlarms === 1 ? 'Fehlalarm' : 'Fehlalarmen'} in ${r.per} gesunden Läufen</p></div><div><b>${r.lead.median} Teile</b><p>Vorwarnung bei Verschleiß, bevor der erste Grenzwert fällt (Median aus ${r.lead.n} Läufen)</p></div><div><b>${pct(sum('soon') / sum('found'))}</b><p>richtige Ursache schon 10 Teile nach dem Alarm, ohne KI-Modell</p></div>`;
  const M = { word: 'Nur Wörter', gram: 'Nur Wortteile', hybrid: 'Beides kombiniert' };
  $('tabs').innerHTML = `<div><h3>Ursache getroffen</h3><table><thead><tr><th>Ursache</th><th>10 Teile nach Alarm</th><th>am Ende</th></tr></thead><tbody>${C.map(([c, v]) => `<tr><td>${CAUSES[c]}</td><td>${v.soon} / ${v.found}</td><td>${v.right} / ${v.found}</td></tr>`).join('')}</tbody></table><p class="hint" style="margin-top:.8rem">Beim Lagerschaden fällt die Abstimmung knapp aus. Eindeutig wird er erst, wenn die Schwingung einen Werkzeugwechsel übersteht.</p></div><div><h3>Suche mit ${s.hybrid.n} Testfragen</h3><table><thead><tr><th>Verfahren</th><th>Treffer auf Platz 1</th><th>unter den ersten 3</th></tr></thead><tbody>${Object.entries(s).map(([k, v]) => `<tr><td>${M[k]}</td><td>${pct(v.h1)}</td><td>${pct(v.h3)}</td></tr>`).join('')}</tbody></table></div>`;
}

render(); docs(); ridge($('ridge'));
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; render(); ridge($('ridge')); });
setTimeout(evaluate, 60);
