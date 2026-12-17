// Die vier Stationen als bewegte Strichmodelle
import { cutter, spindle, column, block, borer, hone, quill, crank, wheel, grindbed, grindhead, BORES } from './model.js';
const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const CAM = { yaw: -1.08, pitch: .36, dist: 1.9, fov: .5, target: [0, .02, .12] };
const bore = (tool, speed, path) => ({
  cam: { ...CAM, pitch: .42, dist: 1.75, target: [0, .02, .06] }, parts: () => [column(), block(), tool(), quill()], tool: [2], spindle: [3], fixture: [0],
  move(p, t, j) { const T = 3.6, i = Math.floor(t / T) % 4, u = t / T % 1, x0 = BORES[(i + 3) % 4], x = x0 + (BORES[i] - x0) * ease(u / .16), z = path(u); p[2].pos = [x + j(), j(), z]; p[3].pos = [x + j() * .4, j() * .4, z + .288]; p[2].rot = t * speed; }
});
export const SCENES = [
  { cam: { ...CAM, pitch: .42, dist: 1.75, target: [0, .02, .06] }, parts: () => [column(), block(), cutter(), spindle()], tool: [2], spindle: [3], fixture: [0],
    move(p, t, j) { const c = t * .12 % 2, back = c >= 1, x = (back ? -1 : 1) * (-.33 + .66 * ease((c % 1) / .82)), y0 = back ? .04 : -.04, y = y0 - 2 * y0 * ease((c % 1 - .84) / .16); p[2].pos = [x + j(), y + j(), .002 + j()]; p[3].pos = [x + j() * .4, y + j() * .4, .002]; p[2].rot = t * 9; } },
  bore(borer, 12, u => .07 - .2 * ease((u - .18) / .5) + .2 * ease((u - .72) / .22)),
  bore(hone, 5, u => u < .2 || u > .9 ? .05 : .05 - .1 * ease((u - .2) / .1) * ease((.9 - u) / .1) - .04 * Math.sin((u - .2) * 56) * ease((u - .25) / .08) * ease((.88 - u) / .08)),
  { cam: { yaw: -1.02, pitch: .38, dist: 1.95, fov: .5, target: [.02, .06, -.02] }, parts: () => { const c = crank(), w = wheel(); c.axis = w.axis = 'x'; return [grindbed(), c, w, grindhead()]; }, tool: [2], spindle: [3], fixture: [0],
    move(p, t, j) { const T = 4, M = [-.12, 0, .12, 0], i = Math.floor(t / T) % 4, u = t / T % 1, x0 = M[(i + 3) % 4], x = x0 + (M[i] - x0) * ease((u - .05) / .2), y = .3 - .1 * ease((u - .28) / .14) + .1 * ease((u - .84) / .14); p[1].rot = t * 2.2; p[2].rot = -t * 10; p[2].pos = [x + j(), y + j(), j()]; p[3].pos = [x, y - .27, -.03]; } },
];
// Austausch: Teil fährt heraus, verschwindet, kommt neu zurück. u läuft von 0 bis 1.
export function swap(scene, p, art, u, m) {
  const ids = art === 'werkzeug' ? scene.tool : art === 'spannvorrichtung' ? scene.fixture : art === 'kuehlschmierstoff' ? [...scene.tool, ...scene.spindle] : scene.spindle;
  if (art === 'werkzeug' || art === 'spindellager') { const h = u < .45 ? ease(u / .4) : ease((1 - u) / .4), ax = m === 3 ? 1 : 2; for (const i of ids) { p[i].pos = p[i].pos.slice(); p[i].pos[ax] += h * (m === 3 ? .16 : .3); p[i].k = u > .4 && u < .55 ? 0 : 1 + h; } if (art === 'werkzeug' && m !== 3) for (const i of scene.spindle) { p[i].pos = p[i].pos.slice(); p[i].pos[2] += h * .42; } }
  else for (const i of ids) p[i].k = .35 + 1.5 * Math.abs(Math.sin(u * 18));
}
