// Ein Fall = eine Nummer. Daraus entstehen betroffene Station, Ursache und alle Messwerte. Alles simuliert.
export const N = 240;
export const CH = {
  power: { name: 'Spindelleistung', note: 'wie viel Kraft die Maschine braucht', unit: 'kW', limit: 12, dec: 1 },
  vib: { name: 'Schwingung', note: 'wie stark die Maschine vibriert', unit: 'mm/s', limit: 4.5, dec: 2 },
  ra: { name: 'Rauheit', note: 'wie glatt die Fläche wird', unit: 'µm', limit: 1.6, dec: 2 },
  dia: { name: 'Maßabweichung', note: 'Abstand vom Sollmaß', unit: 'µm', limit: 12, dec: 1 },
};
export const STATIONS = [
  { name: 'Fräsen', job: 'Dichtfläche am Zylinderkopf', tool: 'Schneidplatten', hz: [1, 2, 3] },
  { name: 'Bohren', job: 'Zylinder im Motorblock', tool: 'Feinbohrschneide', hz: [.5, 1.5, 2.5, 3.5] },
  { name: 'Honen', job: 'Zylinderwände glatt schleifen', tool: 'Honsteine', hz: [.8, 2.4] },
  { name: 'Schleifen', job: 'Lagerzapfen der Kurbelwelle', tool: 'Schleifscheibe', hz: [1.7, 3.4] },
];
export const ACTS = { werkzeug: 'gewechselt', spindellager: 'Spindellager getauscht', kuehlschmierstoff: 'Kühlschmierstoff nachdosiert', warmlauf: 'Warmlauf gefahren', spannvorrichtung: 'Spannvorrichtung gereinigt', aufnahmekegel: 'Aufnahmekegel gereinigt' };
export const actText = (m, art) => art === 'werkzeug' ? `${STATIONS[m].tool} gewechselt` : ACTS[art];
const FIX = { verschleiss: 'werkzeug', aufbau: 'kuehlschmierstoff', ausbruch: 'werkzeug', lager: 'spindellager', thermik: 'warmlauf', spannung: 'spannvorrichtung', kegel: 'aufnahmekegel' };
// Welche Ursache an welcher Station vorkommen kann. Verschleiß ist am häufigsten.
const COMBOS = [[0, 'verschleiss'], [0, 'verschleiss'], [0, 'ausbruch'], [0, 'aufbau'], [0, 'lager'], [0, 'spannung'], [1, 'verschleiss'], [1, 'verschleiss'], [1, 'kegel'], [1, 'thermik'], [1, 'spannung'], [2, 'verschleiss'], [2, 'verschleiss'], [2, 'verschleiss'], [2, 'aufbau'], [2, 'spannung'], [3, 'verschleiss'], [3, 'verschleiss'], [3, 'aufbau'], [3, 'lager'], [3, 'thermik']];
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const caseOf = id => { const [m, kind] = COMBOS[Math.floor(rng(id * 31 + 7)() * COMBOS.length)]; return { m, kind, fix: FIX[kind] }; };

// acts: Eingriffe [{ at, art }]. Nur der passende Eingriff behebt die Ursache.
export function simulate(id, m, acts = []) {
  const c0 = caseOf(id), kind = c0.m === m ? c0.kind : 'ok', r = rng(id * 7919 + 13 + m * 104729), g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), u = (a, b) => a + (b - a) * r();
  const start = Math.round(u(60, 105)), rate = u(.85, 1.2), swapAt = kind === 'lager' ? start + Math.round(u(6, 12)) : kind === 'kegel' ? start : null;
  const fix = acts.filter(a => a.art === FIX[kind]).map(a => a.at).sort((a, b) => a - b)[0] ?? Infinity, plate = acts.filter(a => a.art === 'werkzeug').map(a => a.at), changes = [swapAt, ...plate].filter(x => x !== null), rows = [];
  for (let i = 0; i < N; i++) {
    const done = i >= fix, fade = done ? Math.exp(-(i - fix + 1) / 2) : 1, t = Math.max(0, Math.min(i, fix) - start) * rate, on = i >= start, q = r(), z = g(), z2 = g();
    let power = 9 + .16 * g(), vib = 1.4 + .09 * g(), ra = .8 + .05 * g(), dia = 1.1 * g(), temp = 38 + .4 * g(), cool = 8.4 + .12 * g();
    if (kind === 'verschleiss' && !done) { power += .045 * t; ra += .0105 * t; vib += .006 * t; }
    if (kind === 'aufbau') { const c = Math.min(1, t / 45) * fade, p = plate.filter(x => x <= i).pop(), s = p === undefined ? c : c * Math.min(1, (i - p) / 14); cool -= 3.8 * c; ra += s * (.38 + .42 * Math.abs(z)); power += s * .5 * z2; }
    if (kind === 'ausbruch' && on && !done) { vib += 2.9 * rate; ra += .62 + .12 * z; power += 1.1; }
    if (kind === 'lager' && !done) { vib += .04 * t; temp += .03 * t; ra += .003 * t; }
    if (kind === 'thermik') { const w = 1 - Math.exp(-t / 34); temp += 11 * w; dia += 14.5 * w * rate * fade; }
    if (kind === 'spannung' && on && !done && q < .34) { dia += (9 + 4 * Math.abs(z)) * (z2 > 0 ? 1 : .9); ra += .1; }
    if (kind === 'kegel' && on && !done) { vib += 1.5 * rate; dia += 11 * rate + 1.5 * z; ra += .12; }
    rows.push({ power, vib, ra, dia, temp, cool });
  }
  return { id, rows, changes, start };
}

/* ---------- Erkennung: Regelkarte (EWMA) gegen die ersten 25 Teile ---------- */
const mean = a => a.reduce((s, x) => s + x, 0) / a.length, sd = a => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const REF = 25, LAM = .2, K = 5, SIG = Math.sqrt(LAM / (2 - LAM)); export const BAND = K * SIG;
const de = (x, d = 1) => x.toFixed(d).replace('.', ',');
export function analyse(run, n) {
  const rows = run.rows.slice(0, n), C = {}, out = { n, channels: C, alarm: null, active: false, findings: [] }; if (n < REF + 5) return { ...out, waiting: true };
  for (const c of Object.keys(CH)) {
    const x = rows.map(r => r[c]), m = mean(x.slice(0, REF)), s = sd(x.slice(0, REF)); let z = m, hit = 0, first = null; const ew = [];
    for (let i = 0; i < n; i++) { z = LAM * x[i] + (1 - LAM) * z; ew.push(z); if (i >= REF) { hit = Math.abs(z - m) > BAND * s ? hit + 1 : 0; if (hit === 3 && first === null) first = i; } }
    const w = x.slice(-24), k = w.length, mx = (k - 1) / 2, my = mean(w), slope = w.reduce((a, y, i) => a + (i - mx) * (y - my), 0) / w.reduce((a, _, i) => a + (i - mx) ** 2, 0);
    let step = 0, at = null; for (let i = Math.max(REF, n - 60); i <= n - 4; i++) { const d = (mean(x.slice(i, i + 4)) - mean(x.slice(i - 4, i))) / s; if (d > step) { step = d; at = i; } }
    const df = a => sd(a.slice(1).map((y, i) => y - a[i])), jitter = df(x.slice(-18)) / df(x.slice(0, REF)), over = first !== null && (Math.abs(ew[n - 1] - m) > BAND * s || jitter > 2.2);
    C[c] = { mean: m, sd: s, ewma: ew, first, over, step, at, jitter, now: ew[n - 1], eta: over && slope > 0 && step < 6 ? Math.max(0, Math.ceil((CH[c].limit - ew[n - 1]) / slope)) : null };
    if (first !== null && (out.alarm === null || first < out.alarm)) out.alarm = first; if (over) out.active = true;
  }
  const temp = mean(rows.slice(-6).map(r => r.temp)), dT = temp - mean(rows.slice(0, REF).map(r => r.temp)), cool = mean(rows.slice(-6).map(r => r.cool)), ch = run.changes.filter(x => x < n), f = out.findings;
  if (out.active) {
    const j = C.dia.jitter > 2.2 && C.vib.step < 5; if (j) f.push('Maß springt bei einzelnen Teilen, ohne Trend');
    if (C.vib.over) f.push(C.vib.step > 6 ? `Schwingung springt schlagartig bei Teil ${C.vib.at + 1} und bleibt hoch` : 'Schwingung steigt stetig');
    if (C.power.over || C.power.jitter > 1.8 && cool < 7) f.push(C.power.jitter > 1.8 && cool < 7 ? 'Spindelleistung unruhig' : C.vib.step > 6 ? 'Spindelleistung springt im selben Moment' : 'Spindelleistung steigt stetig');
    if (C.ra.jitter > 2.2) f.push('Rauheit streut stark von Teil zu Teil'); else if (C.ra.over) f.push('Rauheit erhöht');
    if (cool < 7) f.push(`Kühlschmierstoff nur ${de(cool)} Prozent`);
    if (C.dia.over && !j) f.push(dT > 2 ? `Maß driftet zusammen mit der Spindeltemperatur, plus ${de(dT)} Grad` : 'Maß zu groß');
    const near = ch.find(c => C.vib.at !== null && Math.abs(C.vib.at - c) <= 2 && C.vib.step > 6); if (near !== undefined) f.push(`Der Fehler beginnt genau mit dem Werkzeugwechsel vor Teil ${near + 1}`);
    else if (ch.length && C.vib.over) f.push('Schwingung bleibt nach Werkzeugwechsel erhöht');
    if (!C.power.over && !C.vib.over && !C.ra.over) f.push('Leistung und Schwingung unauffällig');
  }
  return { ...out, temp, dT, cool, changes: ch };
}
// Erster Alarm des Laufs, plus zehn Teile für ein klares Bild: dort hält die Linie an.
export function alarmAt(run) { const a = analyse(run, N).alarm; return a === null ? N : Math.min(N - 60, a + 11); }
// Ausschuss: Teile, bei denen mindestens ein Messwert über dem Grenzwert liegt
export const bad = (run, from = 0) => run.rows.slice(from).filter(r => Object.entries(CH).some(([c, d]) => r[c] > d.limit)).length;
// Brauchbarer Fall: genau eine Station fällt auf und die passende Maßnahme wirkt innerhalb von 20 Teilen.
export function valid(id) {
  const c = caseOf(id), all = STATIONS.map((_, m) => simulate(id, m)), a = analyse(all[c.m], N); if (a.alarm === null || a.alarm < all[c.m].start) return false;
  if (all.some((run, m) => m !== c.m && analyse(run, N).alarm !== null)) return false;
  const n = alarmAt(all[c.m]); return analyse(all[c.m], n).findings.length > 0 && n + 20 < N && !analyse(simulate(id, c.m, [{ at: n, art: c.fix }]), n + 20).active;
}
