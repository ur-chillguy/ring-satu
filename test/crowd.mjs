// Isi room dengan pemain tiruan yang benar-benar main lewat WebSocket. Pakai: node test/crowd.mjs [jumlah] [detik] [room] [alamat]
import WebSocket from 'ws';
import { VILLAGES, DEPOTS, SITES, R_ROAD, angDiff, hyp } from '../public/shared/world.js';
const [N = 24, SEC = 120, ROOM = 'RING1', URLS = 'ws://localhost:8080'] = process.argv.slice(2);
const NM = ['Rina', 'Budi', 'Siti', 'Agus', 'Dewi', 'Joko', 'Ayu', 'Rudi', 'Nita', 'Hadi', 'Wati', 'Eko', 'Lina', 'Dodi', 'Yuni', 'Bayu', 'Mega', 'Arif', 'Tari', 'Gilang', 'Putri', 'Reza', 'Intan', 'Fajar', 'Sari', 'Ilham', 'Citra', 'Yoga', 'Maya', 'Andi'];
for (let i = 0; i < +N; i++) setTimeout(() => {
  const ws = new WebSocket(URLS); let id = 0, S = {}, seq = 0, d = 0, a = 0, last = null; ws.on('error', (e) => console.log(e.message));
  ws.on('open', () => ws.send(JSON.stringify({ t: 'join', room: ROOM, name: NM[i % 30], color: i % 10, look: '', key: 'c' + i })));
  ws.on('message', (b) => { const m = JSON.parse(b); if (m.w) { id = m.w.id; return; } if (m.s) Object.assign(S, m.s); if (m.p) last = m; });
  const iv = setInterval(() => {
    const me = last?.p.find((p) => p[0] === id); if (!me || !S.vi) return; const x = me[1] / 50, z = me[2] / 50, it = [...me[5]].map(Number); let tx = 0, tz = 40, act = false, b = 1e9; const rm = S.es.find((e) => e.k === 'rembuk'), bl = S.es.find((e) => e.k === 'blast');
    if (S.me[1] !== 'kerja') { if (Math.random() < 0.02) ws.send(JSON.stringify({ t: 'v', k: i % 3 })); }
    else if (bl && hyp(x, z) < 36) { tx = x * 3; tz = z * 3; } else if (rm && i < rm.need + 1) { tx = rm.x; tz = rm.z; if (rm.ph && Math.random() < 0.03) ws.send(JSON.stringify({ t: 'v', k: Math.random() < 0.7 ? rm.ord.indexOf(0) : 1 })); }
    else if (S.pj && S.pj.ph && i % 2) { tx = SITES[S.pj.s].x + (i % 5) - 2; tz = SITES[S.pj.s].z + (i % 3) - 1; act = Math.random() < 0.2; }
    else if (it.length) { S.vi.forEach((v, k) => { if (v && v[4].some((n) => it.includes(n[1]))) { const q = hyp(VILLAGES[k].x - x, VILLAGES[k].z - z); if (q < b) { b = q; tx = VILLAGES[k].x; tz = VILLAGES[k].z; } } }); if (S.pj && !S.pj.ph && S.pj.need.some((n) => it.includes(n[0]) && n[2] < n[1]) && b > 40) { tx = SITES[S.pj.s].x; tz = SITES[S.pj.s].z; } if (b < 13 && Math.random() < 0.05) act = true; }
    else { const L = []; S.vi.forEach((v) => v && v[4].forEach((n) => L.push(n[1]))); if (S.pj && !S.pj.ph) S.pj.need.forEach((n) => n[2] < n[1] && L.push(n[0])); if (L.length) { const g = L[(i * 7) % L.length]; tx = DEPOTS[g].x; tz = DEPOTS[g].z; } }
    let dx = tx - x, dz = tz - z; const l = hyp(dx, dz) || 1, r = hyp(x, z); dx /= l; dz /= l; if (r < 19) { const ux = x / r, uz = z / r; if (dx * ux + dz * uz < -0.15) { const s = Math.sign(ux * dz - uz * dx) || 1; dx = -uz * s + ux * 0.3; dz = ux * s + uz * 0.3; } }
    if (Math.abs(r - R_ROAD) < 5 && Math.abs(r - R_ROAD) > 3 && i % 4) for (const k of last.k) { const g = angDiff(Math.atan2(z, x), k[1] / 1000) * R_ROAD; if (g > -3 && g < 14 && k[2] > 10) dx = dz = 0; }
    if (l < 1) dx = dz = 0; if (Math.random() < 0.012) d++; if (act) a++; if (Math.random() < 0.0015) ws.send(JSON.stringify({ t: 'e', k: (Math.random() * 6) | 0 })); ws.send(JSON.stringify({ t: 'i', x: +dx.toFixed(2), z: +dz.toFixed(2), d, a, s: ++seq }));
  }, 60); setTimeout(() => { clearInterval(iv); ws.close(); }, +SEC * 1000);
}, i * 60);
