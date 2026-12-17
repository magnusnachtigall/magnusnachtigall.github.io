// WebGL: schwarze Flächen verdecken, weiße Linien darüber; verdeckte Linien schimmern schwach durch.
const VS = `#version 300 es
in vec3 a; in vec3 b; in vec2 op; in vec2 q; uniform mat4 M; uniform vec2 R; uniform float W; uniform float X; uniform float K; out float o;
void main(){ vec4 A=M*vec4(a,1.),B=M*vec4(b,1.); float n=.02; if(A.w<n){A=mix(A,B,(n-A.w)/(B.w-A.w));} if(B.w<n){B=mix(B,A,(n-B.w)/(A.w-B.w));}
vec2 s=A.xy/A.w*R,t=B.xy/B.w*R,d=t-s; float l=length(d); d=l<1e-4?vec2(1.,0.):d/l; vec4 p=mix(A,B,q.x); p.xy+=(vec2(-d.y,d.x)*q.y+d*(q.x*2.-1.)*.5)*W/R*p.w; p.z-=.0012*p.w; gl_Position=p; o=min(1.,mix(op.x,op.y,X)*K); }`;
const FS = `#version 300 es
precision mediump float; in float o; out vec4 c; void main(){ c=vec4(vec3(o),o); }`;
const VF = `#version 300 es
in vec3 a; uniform mat4 M; void main(){ gl_Position=M*vec4(a,1.); }`;
const FF = `#version 300 es
precision mediump float; out vec4 c; void main(){ c=vec4(0.,0.,0.,1.); }`;
export const mul = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[i * 4 + j] += b[i * 4 + k] * a[k * 4 + j]; return r; };
export function camera({ yaw, pitch, dist, target = [0, 0, 0], fov = .5, aspect }) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const f = [-cp * cy, -cp * sy, -sp], r = [-sy, cy, 0], u = [-sp * cy, -sp * sy, cp], e = target.map((t, i) => t - f[i] * dist), d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -d(r, e), -d(u, e), d(f, e), 1], t = 1 / Math.tan(fov / 2), n = dist * .05, z = dist * 6;
  return mul([t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0], V);
}
export class Wire {
  constructor(canvas, parts) {
    const g = this.g = canvas.getContext('webgl2', { antialias: true, alpha: false }); this.c = canvas; if (!g) throw new Error('webgl');
    const prog = (v, f) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); g.attachShader(p, o); } g.linkProgram(p); return p; };
    this.L = prog(VS, FS); this.F = prog(VF, FF); const q = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, q); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), g.STATIC_DRAW);
    this.parts = parts.map(p => {
      const s = []; for (const l of p.lines) for (let i = 1; i < l.p.length; i++) s.push(...l.p[i - 1], ...l.p[i], l.a, l.x);
      const va = g.createVertexArray(); g.bindVertexArray(va); const B = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, B); g.bufferData(g.ARRAY_BUFFER, new Float32Array(s), g.STATIC_DRAW);
      [['a', 3, 0], ['b', 3, 12], ['op', 2, 24]].forEach(([n, k, o]) => { const i = g.getAttribLocation(this.L, n); g.enableVertexAttribArray(i); g.vertexAttribPointer(i, k, g.FLOAT, false, 32, o); g.vertexAttribDivisor(i, 1); });
      g.bindBuffer(g.ARRAY_BUFFER, q); const i = g.getAttribLocation(this.L, 'q'); g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 2, g.FLOAT, false, 0, 0);
      const vf = g.createVertexArray(); g.bindVertexArray(vf); const T = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, T); g.bufferData(g.ARRAY_BUFFER, new Float32Array(p.tris.flat()), g.STATIC_DRAW); const j = g.getAttribLocation(this.F, 'a'); g.enableVertexAttribArray(j); g.vertexAttribPointer(j, 3, g.FLOAT, false, 0, 0); g.bindVertexArray(null);
      return { p, va, vf, n: s.length / 8, t: p.tris.length };
    });
  }
  draw(cam, width = 1.15) {
    const g = this.g, c = this.c, d = Math.min(2, devicePixelRatio || 1), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (!w || !h) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const M = camera({ ...cam, aspect: w / h }); g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 1); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    const ms = this.parts.map(({ p }) => { const k = Math.cos(p.rot), s = Math.sin(p.rot); return mul(M, p.axis === 'x' ? [1, 0, 0, 0, 0, k, s, 0, 0, -s, k, 0, ...p.pos, 1] : [k, s, 0, 0, -s, k, 0, 0, 0, 0, 1, 0, ...p.pos, 1]); });
    g.enable(g.DEPTH_TEST); g.disable(g.BLEND); g.useProgram(this.F); this.parts.forEach((P, i) => { if (!P.t || P.p.k <= 0) return; g.uniformMatrix4fv(g.getUniformLocation(this.F, 'M'), false, ms[i]); g.bindVertexArray(P.vf); g.drawArrays(g.TRIANGLES, 0, P.t); });
    g.depthMask(false); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.useProgram(this.L); const U = n => g.getUniformLocation(this.L, n); g.uniform2f(U('R'), w, h); g.uniform1f(U('W'), width * d);
    for (const x of [1, 0]) { x ? g.disable(g.DEPTH_TEST) : g.enable(g.DEPTH_TEST); g.uniform1f(U('X'), x); this.parts.forEach((P, i) => { if (P.p.k <= 0) return; g.uniform1f(U('K'), P.p.k); g.uniformMatrix4fv(U('M'), false, ms[i]); g.bindVertexArray(P.va); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, P.n); }); }
    g.bindVertexArray(null);
  }
}
