// Simulasi game (otoritatif). Berjalan di server Node untuk multiplayer, atau di browser untuk main sendiri.
import { GOODS, UPGRADES, PROPER, REMBUK, PROYEK, NAMA_BOT, WARNA, TOPI, EMOTE,
  DUR_KERJA, DUR_LAPORAN, DUR_TAMAT, TICK, NG, WARGA, ES, MASA, WILAYAH, ALAM, DUEL_Q, DUEL_MIN, DUEL_MAX, MAX_PLAYERS, hadiah } from './config.js';
import { Bencana, K } from './bencana.js';
import { Duel, N_DUEL } from './duel.js';
import { VILLAGES, DEPOTS, SITES, BRIDGES, PEN, WT_PARK, OPEN_ORDER, R_ROAD, ROAD_HALF, R_PIT, R_MAX, BLAST_R, V_RADIUS, TAU,
  DASH_T, DASH_CD, clamp, hyp, angDiff, rng, riverX, moveStep, collide, REG, HALTE, BUKIT, BUKIT_R, regOf, sumber, depoBuka, smOf, N_UTAMA } from './world.js';

const UP = Object.fromEntries(UPGRADES.map((u, i) => [u.key, i]));
export const SITE_R = 4.4, REMBUK_R = 4.2, DEPO_R = 3.1;

export class Sim {
  constructor(opt = {}) {
    this.opt = { minCrew: 3, botExtra: 0, botWeight: 0.6, ...opt };
    this.r = rng(opt.seed ?? (Math.random() * 1e9) | 0);
    this.t = 0; this.nextId = 1; this.players = new Map(); this.ev = [];
    this.duel = opt.mode === 'duel'; if (this.duel && opt.minCrew == null) this.opt.minCrew = DUEL_MIN;
    this.best = opt.best || { q: 0, skor: 0 };
    this.reset();
  }

  // ---------- siklus permainan ----------
  runId() { return this.run; }
  reset() {
    this.run = (this.run || 0) + 1;
    this.q = 0; this.trust = 75; this.team = 0; this.up = UPGRADES.map(() => 0);
    this.vil = VILLAGES.map(() => ({ stage: -1, prog: 0, star: 0, trees: 0, rest: 0, needs: [], izin: 1, puing: 0, sial: 0, own: 0, ternak: 0 }));
    this.reg = 0; this.api = []; this.batu = []; this.npc = []; this.jb = []; this.demo = 0; this.demoN = 0; this.hapT = 0; this.fokus = [0]; this.fokusT = {};
    this.built = {}; this.proj = null; this.items = []; this.cows = []; this.dust = []; this.wt = [];
    this.evs = []; this.debt = 0; this.trustLog = []; this.done = 0; this.fail = 0; this.yDone = 0; this.yFail = 0;
    this.trucks = []; this.rep = null; this.usedQ = [];
    for (const p of this.players.values()) { p.score = 0; p.items = []; p.veh = 0; p.st = 0; p.stT = 0; this.spawnPos(p); }
    this.env = { stages: this.vil.map(() => -1), bridges: BRIDGES.slice(), speed: 1, rain: false, reg: 0, fl: [], walls: [], lem: [] };
    if (this.duel) for (const p of this.players.values()) this.duelMasuk(p);
    this.startQuarter();
  }

  startQuarter() {
    this.q++; this.ph = 'kerja'; this.tEnd = this.t + DUR_KERJA; this.rep = null;
    this.goods = Math.min(NG, 2 + this.q);
    this.done = 0; this.fail = 0; this.evs = []; this.cows = []; this.dust = []; this.wt = []; this.debt = 1.2; this.api = []; this.batu = []; this.env.fl = [];
    for (const p of this.players.values()) this.freshStats(p);
    if (this.duel) this.duelTriwulan();
    else { while (this.reg < Math.min(REG.length - 1, Math.floor((this.q - 1) / 4))) this.bukaWilayah(); this.pilihFokus(); this.openVillages(); this.isiWilayah(); }
    const n = clamp(3 + (this.q >> 1), 3, 8);
    while (this.trucks.length < n) this.trucks.push({ id: this.nextId++, a: 0, v: 0, stop: 0 });
    if (this.q === 1 || this.trucks.length === n) this.trucks.forEach((k, i) => { k.a = i * TAU / this.trucks.length + 0.5; });
    // rencana kejadian
    const FIX = { 1: ['rembuk'], 2: ['sapi'], 3: ['debu', 'tamu'], 4: ['hujan', 'blast'] };
    let kinds = FIX[this.q];
    if (this.duel) kinds = [['debu'], ['hujan'], ['blast'], ['debu', 'hujan'], ['blast', 'hujan']][this.q - 1] || ['hujan'];
    else if (!kinds) {
      const acak = (l) => l.sort(() => this.r() - 0.5), utama = this.fokus.includes(0), khas = this.fokus.includes(this.reg) && this.q % 4 === 1 ? [WILAYAH[this.reg].bencana[0]] : [];
      const alam = acak([...new Set(this.fokus.flatMap((i) => WILAYAH[i].bencana))].filter((k) => !khas.includes(k))), biasa = acak(['rembuk', 'tamu', ...(utama ? ['sapi', 'debu', 'blast'] : []), 'hujan']);
      const jml = Math.min(5, 2 + ((this.q - 4) >> 2)); kinds = [...khas]; while (kinds.length < jml && (alam.length || biasa.length)) { const l = (kinds.length % 2 === 0 && alam.length) || !biasa.length ? alam : biasa; kinds.push(l.pop()); } if (this.q % 4 !== 1) acak(kinds);
    }
    const span = DUR_KERJA - 40;
    this.plan = kinds.map((k, i) => ({ k, at: this.t + 14 + span * (i + this.r() * 0.6) / kinds.length }));
    if (!this.duel && this.q >= 2 && !this.proj && this.fokus.includes(0)) this.startProject();
    this.ev.push(['fase', 'kerja', this.q]);
  }

  crew() {
    let h = 0, b = 0;
    for (const p of this.players.values()) { if (p.bot) b++; else if (this.t - p.lastIn < 40) h++; }
    return Math.max(1, h + b * this.opt.botWeight);
  }
  humans() { let n = 0; for (const p of this.players.values()) if (!p.bot) n++; return n; }
  openCount() { let n = 0; for (const v of this.vil) if (v.stage >= 0) n++; return n; }

  openVillages() {
    const cr = this.crew(), want = clamp(3 + Math.floor((this.q - 1) * 0.7) + Math.floor(cr / 3.5), 3, cr < 5 ? 5 : cr < 12 ? 8 : N_UTAMA);
    for (const i of OPEN_ORDER) {
      if (this.vil.reduce((n, v, k) => n + (k < N_UTAMA && v.stage >= 0 ? 1 : 0), 0) >= want) break;
      const v = this.vil[i];
      if (v.stage < 0) { v.stage = 0; this.env.stages[i] = 0; if (this.q > 1) this.ev.push(['desa', i]); }
    }
  }

  startProject() {
    let site = SITES.find((s) => !this.built[s.i]);
    if (!site) site = SITES.slice().sort((a, b) => this.built[a.i] - this.built[b.i])[0];
    const need = clamp(1 + Math.ceil(this.crew() * 0.45), 2, 12);
    const goods = PROYEK[site.type].butuh.map((g) => (g < this.goods ? g : Math.floor(this.r() * this.goods)));
    if (goods[0] === goods[1]) goods[1] = (goods[0] + 1) % this.goods;
    this.proj = { site: site.i, type: site.type, ph: 0, need: goods.map((g) => [g, need, 0]), work: 0, max: Math.round(7 * Math.max(1, this.crew() * 0.55)), who: new Set() };
    this.ev.push(['proyekBaru', site.i]);
  }

  // ---------- pemain ----------
  freshStats(p) { p.qs = { skor: 0, antar: 0, estafet: 0, tabrak: 0, sapi: 0, debu: 0, jarak: 0, rembuk: 0, selamat: 0, padam: 0, jebak: 0 }; }
  spawnPos(p) { if (this.duel) { const D = this.desaku(p.id); if (D.length) { const V = VILLAGES[D[0]]; p.x = V.x; p.z = V.z; p.vx = p.vz = 0; return; } } const a = this.r() * TAU; p.x = Math.cos(a) * 25.2; p.z = Math.sin(a) * 25.2; p.vx = p.vz = 0; p.dir = Math.atan2(p.x, p.z); }

  addPlayer({ name, color = 0, look = '', bot = false, key = '' }) {
    const p = { id: this.nextId++, name: String(name || 'Tamu').slice(0, 16), color: clamp(color | 0, 0, WARNA.length - 1), look: /^[0-9.]{0,24}$/.test(look) ? look : '', bot, key,
      x: 0, z: 0, vx: 0, vz: 0, dir: 0, dash: 0, dashCd: 0, items: [], pickT: 0, st: 0, stT: 0, safe: 0, veh: 0, score: 0, streak: 0, streakT: 0,
      mx: 0, mz: 0, dN: 0, aN: 0, seq: 0, seqT: this.t, wantDash: false, wantAct: false, actCd: 0, lastIn: this.t, vote: -1, ans: -1, emT: 0, sm: 1, fx: {}, tameng: 0, trust: 0, koin: 0, hopN: 0,
      ai: bot ? { t: 0, mode: 0, tx: 0, tz: 0, jit: 0, jitT: 0, lx: 0, lz: 0, sk: 0.78 + this.r() * 0.14 } : null };
    this.freshStats(p); this.players.set(p.id, p); if (this.duel) this.duelMasuk(p); this.spawnPos(p);
    if (!bot) this.ev.push(['masuk', p.id, p.name]);
    this.balanceBots();
    return p;
  }

  removePlayer(id) {
    const p = this.players.get(id); if (!p) return;
    this.dropItems(p); if (p.veh) this.exitTruck(p);
    if (this.duel) this.duelKeluar(p);
    this.players.delete(id);
    if (!p.bot) { this.ev.push(['keluar', id, p.name]); this.balanceBots(); }
  }

  balanceBots() {
    const h = this.humans(), bots = [...this.players.values()].filter((p) => p.bot);
    const want = Math.max(0, this.opt.minCrew - h) + (this.duel ? 0 : this.up[UP.relawan]) + this.opt.botExtra;
    if (bots.length < want) {
      const used = new Set(bots.map((b) => b.name));
      const name = NAMA_BOT.find((n) => !used.has(n)) || 'Relawan ' + this.nextId;
      const dipakai = new Set([...this.players.values()].map((p) => p.color)), bebas = WARNA.map((_, i) => i).filter((i) => i && !dipakai.has(i)); // 0 warna bawaan pemain baru
      this.addPlayer({ name, color: bebas.length ? bebas[(this.r() * bebas.length) | 0] : (this.r() * WARNA.length) | 0, look: '1', bot: true });
    } else if (bots.length > want) { this.removePlayer(bots[bots.length - 1].id); this.balanceBots(); }
  }

  // pesan input: {x,z: arah, d: hitungan ngebut, a: hitungan aksi, s: nomor urut}
  input(id, m) {
    const p = this.players.get(id); if (!p) return;
    const x = +m.x, z = +m.z;
    p.mx = Number.isFinite(x) ? clamp(x, -1, 1) : 0; p.mz = Number.isFinite(z) ? clamp(z, -1, 1) : 0;
    const d = m.d >>> 0, a = m.a >>> 0;
    if (d !== p.dN) { p.dN = d; p.wantDash = true; }
    if (a !== p.aN) { p.aN = a; p.wantAct = true; }
    p.seq = m.s >>> 0; p.seqT = this.t;
    if (p.mx || p.mz || p.wantAct || p.wantDash) p.lastIn = this.t;
  }
  ganti(id, k) { const p = this.players.get(id); if (p && typeof k === 'string' && /^[0-9.]{0,24}$/.test(k)) p.look = k; }
  emote(id, k) { const p = this.players.get(id); k |= 0; if (p && k >= 0 && k < EMOTE.length && this.t > p.emT) { p.emT = this.t + 1; p.lastIn = this.t; this.ev.push(['emote', id, k]); } }
  choose(id, k) {
    const p = this.players.get(id); if (!p) return; k |= 0; if (k < 0 || k > 2) return; p.lastIn = this.t;
    if (this.ph === 'laporan' && this.rep) { p.vote = k; this.rep.dirty = true; return; }
    const e = this.evs.find((e) => e.k === 'rembuk' && e.ph === 1);
    if (e && this.inCircle(p, e)) { p.ans = k; }
  }
  inCircle(p, e) { return hyp(p.x - e.x, p.z - e.z) < REMBUK_R + 0.6; }

  award(p, pts, key) { p.score += pts; p.qs.skor += pts; this.team += pts; if (key) p.qs[key]++; return pts; }
  addTrust(v) {
    if (v > 0) v *= 1 + 0.12 * this.up[UP.humas]; else v *= Math.pow(0.88, this.up[UP.kader]);
    this.trust = clamp(this.trust + v, 0, 100);
  }
  smP(p) { return smOf(p.items, (p.fx.cepat ? 1 : 0) | (p.fx.lambat ? 2 : 0)); }
  load() { return Math.max(1, Math.pow(this.crew() / 2.6, 0.85)); }  // makin ramai, dampak tiap kebutuhan makin kecil

  dropItems(p) {
    for (const g of p.items) { const a = this.r() * TAU; this.items.push({ id: this.nextId++, g, x: p.x, z: p.z, y: 1, vx: Math.cos(a) * 5, vz: Math.sin(a) * 5, vy: 5, from: 0, t: 0, land: false, keep: g === WARGA, reg: regOf(p.x, p.z) }); }
    p.items = [];
  }
  knock(p, vx, vz, dur) {
    if (p.safe > this.t || p.st) return false;
    if (p.veh) return false;
    this.dropItems(p); p.st = 1; p.stT = dur * Math.pow(0.7, this.up[UP.k3]); p.vx = vx; p.vz = vz; p.dash = 0; p.streak = 0;
    p.safe = this.t + p.stT + 1.2;
    return true;
  }

  // ---------- satu langkah ----------
  tick(dt = TICK) {
    this.t += dt;
    const env = this.env;
    env.speed = 1 + 0.07 * this.up[UP.sepatu];
    env.rain = this.evs.some((e) => e.k === 'hujan');
    const work = this.ph === 'kerja';
    if (work) { if (this.duel) { this.tickDuel(dt); this.gagalDuel(); } else { this.tickNeeds(dt); this.tickBahagia(dt); } if (this.ph === 'kerja') { this.tickEvents(dt); this.tickProject(dt); this.tickBahaya(dt); this.tickNpc(dt); } }
    else if (this.ph === 'demo') this.tickDemo(dt);
    this.tickTrucks(dt);
    for (const p of this.players.values()) this.tickPlayer(p, dt);
    this.tickItems(dt); this.tickCows(dt);
    if (work) {
      if (this.ph !== 'kerja') return;
      if (!this.duel && this.trust <= 0) { if (this.demoN) this.mulaiRusuh(); else this.mulaiDemo(); }
      else if (this.t >= this.tEnd) this.endQuarter();
    } else if (this.ph === 'laporan' && this.t >= this.tEnd) { this.applyVote(); this.startQuarter(); }
    else if (this.ph === 'rusuh' && this.t >= this.tEnd) this.gameOver();
    else if (this.ph === 'tamat' && this.t >= this.tEnd) this.reset();
  }

  tickPlayer(p, dt) {
    if (this.ph === 'rusuh') this.panik(p, dt); else if (p.bot) this.think(p, dt);
    if (!this.duel) p.sm = this.smP(p);
    if (p.dashCd > 0) p.dashCd -= dt; if (p.actCd > 0) p.actCd -= dt; if (p.pickT > 0) p.pickT -= dt;
    if (p.streakT > 0 && (p.streakT -= dt) <= 0) p.streak = 0;
    if (p.st) {
      if (p.wantAct && this.duel) this.meronta(p); if (p.bot && this.duel && p.st > 3) p.stT -= dt * 1.2;
      p.stT -= dt; const k = Math.exp(-2.6 * dt); p.vx *= k; p.vz *= k; p.x += p.vx * dt; p.z += p.vz * dt; collide(p, 0.55, this.env);
      p.wantAct = p.wantDash = false;
      if (p.stT <= 0) { p.st = 0; p.vx = p.vz = 0; }
      return;
    }
    if (p.wantDash) {
      p.wantDash = false;
      if (p.dashCd <= 0 && !p.veh) { p.dash = DASH_T; p.dashCd = DASH_CD * Math.pow(0.85, this.up[UP.motor]); this.ev.push(['ngebut', p.id]); }
    }
    const ox = p.x, oz = p.z;
    const bl = p.fx.balik ? -1 : 1; moveStep(p, p.mx * bl, p.mz * bl, dt, this.env); if (this.duel && p.dash > 0 && this.ph === 'kerja') this.tabrakLari(p);
    p.qs.jarak += hyp(p.x - ox, p.z - oz);
    if (p.wantAct) { p.wantAct = false; if (p.actCd <= 0) this.act(p); }
    if (this.ph !== 'kerja') return;
    // truk air
    if (!p.veh) for (let i = 0; i < this.wt.length; i++) {
      const w = this.wt[i];
      if (hyp(p.x - w.x, p.z - w.z) < 2.6 && !p.bot && p.pickT <= 0) { this.wt.splice(i, 1); p.veh = 1; this.ev.push(['naikTruk', p.id]); break; }
    }
    if (p.veh) {
      for (let i = this.dust.length - 1; i >= 0; i--) {
        const d = this.dust[i];
        if (hyp(p.x - d[1], p.z - d[2]) < 5) { this.dust.splice(i, 1); this.award(p, 8, 'debu'); this.ev.push(['debu', d[1], d[2], p.id]); }
      }
      return;
    }
    // ambil barang di depo
    const cap = this.cap();
    if (p.items.length < cap && p.pickT <= 0) {
      for (const o of DEPOTS) {
        if (!depoBuka(o, this.goods, this.reg)) continue; const g = o.g;
        if (Math.abs(p.x - o.x) < DEPO_R && hyp(p.x - o.x, p.z - o.z) < DEPO_R && !p.items.includes(WARGA) && (!p.bot || (p.ai.g === g && p.ai.mode === 3))) { p.items.push(g); p.pickT = 0.4; this.ev.push(['ambil', p.id, g]); break; }
      }
    }
    if (p.items.length) {
      this.tryDeliver(p);
      this.tryProject(p);
    }
  }
  cap() { return 1 + this.up[UP.tas]; }

  act(p) {
    p.actCd = 0.35;
    if (p.veh) { this.exitTruck(p); return; }
    if (this.ph === 'demo') { this.aksiDemo(p); return; } if (this.ph !== 'kerja') return;
    if (this.aksiBahaya(p)) return;
    // tenaga tambahan saat gotong royong
    if (this.proj && this.proj.ph === 1 && this.ph === 'kerja') { const s = SITES[this.proj.site]; if (hyp(p.x - s.x, p.z - s.z) < SITE_R + 0.6) { this.proj.work += 0.45; this.ev.push(['kerja', p.id]); p.actCd = 0.16; return; } }
    if (p.items.includes(WARGA)) return;
    if (p.items.length && !this.npc.some((n) => (n.k === K.monyet || n.k === K.preman) && !(n.takut > 0) && hyp(n.x - p.x, n.z - p.z) < 5)) { this.throwItem(p); return; }
    if (this.duel && !p.items.length && this.aksiDuel(p)) return;
    this.ev.push(['hus', p.id]); p.actCd = 0.55;
    const R = 7 + 1.6 * this.up[UP.toa]; this.takuti(p, R);
    for (const c of this.cows) {
      const dx = c.x - p.x, dz = c.z - p.z, d = hyp(dx, dz);
      if (d < R && !c.in) { // lari menjauh, tapi sapi hafal arah kandangnya
        const ax = PEN.x - c.x, az = PEN.z - c.z, al = hyp(ax, az) || 1, ux = dx / (d || 1), uz = dz / (d || 1), mix = ux * ax + uz * az > -0.35 * al ? 0.9 : 0, mx = ux + ax / al * mix, mz = uz + az / al * mix, k = 13 * (1 - d / R * 0.45) / (hyp(mx, mz) || 1);
        c.vx += mx * k; c.vz += mz * k; c.by = p.id;
      }
    }
  }
  exitTruck(p) { p.veh = 0; p.pickT = 1.6; if (this.evs.some((e) => e.k === 'debu')) this.wt.push({ x: p.x, z: p.z }); this.ev.push(['turun', p.id]); }

  throwItem(p) {
    const g = p.items.pop(); p.pickT = 0.9;
    const pow = 1 + 0.2 * this.up[UP.lengan], range = 13 * pow, vy = 8.5, G = 22, T = 2 * vy / G + 0.06;
    let dx = Math.sin(p.dir), dz = Math.cos(p.dir), best = 0, tx = p.x + dx * range, tz = p.z + dz * range;
    const consider = (x, z, w, maxd) => {
      const ex = x - p.x, ez = z - p.z, d = hyp(ex, ez); if (d < 1.5 || d > maxd) return;
      const c = (ex * dx + ez * dz) / d; if (c < 0.8) return;
      const s = w * c - d * 0.01; if (s > best) { best = s; tx = x; tz = z; }
    };
    VILLAGES.forEach((v, i) => { if (this.needFor(i, g, p)) consider(v.x, v.z, 2, range * 1.35 + 3); });
    if (this.proj && this.proj.ph === 0 && this.proj.need.some((n) => n[0] === g && n[2] < n[1])) { const s = SITES[this.proj.site]; consider(s.x, s.z, 2, range * 1.35 + 3); }
    for (const o of this.players.values()) if (o !== p && o.items.length < this.cap() && !o.st && !o.veh) consider(o.x + o.vx * T * 0.8, o.z + o.vz * T * 0.8, 1.2, range * 1.3);
    this.items.push({ id: this.nextId++, g, x: p.x, z: p.z, y: 1.6, vx: (tx - p.x) / T, vz: (tz - p.z) / T, vy, from: p.id, t: 0, land: false });
    this.ev.push(['lempar', p.id, g]);
  }

  needFor(i, g, p) { const v = this.vil[i]; if (v.stage < 0 || v.puing > 0 || v.izin < 1 || (this.duel && p && v.own !== p.id)) return null; return v.needs.find((n) => n.g === g && n.got < n.qty) || null; }

  tryDeliver(p) {
    for (let i = 0; i < VILLAGES.length; i++) {
      const v = VILLAGES[i];
      if (this.vil[i].stage < 0 || !this.vil[i].needs.length || Math.abs(p.x - v.x) > V_RADIUS || Math.abs(p.z - v.z) > V_RADIUS || hyp(p.x - v.x, p.z - v.z) > V_RADIUS) continue;
      for (let k = p.items.length - 1; k >= 0; k--) { const n = this.needFor(i, p.items[k], p); if (n) { const g = p.items.splice(k, 1)[0]; this.deliver(p, i, n, g, false); } }
    }
  }

  deliver(p, i, n, g, shot, assist) {
    const V = VILLAGES[i], v = this.vil[i];
    n.got++; if (g === 2) v.trees = Math.min(40, v.trees + 1);
    let pts = 10 + V.ring * 2 + Math.round(6 * clamp((n.tEnd - this.t) / n.T, 0, 1));
    p.streak++; p.streakT = 14; pts += Math.min(10, (p.streak - 1) * 2);
    if (shot) pts += 8; if (n.tamu) pts *= 3;
    this.award(p, pts, 'antar');
    if (assist && assist !== p) { this.award(assist, 6, 'estafet'); this.ev.push(['bantu', assist.id, 6]); }
    this.ev.push(['antar', p.id, i, g, pts, shot ? 1 : 0, p.streak]);
    if (this.duel) { p.trust = Math.min(100, p.trust + 3); p.koin += 9; } else this.addTrust(0.5 * WILAYAH[V.reg].afirmasi / this.load());
    v.prog++;
    if (n.got >= n.qty) {
      v.needs.splice(v.needs.indexOf(n), 1); this.done++; this.yDone++;
      if (this.duel) { p.trust = Math.min(100, p.trust + 4); p.koin += 6; } else this.addTrust((n.tamu ? 8 * this.load() : 2 * WILAYAH[V.reg].afirmasi) / this.load()); v.sial = 0;
      this.ev.push(['selesai', i, g]);
      if (n.tamu) { this.evs = this.evs.filter((e) => e.k !== 'tamu'); this.ev.push(['acaraOk', 'tamu']); }
    }
    if (v.stage < 5 && v.prog >= (this.duel ? 2 + v.stage : this.stageNeed(v.stage))) this.stageUp(i, p);
  }
  stageNeed(stage) { return Math.round((1.6 + 0.65 * stage) * Math.max(1, 1.25 * this.crew() / Math.max(3, this.vil.reduce((n, v, i) => n + (v.stage >= 0 && this.fokus.includes(VILLAGES[i].reg) ? 1 : 0), 0)))); }
  stageUp(i, oleh) {
    const v = this.vil[i]; v.prog = 0; v.stage++;
    if (this.duel) { this.award(oleh, 15 + v.stage * 5); oleh.koin += 15; this.env.stages[i] = v.stage; this.ev.push(['naik', i, v.stage]); return; }
    if (v.stage >= 5) {
      v.stage = 5; v.star++; v.needs = v.needs.filter((n) => n.tamu); v.rest = this.t + 150;
      this.addTrust(6); for (const p of this.players.values()) if (!p.bot) this.award(p, 25);
      this.ev.push(['mandiri', i, v.star]);
    } else this.ev.push(['naik', i, v.stage]);
    this.env.stages[i] = v.stage;
  }

  // ---------- kebutuhan desa ----------
  tickNeeds(dt) {
    const crew = this.crew(), q = this.q;
    this.debt += 0.082 * crew * (1 + 0.1 * Math.min(q - 1, 7) + 0.025 * Math.max(0, q - 8)) * dt;
    this.trust = clamp(this.trust - (0.065 + 0.0095 * Math.min(q, 14)) * dt + Object.keys(this.built).length * 0.012 * dt, 0, 100);
    const slots = crew > 20 ? 3 : crew > 7 || q > 9 ? 2 : 1;
    if (this.debt >= 1) {
      const c = [];
      this.vil.forEach((v, i) => {
        if (v.stage >= 5 && this.t > v.rest) { v.stage = 3; v.prog = 0; this.env.stages[i] = 3; }
        const rg = VILLAGES[i].reg; if (v.stage >= 0 && v.stage < 5 && v.needs.length < slots && this.fokus.includes(rg)) { c.push(i); if (rg === this.reg && rg) c.push(i); }
      });
      if (!c.length) this.debt = Math.min(this.debt, 3);
      else {
        const i = c[(this.r() * c.length) | 0];
        const qty = 1 + ((this.r() * Math.min(4, 0.9 + crew / 7 + q / 9)) | 0);
        if (this.debt >= qty * 0.8) { this.debt -= qty; this.addNeed(i, qty); }
      }
    }
    this.cekGagal();
  }
  gagalDuel() { this.cekGagal(); }
  cekGagal() {
    const q = this.q;
    this.vil.forEach((v, i) => {
      for (let k = v.needs.length - 1; k >= 0; k--) {
        const n = v.needs[k]; if (this.t < n.tEnd) continue;
        v.needs.splice(k, 1); this.fail++; this.yFail++;
        if (this.duel) { const o = this.players.get(v.own); if (o) o.trust = Math.max(0, o.trust - 11); this.ev.push(['gagal', i, n.g]); continue; }
        if (++v.sial >= 2) { v.sial = 0; this.turunTahap(i); }
        if (n.tamu) { this.addTrust(-6); this.evs = this.evs.filter((e) => e.k !== 'tamu'); this.ev.push(['acaraFail', 'tamu']); }
        else this.addTrust(-(5.5 + Math.min(4, q * 0.22)) * (0.4 + 0.6 * (n.qty - n.got) / n.qty) / this.load());
        this.ev.push(['gagal', i, n.g]);
      }
    });
  }
  addNeed(i, qty, T, tamu) {
    const v = this.vil[i], crew = this.crew();
    const rg = VILLAGES[i].reg, L = rg ? WILAYAH[rg].goods : null; qty += WILAYAH[rg].lebih && this.r() < 0.6 ? 1 : 0;
    let g, tries = 0; do g = L ? L[(this.r() * 1.25 * L.length | 0) % L.length] : (this.r() * this.goods) | 0; while (v.needs.some((n) => n.g === g) && ++tries < 12);
    if (v.needs.some((n) => n.g === g)) return null;
    // barang baru lebih sering diminta di triwulan kemunculannya
    if (!rg && this.q <= 6 && this.r() < 0.22 && !v.needs.some((n) => n.g === this.goods - 1)) g = this.goods - 1;
    const far = rg ? 3 : (VILLAGES[i].ring - 1) * (this.duel ? 8 : 5);
    T = (T || (31 + far + (qty - 1) * 9 / Math.min(2, Math.max(1, crew / 5))) * Math.max(0.62, 1 - 0.018 * (this.q - 1)) * WILAYAH[rg].sabar) * (1 + 0.1 * this.up[UP.radio]);
    const n = { id: this.nextId++, g, qty, got: 0, T, tEnd: this.t + T, tamu: !!tamu };
    v.needs.push(n); this.ev.push(['butuh', i, g]);
    return n;
  }

  // ---------- kejadian ----------
  tickEvents(dt) {
    for (let i = this.plan.length - 1; i >= 0; i--) if (this.t >= this.plan[i].at) { const k = this.plan.splice(i, 1)[0].k; this.startEvent(k); }
    for (const e of this.evs.slice()) {
      const over = this.t >= e.tEnd;
      if (e.k === 'sapi') {
        const left = this.cows.filter((c) => !c.in).length;
        if (!left) this.endEvent(e, true, 5);
        else if (over) this.endEvent(e, false, -2 * left);
      } else if (e.k === 'debu') {
        if (!this.dust.length) this.endEvent(e, true, 5);
        else if (over) this.endEvent(e, false, -Math.min(8, this.dust.length * 1.2));
      } else if (e.k === 'hujan') { if (over) this.endEvent(e, true, 0); }
      else if (e.k === 'tamu') { if (over) this.evs = this.evs.filter((x) => x !== e); }
      else if (e.k === 'blast') {
        if (over) {
          let hit = 0;
          for (const p of this.players.values()) { const d = hyp(p.x, p.z); if (d < BLAST_R) { p.safe = 0; if (p.veh) this.exitTruck(p); if (this.knock(p, p.x / d * 34, p.z / d * 34, 2.2)) { p.qs.tabrak++; if (!p.bot) hit++; } } }
          this.ev.push(['boom']); this.endEvent(e, !hit, hit ? 0 : 4);
        }
      } else if (e.k === 'rembuk') this.tickRembuk(e, over);
      else if (ALAM.includes(e.k)) this.tickAlam(e, over, dt);
    }
  }
  endEvent(e, ok, trust) {
    this.evs = this.evs.filter((x) => x !== e);
    if (trust) this.addTrust(trust);
    if (e.k === 'debu') { this.dust = []; this.wt = []; for (const p of this.players.values()) if (p.veh) { p.veh = 0; p.pickT = 0.5; } }
    if (e.k === 'sapi') this.cows = [];
    this.ev.push([ok ? 'acaraOk' : 'acaraFail', e.k]);
  }
  startEvent(k, opsi) {
    const crew = this.crew(), left = this.tEnd - this.t, e = { k, id: this.nextId++, tEnd: 0, T: 0 };
    const dur = (d) => { e.T = Math.min(d, left - 1); e.tEnd = this.t + e.T; };
    if (ALAM.includes(k)) { const c = this.fokus.filter((i) => WILAYAH[i].bencana.includes(k)), r = c.length ? c[(this.r() * c.length) | 0] : opsi ?? 0; if (this.evs.some((x) => ALAM.includes(x.k) && x.reg === r)) return; if (this.mulaiAlam(e, opsi ?? r) === false) return; }
    else if (k === 'sapi') {
      dur(48); const n = clamp(2 + Math.round(crew / 3), 2, 10), pa = Math.atan2(PEN.z, PEN.x);
      for (let i = 0; i < n; i++) { const a = pa + (this.r() - 0.5) * 1.1, rr = R_ROAD + (this.r() - 0.5) * 5; this.cows.push({ id: this.nextId++, x: Math.cos(a) * rr, z: Math.sin(a) * rr, vx: 0, vz: 0, dir: this.r() * TAU, wx: 0, wz: 0, wt: 0, in: 0, by: 0 }); }
    } else if (k === 'debu') {
      dur(45); const n = clamp(6 + Math.round(crew * 1.2), 6, 34);
      for (let i = 0; i < n; i++) { const a = this.r() * TAU, rr = 27 + this.r() * 17; this.dust.push([this.nextId++, +(Math.cos(a) * rr).toFixed(1), +(Math.sin(a) * rr).toFixed(1)]); }
      this.wt = WT_PARK.slice(0, clamp(1 + Math.floor(this.humans() / 6), 1, 4)).map((w) => ({ ...w }));
    } else if (k === 'hujan') dur(18);
    else if (k === 'blast') dur(10);
    else if (k === 'tamu') {
      const c = this.vil.map((v, i) => i).filter((i) => this.vil[i].stage >= 0 && this.vil[i].stage < 5 && this.fokus.includes(VILLAGES[i].reg) && !this.vil[i].puing);
      if (!c.length) return; const i = c[(this.r() * c.length) | 0]; dur(36);
      this.vil[i].needs = this.vil[i].needs.slice(0, 2);
      const n = this.addNeed(i, clamp(1 + Math.round(crew * 0.5), 2, 9), e.T / (1 + 0.1 * this.up[UP.radio]), true); if (!n) return;
      e.v = i; e.tEnd = n.tEnd + 0.1;
    } else if (k === 'rembuk') {
      const c = VILLAGES.filter((v) => { const m = this.meetPoint(v); return this.vil[v.i].stage >= 0 && this.fokus.includes(v.reg) && Math.abs(m.x - riverX(m.z)) > 9; });
      if (!c.length) return; const v = c[(this.r() * c.length) | 0], m = this.meetPoint(v);
      dur(34); Object.assign(e, { v: v.i, x: m.x, z: m.z, ph: 0, need: clamp(Math.ceil(this.humans() * 0.25), 1, 6), n: 0, qi: -1, ord: null });
    }
    this.evs.push(e); this.ev.push(['acara', k, e.reg ?? -1]);
  }
  meetPoint(v) { if (v.reg) { const q = REG[v.reg], dx = v.x - q.x, dz = v.z - q.z, d = hyp(dx, dz), k = (d - 10.5) / d; return { x: q.x + dx * k, z: q.z + dz * k }; } const d = hyp(v.x, v.z), k = (d - 10.5) / d; return { x: v.x * k, z: v.z * k }; }

  tickRembuk(e, over) {
    const inside = [...this.players.values()].filter((p) => !p.bot && this.inCircle(p, e));
    e.n = inside.length;
    if (e.ph === 0) {
      if (e.n >= e.need) {
        let qi, tries = 0; do qi = (this.r() * REMBUK.length) | 0; while (this.usedQ.includes(qi) && ++tries < 60);
        this.usedQ.push(qi); if (this.usedQ.length >= REMBUK.length) this.usedQ = [qi];
        e.ph = 1; e.qi = qi; e.ord = [0, 1, 2].sort(() => this.r() - 0.5); e.T = 16; e.tEnd = this.t + 16;
        for (const p of this.players.values()) p.ans = -1;
        this.ev.push(['tanya', qi]);
      } else if (over) this.endEvent(e, false, -6);
      return;
    }
    const cnt = [0, 0, 0]; let voted = 0;
    for (const p of inside) if (p.ans >= 0) { cnt[p.ans]++; voted++; }
    e.cnt = cnt;
    if (over || (inside.length && voted === inside.length && e.tEnd - this.t < 14.5)) {
      const good = e.ord.indexOf(0), ok = voted > 0 && cnt[good] >= Math.max(...cnt);
      for (const p of inside) if (p.ans >= 0) this.award(p, ok ? (p.ans === good ? 35 : 20) : 5, 'rembuk');
      this.ev.push(['jawab', ok ? 1 : 0, e.qi, voted]); this.endEvent(e, ok, ok ? 9 : -4);
    }
  }

  tickProject(dt) {
    const pr = this.proj; if (!pr || pr.ph !== 1) return;
    const s = SITES[pr.site]; let n = 0;
    for (const p of this.players.values()) if (!p.st && hyp(p.x - s.x, p.z - s.z) < SITE_R + 0.6) { n++; pr.who.add(p.id); }
    pr.n = n; pr.work += n * dt;
    if (pr.work >= pr.max) {
      this.built[pr.site] = (this.built[pr.site] || 0) + 1;
      if (pr.type === 0) this.env.bridges = [...BRIDGES, ...SITES.filter((q) => q.type === 0 && this.built[q.i]).map((q) => q.z)];
      for (const id of pr.who) { const p = this.players.get(id); if (p) this.award(p, 40); }
      this.addTrust(10); this.ev.push(['proyekJadi', pr.site]); this.proj = null;
    }
  }
  tryProject(p) {
    const pr = this.proj; if (!pr || pr.ph !== 0) return;
    const s = SITES[pr.site]; if (hyp(p.x - s.x, p.z - s.z) > SITE_R) return;
    for (let k = p.items.length - 1; k >= 0; k--) { const n = pr.need.find((n) => n[0] === p.items[k] && n[2] < n[1]); if (n) { p.items.splice(k, 1); this.feedProject(p, n); } }
  }
  feedProject(p, n) {
    const pr = this.proj; n[2]++; pr.who.add(p.id); this.award(p, 14, 'antar'); this.ev.push(['setor', p.id, pr.site, n[0], 14]);
    if (pr.need.every((m) => m[2] >= m[1])) { pr.ph = 1; pr.n = 0; this.ev.push(['gotong', pr.site]); }
  }

  // ---------- benda bergerak ----------
  tickTrucks(dt) {
    const K = this.trucks, cr = Math.pow(0.88, this.up[UP.rambu]), halt = this.env.rain || this.evs.some((e) => e.k === 'blast') || this.ph !== 'kerja';
    const vmax = (8.5 + Math.min(this.q, 14) * 0.5) * cr;
    for (const k of K) {
      let tgt = halt ? 0 : vmax;
      for (const o of K) if (o !== k) { const d = angDiff(o.a, k.a); if (d > 0 && d * R_ROAD < 11) tgt = Math.min(tgt, Math.max(0, o.v - 2)); }
      for (const c of this.cows) if (!c.in && Math.abs(hyp(c.x, c.z) - R_ROAD) < 3.4) { const d = angDiff(Math.atan2(c.z, c.x), k.a); if (d > 0 && d * R_ROAD < 9) { tgt = 0; } }
      k.v += clamp(tgt - k.v, -16 * dt, 5 * dt); k.a = (k.a + k.v / R_ROAD * dt) % TAU;
      if (k.v < 2) continue;
      for (const p of this.players.values()) {
        const r = hyp(p.x, p.z); if (Math.abs(r - R_ROAD) > 2.3 || p.veh) continue;
        const d = angDiff(Math.atan2(p.z, p.x), k.a) * R_ROAD;
        if (d > -3.2 && d < 3.7) {
          const s = r > R_ROAD ? 1 : -1, tx = -Math.sin(k.a), tz = Math.cos(k.a), ox = Math.cos(k.a), oz = Math.sin(k.a);
          if (this.knock(p, tx * 11 + ox * 13 * s, tz * 11 + oz * 13 * s, 1.6)) { p.qs.tabrak++; this.ev.push(['tabrak', p.id]); }
        }
      }
    }
  }
  tickItems(dt) {
    const cap = this.cap();
    for (let i = this.items.length - 1; i >= 0; i--) {
      const o = this.items[i]; o.t += dt;
      if (!o.land) {
        o.vy -= 22 * dt; o.x += o.vx * dt; o.z += o.vz * dt; o.y += o.vy * dt;
        if (o.y <= 0.4) { o.y = 0.4; o.land = true; const q = { x: o.x, z: o.z }; collide(q, 0.4, this.env); o.x = q.x; o.z = q.z; }
      }
      const thrower = o.from ? this.players.get(o.from) : null;
      if (o.land && this.ph === 'kerja' && !o.chk) {
        o.chk = true; let eaten = false;
        for (let v = 0; v < VILLAGES.length && !eaten; v++) if (hyp(o.x - VILLAGES[v].x, o.z - VILLAGES[v].z) < V_RADIUS) { const n = this.needFor(v, o.g, thrower); if (n && thrower) { this.deliver(thrower, v, n, o.g, true); eaten = true; } }
        if (!eaten && thrower && this.proj && this.proj.ph === 0) { const s = SITES[this.proj.site]; if (hyp(o.x - s.x, o.z - s.z) < SITE_R + 0.5) { const n = this.proj.need.find((n) => n[0] === o.g && n[2] < n[1]); if (n) { this.feedProject(thrower, n); eaten = true; } } }
        if (eaten) { this.items.splice(i, 1); continue; }
      }
      let got = false;
      if (o.y < 2.4) for (const p of this.players.values()) {
        if (p.items.length >= cap || p.st || p.veh || (p.id === o.from && o.t < 0.9) || p.pickT > 0 && o.land || (p.bot && o.land && o.g !== WARGA) || p.items.includes(WARGA) || (o.g === WARGA && p.items.length)) continue;
        if (hyp(p.x - o.x, p.z - o.z) < 1.5) {
          p.items.push(o.g); p.pickT = 0.3; got = true;
          if (thrower && thrower !== p && !o.land) { this.award(thrower, 5, 'estafet'); this.ev.push(['tangkap', p.id, thrower.id, o.g]); } else this.ev.push(['ambil', p.id, o.g]);
          break;
        }
      }
      if (got || (o.t > 26 && !o.keep)) this.items.splice(i, 1);
    }
    if (this.items.length > 90) { const i = this.items.findIndex((o) => !o.keep); if (i >= 0) this.items.splice(i, 1); }
  }
  tickCows(dt) {
    for (const c of this.cows) {
      const inPen = hyp(c.x - PEN.x, c.z - PEN.z);
      if (!c.in && inPen < PEN.r - 0.6) { c.in = 1; const p = this.players.get(c.by); if (p) { this.award(p, 25, 'sapi'); } this.ev.push(['sapi', c.by, c.id]); }
      if (!c.in && inPen < 11) { c.vx += (PEN.x - c.x) / (inPen || 1) * 5 * dt; c.vz += (PEN.z - c.z) / (inPen || 1) * 5 * dt; }
      if ((c.wt -= dt) <= 0) { const a = this.r() * TAU, s = this.r() < 0.4 ? 0 : 1.4; c.wx = Math.cos(a) * s; c.wz = Math.sin(a) * s; c.wt = 1 + this.r() * 2; }
      let tx = c.wx, tz = c.wz;
      if (c.in) { if (inPen > PEN.r - 1.6) { tx = (PEN.x - c.x) * 0.8; tz = (PEN.z - c.z) * 0.8; } }
      else for (const p of this.players.values()) { if (p.bot) continue; const dx = c.x - p.x, dz = c.z - p.z, d = hyp(dx, dz); if (d < 4.2) { tx += dx / d * 5; tz += dz / d * 5; c.by = c.by || p.id; } }
      const k = 1 - Math.exp(-2.6 * dt); c.vx += (tx - c.vx) * k; c.vz += (tz - c.vz) * k;
      c.x += c.vx * dt; c.z += c.vz * dt;
      if (!c.in) { collide(c, 0.9, this.env); const r = hyp(c.x, c.z); if (r > 58) { c.x *= 58 / r; c.z *= 58 / r; } }
      if (hyp(c.vx, c.vz) > 0.4) c.dir += angDiff(Math.atan2(c.vx, c.vz), c.dir) * (1 - Math.exp(-8 * dt));
    }
  }

  // ---------- relawan (bot) ----------
  think(p, dt) {
    const A = p.ai; A.t -= dt;
    const blast = this.evs.find((e) => e.k === 'blast'), r = hyp(p.x, p.z);
    if (this.ph === 'demo') { const d = this.demo.filter((d) => d[2] < 100).sort((a, b) => hyp(a[0] - p.x, a[1] - p.z) - hyp(b[0] - p.x, b[1] - p.z)); const g = d[p.id % Math.min(2, d.length || 1)]; if (g) { const l = hyp(g[0] - p.x, g[1] - p.z); p.mx = l > 2.5 ? (g[0] - p.x) / l * A.sk : 0; p.mz = l > 2.5 ? (g[1] - p.z) / l * A.sk : 0; } return; }
    if (this.ph !== 'kerja') { p.mx = p.mz = 0; return; }
    if (A.t <= 0) {
      A.t = 0.35 + this.r() * 0.2;
      const score = (i, n) => { const v = VILLAGES[i], d = this.jauh(p, v.x, v.z), left = n.tEnd - this.t; return left < d / 8 ? 1e6 : left + d * 0.55; };
      A.mode = 0; const rg = regOf(p.x, p.z);
      const tugas = this.botAlam(p, rg);
      if (tugas) { A.mode = tugas[2] || 4; A.tx = tugas[0]; A.tz = tugas[1]; }
      else if (this.proj && this.proj.ph === 1 && hyp(p.x - SITES[this.proj.site].x, p.z - SITES[this.proj.site].z) < 45) { const s = SITES[this.proj.site]; A.mode = 2; A.tx = s.x; A.tz = s.z; }
      else if (p.items.length) {
        let b = 1e6; A.mode = 0; const g = p.items[0];
        this.vil.forEach((v, i) => { const n = this.duel && v.own !== p.id ? null : v.stage >= 0 && v.puing <= 0 && v.needs.find((n) => n.g === g && n.got < n.qty); if (n) { const s = score(i, n); if (s < b) { b = s; A.mode = 1; A.tx = VILLAGES[i].x; A.tz = VILLAGES[i].z; } } });
        if (this.proj && this.proj.ph === 0 && this.proj.need.some((n) => n[0] === g && n[2] < n[1]) && b > 25) { const s = SITES[this.proj.site]; A.mode = 1; A.tx = s.x; A.tz = s.z; }
        if (!A.mode) { A.idle = (A.idle || 0) + 0.4; if (A.idle > 5) { p.items = []; A.idle = 0; } } else A.idle = 0;
      } else {
        const claimed = {}; for (const o of this.players.values()) if (o !== p) { if (o.items.length) claimed[o.items[0]] = (claimed[o.items[0]] || 0) + 1; else if (o.bot && o.ai.mode === 3) claimed[o.ai.g] = (claimed[o.ai.g] || 0) + 1; }
        let b = 1e6;
        this.vil.forEach((v, i) => { if (this.duel && v.own !== p.id) return; for (const n of v.needs) { const D = sumber(n.g, VILLAGES[i].x, VILLAGES[i].z, this.goods, this.reg); if (!D) continue; const s = score(i, n) + this.jauh(p, D.x, D.z) * 0.4 + ((claimed[n.g] || 0) >= n.qty - n.got ? 40 : 0); if (s < b) { b = s; A.mode = 3; A.g = n.g; A.tx = D.x; A.tz = D.z; } } });
        if (this.proj && this.proj.ph === 0 && b > 55) { const n = this.proj.need.find((n) => n[2] + (claimed[n[0]] || 0) < n[1]); if (n) { A.mode = 3; A.g = n[0]; A.tx = DEPOTS[A.g].x; A.tz = DEPOTS[A.g].z; } }
      }
      if (A.mode) { const tr = regOf(A.tx, A.tz); if (tr !== rg) { const h = HALTE[rg]; if (hyp(p.x - h.x, p.z - h.z) < 3.5) { this.hop(p.id, tr); } else { A.tx = h.x; A.tz = h.z; if (A.mode === 3) A.mode = 5; } } }
      const moved = hyp(p.x - A.lx, p.z - A.lz); A.lx = p.x; A.lz = p.z;
      if (A.mode && moved < 0.5 && !A.hold && hyp(A.tx - p.x, A.tz - p.z) > 3) { A.jit = (this.r() < 0.5 ? -1 : 1) * 1.3; A.jitT = 0.7; }
    }
    const bt = this.batu.find((b) => hyp(p.x - b[1], p.z - b[2]) < 3.4); if (bt) { const l = hyp(p.x - bt[1], p.z - bt[2]) || 1; p.mx = (p.x - bt[1]) / l; p.mz = (p.z - bt[2]) / l; return; }
    if (blast && r < 36) { const l = r || 1; p.mx = p.x / l; p.mz = p.z / l; return; }
    if (blast && A.mode === 3) { p.mx = p.mz = 0; return; }
    if (!A.mode) { p.mx = p.mz = 0; return; }
    let dx = A.tx - p.x, dz = A.tz - p.z; const d = hyp(dx, dz) || 1;
    if (d < (A.mode === 6 ? 2.6 : A.mode === 2 ? 1.5 + (p.id % 3) : 0.8)) { p.mx = p.mz = 0; if (A.mode === 6 && p.actCd <= 0) p.wantAct = true; return; }
    dx /= d; dz /= d;
    // memutari lubang tambang
    if (r < 19.5) { const ux = p.x / r, uz = p.z / r, inw = dx * ux + dz * uz; if (inw < -0.15) { const side = Math.sign(ux * dz - uz * dx) || 1; dx = -uz * side + ux * 0.35; dz = ux * side + uz * 0.35; } }
    // tengok kanan-kiri sebelum menyeberang jalan hauling
    A.hold = false;
    const rn = hyp(p.x + dx * 2.2, p.z + dz * 2.2), band = ROAD_HALF + 0.4;
    if (Math.abs(r - R_ROAD) > band - 0.6 && Math.abs(rn - R_ROAD) < band) {
      const a = Math.atan2(p.z, p.x);
      for (const k of this.trucks) { const g = angDiff(a, k.a) * R_ROAD; if (k.v > 1 && g > -4 && g < k.v * 1.1 + 4) { A.hold = true; break; } }
      if (A.hold) { p.mx = p.mz = 0; return; }
    }
    if (A.jitT > 0) { A.jitT -= dt; const c = Math.cos(A.jit), s = Math.sin(A.jit), x = dx * c - dz * s; dz = dx * s + dz * c; dx = x; }
    p.mx = dx * A.sk; p.mz = dz * A.sk;
  }

  jauh(p, x, z) { const a = regOf(p.x, p.z), b = regOf(x, z); return a === b ? hyp(p.x - x, p.z - z) : hyp(p.x - HALTE[a].x, p.z - HALTE[a].z) + hyp(x - HALTE[b].x, z - HALTE[b].z) + 4; }
  botAlam(p, rg) {
    if (this.duel) return null; if (p.items.includes(WARGA)) return [HALTE[rg].x, HALTE[rg].z];
    const ts = this.evs.find((e) => e.k === 'tsunami' && e.reg === rg && e.ph < 2); if (ts) return [BUKIT[rg].x + (p.id % 5) - 2, BUKIT[rg].z + (p.id % 3) - 1];
    if (p.items.length) return null; const dekat = (l, x, z) => { let b = null, m = 70; for (const o of l) { const d = this.jauh(p, o[x], o[z]) + ((o.id ?? o[0]) % 7 === p.id % 7 ? -8 : 0); if (d < m) { m = d; b = o; } } return b; };
    const k = dekat(this.items.filter((i) => i.g === WARGA && i.keep), 'x', 'z'); if (k && p.id % 3 !== 0) return [k.x, k.z];
    const a = this.api.length && p.id % 4 !== 0 ? dekat(this.api, 1, 2) : null; if (a) return [a[1], a[2], 6];
    for (const v of VILLAGES) if (this.vil[v.i].puing > 0 && (v.reg === rg || p.id % 2)) return [v.x + (p.id % 3) - 1, v.z, 6];
    return null;
  }

  // ---------- laporan triwulan ----------
  awards() {
    const P = [...this.players.values()].filter((p) => !p.bot), out = [];
    const top = (key, judul, sat, min = 1) => { let b = null; for (const p of P) if (p.qs[key] >= min && (!b || p.qs[key] > b.qs[key])) b = p; if (b) out.push([judul, b.name, Math.round(b.qs[key]) + ' ' + sat]); };
    top('skor', 'Comdev Triwulan Ini', 'poin'); top('antar', 'Kurir Tercepat', 'antaran'); top('estafet', 'Raja Estafet', 'operan'); top('sapi', 'Pawang Sapi', 'sapi');
    top('selamat', 'Penyelamat Warga', 'warga'); top('padam', 'Jagoan Pemadam', 'api'); top('jebak', 'Raja Iseng', 'korban'); top('debu', 'Penakluk Debu', 'awan debu'); top('tabrak', 'Langganan Klinik', 'kali jatuh'); top('jarak', 'Kaki Kawat', 'meter', 200);
    return out.slice(0, 6);
  }
  standings(n = 8) { if (this.duel) return this.urutan().slice(0, n).map(([p, s]) => [p.id, p.name, s]); return [...this.players.values()].sort((a, b) => b.score - a.score).slice(0, n).map((p) => [p.id, p.name, p.score]); }
  settle() {
    for (const v of this.vil) v.needs = [];
    this.evs = []; this.cows = []; this.dust = []; this.wt = []; this.items = []; this.api = []; this.batu = []; this.env.fl = []; this.npc = this.npc.filter((n) => n.k !== K.bola && n.k !== K.puting);
    for (const v of this.vil) v.puing = 0;
    for (const p of this.players.values()) { p.veh = 0; p.items = []; p.vote = -1; if (p.st > 1) { p.st = 0; p.safe = 0; } }
    this.env.rain = false;
  }
  endQuarter() {
    if (this.duel) { if (this.q >= DUEL_Q) { this.menang('duel'); return; } this.settle(); this.rep = { q: this.q, antar: this.done, gagal: this.fail, trust: 0, aw: this.awards(), top: this.standings(), opt: [], cnt: [0, 0, 0], proper: null }; this.ph = 'laporan'; this.tEnd = this.t + 8; this.ev.push(['fase', 'laporan', this.q]); return; }
    if (this.q >= MASA) { this.menang('masa'); return; }
    this.trustLog.push(this.trust);
    const total = this.done + this.fail, rep = { q: this.q, antar: this.done, gagal: this.fail, trust: Math.round(this.trust), aw: this.awards(), top: this.standings(), opt: [], cnt: [0, 0, 0], proper: null };
    if (this.q % 4 === 0) {
      const l = this.trustLog.slice(-4), avg = l.reduce((a, b) => a + b, 0) / l.length, ratio = this.yDone / Math.max(1, this.yDone + this.yFail);
      const val = Math.round(avg * 0.5 + ratio * 50); rep.proper = [PROPER.findIndex((p) => val >= p.min), val, this.q / 4];
      this.yDone = this.yFail = 0; if (rep.proper[0] <= 1) this.trust = Math.min(100, this.trust + 10);
    }
    const pool = UPGRADES.map((u, i) => i).filter((i) => this.up[i] < UPGRADES[i].max && !(UPGRADES[i].key === 'dana' && this.trust > 70)).sort(() => this.r() - 0.5);
    if (this.trust < 35 && !pool.slice(0, 3).includes(UP.dana)) { pool.splice(pool.indexOf(UP.dana), 1); pool.unshift(UP.dana); }
    rep.opt = pool.slice(0, 3);
    this.settle(); this.rep = rep; this.ph = 'laporan'; this.tEnd = this.t + DUR_LAPORAN;
    this.ev.push(['fase', 'laporan', this.q, total]);
  }
  countVotes() { const c = [0, 0, 0]; for (const p of this.players.values()) if (!p.bot && p.vote >= 0) c[p.vote]++; return c; }
  applyVote() {
    const c = this.countVotes(), m = Math.max(...c), k = c.map((n, i) => i).filter((i) => c[i] === m && i < this.rep.opt.length), u = this.rep.opt[k[(this.r() * k.length) | 0]];
    if (u == null) return;
    this.up[u]++; if (UPGRADES[u].key === 'dana') this.trust = clamp(this.trust + 25, 0, 100);
    if (UPGRADES[u].key === 'relawan') this.balanceBots();
    this.ev.push(['upgrade', u, this.up[u]]);
  }
  menang(cara) { if (!this.duel) { this.addTrust(0); for (const p of this.players.values()) this.award(p, cara === 'bahagia' ? 600 : 400); } this.gameOver(cara); }
  gameOver(cara) {
    const rec = !this.duel && (this.q > this.best.q || (this.q === this.best.q && this.team > this.best.skor)), U = this.duel ? this.urutan() : null;
    if (rec) this.best = { q: this.q, skor: this.team };
    this.rep = { tamat: 1, cara: cara || 'kalah', wil: this.reg + 1, hd: [...this.players.values()].filter((p) => !p.bot).map((p) => [p.id, hadiah(p.score, { cara, q: this.q, posisi: U ? U.findIndex((u) => u[0] === p) : -1, n: this.players.size })]), q: this.q, team: this.team, rec: rec ? 1 : 0, best: this.best, top: this.standings(), aw: this.awards(), desa: this.vil.reduce((a, v) => a + v.star, 0), bangun: Object.keys(this.built).length };
    this.settle(); this.ph = 'tamat'; this.tEnd = this.t + DUR_TAMAT; this.ev.push(['fase', 'tamat', this.q]); if (this.onOver) this.onOver(this.rep);
  }

  // ---------- keadaan untuk dikirim ----------
  fast() {
    const R = Math.round, P = [];
    for (const p of this.players.values()) P.push([p.id, R(p.x * 50), R(p.z * 50), R(p.dir * 100), p.st || (p.veh ? 2 : p.dash > 0 ? 3 : 0), p.items.map((g) => g.toString(36)).join(''), p.score, p.seq, R(p.vx * 20), R(p.vz * 20), Math.min(99, R((this.t - p.seqT) / TICK)), (p.fx.cepat ? 1 : 0) | (p.fx.lambat ? 2 : 0) | (p.fx.balik ? 4 : 0) | (p.tameng ? 8 : 0), ...(this.duel ? [R(p.trust), Math.floor(p.koin), p.st > 3 ? Math.ceil(p.stT) : 0] : [])]);
    const o = { t: +this.t.toFixed(2), tr: R(this.trust * 10), ts: this.team, p: P, k: this.trucks.map((k) => [k.id, R(k.a * 1000), R(k.v * 10)]) };
    if (this.items.length) o.i = this.items.map((i) => [i.id, i.g, R(i.x * 50), R(i.z * 50), R(i.y * 50)]);
    if (this.cows.length) o.c = this.cows.map((c) => [c.id, R(c.x * 50), R(c.z * 50), R(c.dir * 100), c.in]);
    if (this.npc.length) o.n = this.npc.map((n) => [n.id, n.k, R(n.x * 50), R(n.z * 50), R(n.dir * 100), (n.takut > 0 ? 1 : 0) | (n.g >= 0 ? 2 : 0), n.o || 0]);
    return o;
  }
  slow() {
    const f = (n) => +n.toFixed(1);
    return {
      ro: [...this.players.values()].map((p) => [p.id, p.name, p.color, p.look, p.bot ? 1 : 0]),
      me: [this.q, this.ph, f(this.tEnd), this.goods, this.cap(), this.best.q, this.best.skor, this.duel ? 1 : 0, this.reg, this.fokus, this.demoN],
      vi: this.vil.map((v) => (v.stage < 0 ? 0 : [v.stage, Math.round(100 * v.prog / (this.duel ? 2 + v.stage : this.stageNeed(v.stage))), v.star, v.trees, v.needs.map((n) => [n.id, n.g, n.qty, n.got, f(n.tEnd), f(n.T), n.tamu ? 1 : 0]), Math.round(v.izin * 10), v.puing, v.own, v.ternak])),
      ap: this.api, bb: this.batu, jb: this.jb.map((j) => j.slice(0, 6)), dm: this.demo ? this.demo.map((d) => [d[0], d[1], Math.round(d[2])]) : 0, hp: this.duel ? 0 : [Math.round(this.hapT), ...this.bahagia()],
      up: this.up,
      es: this.evs.map((e) => (e.k === 'rembuk' ? { k: e.k, e: f(e.tEnd), T: f(e.T), v: e.v, x: f(e.x), z: f(e.z), ph: e.ph, need: e.need, n: e.n, qi: e.qi, ord: e.ord, cnt: e.cnt } : { k: e.k, e: f(e.tEnd), T: f(e.T), v: e.v, r: e.reg, ph: e.ph, tO: e.tO && f(e.tO), dO: e.dO, n: ['banjir', 'tsunami', 'gempa'].includes(e.k) ? this.sisaKorban(e.reg) : undefined })),
      du: this.dust, wt: this.wt.map((w) => [f(w.x), f(w.z)]),
      pj: this.proj ? { s: this.proj.site, ph: this.proj.ph, need: this.proj.need, w: Math.round(100 * this.proj.work / this.proj.max), n: this.proj.n || 0 } : 0,
      bt: this.built,
      rp: this.rep ? { ...this.rep, cnt: this.ph === 'laporan' ? this.countVotes() : 0, dirty: undefined } : 0,
    };
  }
}

for (const M of [Bencana, Duel]) for (const k of Object.keys(M)) Sim.prototype[k] = M[k];

// Pesan dari pemain ke simulasi, sama untuk server, main sendiri, dan tuan rumah online.
export function terima(sim, id, m) {
  if (m.t === 'i') sim.input(id, m); else if (m.t === 'e') sim.emote(id, m.k); else if (m.t === 'v') sim.choose(id, m.k); else if (m.t === 'h') sim.hop(id, m.k); else if (m.t === 'b') sim.beli(id, m.k); else if (m.t === 'k') sim.ganti(id, m.k);
}
// Simpan dan pulihkan seluruh permainan, dipakai saat tuan rumah online berganti.
const LEWAT = new Set(['players', 'r', 'opt', 'onOver', 'ev']);
export function simpanSim(s) { const o = {}; for (const k of Object.keys(s)) if (!LEWAT.has(k)) o[k] = s[k]; return JSON.stringify({ o, P: [...s.players.values()], opt: s.opt }); }
export function muatSim(teks) { const d = JSON.parse(teks), s = new Sim({ ...d.opt, minCrew: 0, botExtra: 0 }); Object.assign(s, d.o); s.opt = d.opt; s.ev = []; s.players = new Map(d.P.map((p) => [p.id, p])); return s; }

// Pembungkus: hanya kirim bagian yang berubah.
export class Differ {
  constructor(sim) { this.sim = sim; this.last = {}; }
  // hasil: potongan JSON tanpa kurung tutup luar, siap disiarkan ke semua pemain
  delta() {
    const s = this.sim.slow(), o = this.sim.fast(); let any = false; const sl = {};
    for (const k in s) { const j = JSON.stringify(s[k]); if (j !== this.last[k]) { this.last[k] = j; sl[k] = s[k]; any = true; } }
    if (any) o.s = sl;
    if (this.sim.ev.length) { o.ev = this.sim.ev; this.sim.ev = []; }
    return o;
  }
  full() { const o = this.sim.fast(); o.s = this.sim.slow(); return o; }
}
