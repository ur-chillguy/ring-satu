// Server RING SATU: menyajikan file game dan menjalankan room multiplayer lewat WebSocket.
import { spawn } from 'node:child_process';
import http from 'node:http';
import { readFileSync, writeFileSync, mkdirSync, statSync, existsSync } from 'node:fs';
import { join, normalize, extname, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import os from 'node:os';
import { WebSocketServer } from 'ws';
import { Sim, Differ, terima } from '../public/shared/sim.js';
import { TICK, SNAP_EVERY, MAX_PLAYERS, DUEL_MAX } from '../public/shared/config.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), PUB = join(ROOT, 'public');
const DATA = process.env.DATA_DIR || join(ROOT, 'data'), REC = join(DATA, 'rekor.json');
const PORT0 = +(process.env.PORT || 8080), MAX_ROOMS = 40, MAX_WATCH = 12, GHOST_S = 240;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

let records = {};
try { records = JSON.parse(readFileSync(REC, 'utf8')); } catch {}
const saveRecords = () => { try { mkdirSync(DATA, { recursive: true }); writeFileSync(REC, JSON.stringify(records)); } catch (e) { console.warn('Rekor tidak tersimpan:', e.message); } };

// ---------- room ----------
const rooms = new Map();
class Room {
  constructor(code, mode) {
    this.code = code; this.mode = mode; this.max = mode === 'duel' ? DUEL_MAX : MAX_PLAYERS; this.clients = new Set(); this.ghosts = new Map(); this.empty = 0; this.n = 0;
    this.sim = new Sim({ best: records[code], mode }); this.sim.balanceBots(); this.diff = new Differ(this.sim);
    this.sim.onOver = (r) => { if (r.rec) { records[code] = r.best; saveRecords(); } };
    this.diff.delta();
  }
  get humans() { let n = 0; for (const c of this.clients) if (c.pid) n++; return n; }
  get watchers() { let n = 0; for (const c of this.clients) if (!c.pid) n++; return n; }
  step() {
    if (!this.clients.size) { this.empty += TICK; return; }
    this.empty = 0; this.sim.tick();
    if (++this.n % SNAP_EVERY) return;
    const msg = JSON.stringify(this.diff.delta()); let full = null;
    for (const c of this.clients) {
      if (c.readyState !== 1) continue;
      if (c.bufferedAmount > 80_000) { c.lag = true; continue; }          // koneksi lambat: lewati dulu
      if (c.lag) { full ??= JSON.stringify(this.diff.full()); c.send(full); c.lag = false; } else c.send(msg);
    }
  }
}
const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'RING1';
function findRoom(code, forPlayer, mode) {
  let c = code;
  for (let i = 2; ; i++) {
    const k = mode + ':' + c; let r = rooms.get(k);
    if (!r) { if (rooms.size >= MAX_ROOMS) return null; r = new Room(c, mode); rooms.set(k, r); return r; }
    if (forPlayer ? r.humans < r.max : r.watchers < MAX_WATCH) return r;
    c = code + '-' + i;
  }
}
const cleanName = (s) => String(s || '').normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Tamu';

// ---------- http ----------
const cache = new Map();
function serve(req, res) {
  let path; try { path = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (path === '/info') { res.writeHead(200, { 'content-type': TYPES['.json'], 'cache-control': 'no-store' }).end(JSON.stringify({ server: 1, urls: lanUrls(), rooms: [...rooms.values()].map((r) => ({ kode: r.code, mode: r.mode, main: r.humans })) })); return; }
  if (path === '/sehat') { res.writeHead(200).end('ok'); return; }
  if (path === '/' || path === '/layar') path = '/index.html';
  const file = normalize(join(PUB, path));
  if (!file.startsWith(PUB + sep) || !(req.method === 'GET' || req.method === 'HEAD')) { res.writeHead(404).end('Tidak ada'); return; }
  let st; try { st = statSync(file); } catch { res.writeHead(404).end('Tidak ada'); return; }
  if (!st.isFile()) { res.writeHead(404).end('Tidak ada'); return; }
  let e = cache.get(file);
  if (!e || e.m !== st.mtimeMs) { const raw = readFileSync(file), ext = extname(file); e = { m: st.mtimeMs, raw, gz: /js|css|html|json|svg/.test(ext) ? gzipSync(raw) : null, type: TYPES[ext] || 'application/octet-stream', tag: `"${st.size.toString(36)}-${Math.round(st.mtimeMs).toString(36)}"` }; cache.set(file, e); }
  const h = { 'content-type': e.type, etag: e.tag, 'x-content-type-options': 'nosniff', 'cache-control': path.startsWith('/vendor/') ? 'public, max-age=604800' : 'no-cache', vary: 'accept-encoding' };
  if (req.headers['if-none-match'] === e.tag) { res.writeHead(304, h).end(); return; }
  const gz = e.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || ''), body = gz ? e.gz : e.raw; if (gz) h['content-encoding'] = 'gzip';
  h['content-length'] = body.length; res.writeHead(200, h); res.end(req.method === 'HEAD' ? undefined : body);
}
let port = PORT0;
function lanUrls() {
  const l = [];
  for (const [name, a] of Object.entries(os.networkInterfaces())) for (const i of a) if (i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254.')) l.push([/vethernet|wsl|virtualbox|vmware|docker|tailscale|zerotier|vpn/i.test(name) ? 1 : 0, `http://${i.address}:${port}`]);
  return l.sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}

// ---------- websocket ----------
const server = http.createServer(serve), wss = new WebSocketServer({ server, maxPayload: 1024, perMessageDeflate: false });
wss.on('error', () => {});
wss.on('connection', (ws) => {
  ws.alive = true; ws.budget = 80; ws.stampB = Date.now(); ws.room = null; ws.pid = 0;
  ws.on('pong', () => (ws.alive = true)); ws.on('error', () => {});
  ws.on('message', (buf) => {
    const now = Date.now(); ws.budget = Math.min(80, ws.budget + (now - ws.stampB) * 0.05); ws.stampB = now; if ((ws.budget -= 1) < 0) return;   // maks ~50 pesan/detik
    let m; try { m = JSON.parse(buf); } catch { return; } if (!m || typeof m !== 'object') return;
    const s = ws.room?.sim;
    switch (m.t) {
      case 'i': case 'e': case 'v': case 'h': case 'b': case 'k': if (s && ws.pid) terima(s, ws.pid, m); break;
      case 'p': ws.send(JSON.stringify({ pong: m.c })); break;
      case 'join': case 'lihat': {
        if (ws.room) return; const play = m.t === 'join', r = findRoom(cleanCode(m.room), play, m.mode === 'duel' ? 'duel' : 'coop');
        if (!r) { ws.send(JSON.stringify({ err: 'Server penuh. Coba lagi sebentar.' })); return; }
        if (play) {
          if (!r.humans && !r.ghosts.size) { r.sim.reset(); }              // rombongan pertama mulai dari awal
          const p = r.sim.addPlayer({ name: cleanName(m.name), color: +m.color || 0, look: typeof m.look === 'string' ? m.look : '' });
          ws.pid = p.id; ws.key = typeof m.key === 'string' ? m.key.slice(0, 40) : '';
          const g = ws.key && r.ghosts.get(ws.key); if (g) { if (g.run === r.sim.runId()) p.score = g.score; r.ghosts.delete(ws.key); }
        }
        ws.room = r; r.clients.add(ws);
        ws.send(JSON.stringify({ w: { id: ws.pid, room: r.code, mode: r.mode } })); ws.send(JSON.stringify(r.diff.full()));
      }
    }
  });
  ws.on('close', () => {
    const r = ws.room; if (!r) return; r.clients.delete(ws);
    if (ws.pid) { const p = r.sim.players.get(ws.pid); if (p && ws.key) r.ghosts.set(ws.key, { score: p.score, run: r.sim.runId(), at: Date.now() }); r.sim.removePlayer(ws.pid); }
  });
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15000);
setInterval(() => { const now = Date.now(); for (const [c, r] of rooms) { for (const [k, g] of r.ghosts) if (now - g.at > GHOST_S * 1000) r.ghosts.delete(k); if (r.empty > GHOST_S) rooms.delete(c); } }, 10000);

// jam simulasi dengan koreksi selisih
let last = performance.now(), acc = 0;
setInterval(() => {
  const now = performance.now(); acc += Math.min(0.5, (now - last) / 1000); last = now;
  while (acc >= TICK) { acc -= TICK; for (const r of rooms.values()) { try { r.step(); } catch (e) { console.error('Room', r.code, e); r.sim.reset(); } } }
}, 10);

server.on('error', (e) => { if (e.code === 'EADDRINUSE' && !process.env.PORT && port < PORT0 + 20) { port++; server.listen(port); } else { console.error(e.message); process.exit(1); } });
server.on('listening', () => {
  port = server.address().port; const l = lanUrls();
  if (process.argv.includes('--buka') && process.platform === 'win32') spawn('cmd', ['/c', 'start', '', `http://localhost:${port}`], { stdio: 'ignore', windowsHide: true }).on('error', () => {});
  console.log(`\n  RING SATU siap dimainkan\n\n  Di komputer ini : http://localhost:${port}\n  Di HP (WiFi sama): ${l[0] || '(tidak ada jaringan)'}${l.slice(1).map((u) => '\n                     ' + u).join('')}\n  Layar besar + QR : http://localhost:${port}/layar\n\n  Tekan Ctrl+C untuk berhenti.\n`);
});
if (!existsSync(join(PUB, 'vendor/three.module.js'))) console.warn('File vendor belum ada. Jalankan: npm run vendor');
server.listen(port);
