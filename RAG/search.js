import { DOCS } from './docs.js';

const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
/* ---------- Suche über die PDF-Texte: BM25 über Wörter + Ähnlichkeit über Buchstabengruppen ---------- */
const STOP = new Set('der die das und oder ein eine einer eines einem einen ist sind war im in am an auf aus bei mit von vom zu zum zur für den dem des nach vor über unter als auch nicht nur wird werden wie was ich man es sich bis je the los soll tun'.split(' '));
const norm = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
const words = s => (norm(s).match(/[a-z0-9]+/g) || []).filter(w => w.length > 1 && !STOP.has(w));
const stem = w => w.length > 5 ? w.replace(/(ungen|ung|en|er|es|em|e|n|s|t)$/, '') : w;
const grams = s => { const g = []; for (const w of words(s)) { const p = `_${w}_`; for (let i = 0; i + 4 <= p.length; i++) g.push(p.slice(i, i + 4)); } return g; };
const count = a => { const m = new Map(); for (const x of a) m.set(x, (m.get(x) || 0) + 1); return m; };
const BOILER = /^(Beispieldaten|Blatt 1 von 1|Bauteil|Maschine|Stand|Status|Datum|Schicht|Bereich|Maßstab|Werkstoff|Benennung|Zeichnungsnummer|Eröffnet|Station|Nachweis|abgeschlossen|Messwert|Bemerkung)$/;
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
