// Sambungan ringan ke Supabase: Realtime untuk mempertemukan pemain, Auth dan RPC untuk akun.
// Kunci di bawah memang kunci publik; hak aksesnya dibatasi aturan di database.
export const SB_URL = 'https://yosrdpnrmemvqesjtwdw.supabase.co', SB_KEY = 'sb_publishable_308OCNkXImPwzhOYsTivsw_62V4d6TF';
const acak = () => { const a = crypto.getRandomValues(new Uint8Array(9)); return btoa(String.fromCharCode(...a)).replace(/[+/=]/g, 'x'); };
export { acak };

export class Kanal { // satu WebSocket Realtime, bisa mengikuti beberapa topik
  constructor() { this.t = new Map(); this.ref = 0; this.q = []; this.dead = false; this.buka(); this.hb = setInterval(() => this.kirimMentah('phoenix', 'heartbeat', {}), 25000); }
  buka() {
    const ws = (this.ws = new WebSocket(SB_URL.replace('https', 'wss') + '/realtime/v1/websocket?apikey=' + SB_KEY + '&vsn=1.0.0'));
    ws.onopen = () => { for (const k of this.t.keys()) this.gabung(k); };
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } const T = this.t.get(m.topic); if (!T) return; if (m.event === 'broadcast') T.f(m.payload.event, m.payload.payload); else if (m.event === 'phx_reply' && m.ref === T.ref) { if (m.payload.status === 'ok') T.ok(); else T.no(new Error(JSON.stringify(m.payload.response).slice(0, 160))); } };
    ws.onclose = () => { if (!this.dead) setTimeout(() => this.dead || this.buka(), 1500); };
  }
  kirimMentah(topic, event, payload) { const ref = String(++this.ref); if (this.ws.readyState === 1) this.ws.send(JSON.stringify({ topic, event, payload, ref })); return ref; }
  gabung(k) { const T = this.t.get(k); T.ref = this.kirimMentah(k, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } }); }
  ikut(nama, f) { const k = 'realtime:' + nama; return new Promise((ok, no) => { this.t.set(k, { f, ok, no }); if (this.ws.readyState === 1) this.gabung(k); setTimeout(() => no(new Error('Realtime tidak menjawab')), 9000); }); }
  siar(nama, event, payload) { this.kirimMentah('realtime:' + nama, 'broadcast', { type: 'broadcast', event, payload }); }
  lepas(nama) { const k = 'realtime:' + nama; if (this.t.delete(k)) this.kirimMentah(k, 'phx_leave', {}); }
  tutup() { this.dead = true; clearInterval(this.hb); this.ws.close(); }
}
// kirim ke topik tanpa ikut mendengarkan, supaya tiap pesan hanya sampai ke satu penerima
export const titip = (topic, event, payload) => fetch(SB_URL + '/realtime/v1/api/broadcast', { method: 'POST', headers: { apikey: SB_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ messages: [{ topic, event, payload }] }) }).then((r) => { if (!r.ok) throw new Error('Realtime ' + r.status); });
