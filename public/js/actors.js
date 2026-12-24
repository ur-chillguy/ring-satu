// Semua yang bergerak: petugas, warga, truk, sapi, barang, debu, partikel.
import { THREE, Geo, Pool, toon, mat4, canvasTex, sprite } from './toon.js';
import { Lemari } from './kostum3d.js';
import { bacaLook } from '../shared/kostum.js';
import { GOODS, WARNA } from '../shared/config.js';
import { VILLAGES, R_ROAD, TAU, V_RADIUS, hyp, rng, inRiver, LAKE, REG, regOf, uOf } from '../shared/world.js';

const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), W = '#ffffff', INKC = '#23222a', SKIN = '#d79a6c';
export const COLS = WARNA.map((c) => new THREE.Color(c));

function folkGeo() { const g = new Geo(); g.cyl(0.3, 0.46, 1.05, W, { y: 0.72, tint: 1, seg: 7 }).ball(0.4, SKIN, { y: 1.55 }).ball(0.42, '#2b2320', { y: 1.66, z: -0.08, sy: 0.8 }).box(0.08, 0.13, 0.05, INKC, { x: 0.13, y: 1.56, z: 0.38 }).box(0.08, 0.13, 0.05, INKC, { x: -0.13, y: 1.56, z: 0.38 }).box(0.16, 0.6, 0.2, SKIN, { x: 0.46, y: 1.0, rz: 0.3 }).box(0.16, 0.6, 0.2, SKIN, { x: -0.46, y: 1.0, rz: -0.3 }).box(0.24, 0.22, 0.3, INKC, { x: 0.15, y: 0.11 }).box(0.24, 0.22, 0.3, INKC, { x: -0.15, y: 0.11 }); return g; }
export function goodGeo(i) {
  const g = new Geo();
  [() => g.box(0.95, 0.2, 0.72, '#2f7fe0', { y: 0.1 }).box(0.85, 0.12, 0.66, '#fff', { y: 0.1, x: 0.07 }).box(0.9, 0.2, 0.7, '#f2c230', { y: 0.31, ry: 0.2 }).box(0.86, 0.18, 0.66, '#e5383b', { y: 0.51, ry: -0.12 }),
    () => g.box(0.95, 0.66, 0.6, '#fff', { y: 0.35 }).box(0.5, 0.16, 0.63, '#e5383b', { y: 0.36 }).box(0.16, 0.5, 0.63, '#e5383b', { y: 0.36 }).box(0.4, 0.1, 0.1, INKC, { y: 0.76 }),
    () => g.cyl(0.4, 0.28, 0.42, '#b5633c', { y: 0.21, seg: 7 }).cyl(0.06, 0.07, 0.5, '#6b4a35', { y: 0.6, seg: 5 }).ball(0.36, '#5cc26a', { y: 0.98, det: 0, jit: 0.2 }).ball(0.24, '#3fa34d', { x: 0.24, y: 0.8, det: 0 }),
    () => g.ball(0.5, '#f2c230', { y: 0.42, sy: 0.85 }).cyl(0.3, 0.17, 0.26, '#f2c230', { y: 0.92, seg: 7 }).tor(0.19, 0.06, '#e5383b', { y: 0.8, rx: Math.PI / 2, seg: 8 }),
    () => g.box(1.05, 0.5, 0.66, '#d6dce6', { y: 0.26, taper: 0.9 }).box(1.07, 0.24, 0.68, '#8d99ae', { y: 0.25, taper: 0.95 }),
    () => g.box(1.0, 0.5, 0.54, '#ff6a13', { y: 0.26 }).box(0.24, 0.16, 0.58, '#f2c230', { y: 0.4 }).box(0.6, 0.09, 0.1, INKC, { y: 0.72 }).box(0.09, 0.22, 0.1, INKC, { x: 0.28, y: 0.6 }).box(0.09, 0.22, 0.1, INKC, { x: -0.28, y: 0.6 }),
    () => g.cyl(0.56, 0.56, 0.24, '#d63a8e', { y: 0.55, rx: Math.PI / 2, seg: 12 }).cyl(0.46, 0.46, 0.3, '#fff', { y: 0.55, rx: Math.PI / 2, seg: 12 }).ball(0.1, '#f2c230', { x: 0.58, y: 0.55, det: 0 }).ball(0.1, '#f2c230', { x: -0.58, y: 0.55, det: 0 }).ball(0.1, '#f2c230', { y: 1.13, det: 0 }),
    () => g.box(0.86, 0.24, 0.56, '#a98af0', { y: 0.16 }).box(0.8, 0.1, 0.5, INKC, { y: 0.04 }).cyl(0.13, 0.2, 0.4, '#7b4fd0', { y: 0.46, seg: 8 }).ball(0.24, '#7b4fd0', { y: 0.78 }),
    () => g.box(0.92, 0.62, 0.7, '#bfe9f7', { y: 0.32, jit: 0.05 }).box(0.5, 0.1, 0.72, '#ffffff', { x: -0.15, y: 0.52 }).box(0.1, 0.4, 0.72, '#8fd0ea', { x: 0.28, y: 0.3 }),
    () => g.cyl(0.55, 0.38, 0.34, '#b5633c', { y: 0.18, seg: 9 }).ball(0.42, '#f2c230', { y: 0.42, sy: 0.6 }).cone(0.12, 0.6, '#5cc26a', { y: 0.85, seg: 4 }).cone(0.1, 0.5, '#e5383b', { x: 0.22, y: 0.75, rz: -0.4, seg: 4 }).cone(0.1, 0.5, '#fff', { x: -0.22, y: 0.75, rz: 0.4, seg: 4 }),
    () => g.cyl(0.22, 0.22, 1.9, '#7fa2c8', { y: 0.24, rz: Math.PI / 2, seg: 9 }).cyl(0.3, 0.3, 0.24, '#5b7fa6', { x: 0.85, y: 0.24, rz: Math.PI / 2, seg: 9 }).cyl(0.3, 0.3, 0.24, '#5b7fa6', { x: -0.85, y: 0.24, rz: Math.PI / 2, seg: 9 }).cyl(0.22, 0.22, 1.9, '#9bb9d8', { y: 0.62, z: 0.05, rz: Math.PI / 2, seg: 9 }),
    () => g.box(0.86, 0.14, 0.66, '#e8b04a', { y: 0.08 }).box(0.78, 0.2, 0.58, '#fff', { y: 0.24, ry: 0.1 }).box(0.86, 0.1, 0.66, '#e8b04a', { y: 0.4, ry: -0.06 }).box(0.3, 0.04, 0.3, '#e5383b', { x: 0.15, y: 0.47 }),
    () => g.box(0.86, 0.5, 0.6, '#cfe8ee', { y: 0.26 }).box(0.5, 0.26, 0.1, '#fff', { y: 0.3, z: 0.32 }).tor(0.14, 0.03, INKC, { x: 0.3, y: 0.3, z: 0.34, seg: 8 }).tor(0.14, 0.03, INKC, { x: -0.3, y: 0.3, z: 0.34, seg: 8 }).box(0.88, 0.1, 0.62, '#39b3b5', { y: 0.5 }),
    () => g.cyl(0.26, 0.36, 0.85, '#f0a35e', { y: 0.5, seg: 7 }).ball(0.32, SKIN, { y: 1.14 }).ball(0.33, '#2b2320', { y: 1.22, z: -0.07, sy: 0.8 }).box(0.07, 0.11, 0.05, INKC, { x: 0.11, y: 1.14, z: 0.3 }).box(0.07, 0.11, 0.05, INKC, { x: -0.11, y: 1.14, z: 0.3 }).box(0.12, 0.6, 0.15, SKIN, { x: 0.4, y: 1.2, rz: -0.5 }).box(0.12, 0.6, 0.15, SKIN, { x: -0.4, y: 1.2, rz: 0.5 })][i]();
  return g;
}
function truckGeo() { // dump truck, muka ke +z
  const g = new Geo(); g.box(2.5, 0.6, 5.6, DARKY, { y: 1.35 }).box(2.9, 1.3, 1.5, '#f2c230', { y: 2.1, z: 2.1 }).box(1.35, 1.2, 1.3, '#f2c230', { x: -0.7, y: 3.2, z: 1.9 }).box(1.1, 0.7, 0.1, '#9fd3e6', { x: -0.7, y: 3.3, z: 2.57 }).box(2.2, 0.5, 0.1, INKC, { y: 1.9, z: 2.87 }).box(0.4, 0.3, 0.1, '#fff', { x: 1.1, y: 1.5, z: 2.88 }).box(0.4, 0.3, 0.1, '#fff', { x: -1.1, y: 1.5, z: 2.88 });
  g.box(3.2, 1.5, 4, '#ffcf3d', { y: 2.7, z: -1.0, taper: 1.14, taperZ: 1.05 }).box(3.5, 0.2, 2, '#ffcf3d', { y: 3.95, z: 1.4 }).ball(1.6, '#2b2930', { y: 3.4, z: -1.1, sy: 0.5, sx: 0.95, sz: 1.2, jit: 0.3 }).box(3.3, 0.2, 0.1, '#e5383b', { y: 2.4, z: -3.05 }).cyl(0.04, 0.04, 2.6, INKC, { x: 1.4, y: 4.6, z: 2.5, seg: 4 }).box(0.7, 0.45, 0.05, '#e5383b', { x: 1.05, y: 5.6, z: 2.5 });
  return g;
}
const DARKY = '#3d3c43';
const wheelGeo = () => new Geo().cyl(0.85, 0.85, 0.7, '#2b2930', { rz: Math.PI / 2, seg: 10 }).cyl(0.4, 0.4, 0.76, '#f2c230', { rz: Math.PI / 2, seg: 6 });
const waterGeo = () => new Geo().box(1.9, 0.4, 4, DARKY, { y: 0.8 }).box(1.9, 1.3, 1.1, '#19b5b0', { y: 1.6, z: 1.5 }).box(1.6, 0.6, 0.1, '#cfeef5', { y: 1.9, z: 2.07 }).cyl(0.95, 0.95, 2.6, '#e9f7fb', { y: 1.85, z: -0.6, rx: Math.PI / 2, seg: 10 }).cyl(0.98, 0.98, 0.3, '#2f7fe0', { y: 1.85, z: -0.6, rx: Math.PI / 2, seg: 10 }).box(2.1, 0.15, 0.3, '#2f7fe0', { y: 0.7, z: -2.1 })
  .cyl(0.45, 0.45, 0.4, '#2b2930', { x: 0.95, y: 0.45, z: 1.3, rz: Math.PI / 2 }).cyl(0.45, 0.45, 0.4, '#2b2930', { x: -0.95, y: 0.45, z: 1.3, rz: Math.PI / 2 }).cyl(0.45, 0.45, 0.4, '#2b2930', { x: 0.95, y: 0.45, z: -1.3, rz: Math.PI / 2 }).cyl(0.45, 0.45, 0.4, '#2b2930', { x: -0.95, y: 0.45, z: -1.3, rz: Math.PI / 2 });
const cowGeo = () => new Geo().box(0.95, 0.9, 1.7, W, { y: 1.05, tint: 1 }).box(0.97, 0.5, 0.6, '#5b4636', { y: 1.26, z: -0.2 }).box(0.62, 0.6, 0.66, W, { y: 1.6, z: 1.05, tint: 1 }).box(0.5, 0.28, 0.3, '#f2a5a0', { y: 1.42, z: 1.42 }).cone(0.09, 0.36, '#f4efe3', { x: 0.27, y: 2.02, z: 0.95, rz: -0.4, seg: 5 }).cone(0.09, 0.36, '#f4efe3', { x: -0.27, y: 2.02, z: 0.95, rz: 0.4, seg: 5 }).box(0.09, 0.12, 0.05, INKC, { x: 0.2, y: 1.7, z: 1.39 }).box(0.09, 0.12, 0.05, INKC, { x: -0.2, y: 1.7, z: 1.39 }).box(0.08, 0.7, 0.08, '#5b4636', { y: 1.1, z: -0.92, rx: 0.2 }).box(0.4, 0.2, 0.4, '#f2a5a0', { y: 0.56, z: -0.4 });

export class Actors {
  constructor(scene, hi) {
    this.scene = scene; const N = 60;
    this.lemari = new Lemari(scene, 60, hi); this.looks = new Map();
    this.folk = new Pool(scene, folkGeo(), 130, 0.05); this.goods = GOODS.map((g, i) => new Pool(scene, goodGeo(i), 120, 0.05)); this.truck = new Pool(scene, truckGeo(), 10, 0.09); this.wheel = new Pool(scene, wheelGeo(), 60, 0.06);
    this.water = new Pool(scene, waterGeo(), 10, 0.07); this.cow = new Pool(scene, cowGeo(), 14, 0.055); this.cleg = new Pool(scene, new Geo().box(0.24, 0.6, 0.26, W, { y: -0.3, tint: 1 }).box(0.26, 0.14, 0.28, INKC, { y: -0.56 }), 56, 0.04);
    this.dust = new Pool(scene, new Geo().ball(1, '#dcb584', { jit: 0.12 }), 120, 0.07); this.bit = new Pool(scene, new Geo().ball(0.5, W, { tint: 1, det: 0 }), hi ? 420 : 220, 0.05, { cast: false });
    this.smoke = new Pool(scene, new Geo().ball(0.5, W, { tint: 1, det: 1 }), 160, 0, { cast: false, mat: toon({ inst: true, transparent: true, opacity: 0.55, depthWrite: false }) });
    this.star = new Pool(scene, new Geo().cone(0.2, 0.3, '#f2c230', { y: 0.12, seg: 4 }).cone(0.2, 0.3, '#f2c230', { y: -0.12, seg: 4, rx: Math.PI }), 60, 0.04, { cast: false });
    this.parts = []; this.maxP = hi ? 420 : 220; this.names = new Map(); this.t = 0; this.folkJump = new Map();
    this.fseed = VILLAGES.map((v, i) => { const r = rng(77 + i), l = []; for (let k = 0; k < 7; k++) { const a = v.a + (r() - 0.5) * 3.6, d = V_RADIUS - 0.5 + r() * 1.6; l.push([v.x + Math.cos(a) * d, v.z + Math.sin(a) * d, r() * 6, (r() * COLS.length) | 0, 0.8 + r() * 0.25]); } return l; });
    // panah penunjuk arah
    const s = new THREE.Shape(); s.moveTo(0, 1.1); s.lineTo(0.75, -0.1); s.lineTo(0.28, -0.1); s.lineTo(0.28, -0.8); s.lineTo(-0.28, -0.8); s.lineTo(-0.28, -0.1); s.lineTo(-0.75, -0.1); s.closePath();
    const ag = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }).rotateX(Math.PI / 2); this.arrow = new THREE.Group(); const am = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: 0xf2c230 })), ao = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: 0x15141a })); ao.scale.set(1.24, 1, 1.2); ao.position.y = -0.1; this.arrow.add(am, ao); this.arrow.visible = false; scene.add(this.arrow);
    this.halo = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.18, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false })); this.halo.visible = false; scene.add(this.halo);
    // hujan
    const rp = new Float32Array(900 * 6); this.rainG = new THREE.BufferGeometry(); this.rainG.setAttribute('position', new THREE.BufferAttribute(rp, 3)); this.rain = new THREE.LineSegments(this.rainG, new THREE.LineBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.75, fog: false })); this.rain.frustumCulled = false; this.rain.visible = false; scene.add(this.rain); this.drops = Array.from({ length: 900 }, () => [Math.random() * 60 - 30, Math.random() * 26, Math.random() * 60 - 30]);
  }

  nameTag(p, me) {
    let n = this.names.get(p.id); const key = p.name + p.color + (me ? 'm' : '');
    if (n && n.key === key) return n.s; if (n) this.dropName(p.id);
    const tex = canvasTex(320, 64, (c, w) => { c.font = '800 34px "Work Sans", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const tw = Math.min(290, c.measureText(p.name).width) + 28; c.fillStyle = me ? '#f2c230' : p.bot ? 'rgba(244,239,227,.75)' : '#f4efe3'; c.strokeStyle = '#15141a'; c.lineWidth = 5; c.beginPath(); c.rect((w - tw) / 2, 8, tw, 48); c.fill(); c.stroke(); c.fillStyle = '#15141a'; c.fillText(p.name, w / 2, 34, 290); });
    const s = sprite(tex, 3.5, 0.7); s.renderOrder = 5; this.scene.add(s); this.names.set(p.id, { s, key }); return s;
  }
  dropName(id) { const n = this.names.get(id); if (n) { this.scene.remove(n.s); n.s.material.map.dispose(); n.s.material.dispose(); this.names.delete(id); } }

  alat() { const P = (f, l = 0.045, o) => { const g = new Geo(); f(g); return new Pool(this.scene, g, 40, l, o); };
    this.tali = P((g) => g.cyl(0.05, 0.05, 5, '#d8b47a', { y: 5.4, seg: 5 }).tor(0.3, 0.06, '#d8b47a', { y: 2.75, seg: 9 }).cyl(0.1, 0.14, 7.6, '#6b4a35', { x: 1.6, y: 3.8, seg: 5 }).cyl(0.08, 0.08, 1.9, '#6b4a35', { x: 0.7, y: 7.5, rz: Math.PI / 2, seg: 5 }));
    this.borgol = P((g) => { for (let k = 0; k < 6; k++) g.box(0.09, 2.7, 0.09, INKC, { x: Math.sin(k * TAU / 6) * 0.95, y: 1.35, z: Math.cos(k * TAU / 6) * 0.95 }); g.tor(0.95, 0.07, '#f2c230', { y: 2.7, rx: Math.PI / 2, seg: 14 }).tor(0.95, 0.07, INKC, { y: 1.4, rx: Math.PI / 2, seg: 14 }); });
    this.liang = P((g) => { g.cyl(1.5, 1.5, 0.06, '#120d0b', { y: 0.05, seg: 13 }); for (let k = 0; k < 11; k++) g.ball(0.32, '#a8744c', { x: Math.sin(k * 0.57) * 1.6, y: 0.12, z: Math.cos(k * 0.57) * 1.6, det: 0, sy: 0.7 }); });
    return [this.tali, this.borgol, this.liang]; }
  // ---------- partikel ----------
  puff(x, y, z, n, o = {}) {
    for (let i = 0; i < n; i++) {
      if (this.parts.length >= this.maxP) this.parts.shift();
      const a = Math.random() * TAU, s = (o.v ?? 4) * (0.4 + Math.random() * 0.8), cs = o.cols || [COLS[8]];
      this.parts.push({ x: x + (Math.random() - 0.5) * (o.r ?? 0.6), y, z: z + (Math.random() - 0.5) * (o.r ?? 0.6), vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: (o.up ?? 5) * (0.5 + Math.random() * 0.7), g: o.g ?? 14, l: 0, L: (o.life ?? 0.8) * (0.7 + Math.random() * 0.6), s: (o.s ?? 0.3) * (0.6 + Math.random() * 0.8), c: cs[(Math.random() * cs.length) | 0], grow: o.grow || 0 });
    }
  }
  confetti(x, z, n = 50) { this.puff(x, 2.5, z, n, { v: 7, up: 13, g: 16, life: 1.6, s: 0.34, cols: COLS }); }

  // v: { players:[...], trucks, cows, items, dust, wt, stages, hopV:Map }
  render(dt, v, cam) {
    this.t += dt; const t = this.t, Q = [...this.goods, this.truck, this.wheel, this.water, this.cow, this.cleg, this.dust, this.star, this.folk, ...(this.alats ||= this.alat())]; for (const p of Q) p.begin(); this.lemari.begin(dt);
    const seen = new Set();
    for (const p of v.players) {
      const col = COLS[p.color] || COLS[0], me = p.id === v.me; seen.add(p.id);
      const nm = this.nameTag(p, me), wet = (inRiver(p.x, p.z, v.bridges) || hyp(p.x - LAKE.x, p.z - LAKE.z) < 9 || (v.reg && REG[regOf(p.x, p.z)].laut && uOf(regOf(p.x, p.z), p.x, p.z) > REG[regOf(p.x, p.z)].laut)) ? -0.5 : 0; let y = p.y + wet;
      nm.position.set(p.x, y + (p.st === 2 ? 4.4 : 3.05 + p.items.length * 0.62), p.z);
      if (p.st === 2) { this.water.push(mat4(M, p.x, 0, p.z, p.dir, 1)); if (Math.random() < 0.5) this.puff(p.x - Math.sin(p.dir) * 2.4, 0.8, p.z - Math.cos(p.dir) * 2.4, 1, { v: 3, up: 2, life: 0.5, s: 0.22, cols: [WATER, COLS[8]] }); continue; }
      const gantung = p.st === 4, sel = p.st === 5, liang = p.st === 6; if (gantung) { this.tali.push(mat4(M, p.x, 0, p.z, 0, 1)); y += 2.2; } if (sel) this.borgol.push(mat4(M, p.x, 0, p.z, 0, 1)); if (liang) { this.liang.push(mat4(M, p.x, 0, p.z, 0, 1)); y -= 1.15 - Math.abs(Math.sin(t * 5)) * 0.25; }
      const down = p.st === 1, sp = Math.min(1, p.speed / 9), ph = p.phase, bob = Math.abs(Math.sin(ph)) * 0.13 * sp, idle = Math.sin(t * 2.4 + p.id) * 0.02;
      if (p.fx & 8 && Math.random() < 0.12) this.puff(p.x, 1, p.z, 1, { v: 2, up: 2, g: 0, life: 0.5, s: 0.12, cols: [COLS[7]] }); if (p.fx & 4 && Math.random() < 0.3) this.puff(p.x, 1.6, p.z, 1, { v: 1.4, up: 2, g: -1, life: 0.9, s: 0.3, cols: [KENTUT] }); if (p.fx & 1 && p.speed > 3) this.puff(p.x, 0.4, p.z, 1, { v: 1, up: 2, life: 0.4, s: 0.16, cols: [COLS[1]] });
      const rx = gantung ? Math.PI : down ? -1.45 : p.st === 3 ? 0.5 : 0.14 * sp, rz = gantung ? Math.sin(t * 2.5) * 0.16 : down ? 0 : Math.sin(ph) * 0.05 * sp; if (down) y += 0.35;
      mat4(M, p.x, y + bob + (gantung ? 0.4 : 0), p.z, p.dir + (down && p.air ? p.air * 9 : 0), 1, 1 + idle, 1, rx, rz); let L = this.looks.get(p.look); if (!L) this.looks.set(p.look, (L = bacaLook(p.look))); const kaki = [], lengan = [];
      const carry = p.items.length > 0, sw = Math.sin(ph) * 0.95 * sp;
      for (const s of [1, -1]) {
        kaki.push(down || gantung ? Math.sin(t * 9 + s) * 0.3 : sw * s);
        const ar = gantung || liang ? -2.9 + Math.sin(t * 8 + s) * 0.35 : sel ? -0.7 : carry ? -2.85 : p.shout > 0 ? -2.4 : down ? -2.2 + Math.sin(t * 9 + s) * 0.4 : -sw * s * 0.9; lengan.push([ar, carry ? -0.12 : 0.16]);
      }
      this.lemari.tokoh(M, col, L, { kaki, lengan, kepak: Math.sin(t * (p.st === 3 ? 16 : 4) + p.id) }); if (L[4]) this.lemari.aura(L[4], p.x, y, p.z, p.id); if (L[6] && p.speed > 2 && !down && Math.random() < dt * 14) this.lemari.tapak(L[6], p.x, p.z);
      p.items.forEach((g, k) => { mat4(M2, 0, 2.42 + k * 0.72, 0.05, 0, 0.95, 0.95 + Math.sin(ph * 2) * 0.04 * sp, 0.95, 0, Math.sin(ph) * 0.04 * (k + 1) * sp); this.goods[g]?.push(M2.premultiply(M)); });
      if (down) for (let k = 0; k < 3; k++) { const a = t * 5 + k * TAU / 3; this.star.push(mat4(M, p.x + Math.cos(a) * 0.7, y + 1.3, p.z + Math.sin(a) * 0.7, t * 3, 1)); }
      if (wet && p.speed > 2 && Math.random() < 0.4) this.puff(p.x, 0.2, p.z, 1, { v: 2.5, up: 3.5, life: 0.5, s: 0.2, cols: [WATER, COLS[8]] });
      if (p.st === 3) this.puff(p.x, 0.2, p.z, 1, { v: 1.5, up: 1.5, g: 0, life: 0.45, s: 0.4, cols: [DUSTC] });
    }
    for (const id of [...this.names.keys()]) if (!seen.has(id)) this.dropName(id);

    // warga desa
    VILLAGES.forEach((V, i) => { const st = v.stages[i]; if (st < 0) return; const n = Math.min(7, 2 + st), hop = (this.folkJump.get(i) || 0) - t, need = v.needy?.has(i); for (let k = 0; k < n; k++) { const f = this.fseed[i][k], y = hop > 0 ? Math.abs(Math.sin((t + k * 0.13) * 11)) * 0.9 : need ? Math.max(0, Math.sin(t * 5 + f[2])) * 0.22 : 0; this.folk.push(mat4(M, f[0], y, f[1], Math.atan2(V.x - f[0], V.z - f[1]) + Math.sin(t * 0.7 + f[2]) * 0.4 + Math.PI * (k % 2 && !need && hop < 0 ? 1 : 0), f[4]), COLS[f[3]]); } });

    for (const k of v.trucks) {
      const x = Math.cos(k.a) * R_ROAD, z = Math.sin(k.a) * R_ROAD, d = Math.atan2(-Math.sin(k.a), Math.cos(k.a)), bob = Math.sin(t * 17 + k.id) * 0.035 * Math.min(1, k.v / 5); mat4(M, x, bob, z, d, 0.94); this.truck.push(M); k.roll = (k.roll || 0) + k.v * dt / 0.85;
      for (const [wx, wz] of [[1.25, 1.9], [-1.25, 1.9], [1.25, -1.0], [-1.25, -1.0], [1.25, -2.4], [-1.25, -2.4]]) { mat4(M2, wx, 0.85 - bob, wz, 0, 0.95, 0.95, 0.95, k.roll); this.wheel.push(M2.premultiply(M)); }
      if (k.v > 3 && Math.random() < 0.35) this.puff(x - Math.sin(d) * 3, 0.4, z - Math.cos(d) * 3, 1, { v: 1.4, up: 1.6, g: -0.5, life: 1, s: 0.4, cols: [DUSTC], grow: 0.8 });
    }
    for (const c of v.cows) {
      c.ph = (c.ph || 0) + c.speed * dt * 2.4; const sp = Math.min(1, c.speed / 3); mat4(M, c.x, Math.abs(Math.sin(c.ph)) * 0.12 * sp, c.z, c.dir, 1.08, 1.08, 1.08, 0, Math.sin(c.ph) * 0.05 * sp); const col = c.id % 3 ? COLS[8] : BROWN; this.cow.push(M, col);
      [[0.32, 0.6], [-0.32, 0.6], [0.32, -0.6], [-0.32, -0.6]].forEach(([x, z], i) => { mat4(M2, x, 0.62, z, 0, 1, 1, 1, Math.sin(c.ph + (i % 3 ? Math.PI : 0)) * 0.7 * sp); this.cleg.push(M2.premultiply(M), col); });
    }
    for (const i of v.items) { this.goods[i.g]?.push(mat4(M, i.x, i.y + (i.y < 0.6 ? 0.15 + Math.sin(t * 4 + i.id) * 0.1 : 0), i.z, t * 2 + i.id, 1.05, 1.05, 1.05, i.y > 0.8 ? t * 9 : 0)); }
    for (const d of v.dust) for (let k = 0; k < 3; k++) { const a = d[0] + k * 2.1 + t * 0.5, s = 1.25 + Math.sin(t * 2 + k + d[0]) * 0.18; this.dust.push(mat4(M, d[1] + Math.cos(a) * 0.95, 1 + k * 0.45, d[2] + Math.sin(a) * 0.95, a, s * (1.1 - k * 0.2))); }
    for (const w of v.wt) this.water.push(mat4(M, w[0], Math.abs(Math.sin(t * 4)) * 0.18, w[1], t * 0.6, 1));
    this.lemari.tapakRender(dt); this.lemari.end(); for (const p of Q) p.end();

    // partikel
    this.bit.begin(); this.smoke.begin(); const P = this.parts; for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.l += dt; if (p.l > p.L) { P.splice(i, 1); continue; } p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.1 && p.g > 0) { p.y = 0.1; p.vy *= -0.35; p.vx *= 0.6; p.vz *= 0.6; } const u = p.l / p.L, s = p.s * (1 + p.grow * u * 2) * (u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1); (p.c === DUSTC ? this.smoke : this.bit).push(mat4(M, p.x, p.y, p.z, p.l * 5, Math.max(0.01, s) * 2, Math.max(0.01, s) * 2, Math.max(0.01, s) * 2, p.l * 4), p.c); } this.bit.end(); this.smoke.end();

    this.rain.visible = v.rain; if (v.rain) { const a = this.rainG.attributes.position; this.drops.forEach((d, i) => { d[1] -= 38 * dt; if (d[1] < 0) d[1] += 26; const x = cam.x + d[0], z = cam.z + d[2]; a.setXYZ(i * 2, x, d[1], z); a.setXYZ(i * 2 + 1, x + 0.12, d[1] + 1.1, z); }); a.needsUpdate = true; }
  }
}
const KENTUT = new THREE.Color('#9bbf3f'), WATER = new THREE.Color('#8fdcf0'), DUSTC = new THREE.Color('#e3c094'), BROWN = new THREE.Color('#b87a4b');
export { WATER, DUSTC };
