// Main bareng lewat internet tanpa server game: browser tuan rumah menjalankan simulasi,
// pemain lain tersambung langsung (WebRTC). Supabase Realtime hanya mempertemukan mereka,
// dan menjadi jalur cadangan untuk sedikit pemain yang jaringannya menolak sambungan langsung.
import { Sim, terima, simpanSim, muatSim } from '../shared/sim.js';
import { DUEL_MAX } from '../shared/config.js';
import { Mesin } from './net.js';
import { Kanal, titip, acak } from './supa.js';

const ICE = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }], MAX_ONLINE = 30, MAX_TITIP = 4, tunggu = (ms) => new Promise((r) => setTimeout(r, ms));
const HP = matchMedia('(pointer:coarse)').matches;
const kumpulIce = (pc, ms = 1800) => new Promise((ok) => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, ms); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });

// WebRTC pertama di sebuah tab bisa butuh beberapa detik untuk menyala, jadi dipanaskan sebelum dibutuhkan
let panas = null; const panaskan = () => (panas ||= (async () => { await tunggu(30); const pc = new RTCPeerConnection({ iceServers: ICE }); pc.createDataChannel('x'); await pc.setLocalDescription(await pc.createOffer()); pc.close(); })().catch(() => {}));

export class P2PNet {
  constructor({ mode, kode, buat, hello, best }) {
    Object.assign(this, { mode, kode, hello, best, buat }); this.pid = acak(); this.topik = `ring1:${mode}:${kode}`; this.dead = false; this.tamu = new Map(); this.simpanan = null; this.suk = []; this.k = new Kanal(); this.gen = 0;
    this.sembunyi = () => { if (document.hidden && HP && this.m) this.serah(); }; document.addEventListener('visibilitychange', this.sembunyi); this.pergi = () => this.m && this.serah(); addEventListener('pagehide', this.pergi);
    this.awal();
  }
  kabar(t) { this.onKabar?.(t); }
  async awal() {
    try {
      this.kabar('Menghubungi Supabase...'); const siap = panaskan(); await this.k.ikut('ring1:p:' + this.pid, (e, m) => this.surat(e, m));
      if (this.dead) return; if (this.buat) { this.kabar('Menyiapkan room...'); await Promise.race([siap, tunggu(9000)]); if (!this.dead) await this.jadiTuan(); return; }
      this.kabar('Mencari room ' + this.kode + '...'); if (await this.masuk(3)) return; if (this.dead) return; this.gagal(this.alasan || `Room ${this.kode} tidak ditemukan. Cek kodenya atau buat room baru.`);
    } catch (e) { this.gagal('Tidak bisa terhubung ke server pertemuan. Cek internetmu. (' + e.message + ')'); }
  }
  gagal(t) { if (this.dead) return; const f = this.onFail; this.close(); f?.(t); }

  // ---------- jadi tamu ----------
  async masuk(kali) {
    for (let i = 0; i < kali && !this.dead; i++) { const j = new Promise((ok) => (this.jawab = ok)); titip(this.topik, 'halo', { id: this.pid }).catch(() => {}); const r = await Promise.race([j, tunggu(1500 + i * 700)]); if (!r) continue; if (r.penuh) { this.alasan = 'Room ini sudah penuh.'; return false; } this.tuan = r.id; this.kabar('Menyambung ke tuan rumah...'); if (await this.sambung(true) || (!this.dead && await this.lewatTitip())) return true; this.alasan = 'Jaringanmu menolak sambungan ke tuan rumah. Coba WiFi lain atau data seluler.'; return false; }
    return false;
  }
  async sambung() {
    const pc = (this.pc = new RTCPeerConnection({ iceServers: ICE })), dc = pc.createDataChannel('r'), g = ++this.gen; let buka; const siap = new Promise((ok) => (buka = ok)); dc.onopen = () => buka(true);
    await pc.setLocalDescription(await pc.createOffer()); await kumpulIce(pc); const jw = new Promise((ok) => (this.jawabSdp = ok)); titip(this.topik, 'tawar', { id: this.pid, sdp: pc.localDescription.sdp, hello: this.hello }).catch(() => {});
    const a = await Promise.race([jw, tunggu(12000)]); if (!a || this.dead) { pc.close(); return false; } await pc.setRemoteDescription({ type: 'answer', sdp: a.sdp }).catch(() => {});
    if (!await Promise.race([siap, tunggu(9000)])) { pc.close(); return false; }
    this.kirim = (s) => { if (dc.readyState === 'open') dc.send(s); }; dc.onmessage = (e) => this.terimaTuan(e.data); const putus = () => { if (g === this.gen) this.tuanHilang(); }; dc.onclose = putus; pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') putus(); };
    this.jalur = 'langsung'; this.kirim(JSON.stringify({ t: 'siap' })); this.jagaNapas(4000); return true;
  }
  async lewatTitip() { this.kabar('Sambungan langsung ditolak, mencoba jalur cadangan...'); this.gen++; const j = new Promise((ok) => (this.jawabTitip = ok)); titip(this.topik, 'titip', { id: this.pid, hello: this.hello }).catch(() => {}); const r = await Promise.race([j, tunggu(5000)]); if (!r?.ok) return false; const t = 'ring1:p:' + this.pid; let n = 0; this.kirim = (s) => { const m = JSON.parse(s); if (m.t === 'i') { const pen = this.pen; this.pen = m; if (pen && m.d === pen.d && m.a === pen.a && performance.now() - (this.ptT || 0) < 190) return; this.ptT = performance.now(); } n++; this.k.siar(t, 'naik', s); }; this.jalur = 'cadangan'; this.kirim(JSON.stringify({ t: 'siap' })); this.jagaNapas(7000); return true; }
  jagaNapas(batas) { clearInterval(this.cekNapas); this.napas = performance.now(); let lalu = this.napas; this.cekNapas = setInterval(() => { const n = performance.now(); if (n - lalu > 3000) this.napas = n; lalu = n; if (n - this.napas > batas) { clearInterval(this.cekNapas); this.tuanHilang(); } }, 700); } // tab yang baru bangun diberi waktu dulu
  surat(e, m) { if (e === 'ada') this.jawab?.(m); else if (e === 'jawab') this.jawabSdp?.(m); else if (e === 'titipOk') this.jawabTitip?.(m); else if (e === 'turun') this.terimaTuan(m); }
  terimaTuan(s) { this.napas = performance.now(); const m = JSON.parse(s); if (m.w) { this.onOpen?.(m.w); return; } if (m.simpan) { this.simpanan = m.simpan; return; } if (m.suk) { this.suk = m.suk; return; } if (m.pindah) { this.simpanan = m.pindah.sim || this.simpanan; this.tuanHilang(); return; } this.onSnap?.(m); }
  async tuanHilang() {
    if (this.dead || this.pulih) return; this.pulih = true; this.gen++; clearInterval(this.cekNapas); this.onDrop?.(1); this.pc?.close(); const urut = this.suk.indexOf(this.pid);
    try { if (urut === 0 && this.simpanan) { if (!await this.masuk(1)) await this.jadiTuan(this.simpanan); } else { await tunggu(1200 + Math.max(0, urut) * 200); if (!await this.masuk(4) && !this.dead) { if (this.simpanan) await this.jadiTuan(this.simpanan); else this.gagal('Tuan rumah keluar dan room ditutup.'); } } } catch { this.gagal('Sambungan ke room terputus.'); } finally { this.pulih = false; }
  }

  // ---------- jadi tuan rumah ----------
  async jadiTuan(simpanan) {
    await this.k.ikut(this.topik, (e, m) => this.pintu(e, m)); if (this.dead) return; this.sejak = Date.now(); const sim = simpanan ? muatSim(simpanan) : new Sim({ mode: this.mode, best: this.best });
    this.m = new Mesin(sim, (d) => this.siarkan(d)); this.sim = sim; let p = null; if (simpanan) { p = [...sim.players.values()].find((q) => q.key === this.hello.key); for (const q of sim.players.values()) if (!q.bot && q !== p) q.yatim = sim.t; } else sim.balanceBots(); p ||= sim.addPlayer(this.hello); this.id = p.id; this.m.diff.delta(); this.m.mulai(true);
    this.onOpen?.({ id: this.id, room: this.kode, mode: this.mode, tuan: true }); this.onSnap?.(this.m.diff.full()); this.klaim(); this.iv = setInterval(() => this.klaim(), 12000); this.is = setInterval(() => this.rawat(), 2500);
  }
  klaim() { titip(this.topik, 'klaim', { id: this.pid, sejak: this.sejak }).catch(() => {}); }
  get max() { return this.mode === 'duel' ? DUEL_MAX : MAX_ONLINE; }
  async pintu(e, m) {
    if (this.dead || !this.m || !m || m.id === this.pid) return; const ke = 'ring1:p:' + m.id;
    if (e === 'halo') titip(ke, 'ada', this.tamu.size + 1 >= this.max && !this.tamu.has(m.id) ? { penuh: 1 } : { id: this.pid }).catch(() => {});
    else if (e === 'klaim') { if (m.sejak < this.sejak || (m.sejak === this.sejak && m.id < this.pid)) this.mengalah(); }
    else if (e === 'tawar') {
      if (this.tamu.size + 1 >= this.max) return; const pc = new RTCPeerConnection({ iceServers: ICE }), T = this.baru(m, () => pc.close());
      pc.ondatachannel = (ev) => { const dc = ev.channel; dc.onmessage = (x) => this.dariTamu(T, x.data); dc.onclose = () => this.lepas(T); T.kirim = (s) => { if (dc.readyState === 'open') dc.send(s); }; T.antre = () => dc.bufferedAmount; }; pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') this.lepas(T); };
      try { await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await kumpulIce(pc); titip(ke, 'jawab', { sdp: pc.localDescription.sdp }).catch(() => {}); } catch { this.lepas(T); } setTimeout(() => T.p || this.lepas(T), 20000);
    } else if (e === 'titip') { const n = [...this.tamu.values()].filter((t) => t.titip).length; if (n >= MAX_TITIP) { titip(ke, 'titipOk', { ok: 0 }).catch(() => {}); return; } const T = this.baru(m, () => this.k.lepas(ke)); T.titip = true; await this.k.ikut(ke, (ev, s) => { if (ev === 'naik') { T.hidup = performance.now(); this.dariTamu(T, s); } }); T.hidup = performance.now(); T.kirim = (s) => this.k.siar(ke, 'turun', s); T.antre = () => 0; this.k.siar(ke, 'titipOk', { ok: 1 }); }
  }
  baru(m, tutup) { const lama = this.tamu.get(m.id); if (lama) this.lepas(lama, true); const h = m.hello || {}, T = { pid: m.id, tutup, hello: { name: String(h.name || 'Tamu').slice(0, 16), color: +h.color || 0, look: String(h.look || ''), key: String(h.key || m.id).slice(0, 40), hp: !!h.hp }, at: performance.now() }; this.tamu.set(m.id, T); return T; }
  dariTamu(T, s) {
    let m; try { m = JSON.parse(s); } catch { return; } if (!m || typeof m !== 'object') return; const now = performance.now(); T.b = Math.min(80, (T.b ?? 80) + (now - (T.bt || now)) * 0.05); T.bt = now; if (--T.b < 0) return;
    if (m.t === 'siap') { if (T.p) return; const L = [...this.sim.players.values()].find((q) => !q.bot && q.key === T.hello.key && q.id !== this.id && ![...this.tamu.values()].some((o) => o.p === q.id)); let p = L; if (L) { L.yatim = 0; L.aN = L.dN = 0; } else { const g = this.pulang?.get(T.hello.key); p = this.sim.addPlayer(T.hello); if (g && g.run === this.sim.runId()) p.score = g.skor; } T.p = p.id; T.kirim(JSON.stringify({ w: { id: p.id, room: this.kode, mode: this.mode } })); T.kirim(JSON.stringify(this.m.diff.full())); this.urutkan(); return; }
    if (T.p) terima(this.sim, T.p, m);
  }
  urutkan() { const L = [...this.tamu.values()].filter((t) => t.p).sort((a, b) => (!!a.titip - !!b.titip) || (a.hello.hp - b.hello.hp) || a.at - b.at).map((t) => t.pid); this.suk = L; const s = JSON.stringify({ suk: L }); for (const t of this.tamu.values()) if (t.p) t.kirim(s); }
  lepas(T, diam) { if (this.tamu.get(T.pid) !== T) return; this.tamu.delete(T.pid); T.tutup(); if (T.p) { const p = this.sim.players.get(T.p); if (p) { (this.pulang ||= new Map()).set(p.key, { skor: p.score, run: this.sim.runId() }); if (diam) p.yatim = this.sim.t; else this.sim.removePlayer(T.p); } this.urutkan(); } }
  siarkan(d) {
    this.onSnap?.(d); if (!this.tamu.size) return; const s = JSON.stringify(d); let full = null; this.sn = (this.sn || 0) + 1;
    for (const T of this.tamu.values()) { if (!T.p) continue; if (T.titip) { const q = (T.q ||= { s: {}, ev: [] }); if (d.s) Object.assign(q.s, d.s); if (d.ev) q.ev.push(...d.ev); if (this.sn % 2) continue; const o = { ...d, s: Object.keys(q.s).length ? q.s : undefined, ev: q.ev.length ? q.ev : undefined }; T.q = null; T.kirim(JSON.stringify(o)); continue; } if (T.antre() > 120000) { T.lag = true; continue; } if (T.lag) { T.lag = false; T.kirim((full ??= JSON.stringify(this.m.diff.full()))); } else T.kirim(s); }
  }
  rawat() { // pemain yang belum kembali setelah pergantian dilepas; cadangan dikirim ke calon pengganti
    const now = performance.now(); for (const T of [...this.tamu.values()]) if (T.titip && T.p && now - T.hidup > 9000) this.lepas(T); for (const p of [...this.sim.players.values()]) if (p.yatim && this.sim.t - p.yatim > 14) this.sim.removePlayer(p.id);
    const c = this.suk.slice(0, 2); if (c.length) { const s = JSON.stringify({ simpan: simpanSim(this.sim) }); for (const id of c) { const T = this.tamu.get(id); if (!T || T.antre() > 60000 || (T.titip && now - (T.sp || 0) < 9000)) continue; T.sp = now; T.kirim(s); } }
  }
  serah() { const T = this.tamu.get(this.suk[0]); const s = simpanSim(this.sim); for (const t of this.tamu.values()) if (t.p) t.kirim(JSON.stringify({ pindah: t === T ? { sim: s } : {} })); this.lengser(); setTimeout(() => { if (!this.dead) { this.simpanan = s; this.tuanHilang(); } }, 400); }
  mengalah() { for (const t of this.tamu.values()) if (t.p) t.kirim(JSON.stringify({ pindah: {} })); this.lengser(); this.simpanan = null; this.tuanHilang(); }
  lengser() { clearInterval(this.iv); clearInterval(this.is); this.m?.stop(); this.k.lepas(this.topik); const L = [...this.tamu.values()]; this.tamu.clear(); this.m = this.sim = null; setTimeout(() => L.forEach((t) => t.tutup()), 700); }

  send(m) { if (this.m) terima(this.sim, this.id, m); else this.kirim?.(JSON.stringify(m)); }
  close() { if (this.dead) return; if (this.m) { if (this.sim) this.sim.removePlayer(this.id); const T = this.tamu.get(this.suk[0]), s = simpanSim(this.sim); for (const t of this.tamu.values()) if (t.p) t.kirim(JSON.stringify({ pindah: t === T ? { sim: s } : {} })); this.lengser(); } this.dead = true; this.gen++; clearInterval(this.cekNapas); document.removeEventListener('visibilitychange', this.sembunyi); removeEventListener('pagehide', this.pergi); this.onSnap = null; const pc = this.pc, k = this.k; setTimeout(() => { pc?.close(); k.tutup(); }, 800); }
}
export const kodeBaru = () => { const A = 'ABCDEFGHJKLMNPRSTUVWXYZ'; return Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => A[b % A.length]).join(''); };
