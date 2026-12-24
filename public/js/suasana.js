// Dua lapis suara per wilayah: musik latar (BGM) dan suara alam (SFX suasana) yang ikut posisi pemain.
import { SR, RESEP, buat } from './sampel.js';
import { REG, BUKIT, LAKE, clamp, hyp, riverX, uOf, lok } from '../shared/world.js';

const { sin, random: rnd } = Math, der = () => rnd() * 2 - 1;

// ---------- lapis 1: musik ----------
const NADA = { mayor: [0, 2, 4, 7, 9], minor: [0, 3, 5, 7, 10], pelog: [0, 1, 3, 7, 8] };
const tingkat = (s, i) => s[((i % s.length) + s.length) % s.length] + 12 * Math.floor(i / s.length);
let mot = [], mot2 = [];
// motif jalan pelan supaya enak diikuti, bukan nada acak penuh
const motif = (isi, awal = 3, lebar = 7) => { let p = awal; return Array.from({ length: 16 }, (_, i) => { if (rnd() > (i % 4 ? isi : isi + 0.3)) return -1; p = clamp(p + ((rnd() * 5) | 0) - 2, 0, lebar); return p; }); };
export const TEMA = {
  menu: { bpm: 88, main(n, s, bar, t) { const r = [0, -3, -7, -5][bar % 4]; if (!s) { n('pad', r, t, 0.3); n('pad', r + 7, t, 0.18); } if (s % 8 === 0) n('bas', r, t, 0.34); const m = mot[(s + (bar % 2) * 4) % 16]; if (m >= 0 && s % 2 === 0) n('kayu', tingkat(NADA.mayor, m), t, 0.4); }, isi: 0.35 },
  tambang: { bpm: 112, ayun: 0.16, isi: 0.42, main(n, s, bar, t, H) {
    const r = [0, -5, -3, -7][bar % 4], m = mot[(s + (bar % 2 ? 4 : 0)) % 16]; if (m >= 0 && (s % 2 === 0 || H > 0.45)) n('kayu', tingkat(NADA.mayor, m) + (bar > 5 ? 12 : 0), t, 0.55);
    if (s % 4 === 0 || s === 10) n('bas', r, t, 0.55); if (s === 0 || s === 6 || s === 8) n('duk', 0, t, 0.6); if (s === 4 || s === 12 || (H > 0.5 && s === 15)) n('tak', 0, t, 0.5); if (s % 2 === 0 || H > 0.65) n('hat', 0, t, 0.22); } },
  pesisir: { bpm: 104, ayun: 0.12, isi: 0.3, main(n, s, bar, t, H) {
    const c = [[0, 4, 7, 12], [-5, -1, 2, 7], [-3, 0, 4, 9], [-7, -3, 0, 5]][bar % 4], P = { 0: 0, 3: 1, 6: 2, 8: 3, 11: 2, 14: 1 }; if (s in P) n('marimba', c[P[s]], t, 0.42); if (s === 4 || s === 12) { n('marimba', c[1], t, 0.2); n('marimba', c[2], t, 0.2); }
    const m = mot[(s + (bar % 2) * 8) % 16]; if (m >= 0 && bar % 8 > 1) n('marimba', 12 + tingkat(NADA.mayor, m), t, 0.4);
    if (s === 0 || s === 6 || s === 8 || s === 14) n('bas', c[0], t, 0.5); if (s === 0 || s === 8) n('duk', 0, t, 0.35); if (s % 2 === 0) n('kocok', 0, t, s % 4 ? 0.4 : 0.22); if (H > 0.4 && (s === 4 || s === 12 || s === 15)) n('tak', 2, t, 0.32); } },
  pedalaman: { bpm: 92, isi: 0.45, main(n, s, bar, t, H) {
    const O = [0, -1, 2, 4, -1, 2, 5, -1, 4, -1, 2, 0, -1, 2, 4, 2][s], g = [0, 0, -2, 0][bar % 4]; if (O >= 0) n('sape', tingkat(NADA.minor, O) + g, t, s % 4 ? 0.36 : 0.5); if (s === 0 || s === 8) n('sape', -12 + g, t, 0.45);
    const m = mot[s]; if (bar % 4 < 2 && m >= 0 && (s === 0 || s === 6 || s === 10)) n('suling', -12 + tingkat(NADA.minor, m + 2), t, 0.3);
    if (s === 0 || s === 10) n('taiko', 5, t, 0.4); if (s === 6 || s === 14) n('tak', -5, t, 0.24); if (s % 4 === 2 || H > 0.45) n('kocok', 0, t, 0.24); } },
  gunung: { bpm: 80, isi: 0.32, main(n, s, bar, t, H) {
    const r = [2, -3, -5, 0][bar % 4]; if (!s) { n('pad', r, t, 0.36); n('pad', r + 7, t, 0.24); n('pad', r + 12 + (bar % 4 ? 4 : 3), t, 0.14); n('bas', r, t, 0.36); }
    const m = mot[(s + (bar % 2) * 4) % 16]; if (m >= 0 && s % 2 === 0) n('angklung', tingkat(NADA.mayor, m) + 2, t, 0.4); if (bar % 4 === 3 && (s === 4 || s === 8)) n('suling', s === 4 ? 2 : -1, t, 0.2); if (s === 8) n('bas', r, t, 0.26); if (H > 0.35 && s % 4 === 0) n('taiko', 0, t, 0.28); if (H > 0.6 && s % 2) n('kocok', 0, t, 0.2); } },
  kota: { bpm: 116, ayun: 0.2, isi: 0.28, main(n, s, bar, t, H) {
    const c = [[2, 5, 9, 12], [-5, -1, 2, 5], [0, 4, 7, 11], [-3, 0, 4, 7]][bar % 4]; if (s === 3 || s === 6 || s === 11) for (const k of c) n('ep', k, t, 0.17); const B = { 0: 0, 3: 0, 6: 7, 8: 0, 10: 12, 14: -2 }; if (s in B) n('bas', c[0] + B[s], t, 0.55);
    if (s % 8 === 0 || s === 10) n('duk', 0, t, 0.6); if (s === 4 || s === 12) n('tak', 3, t, 0.55); if (s % 2 === 0 || H > 0.4) n('hat', 0, t, s % 4 === 2 ? 0.3 : 0.18); const m = mot[(s + (bar % 2) * 6) % 16]; if (m >= 0 && bar % 4 > 1) n('ep', 12 + tingkat(NADA.mayor, m), t, 0.28); } },
  pulau: { bpm: 100, isi: 0.5, main(n, s, bar, t, H) {
    if (!s && bar % 2 === 0) n('gong', 0, t, 0.6); const a = mot[s % 8], b = mot2[s % 8]; if (a >= 0 && s % 2 === 0) n('saron', tingkat(NADA.pelog, a) - 2, t, 0.34); if (b >= 0 && s % 2) n('saron', 12 + tingkat(NADA.pelog, b) - 2, t, 0.18);
    if (s === 0 || s === 3 || s === 6 || s === 10 || (H > 0.4 && s > 12)) n('taiko', 0, t, s ? 0.4 : 0.6); if (s === 8 || s === 14) n('taiko', 7, t, 0.32); if (s % 4 === 0) n('bas', bar % 4 === 3 ? -4 : -2, t, 0.42); if (H > 0.3 && s % 2 === 0) n('kocok', 0, t, 0.24); } },
};
const URUT = ['tambang', 'pesisir', 'pedalaman', 'gunung', 'kota', 'pulau'];

// ---------- lapis 2: suara alam ----------
// hamparan suara terus-menerus: [jenis saringan, frekuensi, Q, volume]
const HAMPAR = { ombak: ['lowpass', 620, 0.3, 0.7], angin: ['bandpass', 420, 0.9, 0.55], daun: ['bandpass', 4200, 0.5, 0.2], sungai: ['bandpass', 1500, 0.6, 0.24], kota: ['lowpass', 210, 0.5, 0.75], mesin: ['lowpass', 120, 1.2, 1.0], lava: ['lowpass', 95, 1.5, 1.4], hujan: ['highpass', 2600, 0.3, 0.16] };
// bunyi sesekali: [lokasi, jeda min, jeda maks, volume, sampel, naik turun nada, arah]
const SESEKALI = [
  ['laut', 3.5, 6.5, 0.75, 'deburan', 0.12, 'laut'], ['laut', 5, 11, 0.55, 'camar', 0.16, ''], ['laut', 28, 50, 0.25, 'lonceng', 0.05, 'laut'],
  ['hutan', 2, 6, 0.3, 'cuit', 0.25, ''], ['hutan', 6, 13, 0.3, 'siul', 0.2, ''], ['hutan', 3, 7, 0.5, 'kresek', 0.2, ''], ['hutan', 18, 34, 0.55, 'singa', 0.08, ''], ['hutan', 14, 28, 0.32, 'kahau', 0.12, ''], ['hutan', 3, 6, 0.24, 'jangkrik', 0.08, ''],
  ['gunung', 13, 26, 0.32, 'elang', 0.08, ''], ['gunung', 11, 24, 0.4, 'kerikil', 0.2, 'bukit'], ['gunung', 7, 15, 0.16, 'siul', 0.12, ''],
  ['kota', 6, 14, 0.24, 'klakson', 0.14, ''], ['kota', 5, 11, 0.4, 'motor', 0.16, ''], ['kota', 14, 28, 0.26, 'ting', 0.06, ''],
  ['api', 2.5, 6, 0.42, 'gelembung', 0.3, 'bukit'], ['api', 13, 26, 0.6, 'gemuruh', 0.12, 'bukit'],
  ['tambang', 13, 26, 0.13, 'mundur', 0.03, 'tengah'], ['tambang', 7, 16, 0.2, 'besi', 0.25, 'tengah'], ['kebun', 4, 10, 0.3, 'cuit', 0.2, ''], ['kebun', 26, 55, 0.32, 'ayam', 0.08, ''],
];

const S = {}; let A = null, mus, amb, L = {}, step = 0, nextT = 0, tema = 'menu', mau = 'menu', mauT = 0, loc = {}, pos = null, jadwalS = [], cekT = 0, embus = 0.5;
export function pasang(ctx, keluaran) {
  A = ctx; mus = A.createGain(); mus.gain.value = 0.34; mus.connect(keluaran); amb = A.createGain(); amb.gain.value = 0.62; amb.connect(keluaran);
  const n = A.createBuffer(1, SR * 5, SR), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = der(); const src = A.createBufferSource(); src.buffer = n; src.loop = true; src.start();
  for (const [k, [ty, f, q]] of Object.entries(HAMPAR)) { const b = A.createBiquadFilter(), g = A.createGain(); b.type = ty; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; src.connect(b); b.connect(g); g.connect(amb); L[k] = g.gain; }
  jadwalS = SESEKALI.map(([, a, b]) => A.currentTime + 0.8 + rnd() * b * 0.6); nextT = A.currentTime + 0.15;
  const simpan = (k, d) => { const b = A.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); S[k] = b; };
  // dihitung di thread terpisah supaya gambar tidak tersendat; browser lama mencicil di thread utama
  const cicil = () => { const antre = Object.keys(RESEP).filter((k) => !S[k]); let kerja = null, k; (function lagi() { const t0 = performance.now(); while (performance.now() - t0 < 5) { if (!kerja) { k = antre.shift(); if (!k) return; kerja = buat(k); } const h = kerja.next(); if (h.done) { simpan(k, h.value); kerja = null; } } setTimeout(lagi, 16); })(); };
  try { const w = new Worker(new URL('./sampel.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data: [k, d] }) => (k ? simpan(k, d) : w.terminate()); w.onerror = (e) => { e.preventDefault?.(); w.terminate(); cicil(); }; w.postMessage(1); } catch { cicil(); }
}
function bunyi(k, nada, t, v, bus = mus, pan = 0) { if (!S[k]) return; const s = A.createBufferSource(), g = A.createGain(); s.buffer = S[k]; s.playbackRate.value = Math.pow(2, nada / 12); g.gain.value = v; s.connect(g); if (pan && A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = clamp(pan, -0.85, 0.85); g.connect(p); p.connect(bus); } else g.connect(bus); s.start(Math.max(t, A.currentTime)); }

// Posisi pemain menentukan apa yang terdengar. x kosong = layar menu.
export function setLokasi(x, z, hujan) { pos = x == null ? null : { x, z, hujan }; }
function hitung() {
  loc = { laut: 0, hutan: 0, gunung: 0, kota: 0, api: 0, tambang: 0.25, kebun: 0.8, sungai: 0, reg: 0, arah: {} }; if (!pos) return; const { x, z } = pos, w = REG.map((q, i) => (i ? clamp(1 - (hyp(x - q.x, z - q.z) - q.r + 6) / 28, 0, 1) : 0)), w0 = 1 - Math.max(...w), r = hyp(x, z); let b = 0; for (let i = 1; i < 6; i++) if (w[i] > w[b]) b = i;
  loc.reg = w[b] > 0.5 ? b : 0; loc.hutan = w[2]; loc.gunung = w[3]; loc.kota = w[4]; loc.api = w[5] * clamp(1.15 - hyp(x - BUKIT[5].x, z - BUKIT[5].z) / 75, 0.3, 1);
  for (const i of [1, 5]) loc.laut = Math.max(loc.laut, w[i] * clamp(1 - (REG[i].laut - uOf(i, x, z)) / 100, 0.35, 1) * (i === 5 ? 0.6 : 1));
  loc.tambang = w0 * clamp(1.1 - (r - 12) / 48, 0, 1); loc.kebun = w0 * clamp((r - 24) / 30, 0, 1); loc.sungai = w0 * Math.max(clamp(1 - (Math.abs(x - riverX(z)) - 3) / 20, 0, 1), clamp(1 - (hyp(x - LAKE.x, z - LAKE.z) - 9) / 16, 0, 1) * 0.6);
  const ke = (px) => clamp((px - x) / 45, -0.8, 0.8); loc.arah = { tengah: ke(0), bukit: b ? ke(BUKIT[b].x) : 0, laut: b ? ke(lok(b, 62, 0).x) : 0 };
}
export function tick(heat, jauh = 0.18) {
  const T = A.currentTime;
  if (T >= cekT) {
    cekT = T + 0.2; hitung(); const m = pos ? URUT[loc.reg] : 'menu'; if (m !== mau) { mau = m; mauT = T + (m === 'menu' || tema === 'menu' ? 0 : 1.6); } embus = clamp(embus + der() * 0.12, 0.15, 1);
    const V = { ombak: loc.laut * (0.55 + 0.45 * sin(T * 0.85)), angin: Math.max(loc.gunung * (0.35 + embus * 0.65), loc.laut * 0.3, loc.api * 0.2, 0.05 + embus * 0.05), daun: Math.max(loc.hutan * (0.25 + embus * 0.75), loc.kebun * embus * 0.25), sungai: Math.max(loc.sungai, loc.hutan * 0.12), kota: loc.kota, mesin: loc.tambang * (0.8 + 0.2 * sin(T * 2.3)), lava: loc.api, hujan: pos?.hujan ? 1 : 0 };
    for (const k in V) L[k].setTargetAtTime(V[k] * HAMPAR[k][3], T, 0.5);
    SESEKALI.forEach(([di, a, b, v, k, naik, arah], i) => { if (T < jadwalS[i]) return; jadwalS[i] = T + a + rnd() * (b - a); const q = loc[di]; if (q < 0.12) return; bunyi(k, der() * naik * 12, T + rnd() * 0.15, v * q * (0.7 + rnd() * 0.3), amb, arah ? loc.arah[arah] + der() * 0.15 : der() * 0.8); });
  }
  if (nextT < T - 0.3) nextT = T + 0.05;
  while (nextT < T + jauh) {
    const s = step % 16; if (!s && mau !== tema && T >= mauT) { tema = mau; step = 0; mot = motif(TEMA[tema].isi); mot2 = motif(TEMA[tema].isi); } else if (step % 64 === 0) { mot = motif(TEMA[tema].isi); mot2 = motif(TEMA[tema].isi); }
    const K = TEMA[tema], d = 60 / (K.bpm + heat * 22) / 4; K.main(bunyi, s, (step >> 4) % 8, nextT + (s % 2 ? d * (K.ayun || 0) : 0), heat); nextT += d; step++;
  }
}
// musik mengalah sebentar saat ada kejadian besar di dekat pemain
export const redam = (q) => mus.gain.setTargetAtTime(0.34 * (1 - 0.55 * q), A.currentTime, 0.4);
export const sampel = S;
export const keadaan = () => ({ tema, mau, loc, sampel: Object.keys(S).length });
