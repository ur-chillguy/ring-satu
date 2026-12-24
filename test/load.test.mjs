// Uji beban: menyalakan server sungguhan lalu memasukkan banyak pemain WebSocket sekaligus.
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const N = +(process.argv[2] || 35), SEC = +(process.argv[3] || 15), MODE = process.argv[4] || 'coop', PORT = 18000 + ((Math.random() * 2000) | 0);
const srv = spawn(process.execPath, ['server/server.js'], { env: { ...process.env, PORT, DATA_DIR: mkdtempSync(join(tmpdir(), 'ring-')) }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => srv.stdout.once('data', r));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const open = (i) => new Promise((ok) => {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}`), c = { ws, n: 0, bytes: 0, gaps: [], last: 0, rtt: [], id: 0, me: null, slow: {}, i };
  ws.on('open', () => ws.send(JSON.stringify({ t: 'join', mode: MODE, room: 'uji', name: 'Pemain ' + i, color: i % 10, key: 'k' + i })));
  ws.on('message', (b) => { const m = JSON.parse(b); if (m.w) { c.id = m.w.id; c.room = m.w.room; ok(c); return; } if (m.pong) { c.rtt.push(performance.now() - m.pong); return; } const now = performance.now(); if (c.last) c.gaps.push(now - c.last); c.last = now; c.n++; c.bytes += b.length; if (m.s) Object.assign(c.slow, m.s); c.me = m.p.find((p) => p[0] === c.id) || c.me; c.count = m.p.length; });
});
try {
  const cs = await Promise.all(Array.from({ length: N }, (_, i) => open(i)));
  let s = 0; const iv = setInterval(() => { s++; for (const c of cs) { const a = s / 25 + c.i; c.ws.send(JSON.stringify({ t: 'i', x: Math.cos(a), z: Math.sin(a), d: (s / 60) | 0, a: (s / 40) | 0, s })); if (s % 20 === 0) c.ws.send(JSON.stringify({ t: 'p', c: performance.now() })); } }, 50);
  await wait(500); const a0 = cs.map((c) => [...c.me]); for (const c of cs) { c.n = 0; c.bytes = 0; c.gaps = []; } await wait(SEC * 1000); clearInterval(iv);
  const all = (f) => cs.flatMap(f).sort((a, b) => a - b), q = (l, p) => l[Math.floor(l.length * p)].toFixed(1), gaps = all((c) => c.gaps), rtt = all((c) => c.rtt);
  console.log(`${N} pemain, ${SEC} detik | kiriman/detik ${(cs[0].n / SEC).toFixed(1)} | jeda median ${q(gaps, 0.5)} ms, p99 ${q(gaps, 0.99)} ms | ping median ${q(rtt, 0.5)} ms, p99 ${q(rtt, 0.99)} ms | ${(cs[0].bytes / SEC / 1024).toFixed(1)} KB/detik per pemain`);
  assert.ok(cs.every((c) => c.room === 'UJI' || c.room.startsWith('UJI-'))); assert.equal(cs.filter((c) => c.room === 'UJI').length, Math.min(N, 40));
  assert.ok(cs.every((c, i) => c.me[1] !== a0[i][1] || c.me[2] !== a0[i][2]), 'semua pemain bergerak'); assert.ok(cs[0].n / SEC > 9, 'laju kiriman');
  assert.equal(cs[0].slow.ro.filter((r) => !r[4]).length, Math.min(N, 40));
  // putus lalu masuk lagi: poin kembali
  const c = cs[0]; const before = c.me[6]; c.ws.close(); await wait(300); const again = await open(0); await wait(400); assert.ok(again.me[6] >= before, 'poin kembali setelah tersambung ulang');
  // pesan rusak tidak mematikan server
  again.ws.send('bukan json'); again.ws.send('null'); again.ws.send('{"t":"i","x":{},"z":[]}'); await wait(200); assert.equal((await fetch(`http://127.0.0.1:${PORT}/sehat`)).status, 200);
  assert.equal((await fetch(`http://127.0.0.1:${PORT}/..%2fpackage.json`)).status, 404); assert.equal((await fetch(`http://127.0.0.1:${PORT}/../server/server.js`)).status, 404);
  console.log('uji beban lolos');
} finally { srv.kill(); }
process.exit(0);
