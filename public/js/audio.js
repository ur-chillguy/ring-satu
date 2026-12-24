// Semua suara dibuat langsung oleh kode, tanpa file audio.
import * as sua from './suasana.js';
import * as dkt from './dekat.js';
let A = null, out, sfxB, muted = false, heat = 0, nb;
try { muted = localStorage.getItem('ring.mute') === '1'; } catch {}
export const isMuted = () => muted;
export function unlock() {
  if (A) { if (A.state !== 'running') A.resume().catch(() => {}); return; }
  const K = window.AudioContext || window.webkitAudioContext; if (!K) return; A = new K();
  out = A.createGain(); out.gain.value = muted ? 0 : 0.9; const c = A.createDynamicsCompressor(); out.connect(c); c.connect(A.destination); sfxB = A.createGain(); sfxB.gain.value = 0.7; sfxB.connect(out);
  nb = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  sua.pasang(A, out); dkt.pasang(A, out, sua.sampel); setInterval(() => { if (A.state !== 'running' || muted) return; sua.tick(heat, document.hidden ? 1.5 : 0.18); sua.redam(dkt.tick(!document.hidden)); }, 60);
  // di HP, suara berhenti saat aplikasi ditinggal
  if (matchMedia('(pointer:coarse)').matches) document.addEventListener('visibilitychange', () => { (document.hidden ? A.suspend() : A.resume()).catch(() => {}); });
}
export function toggle() { muted = !muted; try { localStorage.setItem('ring.mute', muted ? '1' : '0'); } catch {} if (A) out.gain.setTargetAtTime(muted ? 0 : 0.9, A.currentTime, 0.05); return muted; }
export const setHeat = (h) => (heat = h), setLokasi = sua.setLokasi, setDunia = dkt.setDunia, suaraDesa = dkt.suaraDesa;
export const di = (...a) => { if (A && !muted) dkt.di(...a); };

function tone(f, d, { type = 'triangle', v = 0.3, to, at = 0, bus = sfxB, a = 0.004 } = {}) { if (!A) return; const t = (at > 1e-3 && at > A.currentTime ? at : A.currentTime + at), o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + 0.02); }
function hiss(d, { f = 1200, to, q = 0.8, v = 0.3, at = 0, type = 'bandpass', bus = sfxB } = {}) { if (!A) return; const t = (at > 1e-3 && at > A.currentTime ? at : A.currentTime + at), s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(bus); s.start(t, Math.random()); s.stop(t + d + 0.02); }

const S = {
  ambil: () => { tone(520, 0.09, { v: 0.25 }); tone(780, 0.12, { v: 0.25, at: 0.06 }); },
  antar: (k = 0) => { const b = 523 * Math.pow(1.0595, Math.min(k, 7) * 2); [1, 1.25, 1.5].forEach((m, i) => tone(b * m, 0.22, { v: 0.28, at: i * 0.055 })); },
  selesai: () => [784, 988, 1175].forEach((f, i) => tone(f, 0.3, { v: 0.2, at: i * 0.07, type: 'sine' })),
  lempar: () => hiss(0.2, { f: 500, to: 2200, v: 0.25 }), tangkap: () => { tone(330, 0.07, { v: 0.3, to: 500 }); tone(880, 0.12, { v: 0.2, at: 0.05 }); },
  tabrak: () => { tone(190, 0.35, { type: 'square', v: 0.3, to: 50 }); hiss(0.25, { f: 700, v: 0.5 }); [900, 1100, 950].forEach((f, i) => tone(f, 0.1, { type: 'sine', v: 0.12, at: 0.25 + i * 0.1 })); },
  ngebut: () => hiss(0.25, { f: 900, to: 300, v: 0.22 }), hus: () => { tone(420, 0.2, { type: 'sawtooth', v: 0.14, to: 250 }); hiss(0.15, { f: 1800, v: 0.15 }); },
  gagal: () => { tone(280, 0.25, { type: 'triangle', v: 0.25, to: 180 }); tone(200, 0.35, { v: 0.25, to: 120, at: 0.16 }); }, naik: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, { v: 0.24, at: i * 0.08 })),
  mandiri: () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.5, { v: 0.25, at: i * 0.09 })); for (let i = 0; i < 5; i++) hiss(0.3, { f: 3000, v: 0.12, at: 0.3 + i * 0.13 }); },
  acara: () => { for (let i = 0; i < 2; i++) { tone(392, 0.16, { type: 'square', v: 0.14, at: i * 0.36 }); tone(587, 0.18, { type: 'square', v: 0.14, at: i * 0.36 + 0.17 }); } },
  sirene: () => { for (let i = 0; i < 4; i++) { tone(440, 0.5, { type: 'sawtooth', v: 0.12, to: 880, at: i }); tone(880, 0.5, { type: 'sawtooth', v: 0.12, to: 440, at: i + 0.5 }); } },
  boom: () => { hiss(1.6, { type: 'lowpass', f: 900, to: 60, v: 1.1 }); tone(90, 1.1, { type: 'sine', v: 0.9, to: 28 }); }, sapi: () => { tone(170, 0.6, { type: 'sawtooth', v: 0.13, to: 125, a: 0.08 }); tone(880, 0.2, { at: 0.3, v: 0.15 }); }, moo: () => tone(150 + Math.random() * 30, 0.7, { type: 'sawtooth', v: 0.09, to: 115, a: 0.1 }),
  debu: () => hiss(0.25, { f: 2600, to: 700, v: 0.2 }), klik: () => tone(660, 0.05, { v: 0.18 }), kerja: () => { tone(240 + Math.random() * 60, 0.06, { type: 'square', v: 0.13 }); hiss(0.05, { f: 3000, v: 0.2 }); }, emote: () => { tone(600, 0.08, { v: 0.16 }); tone(720, 0.1, { v: 0.16, at: 0.08 }); },
  lapor: () => [392, 494, 587, 784].forEach((f, i) => tone(f, 0.5, { v: 0.2, at: i * 0.13 })), tamat: () => [392, 370, 330, 262].forEach((f, i) => tone(f, 0.6, { v: 0.26, at: i * 0.24 })), tik: () => tone(1000, 0.04, { type: 'square', v: 0.07 }),
};
const lastP = {};
export function sfx(n, arg) { if (!A || muted) return; const t = A.currentTime; if (t - (lastP[n] || -1) < 0.045) return; lastP[n] = t; S[n]?.(arg); }
