// Dunia 3D: medan, tambang, sungai, depo, desa yang tumbuh, proyek.
import { THREE, Geo, Pool, solid, mat4, toon, ink, icon, canvasTex, sprite, MAT } from './toon.js';
import { GOODS, WARNA } from '../shared/config.js';
import { Wilayah3D, rumahWilayah, poskoGeo, papan } from './wilayah3d.js';
import { VILLAGES, DEPOTS, SITES, HOUSES, houseCount, BRIDGES, LAKE, PEN, R_PIT, R_ROAD, ROAD_HALF, R_MAX, V_RADIUS, BLAST_R, RIVER_HALF, riverX, TAU, hyp, rng, clamp, REG, depoBuka } from '../shared/world.js';

const M = new THREE.Matrix4(), C = (h) => new THREE.Color(h);
const flat = (pts, col, y) => { // poligon segitiga datar [ [x,z]*3... ]
  const g = new Geo(), p = []; for (const [x, z] of pts) p.push(x, y, z);
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.add(b, col); return g.build();
};
function ring(r0, r1, col, y, seg = 96, a0 = 0, a1 = TAU) { const p = []; for (let i = 0; i < seg; i++) { const a = a0 + (a1 - a0) * i / seg, b = a0 + (a1 - a0) * (i + 1) / seg, A = [Math.cos(a), Math.sin(a)], B = [Math.cos(b), Math.sin(b)]; p.push([A[0] * r0, A[1] * r0], [B[0] * r1, B[1] * r1], [A[0] * r1, A[1] * r1], [A[0] * r0, A[1] * r0], [B[0] * r0, B[1] * r0], [B[0] * r1, B[1] * r1]); } return flat(p, col, y); }
function ribbon(line, w, col, y) { // pita mulus: normal dirata-rata di tiap titik supaya tidak ada celah
  const n = line.length, E = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = typeof w === 'function' ? w(i) : w, nx = -(b[1] - a[1]) / l * k, nz = (b[0] - a[0]) / l * k; return [[p[0] - nx, p[1] - nz], [p[0] + nx, p[1] + nz]]; }), T = [];
  for (let i = 0; i < n - 1; i++) { const [a, b] = E[i], [c, d] = E[i + 1]; T.push(a, d, b, a, c, d); } return flat(T, col, y);
}
const flatMesh = (geo, o = {}) => { const m = new THREE.Mesh(geo, o.mat || FLAT); m.receiveShadow = true; return m; };
const GHOST = toon({ transparent: true, opacity: 0.28, depthWrite: false }); GHOST.customProgramCacheKey = () => 'ghost';
const FLAT = toon({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
FLAT.customProgramCacheKey = () => 'toonflat';

// ---------- bangunan ----------
const WOOD = '#8a5a3a', DARK = '#3d3c43', WHITE = '#f7f3e8', ZINC = '#b9c2cc';
function stilts(g, w, d, h, col = '#5d4333') { for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(0.16, h, 0.16, col, { x: x * w * 0.42, y: h / 2, z: z * d * 0.42 }); }
export function houseGeo(level) {
  const g = new Geo();
  if (level === 0) { stilts(g, 2, 1.8, 0.5); g.box(2, 1.2, 1.8, '#a9764c', { y: 1.1, jit: 0.1 }).roof(2.7, 0.9, 2.5, '#9b8a6a', { y: 1.65, jit: 0.16 }).box(0.5, 0.85, 0.08, '#4a3326', { y: 0.95, z: 0.91 }); }
  if (level === 1) { stilts(g, 2.3, 2, 0.6); g.box(2.3, 1.35, 2, WHITE, { y: 1.3, tint: 1 }).roof(3, 1.2, 2.7, '#c8553d', { y: 1.95, jit: 0.1 }).box(0.55, 0.95, 0.08, '#5d4333', { y: 1.12, z: 1.01 }).box(0.45, 0.45, 0.08, '#9fd3e6', { x: 0.75, y: 1.4, z: 1.01 }).box(0.45, 0.45, 0.08, '#9fd3e6', { x: -0.75, y: 1.4, z: 1.01 }).box(0.8, 0.3, 0.6, WOOD, { y: 0.45, z: 1.3 }); }
  if (level === 2) { // rumah Banjar bubungan tinggi
    stilts(g, 2.6, 2.6, 0.7); g.box(2.6, 1.4, 2.6, WHITE, { y: 1.4, tint: 1 }).roof(2.9, 2.7, 2.2, '#2f5d62', { y: 2.1, jit: 0.1 }).roof(3.4, 0.6, 3.3, '#3b7278', { y: 2.05, jit: 0.1 })
      .box(0.12, 0.7, 0.12, '#f2c230', { x: -0.16, y: 5.0, z: 1.08, rz: 0.4 }).box(0.12, 0.7, 0.12, '#f2c230', { x: 0.16, y: 5.0, z: 1.08, rz: -0.4 })
      .box(0.6, 1, 0.08, '#5d4333', { y: 1.25, z: 1.32 }).box(0.45, 0.6, 0.08, '#9fd3e6', { x: 0.85, y: 1.5, z: 1.32 }).box(0.45, 0.6, 0.08, '#9fd3e6', { x: -0.85, y: 1.5, z: 1.32 }).box(1, 0.35, 0.8, WOOD, { y: 0.5, z: 1.7 });
  }
  return g;
}
function depotGeo(i) {
  const col = GOODS[i].warna, g = new Geo();
  g.box(4.4, 0.25, 3.4, '#d8cdb8', { y: 0.12 });
  if (i === 2) { g.box(4, 2, 2.8, '#cdeccf', { y: 1.2 }).cyl(1.42, 1.42, 4, '#e6f7e6', { y: 2.2, rz: Math.PI / 2, seg: 10 }); for (let k = 0; k < 4; k++) g.box(0.12, 2.1, 2.9, col, { x: -1.9 + k * 1.27, y: 1.2 }); for (let k = 0; k < 4; k++) g.ball(0.34, '#5cc26a', { x: -1.7 + k * 1.1, y: 0.7, z: 1.9, det: 0 }).cyl(0.24, 0.18, 0.35, '#b5633c', { x: -1.7 + k * 1.1, y: 0.35, z: 1.9, seg: 6 }); }
  else if (i === 4) { g.box(4.2, 2.2, 3, ZINC, { y: 1.3, jit: 0.08 }).cyl(1.5, 1.5, 4.3, '#8d99ae', { y: 2.4, rz: Math.PI / 2, seg: 10, jit: 0.1 }).box(2, 1.7, 0.1, DARK, { y: 1.1, z: 1.52 }); for (let k = 0; k < 5; k++) g.box(0.8, 0.35, 0.55, '#c9d0dc', { x: 1.7 + (k % 2) * 0.1, y: 0.4 + k * 0.33, z: 2 }); }
  else {
    g.box(4, 2.1, 2.8, WHITE, { y: 1.25 }).box(4.04, 0.45, 2.84, col, { y: 0.55 }).roof(4.9, 1.5, 3.8, col, { y: 2.3, jit: 0.1 }).box(0.9, 1.5, 0.1, '#5d4333', { y: 1, z: 1.42 }).box(0.8, 0.7, 0.1, '#9fd3e6', { x: -1.3, y: 1.45, z: 1.42 }).box(0.8, 0.7, 0.1, '#9fd3e6', { x: 1.3, y: 1.45, z: 1.42 });
    if (i === 1) g.box(0.3, 0.9, 0.12, '#fff', { y: 3, z: 1.75 }).box(0.9, 0.3, 0.13, '#fff', { y: 3, z: 1.75 });
    if (i === 5) for (let k = 0; k < 3; k++) g.tor(0.42, 0.16, DARK, { x: 2.5, y: 0.3 + k * 0.28, z: 1.2, rx: Math.PI / 2, seg: 10 });
    if (i === 6) g.tor(0.8, 0.12, '#f2c230', { y: 1, x: -2.5, z: 1.4 }).cyl(0.72, 0.72, 0.08, '#fff', { y: 1, x: -2.5, z: 1.4, rx: Math.PI / 2, seg: 12 });
    if (i === 3) for (let k = 0; k < 4; k++) g.cyl(0.36, 0.36, 0.14, '#f2c230', { x: 2.5, y: 0.35 + k * 0.17, z: 1.5, seg: 10 });
    if (i === 0) for (let k = 0; k < 4; k++) g.box(0.8, 0.2, 0.6, ['#2f7fe0', '#e5383b', '#f2c230', '#3fa34d'][k], { x: 2.4, y: 0.35 + k * 0.21, z: 1.5, ry: k * 0.3 });
    if (i === 7) g.cyl(0.05, 0.05, 4, DARK, { x: -2.4, y: 2, z: 1.6, seg: 5 }).box(1.1, 0.35, 0.05, '#e5383b', { x: -1.85, y: 3.8, z: 1.6 }).box(1.1, 0.35, 0.05, '#fff', { x: -1.85, y: 3.45, z: 1.6 });
  }
  return g;
}
export function projectGeo(type) {
  const g = new Geo();
  if (type === 0) { // jembatan ulin melengkung
    const L = 13; for (let k = 0; k < 13; k++) { const t = k / 12, x = -L / 2 + L * t, y = 0.12 + Math.sin(t * Math.PI) * 0.35; g.box(1.0, 0.18, 4.2, k % 2 ? '#a9764c' : '#94643f', { x, y, rz: Math.cos(t * Math.PI) * 0.1 }); for (const z of [-2.05, 2.05]) if (k % 2 === 0) g.box(0.18, 1.1, 0.18, '#5d4333', { x, y: y + 0.55, z }); }
    for (const z of [-2.05, 2.05]) for (let k = 0; k < 6; k++) { const t = (k + 0.5) / 6; g.box(2.25, 0.14, 0.14, '#f2c230', { x: -L / 2 + L * t, y: 1.18 + Math.sin(t * Math.PI) * 0.35, z, rz: Math.cos(t * Math.PI) * 0.16 }); }
  }
  if (type === 1) { g.box(8, 0.3, 4.6, '#d8cdb8', { y: 0.15 }).box(7.4, 2.4, 3.2, WHITE, { y: 1.5 }).roof(8.4, 1.5, 0.01, '#e5383b', { y: 9 }); g.at(0, 2.7, 0, Math.PI / 2, 1, (q) => q.roof(4.4, 1.5, 8.2, '#e5383b', { jit: 0.08 })); for (let k = 0; k < 3; k++) g.box(0.9, 1.5, 0.1, '#5d4333', { x: -2.5 + k * 2.5, y: 1.1, z: 1.62 }).box(0.8, 0.8, 0.1, '#9fd3e6', { x: -1.35 + k * 2.5, y: 1.6, z: 1.62 }); g.cyl(0.06, 0.06, 5, DARK, { x: 0, y: 2.5, z: 3.6, seg: 5 }).box(1.4, 0.45, 0.06, '#e5383b', { x: 0.75, y: 4.7, z: 3.6 }).box(1.4, 0.45, 0.06, '#fff', { x: 0.75, y: 4.25, z: 3.6 }); g.p.length -= 0; }
  if (type === 2) { g.box(5.4, 0.3, 4.4, '#d8cdb8', { y: 0.15 }).box(4.8, 2.2, 3, WHITE, { y: 1.4 }).box(4.84, 0.4, 3.04, '#3fa34d', { y: 0.6 }).roof(5.8, 1.5, 4, '#3fa34d', { y: 2.5, jit: 0.08 }).box(0.9, 1.5, 0.1, '#5d4333', { y: 1.05, z: 1.52 }).box(0.35, 1.1, 0.12, '#e5383b', { y: 3.25, z: 1.98 }).box(1.1, 0.35, 0.13, '#e5383b', { y: 3.25, z: 1.98 }); }
  if (type === 3) { const cs = ['#e5383b', '#f2c230', '#2f7fe0', '#3fa34d', '#ff6a13']; for (let k = 0; k < 5; k++) g.at((k - 2) * 2.1, 0, (k % 2) * 2.2 - 1.1, 0, 1, (q) => { stilts(q, 1.9, 1.7, 1.9); q.box(1.7, 0.7, 1.1, WOOD, { y: 0.5 }).cone(1.45, 0.9, cs[k], { y: 2.3, seg: 4, ry: Math.PI / 4 }); for (let j = 0; j < 3; j++) q.ball(0.2, cs[(k + j + 1) % 5], { x: -0.5 + j * 0.5, y: 1, det: 0 }); }); }
  if (type === 4) { for (let k = 0; k < 4; k++) g.at((k % 2) * 2.6 - 1.3, 0, (k >> 1) * 2.4 - 1.6, 0, 1, (q) => q.box(0.15, 1, 0.15, DARK, { y: 0.5 }).box(2.3, 0.12, 1.6, '#23406e', { y: 1.15, rx: 0.42 }).box(0.06, 0.14, 1.6, '#cfe0f2', { y: 1.16, rx: 0.42 }).box(2.3, 0.14, 0.06, '#cfe0f2', { y: 1.16, rx: 0.42 })); stilts(g.at(3.6, 0, 0, 0, 1, (q) => { stilts(q, 1.6, 1.6, 2.4); q.cyl(0.95, 0.95, 1.5, '#2f7fe0', { y: 3.1, seg: 10 }).cone(1.05, 0.5, '#ff6a13', { y: 4.1, seg: 10 }); }), 0, 0, 0.01); }
  if (type === 5) { g.box(6.8, 0.4, 5, '#a9764c', { y: 0.5 }); for (const x of [-3, -1, 1, 3]) for (const z of [-2, 2]) g.box(0.22, 2.4, 0.22, '#5d4333', { x, y: 1.6, z }); g.roof(8, 2.6, 6.2, '#7b4fd0', { y: 2.8, jit: 0.08, ridge: 0.6 }).box(2, 0.35, 1.2, WOOD, { y: 0.35, z: 3 }).box(0.14, 0.8, 0.14, '#f2c230', { x: -0.2, y: 5.6, z: 1.8, rz: 0.4 }).box(0.14, 0.8, 0.14, '#f2c230', { x: 0.2, y: 5.6, z: 1.8, rz: -0.4 }); }
  return g;
}

function label(text, k, col, w = 512, h = 128) {
  return canvasTex(w, h, (c) => {
    c.font = '400 58px Anton, Impact, sans-serif'; const tw = Math.min(w - 150, c.measureText(text).width), bw = tw + (k ? 128 : 50), x = (w - bw) / 2;
    c.lineWidth = 8; c.strokeStyle = '#15141a'; c.fillStyle = '#f4efe3'; c.beginPath(); c.moveTo(x + 6, 24); c.lineTo(x + bw - 6, 18); c.lineTo(x + bw - 12, 108); c.lineTo(x + 12, 112); c.closePath(); c.fill(); c.stroke();
    if (k) { c.fillStyle = col; c.beginPath(); c.arc(x + 48, 65, 44, 0, TAU); c.fill(); c.stroke(); icon(c, k, 60, x + 18, 35); }
    c.fillStyle = '#15141a'; c.textBaseline = 'middle'; c.fillText(text, x + (k ? 102 : 25), 68, tw);
  });
}

export class World3D {
  constructor(scene, hi) {
    this.scene = scene; this.hi = hi; this.t = 0; this.R = rng(42); this.pop = new Map(); this.vkey = []; this.stages = VILLAGES.map(() => -1); this.trees = VILLAGES.map(() => 0);
    this.terrain(); this.water(); this.pit(); this.scenery(); this.depots(); this.villages(); this.projects(); this.zones(); this.wil = new Wilayah3D(scene, hi, this.wt); this.dirty = true;
  }
  add(o, x = 0, y = 0, z = 0, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; this.scene.add(o); return o; }

  terrain() {
    const g = new Geo(), R = this.R, S = 132, rr = [[0, -7], [4.2, -7], [5, -5], [6.8, -5], [7.6, -2.6], [9.3, -2.6], [10.4, 0], [12.2, 0], [15, 0], [18.5, 0], [23, 0], [27.8, 0], [34.2, 0], [38, 0], [42, 0]];
    for (let r = 47; r <= 107; r += 5) rr.push([r, 0]);
    const col = (r, a, x, z) => {
      if (r < 4.5) return ['#5f4a42', '#54413b']; if (r < 5) return ['#3a3338', '#2f2a30']; if (r < 7) return ['#b5744c', '#a86a45']; if (r < 7.7) return ['#2b2930', '#37333b']; if (r < 9.4) return ['#cf8a58', '#c27e4f']; if (r < 11) return ['#b8703f', '#c97d49'];
      if (r < 27.8) return ['#dc9a62', '#da9760', '#de9e67']; if (r < 34.3) return ['#a9805f', '#a37a5a'];
      const n = Math.sin(x * 0.09 + 1) + Math.sin(z * 0.11 + x * 0.05) + Math.sin(a * 5) * 0.4;
      if (r < 42) return n > 0.3 ? ['#a9c069', '#b3c473'] : ['#cfae6a', '#d6b373'];
      if (r > 112) return ['#5a9a6b', '#4f8d63', '#68a873'];
      return n > 0.8 ? ['#93c266', '#8bba60'] : n > -0.7 ? ['#7db35c', '#86ba62', '#77ab58'] : ['#6ba355', '#72a95a'];
    };
    const at = (i, k) => { const [r, y] = rr[i], odd = r > 34.3 ? (i % 2) * 0.5 : 0, a = (k + odd) * TAU / S, hill = r > 110 ? Math.sin(a * 7) * 3 + Math.sin(a * 13 + 2) * 2.4 : 0; return [Math.cos(a) * r, y + hill * (r < 120 ? 0.4 : 1), Math.sin(a) * r]; };
    const tri = (A, B, D) => { const x = (A[0] + B[0] + D[0]) / 3, z = (A[2] + B[2] + D[2]) / 3, r = hyp(x, z), c = col(r, Math.atan2(z, x), x, z); const b = new THREE.BufferGeometry(); g.p.push(...A, ...B, ...D); const k = C(c[(R() * c.length) | 0]); for (let i = 0; i < 3; i++) { g.c.push(k.r, k.g, k.b); g.t.push(0); } };
    for (let i = 0; i < rr.length - 1; i++) for (let k = 0; k < S; k++) { const a = at(i, k), b = at(i, k + 1), c = at(i + 1, k), d = at(i + 1, k + 1); if (i === 0) tri(a, d, c); else { tri(a, b, d); tri(a, d, c); } }
    const m = new THREE.Mesh(g.build(), MAT); m.receiveShadow = true; this.scene.add(m); this.ground = m;
    // jejak roda dan tanggul jalan hauling
    for (const r of [R_ROAD - 1.35, R_ROAD + 1.0]) this.scene.add(flatMesh(ring(r, r + 0.5, '#8a6448', 0.03)));
    const berm = new Geo(); for (const r of [R_ROAD - ROAD_HALF - 0.1, R_ROAD + ROAD_HALF + 0.1]) for (let k = 0; k < 80; k++) if (k % 4) { const a = k * TAU / 80; berm.at(Math.cos(a) * r, 0, Math.sin(a) * r, -a, 1, (q) => q.box(0.5, 0.32, 1.7, '#c98a57', { y: 0.12, taper: 0.5, jit: 0.1 })); }
    this.scene.add(solid(berm, 0));
    // jalan setapak
    for (const v of VILLAGES) { if (v.reg) continue; const d = hyp(v.x, v.z), L = [], n = 10; for (let k = 0; k <= n; k++) { const r = 34.6 + (d - 5 - 34.6) * k / n, a = Math.atan2(v.z, v.x) + Math.sin(k * 1.4 + v.i) * 0.018; L.push([Math.cos(a) * r, Math.sin(a) * r]); } this.scene.add(flatMesh(ribbon(L, 1.15, '#d9b878', 0.02))); }
  }

  water() {
    const L = [], B = []; for (let z = -104; z <= 104; z += 4) { L.push([riverX(z), z]); }
    const bank = flatMesh(ribbon(L, (i) => RIVER_HALF + 0.9 + Math.sin(i * 1.7) * 0.35, '#d8bd85', 0.03)); this.scene.add(bank);
    const wm = toon({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); wm.customProgramCacheKey = () => 'water';
    const old = wm.onBeforeCompile; this.wt = { value: 0 };
    wm.onBeforeCompile = (s) => { old(s); s.uniforms.uT = this.wt; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; uniform float uT;').replace('#include <color_fragment>', `#include <color_fragment>
        float w = sin( vW.y * 1.1 - uT * 2.2 + sin( vW.x * 1.7 ) * 1.3 ) + sin( vW.y * 0.43 - uT * 1.3 + vW.x * 0.8 );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.86, 0.97, 0.95 ), step( 1.55, w ) ); diffuseColor.rgb *= 1.0 - 0.12 * step( w, -1.3 );`); };
    this.scene.add(flatMesh(ribbon(L, RIVER_HALF, '#39b3b5', 0.05), { mat: wm }));
    const lk = (r, c, y, mat) => { const m = flatMesh(ring(0.01, r, c, y, 26), { mat }); m.position.set(LAKE.x, 0, LAKE.z); this.scene.add(m); };
    lk(LAKE.r + 1.1, '#d8bd85', 0.03); lk(LAKE.r, '#2f9fc4', 0.05, wm);
    this.bridgeG = projectGeo(0).build(); for (const z of BRIDGES) this.add(solid(this.bridgeG, 0.06), riverX(z), 0, z);
    // jukung pasar terapung
    const j = new Geo(); j.box(3.4, 0.4, 1, '#8a5a3a', { y: 0.2, taper: 1.15 }).cone(0.5, 1, '#8a5a3a', { x: 2.1, y: 0.22, rz: -Math.PI / 2, seg: 4 }).cone(0.5, 1, '#8a5a3a', { x: -2.1, y: 0.22, rz: Math.PI / 2, seg: 4 }).ball(0.3, '#ff6a13', { x: 0.6, y: 0.55, det: 0 }).ball(0.3, '#f2c230', { x: 1.1, y: 0.55, z: 0.15, det: 0 }).ball(0.3, '#3fa34d', { x: 0.8, y: 0.8, det: 0 }).cyl(0.25, 0.35, 0.8, '#d63a8e', { x: -0.8, y: 0.8, seg: 6 }).ball(0.24, '#c98d62', { x: -0.8, y: 1.35 }).cone(0.62, 0.4, '#e8cf8e', { x: -0.8, y: 1.6, seg: 9 });
    this.boats = [0, 1, 2, 3].map((i) => { const b = solid(j, 0.05); this.scene.add(b); b.userData = { z: -90 + i * 45, v: i % 2 ? 1.5 : -1.2, o: i % 2 ? 1.3 : -1.3 }; return b; });
  }

  pit() {
    // ekskavator di dasar tambang
    const base = new Geo(); base.box(0.8, 0.7, 3.4, DARK, { x: -1.1, y: 0.35 }).box(0.8, 0.7, 3.4, DARK, { x: 1.1, y: 0.35 });
    const top = new Geo(); top.box(2.6, 1.2, 2.8, '#ff6a13', { y: 1.4 }).box(1, 1.2, 1.2, '#9fd3e6', { x: -0.7, y: 2.4, z: 0.6 }).box(1.9, 0.9, 0.9, DARK, { y: 1.3, z: -1.7 });
    const arm = new Geo(); arm.box(0.5, 0.55, 3.8, '#ff6a13', { z: 1.6, y: 1, rx: -0.6 }).box(0.42, 0.45, 2.8, '#f2c230', { z: 4, y: 1.3, rx: 0.8 }).box(1.3, 0.9, 0.9, DARK, { z: 4.9, y: 0.1 });
    this.exc = this.add(solid(base, 0.06), -0.6, -7, 0.4, 0.6); this.excT = solid(top, 0.06); this.excA = solid(arm, 0.06); this.excA.position.set(0.6, 1.2, 0.8); this.excT.add(this.excA); this.exc.add(this.excT);
    // pagar batas tambang
    const f = new Geo(); for (let k = 0; k < 40; k++) { const a = k * TAU / 40; f.at(Math.cos(a) * 12, 0, Math.sin(a) * 12, -a, 1, (q) => { q.box(0.14, 0.9, 0.14, k % 2 ? '#fff' : '#e5383b', { y: 0.45 }).box(0.06, 0.12, 1.95, k % 2 ? '#e5383b' : '#fff', { y: 0.72, z: 0.95 }); }); }
    this.scene.add(solid(f, 0.035));
  }

  scenery() {
    const R = this.R, free = (x, z, m = 0) => {
      const r = hyp(x, z); if (r < 38 + m || r > 104) return false; if (Math.abs(x - riverX(z)) < 6 + m) return false; if (hyp(x - LAKE.x, z - LAKE.z) < LAKE.r + 2 + m || hyp(x - PEN.x, z - PEN.z) < 8) return false;
      for (const v of VILLAGES) { if (hyp(v.x - x, v.z - z) < 16) return false; const d = hyp(v.x, v.z); if (r < d) { const u = (x * v.x + z * v.z) / d; if (u > 0 && Math.abs(x * v.z - z * v.x) / d < 2.8) return false; } }
      for (const s of SITES) if (hyp(s.x - x, s.z - z) < 8.5) return false; return true;
    };
    const leaf = new Geo(); leaf.cyl(0.18, 0.28, 1.7, '#7a5238', { y: 0.85, seg: 5 }).ball(1.25, WHITE, { y: 2.5, tint: 1, jit: 0.2, sy: 0.95 }).ball(0.8, WHITE, { x: 0.75, y: 1.95, z: 0.3, tint: 1, jit: 0.2, det: 0 });
    const palm = new Geo(); for (let k = 0; k < 4; k++) palm.cyl(0.13, 0.17, 0.95, '#9a7350', { x: k * k * 0.05, y: 0.45 + k * 0.9, rz: -0.06 * k, seg: 5 });
    for (let k = 0; k < 9; k++) palm.at(0.5, 3.75, 0, k * TAU / 9 + (k % 2) * 0.1, 1, (q) => q.ball(1, WHITE, { x: 1.05, y: k % 2 ? 0.2 : -0.12, sx: 1.15, sy: 0.09, sz: 0.34, rz: k % 2 ? 0.02 : -0.32, tint: 1, det: 0, jit: 0.25 }));
    for (let k = 0; k < 3; k++) palm.ball(0.19, '#7a5238', { x: 0.5 + Math.cos(k * 2) * 0.24, y: 3.45, z: Math.sin(k * 2) * 0.24, det: 0 });
    const rock = new Geo(); rock.ball(0.7, '#a7a29a', { det: 0, y: 0.25, jit: 0.15, sx: 1.2 });
    const bush = new Geo(); bush.ball(0.6, WHITE, { y: 0.35, tint: 1, det: 0, jit: 0.2 }).ball(0.42, WHITE, { x: 0.55, y: 0.25, tint: 1, det: 0, jit: 0.2 });
    const greens = ['#4f9d4e', '#5dae52', '#3f8c55', '#74b84f'].map(C), pals = ['#5cae4f', '#7cc04f'].map(C), n = this.hi ? 1 : 0.55;
    const put = (geo, cnt, cs, s0, s1, line, m) => { const P = new Pool(this.scene, geo, cnt, line, { recv: false, duck: true }); let k = 0, tries = 0; while (k < cnt && tries++ < cnt * 12) { const a = R() * TAU, r = 38 + Math.sqrt(R()) * 66, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!free(x, z, m)) continue; k++; const y = r > 110 ? (r - 108) * 0.35 : 0; P.push(mat4(M, x, y - 0.05, z, R() * TAU, s0 + R() * (s1 - s0)), cs && cs[(R() * cs.length) | 0]); } P.end(); };
    put(leaf, (250 * n) | 0, greens, 0.85, 1.7, 0.07, 0); put(palm, (84 * n) | 0, pals, 0.9, 1.5, 0.035, 0); put(rock, (60 * n) | 0, null, 0.5, 1.5, 0.05, 0); put(bush, (145 * n) | 0, greens, 0.6, 1.2, 0.045, -3);
    const tuft = new Geo(); for (let k = 0; k < 4; k++) tuft.cone(0.09, 0.55, WHITE, { x: Math.cos(k * 1.6) * 0.14, y: 0.24, z: Math.sin(k * 1.6) * 0.14, rz: -Math.cos(k * 1.6) * 0.35, rx: Math.sin(k * 1.6) * 0.35, seg: 3, tint: 1 });
    const flower = new Geo(); for (const [x, z] of [[0, 0], [0.4, 0.2], [-0.2, 0.4]]) flower.cyl(0.03, 0.03, 0.35, '#4f9d4e', { x, y: 0.17, z, seg: 3 }).ball(0.13, WHITE, { x, y: 0.4, z, tint: 1, det: 0 });
    put(tuft, (480 * n) | 0, ['#a6d06c', '#5f9d4c', '#c3d77e'].map(C), 0.8, 1.9, 0, -4); put(flower, (130 * n) | 0, ['#f2c230', '#ffffff', '#ee6ab0', '#ff9a4d'].map(C), 0.8, 1.5, 0, -4);
    this.plantP = new Pool(this.scene, (() => { const g = new Geo(); g.cyl(0.12, 0.18, 1, '#7a5238', { y: 0.5, seg: 5 }).cone(0.9, 1.5, WHITE, { y: 1.6, tint: 1, seg: 6, jit: 0.2 }).cone(0.66, 1.2, WHITE, { y: 2.3, tint: 1, seg: 6, jit: 0.2 }); return g; })(), 400, 0.05, { duck: true }); this.greens = greens;
    // gunung & awan di kejauhan
    const hill = new Geo(); for (let k = 0; k < 18; k++) { const a = k * TAU / 18 + R() * 0.2, r = 285 + R() * 30, h = 34 + R() * 34; hill.cone(30 + R() * 18, h, ['#5f9f86', '#6fae93', '#558f7b'][k % 3], { x: Math.cos(a) * r, y: h / 2 - 6, z: Math.sin(a) * r, seg: 6, jit: 0.08, ry: R() * 3 }); } this.scene.add(solid(hill, 0, { cast: false }));
    const cl = new Geo(); cl.ball(3, '#fff', {}).ball(2.3, '#fff', { x: 2.8, y: -0.4 }).ball(2, '#fff', { x: -2.7, y: -0.6 }).ball(1.5, '#fff', { x: 4.7, y: -0.9 }); this.clouds = new Pool(this.scene, cl, 14, 0.12, { cast: false }); this.cl = Array.from({ length: 14 }, (_, k) => ({ a: k * TAU / 14, r: 135 + R() * 30, y: 30 + R() * 22, s: 1.3 + R() * 1.6 }));
    // kandang sapi
    const pen = new Geo(), pa = Math.atan2(PEN.z, PEN.x) + Math.PI; for (let k = 0; k < 22; k++) { const a = k * TAU / 22; if (Math.abs(Math.atan2(Math.sin(a - pa), Math.cos(a - pa))) < 0.75) continue; pen.at(Math.cos(a) * PEN.r, 0, Math.sin(a) * PEN.r, -a, 1, (q) => q.box(0.18, 1.1, 0.18, '#7a5238', { y: 0.55 }).box(0.08, 0.14, 1.45, '#b88a5a', { y: 0.9, z: 0.7 }).box(0.08, 0.14, 1.45, '#b88a5a', { y: 0.5, z: 0.7 })); }
    pen.box(2.4, 0.5, 0.8, '#8a5a3a', { x: 2.6, y: 0.3, z: 2.4, ry: 0.7 }).ball(0.55, '#e2c25a', { x: 2.6, y: 0.6, z: 2.4, sy: 0.5, sx: 1.7 }); this.add(solid(pen, 0.045), PEN.x, 0, PEN.z); const pd = flatMesh(ring(0.01, PEN.r, '#c9a466', 0.025, 24)); pd.position.set(PEN.x, 0, PEN.z); this.scene.add(pd);
    const pl = sprite(label('Kandang', 'sapi', '#fff'), 5.4, 1.35); this.add(pl, PEN.x, 4.2, PEN.z);
  }

  depots() {
    this.dep = DEPOTS.map((d, i) => {
      const g = new THREE.Group(), ry = Math.PI / 2 - d.a, b = solid(d.reg ? poskoGeo(d.g) : depotGeo(i), 0.06), bp = d.reg ? { x: REG[d.reg].x + (d.x - REG[d.reg].x) * 0.62, z: REG[d.reg].z + (d.z - REG[d.reg].z) * 0.62 } : { x: d.x * 0.86, z: d.z * 0.86 }; b.position.set(bp.x, 0, bp.z); b.rotation.y = ry; if (d.reg) b.scale.setScalar(0.8); g.add(b);
      const pad = flatMesh(ring(1.9, 2.35, GOODS[d.g].warna, 0.075, 28)); pad.position.set(d.x, 0, d.z); g.add(pad); const pad2 = flatMesh(ring(0.01, 1.9, '#f4e2bd', 0.07, 28)); pad2.position.copy(pad.position); g.add(pad2);
      const s = sprite(label(d.reg ? GOODS[d.g].nama : GOODS[d.g].depo, GOODS[d.g].key, GOODS[d.g].warna), d.reg ? 5 : 6.4, d.reg ? 1.25 : 1.6); s.position.set(bp.x, d.reg ? 4 : 5.6, bp.z); g.add(s); g.visible = false; this.scene.add(g); return { g, b, pad, sp: s, s: 0, gh: false };
    });
  }
  setGoods(n, reg) { this.wil.buka(reg); this.dep.forEach((d, i) => { const on = depoBuka(DEPOTS[i], n, reg); if (on && !d.g.visible) { d.g.visible = true; d.s = 0.01; } if (!on) d.g.visible = false; }); }

  villages() {
    this.hp = [0, 1, 2].map((l) => new Pool(this.scene, houseGeo(l), 170, 0.06, { recv: true })); this.hr = [1, 2, 3, 4, 5].map((r) => new Pool(this.scene, rumahWilayah(r), 40, 0.06, { recv: true })); this.own = []; this.wall = ['#f7f3e8', '#9ed4c5', '#f6c6a8', '#f2d777', '#b9d3f0', '#f0b7c4'].map(C); this.houses = [];
    this.pads = VILLAGES.map((v) => {
      const g = new THREE.Group(); g.position.set(v.x, v.reg ? 0.035 : 0, v.z); const a = flatMesh(ring(0.01, V_RADIUS - 0.35, '#e7cf9a', 0.045, 36)); const b = flatMesh(ring(V_RADIUS - 0.35, V_RADIUS, WHITE, 0.05, 36), { mat: new THREE.MeshBasicMaterial({ color: 0xf4efe3, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 }) }); g.add(a, b);
      const pole = new Geo(); pole.cyl(0.08, 0.1, 4.4, '#6b4a35', { y: 2.2, seg: 5 }).cyl(0.7, 0.85, 0.35, '#cfc6b4', { y: 0.17, seg: 8 }); g.add(solid(pole, 0.045)); const fl = new Geo(); fl.box(1.5, 0.95, 0.07, WHITE, { x: 0.78, y: 3.8 }); const fm = solid(fl.build(), 0.045, { mat: toon({ color: 0xffffff }) }); g.add(fm);
      // kebun, sumur, dan jemuran di sisi desa
      const pr = new Geo(), side = v.i % 2 ? 1 : -1; pr.at(0, 0, 0, Math.PI / 2 - v.a, 1, (q) => {
        q.at(side * 9.2, 0, 1.2, 0.1 * side, 1, (k) => { k.box(3.4, 0.12, 4.2, '#8a5a3a', { y: 0.06 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) k.cone(0.24, 0.5, (v.i + i) % 3 ? '#74b84f' : '#e8b53a', { x: -1.2 + i * 0.8, y: 0.34, z: -1.6 + j * 0.8, seg: 5 }); });
        q.at(-side * 8.4, 0, 2.6, 0, 1, (k) => k.cyl(0.8, 0.85, 0.8, '#a7a29a', { y: 0.4, seg: 9 }).cyl(0.62, 0.62, 0.06, '#39b3b5', { y: 0.8, seg: 9 }).box(0.12, 1.9, 0.12, WOOD, { x: 0.8, y: 0.95 }).box(0.12, 1.9, 0.12, WOOD, { x: -0.8, y: 0.95 }).roof(2.1, 0.6, 1.4, '#c8553d', { y: 1.85 }));
        q.at(-side * 8, 0, -2.4, 0.5, 1, (k) => { k.box(0.1, 1.7, 0.1, WOOD, { x: -1.6, y: 0.85 }).box(0.1, 1.7, 0.1, WOOD, { x: 1.6, y: 0.85 }).box(3.2, 0.04, 0.04, DARK, { y: 1.6 }); ['#e5383b', '#f7f3e8', '#2f7fe0', '#f2c230'].forEach((c, i) => k.box(0.56, 0.75, 0.05, c, { x: -1.1 + i * 0.73, y: 1.22 })); });
      }); g.add(solid(pr, 0.045));
      const s = sprite(label(v.nama), 6.8, 1.7); s.position.set(0, 6.1, 0); g.add(s); g.visible = false; this.scene.add(g); return { g, ring: b, flag: fm, s };
    });
  }
  setOwner(vi, roster, me) { // duel: papan nama pemilik dan warna lingkaran desa
    vi.forEach((v, i) => { const o = v ? v[7] : 0, R = o && roster.get(o), k = R ? o + R.name + R.color + (o === me) : ''; if ((this.own[i]?.k || '') === k) return; const P = this.pads[i]; this.own[i] = { k, c: R ? WARNA[R.color] : null }; P.s.material.map.dispose(); P.s.material.map = R ? papan(o === me ? 'Desaku' : R.name, null, o === me ? '#f2c230' : WARNA[R.color]) : label(VILLAGES[i].nama); });
  }
  setVillages(vi) {
    vi.forEach((v, i) => {
      const st = v ? v[0] : -1, tr = v ? v[3] : 0, P = this.pads[i];
      if (st !== this.stages[i]) { const grew = st > this.stages[i] && this.stages[i] >= 0; this.stages[i] = st; P.g.visible = st >= 0; this.pop.set(i, this.t - (grew ? 0 : 0)); this.dirty = true; if (st >= 0) P.flag.children[0].material.color.set(['#c9b79c', '#7ec8e3', '#6fce74', '#ff9a4d', '#ee6ab0', '#f2c230'][st]); }
      if (tr !== this.trees[i]) { if (tr < this.trees[i]) this.trees[i] = 0; this.trees[i] = tr; this.dirty = true; this.pop.set('t' + i, this.t); }
    });
  }

  projects() {
    this.pg = [this.bridgeG]; this.built = {}; this.sites = SITES.map(() => null);
    const sc = new Geo(); for (const x of [-2.4, 2.4]) for (const z of [-2.4, 2.4]) sc.box(0.14, 3.2, 0.14, '#b88a5a', { x, y: 1.6, z }); for (const y of [1.2, 2.5]) for (const s of [-2.4, 2.4]) sc.box(5, 0.1, 0.14, '#d3a56b', { y, z: s }).box(0.14, 0.1, 5, '#d3a56b', { y, x: s }); sc.box(1.8, 0.7, 1.2, '#c9d0dc', { x: 3.6, y: 0.35, z: 1, jit: 0.1 }).box(2.4, 0.3, 0.5, '#a9764c', { x: -3.6, y: 0.2, z: 0.4 }).box(2.4, 0.3, 0.5, '#94643f', { x: -3.6, y: 0.5, z: 0.4, ry: 0.2 });
    this.scaf = solid(sc, 0.05); this.scaf.visible = false; this.scene.add(this.scaf); this.sitePad = new THREE.Mesh(new THREE.RingGeometry(4.0, 4.45, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff6a13, transparent: true, depthWrite: false })); this.sitePad.position.y = 0.09; this.sitePad.visible = false; this.scene.add(this.sitePad);
  }
  setProject(pj) { const s = pj && SITES[pj.s]; this.scaf.visible = this.sitePad.visible = !!s; if (s) { this.scaf.position.set(s.x, 0, s.z); this.sitePad.position.set(s.x, 0.09, s.z); } }
  setBuilt(bt) {
    for (const s of SITES) {
      const l = bt[s.i] || 0;
      if (l && !this.sites[s.i]) { const geo = (this.pg[s.type] ||= projectGeo(s.type).build()), m = solid(geo, 0.06); const ry = s.type === 0 ? 0 : Math.atan2(-s.x, -s.z); this.add(m, s.x, 0, s.z, ry); m.scale.setScalar(0.01); m.userData.s = 0.01; this.sites[s.i] = m; }
      else if (!l && this.sites[s.i]) { this.scene.remove(this.sites[s.i]); this.sites[s.i] = null; }
    }
  }

  zones() {
    const z = (r, c, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.45, r, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); m.position.y = 0.1; m.visible = false; this.scene.add(m); return m; };
    this.blast = z(BLAST_R, 0xe5383b, 1); const fill = new THREE.Mesh(new THREE.CircleGeometry(BLAST_R, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe5383b, transparent: true, opacity: 0.25, depthWrite: false })); this.blast.add(fill); this.meet = z(4.4, 0xf2c230, 1);
    const mf = new THREE.Mesh(new THREE.CircleGeometry(4.2, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf2c230, transparent: true, opacity: 0.3, depthWrite: false })); this.meet.add(mf);
  }

  rebuildInst() {
    const T = this.t, big = (dt) => { if (dt >= 0.7) return 1; const u = dt / 0.7; return u < 0 ? 0 : 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2); }; let anim = false;
    for (const p of this.hp) p.begin(); for (const p of this.hr) p.begin();
    VILLAGES.forEach((v, i) => { const st = this.stages[i]; if (st < 0) return; const n = houseCount(st), dt = T - (this.pop.get(i) ?? -9); if (dt < 1.4) anim = true; for (let k = 0; k < n; k++) { const h = HOUSES[i][k], l = clamp(st >= 4 ? (k % 3 ? 2 : 1) : st >= 2 ? (k < st + 1 ? 1 : 0) : st === 1 && k === 0 ? 1 : 0, 0, 2), s = h.s * Math.max(0.01, big(dt - k * 0.07)); (v.reg ? this.hr[v.reg - 1] : this.hp[l]).push(mat4(M, h.x, 0, h.z, h.rot, v.reg ? s * (0.82 + st * 0.05) : s), this.wall[(h.seed * 6) | 0]); } });
    for (const p of this.hp) p.end(); for (const p of this.hr) p.end();
    this.plantP.begin();
    VILLAGES.forEach((v, i) => { const n = this.stages[i] < 0 ? 0 : this.trees[i]; if (!n) return; const r = rng(500 + i), dt = T - (this.pop.get('t' + i) ?? -9); if (dt < 1) anim = true; for (let k = 0; k < n; k++) { const a = v.a + Math.PI + (k % 2 ? 1 : -1) * (0.55 + r() * 1.5), d = 7 + r() * 8, x = v.x + Math.cos(a) * d, z = v.z + Math.sin(a) * d; if (Math.abs(x - riverX(z)) < 5 || hyp(x, z) < 36.5 || v.reg) { r(); continue; } this.plantP.push(mat4(M, x, 0, z, r() * 6, (0.65 + r() * 0.5) * Math.max(0.01, k === n - 1 ? big(dt) : 1)), this.greens[k % 4]); } });
    this.plantP.end(); this.dirty = anim;
  }

  // bangunan yang menutupi pemain dibuat tembus pandang
  ghost(me) {
    const cover = (x, z, r) => me && me.z < z + 0.5 && me.z > z - 7.5 - r && Math.abs(me.x - x) < 2.6 + r;
    for (const d of this.dep) { const on = !!cover(d.b.position.x, d.b.position.z, 0); if (on !== d.gh) { d.gh = on; d.b.children[0].material = on ? GHOST : MAT; d.b.children[1].visible = !on; d.sp.material.opacity = on ? 0.3 : 1; } }
    this.sites.forEach((m, i) => { if (!m || SITES[i].type === 0) return; const on = !!cover(m.position.x, m.position.z, 1.6); if (on !== !!m.userData.gh) { m.userData.gh = on; m.children[0].material = on ? GHOST : MAT; m.children[1].visible = !on; } });
  }

  update(dt, st) {
    this.t += dt; const t = this.t; this.wt.value = t; if (this.dirty) this.rebuildInst();
    this.excT.rotation.y = Math.sin(t * 0.5) * 1.3; this.excA.rotation.x = Math.sin(t * 1.0) * 0.22;
    for (const b of this.boats) { const u = b.userData; u.z += u.v * dt; if (u.z > 100) u.z = -100; if (u.z < -100) u.z = 100; const sl = (riverX(u.z + 1) - riverX(u.z)); b.position.set(riverX(u.z) + u.o, 0.02 + Math.sin(t * 2 + u.z) * 0.05, u.z); b.rotation.y = Math.atan2(sl, 1) - Math.PI / 2 * Math.sign(u.v); b.rotation.z = Math.sin(t * 1.6 + u.z) * 0.04; }
    this.clouds.begin(); for (const c of this.cl) { c.a += dt * 0.004; this.clouds.push(mat4(M, Math.cos(c.a) * c.r, c.y, Math.sin(c.a) * c.r, -c.a + 1.57, c.s)); } this.clouds.end();
    for (const d of this.dep) if (d.g.visible && d.s < 1) { d.s = Math.min(1, d.s + dt * 1.8); const u = d.s; d.b.scale.setScalar(1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2)); }
    for (const m of this.sites) if (m && m.userData.s < 1) { const u = (m.userData.s = Math.min(1, m.userData.s + dt * 1.2)); m.scale.setScalar(Math.max(0.01, 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2))); }
    this.pads.forEach((p, i) => { if (!p.g.visible) return; const want = st.want?.has(i); p.ring.material.color.set(want ? 0xff6a13 : this.own[i]?.c || 0xf4efe3); const s = want ? 1 + Math.sin(t * 7) * 0.035 : 1; p.ring.scale.set(s, 1, s); p.flag.rotation.y = Math.sin(t * 1.7 + i) * 0.35; });
    const hc = this.wil.hancur || 0; if (hc || this.hcL) { this.hcL = hc; this.dep.forEach((d, i) => { const k = i < 8 ? clamp(hc * 8 - i, 0, 1) : 0; d.b.rotation.z = k * (i % 2 ? 0.32 : -0.28) + (k && k < 1 ? Math.sin(t * 30) * 0.05 : 0); d.b.position.y = -k * 0.7; }); }
    this.dep.forEach((d, i) => { const w = st.depWant === i; const s = w ? 1 + Math.sin(t * 7) * 0.08 : 1; d.pad.scale.set(s, 1, s); });
    if (this.sitePad.visible) this.sitePad.scale.setScalar(1 + Math.sin(t * 5) * 0.03);
    const bl = st.es?.find((e) => e.k === 'blast'), rm = st.es?.find((e) => e.k === 'rembuk'); this.blast.visible = !!bl; if (bl) { this.blast.children[0].material.opacity = 0.18 + 0.16 * Math.sin(t * 12); } this.meet.visible = !!rm; if (rm) { this.meet.position.set(rm.x, 0.1, rm.z); this.meet.scale.setScalar(1 + Math.sin(t * 5) * 0.03); }
  }
}
