// Prediksi gerak di klien harus menempel ke posisi server walau ada jeda jaringan.
import { Sim, Differ } from '../public/shared/sim.js'; import { State } from '../public/js/state.js'; import { hyp } from '../public/shared/world.js';
for (const lag of [0.01, 0.06, 0.15]) {
  const s = new Sim({ seed: 3, minCrew: 0 }), p = s.addPlayer({ name: 'A' }); s.plan = []; const d = new Differ(s), st = new State(); st.me = p.id; const up = [], dn = [[0, JSON.stringify(d.full())]]; p.x = 0; p.z = 60;
  let now = 0, seq = 0, nextI = 0, nextT = 0, n = 0, worst = 0, sum = 0, c = 0, jump = 0, lx = 0, lz = 0; let mx = 1, mz = 0, dn2 = 0;
  while (now < 20) { now += 1 / 60; if ((now * 60 | 0) % 50 === 0) { const a = Math.sin(now * 3) * 6; mx = Math.cos(a); mz = Math.sin(a); if (st.dash()) dn2++; }
    if (now >= nextI) { nextI += 0.05; st.sent(++seq, now); up.push([now + lag, { x: mx, z: mz, d: dn2, a: 0, s: seq }]); }
    while (up.length && up[0][0] <= now) s.input(p.id, up.shift()[1]);
    while (now >= nextT) { nextT += 0.05; s.trust = 90; s.trucks = []; s.evs = []; s.plan = []; s.tick(); if (++n % 2 === 0) dn.push([now + lag, JSON.stringify(d.delta())]); }
    while (dn.length && dn[0][0] <= now) st.snap(JSON.parse(dn.shift()[1]), now);
    st.frame(1 / 60, now, mx, mz); if (st.pred && now > 2) { const e = hyp(st.pred.x - p.x, st.pred.z - p.z); worst = Math.max(worst, e); sum += e; c++; const j = hyp(st.pred.x - lx, st.pred.z - lz); jump = Math.max(jump, j); } if (st.pred) { lx = st.pred.x; lz = st.pred.z; } }
  console.log(`jeda ${lag * 1000} ms: selisih rata-rata ${(sum / c).toFixed(2)} m, terburuk ${worst.toFixed(2)} m, lompatan terbesar per frame ${jump.toFixed(2)} m`); if (jump > 1.2 || sum / c > 2.4) process.exitCode = 1;
}
