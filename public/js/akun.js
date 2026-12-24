// Dompet poin dan lemari kostum. Tamu: disimpan di browser ini. Masuk akun: disimpan di Supabase.
import { KATEGORI, MODAL_AWAL, harga, bacaLook, tulisLook } from '../shared/kostum.js';
import { SB_URL, SB_KEY } from './supa.js';

const ambil = (k, d) => { try { return JSON.parse(localStorage.getItem('ring.' + k)) ?? d; } catch { return d; } }, taruh = (k, v) => { try { v == null ? localStorage.removeItem('ring.' + k) : localStorage.setItem('ring.' + k, JSON.stringify(v)); } catch {} };
const EMAIL = (u) => u + '@pemain.ring-satu.invalid';
export const cekPengguna = (u) => (/^[a-z0-9_]{3,16}$/.test(u) ? '' : 'Nama pengguna 3 sampai 16 huruf kecil, angka, atau garis bawah.');
export const cekSandi = (p) => (p.length >= 6 && p.length <= 60 ? '' : 'Kata sandi minimal 6 karakter.');
const tamuBaru = () => ({ poin: MODAL_AWAL, punya: [], pakai: '' });

class Akun {
  constructor() { this.sesi = ambil('sesi', null); this.d = this.sesi ? ambil('salinan', tamuBaru()) : ambil('tamu', tamuBaru()); this.punya = new Set(this.d.punya); this.daring = null; this.onUbah = null; }
  get masuk() { return !!this.sesi; }
  get nama() { return this.sesi?.u || ''; }
  get poin() { return this.d.poin; }
  get look() { return this.d.pakai || ''; }
  simpan() { this.d.punya = [...this.punya]; taruh(this.sesi ? 'salinan' : 'tamu', this.d); this.onUbah?.(); }
  terap(r) { this.d = { poin: r.poin, punya: r.barang, pakai: r.pakai || '' }; this.punya = new Set(r.barang); this.simpan(); }

  // ---------- jaringan ----------
  async minta(jalan, isi, { token, metode = 'POST' } = {}) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
    try {
      const r = await fetch(SB_URL + jalan, { method: metode, signal: c.signal, headers: { apikey: SB_KEY, ...(isi ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: isi && JSON.stringify(isi) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.pesan || j.message || j.msg || j.error_description || 'Server menolak (' + r.status + ')'), { status: r.status, kode: j.error_code || j.code }); return j;
    } catch (e) { if (e.status) throw e; throw Object.assign(new Error('Tidak bisa terhubung. Cek internetmu.'), { putus: true }); } finally { clearTimeout(t); }
  }
  async token() {
    const s = this.sesi; if (!s) throw new Error('Belum masuk akun.'); if (Date.now() < s.habis - 60000) return s.a;
    return (this.segar ||= this.minta('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.r }).then((j) => { this.pasang(j, s.u); return j.access_token; }).catch((e) => { if (e.status === 400 || e.status === 401) this.keluar(); throw e; }).finally(() => (this.segar = null)));
  }
  pasang(j, u) { this.sesi = { a: j.access_token, r: j.refresh_token, habis: Date.now() + j.expires_in * 1000, u }; taruh('sesi', this.sesi); }
  async rpc(f, isi = {}) { return this.minta('/rest/v1/rpc/' + f, isi, { token: await this.token() }); }
  async cek() { try { const r = await fetch(SB_URL + '/auth/v1/health', { headers: { apikey: SB_KEY } }); this.daring = r.ok; } catch { this.daring = false; } if (this.daring && this.sesi) await this.muat().catch(() => {}); this.onUbah?.(); return this.daring; }
  async muat() { this.terap(await this.rpc('ring_profil')); await this.setorTunda(); }

  async masukAkun(u, p) {
    u = u.trim().toLowerCase(); const j = await this.minta('/auth/v1/token?grant_type=password', { email: EMAIL(u), password: p }).catch((e) => { throw e.kode === 'invalid_credentials' ? new Error('Nama pengguna atau kata sandinya belum cocok.') : e.status === 429 ? new Error('Terlalu sering mencoba. Tunggu sebentar.') : e; });
    this.pasang(j, u); await this.muat();
  }
  async daftar(u, p) { // barang dan poin tamu ikut pindah ke akun baru
    u = u.trim().toLowerCase(); const t = ambil('tamu', tamuBaru()); await this.minta('/functions/v1/ring-daftar', { pengguna: u, sandi: p, poin: t.poin, barang: t.punya, pakai: t.pakai }).catch((e) => { throw e.status === 404 ? new Error('Pendaftaran akun belum dibuka. Poinmu tetap aman di browser ini.') : e; }); taruh('tamu', null); await this.masukAkun(u, p);
  }
  keluar() { const s = this.sesi; this.sesi = null; taruh('sesi', null); taruh('salinan', null); taruh('tunda', null); this.d = ambil('tamu', tamuBaru()); this.punya = new Set(this.d.punya); this.onUbah?.(); if (s) fetch(SB_URL + '/auth/v1/logout?scope=local', { method: 'POST', headers: { apikey: SB_KEY, authorization: 'Bearer ' + s.a } }).catch(() => {}); }

  // ---------- poin dan barang ----------
  async tambah(n, kunci) {
    if (!(n > 0)) return; if (!this.sesi) { this.d.poin += n; this.simpan(); return; }
    this.d.poin += n; const L = ambil('tunda', []); L.push([n, kunci]); taruh('tunda', L.slice(-20)); this.simpan(); await this.setorTunda().catch(() => {});
  }
  async setorTunda() { // hadiah yang belum sampai ke server dikirim ulang belakangan
    if (this.nyetor) return; this.nyetor = true;
    try { let L = ambil('tunda', []); while (L.length && this.sesi) { const [n, k] = L[0]; let r; try { r = await this.rpc('ring_setor', { p_jumlah: n, p_kunci: k }); } catch (e) { if (e.putus || e.status >= 500 || e.status === 401) throw e; r = null; } if (r?.tunggu) { setTimeout(() => this.setorTunda().catch(() => {}), (r.tunggu + 1) * 1000); break; } L = ambil('tunda', []).slice(1); taruh('tunda', L); if (r) { this.d.poin = r.poin + L.reduce((a, b) => a + b[0], 0); this.simpan(); } } } finally { this.nyetor = false; }
  }
  milik(k, i) { return !i || this.punya.has(k + '.' + i); }
  async beli(k, i) {
    const h = harga(k, i); if (this.milik(k, i)) return; if (this.d.poin < h) throw new Error(`Poin kurang ${h - this.d.poin} lagi.`);
    if (this.sesi) { const r = await this.rpc('ring_beli', { p_kat: k, p_idx: i }); this.terap(r); } else { this.d.poin -= h; this.punya.add(k + '.' + i); this.simpan(); }
  }
  pakai(k, i) { const L = bacaLook(this.d.pakai); L[k] = i; this.d.pakai = L.some(Boolean) ? tulisLook(L) : ''; this.simpan(); if (this.sesi) { clearTimeout(this.pt); this.pt = setTimeout(() => this.rpc('ring_pakai', { p_look: this.d.pakai }).catch(() => {}), 700); } }
}
export const akun = new Akun();
