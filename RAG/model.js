// Strichmodelle: Auto mit Motor, Zylinderkopf, Fräsmaschine. Maße in Metern, x nach hinten, y seitlich, z oben.
function pchip(t) {
  const n = t.length, h = [], d = [], m = [];
  for (let i = 0; i < n - 1; i++) { h[i] = t[i + 1][0] - t[i][0]; d[i] = (t[i + 1][1] - t[i][1]) / h[i]; }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return x => {
    if (x <= t[0][0]) return t[0][1]; if (x >= t[n - 1][0]) return t[n - 1][1];
    let i = 0; while (x > t[i + 1][0]) i++;
    const s = (x - t[i][0]) / h[i], a = s * s * (3 - 2 * s), b = s * s * s - 2 * s * s + s, c = s * s * s - s * s;
    return t[i][1] + a * (t[i + 1][1] - t[i][1]) + h[i] * (b * m[i] + c * m[i + 1]);
  };
}
export class Part {
  constructor() { this.lines = []; this.tris = []; this.pos = [0, 0, 0]; this.rot = 0; this.axis = 'z'; this.k = 1; }
  line(p, a = .9, x = .1) { if (p.length > 1) this.lines.push({ p, a, x }); return this; }
  quad(a, b, c, d) { this.tris.push(a, b, c, a, c, d); return this; }
  box(x0, y0, z0, x1, y1, z1, a = .9, x = .1) {
    const v = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0];
    for (const k of [0, 1]) this.line([v(0, 0, k), v(1, 0, k), v(1, 1, k), v(0, 1, k), v(0, 0, k)], a, x);
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) this.line([v(i, j, 0), v(i, j, 1)], a, x);
    const e = .0012, w = (i, j, k) => [i ? x1 - e : x0 + e, j ? y1 - e : y0 + e, k ? z1 - e : z0 + e];
    this.quad(w(0,0,0),w(1,0,0),w(1,1,0),w(0,1,0)).quad(w(0,0,1),w(1,0,1),w(1,1,1),w(0,1,1)).quad(w(0,0,0),w(1,0,0),w(1,0,1),w(0,0,1)).quad(w(0,1,0),w(1,1,0),w(1,1,1),w(0,1,1)).quad(w(0,0,0),w(0,1,0),w(0,1,1),w(0,0,1)).quad(w(1,0,0),w(1,1,0),w(1,1,1),w(1,0,1));
    return this;
  }
  // Drehkörper: Profil [[r, h], …] entlang einer Achse
  turn(axis, c, prof, { seg = 40, ribs = 8, a = .9, x = .1, solid = true } = {}) {
    const at = (r, h, t) => { const u = r * Math.cos(t), v = r * Math.sin(t); return axis === 'z' ? [c[0] + u, c[1] + v, c[2] + h] : axis === 'y' ? [c[0] + u, c[1] + h, c[2] + v] : [c[0] + h, c[1] + u, c[2] + v]; };
    const T = i => i / seg * Math.PI * 2;
    prof.forEach(([r, h]) => { if (r > 1e-4) this.line(Array.from({ length: seg + 1 }, (_, i) => at(r, h, T(i))), a, x); });
    for (let i = 0; i < ribs; i++) this.line(prof.map(([r, h]) => at(r, h, i / ribs * Math.PI * 2)), a * .6, x * .6);
    if (solid) for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < seg; i++) { const s = .997; this.quad(at(prof[k][0] * s, prof[k][1], T(i)), at(prof[k][0] * s, prof[k][1], T(i + 1)), at(prof[k + 1][0] * s, prof[k + 1][1], T(i + 1)), at(prof[k + 1][0] * s, prof[k + 1][1], T(i))); }
    return this;
  }
  circle(axis, c, r, a = .9, x = .1, seg = 32) { return this.turn(axis, c, [[r, 0]], { seg, ribs: 0, a, x, solid: false }); }
}
const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [d, e] = poly[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const smooth = (pts, k = 8, closed = false) => {
  const n = pts.length, P = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))], o = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let j = 0; j < k; j++) { const t = j / k, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2); o.push(b.map((_, q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); }
  o.push(P(closed ? 0 : n - 1).slice()); return o;
};
const dense = (pts, s = .03) => { const o = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(...a.map((v, q) => b[q] - v)) / s)); for (let j = 1; j <= n; j++) o.push(a.map((v, q) => v + (b[q] - v) * j / n)); } return o; };

/* ---------- Karosserie ---------- */
const top = pchip([[-2.32,.5],[-2.29,.61],[-2.2,.695],[-1.9,.785],[-1.5,.855],[-1,.915],[-.74,.95],[-.34,1.17],[.0,1.325],[.35,1.385],[.75,1.38],[1.1,1.315],[1.5,1.165],[1.8,1.045],[2,1.015],[2.2,.99],[2.27,.88],[2.31,.62]]);
const bot = pchip([[-2.32,.44],[-2.24,.25],[-1.95,.185],[0,.175],[1.8,.2],[2.2,.31],[2.31,.5]]);
const plan = pchip([[-2.32,.34],[-2.28,.56],[-2.18,.715],[-2,.815],[-1.5,.9],[-.5,.915],[.8,.915],[1.5,.915],[2,.86],[2.2,.765],[2.28,.6],[2.31,.36]]);
const sec = pchip([[.17,.9],[.3,.965],[.5,.992],[.64,1],[.78,.99],[.9,.955],[1,.895],[1.15,.8],[1.3,.7],[1.4,.62]]);
const CR = .07, KE = 4;
const edge = x => Math.max(bot(x) + .02, top(x) - CR), We = x => plan(x) * sec(edge(x));
const half = (x, z) => { const zt = top(x), zb = bot(x), ze = edge(x); if (z >= zt || z <= zb) return 0; return z > ze ? We(x) * Math.pow((zt - z) / (zt - ze), 1 / KE) : plan(x) * sec(z); };
const topz = (x, y) => top(x) - (top(x) - edge(x)) * Math.pow(Math.min(1, Math.abs(y) / We(x)), KE);
const endx = (y, z, rear) => { let a = rear ? 2.32 : -2.33, b = rear ? 1.5 : -1.5; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; half(m, z) >= Math.max(.02, Math.abs(y)) ? b = m : a = m; } return b; };
const AX = [-1.46, 1.36], WR = .335, WZ = .335, AR = .395;
const DLO = smooth([[-.5,.945],[.3,.955],[1.1,.975],[1.47,1.0],[1.36,1.1],[1.08,1.215],[.6,1.285],[.2,1.28],[-.02,1.215],[-.28,1.07]], 6, true);

export function car() {
  const b = new Part(), eng = new Part();
  const both = (pts, a, x) => { b.line(pts, a, x); b.line(pts.map(([p, q, r]) => [p, -q, r]), a, x); };
  const S = (pts, a = .95, x = .07) => both(dense(pts).map(([x0, z]) => [x0, half(x0, z), z]), a, x);               // Seite (x, z)
  const T = (pts, a = .95, x = .07, sym = true) => { const p = dense(pts).map(([x0, y]) => [x0, y, topz(x0, y)]); sym ? both(p, a, x) : b.line(p, a, x); }; // oben (x, y)
  const E = (rear, pts, a = .95, x = .06, sym = true) => { const p = dense(pts, .02).map(([y, z]) => [endx(y, z, rear), y, z]); sym ? both(p, a, x) : b.line(p, a, x); }; // Front, Heck (y, z)
  const arch = (c, r, f = -18, t = 198) => Array.from({ length: 41 }, (_, i) => { const w = (f + (t - f) * i / 40) * Math.PI / 180; return [c + r * Math.cos(w), WZ + r * Math.sin(w)]; });

  // Flächennetz, schwach
  for (let x = -2.2; x <= 2.21; x += .1) {
    const ze = edge(x), zb = bot(x), p = []; let run = [];
    const flush = () => { if (run.length > 1) both(run, .17, .025); run = []; };
    for (let i = 0; i <= 26; i++) { const z = zb + .01 + (ze - zb - .01) * i / 26; if (AX.some(c => Math.hypot(x - c, z - WZ) < AR) || inside(DLO, x, z)) { flush(); continue; } run.push([x, half(x, z), z]); }
    for (let i = 1; i <= 16; i++) { const y = We(x) * (1 - i / 16); run.push([x, y, topz(x, y)]); } flush();
  }
  for (const z of [.3, .42, .54, .66]) { let r = []; for (let x = -2.28; x <= 2.27; x += .03) { const ok = half(x, z) > 0 && !AX.some(c => Math.hypot(x - c, z - WZ) < AR); if (ok) r.push([x, half(x, z), z]); if ((!ok || x > 2.24) && r.length) { both(r, .15, .02); r = []; } } }
  for (const f of [.25, .5, .75]) both(Array.from({ length: 90 }, (_, i) => { const x = -2.25 + i * .05; return [x, We(x) * f, topz(x, We(x) * f)]; }), .13, .02);

  // Umriss und Seitenlinien
  b.line(Array.from({ length: 160 }, (_, i) => { const x = -2.32 + 4.63 * i / 159; return [x, 0, top(x)]; }), .3, .04);
  S([[-2.2,.655],[-1.6,.735],[-.6,.785],[.6,.805],[1.6,.845],[2.2,.865]], .85);
  S([[-.98,.335],[-.4,.32],[.5,.335],[.9,.375]], .6);
  S([[-1.04,.2],[-.5,.185],[.5,.185],[.95,.2]], .95); S([[-1.03,.245],[.93,.245]], .5);
  for (const c of AX) { S(arch(c, AR), 1, .1); S(arch(c, AR + .025, -14, 194), .45, .04); }
  S(DLO, 1, .1); S(smooth([[-.44,.965],[.3,.975],[1.08,.993],[1.41,1.013],[1.32,1.092],[1.06,1.196],[.6,1.262],[.2,1.257],[.0,1.196],[-.25,1.062]], 6, true), .5, .05);
  S([[.33,.96],[.36,1.27]], .9); S([[.4,.96],[.42,1.27]], .9); S([[1.13,.985],[1.1,1.2]], .8);
  S(smooth([[-.6,.93],[-.665,.8],[-.68,.55],[-.655,.3],[-.62,.235]]), .95); S(smooth([[.365,.955],[.375,.8],[.375,.5],[.36,.3],[.345,.235]]), .95);
  S(smooth([[1.16,.975],[1.17,.86],[1.1,.76],[.97,.62],[.91,.45],[.895,.3],[.88,.235]]), .95);
  for (const x of [.14, .88]) { S(smooth([[x,.838],[x+.1,.846],[x+.19,.842],[x+.195,.818],[x+.1,.818],[x+.005,.814]], 5, true), .9); }
  S(smooth([[1.5,.8],[1.62,.805],[1.64,.75],[1.62,.69],[1.5,.685],[1.48,.74]], 5, true), .55);
  S([[-1.05,.62],[-.82,.64],[-.8,.585],[-1.02,.56],[-1.05,.62]], .6);

  // Haube, Scheiben, Dach, Kofferraum
  T(smooth([[-2.17,0],[-2.16,.35],[-2.09,.56],[-1.9,.69],[-1.4,.775],[-.85,.8],[-.75,.6],[-.79,0]], 8)); T(smooth([[-2.12,.3],[-1.6,.42],[-1,.52],[-.8,.56]]), .75); T(smooth([[-2.12,.16],[-1.6,.2],[-.82,.25]]), .3);
  T(smooth([[-.71,0],[-.7,.45],[-.645,.725],[-.5,.7],[-.2,.63],[.03,.565],[.055,.3],[.06,0]], 8), 1, .1); T(smooth([[-.67,0],[-.66,.43],[-.61,.665],[-.2,.585],[.0,.53],[.02,.28],[.025,0]]), .4);
  T([[-.69,.08],[-.61,.5]], .7); T([[-.68,-.42],[-.6,.04]], .7, .05, false);
  T(smooth([[.14,0],[.15,.36],[.2,.42],[.62,.42],[.68,.36],[.69,0]]), .8); T([[.1,.585],[.6,.6],[1.06,.585]], .7); T([[.42,0],[.42,.42]], .3);
  T(smooth([[1.12,0],[1.13,.3],[1.17,.535],[1.4,.6],[1.7,.67],[1.77,.45],[1.79,0]]), 1, .1); for (let i = 0; i < 7; i++) T([[1.2 + i * .08,0],[1.205 + i * .08,.5 + i * .02]], .25, .02);
  T(smooth([[1.83,0],[1.82,.5],[1.85,.715],[2,.715],[2.17,.65]]), .9); T(smooth([[2.19,0],[2.18,.35],[2.15,.6]]), .6);

  // Front
  E(0, smooth([[.0,.63],[.3,.628],[.36,.6],[.33,.5],[.26,.455],[0,.45]], 6), 1, .08); for (let i = 1; i < 7; i++) { const z = .455 + i * .0245; E(0, [[0,z],[.27 + Math.min(i, 5) * .014, z]], .55, .03); } E(0, [[.1,.455],[.11,.625]], .35); E(0, [[.2,.46],[.22,.622]], .35);
  E(0, smooth([[.4,.632],[.55,.655],[.69,.668],[.74,.655],[.715,.6],[.6,.575],[.44,.57],[.385,.595]], 6, true), 1, .1);
  for (const y of [.49, .61]) { for (const r of [.034, .022]) E(0, Array.from({ length: 21 }, (_, i) => [y + r * Math.cos(i * .31416), .612 + r * .9 * Math.sin(i * .31416)]), .9, .04); }
  E(0, [[.4,.588],[.56,.59],[.71,.615]], .5);
  E(0, smooth([[0,.4],[.42,.4],[.5,.37],[.46,.3],[.4,.285],[0,.285]], 6), .9); for (const z of [.31, .335, .36, .383]) E(0, [[0,z],[.46,z]], .35, .02); for (let y = .06; y < .46; y += .06) E(0, [[y,.29],[y,.397]], .25, .02);
  E(0, smooth([[.56,.43],[.68,.45],[.71,.4],[.67,.32],[.58,.31],[.55,.37]], 5, true), .85); E(0, [[.57,.37],[.7,.39]], .4); E(0, [[0,.262],[.5,.262],[.7,.285]], .7);
  E(0, [[0,.52],[.13,.52],[.13,.49],[0,.49]], .7);
  // Heck
  E(1, smooth([[.3,.83],[.5,.85],[.72,.865],[.735,.78],[.7,.715],[.5,.7],[.32,.705]], 6, true), 1, .1); E(1, smooth([[.34,.805],[.5,.82],[.69,.835],[.7,.785],[.66,.74],[.5,.728],[.35,.73]], 6, true), .6); E(1, [[.33,.768],[.71,.79]], .6);
  E(1, [[0,.74],[.28,.74],[.28,.83]], .5); E(1, [[0,.69],[.26,.69],[.26,.58],[0,.58]], .8); E(1, [[0,.675],[.245,.675],[.245,.595],[0,.595]], .4); E(1, [[0,.53],[.5,.53],[.72,.56]], .8); E(1, smooth([[0,.43],[.42,.43],[.52,.4],[.6,.36]]), .7);
  for (const r of [.04, .03]) E(1, Array.from({ length: 21 }, (_, i) => [.5 + 1.25 * r * Math.cos(i * .31416), .415 + r * .8 * Math.sin(i * .31416)]), .9); for (const y of [.1, .22, .34]) E(1, [[y,.43],[y + .02,.36]], .5);
  // Spiegel
  for (const s of [1, -1]) { const m = new Part(), o = [[-.5,.0,.0],[-.46,.03,.055],[-.38,.1,.06],[-.34,.13,.03],[-.35,.12,-.035],[-.42,.06,-.045]]; for (const k of [1, .55]) b.line(smooth(o.map(([x, y, z]) => [x * 1 - (1 - k) * .05, s * (.93 + y * k + (1 - k) * .04), 1.0 + z * k]), 5, true), .95 * k, .08); b.line([[-.5, s * .86, .955], [-.46, s * .95, .965]], .9); b.line([[-.34, s * 1.06, 1.03], [-.365, s * 1.0, 1.035]], .5); }

  // Schwarze Hülle, damit hinten liegende Linien verdeckt sind (Fenster und Radhäuser bleiben offen)
  const NX = 120, G = []; const shr = .988;
  for (let i = 0; i <= NX; i++) { const x = -2.31 + 4.61 * i / NX, ze = edge(x), zb = bot(x), r = []; for (let j = 0; j <= 34; j++) { const z = zb + .004 + (ze - zb - .004) * j / 34; r.push([x * .998, half(x, z) * shr, z, x, z, 0]); } for (let j = 1; j <= 20; j++) { const y = We(x) * (1 - j / 20); r.push([x * .998, y * shr, topz(x, y) - .006, x, y, 1]); } G.push(r); }
  const WS = smooth([[-.71,0],[-.7,.45],[-.645,.725],[-.5,.7],[-.2,.63],[.03,.565],[.055,.3],[.06,0]], 6), RW = smooth([[1.12,0],[1.13,.3],[1.17,.535],[1.4,.6],[1.7,.67],[1.77,.45],[1.79,0]], 6);
  const open = p => p[5] ? inside(WS, p[3], p[4] + 1e-4) || inside(RW, p[3], p[4] + 1e-4) : inside(DLO, p[3], p[4]) || AX.some(c => Math.hypot(p[3] - c, p[4] - WZ) < AR);
  for (let i = 0; i < NX; i++) for (let j = 0; j < G[0].length - 1; j++) { const q = [G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]]; if (q.some(open)) continue; for (const s of [1, -1]) b.quad(...q.map(p => [p[0], s * p[1], p[2]])); }
  for (let i = 0; i < NX; i++) { const p = G[i][0], q = G[i + 1][0]; b.quad([p[0], p[1], p[2]], [q[0], q[1], q[2]], [q[0], -q[1], q[2]], [p[0], -p[1], p[2]]); }

  for (const i of [0, NX]) for (let j = 0; j < 54; j++) { const p = G[i][j], q = G[i][j + 1]; b.quad([p[0], p[1], p[2]], [q[0], q[1], q[2]], [q[0], -q[1], q[2]], [p[0], -p[1], p[2]]); }
  const wall = (x0, x1, y, z0, z1) => b.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]), bulk = (x, z1) => b.quad([x, -.8, .2], [x, .8, .2], [x, .8, z1], [x, -.8, z1]);
  wall(-.7, 1.75, .63, .2, .9); wall(-.7, 1.75, -.63, .2, .9); bulk(-.7, .925); bulk(1.18, .94); b.quad([1.18, -.8, .94], [1.8, -.7, .99], [1.8, .7, .99], [1.18, .8, .94]); b.quad([-.7, -.8, .925], [-.5, -.8, .925], [-.5, .8, .925], [-.7, .8, .925]); b.quad([-.7, -.63, .3], [1.18, -.63, .3], [1.18, .63, .3], [-.7, .63, .3]);
  for (const [x0, x1] of [[-2.22, -1.85], [1.75, 2.2]]) S(Array.from({ length: 14 }, (_, i) => { const x = x0 + (x1 - x0) * i / 13; return [x, bot(x) + .012]; }), .9);
  E(0, [[0, .268], [.4, .268], [.6, .275]], .95); E(1, [[0, .36], [.4, .355], [.6, .36]], .9);
  // Räder
  for (const c of AX) for (const s of [1, -1]) {
    const y = s * .885, at = (r, w, yy = y) => [c + r * Math.cos(w), yy, WZ + r * Math.sin(w)];
    for (const [r, a, d] of [[WR, 1, -.03], [WR - .012, .5, 0], [.292, .35, .004], [.252, 1, 0], [.24, .6, -.012], [.06, .9, .0], [.034, .8, .006]]) b.circle('y', [c, y + s * d, WZ], r, a, .05, 56);
    b.circle('y', [c, s * .67, WZ], WR, .7, .05, 56);
    for (let i = 0; i < 64; i++) { const w = i / 64 * Math.PI * 2; b.line([at(WR, w, s * .855), at(WR, w, s * .67)], .3, 0); }
    for (let i = 0; i < 10; i++) { const w = i / 10 * Math.PI * 2, e = .085, f = .2; b.line([at(.058, w - f), at(.15, w - e), at(.239, w - e * 1.1)], .95, .04); b.line([at(.058, w + f), at(.15, w + e), at(.239, w + e * 1.1)], .95, .04); b.line([at(.07, w, y - s * .012), at(.235, w, y - s * .012)], .3, .01); }
    for (let i = 0; i < 5; i++) b.circle('y', [c + .043 * Math.cos(i * 1.2566), y + s * .004, WZ + .043 * Math.sin(i * 1.2566)], .006, .8, 0, 8);
    for (const r of [.17, .1]) b.circle('y', [c, s * .8, WZ], r, .4, .03, 40); for (let i = 0; i < 24; i++) b.circle('y', [c + (i % 2 ? .15 : .125) * Math.cos(i * .2618), s * .8, WZ + (i % 2 ? .15 : .125) * Math.sin(i * .2618)], .005, .3, 0, 6);
    const seg = 40; for (let i = 0; i < seg; i++) { const w = i / seg * 6.28319, v = (i + 1) / seg * 6.28319; b.quad(at(WR - .004, w, s * .85), at(WR - .004, v, s * .85), at(WR - .004, v, s * .67), at(WR - .004, w, s * .67)); b.quad(at(.25, w, s * .87), at(WR - .004, w, s * .85), at(WR - .004, v, s * .85), at(.25, v, s * .87)); b.tris.push([c, s * .78, WZ], at(.25, w, s * .78), at(.25, v, s * .78)); }
  }
  // Innenraum
  for (const [x, ys] of [[.02, [.36, -.36]], [.86, [.38, -.38]]]) for (const y of ys) { for (const d of [-.2, .2]) b.line(smooth([[x - .25, y + d, .5], [x + .08, y + d, .46], [x + .2, y + d, .6], [x + .3, y + d * .9, .95], [x + .31, y + d * .6, 1.03]], 6), .5, .06); for (const [px, pz, k] of [[-.25, .5, 1], [.08, .46, 1], [.25, .78, .95], [.31, 1.03, .6]]) b.line([[x + px, y - .2 * k, pz], [x + px, y + .2 * k, pz]], .5, .06); b.line(smooth([[x + .31, y - .11, 1.05], [x + .31, y - .11, 1.16], [x + .31, y + .11, 1.16], [x + .31, y + .11, 1.05]], 5, true), .5, .06); }
  b.line(Array.from({ length: 33 }, (_, i) => { const w = i / 32 * 6.28319; return [-.33 - .07 * Math.sin(w), -.36 + .18 * Math.cos(w), .9 + .165 * Math.sin(w)]; }), .75, .09); b.line([[-.33, -.5, .9], [-.36, -.36, .88], [-.33, -.22, .9]], .6, .06); b.line(smooth([[-.62, -.74, .9], [-.52, -.4, .95], [-.5, .4, .94], [-.62, .74, .9]]), .6, .06);

  engine(eng, -1.46, 0, .33);
  return { body: b, engine: eng };
}

/* ---------- Motor: Reihenvierzylinder, längs ---------- */
export function engine(e, cx, cy, cz, k = 1) {
  const A = .85 * k, X = .33 * k, L = .27, W = .13, P = (x, y, z) => [cx + x, cy + y, cz + z];
  const bx = (a, b, c, d, f, g, m = 1) => e.box(cx + a, cy + b, cz + c, cx + d, cy + f, cz + g, A * m, X * m);
  bx(-L, -W, 0, L, W, .2); bx(-L - .01, -W + .015, .2, L + .01, W - .015, .305); bx(-L + .01, -.095, .305, L - .01, .095, .365); bx(-L + .03, -.1, -.085, L - .05, .1, 0, .8);
  for (let i = 0; i < 4; i++) { const x = -.195 + i * .13; e.circle('z', P(x, 0, .2), .043, A, X, 28); e.circle('z', P(x, 0, .1 + (i % 3 ? .05 : 0)), .041, A * .7, X * .7, 24); e.turn('z', P(x, 0, .365), [[.02, 0], [.02, .03], [.012, .042]], { seg: 14, ribs: 4, a: A, x: X }); e.line([P(x, 0, .1 + (i % 3 ? .05 : 0)), P(x, (i % 3 ? .03 : -.03), .01)], A * .6, X * .7);
    e.line(smooth([P(x, W - .015, .265), P(x, W + .07, .285), P(x, W + .13, .23), P(x * .6, W + .14, .14)], 7), A, X); e.line(smooth([P(x + .035, W - .015, .265), P(x + .035, W + .07, .285), P(x + .035, W + .13, .23), P(x * .6 + .03, W + .14, .14)], 7), A, X);
    e.line(smooth([P(x, -W + .015, .25), P(x, -W - .05, .24), P(x * .5 + .05, -W - .09, .12), P(.16, -W - .08, -.02)], 7), A, X); e.line(smooth([P(x + .03, -W + .015, .25), P(x + .03, -W - .055, .23), P(x * .5 + .08, -W - .095, .12), P(.19, -W - .085, -.02)], 7), A, X); }
  for (let i = 0; i < 9; i++) { const x = -L + .02 + i * .0625; e.line([P(x, -W, .01), P(x, -W, .19)], A * .4, X * .4); e.line([P(x, W, .01), P(x, W, .19)], A * .4, X * .4); }
  const pulley = (y, z, r) => { e.turn('x', P(-L - .05, y, z), [[r, 0], [r, .025]], { seg: 28, ribs: 0, a: A, x: X }); e.circle('x', P(-L - .05, y, z), r * .35, A, X, 14); };
  pulley(0, .03, .062); pulley(-.09, .2, .036); pulley(.085, .19, .042); pulley(0, .27, .05); e.line([P(-L - .04, .06, .02), P(-L - .04, .126, .18), P(-L - .04, .05, .28), P(-L - .04, -.04, .3), P(-L - .04, -.125, .205), P(-L - .04, -.062, .02)], A, X);
  e.line(smooth([P(L, .05, .08), P(L + .16, .06, .06), P(L + .34, .045, .04)], 5), A * .6, X * .6); bx(L, -.1, -.04, L + .13, .1, .17, .7); bx(L + .13, -.07, -.02, L + .42, .07, .12, .5);
  return e;
}

/* ---------- Zylinderkopf, Brennraumseite oben ---------- */
export function head(a = .95, x = .06) {
  const h = new Part(); h.box(-.25, -.095, 0, .25, .095, .11, a, x);
  for (let i = 0; i < 4; i++) { const c = -.18 + i * .12, z = .1105; h.circle('z', [c, 0, z], .044, a, 0, 40); h.circle('z', [c, 0, z], .047, a * .4, 0, 40);
    for (const [u, v, r] of [[-.018, .017, .0165], [.018, .017, .0165], [-.016, -.018, .014], [.016, -.018, .014]]) { h.circle('z', [c + u, v, z], r, a, 0, 24); h.circle('z', [c + u, v, z], r * .72, a * .5, 0, 20); } h.circle('z', [c, 0, z], .006, a, 0, 12);
    for (const s of [1, -1]) { h.circle('y', [c - .017, s * .0955, .062], .014, a * .9, 0, 20); h.circle('y', [c + .017, s * .0955, .062], .014, a * .9, 0, 20); h.line(smooth([[c - .04, s * .0955, .062], [c, s * .0955, .088], [c + .04, s * .0955, .062], [c, s * .0955, .036]], 6, true), a * .6, 0); }
  }
  for (let i = 0; i < 5; i++) for (const s of [1, -1]) { h.circle('z', [-.24 + i * .12, s * .07, .1105], .0075, a, 0, 14); if (i < 4) h.line(smooth([[-.2 + i * .12, s * .063, .1105], [-.18 + i * .12, s * .072, .1105], [-.16 + i * .12, s * .063, .1105], [-.18 + i * .12, s * .058, .1105]], 5, true), a * .7, 0); }
  h.line([[-.244, -.089, .1105], [.244, -.089, .1105], [.244, .089, .1105], [-.244, .089, .1105], [-.244, -.089, .1105]], a * .35, 0);
  for (const s of [1, -1]) { h.circle('x', [s * .2505, .04, .05], .018, a * .8, 0, 20); h.circle('x', [s * .2505, -.04, .05], .012, a * .8, 0, 16); }
  return h;
}
/* ---------- Planfräser mit Spindelnase; Ursprung = Schneidenebene ---------- */
export function cutter(worn = false) {
  const c = new Part(), n = 10; c.turn('z', [0, 0, 0], [[.052, .004], [.0625, .012], [.0625, .034], [.04, .042], [.04, .06]], { seg: 48, ribs: 0 });
  for (let i = 0; i < n; i++) { const w = i / n * 6.28319, p = (r, t, z) => [r * Math.cos(w + t), r * Math.sin(w + t), z]; c.line([p(.0625, 0, .034), p(.0665, 0, .03), p(.0665, 0, .0), p(.05, 0, 0), p(.048, 0, .026), p(.0625, 0, .034)], 1, .1); c.line([p(.0665, 0, 0), p(.0665, .13, .004), p(.0665, .13, .026), p(.0665, 0, .03)], .9, .05); c.line([p(.0625, .13, .034), p(.0625, .42, .012)], .5, 0); }
  c.turn('z', [0, 0, .06], [[.03, 0], [.03, .03], [.046, .035], [.046, .05], [.04, .052], [.04, .06]], { seg: 40, ribs: 10 });
  return c;
}
export function spindle() {
  const s = new Part(); s.turn('z', [0, 0, .12], [[.055, 0], [.075, .012], [.075, .07], [.09, .075], [.09, .13]], { seg: 48, ribs: 12 });
  s.box(-.15, -.14, .25, .15, .3, .62); for (let i = 0; i < 6; i++) s.line([[-.11, -.1405, .31 + i * .03], [.11, -.1405, .31 + i * .03]], .6, 0); s.box(-.1, -.1, .62, .1, .12, .74, .8); s.turn('z', [0, .01, .74], [[.06, 0], [.06, .09], [.045, .1]], { seg: 30, ribs: 14, a: .8 });
  for (const x of [-.115, .115]) { s.line(smooth([[x, -.05, .25], [x * 1.05, -.06, .17], [x * .75, -.055, .12]], 6), .9, .05); s.line(smooth([[x * 1.1, -.05, .25], [x * 1.18, -.06, .165], [x * .8, -.055, .112]], 6), .9, .05); }
  return s;
}
export function table() {
  const t = new Part(); t.box(-.46, -.2, -.1, .46, .2, -.035); for (const y of [-.13, -.045, .045, .13]) { t.line([[-.46, y - .009, -.0345], [.46, y - .009, -.0345]], .7, 0); t.line([[-.46, y + .009, -.0345], [.46, y + .009, -.0345]], .7, 0); t.line([[-.4605, y - .009, -.035], [-.4605, y - .009, -.06], [-.4605, y + .009, -.06], [-.4605, y + .009, -.035]], .8, 0); }
  for (const x of [-.2, .2]) t.box(x - .035, -.11, -.035, x + .035, .11, -.001, .8); for (const x of [-.285, .285]) { t.box(x - .022, -.035, -.035, x + .022, .035, .06, .9); t.box(x + (x < 0 ? -.01 : -.055), -.02, .06, x + (x < 0 ? .055 : .01), .02, .08, .9); t.circle('z', [x, 0, .0805], .011, .9, 0, 6); }
  return t;
}
export function frame() {
  const f = new Part(); f.box(-.62, -.34, -.34, .62, .34, -.2); for (const y of [-.17, .17]) f.box(-.6, y - .03, -.2, .6, y + .03, -.165, .8); f.box(-.5, -.23, -.165, .5, .23, -.1, .8); f.box(-.26, .34, -.34, .26, .68, 1.0); for (const x of [-.17, .17]) f.box(x - .028, .305, .0, x + .028, .34, .97, .8); f.turn('z', [0, .322, .02], [[.016, 0], [.016, .93]], { seg: 14, ribs: 4, a: .7 });
  for (let i = 0; i < 30; i++) f.line([[-.016, .306, .04 + i * .03], [.016, .306, .055 + i * .03]], .5, 0); for (let i = 0; i < 8; i++) f.line([[-.2605, .42 + i * .025, .7], [-.2605, .42 + i * .025, .86]], .5, 0);
  return f;
}

/* ---------- Kurbelgehäuse mit vier Zylindern, Oberseite z = 0 ---------- */
export const BORES = [-.165, -.055, .055, .165];
export function block() {
  const b = new Part(); b.box(-.25, -.1, -.24, .25, .1, 0); b.box(-.25, -.125, -.24, .25, .125, -.15, .8);
  for (const c of BORES) { b.turn('z', [c, 0, 0], [[.044, .0006], [.044, -.15]], { seg: 40, ribs: 8, a: .9, x: .3, solid: false }); b.circle('z', [c, 0, .0006], .048, .5, 0, 40); for (const w of [.6, 1.3, 1.9, 2.6, 3.7, 4.4, 5.0, 5.7]) b.circle('z', [c + .0515 * Math.cos(w), .062 * Math.sin(w), .0006], .004, .5, 0, 10); }
  for (let i = 0; i < 5; i++) for (const s of [1, -1]) b.circle('z', [-.22 + i * .11, s * .084, .0006], .0075, .95, 0, 14);
  for (let i = 0; i < 9; i++) for (const s of [1, -1]) b.line([[-.22 + i * .055, s * .1005, -.015], [-.22 + i * .055, s * .1005, -.14]], .45, 0); for (const s of [1, -1]) { b.line([[-.25, s * .1005, -.07], [.25, s * .1005, -.07]], .45, 0); b.circle('y', [-.14, s * .1255, -.195], .02, .7, 0, 20); b.circle('y', [.1, s * .1255, -.195], .014, .7, 0, 16); }
  for (const s of [1, -1]) { b.circle('x', [s * .2505, 0, -.19], .034, .9, 0, 28); b.circle('x', [s * .2505, 0, -.19], .027, .5, 0, 28); for (let i = 0; i < 6; i++) b.circle('x', [s * .2505, .075 * Math.cos(i * 1.047), -.1 + .075 * Math.sin(i * 1.047)], .006, .6, 0, 8); }
  return b;
}
/* Werkzeuge: Ursprung = Werkzeugspitze, nach oben */
export function borer() {
  const c = new Part(), o = { seg: 32, ribs: 6, a: 1, x: .42 }; c.turn('z', [0, 0, 0], [[.026, 0], [.031, .006], [.031, .05], [.024, .06], [.024, .2], [.034, .215], [.034, .25], [.05, .262], [.05, .285], [.044, .29]], o);
  for (const s of [1, -1]) c.line([[s * .03, -.006, .012], [s * .043, 0, .016], [s * .043, 0, .03], [s * .03, -.006, .036], [s * .03, .006, .036], [s * .043, 0, .03]], 1, .55); for (let i = 0; i < 3; i++) c.line(Array.from({ length: 22 }, (_, k) => { const w = i * 2.094 + k * .14; return [.0245 * Math.cos(w), .0245 * Math.sin(w), .062 + k * .0064]; }), .7, .3); return c;
}
export function hone() {
  const c = new Part(), o = { seg: 30, ribs: 0, a: 1, x: .42 }; c.turn('z', [0, 0, 0], [[.02, 0], [.034, .008], [.034, .02], [.028, .022], [.028, .098], [.034, .1], [.034, .112], [.016, .12]], o); c.turn('z', [0, 0, .12], [[.011, 0], [.011, .03], [.019, .036], [.019, .05], [.011, .056], [.011, .17], [.04, .18], [.04, .2]], { ...o, ribs: 4 });
  for (let i = 0; i < 6; i++) { const w = i / 6 * 6.28319, p = (r, t, z) => [r * Math.cos(w + t), r * Math.sin(w + t), z]; for (const t of [-.17, .17]) c.line([p(.03, t, .024), p(.0425, t, .024), p(.0425, t, .096), p(.03, t, .096)], 1, .5); for (const z of [.024, .096]) c.line([p(.0425, -.17, z), p(.0425, .17, z)], 1, .5); for (let k = 1; k < 9; k++) c.line([p(.0425, -.17, .024 + k * .008), p(.0425, .17, .03 + k * .0074)], .55, .25); }
  return c;
}
export function crank() {
  const c = new Part(), M = [-.24, -.12, 0, .12, .24], P = [[-.18, 1], [-.06, -1], [.06, -1], [.18, 1]];
  for (const x of M) c.turn('x', [x - .017, 0, 0], [[.03, 0], [.03, .034]], { seg: 28, ribs: 6 });
  for (const [x, s] of P) { c.turn('x', [x - .018, 0, s * .045], [[.025, 0], [.025, .036]], { seg: 24, ribs: 4 }); for (const d of [-1, 1]) { const x0 = x + d * .019, x1 = x + d * .042, o = []; for (let i = 0; i <= 12; i++) { const w = Math.PI * i / 12; o.push([.034 * Math.cos(w), s * (.045 + .034 * Math.sin(w))]); } for (let i = 0; i <= 16; i++) { const w = Math.PI + Math.PI * (i / 16); o.push([.078 * Math.cos(w), s * (-.012 + .072 * Math.sin(w))]); } o.push(o[0]);
    for (const q of [x0, x1]) { c.line(o.map(([y, z]) => [q, y, z]), .95, .08); for (let i = 1; i < o.length - 2; i++) c.tris.push([q, 0, 0], [q, o[i][0] * .98, o[i][1] * .98], [q, o[i + 1][0] * .98, o[i + 1][1] * .98]); } for (let i = 0; i < o.length - 1; i += 3) c.line([[x0, ...o[i]], [x1, ...o[i]]], .5, .04); for (let i = 0; i < o.length - 1; i++) c.quad([x0, o[i][0] * .98, o[i][1] * .98], [x1, o[i][0] * .98, o[i][1] * .98], [x1, o[i + 1][0] * .98, o[i + 1][1] * .98], [x0, o[i + 1][0] * .98, o[i + 1][1] * .98]); } }
  c.turn('x', [.257, 0, 0], [[.05, 0], [.05, .014], [.02, .016], [.02, .05]], { seg: 32, ribs: 6 }); c.turn('x', [-.31, 0, 0], [[.016, 0], [.02, .006], [.02, .053]], { seg: 24, ribs: 4 }); return c;
}
export function wheel() { const w = new Part(); w.turn('x', [-.015, 0, 0], [[.05, 0], [.17, 0], [.17, .03], [.05, .03]], { seg: 72, ribs: 0 }); for (const r of [.163, .15, .075]) { w.circle('x', [-.0155, 0, 0], r, .5, 0, 64); w.circle('x', [.0155, 0, 0], r, .5, 0, 64); } for (let i = 0; i < 72; i++) { const a = i / 72 * 6.28319; w.line([[-.015, .1702 * Math.cos(a), .1702 * Math.sin(a)], [.015, .1702 * Math.cos(a + .05), .1702 * Math.sin(a + .05)]], .6, 0); } for (let i = 0; i < 6; i++) { const a = i * 1.0472; w.circle('x', [-.018, .038 * Math.cos(a), .038 * Math.sin(a)], .006, .9, 0, 8); w.line([[-.016, .075 * Math.cos(a), .075 * Math.sin(a)], [-.016, .15 * Math.cos(a), .15 * Math.sin(a)]], .35, 0); } w.turn('x', [-.03, 0, 0], [[.02, 0], [.05, .004], [.05, .056], [.02, .06]], { seg: 28, ribs: 6 }); return w; }
export function grindbed() { const b = new Part(); b.box(-.48, -.16, -.26, .48, .5, -.16); for (const y of [-.07, .07]) b.box(-.46, y - .015, -.16, .46, y + .015, -.14, .7); b.box(-.46, -.1, -.14, -.335, .1, .1); b.turn('x', [-.335, 0, 0], [[.07, 0], [.07, .02], [.022, .025]], { seg: 32, ribs: 8 }); b.box(.345, -.08, -.14, .45, .08, .075); b.turn('x', [.345, 0, 0], [[.035, 0], [.035, -.018], [.012, -.038]], { seg: 24, ribs: 6 }); return b; }
export function grindhead() { const b = new Part(); b.box(-.1, .15, -.16, .1, .48, -.06); b.box(.03, .12, -.06, .2, .42, .12, .9); b.turn('x', [.2, .27, .03], [[.06, 0], [.06, .1], [.045, .108]], { seg: 30, ribs: 14 }); return b; }
export function column() { const f = new Part(); f.box(-.44, -.24, -.36, .44, .24, -.26); f.box(-.2, .24, -.36, .2, .5, .72); for (const x of [-.13, .13]) f.box(x - .02, .215, -.1, x + .02, .24, .7, .8); for (const x of [-.285, .285]) f.box(x - .03, -.06, -.26, x + .03, .06, -.12, .9); for (let i = 0; i < 4; i++) f.line([[-.44, -.15 + i * .1, -.2595], [.44, -.15 + i * .1, -.2595]], .5, 0); return f; }
export function quill() { const s = new Part(); s.turn('z', [0, 0, 0], [[.045, 0], [.06, .01], [.06, .08], [.075, .085], [.075, .12]], { seg: 40, ribs: 10 }); s.box(-.11, -.1, .12, .11, .215, .4); for (let i = 0; i < 5; i++) s.line([[-.08, -.1005, .17 + i * .03], [.08, -.1005, .17 + i * .03]], .6, 0); s.turn('z', [0, .02, .4], [[.05, 0], [.05, .08], [.038, .09]], { seg: 28, ribs: 12, a: .8 }); return s; }
