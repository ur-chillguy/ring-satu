// Suara yang punya tempat di peta: makin dekat makin keras dan jernih, makin jauh makin pelan dan teredam.
// Truk, ledakan, bencana, dan suara warga. Posisi pemain = telinga.
import { REG, BUKIT, HALTE, VILLAGES, R_ROAD, clamp, hyp, uOf } from '../shared/world.js';
import { NPC, WARGA } from '../shared/config.js';

const rnd = Math.random, em = {}, giliran = {}, truk = new Map();
let A = null, bus, S, D = null, px = 0, pz = 0, lalu = 0, redup = 0;
export function pasang(ctx, keluaran, sampel) { A = ctx; S = sampel; bus = A.createGain(); bus.gain.value = 0.85; bus.connect(keluaran); }
// { x, z, T, s, v }: posisi telinga, waktu permainan, keadaan dari server, dan pemain/truk yang terlihat
export function setDunia(d) { D = d; if (d) { px = d.x; pz = d.z; } }

const kuat = (d, R, k = 1.6) => Math.pow(clamp(1 - d / R, 0, 1), k), jernih = (q) => 380 + 9500 * q * q, arah = (x) => clamp((x - px) / 26, -0.8, 0.8);
const tiap = (id, a, b) => { const T = A.currentTime; if (T < (giliran[id] || 0)) return false; giliran[id] = T + a + rnd() * (b - a); return true; };
const panner = (v) => { if (!A.createStereoPanner) return null; const p = A.createStereoPanner(); p.pan.value = v; return p; };

// bunyi sekali di titik (x, z)
export function di(k, x, z, { v = 0.6, R = 40, nada = 0, min = 0, tunda = 0 } = {}) {
  if (!A || !D || !S[k]) return; const d = hyp(x - px, z - pz), q = Math.max(kuat(d, R), min); if (q < 0.015) return;
  const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(), p = panner(arah(x)); s.buffer = S[k]; s.playbackRate.value = Math.pow(2, nada / 12); f.type = 'lowpass'; f.frequency.value = jernih(Math.max(kuat(d, R, 1), min)); g.gain.value = v * q; s.connect(f); f.connect(g); if (p) { g.connect(p); p.connect(bus); } else g.connect(bus); s.start(A.currentTime + (tunda ? Math.min(0.6, d / 190) : 0));
}
// bunyi terus-menerus yang volumenya diatur tiap saat; dimatikan sendiri kalau sudah senyap
function terus(id, k, v, x = px, q = 1, laju = 1) {
  const T = A.currentTime; let e = em[id]; if (!e) { if (v < 0.01 || !S[k]) return; e = em[id] = { s: A.createBufferSource(), f: A.createBiquadFilter(), g: A.createGain(), p: panner(0), t: T }; e.s.buffer = S[k]; e.s.loop = true; e.f.type = 'lowpass'; e.f.frequency.value = jernih(q); e.g.gain.value = 0; e.s.connect(e.f); e.f.connect(e.g); if (e.p) { e.g.connect(e.p); e.p.connect(bus); } else e.g.connect(bus); e.s.playbackRate.value = laju; e.s.start(T, rnd() * S[k].duration); }
  e.pakai = true; if (v > 0.01) e.t = T; e.g.gain.setTargetAtTime(v, T, 0.12); e.f.frequency.setTargetAtTime(jernih(q), T, 0.12); e.s.playbackRate.setTargetAtTime(laju, T, 0.15); e.p?.pan.setTargetAtTime(arah(x), T, 0.12);
}
const suaraDesa = (i) => ((i * 7) % 9) - 3; // tiap desa punya nada suara sendiri

export function tick(hidup) {
  const T = A.currentTime, dt = T - lalu; if (dt < 0.09) return redup; lalu = T; for (const k in em) em[k].pakai = false; let ramai = 0;
  if (hidup && D && D.s.me) {
    const { s, v } = D, t = D.T, fase = s.me[1], di2 = (x, z) => hyp(x - px, z - pz), dekat = (L, f) => { let b = null, m = 1e9; for (const o of L) { const [x, z] = f(o), d = di2(x, z); if (d < m) { m = d; b = [x, z, d, o]; } } return b; };
    const dalam = (r) => clamp(1 - (hyp(px - REG[r].x, pz - REG[r].z) - REG[r].r) / 30, 0, 1);

    // dump truck: dua yang terdekat, nada naik saat mendekat dan turun saat menjauh
    const L = v.trucks.map((k) => { const x = Math.cos(k.a) * R_ROAD, z = Math.sin(k.a) * R_ROAD, d = di2(x, z), l = truk.get(k.id) || { x, z, d }, sp = Math.min(20, hyp(x - l.x, z - l.z) / Math.max(dt, 0.05)), ke = clamp((l.d - d) / Math.max(dt, 0.05), -20, 20); truk.set(k.id, { x, z, d }); return { id: k.id, x, z, d, sp, ke }; }).sort((a, b) => a.d - b.d);
    for (const k of L.slice(0, 2)) { const q = kuat(k.d, 48, 1.7); terus('truk' + k.id, 'diesel', q * (k.sp > 1 ? 1 : 0.6), k.x, kuat(k.d, 48, 1), 0.74 + Math.min(0.34, k.sp * 0.028) + k.ke * 0.006); }
    const k0 = L[0]; if (k0 && k0.d < 13 && k0.ke > 2.5 && fase === 'kerja' && tiap('klakson', 5, 9)) di('klaksonTruk', k0.x, k0.z, { v: 0.7, R: 34 });
    const sopir = dekat(v.players.filter((p) => p.st === 2), (p) => [p.x, p.z]); if (sopir) terus('air', 'diesel', 0.7 * kuat(sopir[2], 40), sopir[0], kuat(sopir[2], 40, 1), 1.12);

    // peristiwa dan bencana
    for (const e of s.es || []) {
      const r = e.r > 0 ? e.r : 0, w = dalam(r), H = HALTE[r];
      if (e.k === 'blast') { if (tiap('sirine', 3.4, 3.6)) di('sirine', 0, 0, { v: 0.5, R: 95, min: 0.08 }); }
      else if (e.k === 'tsunami' && w > 0) {
        const q = REG[r], f = t < e.tO ? q.r + 12 + (e.tO - t) * 2.4 : q.r - (t - e.tO) / e.dO * 2 * q.r, lewat = t > e.tO + e.dO, d = Math.abs(f - uOf(r, px, pz)), n = lewat ? 0.12 : Math.max(0.18, kuat(d, 75, 1.2)); terus('tsunami', 'arus', 1.5 * n * w, q.x + f * q.c, lewat ? 0.3 : kuat(d, 75, 0.7), 0.62 + n * 0.2); ramai = Math.max(ramai, lewat ? 0 : n * w);
        if (t < e.tO && tiap('sirine', 3.4, 3.6)) di('sirine', H.x, H.z, { v: 0.6, R: 100, min: 0.12 * w });
      } else if (e.k === 'banjir' && w > 0) terus('banjir', 'arus', 0.42 * w, H.x, 0.62, 0.95);
      else if (e.k === 'letusan' && w > 0) { const B = BUKIT[r] || H, d = di2(B.x, B.z), aktif = t < e.e - e.T + 20; terus('letusan', 'gempaL', w * (aktif ? 1 : 0.35) * (0.35 + 0.75 * kuat(d, 80)), B.x, 0.3 + kuat(d, 80, 1) * 0.5); ramai = Math.max(ramai, 0.5 * w); if (aktif && tiap('letus', 2.6, 5)) di('ledak', B.x, B.z, { v: 0.9, R: 110, nada: -4 - rnd() * 4, min: 0.1 * w, tunda: 1 }); }
      else if (e.k === 'gempa' && w > 0) { const n = e.ph ? 0 : 1; terus('gempa', 'gempaL', 1.1 * w * n, px, 0.5); ramai = Math.max(ramai, 0.6 * w * n); if (n && tiap('retak', 1.2, 2.6)) di('kerikil', px + (rnd() - 0.5) * 30, pz, { v: 0.7, R: 60 }); }
      else if (e.k === 'rembuk' && e.x != null) { const d = di2(e.x, e.z); terus('rembuk', 'massa', 0.4 * kuat(d, 34), e.x, kuat(d, 34, 1)); }
      if (e.k === 'kebakaran' && e.v != null) { const V = VILLAGES[e.v]; if (tiap('kentong', 3.2, 5)) di('kentongan', V.x, V.z, { v: 0.6, R: 70, min: 0.08 * w }); if (tiap('tolongApi', 2.4, 4.4)) di(rnd() < 0.5 ? 'tolongP' : 'tolongL', V.x, V.z, { v: 0.75, R: 48, nada: rnd() * 3 - 1 }); }
      if (['banjir', 'longsor', 'karhutla'].includes(e.k) && w > 0.5 && tiap('kentong', 7, 11)) di('kentongan', H.x, H.z, { v: 0.45, R: 75, min: 0.1 });
      if (e.k === 'hujan' && tiap('guntur', 8, 17)) di('gemuruh', px + (rnd() - 0.5) * 50, pz - 40, { v: 1, R: 110, nada: rnd() * 5 });
    }
    const a = dekat(s.ap || [], (o) => [o[1], o[2]]); if (a) { const n = (s.ap || []).filter((o) => di2(o[1], o[2]) < 14).length; terus('api', 'apiL', Math.min(1.1, 0.75 + n * 0.05) * kuat(a[2], 38), a[0], kuat(a[2], 38, 1)); }
    const N = (k) => dekat(v.npc.filter((n) => NPC[n.k] === k), (n) => [n.x, n.z]), pt = N('puting'), bl = N('bola'), mt = N('motor'), mo = N('monyet'), pr = N('preman') || N('provokator');
    if (pt) { const q = kuat(pt[2], 55, 1.3); terus('puting', 'pusar', 1.2 * q, pt[0], kuat(pt[2], 55, 0.8), 0.8 + q * 0.45); ramai = Math.max(ramai, q * 0.7); }
    if (bl) terus('bola', 'gempaL', 1.1 * kuat(bl[2], 36), bl[0], kuat(bl[2], 36, 0.8), 1.5);
    if (mt && mt[2] < 16 && tiap('motorDekat', 2.2, 3)) di('motor', mt[0], mt[1], { v: 0.8, R: 30 });
    if (mo && mo[2] < 15 && tiap('monyetDekat', 4, 8)) di('kahau', mo[0], mo[1], { v: 0.6, R: 28, nada: rnd() * 4 }); if (pr && pr[2] < 14 && tiap('premanDekat', 4, 8)) di('woi', pr[0], pr[1], { v: 0.6, R: 26, nada: -3 });

    // warga: memanggil saat butuh bantuan, makin panik saat waktunya mau habis
    if (fase === 'kerja') {
      let b = null, nb = 0; (s.vi || []).forEach((x, i) => { if (!x || !x[4].length) return; const V = VILLAGES[i], d = di2(V.x, V.z); if (d > 40) return; const panik = Math.max(...x[4].map((n) => clamp(1 - (n[4] - t) / Math.max(1, n[5]), 0, 1))), n = kuat(d, 40, 1) * (0.5 + panik); if (n > nb) { nb = n; b = { i, V, panik }; } });
      if (b && tiap('panggil', 5.5 - b.panik * 3, 8.5 - b.panik * 4)) di(b.panik > 0.55 ? (b.i % 2 ? 'tolongP' : 'tolongL') : ['pak', 'sini', 'woi'][(rnd() * 3) | 0], b.V.x, b.V.z, { v: 0.7 + b.panik * 0.35, R: 40, nada: suaraDesa(b.i) + rnd() - 0.5 });
      const w = dekat(v.items.filter((i) => i.g === WARGA), (i) => [i.x, i.z]); if (w && tiap('korban', 2, 3.8)) di(w[3].id % 2 ? 'tolongP' : 'tolongL', w[0], w[1], { v: 0.8, R: 52, nada: (w[3].id % 5) - 2 });
    }
    if (fase === 'demo') {
      const g = dekat((s.dm || []).filter((d) => d[2] < 100), (d) => d); if (g) { const sisa = 1 - g[3][2] / 100, q = Math.max(kuat(g[2], 46), 0.12); terus('demo', 'massa', q * (0.35 + 0.65 * sisa), g[0], kuat(g[2], 46, 1)); if (tiap('yel', 1.9, 2.6)) di(rnd() < 0.72 ? 'tolak' : 'huu', g[0], g[1], { v: 0.45 + 0.4 * sisa, R: 60, min: 0.12, nada: rnd() * 2 - 1 }); if (tiap('kentong', 6, 9)) di('kentongan', g[0], g[1], { v: 0.4, R: 60, min: 0.08 }); }
    }
    if (fase === 'rusuh') { ramai = 0.8; terus('amuk', 'amuk', 0.85, px, 0.9); const x = () => px + (rnd() - 0.5) * 40; if (tiap('pecah', 1.6, 4)) di('pecah', x(), pz, { v: 0.6, R: 60 }); if (tiap('hantamR', 1.3, 3.2)) di(rnd() < 0.5 ? 'hantam' : 'besi', x(), pz, { v: 0.6, R: 60 }); if (tiap('yel', 1.8, 3.2)) di(['tolak', 'huu', 'woi'][(rnd() * 3) | 0], x(), pz, { v: 0.6, R: 60 }); }
  }
  for (const k in em) { const e = em[k]; if (e.pakai) continue; e.g.gain.setTargetAtTime(0, T, 0.25); if (T - e.t > 1.6) { e.s.stop(); e.g.disconnect(); e.p?.disconnect(); delete em[k]; } }
  return (redup = ramai);
}
export const aktif = () => Object.fromEntries(Object.entries(em).map(([k, e]) => [k, +e.g.gain.value.toFixed(3)]));
export { suaraDesa };
