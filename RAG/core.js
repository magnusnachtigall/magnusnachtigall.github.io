// Simulation, Erkennung und Suche. Läuft im Browser und in Node, ohne Abhängigkeiten.
import { DOCS } from './docs.js';

/* ---------- Simulation ---------- */
export const N = 240;
export const CH = {
  power: { name: 'Spindelleistung', unit: 'kW', limit: 12, dec: 1 },
  vib: { name: 'Schwingung', unit: 'mm/s', limit: 4.5, dec: 2 },
  ra: { name: 'Rauheit Ra', unit: 'µm', limit: 1.6, dec: 2 },
  dia: { name: 'Abweichung Durchmesser', unit: 'µm', limit: 12, dec: 1 },
};
export const MACHINES = [
  { id: 'M1', op: 'Deckelseite planfräsen', kind: 'ok', seed: 11 },
  { id: 'M2', op: 'Brennraumseite schlichten', kind: 'verschleiss', seed: 22 },
  { id: 'M3', op: 'Brennraumseite schruppen', kind: 'aufbau', seed: 33 },
  { id: 'M4', op: 'Stirnseite fräsen', kind: 'ausbruch', seed: 44 },
  { id: 'M5', op: 'Ansaugseite fräsen', kind: 'lager', seed: 55 },
  { id: 'M6', op: 'Nockenwellenlager feinbohren', kind: 'thermik', seed: 66 },
];
function rng(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export const ACTS = { werkzeugwechsel: 'Werkzeug gewechselt', kuehlschmierstoff: 'Kühlschmierstoff eingestellt', spindel: 'Spindel getauscht', warmlauf: 'Warmlauf gefahren' };
// acts: Eingriffe [{ at, art }]. Nur der passende Eingriff behebt die Ursache, die anderen ändern nichts oder helfen kurz.
export function simulate(kind, seed, acts = []) {
  const r = rng(seed * 7919 + 13);
  const g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const u = (a, b) => a + (b - a) * r();
  const start = Math.round(u(70, 115)), rate = u(.8, 1.25);
  let change = kind === 'lager' ? Math.round(start + u(45, 65)) : kind === 'ok' ? Math.round(u(90, 150)) : null;
  const rows = [];
  for (const a of acts) if (a.art === 'werkzeugwechsel') change = a.at;
  const FIX = { verschleiss: 'werkzeugwechsel', aufbau: 'kuehlschmierstoff', ausbruch: 'werkzeugwechsel', lager: 'spindel', thermik: 'warmlauf' }[kind];
  const fix = acts.filter(a => a.art === FIX).map(a => a.at).sort((a, b) => a - b)[0] ?? Infinity, swap = kind === 'aufbau' ? Math.max(-1, ...acts.filter(a => a.art === 'werkzeugwechsel').map(a => a.at)) : -1;
  for (let i = 0; i < N; i++) {
    const done = i >= fix, fade = done ? Math.exp(-(i - fix + 1) / 2.5) : 1, t = Math.max(0, (done ? fix : i) - start) * rate * (kind === 'verschleiss' || kind === 'ausbruch' || kind === 'lager' ? (done ? 0 : 1) : 1);
    let power = 9 + .16 * g(), vib = 1.4 + .09 * g(), ra = .8 + .05 * g(), dia = 1.1 * g(), temp = 38 + .4 * g(), cool = 8.4 + .12 * g();
    if (kind === 'verschleiss') { power += .031 * t; ra += .0058 * t; vib += .0035 * t; }
    if (kind === 'aufbau') { const c0 = Math.min(1, t / 45) * fade, s = swap >= 0 && i >= swap ? c0 * Math.min(1, (i - swap) / 12) : c0; cool -= 3.6 * c0; ra += s * (.18 + .3 * Math.abs(g())); power += s * .45 * g(); }
    if (kind === 'ausbruch' && i >= start && !done) { vib += 1.7 * rate; ra += .42; power += .9; }
    if (kind === 'lager') { vib += .021 * t; temp += .022 * t; ra += .0012 * t; }
    if (kind === 'thermik') { const w = 1 - Math.exp(-t / 38); temp += 11 * w; dia += 9.4 * w * rate * fade; }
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
    const over = Math.abs(ew[n - 1] - m) > K * SIG * s && first !== null, level = (mean(x.slice(-8)) - m) / s;
    let eta = null;
    if (over && slope > 0) eta = Math.max(0, Math.ceil((CH[c].limit - ew[n - 1]) / slope));
    out.channels[c] = { mean: m, sd: s, ewma: ew, first, over, slope, step, at, jitter, level, eta, now: ew[n - 1], limitHit: x.findIndex(v => v > CH[c].limit) };
    if (first !== null && (out.alarm === null || first < out.alarm)) out.alarm = first;
  }
  const C = out.channels, temp = rows.map(r => r.temp), cool = mean(rows.slice(-8).map(r => r.cool));
  const dT = mean(temp.slice(-8)) - mean(temp.slice(0, REF));
  const f = [];
  out.active = Object.values(C).some(c => c.over);
  if (out.active) {
    if (C.vib.over && C.vib.step > 6) f.push(`Schwingung springt schlagartig bei Teil ${C.vib.at + 1}`);
    else if (C.vib.over) f.push('Schwingung steigt stetig');
    if (C.power.over || C.power.jitter > 1.8 && cool < 7) f.push(C.power.jitter > 1.8 ? 'Spindelleistung unruhig' : C.power.step > 4 && C.vib.step > 6 ? 'Spindelleistung springt im selben Moment' : 'Spindelleistung steigt stetig über viele Teile');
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
  if (!a.active) return 'fixed';
  return Object.entries(a.channels).some(([c, v]) => v.over && Math.abs(v.now) > CH[c].limit) ? 'limit' : 'warn';
}

/* ---------- Suche über die PDF-Texte: BM25 über Wörter + Ähnlichkeit über Buchstabengruppen ---------- */
const STOP = new Set('der die das und oder ein eine einer eines einem einen ist sind war im in am an auf aus bei mit von vom zu zum zur für den dem des nach vor über unter als auch nicht nur wird werden wie was ich man es sich bis je the los soll tun'.split(' '));
const norm = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
const words = s => (norm(s).match(/[a-z0-9]+/g) || []).filter(w => w.length > 1 && !STOP.has(w));
const stem = w => w.length > 5 ? w.replace(/(ungen|ung|en|er|es|em|e|n|s|t)$/, '') : w;
const grams = s => { const g = []; for (const w of words(s)) { const p = `_${w}_`; for (let i = 0; i + 4 <= p.length; i++) g.push(p.slice(i, i + 4)); } return g; };
const count = a => { const m = new Map(); for (const x of a) m.set(x, (m.get(x) || 0) + 1); return m; };
const BOILER = /^(Beispieldaten|Blatt 1 von 1|Bauteil|Maschine|Stand|Status|Datum|Schicht|Bereich|Maßstab|Werkstoff|Benennung|Zeichnungsnummer|Eröffnet|Nachweis|abgeschlossen|Messwert|Bemerkung)$/;
const TEXT = DOCS.map(d => d.lines.filter(l => !BOILER.test(l[4]) && l[4] !== d.id && l[4] !== d.type).map(l => l[4]).join(' '));

const index = (() => {
  const src = DOCS.map((d, i) => `${d.title} ${TEXT[i]}`), toks = src.map(t => words(t).map(stem)), tf = toks.map(count), avg = mean(toks.map(t => t.length)), df = new Map(), gdf = new Map();
  tf.forEach(m => m.forEach((_, t) => df.set(t, (df.get(t) || 0) + 1)));
  const gt = src.map(t => count(grams(t))); gt.forEach(m => m.forEach((_, t) => gdf.set(t, (gdf.get(t) || 0) + 1)));
  const idf = t => Math.log(1 + DOCS.length / (gdf.get(t) || DOCS.length * 4));
  const vec = m => { const v = new Map(); let s = 0; m.forEach((c, t) => { const x = (1 + Math.log(c)) * idf(t); v.set(t, x); s += x * x; }); s = Math.sqrt(s) || 1; v.forEach((x, t) => v.set(t, x / s)); return v; };
  return { toks, tf, avg, df, vec, gv: gt.map(vec) };
})();
const dot = (v, d) => { let s = 0; v.forEach((x, t) => { const y = d.get(t); if (y) s += x * y; }); return s; };
function bm25(q) {
  const qs = [...new Set(words(q).map(stem))], n = DOCS.length;
  return DOCS.map((_, i) => qs.reduce((s, t) => { const f = index.tf[i].get(t); if (!f) return s; const d = index.df.get(t); return s + Math.log(1 + (n - d + .5) / (d + .5)) * f * 2.2 / (f + 1.2 * (.25 + .75 * index.toks[i].length / index.avg)); }, 0));
}
const ranks = s => { const r = new Map(); s.map((v, i) => [v, i]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).forEach(([, i], k) => r.set(i, k + 1)); return r; };
// Zeilen, die am besten zur Anfrage passen, für die Markierung auf der Seite
function marks(i, v) {
  const s = DOCS[i].lines.map((l, k) => [l[4].length < 18 ? 0 : dot(v, index.vec(count(grams(l[4])))), k]).sort((a, b) => b[0] - a[0]);
  return s.filter(x => x[0] > .05 && x[0] >= s[0][0] * .55).slice(0, 3).map(x => x[1]).sort((a, b) => a - b);
}
export function search(q, k = 5) {
  const v = index.vec(count(grams(q))), a = ranks(bm25(q)), b = ranks(index.gv.map(d => dot(v, d)));
  return DOCS.map((d, i) => ({ i, score: (a.has(i) ? 1 / (20 + a.get(i)) : 0) + (b.has(i) ? 1 / (20 + b.get(i)) : 0) })).filter(x => x.score > 0).sort((x, y) => y.score - x.score).slice(0, k)
    .map(({ i }) => ({ id: DOCS[i].id, type: DOCS[i].type, title: DOCS[i].title, text: TEXT[i], marks: marks(i, v) }));
}
export { DOCS };
