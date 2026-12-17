// Simulation, Erkennung und Suche. Läuft im Browser und in Node, ohne Abhängigkeiten.
import { DOCS, CAUSES, QUERIES } from './data.js';

/* ---------- Simulation ---------- */
export const N = 240;
export const CH = {
  power: { name: 'Spindelleistung', unit: 'kW', limit: 12, dec: 1 },
  vib: { name: 'Schwingung', unit: 'mm/s', limit: 4.5, dec: 2 },
  ra: { name: 'Rauheit Ra', unit: 'µm', limit: 1.6, dec: 2 },
  dia: { name: 'Abweichung Durchmesser', unit: 'µm', limit: 12, dec: 1 },
};
export const MACHINES = [
  { id: 'M1', op: 'Dichtfläche planfräsen', kind: 'ok', seed: 11 },
  { id: 'M2', op: 'Dichtfläche planfräsen', kind: 'verschleiss', seed: 22 },
  { id: 'M3', op: 'Brennraumseite fräsen', kind: 'aufbau', seed: 33 },
  { id: 'M4', op: 'Lagergasse fräsen', kind: 'ausbruch', seed: 44 },
  { id: 'M5', op: 'Seitenfläche fräsen', kind: 'lager', seed: 55 },
  { id: 'M6', op: 'Bohrung feinbohren', kind: 'thermik', seed: 66 },
];
function rng(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function simulate(kind, seed) {
  const r = rng(seed * 7919 + 13);
  const g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const u = (a, b) => a + (b - a) * r();
  const start = Math.round(u(70, 115)), rate = u(.8, 1.25);
  const change = kind === 'lager' ? Math.round(start + u(45, 65)) : kind === 'ok' ? Math.round(u(90, 150)) : null;
  const rows = [];
  for (let i = 0; i < N; i++) {
    const t = Math.max(0, i - start) * rate;
    let power = 9 + .16 * g(), vib = 1.4 + .09 * g(), ra = .8 + .05 * g(), dia = 1.1 * g(), temp = 38 + .4 * g(), cool = 8.4 + .12 * g();
    if (kind === 'verschleiss') { power += .031 * t; ra += .0058 * t; vib += .0035 * t; }
    if (kind === 'aufbau') { const s = Math.min(1, t / 45); cool -= 3.6 * s; ra += s * (.18 + .3 * Math.abs(g())); power += s * .45 * g(); }
    if (kind === 'ausbruch' && i >= start) { vib += 1.7 * rate; ra += .42; power += .9; }
    if (kind === 'lager') { vib += .021 * t; temp += .022 * t; ra += .0012 * t; }
    if (kind === 'thermik') { const w = 1 - Math.exp(-t / 38); temp += 11 * w; dia += 9.4 * w * rate; }
    rows.push({ power, vib, ra, dia, temp, cool });
  }
  return { rows, change, start: kind === 'ok' ? null : start };
}

/* ---------- Erkennung: EWMA-Regelkarte je Messgröße ---------- */
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const sd = a => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const REF = 25, LAM = .2, K = 5;           // Referenz: die ersten 25 Teile
const SIG = Math.sqrt(LAM / (2 - LAM));    // Streuung des geglätteten Werts

export const BAND = K * SIG;               // Alarmgrenze der geglätteten Linie in Standardabweichungen

export function analyse(run, upto) {
  const rows = run.rows.slice(0, upto), n = rows.length, out = { n, channels: {}, alarm: null };
  if (n < REF + 5) return { ...out, waiting: true, findings: [] };
  for (const c of Object.keys(CH)) {
    const x = rows.map(r => r[c]), m = mean(x.slice(0, REF)), s = sd(x.slice(0, REF));
    let z = m, hit = 0, first = null; const ew = [];
    for (let i = 0; i < n; i++) {
      z = LAM * x[i] + (1 - LAM) * z; ew.push(z);
      if (i >= REF) { hit = Math.abs(z - m) > K * SIG * s ? hit + 1 : 0; if (hit === 3 && first === null) first = i; }
    }
    const last = x.slice(-30), k = last.length, mx = (k - 1) / 2, my = mean(last);
    const slope = last.reduce((a, y, i) => a + (i - mx) * (y - my), 0) / last.reduce((a, _, i) => a + (i - mx) ** 2, 0);
    // Größter Sprung zwischen zwei Blöcken zu je fünf Teilen
    let step = 0, at = null;
    for (let i = REF; i <= n - 5; i++) { const d = (mean(x.slice(i, i + 5)) - mean(x.slice(i - 5, i))) / s; if (d > step) { step = d; at = i; } }
    const diff = a => sd(a.slice(1).map((y, i) => y - a[i]));
    const jitter = diff(x.slice(-25)) / diff(x.slice(0, REF));
    const over = first !== null, level = (mean(x.slice(-8)) - m) / s;
    let eta = null;
    if (over && slope > 0) eta = Math.max(0, Math.ceil((CH[c].limit - ew[n - 1]) / slope));
    out.channels[c] = { mean: m, sd: s, ewma: ew, first, over, slope, step, at, jitter, level, eta, now: ew[n - 1], limitHit: x.findIndex(v => v > CH[c].limit) };
    if (over && (out.alarm === null || first < out.alarm)) out.alarm = first;
  }
  const C = out.channels, temp = rows.map(r => r.temp), cool = mean(rows.slice(-8).map(r => r.cool));
  const dT = mean(temp.slice(-8)) - mean(temp.slice(0, REF));
  const f = [];
  if (out.alarm !== null) {
    if (C.vib.over && C.vib.step > 6) f.push(`Schwingung springt schlagartig bei Teil ${C.vib.at + 1}`);
    else if (C.vib.over) f.push('Schwingung steigt stetig');
    if (C.power.over || C.power.jitter > 1.8) f.push(C.power.jitter > 1.8 ? 'Spindelleistung unruhig' : C.power.step > 4 && C.vib.step > 6 ? 'Spindelleistung springt im selben Moment' : 'Spindelleistung steigt stetig über viele Teile');
    if (C.ra.jitter > 2.2) f.push('Rauheit streut stark von Teil zu Teil'); else if (C.ra.over) f.push('Rauheit erhöht');
    if (cool < 7) f.push(`Konzentration Kühlschmierstoff niedrig (${cool.toFixed(1).replace('.', ',')} Prozent)`);
    if (C.dia.over) f.push(dT > 4 ? 'Durchmesser driftet zusammen mit der Spindeltemperatur' : 'Durchmesser driftet');
    if (run.change && run.change < n - 5 && C.vib.over) {
      const after = mean(rows.slice(run.change, run.change + 8).map(r => r.vib));
      if ((after - C.vib.mean) / C.vib.sd > 3) f.push('Schwingung bleibt nach Werkzeugwechsel erhöht');
    }
    if (!C.power.over && !C.vib.over && !C.ra.over) f.push('Leistung, Schwingung und Rauheit unauffällig');
  }
  return { ...out, cool, temp: mean(temp.slice(-8)), dT, change: run.change && run.change < n ? run.change : null, findings: f };
}
export function status(a) {
  if (a.waiting) return 'wait';
  if (a.alarm === null) return 'ok';
  return Object.entries(a.channels).some(([c, v]) => v.over && Math.abs(v.now) > CH[c].limit) ? 'limit' : 'warn';
}

/* ---------- Suche: BM25 über Wörter + Ähnlichkeit über Buchstabengruppen ---------- */
const STOP = new Set('der die das und oder ein eine einer eines einem einen ist sind war im in am an auf aus bei mit von vom zu zum zur für den dem des nach vor über unter als auch nicht nur wird werden wie was ich man es sich bis je the'.split(' '));
const norm = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
const words = s => (norm(s).match(/[a-z0-9]+/g) || []).filter(w => w.length > 1 && !STOP.has(w));
const stem = w => w.length > 5 ? w.replace(/(ungen|ung|en|er|es|em|e|n|s|t)$/, '') : w;
const grams = s => { const g = []; for (const w of words(s)) { const p = `_${w}_`; for (let i = 0; i + 4 <= p.length; i++) g.push(p.slice(i, i + 4)); } return g; };
const count = a => { const m = new Map(); for (const x of a) m.set(x, (m.get(x) || 0) + 1); return m; };

const index = (() => {
  const toks = DOCS.map(d => words(`${d.title} ${d.title} ${d.text}`).map(stem));
  const tf = toks.map(count), avg = mean(toks.map(t => t.length)), df = new Map(), gdf = new Map();
  tf.forEach(m => m.forEach((_, t) => df.set(t, (df.get(t) || 0) + 1)));
  const gt = DOCS.map(d => count(grams(`${d.title} ${d.title} ${d.text}`)));
  gt.forEach(m => m.forEach((_, t) => gdf.set(t, (gdf.get(t) || 0) + 1)));
  const idf = t => Math.log(1 + DOCS.length / (gdf.get(t) || DOCS.length * 4));
  const vec = m => { const v = new Map(); let s = 0; m.forEach((c, t) => { const x = (1 + Math.log(c)) * idf(t); v.set(t, x); s += x * x; }); s = Math.sqrt(s) || 1; v.forEach((x, t) => v.set(t, x / s)); return v; };
  return { toks, tf, avg, df, vec, gv: gt.map(vec) };
})();
function bm25(q) {
  const qs = [...new Set(words(q).map(stem))], n = DOCS.length;
  return DOCS.map((_, i) => qs.reduce((s, t) => { const f = index.tf[i].get(t); if (!f) return s; const d = index.df.get(t); return s + Math.log(1 + (n - d + .5) / (d + .5)) * f * 2.2 / (f + 1.2 * (.25 + .75 * index.toks[i].length / index.avg)); }, 0));
}
function ngram(q) { const v = index.vec(count(grams(q))); return index.gv.map(d => { let s = 0; v.forEach((x, t) => { const y = d.get(t); if (y) s += x * y; }); return s; }); }
const ranks = s => { const o = s.map((v, i) => [v, i]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]); const r = new Map(); o.forEach(([, i], k) => r.set(i, k + 1)); return r; };
export function search(q, k = 5, mode = 'hybrid') {
  const a = ranks(bm25(q)), b = ranks(ngram(q));
  return DOCS.map((doc, i) => {
    const w = a.get(i), g = b.get(i);
    const score = (mode !== 'gram' && w ? 1 / (20 + w) : 0) + (mode !== 'word' && g ? 1 / (20 + g) : 0);  // Reciprocal Rank Fusion
    return { doc, score, word: w || null, gram: g || null };
  }).filter(x => x.score > 0).sort((x, y) => y.score - x.score).slice(0, k);
}

/* ---------- Diagnose ohne Sprachmodell: gefundene Dokumente stimmen ab ---------- */
export function diagnose(a) {
  if (!a.findings.length) return { cause: null, hits: [], votes: [] };
  const hits = search(a.findings.join('. '), 6), v = {};
  hits.forEach((h, i) => { if (h.doc.cause) v[h.doc.cause] = (v[h.doc.cause] || 0) + 1 / (i + 1); });   // Platz 1 zählt am meisten
  const sum = Object.values(v).reduce((s, x) => s + x, 0) || 1;
  const votes = Object.entries(v).map(([cause, x]) => ({ cause, share: x / sum })).sort((x, y) => y.share - x.share);
  return { cause: votes[0] ? votes[0].cause : null, hits, votes };
}

/* ---------- Auswertung ---------- */
export function evalSearch() {
  return Object.fromEntries(['word', 'gram', 'hybrid'].map(mode => {
    let h1 = 0, h3 = 0, mrr = 0;
    for (const [q, rel] of QUERIES) { const i = search(q, 10, mode).findIndex(h => rel.includes(h.doc.id)); if (i === 0) h1++; if (i >= 0 && i < 3) h3++; if (i >= 0) mrr += 1 / (i + 1); }
    const n = QUERIES.length; return [mode, { h1: h1 / n, h3: h3 / n, mrr: mrr / n, n }];
  }));
}
export function evalRuns(per = 50, base = 1000) {
  const kinds = Object.keys(CAUSES), res = { per, falseAlarms: 0, causes: {} }; let lead = [];
  for (let i = 0; i < per; i++) if (analyse(simulate('ok', base + i), N).alarm !== null) res.falseAlarms++;
  for (const kind of kinds) {
    let found = 0, right = 0, soon = 0;
    for (let i = 0; i < per; i++) {
      const run = simulate(kind, base + 100 * (kinds.indexOf(kind) + 1) + i), full = analyse(run, N);
      if (full.alarm === null || full.alarm < run.start) continue;
      found++;
      const early = analyse(run, Math.min(N, full.alarm + 11));   // Stand 10 Teile nach dem Alarm
      if (diagnose(early).cause === kind) soon++;
      if (kind === 'verschleiss') { const lim = Math.min(...Object.values(full.channels).map(c => c.limitHit).filter(x => x >= 0)); if (isFinite(lim)) lead.push(lim - full.alarm); }
      if (diagnose(full).cause === kind) right++;
    }
    res.causes[kind] = { found, right, soon };
  }
  lead.sort((a, b) => a - b);
  res.lead = { n: lead.length, median: lead[lead.length >> 1], min: lead[0] };
  return res;
}
