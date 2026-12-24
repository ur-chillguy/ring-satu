// Lemari kostum: pratinjau 3D yang bisa diputar, 7 kategori x 50 varian, dan akun.
import { THREE } from './toon.js';
import { Lemari } from './kostum3d.js';
import { KATEGORI, N_VARIAN, harga, bacaLook, tulisLook } from '../shared/kostum.js';
import { WARNA } from '../shared/config.js';
import { akun, cekPengguna, cekSandi } from './akun.js';
import { $, h } from './ui.js';
import { sfx } from './audio.js';

const M = new THREE.Matrix4(), RP = (n) => n.toLocaleString('id-ID'), DUDUK = [2, 1.2, 0.5, 1.4, 1.5, 1.25, 0.6], JARAK = [3.1, 3.3, 2.7, 5.2, 6.6, 5.4, 4.4];
export class Toko {
  constructor(warna) { this.warna = warna; this.kat = 0; this.coba = null; this.buka = false; this.putar = 0.35; this.gambar = new Map(); }
  siap() {
    if (this.R) return; const R = (this.R = new THREE.WebGLRenderer({ antialias: true, alpha: true })); R.setPixelRatio(1); R.setSize(560, 640, false);
    this.sc = new THREE.Scene(); const s = new THREE.DirectionalLight('#fff3dc', 2.1); s.position.set(3, 7, 6); this.sc.add(s, new THREE.HemisphereLight('#e8f4ff', '#d9a878', 1.7)); this.cam = new THREE.PerspectiveCamera(30, 560 / 640, 0.1, 60); this.lem = new Lemari(this.sc, 4, true); this.lemK = new Lemari(this.sc, 2, true);
    const pv = $('tkPv'); this.cx = pv.getContext('2d'); let id = null, x0 = 0; pv.onpointerdown = (e) => { id = e.pointerId; x0 = e.clientX; pv.setPointerCapture(id); }; pv.onpointermove = (e) => { if (e.pointerId === id) { this.putar += (e.clientX - x0) * 0.012; x0 = e.clientX; this.diam = 2; } }; pv.onpointerup = pv.onpointercancel = () => (id = null);
    $('tkKat').replaceChildren(...KATEGORI.map((k, i) => h('button', { type: 'button', role: 'tab', onclick: () => { sfx('klik'); this.pilihKat(i); } }, k.nama))); $('tkTutup').onclick = () => this.tutup();
  }
  tampil(saatTutup) { this.siap(); this.buka = true; this.saatTutup = saatTutup; this.coba = bacaLook(akun.look); $('toko').hidden = false; this.pilihKat(this.kat); this.segar(); $('tkTutup').focus(); }
  tutup() { this.buka = false; $('toko').hidden = true; this.antre = null; this.saatTutup?.(); }
  segar() { if (!this.buka) return; $('tkPoin').textContent = RP(akun.poin) + ' poin'; $('tkSimpan').replaceChildren(akun.masuk ? `Tersimpan di akun ${akun.nama}. ` : 'Tersimpan di browser ini saja. ', !akun.masuk ? h('button', { type: 'button', onclick: () => { this.tutup(); this.keAkun?.(); } }, 'Masuk akun') : ''); this.kartu(); this.tombol(); }
  pilihKat(i) {
    this.kat = i; [...$('tkKat').children].forEach((b, k) => b.setAttribute('aria-selected', k === i)); const K = KATEGORI[i];
    this.btn = [0, ...K.isi.keys()].map((_, n) => { const c = h('canvas', { width: 112, height: 112, 'aria-hidden': 'true' }), b = h('button', { type: 'button', onclick: () => this.pilih(n) }, c, h('span', {}, n ? K.isi[n - 1].nama : 'Polos'), h('b', {})); return { b, c, n }; });
    $('tkIsi').replaceChildren(...this.btn.map((x) => x.b)); $('tkIsi').scrollTop = 0; this.antre = this.btn.slice(); this.kartu(); this.tombol();
  }
  kartu() { const L = bacaLook(akun.look); this.btn?.forEach(({ b, n }) => { const m = akun.milik(this.kat, n), p = L[this.kat] === n; b.className = (this.coba[this.kat] === n ? 'on ' : '') + (p ? 'pakai ' : m ? 'milik ' : harga(this.kat, n) > akun.poin ? 'mahal ' : ''); b.lastChild.textContent = p ? 'Dipakai' : m ? 'Punya' : RP(harga(this.kat, n)); }); }
  pilih(n) { sfx('klik'); this.coba[this.kat] = n; if (n && this.kat !== 5 && this.kat < 3) this.coba[5] = 0; this.kartu(); this.tombol(); }
  tombol(pesan) {
    const n = this.coba[this.kat], K = KATEGORI[this.kat], m = akun.milik(this.kat, n), p = bacaLook(akun.look)[this.kat] === n, H = harga(this.kat, n), kur = H - akun.poin, b = $('tkAksi'); $('tkNama').textContent = n ? K.isi[n - 1].nama : `Tanpa ${K.nama.toLowerCase()} khusus`;
    b.disabled = p || (!m && kur > 0) || !!this.sibuk; b.textContent = p ? 'Sedang dipakai' : m ? 'Pakai' : kur > 0 ? `Kurang ${RP(kur)} poin` : `Beli ${RP(H)} poin`; const ks = bacaLook(akun.look)[5]; $('tkPesan').textContent = pesan || (this.kat < 3 && n && ks ? 'Kostum yang sedang dipakai akan dilepas supaya ini kelihatan.' : this.kat === 5 && n ? 'Kostum menutupi topi, baju, dan celana.' : '');
    b.onclick = async () => { if (m) { this.kenakan(n); return; } this.sibuk = true; this.tombol('Memproses...'); try { await akun.beli(this.kat, n); this.sibuk = false; sfx('mandiri'); this.kenakan(n); } catch (e) { this.sibuk = false; this.tombol(e.message); } };
  }
  kenakan(n) { akun.pakai(this.kat, n); if (n && this.kat < 3) akun.pakai(5, 0); sfx('naik'); this.loncat = 0.5; this.segar(); }
  gambarTokoh(lem, L, t, dt, cx, w, hh, kat, ry, y0 = 0) {
    lem.begin(dt); const col = new THREE.Color(WARNA[this.warna()] || WARNA[0]); lem.tokoh(M.makeRotationY(ry).setPosition(0, y0, 0), col, L, { kaki: [0, 0], lengan: [[S(t * 2) * 0.06, 0.18], [-S(t * 2) * 0.06, 0.18]], kepak: S(t * 4) }); if (L[4]) lem.aura(L[4], 0, y0, 0, 1);
    if (L[6]) for (let k = 0; k < 5; k++) { const I = KATEGORI[6].isi[L[6] - 1], u = (t * 0.6 + k / 5) % 1, cc = I.gaya === 'cincin'; lem.butir(I.gaya, new THREE.Matrix4().compose(new THREE.Vector3(S(ry + PI) * (0.5 + k * 0.42) + S(k * 9) * 0.3, 0.2 + S(u * PI) * 0.35, C(ry + PI) * (0.5 + k * 0.42) + C(k * 7) * 0.3), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), u * 4), new THREE.Vector3(1.2, cc ? 1 : 1.2, 1.2).multiplyScalar(cc ? 0.5 : 1)), k % 2 ? I.a : I.b); }
    lem.end(); const lain = lem === this.lem ? this.lemK : this.lem; for (const p of lain.pools.values()) { p.begin(); p.end(); }
    const yy = kat < 0 ? 1.4 : DUDUK[kat], d = kat < 0 ? 6.1 : JARAK[kat] * 1.45; this.cam.aspect = w / hh; this.cam.position.set(0, yy + d * 0.22, d); this.cam.lookAt(0, yy, 0); this.cam.updateProjectionMatrix(); this.R.setViewport(0, 640 - hh, w, hh); this.R.setScissor(0, 640 - hh, w, hh); this.R.setScissorTest(true); this.R.render(this.sc, this.cam); cx.clearRect(0, 0, w, hh); cx.drawImage(this.R.domElement, 0, 0, w, hh, 0, 0, w, hh);
  }
  render(dt, t) {
    if (!this.buka) return; if (this.diam > 0) this.diam -= dt; else this.putar += dt * 0.55; this.loncat = Math.max(0, (this.loncat || 0) - dt);
    this.gambarTokoh(this.lem, this.coba, t, dt, this.cx, 560, 640, -1, this.putar, S(this.loncat / 0.5 * PI) * 0.7);
    for (let k = 0; k < 3 && this.antre?.length; k++) { const x = this.antre.shift(), key = this.kat + '.' + x.n + '.' + this.warna(), c = x.c.getContext('2d'); let g = this.gambar.get(key); if (!g) { const L = [0, 0, 0, 0, 0, 0, 0]; L[this.kat] = x.n; g = document.createElement('canvas'); g.width = g.height = 112; this.gambarTokoh(this.lemK, L, 1.3 + x.n, 1, g.getContext('2d'), 112, 112, this.kat, this.kat === 3 ? 2.6 : 0.45); this.gambar.set(key, g); } c.drawImage(g, 0, 0); }
  }
}
const S = Math.sin, C = Math.cos, PI = Math.PI;

// ---------- layar akun ----------
export function layarAkun(selesai) {
  const b = $('akun'), tutup = () => { b.hidden = true; selesai?.(); };
  const isi = (daftar, pesan) => {
    if (akun.masuk) { b.replaceChildren(h('h2', {}, akun.nama), h('p', {}, `${RP(akun.poin)} poin, ${akun.punya.size} barang. Semuanya tersimpan di akun ini.`), h('button', { class: 'big', onclick: tutup }, 'Tutup'), h('button', { class: 'big alt', onclick: () => { akun.keluar(); isi(false); } }, 'Keluar akun')); return; }
    const u = h('input', { id: 'akU', maxlength: 16, autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false' }), p = h('input', { id: 'akP', type: 'password', maxlength: 60, autocomplete: daftar ? 'new-password' : 'current-password' }), er = h('p', { class: 'er', role: 'alert' }, pesan || ''), go = h('button', { class: 'big', type: 'submit' }, daftar ? 'Buat akun' : 'Masuk');
    const f = h('form', { onsubmit: async (e) => { e.preventDefault(); const U = u.value.trim().toLowerCase(), x = cekPengguna(U) || cekSandi(p.value); if (x) { er.textContent = x; return; } go.disabled = true; go.textContent = 'Sebentar...'; er.textContent = ''; try { await (daftar ? akun.daftar(U, p.value) : akun.masukAkun(U, p.value)); sfx('naik'); isi(); } catch (e2) { er.textContent = e2.message; go.disabled = false; go.textContent = daftar ? 'Buat akun' : 'Masuk'; } } }, h('label', { for: 'akU' }, 'Nama pengguna'), u, h('label', { for: 'akP' }, 'Kata sandi'), p, daftar ? h('p', { class: 'kt' }, 'Pakai nama samaran, dan jangan pakai kata sandi akun lain. Kata sandi yang lupa tidak bisa dipulihkan, jadi catat.') : null, er, go);
    b.replaceChildren(h('h2', {}, daftar ? 'Buat akun' : 'Masuk akun'), h('p', {}, daftar ? 'Poin dan kostum yang kamu punya sekarang ikut pindah.' : 'Poin dan kostummu bisa dibuka dari HP atau laptop mana pun.'), f, h('button', { class: 'big alt', onclick: () => isi(!daftar) }, daftar ? 'Sudah punya akun' : 'Belum punya akun'), h('button', { class: 'tx', onclick: tutup }, 'Nanti saja')); u.focus();
  };
  b.hidden = false; isi(false, akun.daring === false ? 'Server akun tidak terjangkau dari sini. Kamu tetap bisa main sebagai tamu.' : '');
}
