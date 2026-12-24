// Keadaan di sisi pemain: penghalusan gerak pemain lain + prediksi gerak sendiri.
import { moveStep, angDiff, hyp, lerp, BRIDGES, SITES, VILLAGES, TAU, DASH_CD, DASH_T, smOf } from '../shared/world.js';
import { UPGRADES, TOKO } from '../shared/config.js';
const DELAY = 0.14, UP = Object.fromEntries(UPGRADES.map((u, i) => [u.key, i]));

export class State {
  constructor() { this.buf = []; this.s = {}; this.me = 0; this.off = null; this.vis = new Map(); this.pred = null; this.hist = []; this.seqT = new Map(); this.kr = new Map(); this.cr = new Map(); this.env = { stages: VILLAGES.map(() => -1), bridges: BRIDGES, speed: 1, rain: false, reg: 0, fl: [], walls: [], lem: [] }; this.nr = new Map(); this.roster = new Map(); this.time = 0; this.dashReady = 1; }
  snap(m, now) {
    if (m.s) this.slow(m.s);
    const o = m.t - now; if (this.off === null || Math.abs(o - this.off) > 0.6) { this.off = o; this.buf = []; } else this.off += (o - this.off) * (o > this.off ? 0.25 : 0.04);
    m.pm = new Map(m.p.map((p) => [p[0], p])); this.buf.push(m); if (this.buf.length > 14) this.buf.shift(); this.last = m; this.reconcile(m, now);
  }
  slow(s) {
    Object.assign(this.s, s);
    if (s.ro) this.roster = new Map(s.ro.map((r) => [r[0], { id: r[0], name: r[1], color: r[2], look: r[3], bot: !!r[4] }]));
    if (s.vi) this.env.stages = s.vi.map((v) => (v ? v[0] : -1)); if (s.up) this.env.speed = 1 + 0.07 * s.up[UP.sepatu];
    if (s.es) this.env.rain = s.es.some((e) => e.k === 'hujan'); if (s.es) this.env.fl = s.es.filter((e) => e.k === 'banjir').map((e) => e.r); if (s.me) this.env.reg = s.me[8];
    if (s.jb) for (const [k, n] of [['pagar', 'walls'], ['lem', 'lem']]) { const i = TOKO.findIndex((t) => t.key === k); this.env[n] = s.jb.filter((j) => j[1] === i).map((j) => [j[0], j[2], j[3], j[4]]); } if (s.bt) this.env.bridges = [...BRIDGES, ...SITES.filter((q) => q.type === 0 && s.bt[q.i]).map((q) => q.z)];
  }
  // koreksi halus: bandingkan posisi server dengan catatan posisi kita pada saat yang sama
  reconcile(m, now) {
    const p = m.pm.get(this.me); if (!p) { this.pred = null; return; } const x = p[1] / 50, z = p[2] / 50;
    if (!this.pred) { this.pred = { x, z, vx: 0, vz: 0, dir: p[3] / 100, dash: 0, veh: 0 }; this.hist = []; return; }
    const P = this.pred; P.st = p[4]; P.veh = p[4] === 2 ? 1 : 0; P.id = this.me; P.sm = smOf([...p[5]].map((c) => parseInt(c, 36)), p[11]); P.balik = p[11] & 4;
    if (p[4] === 1 || p[4] > 3) { P.stun = true; P.sx = x; P.sz = z; this.hist = []; return; }
    if (P.stun) { P.stun = false; P.x = x; P.z = z; P.vx = P.vz = P.dash = 0; this.hist = []; return; }
    const sent = this.seqT.get(p[7]); if (sent == null) return; const at = sent + p[10] * 0.05; let a = null, b = null; for (const h of this.hist) { if (h[0] <= at) a = h; else { b = h; break; } } if (!a) return;
    const u = b ? (at - a[0]) / (b[0] - a[0]) : 0, hx = b ? lerp(a[1], b[1], u) : a[1], hz = b ? lerp(a[2], b[2], u) : a[2]; let ex = x - hx, ez = z - hz; const e = hyp(ex, ez);
    if (e > 6) { P.x = x; P.z = z; this.hist = []; return; } const k = e > 2 ? 0.35 : e > 0.12 ? 0.14 : 0; ex *= k; ez *= k; P.x += ex; P.z += ez; for (const h of this.hist) { h[1] += ex; h[2] += ez; }
  }
  sent(seq, now) { this.seqT.set(seq, now); if (this.seqT.size > 80) this.seqT.delete(this.seqT.keys().next().value); }
  dash() { const P = this.pred; if (!P || P.stun || P.veh || (this.dashAt || 0) > this.time) return false; P.dash = DASH_T; this.dashCd = DASH_CD * Math.pow(0.85, this.s.up?.[UP.motor] || 0); this.dashAt = this.time + this.dashCd; return true; }

  frame(dt, now, mx, mz) {
    if (this.off === null) return null; this.time = now + this.off; const rt = this.time - DELAY, B = this.buf; let a = B[0], b = B[B.length - 1]; for (let i = B.length - 1; i > 0; i--) if (B[i - 1].t <= rt) { a = B[i - 1]; b = B[i]; break; }
    const u = b.t > a.t ? Math.max(0, Math.min(1.25, (rt - a.t) / (b.t - a.t))) : 0; const out = { players: [], trucks: [], cows: [], items: [], npc: [] };
    if (this.pred && !this.pred.stun) { const P = this.pred; let left = Math.min(0.1, dt); while (left > 0) { const h = Math.min(left, 0.025); moveStep(P, P.balik ? -mx : mx, P.balik ? -mz : mz, h, this.env); left -= h; } this.hist.push([now, P.x, P.z]); if (this.hist.length > 140) this.hist.shift(); }
    for (const p of b.p) {
      const r = this.roster.get(p[0]); if (!r) continue; let v = this.vis.get(p[0]); const q = a.pm.get(p[0]) || p; const loncat = Math.abs(q[1] - p[1]) + Math.abs(q[2] - p[2]) > 500, uu = loncat ? 1 : u; let x = lerp(q[1], p[1], uu) / 50, z = lerp(q[2], p[2], uu) / 50, dir = q[3] / 100 + angDiff(p[3] / 100, q[3] / 100) * u; const st = p[4];
      if (!v) this.vis.set(p[0], (v = { x, z, phase: 0, air: 0, st, stT: 0, shout: 0, speed: 0, dir }));
      const me = p[0] === this.me && this.pred; if (me && !this.pred.stun && st !== 1 && st < 4) { x = this.pred.x; z = this.pred.z; dir = this.pred.dir; }
      if (me && this.pred.stun) { x = lerp(v.x, x, 0.5); z = lerp(v.z, z, 0.5); }
      if (st === 1 && v.st !== 1) v.stT = 0; if (st === 1) v.stT += dt; v.st = st;
      const d = hyp(x - v.x, z - v.z), sp = Math.min(30, d / Math.max(dt, 0.001)); v.speed += (sp - v.speed) * Math.min(1, dt * 14); v.phase += Math.min(d, 1) * 1.55; v.x = x; v.z = z; v.dir = dir; v.shout = Math.max(0, v.shout - dt);
      const f = v.stT / 0.75, air = st === 1 && f < 1 ? 1 - f : 0;
      out.players.push({ ...r, x, z, y: st === 1 && f < 1 ? 4 * 3.2 * f * (1 - f) : 0, air, dir, st: me && this.pred.dash > 0 && st === 0 ? 3 : st, items: [...p[5]].map((c) => parseInt(c, 36)), score: p[6], fx: p[11] | 0, trust: p[12], koin: p[13], sisa: p[14], speed: v.speed, phase: v.phase, shout: v.shout });
    }
    for (const id of this.vis.keys()) if (!b.pm.has(id)) this.vis.delete(id);
    for (const k of b.k) { const q = a.k.find((o) => o[0] === k[0]) || k, r = this.kr.get(k[0]) || {}; this.kr.set(k[0], r); r.id = k[0]; r.a = q[1] / 1000 + angDiff(k[1] / 1000, q[1] / 1000) * u; r.v = k[2] / 10; out.trucks.push(r); }
    for (const c of b.c || []) { const q = a.c?.find((o) => o[0] === c[0]) || c; let r = this.cr.get(c[0]); const x = lerp(q[1], c[1], u) / 50, z = lerp(q[2], c[2], u) / 50; if (!r) this.cr.set(c[0], (r = { x, z, speed: 0 })); r.id = c[0]; r.speed += (hyp(x - r.x, z - r.z) / Math.max(dt, 0.001) - r.speed) * 0.2; r.x = x; r.z = z; r.dir = q[3] / 100 + angDiff(c[3] / 100, q[3] / 100) * u; r.in = c[4]; out.cows.push(r); }
    if (!b.c) this.cr.clear();
    for (const i of b.i || []) { const q = a.i?.find((o) => o[0] === i[0]) || i; out.items.push({ id: i[0], g: i[1], x: lerp(q[2], i[2], u) / 50, z: lerp(q[3], i[3], u) / 50, y: lerp(q[4], i[4], u) / 50 }); }
    for (const n of b.n || []) { const q = a.n?.find((o) => o[0] === n[0]) || n; let r = this.nr.get(n[0]); const x = lerp(q[2], n[2], u) / 50, z = lerp(q[3], n[3], u) / 50; if (!r) this.nr.set(n[0], (r = { x, z, speed: 0, ph: 0 })); r.id = n[0]; r.k = n[1]; const d = hyp(x - r.x, z - r.z); r.speed += (d / Math.max(dt, 0.001) - r.speed) * 0.2; r.ph += Math.min(d, 1) * 1.6; r.x = x; r.z = z; r.dir = q[4] / 100 + angDiff(n[4] / 100, q[4] / 100) * u; r.f = n[5]; r.o = n[6]; out.npc.push(r); }
    if (!b.n) this.nr.clear();
    return out;
  }
}
