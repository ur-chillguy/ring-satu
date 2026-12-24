// Wilayah, bencana alam, makhluk pengganggu, demo warga, dan kerusuhan. Ditempel ke kelas Sim.
import { WILAYAH, NPC, WARGA, ES, ALAM, DUR_DEMO, DUR_RUSUH, T_BAHAGIA, MASA } from './config.js';
import { VILLAGES, REG, HALTE, BUKIT, BUKIT_R, DEPOTS, V_RADIUS, R_ROAD, TAU, clamp, hyp, angDiff, riverX, lok, uOf, wOf, regOf, collide, depoBuka } from './world.js';

export const K = Object.fromEntries(NPC.map((k, i) => [k, i]));
const RADIUS_API = 1.15;

export const Bencana = {
  // ---------- wilayah ----------
  bukaWilayah(cepat) {
    if (this.reg >= REG.length - 1) return false;
    this.reg++; this.env.reg = this.reg;
    for (const v of VILLAGES) if (v.reg === this.reg) { this.vil[v.i].stage = 0; this.env.stages[v.i] = 0; }
    this.ev.push(['wilayah', this.reg, cepat ? 1 : 0]); return true;
  },
  // tim kecil hanya mengurus sebagian wilayah tiap triwulan, supaya tidak keteteran
  pilihFokus() {
    const c = this.crew(), n = c < 4 ? 1 : c < 9 ? 2 : c < 18 ? 3 : 6, all = []; for (let i = 0; i <= this.reg; i++) all.push(i);
    if (all.length <= n) { this.fokus = all; return; }
    const sedih = (i) => VILLAGES.filter((v) => v.reg === i && this.vil[v.i].stage >= 0 && this.vil[v.i].stage < 3).length;
    const lama = this.fokusT || {}, baru = !lama[this.reg];
    all.sort((a, b) => (baru ? (b === this.reg) - (a === this.reg) : 0) || (sedih(b) > 0) - (sedih(a) > 0) || (lama[a] || 0) - (lama[b] || 0));
    this.fokus = all.slice(0, n).sort((a, b) => a - b);
  },
  isiWilayah() {
    this.fokusT ||= {}; for (const i of this.fokus) this.fokusT[i] = this.q;
    this.npc = this.npc.filter((n) => n.o); const besar = Math.min(3, Math.floor(this.crew() / 9));
    for (const i of this.fokus) { const T = WILAYAH[i].npc; for (const k in T) for (let j = 0; j < T[k] + (k === 'provokator' ? 0 : besar); j++) this.munculNpc(k, i); }
    for (const v of VILLAGES) if (WILAYAH[v.reg].adat) this.vil[v.i].izin = this.vil[v.i].stage >= 3 ? 1 : 0;
  },
  titik(r, m = 0.8) {
    for (let t = 0; t < 30; t++) {
      let x, z; if (r) { const a = this.r() * TAU, d = Math.sqrt(this.r()) * REG[r].r * m; x = REG[r].x + Math.cos(a) * d; z = REG[r].z + Math.sin(a) * d; if (REG[r].laut && uOf(r, x, z) > REG[r].laut - 5) continue; if (hyp(x - REG[r].x, z - REG[r].z) < 11) continue; }
      else { const a = this.r() * TAU, d = 39 + this.r() * 38; x = Math.cos(a) * d; z = Math.sin(a) * d; if (Math.abs(x - riverX(z)) < 6) continue; }
      if (hyp(x - HALTE[r].x, z - HALTE[r].z) < 8) continue; return { x, z };
    }
    return { x: HALTE[r].x + 9, z: HALTE[r].z };
  },
  desaWilayah(r) { return VILLAGES.filter((v) => v.reg === r && this.vil[v.i].stage >= 0); },

  // ---------- mulai bencana ----------
  mulaiAlam(e, r) {
    const crew = this.crew(), k = e.k, dur = (d) => { e.T = Math.min(d, this.tEnd - this.t - 1); e.tEnd = this.t + e.T; }, skala = Math.max(1, Math.pow(crew, 0.7)); e.reg = r;
    if (k === 'banjir') { dur(40); this.korban(r, clamp(Math.round(1 + skala * 0.9), 2, 14)); this.env.fl = [...(this.env.fl || []), r]; }
    else if (k === 'tsunami') { dur(46); e.ph = 0; e.tO = this.t + 13; e.dO = 6; }
    else if (k === 'karhutla') { dur(46); e.next = this.t + 7; const p = this.titik(r, 0.7); this.sulut(p.x, p.z, clamp(Math.round(2 + skala * 1.3), 3, 24), 9); e.max = this.api.length * 2; }
    else if (k === 'kebakaran') { dur(42); const D = this.desaWilayah(r); if (!D.length) return false; const v = D[(this.r() * D.length) | 0]; e.v = v.i; e.next = this.t + 9; this.sulut(v.x, v.z, clamp(Math.round(2 + skala * 1.1), 3, 20), 6.5); e.max = this.api.length * 2; }
    else if (k === 'gempa') { dur(38); e.sampai = this.t + 9; e.next = this.t + 1.6; e.ph = 0; }
    else if (k === 'longsor') { dur(44); e.sampai = this.t + 13; e.next = this.t + 2; const D = this.desaWilayah(r), n = clamp(Math.round(crew / 5), 1, D.length); D.sort(() => this.r() - 0.5).slice(0, n).forEach((v) => (this.vil[v.i].puing = Math.round(5 + skala * 2.2))); }
    else if (k === 'letusan') { dur(40); e.sampai = this.t + 20; e.next = this.t + 1.5; }
    else if (k === 'puting') { dur(24); for (let i = 0; i < 1 + (crew > 10 ? 1 : 0); i++) this.munculNpc('puting', r); }
    return true;
  },
  korban(r, n) { for (let i = 0; i < n; i++) { const p = this.titik(r); this.items.push({ id: this.nextId++, g: WARGA, x: p.x, z: p.z, y: 0.4, vx: 0, vz: 0, vy: 0, from: 0, t: 0, land: true, chk: true, keep: true, reg: r }); } },
  sisaKorban(r) { let n = 0; for (const i of this.items) if (i.g === WARGA && i.reg === r) n++; for (const p of this.players.values()) if (p.items.includes(WARGA)) n++; return n; },
  sulut(x, z, n, rad) { for (let i = 0; i < n; i++) { const a = this.r() * TAU, d = (0.35 + 0.65 * this.r()) * rad, q = { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d }; collide(q, 0.4, this.env); this.api.push([this.nextId++, +q.x.toFixed(1), +q.z.toFixed(1), 3]); } },
  jatuhkan(r, dekat) { // batu dari langit: lingkaran merah dulu, baru jatuh
    let p = this.titik(r, 0.9); const L = [...this.players.values()].filter((q) => !q.bot && regOf(q.x, q.z) === r); if (dekat && L.length && this.r() < 0.55) { const q = L[(this.r() * L.length) | 0], a = this.r() * TAU, d = this.r() * 5; p = { x: q.x + q.vx + Math.cos(a) * d, z: q.z + q.vz + Math.sin(a) * d }; }
    this.batu.push([this.nextId++, +p.x.toFixed(1), +p.z.toFixed(1), +(this.t + 1.7).toFixed(2)]);
  },

  tickAlam(e, over, dt) {
    const r = e.reg, crew = this.crew(), t = this.t, ada = [...this.players.values()].filter((p) => regOf(p.x, p.z) === r);
    if (e.k === 'banjir') { const n = this.sisaKorban(r); if (!n || over) { this.env.fl = this.env.fl.filter((x) => x !== r); this.selesaiKorban(e, r, n); } }
    else if (e.k === 'tsunami') {
      if (e.ph === 0 && t >= e.tO) { e.ph = 1; this.ev.push(['ombak', r]); }
      if (e.ph === 1) {
        const f = REG[r].r - (t - e.tO) / e.dO * 2 * REG[r].r;
        for (const p of ada) if (Math.abs(uOf(r, p.x, p.z) - f) < 3 && hyp(p.x - BUKIT[r].x, p.z - BUKIT[r].z) > BUKIT_R) { if (this.knock(p, -REG[r].c * 19, -REG[r].s * 19, 2.6)) { p.qs.tabrak++; this.ev.push(['tabrak', p.id]); } }
        if (t > e.tO + e.dO) { e.ph = 2; this.korban(r, clamp(Math.round(1 + Math.pow(crew, 0.7) * 0.7), 1, 12)); }
      }
      if (e.ph === 2) { const n = this.sisaKorban(r); if (!n || over) this.selesaiKorban(e, r, n); }
    } else if (e.k === 'karhutla' || e.k === 'kebakaran') {
      if (t > e.next && this.api.length && this.api.length < e.max) { e.next = t + 6.5; const a = this.api[(this.r() * this.api.length) | 0]; this.sulut(a[1], a[2], 1 + (crew > 12 ? 1 : 0), 5); }
      if (!this.api.length) this.endEvent(e, true, 6); else if (over) { const n = this.api.length; this.api = []; if (e.v != null) this.turunTahap(e.v); this.endEvent(e, false, -Math.min(12, 3 + 6 * n / e.max)); }
    } else if (e.k === 'gempa') {
      if (t < e.sampai) { if (t > e.next) { e.next = t + 0.75 - Math.min(0.35, crew * 0.02); this.jatuhkan(r, true); } }
      else { if (!e.ph) { e.ph = 1; this.korban(r, clamp(Math.round(Math.pow(crew, 0.7) * 0.8), 1, 12)); } const n = this.sisaKorban(r); if (!n || over) this.selesaiKorban(e, r, n); }
    } else if (e.k === 'longsor') {
      if (t < e.sampai && t > e.next) { e.next = t + 0.9; const p = lok(r, 50, (this.r() - 0.5) * 80), s = 11 + this.r() * 5; this.npc.push({ id: this.nextId++, k: K.bola, x: p.x, z: p.z, vx: -REG[r].c * s, vz: -REG[r].s * s, dir: REG[r].a + Math.PI, s: 0, reg: r }); }
      const sisa = VILLAGES.filter((v) => v.reg === r && this.vil[v.i].puing > 0); if (!sisa.length && t > e.sampai) this.endEvent(e, true, 6); else if (over) { sisa.forEach((v) => { this.vil[v.i].puing = 0; this.turunTahap(v.i); }); this.endEvent(e, false, -4 * sisa.length); }
    } else if (e.k === 'letusan') {
      if (t < e.sampai && t > e.next) { e.next = t + 0.9 - Math.min(0.5, crew * 0.03); this.jatuhkan(r, true); }
      if (t > e.sampai + 2) { if (!this.api.length) this.endEvent(e, true, 6); else if (over) { const n = this.api.length; this.api = []; this.endEvent(e, false, -Math.min(9, 2 + n)); } }
    } else if (e.k === 'puting' && over) { this.npc = this.npc.filter((n) => n.k !== K.puting); this.endEvent(e, true, 0); }
  },
  selesaiKorban(e, r, n) { this.items = this.items.filter((i) => !(i.g === WARGA && i.reg === r)); if (n) for (const p of this.players.values()) p.items = p.items.filter((g) => g !== WARGA); this.endEvent(e, !n, n ? -Math.min(12, 3 * n / Math.max(1, this.load() * 0.6)) : 6); },
  turunTahap(i) { const v = this.vil[i]; if (v.stage > 0 && v.stage < 5) { v.stage--; v.prog = 0; this.env.stages[i] = v.stage; this.ev.push(['turun1', i, v.stage]); } },

  // ---------- api, batu, izin adat, es ----------
  tickBahaya(dt) {
    if (this.api.length) { this.addTrust(-0.05 * this.api.length / this.load() * dt); for (const p of this.players.values()) for (const a of this.api) if (hyp(p.x - a[1], p.z - a[2]) < RADIUS_API) { const l = hyp(p.x - a[1], p.z - a[2]) || 1; if (this.knock(p, (p.x - a[1]) / l * 8, (p.z - a[2]) / l * 8, 0.9)) this.ev.push(['panas', p.id]); break; } }
    for (let i = this.batu.length - 1; i >= 0; i--) { const b = this.batu[i]; if (this.t < b[3]) continue; this.batu.splice(i, 1); this.ev.push(['jatuh', b[1], b[2]]);
      for (const p of this.players.values()) { const dx = p.x - b[1], dz = p.z - b[2], l = hyp(dx, dz) || 1; if (l < 2.7 && this.knock(p, dx / l * 11, dz / l * 11, 1.8)) { p.qs.tabrak++; this.ev.push(['tabrak', p.id]); } }
      if (this.evs.some((e) => e.k === 'letusan') && this.r() < 0.4 && this.api.length < 26) this.sulut(b[1], b[2], 1, 0.6); }
    for (const p of this.players.values()) {
      if (p.items.includes(ES)) { p.mel = (p.mel ?? 24) - dt; if (p.mel <= 0) { p.items.splice(p.items.indexOf(ES), 1); p.mel = 24; p.pickT = 0.6; this.ev.push(['cair', p.id]); } } else p.mel = 24;
      if (p.items.includes(WARGA)) { const r = regOf(p.x, p.z), h = HALTE[r]; if (hyp(p.x - h.x, p.z - h.z) < 4.6) { p.items.splice(p.items.indexOf(WARGA), 1); this.award(p, 22, 'selamat'); this.addTrust(1.4 / this.load()); this.ev.push(['selamat', p.id]); } }
    }
    for (const v of VILLAGES) if (WILAYAH[v.reg].adat) { const s = this.vil[v.i]; if (s.stage < 0 || s.izin >= 1) continue; for (const p of this.players.values()) if (!p.st && hyp(p.x - v.x, p.z - v.z) < V_RADIUS) { s.izin = Math.min(1, s.izin + dt / 2.5); if (s.izin >= 1) { this.award(p, 10); this.ev.push(['izin', v.i, p.id]); } break; } }
  },
  // aksi di dekat api atau puing. true kalau terpakai
  aksiBahaya(p) {
    let b = null, m = 3.7; for (const a of this.api) { const d = hyp(p.x - a[1], p.z - a[2]); if (d < m) { m = d; b = a; } }
    if (b) { p.actCd = 0.28; b[3]--; this.ev.push(['siram', p.id, b[1], b[2], b[3]]); if (b[3] <= 0) { this.api.splice(this.api.indexOf(b), 1); this.award(p, 9, 'padam'); } return true; }
    for (const v of VILLAGES) { const s = this.vil[v.i]; if (s.puing > 0 && hyp(p.x - v.x, p.z - v.z) < V_RADIUS + 0.5) { p.actCd = 0.2; s.puing--; this.ev.push(['gali', p.id]); if (s.puing <= 0) { this.award(p, 25); this.ev.push(['bersih', v.i]); } return true; } }
    return false;
  },

  // ---------- makhluk pengganggu ----------
  munculNpc(k, r, o = {}) {
    const p = o.x != null ? o : k === 'buaya' && r ? lok(r, REG[r].laut - 6, (this.r() - 0.5) * 60) : this.titik(r, 0.7);
    const n = { id: this.nextId++, k: K[k], reg: r, x: p.x, z: p.z, hx: p.x, hz: p.z, vx: 0, vz: 0, dir: this.r() * TAU, s: 0, wt: 0, tx: p.x, tz: p.z, cd: 0, takut: 0, g: -1, hp: 3, o: o.o || 0, v: o.v ?? -1, hidup: o.T ? this.t + o.T : 0 };
    if (k === 'motor') { n.w = ((n.id * 7) % 5 - 2) * 10 + 5; n.arah = this.r() < 0.5 ? 1 : -1; const q = lok(r, -50 * n.arah, n.w); n.x = q.x; n.z = q.z; }
    this.npc.push(n); return n;
  },
  takuti(p, R) {
    let kena = false;
    for (const n of this.npc) {
      const d = hyp(n.x - p.x, n.z - p.z); if (d > R || n.k === K.bola || n.k === K.motor || n.k === K.puting || (n.o === p.id) || n.k === K.polisi) continue; kena = true;
      n.takut = 2.6; n.lx = p.x; n.lz = p.z;
      if (n.g >= 0) { this.items.push({ id: this.nextId++, g: n.g, x: n.x, z: n.z, y: 1, vx: 0, vz: 0, vy: 4, from: 0, t: 0, land: false }); n.g = -1; this.award(p, 8); }
      if (n.k === K.provokator || n.o) { if (--n.hp <= 0) { this.npc.splice(this.npc.indexOf(n), 1); this.award(p, 25); this.ev.push(['usir', p.id, n.k]); return true; } }
    }
    return kena;
  },
  tickNpc(dt) {
    const P = [...this.players.values()], V = [0, 5.2, 8.6, 6.4, 3.2, 15, 12, 6.5, 9.95, 7.6];
    for (let i = this.npc.length - 1; i >= 0; i--) {
      const n = this.npc[i], key = NPC[n.k]; if (n.hidup && this.t > n.hidup) { this.npc.splice(i, 1); continue; }
      if (n.cd > 0) n.cd -= dt; if (n.takut > 0) n.takut -= dt; let sp = V[n.k + 1], tx = n.tx, tz = n.tz, kejar = null;
      const cari = (R, f) => { let b = null, m = R; for (const p of P) { if (p.st || p.veh || p.id === n.o || (n.reg && !n.o && regOf(p.x, p.z) !== n.reg) || (f && !f(p))) continue; const d = hyp(p.x - n.x, p.z - n.z); if (d < m) { m = d; b = p; } } return b && [b, m]; };
      if (key === 'bola') { n.x += n.vx * dt; n.z += n.vz * dt; for (const p of P) if (hyp(p.x - n.x, p.z - n.z) < 2.1 && this.knock(p, n.vx, n.vz, 1.6)) { p.qs.tabrak++; this.ev.push(['tabrak', p.id]); } if (hyp(n.x - REG[n.reg].x, n.z - REG[n.reg].z) > REG[n.reg].r + 2) this.npc.splice(i, 1); continue; }
      if (key === 'motor') { const q = REG[n.reg], u = uOf(n.reg, n.x, n.z) + n.arah * sp * dt, half = Math.sqrt(Math.max(0, q.r * q.r - n.w * n.w)) - 2; if (Math.abs(u) > half) n.arah = -Math.sign(u); const o = lok(n.reg, clamp(u, -half, half), n.w); n.x = o.x; n.z = o.z; n.dir = Math.atan2(q.c * n.arah, q.s * n.arah); for (const p of P) if (hyp(p.x - n.x, p.z - n.z) < 1.5 && this.knock(p, q.c * n.arah * 9 - q.s * 6, q.s * n.arah * 9 + q.c * 6, 1.3)) { p.qs.tabrak++; this.ev.push(['tabrak', p.id]); } continue; }
      if (n.takut > 0 && key !== 'polisi') { const l = hyp(n.x - n.lx, n.z - n.lz) || 1; tx = n.x + (n.x - n.lx) / l * 6; tz = n.z + (n.z - n.lz) / l * 6; sp *= 1.5; }
      else if (n.g >= 0) { if ((n.cd <= 0)) n.g = -1; sp *= 0.8; const q = REG[n.reg], l = hyp(n.x - q.x, n.z - q.z) || 1; tx = n.x + (n.x - q.x) / l * 5; tz = n.z + (n.z - q.z) / l * 5; }
      else if (key === 'buaya') { if (n.v >= 0) { const v = VILLAGES[n.v]; tx = v.x; tz = v.z; if (hyp(n.x - v.x, n.z - v.z) < 4) { if (n.cd <= 0) { n.cd = 5; const s = this.vil[n.v]; if (s.ternak > 0) { s.ternak--; this.ev.push(['mangsa', n.v, s.own]); } else n.hidup = this.t; } } } else { kejar = cari(9); if (kejar && hyp(kejar[0].x - n.hx, kejar[0].z - n.hz) > 26) kejar = null; } const g = kejar || (n.v >= 0 && cari(1.7)); if (g && g[1] < 1.7 && n.cd <= (n.v >= 0 ? 4 : 0)) { n.cd = Math.max(n.cd, 2.5); this.knock(g[0], g[0].x - n.x, g[0].z - n.z, 2) && this.ev.push(['gigit', g[0].id, n.k]); } }
      else if (key === 'monyet' || key === 'preman') { if (n.cd <= 0) { kejar = cari(key === 'preman' ? 11 : 13, (p) => p.items.length && !p.items.includes(WARGA)); if (kejar && kejar[1] < 1.5) { const p = kejar[0]; n.g = p.items.pop(); n.cd = 9; p.pickT = 0.8; if (key === 'preman') { p.score = Math.max(0, p.score - 10); n.g = -1; n.cd = 7; n.takut = 0; } this.ev.push(['curi', p.id, n.k]); kejar = null; } } }
      else if (key === 'provokator') { if (n.v >= 0 && this.duel) { const s = this.vil[n.v], o = this.players.get(s.own); if (o) o.trust = Math.max(1, o.trust - 0.9 * dt); const v = VILLAGES[n.v]; n.hx = v.x; n.hz = v.z; } else this.addTrust(-0.22 * dt); }
      else if (key === 'puting') { for (const p of P) { const dx = p.x - n.x, dz = p.z - n.z, d = hyp(dx, dz) || 1; if (d < 2.8 && this.knock(p, -dz / d * 15 + dx / d * 7, dx / d * 15 + dz / d * 7, 1.9)) { p.qs.tabrak++; this.ev.push(['tabrak', p.id]); } } }
      else if (key === 'polisi') { kejar = cari(18, (p) => hyp(p.x - n.hx, p.z - n.hz) < 24); if (kejar && kejar[1] < 1.5) { const p = kejar[0]; if (this.setrap(p, 5, 60, n.o)) this.ev.push(['borgol', p.id, n.o]); kejar = null; } }
      else if (key === 'ayam') { kejar = cari(9, (p) => hyp(p.x - n.hx, p.z - n.hz) < 14); if (kejar && kejar[1] < 1.3 && n.cd <= 0) { n.cd = 3; const p = kejar[0]; if (this.setrap(p, 1, 2.4, n.o, (p.x - n.x) * 6, (p.z - n.z) * 6)) this.ev.push(['gigit', p.id, n.k]); } }
      if (kejar) { tx = kejar[0].x; tz = kejar[0].z; } else if (!(n.takut > 0) && n.g < 0 && !(key === 'buaya' && n.v >= 0)) { if ((n.wt -= dt) <= 0) { n.wt = 1.5 + this.r() * 3; const a = this.r() * TAU, d = this.r() * (key === 'puting' ? 26 : key === 'provokator' ? 14 : 9); n.tx = n.hx + Math.cos(a) * d; n.tz = n.hz + Math.sin(a) * d; } tx = n.tx; tz = n.tz; sp *= key === 'puting' ? 1 : 0.45; }
      const dx = tx - n.x, dz = tz - n.z, l = hyp(dx, dz), k = 1 - Math.exp(-7 * dt), go = l > 0.6 ? 1 : 0; n.vx += (dx / (l || 1) * sp * go - n.vx) * k; n.vz += (dz / (l || 1) * sp * go - n.vz) * k; n.x += n.vx * dt; n.z += n.vz * dt;
      if (key !== 'puting') { const q = { x: n.x, z: n.z, id: n.o }; collide(q, 0.6, this.env); n.x = q.x; n.z = q.z; }
      if (hyp(n.vx, n.vz) > 0.4) n.dir += angDiff(Math.atan2(n.vx, n.vz), n.dir) * (1 - Math.exp(-9 * dt));
    }
  },

  // ---------- halte ----------
  hop(id, k) {
    const p = this.players.get(id); k |= 0; if (!p || p.st || p.veh || k < 0 || k > this.reg || this.ph !== 'kerja') return; const r = regOf(p.x, p.z), h = HALTE[r]; if (k === r || hyp(p.x - h.x, p.z - h.z) > 5.4) return;
    const q = HALTE[k], a = this.r() * TAU; p.x = q.x + Math.cos(a) * 1.5; p.z = q.z + Math.sin(a) * 1.5; p.vx = p.vz = 0; p.hopN = (p.hopN || 0) + 1; this.ev.push(['hop', p.id, k]);
  },

  // ---------- bahagia, demo, rusuh ----------
  bahagia() { let a = 0, n = 0; for (const v of this.vil) if (v.stage >= 0) { n++; if (v.stage >= 3) a++; } return [a, n]; },
  tickBahagia(dt) {
    const [a, n] = this.bahagia(); if (a === n && this.trust > 40) this.hapT += dt; else this.hapT = Math.max(0, this.hapT - dt * 2);
    if (this.hapT >= T_BAHAGIA) { this.hapT = 0; if (this.reg < REG.length - 1) { this.bukaWilayah(true); this.pilihFokus(); this.isiWilayah(); } else this.menang('bahagia'); }
  },
  mulaiDemo() {
    this.sisa = Math.max(20, this.tEnd - this.t); this.demoN++; this.settle(); this.npc = []; const n = clamp(Math.round(1 + this.crew() * 0.45), 2, 12);
    this.demo = []; for (let i = 0; i < n; i++) { const a = (i + 0.5) * TAU / n + 0.593; this.demo.push([+(Math.cos(a) * 25.5).toFixed(1), +(Math.sin(a) * 25.5).toFixed(1), 0]); }
    this.ph = 'demo'; this.tEnd = this.t + DUR_DEMO; this.ev.push(['fase', 'demo']);
    for (const p of this.players.values()) if (hyp(p.x, p.z) > 45) this.spawnPos(p);
  },
  tickDemo(dt) {
    for (const d of this.demo) if (d[2] < 100) { let n = 0; for (const p of this.players.values()) if (!p.st && hyp(p.x - d[0], p.z - d[1]) < 4.8) n++; if (n) { d[2] = Math.min(100, d[2] + dt * 9 * Math.pow(n, 0.7)); if (d[2] >= 100) this.ev.push(['redam', d[0], d[1]]); } else d[2] = Math.max(0, d[2] - dt * 1.5); }
    if (this.demo.every((d) => d[2] >= 100)) { this.demo = 0; this.ph = 'kerja'; this.tEnd = this.t + this.sisa; this.trust = 38; for (const p of this.players.values()) this.award(p, 40); this.ev.push(['demoReda']); }
    else if (this.t >= this.tEnd) this.mulaiRusuh();
  },
  aksiDemo(p) { for (const d of this.demo) if (d[2] < 100 && hyp(p.x - d[0], p.z - d[1]) < 5) { d[2] = Math.min(100, d[2] + 1.8); p.actCd = 0.18; this.ev.push(d[2] >= 100 ? ['redam', d[0], d[1]] : ['bujuk', p.id]); return true; } return false; },
  mulaiRusuh() { this.settle(); this.npc = []; this.demo = 0; this.hapT = 0; this.ph = 'rusuh'; this.tEnd = this.t + DUR_RUSUH; this.ev.push(['fase', 'rusuh']); for (const p of this.players.values()) if (hyp(p.x, p.z) > 40) this.spawnPos(p); },
  panik(p, dt) { // pemain tidak bisa apa-apa, hanya lari kocar-kacir
    p.pan = (p.pan || 0) - dt; if (p.pan <= 0) { p.pan = 0.8 + this.r() * 1.4; const a = this.r() * TAU; p.px = Math.cos(a); p.pz = Math.sin(a); } const r = hyp(p.x, p.z) || 1; if (r > 29) { p.px = -p.x / r; p.pz = -p.z / r; } if (r < 15) { p.px = p.x / r; p.pz = p.z / r; } p.mx = p.px; p.mz = p.pz; p.wantAct = p.wantDash = false;
  },
};
