// Jalur permainan dengan antarmuka sama: main sendiri, server WebSocket, dan online antar pemain (p2p.js).
import { Sim, Differ, terima } from '../shared/sim.js';
import { TICK, SNAP_EVERY } from '../shared/config.js';

// Detak dari worker supaya permainan tuan rumah tidak melambat saat tab-nya di belakang.
export function detak(f, ms = 16) {
  let w = null, iv = 0; try { w = new Worker(URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`], { type: 'text/javascript' }))); w.onmessage = f; w.onerror = () => { w = null; iv ||= setInterval(f, ms); }; } catch { iv = setInterval(f, ms); }
  return () => { w?.terminate(); clearInterval(iv); };
}
export class Mesin { // menjalankan simulasi dan mengabarkan tiap potongan keadaan
  constructor(sim, siar) { this.sim = sim; this.diff = new Differ(sim); this.n = 0; this.acc = 0; this.last = performance.now(); this.pause = false; this.siar = siar; }
  mulai(worker) { const f = () => this.jalan(); if (worker) this.stop = detak(f); else { const iv = setInterval(f, 16); this.stop = () => clearInterval(iv); } }
  jalan() { const now = performance.now(); if (this.pause) { this.last = now; return; } this.acc += Math.min(1.2, (now - this.last) / 1000); this.last = now; while (this.acc >= TICK) { this.acc -= TICK; this.sim.tick(); if (++this.n % SNAP_EVERY === 0) this.siar(this.diff.delta()); } }
}
export class LocalNet {
  constructor(opt, me) {
    this.sim = new Sim(opt); this.sim.balanceBots(); this.id = 0; if (me) this.id = this.sim.addPlayer(me).id;
    this.m = new Mesin(this.sim, (d) => this.onSnap?.(d)); this.m.diff.delta(); setTimeout(() => { this.onOpen?.({ id: this.id, room: '', mode: this.sim.duel ? 'duel' : 'coop' }); this.onSnap?.(this.m.diff.full()); }, 0); this.m.mulai(false);
  }
  set pause(v) { this.m.pause = v; }
  send(m) { terima(this.sim, this.id, m); }
  close() { this.m.stop(); this.onSnap = null; }
}

export class WsNet {
  constructor(hello) { this.hello = hello; this.dead = false; this.tries = 0; this.ping = 0; this.open(); this.pi = setInterval(() => this.send({ t: 'p', c: Math.round(performance.now()) }), 2500); }
  open() {
    const ws = (this.ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host));
    ws.onopen = () => { this.tries = 0; ws.send(JSON.stringify(this.hello)); };
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.w) this.onOpen?.(m.w); else if (m.pong) this.ping = performance.now() - m.pong; else if (m.err) { this.dead = true; this.onFail?.(m.err); } else this.onSnap?.(m); };
    ws.onclose = () => { if (this.dead) return; this.onDrop?.(++this.tries); this.rt = setTimeout(() => this.open(), Math.min(4000, 400 * this.tries)); };
  }
  send(m) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  close() { this.dead = true; clearInterval(this.pi); clearTimeout(this.rt); this.onSnap = null; this.ws.close(); }
}
