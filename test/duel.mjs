// Duel antar bot sampai selesai: memastikan tidak ada galat, desa terbagi, dan ekonomi jalan.
import { Sim } from '../public/shared/sim.js'; import { TOKO } from '../public/shared/config.js';
for (const n of [2, 6, 18]) {
  const s = new Sim({ seed: 9 + n, mode: 'duel', minCrew: 0, botExtra: n }); s.balanceBots(); let end = null, fail = 0; const beli = {}, demo = [0], kena = {}; s.onOver = (r) => (end = r); const t0 = performance.now(); let k = 0;
  while (!end && k < 20 * 900) { s.tick(); k++; for (const e of s.ev) { if (e[0] === 'beli') beli[TOKO[e[2]].key] = (beli[TOKO[e[2]].key] || 0) + 1; if (e[0] === 'demoDuel') demo[0]++; if (['kena', 'borgol', 'maling', 'mangsa', 'gigit', 'senggol', 'gagal', 'antar'].includes(e[0])) kena[e[0]] = (kena[e[0]] || 0) + 1; if (e[0] === 'gagal') fail++; } s.ev = []; if (s.ph === 'kerja') for (const p of s.players.values()) if (s.desaku(p.id).length > 3) throw new Error('desa kelebihan'); }
  if (!end) throw new Error('duel tidak selesai'); console.log(`${n} pemain: ${(k / 20).toFixed(0)} detik main, ${(k / (performance.now() - t0)).toFixed(0)} tick/ms | skor ${end.top.map((x) => x[2]).slice(0, 6)} | demo ${demo} |`, JSON.stringify(beli), JSON.stringify(kena));
}
