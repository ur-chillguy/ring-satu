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

// [lama detik, pembuat fungsi gelombang]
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
  lonceng: [3, () => (t) => { let s = 0; for (const o of [0, 0.7]) if (t > o) s += seri(620, t - o, [[1, 0.2, 1.8], [2.0, 0.13, 2.5], [2.98, 0.1, 3.5], [4.2, 0.06, 6]]); return s * Math.min(1, 3 - t); }],
};

export function* buat(k) { const [lama, f] = RESEP[k], g = f(), d = new Float32Array(Math.ceil(lama * SR)); for (let i = 0; i < d.length; i++) { d[i] = g(i / SR); if (i % 400 === 399) yield; } return d; }
if (typeof document === 'undefined' && typeof postMessage === 'function') onmessage = () => { for (const k in RESEP) { const g = buat(k); let h; while (!(h = g.next()).done); postMessage([k, h.value], [h.value.buffer]); } postMessage([]); };
