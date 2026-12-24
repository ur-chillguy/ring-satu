// Tata letak dunia: dipakai server (aturan) dan klien (gambar + prediksi gerak).
import { GOODS, DESA, NG, WILAYAH, PIPA } from './config.js';

export const R_PIT = 12, R_DEPO = 21, R_ROAD = 31, ROAD_HALF = 3.2, R_MAX = 104;
export const V_RADIUS = 5.6;                     // jari-jari titik antar di desa
export const RIVER_HALF = 3.6;
export const BLAST_R = 27;
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const hyp = (x, z) => Math.sqrt(x * x + z * z);
export const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const riverX = (z) => 54 + 6 * Math.sin(z * 0.06);
export const BRIDGES = [-24, 26];                // z jembatan bawaan
export const LAKE = { x: -66, z: 27, r: 9 };
export const PEN = { x: 27, z: 33, r: 5 };       // kandang sapi
export const WT_PARK = [{ x: -33, z: 17 }, { x: -36, z: -12 }, { x: 8, z: -39 }, { x: 12, z: 36 }];

const DEPO_SLOT = [0, 3, 5, 2, 6, 1, 4, 7];
export const DEPOTS = GOODS.slice(0, NG).map((g, i) => {
  const a = DEPO_SLOT[i] * TAU / 8 + 0.2;
  return { g: i, a, reg: 0, x: Math.cos(a) * R_DEPO, z: Math.sin(a) * R_DEPO };
});

// ---------- wilayah luar ----------
// u = arah menjauhi tambang, w = arah menyamping
export const REG_R = 58, REG_D = 168, LORONG = 6;
export const REG = [0, 0, 174, 125, 230, 275].map((deg, i) => { const a = deg * TAU / 360, c = Math.cos(a), s = Math.sin(a); return { i, a, c, s, x: i ? c * REG_D : 0, z: i ? s * REG_D : 0, r: i ? REG_R : R_MAX, laut: i === 1 || i === 5 ? 46 : 0 }; });
export const lok = (i, u, w) => { const q = REG[i]; return { x: q.x + u * q.c - w * q.s, z: q.z + u * q.s + w * q.c }; };
export const uOf = (i, x, z) => (x - REG[i].x) * REG[i].c + (z - REG[i].z) * REG[i].s;
export const wOf = (i, x, z) => -(x - REG[i].x) * REG[i].s + (z - REG[i].z) * REG[i].c;
export function regOf(x, z) { if (x * x + z * z <= R_MAX * R_MAX) return 0; for (let i = 1; i < REG.length; i++) if (hyp(x - REG[i].x, z - REG[i].z) < REG_R + 1) return i; return 0; }
// halte = tempat pindah wilayah sekaligus titik kumpul warga yang diselamatkan
export const HALTE = REG.map((q, i) => (i ? lok(i, -24, 9) : { x: Math.cos(0.593) * 26, z: Math.sin(0.593) * 26 }));
export const BUKIT = REG.map((q, i) => (i ? lok(i, 16, -26) : null)), BUKIT_R = 7;
for (let i = 1; i < REG.length; i++) WILAYAH[i].goods.forEach((g, k) => { const a = REG[i].a + (k - 1) * 2.1 + 0.3; DEPOTS.push({ g, a, reg: i, x: REG[i].x + Math.cos(a) * 7.5, z: REG[i].z + Math.sin(a) * 7.5 }); });
export const depoBuka = (d, goods, reg) => (d.reg ? d.reg <= reg : d.g < goods);
export function sumber(g, x, z, goods, reg) { let b = null, m = 1e9; const here = regOf(x, z); for (const d of DEPOTS) if (d.g === g && depoBuka(d, goods, reg)) { const l = hyp(d.x - x, d.z - z) + (d.reg !== here ? 60 : 0); if (l < m) { m = l; b = d; } } return b; }

export const VILLAGES = [];
{
  const add = (n, r, off) => {
    for (let i = 0; i < n; i++) {
      const a = off + i * TAU / n;
      let x = Math.cos(a) * r, z = Math.sin(a) * r;
      const d = x - riverX(z);
      if (Math.abs(d) < 14) x = riverX(z) + (d < -2 ? -14 : 14);
      const ld = hyp(x - LAKE.x, z - LAKE.z);
      if (ld < 20) { const k = 20 / (ld || 1); x = LAKE.x + (x - LAKE.x) * k; z = LAKE.z + (z - LAKE.z) * k; }
      const rr = hyp(x, z); if (rr > 91) { x *= 91 / rr; z *= 91 / rr; }
      const id = VILLAGES.length;
      VILLAGES.push({ i: id, nama: DESA[id], ring: r < 50 ? 1 : r < 70 ? 2 : 3, x, z, a: Math.atan2(z, x) + (id === 4 ? -0.75 : id === 12 ? 0.6 : 0) });
    }
  };
  add(5, 47, 0.55); add(6, 67, 0.02); add(7, 90, 0.27);
  for (const v of VILLAGES) v.reg = 0;
  for (let i = 1; i < REG.length; i++) for (const [u, w] of [[28, 3], [-6, 35], [-6, -35]]) { const p = lok(i, u, w), id = VILLAGES.length; VILLAGES.push({ i: id, nama: DESA[id], ring: 2, reg: i, x: p.x, z: p.z, a: Math.atan2(p.z - REG[i].z, p.x - REG[i].x) }); }
}
export const N_UTAMA = 11;                       // desa Ring Satu untuk co-op; 11..17 hanya dipakai duel

// Urutan desa dibuka: dekat dulu, lalu melebar
export const OPEN_ORDER = VILLAGES.filter((v) => v.i < N_UTAMA).map((v) => v.i);

const HOUSE = [];
for (const v of VILLAGES) {
  const r = rng(991 + v.i * 77), list = [];
  for (let k = 0; k < 9; k++) {
    // rumah membentuk setengah lingkaran membelakangi tambang, jalur masuk tetap terbuka
    const inner = k < 5;
    const spread = inner ? (k - 2) * 0.56 : (k - 6.5) * 0.52;
    const a = v.a + spread + (r() - 0.5) * 0.1;
    const d = inner ? 8.2 + r() * 0.6 : 12 + r() * 0.8;
    list.push({ x: v.x + Math.cos(a) * d, z: v.z + Math.sin(a) * d, rot: Math.atan2(v.x - (v.x + Math.cos(a) * d), v.z - (v.z + Math.sin(a) * d)), s: 0.92 + r() * 0.2, seed: r() });
  }
  const order = [2, 1, 3, 0, 4, 6, 7, 5, 8];
  HOUSE.push(order.map((o) => list[o]));
}
export const HOUSES = HOUSE;
export const houseCount = (stage) => Math.min(9, 3 + stage + (stage >= 5 ? 1 : 0));

// Lokasi proyek gotong royong. Jenis 0 = jembatan (harus di sungai).
export const SITES = [];
{
  const push = (type, x, z) => SITES.push({ i: SITES.length, type, x, z });
  push(1, -50, -30); push(0, riverX(2), 2); push(2, 10, -45); push(3, -30, 29);
  push(0, riverX(-50), -50); push(4, LAKE.x + 8, LAKE.z + 11); push(5, 76, 50); push(1, -4, 90);
  push(0, riverX(50), 50); push(2, 40, -82); push(3, -26, -88); push(5, -90, -9); push(4, 88, -24); push(5, -70, 58);
}

export function inRiver(x, z, bridges) {
  if (Math.abs(x - riverX(z)) > RIVER_HALF || x * x + z * z > R_MAX * R_MAX) return false;
  for (let i = 0; i < bridges.length; i++) if (Math.abs(z - bridges[i]) < 2.4) return false;
  return true;
}

// Tepi dunia: lingkaran utama, wilayah yang sudah buka, dan jalan penghubungnya
function batas(p, d, n) {
  let bx = p.x / d * R_MAX, bz = p.z / d * R_MAX, bd = d - R_MAX;
  for (let i = 1; i <= n; i++) {
    const q = REG[i], dx = p.x - q.x, dz = p.z - q.z, l = hyp(dx, dz) || 1; if (l <= q.r) return;
    if (l - q.r < bd) { bd = l - q.r; bx = q.x + dx / l * q.r; bz = q.z + dz / l * q.r; }
    const u = p.x * q.c + p.z * q.s, w = -p.x * q.s + p.z * q.c, a = Math.abs(w);
    if (u > R_MAX - 8 && u < REG_D - REG_R + 8) { if (a <= LORONG) return; if (a - LORONG < bd) { bd = a - LORONG; const ww = Math.sign(w) * LORONG; bx = u * q.c - ww * q.s; bz = u * q.s + ww * q.c; } }
  }
  p.x = bx; p.z = bz;
}
const kering = (x, z, r) => { if (hyp(x - HALTE[r].x, z - HALTE[r].z) < 5 || (r && hyp(x - BUKIT[r].x, z - BUKIT[r].z) < BUKIT_R)) return true; if (!r && hyp(x, z) < 36) return true; return false; };
export function lambat(p, env) {
  const { x, z } = p; if (inRiver(x, z, env.bridges) || hyp(x - LAKE.x, z - LAKE.z) < LAKE.r) return 0.45;
  if (env.lem) for (const l of env.lem) if (l[3] !== p.id && hyp(x - l[1], z - l[2]) < 2.8) return 0.35;
  if (!env.reg && !env.fl?.length) return 1; const r = regOf(x, z);
  if (r && REG[r].laut && uOf(r, x, z) > REG[r].laut) return 0.45;
  if (env.fl?.includes(r) && !kering(x, z, r)) return 0.62; return 1;
}
// pengali kecepatan pribadi: pipa berat, kopi, kena pawang hujan
export const smOf = (items, fx) => (items.includes(PIPA) ? 0.7 : 1) * (fx & 1 ? 1.35 : 1) * (fx & 2 ? 0.5 : 1);

// Geser titik keluar dari penghalang. env = { stages:[tahap atau -1 kalau belum buka], bridges:[z..], built:{siteId:lvl} }
export function collide(p, rad, env) {
  let d = hyp(p.x, p.z);
  if (d < R_PIT + rad) { const k = (R_PIT + rad) / (d || 1); if (d < 0.01) p.x = R_PIT + rad; else { p.x *= k; p.z *= k; } }
  else if (d > R_MAX) batas(p, d, env.reg || 0);
  const push = (x, z, r) => {
    const dx = p.x - x, dz = p.z - z, m = r + rad, q = dx * dx + dz * dz;
    if (q < m * m) { const l = Math.sqrt(q) || 0.01; p.x = x + dx / l * m; p.z = z + dz / l * m; }
  };
  d = hyp(p.x, p.z);
  if (d < R_DEPO + 6) for (const o of DEPOTS) push(o.x * 0.86, o.z * 0.86, 1.7);
  if (env.walls) for (const w of env.walls) if (w[3] !== p.id) push(w[1], w[2], 1.5);
  for (let i = 1; i <= (env.reg || 0); i++) push(REG[i].x, REG[i].z, 2.6);
  if (d > 34) {
    for (let i = 0; i < VILLAGES.length; i++) {
      const v = VILLAGES[i], st = env.stages[i];
      if (st < 0 || Math.abs(p.x - v.x) > 16 || Math.abs(p.z - v.z) > 16) continue;
      const n = houseCount(st), H = HOUSES[i];
      for (let k = 0; k < n; k++) push(H[k].x, H[k].z, 1.35);
    }
  }
}

export const BASE_SPEED = 9.6;
export const DASH_T = 0.3, DASH_CD = 2.4;

// Satu langkah gerak. Dipakai sama persis oleh server dan prediksi klien.
export function moveStep(p, mx, mz, dt, env) {
  const m = hyp(mx, mz); if (m > 1) { mx /= m; mz /= m; }
  let sp = BASE_SPEED * env.speed;
  if (p.veh) sp *= 1.45;
  else sp *= lambat(p, env) * (p.sm || 1);
  if (p.dash > 0) { sp *= 2.1; p.dash -= dt; if (m < 0.2) { mx = Math.sin(p.dir); mz = Math.cos(p.dir); } }
  const k = 1 - Math.exp(-(env.rain ? 1.9 : p.veh ? 5 : 13) * dt);
  p.vx += (mx * sp - p.vx) * k; p.vz += (mz * sp - p.vz) * k;
  p.x += p.vx * dt; p.z += p.vz * dt;
  if (m > 0.15) p.dir += angDiff(Math.atan2(mx, mz), p.dir) * (1 - Math.exp(-16 * dt));
  collide(p, p.veh ? 1.3 : 0.55, env);
}
