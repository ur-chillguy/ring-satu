// Laporan keseimbangan: bot dianggap setara manusia. Tiap ukuran tim jalan di proses sendiri.
import { fork } from 'node:child_process';
import { Sim } from '../public/shared/sim.js';
const MAXQ = 25, SEEDS = +(process.env.SEEDS || 4);
if (process.argv[2]) {
  const crew = +process.argv[2], qs = [], tr = [], v = [];
  for (let k = 0; k < SEEDS; k++) {
    const s = new Sim({ seed: 100 + k, minCrew: 0, botExtra: crew, botWeight: 1 }); s.balanceBots(); let end = 0; s.onOver = (r) => { end = r.q + (r.cara === 'kalah' ? '' : ' MENANG ' + r.cara); }; const l = [];
    while (!end && s.q < MAXQ) { s.tick(); if (s.ph === 'kerja' && s.tEnd - s.t < 0.05) l.push(`${s.trust | 0}(${s.done}/${s.fail})${s.demoN ? '!' : ''}`); }
    qs.push(end || MAXQ + '+'); if (!k) tr.push(l.slice(0, 24).join(' ')); v.push(s.vil.reduce((a, x) => a + x.star, 0));
  }
  console.log(`${String(crew).padStart(2)} orang | tamat di triwulan ${qs.join(', ')} | desa mandiri ${v.join(',')}\n    kepercayaan(selesai/gagal): ${tr[0]}`);
} else for (const c of [1, 3, 8, 20, 35]) fork(new URL(import.meta.url), [String(c)]);
