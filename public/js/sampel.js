// Resep semua bunyi musik dan alam. Tiap bunyi dihitung sekali jadi sampel pendek, tanpa file audio.
// File ini juga dijalankan sebagai Web Worker oleh suasana.js.
export const SR = 24000;
const { sin, exp, random: rnd, PI } = Math, der = () => rnd() * 2 - 1, W = 2 * PI;
const env = (t, a, d, k = 5) => (t < a ? t / a : exp(-(t - a) * k / d));
const seri = (f, t, L) => { let s = 0; for (const [r, v, k] of L) s += v * sin(W * f * r * t) * exp(-k * t); return s; };
// fase kumulatif untuk nada yang meluncur
const luncur = (F, B) => { let p = 0; return (t) => { p += F(t) / SR; return B(p, t); }; };
const kaya = (p, n, m) => { let s = 0; for (let i = 1; i <= n; i++) s += sin(W * p * i) / Math.pow(i, m); return s; };
const lp = (c) => { let y = 0; const a = 1 - exp(-W * c / SR); return (x) => (y += (x - y) * a); };

// ---------- suara manusia: pita suara (gergaji halus) lewat tiga resonansi mulut ----------
const reso = () => { let y1 = 0, y2 = 0, x1 = 0, x2 = 0, a = 0, b = 0, g = 0; return { set(f, B) { const q = exp(-PI * B / SR); a = 2 * q * Math.cos(W * f / SR); b = q * q; g = (1 - b) / 2; }, go(x) { const y = g * (x - x2) + a * y1 - b * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; } }; };
const MULUT = { a: [760, 1280, 2550, 1], i: [310, 2250, 2950, 0.8], u: [340, 820, 2300, 0.8], o: [520, 930, 2450, 1], e: [500, 1850, 2550, 0.9], n: [270, 1250, 2300, 0.4], l: [370, 1150, 2500, 0.55] }, LETUP = { t: 3900, p: 900, k: 1900 }, DESIS = { s: 6200, h: 1500 };
// kata = [[bunyi, lama], ...] -> titik kunci [t, f1, f2, f3, suara, desis, frekuensi desis]
function eja(K, m = 1) { const P = []; let t = 0; const V = (i, s) => { for (; i >= 0 && i < K.length; i += s) if (MULUT[K[i][0]]) return MULUT[K[i][0]]; return MULUT.a; }; K.forEach(([c, d], i) => { const v = MULUT[c], e = Math.min(0.03, d * 0.3); if (v) for (const q of [t + e, t + d - e]) P.push([q, v[0] * m, v[1] * m, v[2] * m, v[3], 0, 3000]); else { const a = V(i, -1), b = V(i, 1), x = a.map((z) => z * m), y = b.map((z) => z * m); if (LETUP[c]) { const f = LETUP[c]; P.push([t + 0.012, x[0], x[1], x[2], 0, 0, f], [t + d - 0.022, y[0], y[1], y[2], 0, 0, f], [t + d - 0.016, y[0], y[1], y[2], 0, 0.9, f], [t + d, y[0], y[1], y[2], 0.25, 0.15, f]); } else P.push([t + e, y[0], y[1], y[2], 0, 0.6, DESIS[c]], [t + d - e, y[0], y[1], y[2], 0, 0.6, DESIS[c]]); } t += d; }); return P; }
function ucap(K, F, { m = 1, serak = 0.05, t0 = 0 } = {}) { const P = eja(K, m), A = reso(), B = reso(), C = reso(), H = reso(), h = lp(3200), akhir = P[P.length - 1][0] + 0.05; let p = rnd(), i = 0, n = 0, k = P[0], j = 0; return (T) => { const t = T - t0; if (t < 0 || t > akhir) return 0; if (n++ % 24 === 0) { while (i < P.length - 1 && P[i + 1][0] <= t) i++; const a = P[i], b = P[Math.min(i + 1, P.length - 1)], u = b[0] > a[0] ? Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))) : 0; k = a.map((x, q) => x + (b[q] - x) * u); A.set(k[1], 90); B.set(k[2], 120); C.set(k[3], 190); H.set(Math.min(k[6], 9000), 1500); j = der() * 0.02; } p += F(t) * (1 + j * (1 + serak * 6)) / SR; const u = p % 1, e = Math.min(1, t / 0.015) * Math.min(1, (akhir - t) / 0.05), x = h((1 - 2 * u) * (1 - 0.4 * u)) + der() * serak; return (k[4] * (A.go(x) * 1.5 + B.go(x) * 1.25 + C.go(x) * 0.75) + H.go(der()) * k[5] * 0.7) * e; }; }
const nadaNaik = (f, a) => (t) => { let i = 0; while (i < a.length - 1 && a[i + 1][0] <= t) i++; const b = a[Math.min(i + 1, a.length - 1)], c = a[i], u = b[0] > c[0] ? Math.min(1, Math.max(0, (t - c[0]) / (b[0] - c[0]))) : 0; return f * (c[1] + (b[1] - c[1]) * u) * (1 + 0.012 * sin(W * 5.5 * t)); };
// banyak orang mengucapkan hal yang sama, tidak pas berbarengan
const koor = (n, K, nada, { acak = 0.14, serak = 0.12, f = 150 } = {}) => { const L = Array.from({ length: n }, (_, i) => { const w = i % 3 === 2; return ucap(K, nadaNaik((w ? f * 1.62 : f) * (0.86 + rnd() * 0.3), nada), { m: w ? 1.16 : 0.96 + rnd() * 0.08, serak, t0: rnd() * acak }); }); return (t) => { let s = 0; for (const g of L) s += g(t); return s / Math.sqrt(n); }; };
// orang ramai bicara sendiri-sendiri
const riuh = (n, lama, f, cepat, serak) => { const L = Array.from({ length: n }, (_, i) => { const K = [], w = i % 3 === 2, H = 'aioueaaoe', C = 'nlktpsh'; let t = 0; while (t < lama - 0.4) { const d = cepat * (0.6 + rnd()); K.push([C[(rnd() * 7) | 0], 0.05 + rnd() * 0.03], [H[(rnd() * 9) | 0], d]); t += d + 0.065; } const g = f * (w ? 1.6 : 1) * (0.85 + rnd() * 0.35), a = rnd() * 6, b = 1.5 + rnd() * 2; return ucap(K, (t) => g * (1 + 0.16 * sin(t * b + a) + 0.05 * sin(t * 7 + a)), { m: w ? 1.15 : 0.95 + rnd() * 0.1, serak }); }), V = L.map(() => 0.5 + rnd() * 0.5); return (t) => { let s = 0; for (let i = 0; i < n; i++) s += L[i](t) * V[i]; return s / Math.sqrt(n); }; };
const TOLONG = [['t', 0.05], ['o', 0.2], ['l', 0.06], ['o', 0.46], ['n', 0.2]];

// [lama detik, pembuat fungsi gelombang, puncak setelah diratakan, detik sambungan kalau diputar berulang]
export const RESEP = {
  // alat musik, nada dasar C4 kecuali disebut
  kayu: [0.6, () => (t) => seri(261.63, t, [[1, 0.8, 11], [4, 0.28, 38]])],
  marimba: [1.1, () => (t) => seri(261.63, t, [[1, 0.8, 5.5], [3.93, 0.22, 17], [9.6, 0.09, 45]]) + (t < 0.006 ? der() * 0.12 : 0)],
  sape: [1.7, () => { const N = Math.round(SR / 261.63), b = Array.from({ length: N }, der), h = lp(9000); let i = 0; return (t) => { const j = i % N, x = b[j]; b[j] = (x + b[(j + 1) % N]) * 0.4985; i++; return h(x) * 0.8 * Math.min(1, (1.7 - t) * 5); }; }],
  suling: [1.7, () => { const n = lp(2600); return luncur((t) => 523.25 * (1 + 0.006 * sin(W * 5.2 * t) * Math.min(1, t * 2) - 0.03 * exp(-t * 28)), (p, t) => (sin(W * p) * 0.55 + sin(W * p * 2) * 0.12 + sin(W * p * 3) * 0.05 + n(der()) * 0.16) * Math.min(1, t / 0.07) * Math.min(1, (1.7 - t) / 0.55)); }],
  angklung: [1.3, () => (t) => (sin(W * 261.63 * t) * 0.45 + sin(W * 523.6 * t) * 0.4 + sin(W * 1570 * t) * 0.06) * (0.35 + 0.65 * Math.pow(Math.abs(sin(PI * 10.5 * t)), 1.5)) * Math.min(1, t / 0.03) * exp(-t * 1.7) * Math.min(1, (1.3 - t) * 5)],
  saron: [1.4, () => (t) => seri(261.63, t, [[1, 0.6, 4], [2.74, 0.25, 7], [5.38, 0.13, 15], [1.006, 0.2, 3.5]])],
  gong: [4, () => (t) => seri(82, t, [[1, 0.6, 0.9], [1.008, 0.35, 0.8], [1.51, 0.25, 1.4], [2.02, 0.2, 1.6], [2.73, 0.12, 2.4], [4.1, 0.07, 4]]) * Math.min(1, t / 0.02) * Math.min(1, 4 - t)],
  bas: [0.9, () => (t) => seri(65.41, t, [[1, 0.75, 4], [2, 0.32, 5], [3, 0.12, 8], [4, 0.06, 12]]) * Math.min(1, t / 0.006)],
  ep: [1.5, () => (t) => sin(W * 261.63 * t + 1.3 * exp(-5 * t) * sin(W * 261.63 * t) + 0.35 * exp(-22 * t) * sin(W * 3662 * t)) * 0.6 * exp(-2.6 * t) * Math.min(1, t / 0.004)],
  pad: [6, () => { const F = [130.8, 131.4, 130.2]; return (t) => { let s = 0; for (const f of F) s += sin(W * f * t) * 0.34 + sin(W * f * 2 * t) * 0.14 + sin(W * f * 3 * t) * 0.07 * (1 + sin(t)) + sin(W * f * 4 * t) * 0.03; return s * 0.55 * Math.min(1, t / 1.6) * Math.min(1, (6 - t) / 2.6); }; }],
  duk: [0.35, () => luncur((t) => 58 + 85 * exp(-t * 28), (p, t) => sin(W * p) * env(t, 0.003, 0.32))],
  tak: [0.16, () => { const h = lp(5200); return luncur((t) => 235 + 110 * exp(-t * 60), (p, t) => sin(W * p) * 0.5 * env(t, 0.002, 0.1) + h(der()) * 0.45 * env(t, 0.001, 0.05)); }],
  taiko: [0.9, () => { const h = lp(700); return luncur((t) => 62 + 48 * exp(-t * 20), (p, t) => sin(W * p) * 0.95 * env(t, 0.004, 0.8) + h(der()) * 0.7 * env(t, 0.002, 0.08)); }],
  hat: [0.07, () => { let q = 0; return (t) => { const x = der(), y = x - q; q = x; return y * 0.4 * env(t, 0.001, 0.05); }; }],
  kocok: [0.13, () => { let q = 0; return (t) => { const x = der(), y = x - q; q = x; return y * 0.35 * sin(PI * Math.min(1, t / 0.12)); }; }],
  // suara alam dan lingkungan
  camar: [1.9, () => { const C = [[0, 0.34, 1], [0.42, 0.26, 0.95], [0.74, 0.24, 0.9], [1.04, 0.22, 0.86], [1.32, 0.3, 0.8]]; let k = 0; const cr = lp(5500); return luncur((t) => { k = C.findLast((c) => t >= c[0]) || C[0]; const u = (t - k[0]) / k[1]; return k[2] * (u < 0.25 ? 880 + 2100 * u : 1405 - 520 * (u - 0.25)); }, (p, t) => { const u = (t - k[0]) / k[1]; return u > 1 ? 0 : cr(kaya(p, 6, 0.75) * (1 + 0.35 * sin(W * 62 * t))) * 0.3 * sin(PI * u); }); }],
  deburan: [4.2, () => { const a = lp(900), b = lp(4200); return (t) => { const n = der(), e = t < 1.1 ? Math.pow(t / 1.1, 2) : exp(-(t - 1.1) * 1.25), pecah = t > 0.9 ? exp(-(t - 0.9) * 1.7) : 0; return (a(n) * 1.5 * e + (n - b(n)) * 0.2 * pecah + b(n) * 0.3 * pecah) * Math.min(1, (4.2 - t) * 1.5); }; }],
  cuit: [1.1, () => { const T = [0, 0.16, 0.32, 0.55, 0.68, 0.81]; let k = 0; return luncur((t) => { k = T.findLast((c) => t >= c); const u = (t - k) / 0.11; return k < 0.5 ? 2300 + 900 * u : 3300 - 700 * u; }, (p, t) => { const u = (t - k) / 0.11; return u > 1 ? 0 : sin(W * p) * 0.35 * sin(PI * u); }); }],
  siul: [1.6, () => luncur((t) => (t < 0.5 ? 1500 + 260 * sin(t * 6) : t < 0.9 ? 2050 : 1650 - 260 * (t - 0.9)), (p, t) => (sin(W * p) + 0.12 * sin(W * 2 * p)) * 0.32 * Math.pow(Math.abs(sin(PI * (t < 0.5 ? t / 0.5 : t < 0.9 ? (t - 0.5) / 0.4 : (t - 0.9) / 0.7))), 0.6))],
  singa: [3, () => { const h = lp(620), g = lp(1500), r = lp(30); return luncur((t) => (t < 0.7 ? 85 + 75 * t / 0.7 : 138 - 24 * (t - 0.7)) * (1 + r(der()) * 0.9), (p, t) => { const e = Math.pow(sin(PI * Math.min(1, t / 3) ** 0.62), 1.3), x = kaya(p, 14, 0.55) * (0.62 + 0.38 * sin(W * 27 * t)) + der() * 0.7; return Math.tanh((h(x) * 1.2 + g(x) * 0.35) * 1.3) * 0.75 * e; }); }],
  kahau: [1.3, () => { const h = lp(1300), C = [0, 0.4, 0.75]; let k = 0; return luncur((t) => { k = C.findLast((c) => t >= c); const u = (t - k) / 0.28; return 250 + 130 * sin(PI * Math.min(1, u)); }, (p, t) => { const u = (t - k) / 0.28; return u > 1 ? 0 : h(kaya(p, 9, 0.5)) * 0.36 * sin(PI * u); }); }],
  jangkrik: [1.2, () => (t) => { const u = (t % 0.4) / 0.4; return u > 0.45 ? 0 : sin(W * 4300 * t) * 0.2 * Math.pow(Math.max(0, sin(W * 24 * t)), 2) * sin(PI * u / 0.45); }],
  kresek: [1.6, () => { let g = 0, q = 0; const h = lp(6500); return (t) => { if (rnd() < 0.006) g = rnd(); g *= 0.9965; const x = der(), y = x - q; q = x; return h(y) * 0.8 * g * sin(PI * t / 1.6); }; }],
  elang: [1.5, () => { const h = lp(5200); return luncur((t) => (t < 0.12 ? 2100 + 6500 * t : 2880 - 720 * (t - 0.12)) * (1 + 0.012 * sin(W * 38 * t)), (p, t) => h(kaya(p, 3, 1.1) + der() * 0.18) * 0.32 * Math.min(1, t / 0.05) * Math.pow(1 - t / 1.5, 0.8)); }],
  kerikil: [1.8, () => { const h = lp(2400); let g = 0, f = 700, z = 0; return (t) => { if (rnd() < 0.0012 * (1.8 - t)) { g = 0.35 + rnd() * 0.5; f = 380 + rnd() * 900; z = 0; } g *= 0.9972; z++; return (sin(W * f * z / SR) * 0.5 + h(der()) * 0.7) * g * Math.min(1, (1.8 - t) * 4); }; }],
  klakson: [0.75, () => { const h = lp(2300); return (t) => { const n = t < 0.2 || (t > 0.3 && t < 0.7); return n ? h(kaya(415 * t, 7, 0.7) + kaya(523 * t, 7, 0.7)) * 0.2 * Math.min(1, (t < 0.2 ? Math.min(t, 0.2 - t) : Math.min(t - 0.3, 0.7 - t)) * 60) : 0; }; }],
  motor: [3.2, () => { const h = lp(1500); return luncur((t) => (t < 1.5 ? 118 : 118 - 26 * Math.min(1, (t - 1.5) * 2.2)) + 3 * sin(t * 9), (p, t) => h(kaya(p, 11, 0.45) + der() * 0.5) * 0.4 * exp(-Math.pow((t - 1.6) / 0.62, 2))); }],
  ting: [1.6, () => (t) => { let s = 0; for (const o of [0, 0.22, 0.44]) if (t > o) s += seri(1760, t - o, [[1, 0.22, 5], [2.76, 0.1, 9], [5.4, 0.04, 16]]); return s; }],
  ayam: [1.9, () => { const h = lp(3200); const C = [[0, 0.16, 620], [0.22, 0.16, 760], [0.44, 0.3, 900], [0.8, 0.95, 840]]; let k = C[0]; return luncur((t) => { k = C.findLast((c) => t >= c[0]); const u = (t - k[0]) / k[1]; return k[2] * (1 + 0.16 * sin(PI * Math.min(1, u)) - (k[1] > 0.5 ? 0.3 * u * u : 0)); }, (p, t) => { const u = (t - k[0]) / k[1]; return u > 1 ? 0 : h(kaya(p, 7, 0.6)) * 0.28 * Math.pow(sin(PI * u), 0.6); }); }],
  mundur: [2, () => (t) => (t % 0.66 < 0.32 ? sin(W * 1180 * t) * 0.25 * Math.min(1, Math.min(t % 0.66, 0.32 - (t % 0.66)) * 90) : 0)],
  besi: [1.4, () => (t) => seri(210, t, [[1, 0.3, 5], [2.32, 0.28, 7], [3.85, 0.22, 9], [6.1, 0.14, 13]]) + der() * 0.35 * exp(-t * 40)],
  gelembung: [1.5, () => { const T = [0, 0.23, 0.41, 0.72, 0.9]; let k = 0; return luncur((t) => { k = T.findLast((c) => t >= c); return 95 + k * 60 + 620 * (t - k); }, (p, t) => { const u = (t - k) / 0.2; return u > 1 ? 0 : sin(W * p) * 0.6 * sin(PI * u); }); }],
  gemuruh: [4.5, () => { const a = lp(120), b = lp(240); let g = 0.6; return (t) => { if (rnd() < 0.0006) g = 0.5 + rnd() * 0.5; return Math.tanh((a(der()) * 9 + b(der()) * 3) * g) * 0.8 * Math.min(1, t * 2.5) * exp(-t * 0.8) * Math.min(1, 4.5 - t); }; }],
  // punya tempat di peta: kendaraan, bencana, warga
  diesel: [2.4, () => { const h = lp(1500), g = lp(260); return luncur((t) => 27 + 0.5 * sin(W * 1.25 * t), (p, t) => { const u = p % 1, v = (p * 3) % 1; return g(kaya(p, 16, 0.3)) * 1.1 + h(der()) * (0.5 * exp(-u * 8) + 0.3 * exp(-v * 9)) + sin(W * 1450 * t) * 0.012; }); }, 0.85, 0.3],
  klaksonTruk: [1.3, () => { const h = lp(1700); return (t) => h(kaya(185 * t, 9, 0.6) + kaya(233 * t, 9, 0.6)) * Math.min(1, t / 0.03) * Math.min(1, Math.max(0, 1.25 - t) / 0.12) * (t > 0.32 && t < 0.42 ? 0.05 : 1); }, 0.8],
  ledak: [4.6, () => { const a = lp(110), b = lp(700), c = lp(3800), d = lp(300); let g = 0; return (t) => { const n = der(); if (rnd() < 0.0022 * exp(-t * 0.8)) g = 0.4 + rnd() * 0.6; g *= 0.996; return Math.tanh((c(n) * 1.5 * exp(-t * 16) + b(n) * 2.8 * exp(-t * 3.6) + a(n) * 11 * exp(-t * 1.15) + sin(W * (34 * t + 9 * (1 - exp(-t * 7)))) * 1.1 * exp(-t * 2)) * 1.3) + d(der()) * g * 1.5 * Math.min(1, t * 2); }; }, 1],
  hantam: [1.3, () => { const a = lp(420), b = lp(2600); return luncur((t) => 46 + 70 * exp(-t * 18), (p, t) => sin(W * p) * exp(-t * 6) + a(der()) * 1.8 * exp(-t * 8) + b(der()) * 0.6 * exp(-t * 22)); }, 0.95],
  pecah: [1.3, () => { const L = Array.from({ length: 16 }, () => [rnd() * 0.45, 2200 + rnd() * 5200, 9 + rnd() * 16, 0.2 + rnd() * 0.5]); return (t) => { let s = der() * 0.8 * exp(-t * 26); for (const [o, f, k, v] of L) if (t > o) s += sin(W * f * (t - o)) * v * exp(-(t - o) * k); return s; }; }, 0.7],
  kentongan: [2, () => (t) => { let s = 0; for (const o of [0, 0.17, 0.34, 0.51, 0.85, 1.02, 1.19, 1.36]) if (t > o) s += seri(520, t - o, [[1, 0.6, 26], [1.73, 0.35, 34], [3.1, 0.15, 60]]); return s; }, 0.8],
  sirine: [3.5, () => { const h = lp(2600); return luncur((t) => 430 + 390 * Math.pow(sin(PI * t / 3.5), 0.8), (p, t) => h(kaya(p, 5, 1)) * Math.min(1, t * 6) * Math.min(1, (3.5 - t) * 3)); }, 0.7],
  apiL: [4, () => { const a = lp(260), b = lp(1200), c = lp(6000); let g = 0; return (t) => { if (rnd() < 0.0016) g = 0.3 + rnd() * 0.7; g *= 0.985; const n = der(); return a(n) * 2.2 * (0.8 + 0.2 * sin(t * 7)) + b(n) * 0.35 + c(der()) * g * 1.3; }; }, 0.75, 0.4],
  arus: [5, () => { const a = lp(180), b = lp(900), c = lp(4500); return (t) => { const n = der(), m = 0.75 + 0.25 * sin(W * 0.4 * t); return a(n) * 3.6 * m + b(n) * 0.9 + (n - c(n)) * 0.16 * (1.6 - m); }; }, 0.85, 0.5],
  pusar: [5, () => { const R = reso(), Q = reso(), a = lp(200); let i = 0; return (t) => { if (i++ % 24 === 0) { const k = 1 + 0.4 * sin(W * 0.4 * t) + 0.18 * sin(W * 1.4 * t); R.set(430 * k, 90); Q.set(860 * k, 160); } const n = der(); return R.go(n) * 5 + Q.go(n) * 2.6 + a(n) * 1.4; }; }, 0.8, 0.5],
  gempaL: [5, () => { const a = lp(70), b = lp(170), c = lp(900); let g = 0; return (t) => { if (rnd() < 0.0007) g = 0.4 + rnd() * 0.6; g *= 0.9985; return Math.tanh((a(der()) * 13 + b(der()) * 5) * (0.75 + 0.25 * sin(W * 6 * t)) * 0.5) + c(der()) * g; }; }, 0.85, 0.5],
  tolongL: [1.2, () => ucap(TOLONG, nadaNaik(172, [[0, 1], [0.25, 1.1], [0.42, 1.5], [0.75, 1.42], [1, 1.05]]), { serak: 0.1 }), 0.8],
  tolongP: [1.2, () => ucap(TOLONG, nadaNaik(285, [[0, 1], [0.25, 1.12], [0.42, 1.55], [0.75, 1.45], [1, 1.1]]), { m: 1.17, serak: 0.1 }), 0.75],
  pak: [0.95, () => ucap([['p', 0.05], ['a', 0.17], ['k', 0.1], ['p', 0.12], ['a', 0.3], ['k', 0.08]], nadaNaik(165, [[0, 1.05], [0.2, 1.2], [0.42, 1.5], [0.8, 1.15]])), 0.75],
  sini: [0.85, () => ucap([['s', 0.11], ['i', 0.14], ['n', 0.07], ['i', 0.4]], nadaNaik(255, [[0, 1], [0.28, 1.15], [0.45, 1.45], [0.75, 1.2]]), { m: 1.15 }), 0.7],
  woi: [0.65, () => ucap([['u', 0.08], ['o', 0.24], ['i', 0.22]], nadaNaik(180, [[0, 1], [0.15, 1.5], [0.5, 1.1]]), { serak: 0.12 }), 0.75],
  makasih: [1, () => ucap([['n', 0.06], ['a', 0.12], ['k', 0.08], ['a', 0.13], ['s', 0.11], ['i', 0.34]], nadaNaik(235, [[0, 1], [0.35, 1.2], [0.55, 1.4], [0.85, 1.15]]), { m: 1.13 }), 0.7],
  tolak: [1, () => koor(7, [['t', 0.05], ['o', 0.17], ['l', 0.05], ['a', 0.3], ['k', 0.09]], [[0, 1], [0.2, 1.05], [0.32, 1.35], [0.6, 1.2]], { acak: 0.09, f: 165 }), 0.85],
  huu: [2, () => koor(8, [['h', 0.09], ['u', 1.5]], [[0, 1.25], [0.4, 1.3], [1.6, 0.8]], { acak: 0.25, f: 155 }), 0.75],
  hore: [1.6, () => koor(7, [['h', 0.06], ['o', 0.2], ['l', 0.05], ['e', 0.85]], [[0, 1], [0.25, 1.2], [0.45, 1.75], [1.15, 1.45]], { acak: 0.18, f: 170 }), 0.75],
  yah: [1.5, () => koor(5, [['i', 0.07], ['a', 0.95], ['h', 0.12]], [[0, 1.3], [0.2, 1.25], [1.1, 0.72]], { acak: 0.2, f: 150 }), 0.7],
  massa: [6, () => riuh(10, 6, 150, 0.13, 0.08), 0.75, 0.6],
  amuk: [6, () => { const g = riuh(13, 6, 235, 0.3, 0.3), h = lp(900); return (t) => Math.tanh(g(t) * 2.4) * 0.8 + h(der()) * 0.25; }, 0.85, 0.6],
  lonceng: [3, () => (t) => { let s = 0; for (const o of [0, 0.7]) if (t > o) s += seri(620, t - o, [[1, 0.2, 1.8], [2.0, 0.13, 2.5], [2.98, 0.1, 3.5], [4.2, 0.06, 6]]); return s * Math.min(1, 3 - t); }],
};

export function* buat(k) {
  const [lama, f, puncak, sambung = 0] = RESEP[k], g = f(), n = Math.ceil(lama * SR), m = Math.ceil(sambung * SR), d = new Float32Array(n + m); for (let i = 0; i < d.length; i++) { d[i] = g(i / SR); if (i % 400 === 399) yield; }
  if (m) for (let i = 0; i < m; i++) { const u = i / m; d[i] = d[i] * Math.sqrt(u) + d[n + i] * Math.sqrt(1 - u); } // ekor dilebur ke awal supaya sambungannya mulus
  const h = m ? d.slice(0, n) : d; if (puncak) { let p = 0; for (const x of h) p = Math.max(p, Math.abs(x)); if (p) for (let i = 0; i < n; i++) h[i] *= puncak / p; } return h;
}
if (typeof document === 'undefined' && typeof postMessage === 'function') onmessage = () => { for (const k in RESEP) { const g = buat(k); let h; while (!(h = g.next()).done); postMessage([k, h.value], [h.value.buffer]); } postMessage([]); };
