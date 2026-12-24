// Mode duel: tiap pemain punya desa sendiri, koin, dan toko gangguan.
import { TOKO, DUEL_Q, GOODS, NG } from './config.js';
import { VILLAGES, V_RADIUS, clamp, hyp, TAU, regOf } from './world.js';
import { K } from './bencana.js';
const IDX = Object.fromEntries(TOKO.map((t, i) => [t.key, i]));
export const N_DUEL = 18;

export const Duel = {
  duelMasuk(p) { p.trust = 70; p.koin = 60; p.utang = 0.8; p.fx = {}; p.tameng = 0; p.malingT = 0; this.bagiDesa(p, 1); },
  duelKeluar(p) { this.vil.forEach((v, i) => { if (v.own === p.id) { v.own = 0; v.stage = -1; v.needs = []; v.ternak = 0; this.env.stages[i] = -1; } }); this.npc = this.npc.filter((n) => n.o !== p.id); this.jb = this.jb.filter((j) => j[4] !== p.id); this.dinding(); },
  desaku(id) { const o = []; for (let i = 0; i < N_DUEL; i++) if (this.vil[i].own === id) o.push(i); return o; },
  bagiDesa(p, sampai) {
    const punya = this.desaku(p.id); let n = punya.length;
    while (n < sampai) {
      const bebas = []; for (let i = 0; i < N_DUEL; i++) if (!this.vil[i].own) bebas.push(i); if (!bebas.length) return;
      // desa pertama: cincin dalam dan jauh dari lawan; berikutnya: dekat desa sendiri
      const nilai = (i) => { const V = VILLAGES[i]; if (n) return Math.min(...this.desaku(p.id).map((j) => hyp(V.x - VILLAGES[j].x, V.z - VILLAGES[j].z))); let m = 60; for (let j = 0; j < N_DUEL; j++) if (this.vil[j].own) m = Math.min(m, hyp(V.x - VILLAGES[j].x, V.z - VILLAGES[j].z)); return V.ring * 40 - m; };
      const i = bebas.sort((a, b) => nilai(a) - nilai(b))[0], v = this.vil[i]; Object.assign(v, { own: p.id, stage: 0, prog: 0, needs: [], ternak: 4 }); this.env.stages[i] = 0; n++; if (this.q > 1) this.ev.push(['desaDuel', p.id, i]);
    }
  },
  maksDesa() { return clamp(Math.floor(N_DUEL / Math.max(1, this.players.size)), 1, 3); },
  duelTriwulan() { for (const p of this.players.values()) this.bagiDesa(p, Math.min(this.maksDesa(), 1 + Math.floor(this.q / 2))); },

  tickDuel(dt) {
    for (const p of this.players.values()) {
      const D = this.desaku(p.id); p.trust = clamp(p.trust - 0.28 * dt, 0, 100); p.malingT -= dt;
      p.utang += (0.085 + 0.045 * D.length) * (1 + 0.06 * this.q) * dt; let tn = 0; for (const i of D) tn += this.vil[i].ternak; p.koin += tn * 0.11 * dt;
      if (p.utang >= 1) { const c = D.filter((i) => this.vil[i].needs.length < 2); if (c.length) { p.utang -= 1; this.addNeed(c[(this.r() * c.length) | 0], this.r() < 0.25 ? 2 : 1); } else p.utang = 1; }
      if (p.trust <= 0) { p.trust = 40; const d = Math.round(p.koin * 0.4); p.koin -= d; p.score = Math.max(0, p.score - 60); this.ev.push(['demoDuel', p.id, d]); }
      for (const k in p.fx) if (this.t > p.fx[k]) delete p.fx[k]; p.sm = this.smP(p);
      if (p.bot) this.botBelanja(p, dt, D);
      if (!p.st && !p.veh) for (let k = this.jb.length - 1; k >= 0; k--) {
        const j = this.jb[k]; if (j[4] === p.id || j[1] === IDX.pagar || j[1] === IDX.lem) continue; const m = hyp(p.x - j[2], p.z - j[3]);
        if (m < (j[1] === IDX.lubang ? 1.5 : 1.2)) { this.jb.splice(k, 1); const T = { pisang: [1, 3], jerat: [4, 10], lubang: [6, 30] }[TOKO[j[1]].key]; if (this.setrap(p, T[0], T[1], j[4], p.vx * 1.4, p.vz * 1.4)) { p.x = T[0] === 1 ? p.x : j[2]; p.z = T[0] === 1 ? p.z : j[3]; this.ev.push(['kena', p.id, j[1], j[4]]); } break; }
      }
    }
    const n = this.jb.length; this.jb = this.jb.filter((j) => j[6] > this.t); if (this.jb.length !== n) this.dinding();
  },
  dinding() { this.env.walls = this.jb.filter((j) => j[1] === IDX.pagar).map((j) => [j[0], j[2], j[3], j[4]]); this.env.lem = this.jb.filter((j) => j[1] === IDX.lem).map((j) => [j[0], j[2], j[3], j[4]]); },
  // st: 1 jatuh, 4 tergantung, 5 diborgol, 6 di dalam lubang
  setrap(p, st, dur, oleh, vx = 0, vz = 0) {
    if (p.safe > this.t || p.st) return false; const o = this.players.get(oleh);
    if (p.tameng) { p.tameng = 0; p.safe = this.t + 2; this.ev.push(['tameng', p.id]); return false; }
    if (p.veh) return false; this.dropItems(p); p.st = st; p.stT = dur; p.vx = vx; p.vz = vz; p.dash = 0; p.streak = 0; p.safe = this.t + dur + 3; if (o) { this.award(o, 15, 'jebak'); o.koin += 8; } return true;
  },
  meronta(p) { if (p.st < 4 || p.st > 6) return; if (p.st === 5) { if (p.koin >= 40 && this.t > (p.tebusT || 0)) { p.koin -= 40; p.stT = 0.1; this.ev.push(['tebus', p.id]); return; } p.stT -= 0.25; } else p.stT -= p.st === 6 ? 0.45 : 0.4; p.safe = this.t + p.stT + 3; },

  beli(id, k) {
    const p = this.players.get(id), T = TOKO[k |= 0]; if (!p || !T || !this.duel || this.ph !== 'kerja' || p.st || p.veh || p.koin < T.harga || p.beliT > this.t) return;
    const sx = Math.sin(p.dir), cz = Math.cos(p.dir), taruh = (x, z, T2, hp = 1) => this.jb.push([this.nextId++, k, +x.toFixed(1), +z.toFixed(1), p.id, hp, +(this.t + T2).toFixed(1)]), D = this.desaku(id);
    const lawan = () => { let b = -1, m = 1e9; for (let i = 0; i < N_DUEL; i++) { const v = this.vil[i]; if (v.own && v.own !== id) { const d = hyp(VILLAGES[i].x - p.x, VILLAGES[i].z - p.z); if (d < m) { m = d; b = i; } } } return b; };
    const rumah = () => D.slice().sort((a, b) => hyp(VILLAGES[a].x - p.x, VILLAGES[a].z - p.z) - hyp(VILLAGES[b].x - p.x, VILLAGES[b].z - p.z))[0];
    const key = T.key; let ok = true, ke = -1;
    if (this.jb.filter((j) => j[4] === id).length > 16 && ['pagar', 'pisang', 'jerat', 'lubang', 'lem'].includes(key)) return;
    if (key === 'pagar') { for (let i = -2; i <= 2; i++) taruh(p.x + sx * 3 + cz * i * 2.7, p.z + cz * 3 - sx * i * 2.7, 70, 4); this.dinding(); }
    else if (key === 'pisang') taruh(p.x - sx * 1.2, p.z - cz * 1.2, 90);
    else if (key === 'jerat') taruh(p.x - sx * 1.2, p.z - cz * 1.2, 90);
    else if (key === 'lubang') taruh(p.x - sx * 1.6, p.z - cz * 1.6, 100);
    else if (key === 'lem') { taruh(p.x + sx * 3, p.z + cz * 3, 45); this.dinding(); }
    else if (key === 'polisi' || key === 'ayam') { const i = rumah(); if (i == null) ok = false; else { const V = VILLAGES[i]; this.munculNpc(key, 0, { x: V.x + 3, z: V.z + 3, o: id, T: key === 'polisi' ? 40 : 60 }); ke = i; } }
    else if (key === 'buaya' || key === 'provokator') { const i = lawan(); if (i < 0) ok = false; else { const V = VILLAGES[i], l = hyp(V.x, V.z); this.munculNpc(key, 0, { x: V.x - V.x / l * 9, z: V.z - V.z / l * 9, o: id, v: i, T: 35 }); ke = i; } }
    else if (key === 'dukun') { for (const o of this.players.values()) if (o.id !== id) this.kutuk(o, 'lambat', 10); }
    else if (key === 'kentut') { let n = 0; for (const o of this.players.values()) if (o.id !== id && hyp(o.x - p.x, o.z - p.z) < 10) { this.kutuk(o, 'balik', 7); n++; } if (!n) ok = false; }
    else if (key === 'kopi') p.fx.cepat = this.t + 15;
    else if (key === 'ojek') { let b = null; for (const i of D) for (const n of this.vil[i].needs) if (!b || n.tEnd < b[1].tEnd) b = [i, n]; if (!b) ok = false; else { b[1].got = b[1].qty - 1; this.deliver(p, b[0], b[1], b[1].g, false); } }
    else if (key === 'tameng') { if (p.tameng) ok = false; p.tameng = 1; }
    if (!ok) { this.ev.push(['batalBeli', id, k]); return; }
    p.koin -= T.harga; p.beliT = this.t + 0.5; this.ev.push(['beli', id, k, ke, ke >= 0 ? this.vil[ke].own : 0]);
  },
  kutuk(o, k, d) { if (o.tameng) { o.tameng = 0; this.ev.push(['tameng', o.id]); return; } o.fx[k] = this.t + d; },
  // aksi tangan kosong di desa lawan: menggondol ternak; di depan pagar lawan: membongkar
  aksiDuel(p) {
    for (const j of this.jb) if (j[1] === IDX.pagar && j[4] !== p.id && hyp(j[2] - p.x, j[3] - p.z) < 3.2) { p.actCd = 0.3; this.ev.push(['gali', p.id]); if (--j[5] <= 0) { this.jb.splice(this.jb.indexOf(j), 1); this.dinding(); } return true; }
    for (let i = 0; i < N_DUEL; i++) { const v = this.vil[i], V = VILLAGES[i]; if (v.own && v.own !== p.id && v.ternak > 0 && hyp(V.x - p.x, V.z - p.z) < V_RADIUS && p.malingT <= 0) { p.malingT = 9; v.ternak--; p.koin += 18; this.award(p, 8); this.ev.push(['maling', p.id, i, v.own]); return true; } }
    return false;
  },
  tabrakLari(p) { // ngebut menabrak lawan: barang dan koinnya jatuh
    for (const o of this.players.values()) if (o !== p && !o.st && hyp(o.x - p.x, o.z - p.z) < 1.5) { if (o.tameng) { o.tameng = 0; o.safe = this.t + 2; this.ev.push(['tameng', o.id]); return; } if (this.knock(o, p.vx * 0.7, p.vz * 0.7, 1.1)) { const c = Math.min(8, Math.floor(o.koin)); o.koin -= c; p.koin += c; this.award(p, 5); this.ev.push(['senggol', p.id, o.id, c]); } }
  },
  botBelanja(p, dt, D) {
    p.belT = (p.belT ?? 14 + this.r() * 14) - dt; if (p.belT > 0) return; p.belT = 12 + this.r() * 16; const home = D.some((i) => hyp(VILLAGES[i].x - p.x, VILLAGES[i].z - p.z) < 10);
    const c = TOKO.map((t, i) => i).filter((i) => TOKO[i].harga <= p.koin && (!['pagar', 'pisang', 'jerat', 'lubang', 'lem'].includes(TOKO[i].key) || home) && TOKO[i].key !== 'polisi' | this.r() < 0.4); if (c.length) this.beli(p.id, c[(this.r() * c.length) | 0]);
  },
  urutan() { return [...this.players.values()].map((p) => [p, p.score + Math.round(p.trust) + this.desaku(p.id).reduce((a, i) => a + this.vil[i].stage * 25 + this.vil[i].ternak * 10, 0)]).sort((a, b) => b[1] - a[1]); },
};
