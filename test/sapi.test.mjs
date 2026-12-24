// Seberapa sulit menggiring sapi kalau pemain mengikuti panah? Satu orang, tanpa bantuan bot.
import { Sim } from '../public/shared/sim.js';
import { PEN, hyp } from '../public/shared/world.js';
let ok = 0, tot = 0, clean = 0; const N = 40;
for (let k = 0; k < N; k++) {
  const s = new Sim({ seed: 100 + k, minCrew: 0 }); const p = s.addPlayer({ name: 'A' }); s.plan = []; s.startEvent('sapi'); const n = s.cows.length; let seq = 0, cd = 0; p.x = PEN.x; p.z = PEN.z; let inn = 0;
  for (let t = 0; t < 55 && s.evs.length; t += 0.05) {
    inn = Math.max(inn, s.cows.filter((c) => c.in).length); const c = s.cows.filter((c) => !c.in).sort((a, b) => hyp(a.x - p.x, a.z - p.z) - hyp(b.x - p.x, b.z - p.z))[0]; if (!c) break;
    const d = hyp(c.x - PEN.x, c.z - PEN.z) || 1, bx = c.x + (c.x - PEN.x) / d * 3.5, bz = c.z + (c.z - PEN.z) / d * 3.5, siap = hyp(p.x - PEN.x, p.z - PEN.z) > d + 1.5 && hyp(c.x - p.x, c.z - p.z) < 7;
    const gx = siap ? c.x : bx, gz = siap ? c.z : bz, l = hyp(gx - p.x, gz - p.z) || 1; cd -= 0.05; const a = siap && cd <= 0 ? 1 : 0; if (a) cd = 0.7;
    s.input(p.id, { x: (gx - p.x) / l, z: (gz - p.z) / l, a, d: 0, s: ++seq }); s.tick(); s.ev = [];
  }
  ok += inn; tot += n; clean += inn === n;
}
console.log(`sapi masuk kandang ${ok}/${tot}, beres semua ${clean}/${N} ronde (1 pemain, tanpa bot)`);
