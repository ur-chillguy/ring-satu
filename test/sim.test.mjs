// Uji aturan main. Keseimbangan ada di balance.mjs.
import assert from 'node:assert/strict';
import { Sim, Differ } from '../public/shared/sim.js';
import { VILLAGES, DEPOTS, SITES, PEN, hyp, REG, HALTE, BUKIT, regOf } from '../public/shared/world.js';
import { GOODS, REMBUK, WILAYAH, TOKO, WARGA, ES, MASA, T_BAHAGIA } from '../public/shared/config.js';

let n = 0; const t = (name, f) => { f(); n++; console.log('  ok', name); };
const run = (s, sec) => { for (let i = 0; i < sec * 20; i++) s.tick(); };
const mk = (o = {}) => { const s = new Sim({ seed: 7, minCrew: 0, ...o }); return s; };
const put = (p, x, z) => { p.x = x; p.z = z; p.vx = p.vz = 0; };

console.log('Aturan main');
t('ambil di depo lalu antar ke desa', () => {
  const s = mk(), p = s.addPlayer({ name: 'A' }); s.plan = [];
  s.vil.forEach((v) => (v.needs = [])); const v = s.vil[0]; v.needs.push({ id: 1, g: 0, qty: 1, got: 0, T: 30, tEnd: s.t + 30 });
  put(p, DEPOTS[0].x, DEPOTS[0].z); s.tick(); assert.deepEqual(p.items, [0]);
  put(p, VILLAGES[0].x, VILLAGES[0].z); s.tick(); assert.equal(p.items.length, 0); assert.ok(p.score > 10); assert.equal(s.done, 1);
});
t('lemparan bisa ditangkap teman', () => {
  const s = mk(), a = s.addPlayer({ name: 'A' }), b = s.addPlayer({ name: 'B' }); s.plan = [];
  put(a, 40, 0); put(b, 40, 10); a.dir = 0; a.items = [1]; s.input(a.id, { x: 0, z: 0, a: 1, d: 0, s: 1 });
  run(s, 1.5); assert.deepEqual(b.items, [1]); assert.equal(a.qs.estafet, 1);
});
t('lempar langsung ke desa dihitung', () => {
  const s = mk(), a = s.addPlayer({ name: 'A' }); s.plan = []; const V = VILLAGES[0];
  s.vil[0].needs = [{ id: 1, g: 2, qty: 1, got: 0, T: 30, tEnd: s.t + 30 }];
  put(a, V.x, V.z - 12); a.dir = 0; a.items = [2]; s.input(a.id, { x: 0, z: 0, a: 1, d: 0, s: 1 }); run(s, 1.5); assert.equal(s.done, 1); assert.equal(s.vil[0].trees, 1);
});
t('dump truck menjatuhkan pemain dan barangnya', () => {
  const s = mk(), a = s.addPlayer({ name: 'A' }); s.plan = []; run(s, 3); const k = s.trucks[0], q = k.a + 0.15;
  put(a, Math.cos(q) * 31, Math.sin(q) * 31); a.items = [0]; a.safe = 0; run(s, 0.4); assert.equal(a.st, 1); assert.equal(a.items.length, 0); run(s, 2.5); assert.equal(a.st, 0);
});
t('sapi digiring masuk kandang', () => {
  const s = mk(), a = s.addPlayer({ name: 'A' }); s.plan = []; s.startEvent('sapi'); s.cows.length = 1; const c = s.cows[0]; c.x = PEN.x - 9; c.z = PEN.z; let k = 0;
  for (let i = 0; i < 400 && s.cows.length; i++) { put(a, c.x - 3, c.z + (c.z - PEN.z) * 0.4); s.input(a.id, { x: 0, z: 0, a: ++k, d: 0, s: i }); s.tick(); }
  assert.ok(a.qs.sapi === 1);
});
t('truk air membersihkan debu', () => {
  const s = mk(), a = s.addPlayer({ name: 'A' }); s.plan = []; s.startEvent('debu'); const w = s.wt[0]; put(a, w.x, w.z); s.tick(); assert.equal(a.veh, 1);
  for (let i = 0; i < 60 && s.dust.length; i++) { put(a, s.dust[0][1], s.dust[0][2]); s.tick(); } assert.equal(s.dust.length, 0); s.tick(); assert.equal(a.veh, 0);
});
t('peledakan melempar yang masih di dalam lingkaran', () => {
  const s = mk(), a = s.addPlayer({ name: 'A' }), b = s.addPlayer({ name: 'B' }); s.plan = []; s.startEvent('blast'); put(a, 20, 0); put(b, 0, 40); run(s, 9.9); put(a, 20, 0); a.safe = 0; run(s, 0.3); assert.equal(a.st, 1); assert.equal(b.st, 0);
});
t('musyawarah: jawaban tepat menaikkan kepercayaan', () => {
  const s = mk(), a = s.addPlayer({ name: 'A' }); s.plan = []; s.startEvent('rembuk'); s.trust = 50; const e = s.evs[0]; put(a, e.x, e.z); s.tick(); assert.equal(e.ph, 1);
  s.choose(a.id, e.ord.indexOf(0)); for (let i = 0; i < 60; i++) { put(a, e.x, e.z); s.tick(); } assert.equal(s.evs.length, 0); assert.ok(s.trust > 55);
});
t('proyek gotong royong selesai dan jembatan terpasang', () => {
  const s = mk(), a = s.addPlayer({ name: 'A' }); s.plan = []; s.q = 4; s.goods = 6; s.built = { 0: 1 }; s.startProject(); assert.equal(s.proj.type, 0); const S = SITES[s.proj.site];
  for (let i = 0; i < 400 && s.proj; i++) { put(a, S.x, S.z); if (s.proj.ph === 0) a.items = [s.proj.need.find((n) => n[2] < n[1])[0]]; s.tick(); } assert.ok(s.built[S.i]); assert.ok(s.env.bridges.includes(S.z));
});
t('siklus triwulan, voting, dan PROPER', () => {
  const s = mk(), a = s.addPlayer({ name: 'A' }); let seen = null;
  for (let q = 1; q <= 4; q++) { while (s.ph === 'kerja') { s.trust = 80; s.tick(); } assert.equal(s.ph, 'laporan'); if (s.rep.proper) seen = s.rep.proper; const up = s.rep.opt[1]; const b4 = s.up[up]; s.choose(a.id, 1); while (s.ph === 'laporan') s.tick(); assert.equal(s.up[up], b4 + 1); }
  assert.ok(seen); assert.equal(s.q, 5);
});
t('kepercayaan habis: demo, reda sekali, demo kedua jadi rusuh lalu tamat', () => {
  const s = mk(), a = s.addPlayer({ name: 'A' }); s.plan = []; run(s, 5); s.trust = 0; s.tick(); assert.equal(s.ph, 'demo');
  for (let i = 0; i < 44 * 20 && s.ph === 'demo'; i++) { const d = s.demo.find((d) => d[2] < 100) || s.demo[0]; put(a, d[0], d[1]); a.st = 0; s.input(a.id, { x: 0, z: 0, a: i, d: 0, s: i }); s.tick(); }
  assert.equal(s.ph, 'kerja'); assert.ok(s.trust > 30); s.trust = 0; s.tick(); assert.equal(s.ph, 'rusuh'); const x = a.x; s.input(a.id, { x: 1, z: 0, a: 1, d: 1, s: 1 }); run(s, 59); assert.equal(s.ph, 'rusuh'); run(s, 1.2); assert.equal(s.ph, 'tamat'); assert.equal(s.rep.cara, 'kalah'); assert.ok(s.rep.hd[0][1] > 0); run(s, 19); assert.equal(s.q, 1); assert.equal(s.ph, 'kerja');
});
t('demo pertama yang gagal langsung rusuh', () => { const s = mk(); s.addPlayer({ name: 'A' }); s.plan = []; s.trust = 0; s.tick(); run(s, 45.2); assert.equal(s.ph, 'rusuh'); });
t('tiap 4 triwulan wilayah baru terbuka dan peta melebar', () => {
  const s = mk(); s.addPlayer({ name: 'A' }); for (let q = 1; q <= 21; q++) { assert.equal(s.reg, Math.min(5, Math.floor((q - 1) / 4))); assert.equal(s.vil.filter((v, i) => VILLAGES[i].reg && v.stage >= 0).length, s.reg * 3); s.tEnd = s.t; s.trust = 80; s.hapT = 0; s.endQuarter(); s.ph === 'laporan' && (s.tEnd = s.t); s.tick(); }
});
t('masa tambang habis: menang', () => { const s = mk(); s.addPlayer({ name: 'A' }); s.q = MASA; s.plan = []; s.trust = 60; s.endQuarter(); assert.equal(s.rep.cara, 'masa'); });
t('semua desa bahagia: wilayah berikut dibuka, di wilayah terakhir menang', () => {
  const s = mk(); s.addPlayer({ name: 'A' }); s.plan = []; const b = () => { for (const v of s.vil) if (v.stage >= 0) v.stage = 3; s.trust = 90; s.hapT = T_BAHAGIA - 0.01; s.debt = 0; s.tick(); };
  for (let i = 1; i <= 5; i++) { b(); assert.equal(s.reg, i); } b(); assert.equal(s.rep?.cara, 'bahagia');
});
t('semua bencana berjalan sampai selesai di tiap wilayahnya', () => {
  for (let r = 0; r < WILAYAH.length; r++) for (const k of WILAYAH[r].bencana) { const s = mk(); const a = s.addPlayer({ name: 'A' }); s.plan = []; while (s.reg < r) s.bukaWilayah(); s.q = 9; s.fokus = [r]; s.plan = []; put(a, HALTE[r].x + 3, HALTE[r].z); s.startEvent(k, r); assert.equal(s.evs.length, 1, k); assert.equal(s.evs[0].reg, r); for (let i = 0; i < 50 * 20 && s.evs.length; i++) { s.trust = 80; s.tEnd = s.t + 99; s.tick(); assert.ok(Number.isFinite(a.x + a.z)); } assert.equal(s.evs.length, 0, k); assert.equal(s.env.fl.length, 0); assert.equal(s.api.length, 0); }
});
t('warga terjebak digendong ke halte', () => { const s = mk(), a = s.addPlayer({ name: 'A' }); s.plan = []; s.startEvent('banjir', 0); for (let i = 0; i < 200 && s.evs.length; i++) { const k = s.items.find((x) => x.g === WARGA); if (a.items.length) put(a, HALTE[0].x, HALTE[0].z); else if (k) put(a, k.x, k.z); a.pickT = 0; a.st = 0; s.tick(); } assert.equal(s.evs.length, 0); assert.ok(a.qs.selamat >= 2); });
t('bukit evakuasi aman dari ombak tsunami', () => { const s = mk(), a = s.addPlayer({ name: 'A' }), b = s.addPlayer({ name: 'B' }); s.plan = []; s.bukaWilayah(); s.fokus = [1]; s.startEvent('tsunami', 1); s.npc = []; let kena = 0; for (let i = 0; i < 20 * 20; i++) { put(a, BUKIT[1].x, BUKIT[1].z); if (!b.st) { put(b, REG[1].x + 14, REG[1].z + 20); b.safe = 0; } s.tick(); assert.equal(a.st, 0); kena ||= b.st; } assert.equal(kena, 1); });
t('api padam dengan aksi', () => { const s = mk(), a = s.addPlayer({ name: 'A' }); s.plan = []; for (let i = 0; i < 2; i++) s.bukaWilayah(); s.fokus = [2]; s.npc = []; s.startEvent('karhutla', 2); s.npc = []; for (let i = 0; i < 700 && s.evs.length; i++) { const f = s.api[0]; if (f) put(a, f[1] + 2.5, f[2]); a.st = 0; s.input(a.id, { x: 0, z: 0, a: i, d: 0, s: i }); s.tick(); } assert.equal(s.evs.length, 0); assert.ok(a.qs.padam >= 3); });
t('pedalaman: harus permisi dulu', () => { const s = mk(), a = s.addPlayer({ name: 'A' }); s.plan = []; s.bukaWilayah(); s.bukaWilayah(); s.fokus = [2]; s.isiWilayah(); s.npc = []; const V = VILLAGES.find((v) => v.reg === 2), v = s.vil[V.i]; v.needs = [{ id: 1, g: 0, qty: 1, got: 0, T: 60, tEnd: s.t + 60 }]; a.items = [0]; put(a, V.x, V.z); s.tick(); assert.equal(a.items.length, 1); for (let i = 0; i < 60; i++) { put(a, V.x, V.z); s.tick(); } assert.equal(a.items.length, 0); });
t('es balok meleleh kalau kelamaan', () => { const s = mk(), a = s.addPlayer({ name: 'A' }); s.plan = []; a.items = [ES]; put(a, 60, 0); for (const v of s.vil) v.needs = []; s.debt = -99; run(s, 25); assert.equal(a.items.includes(ES), false); });
t('halte memindahkan pemain hanya ke wilayah yang terbuka', () => { const s = mk(), a = s.addPlayer({ name: 'A' }); s.plan = []; put(a, HALTE[0].x, HALTE[0].z); s.hop(a.id, 1); assert.equal(regOf(a.x, a.z), 0); s.bukaWilayah(); s.hop(a.id, 1); assert.equal(regOf(a.x, a.z), 1); });
console.log('Duel');
const dl = (n) => { const s = new Sim({ seed: 5, minCrew: 0, mode: 'duel' }), P = []; for (let i = 0; i < n; i++) P.push(s.addPlayer({ name: 'D' + i })); s.plan = []; return [s, ...P]; };
t('tiap pemain punya desa sendiri, maksimal 3', () => { const [s, a, b] = dl(2); assert.equal(s.desaku(a.id).length, 1); assert.notEqual(s.desaku(a.id)[0], s.desaku(b.id)[0]); for (let q = 1; q < 5; q++) { a.trust = b.trust = 90; s.endQuarter(); s.tEnd = s.t; s.tick(); assert.equal(s.q, q + 1); assert.ok(s.desaku(a.id).length <= 3); } assert.equal(s.desaku(a.id).length, 3); s.endQuarter(); assert.equal(s.ph, 'tamat'); assert.equal(s.rep.cara, 'duel'); });
t('18 pemain duel masih kebagian desa', () => { const [s, ...P] = dl(18); assert.ok(P.every((p) => s.desaku(p.id).length === 1)); });
t('lubang menahan 30 detik, polisi memborgol 60 detik', () => {
  const [s, a, b] = dl(2); a.koin = b.koin = 500; const beli = (k) => s.beli(a.id, TOKO.findIndex((t) => t.key === k)); put(a, 60, 20); a.dir = 0; beli('lubang'); const j = s.jb[0]; assert.ok(j); put(a, 40, 40); b.safe = 0; put(b, j[2], j[3]); s.tick(); assert.equal(b.st, 6); assert.ok(b.stT > 29); run(s, 28); assert.equal(b.st, 6); run(s, 3); assert.equal(b.st, 0);
  const V = VILLAGES[s.desaku(a.id)[0]]; put(a, V.x, V.z); s.t += 1; beli('polisi'); assert.equal(s.npc.length, 1); for (let i = 0; i < 100 && b.st !== 5; i++) { if (!b.st) { b.safe = 0; put(b, V.x + 6, V.z); } s.tick(); } assert.equal(b.st, 5); assert.ok(b.stT > 57);
});
t('semua barang toko duel bisa dibeli tanpa galat', () => { const [s, a, b] = dl(2); for (let k = 0; k < TOKO.length; k++) { a.koin = 500; a.tameng = 0; a.st = 0; put(b, a.x + 4, a.z); s.addNeed(s.desaku(a.id)[0], 1); s.beli(a.id, k); assert.ok(a.koin < 500, TOKO[k].key); run(s, 1); } run(s, 30); });
t('buaya memakan ternak lawan', () => { const [s, a, b] = dl(2); a.koin = 99; put(a, 60, 0); s.beli(a.id, 5); const i = s.desaku(b.id)[0]; put(b, 0, 50); run(s, 30); assert.ok(s.vil[i].ternak < 4); });
t('bot mengisi dan mundur saat manusia masuk', () => { const s = new Sim({ seed: 1 }); const ids = [1, 2, 3, 4].map((i) => s.addPlayer({ name: 'P' + i }).id); assert.equal([...s.players.values()].filter((p) => p.bot).length, 0); s.removePlayer(ids[0]); s.removePlayer(ids[1]); assert.equal([...s.players.values()].filter((p) => p.bot).length, 1); });
t('input ngawur tidak merusak simulasi', () => { const s = mk(), a = s.addPlayer({ name: '<b>x', color: 999, hat: -4 }); for (const m of [{}, { x: 'NaN', z: null }, { x: 1e99, z: -1e99, d: 'a', a: {}, s: -5 }]) { s.input(a.id, m); s.tick(); } s.choose(a.id, 99); s.emote(a.id, 99); assert.ok(Number.isFinite(a.x) && hyp(a.x, a.z) < 200); });
t('konten lengkap', () => { assert.equal(GOODS.length, 14); assert.equal(TOKO.length, 14); for (const q of REMBUK) assert.equal(q.o.length, 3); });
t('paket jaringan ringkas', () => { const s = mk(); for (let i = 0; i < 30; i++) s.addPlayer({ name: 'Pemain ' + i }); const d = new Differ(s); d.delta(); run(s, 5); const f = JSON.stringify(d.delta()).length; let tot = 0; for (let i = 0; i < 100; i++) { s.tick(); s.tick(); tot += JSON.stringify(d.delta()).length; } console.log('     rata-rata', (tot / 100 | 0), 'byte per kiriman untuk 30 pemain'); assert.ok(tot / 100 < 4000); });

console.log(n + ' tes lolos');
