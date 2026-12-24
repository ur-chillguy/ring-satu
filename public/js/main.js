// Perekat: render, input, jaringan, kejadian.
import { THREE, U } from './toon.js';
import { World3D } from './world3d.js';
import { Actors, COLS, DUSTC, WATER } from './actors.js';
import { State } from './state.js';
import { LocalNet, WsNet } from './net.js';
import { P2PNet, kodeBaru } from './p2p.js';
import { bacaLook } from '../shared/kostum.js';
import { UI, $, h, ic, qrSVG } from './ui.js';
import { akun } from './akun.js';
import { Toko, layarAkun } from './toko.js';
import * as snd from './audio.js';
import { GOODS, EVENTS, PROYEK, UPGRADES, REMBUK, WARNA, EMOTE, STAGE, WILAYAH, NPC, TOKO, WARGA, NG, DUEL_Q, MASA, ALAM } from '../shared/config.js';
import { VILLAGES, DEPOTS, SITES, PEN, TAU, hyp, clamp, lerp, BLAST_R, V_RADIUS, REG, HALTE, BUKIT, BUKIT_R, regOf, sumber } from '../shared/world.js';

const Q = new URLSearchParams(location.search), store = { get: (k, d) => { try { return localStorage.getItem('ring.' + k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('ring.' + k, v); } catch {} } };
const LAYAR = location.pathname.endsWith('/layar') || Q.has('layar'), touch = matchMedia('(pointer:coarse)').matches || Q.has('sentuh'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
if (touch) document.body.classList.add('touch'); if (LAYAR) document.body.classList.add('layar');

// ---------- panggung ----------
const canvas = $('c'); let R;
try { R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { $('form').replaceChildren(h('p', {}, 'Browser ini tidak mendukung grafis 3D (WebGL). Coba Chrome atau Safari versi terbaru.')); throw new Error('WebGL tidak tersedia'); }
const hi = !touch || (navigator.hardwareConcurrency || 4) >= 8, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, 1, 420); let pr = Math.min(devicePixelRatio || 1, touch ? 1.75 : 2);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; const SKY = new THREE.Color('#9fd8e8'), RAIN = new THREE.Color('#8fa7b5'), DUSK = new THREE.Color('#f7c08a'), sky = SKY.clone(); scene.background = sky; scene.fog = new THREE.Fog(sky, 70, 210);
const sun = new THREE.DirectionalLight('#fff3dc', 2.05), hemi = new THREE.HemisphereLight('#e8f4ff', '#d9a878', 1.65); sun.castShadow = true; sun.shadow.mapSize.set(hi ? 2048 : 1024, hi ? 2048 : 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 10, far: 150 }); scene.add(sun, sun.target, hemi);
const world = new World3D(scene, hi), act = new Actors(scene, hi), ui = new UI(); let W = 1, H = 1;
function size() { W = innerWidth; H = innerHeight; R.setPixelRatio(pr); R.setSize(W, H, false); cam.aspect = W / H; cam.fov = W < H ? 46 : 38; cam.updateProjectionMatrix(); U.dot.value = 4.2 * pr; }
size(); addEventListener('resize', size);
const _p = new THREE.Vector3(), proj = (x, y, z) => { _p.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); const back = _p.z > -1; _p.applyMatrix4(cam.projectionMatrix); return [(_p.x * 0.5 + 0.5) * W, (-_p.y * 0.5 + 0.5) * H, back]; };

// ---------- sesi ----------
let net = null, st = new State(), mode = 'menu', lastScore = 0, info = null, roomCode = '', jalurNet = '', bayar = '', trust = 75, shake = 0, evq = [];
const cp = { x: 0, z: 0, a: 0.6 }, inp = { x: 0, z: 0, d: 0, a: 0, seq: 0 };
function attach(n) { net?.close(); net = n; st = new State(); evq = []; ui.reset(); lastScore = 0; n.onOpen = (w) => { st = new State(); st.me = w.id; roomCode = w.room; $('lost').hidden = true; if (mode === 'main' && jalurNet === 'net' && w.tuan) setTimeout(() => $('share').hidden && !w.pindah && n.buat && !n.dibuka && ((n.dibuka = 1), share()), 600); lastScore = null; world.vfresh = true; }; n.onSnap = onSnap; n.onDrop = () => { $('lost').hidden = false; }; n.onFail = (m) => { toMenu(); pesan(m, 1); }; n.onKabar = (m) => pesan(m); }
const pesan = (m, buruk) => { $('srv').textContent = m; $('srv').className = buruk ? 'bad' : ''; };
function onSnap(m) {
  const now = performance.now() / 1000; st.snap(m, now); const s = m.s;
  if (s) { if (s.vi) world.setVillages(s.vi); if (s.me) world.setGoods(s.me[3], s.me[8]); if (s.vi || s.ro) world.setOwner(st.s.me?.[7] ? st.s.vi : st.s.vi.map(() => 0), st.roster, st.me); if (s.rp?.tamat && mode === 'main') hadiahku(s.rp); if (s.pj !== undefined) world.setProject(s.pj); if (s.bt) world.setBuilt(s.bt); }
  if (m.ev) for (const e of m.ev) evq.push(e); 
}
function hadiahku(r) { const x = r.hd.find((q) => q[0] === st.me), k = roomCode + ':' + r.cara + r.q + ':' + st.me + ':' + st.s.me[2]; if (!x || bayar === k) return; bayar = k; akun.tambah(x[1], (key + ':' + Date.now().toString(36)).slice(-40)); }
const profile = () => ({ name: $('nama').value.trim() || 'Tamu', color: +store.get('warna', 0) || 0, look: akun.look });
let key = store.get('key', ''); if (!key) { key = Math.random().toString(36).slice(2) + Date.now().toString(36); store.set('key', key); }
const kunci = Q.has('tab') ? key + Q.get('tab') : key, bersih = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

// pilih: solo | coop | duel; jalur: lan (server WiFi) | net (Supabase + sambungan langsung)
let pilih = store.get('mode', 'coop'), jalur = 'net';
function masukGame(cara) { // cara: solo, bot, lan, buat, gabung
  snd.unlock(); store.set('nama', $('nama').value.trim()); const m = pilih === 'duel' ? 'duel' : 'coop', kode = bersih($('room').value), me = { ...profile(), key: kunci };
  if (cara === 'gabung' && kode.length < 3) { pesan('Isi dulu kode room dari temanmu.', 1); $('room').focus(); return; }
  if (cara === 'buat' || cara === 'gabung') {
    pesan('Menghubungi Supabase...'); $('go').disabled = $('bMasuk').disabled = true; const n = new P2PNet({ mode: m, kode: cara === 'buat' ? kodeBaru() : kode, buat: cara === 'buat', hello: { ...me, hp: touch }, best: rekor() }); calon = n;
    n.onKabar = (t) => pesan(t); n.onFail = (t) => { calon = null; tombolMenu(); pesan(t, 1); }; n.onOpen = (w) => { calon = null; jalurNet = 'net'; tombolMenu(); mulaiMain(n); n.onOpen(w); }; return;
  }
  jalurNet = cara === 'lan' ? 'lan' : ''; if (cara === 'lan') mulaiMain(new WsNet({ t: 'join', mode: m, room: kode || 'RING1', ...me }));
  else { mulaiMain(new LocalNet(cara === 'bot' ? { mode: 'duel' } : { best: rekor() }, me)); if (cara === 'solo') net.sim.onOver = simpanRekor; }
}
let calon = null; const rekor = () => { try { return JSON.parse(store.get('best', 'null')) || undefined; } catch { return undefined; } }, simpanRekor = (r) => r.rec && store.set('best', JSON.stringify(r.best));
function mulaiMain(n) {
  mode = 'main'; bayar = ''; document.body.classList.remove('menu'); $('menu').hidden = true; $('hud').hidden = false; document.activeElement?.blur(); attach(n); $('bShare').hidden = !jalurNet; keluarT = 0;
  const d = pilih === 'duel'; setTimeout(() => ui.splash(d ? 'Duel desa' : 'Triwulan 1', d ? 'Layani desamu, usili desa lawan' : touch ? 'Geser jempol kiri untuk jalan' : 'WASD untuk jalan, Spasi untuk aksi'), 250); if (touch) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
}
function toMenu() { mode = 'menu'; jalurNet = ''; roomCode = ''; document.body.classList.add('menu'); document.body.classList.remove('demo', 'rusuh', 'duel'); $('menu').hidden = false; $('hud').hidden = true; $('lost').hidden = true; $('share').hidden = true; snd.setHeat(0); attach(new LocalNet({ minCrew: 0, botExtra: 9, botWeight: 1 })); drawForm(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
let keluarT = 0; function keluar() { const r = st.s.me?.[1] === 'tamat', t = performance.now(); if (!r && t - keluarT > 4000) { keluarT = t; ui.toast('Pencet sekali lagi untuk keluar. Poin kostum baru dihitung kalau permainan selesai.', 'bad'); return; } toMenu(); }

// ---------- menu ----------
const toko = new Toko(() => +store.get('warna', 0) || 0);
function bukaLemari() { keys.clear(); toko.tampil(() => { if (mode === 'main') net.send({ t: 'k', k: akun.look }); drawForm(); }); } toko.keAkun = () => layarAkun(() => drawForm());
function drawForm() {
  const c = clamp(+store.get('warna', 0) || 0, 0, WARNA.length - 1), NW = ['Oranye', 'Kuning', 'Biru', 'Merah', 'Hijau', 'Merah muda', 'Ungu', 'Toska', 'Putih', 'Hijau muda'];
  $('cols').replaceChildren(...WARNA.map((w, i) => h('button', { type: 'button', role: 'radio', 'aria-checked': i === c, 'aria-label': NW[i], title: NW[i], style: 'background:' + w, onclick: () => { store.set('warna', i); drawForm(); snd.sfx('klik'); } })));
  $('akuPoin').textContent = akun.poin.toLocaleString('id-ID') + ' poin'; $('bAkun').textContent = akun.masuk ? akun.nama : 'Masuk akun'; tombolMenu();
  try { toko.siap(); const w = $('akuPv').getContext('2d'); toko.gambarTokoh(toko.lemK, bacaLook(akun.look), 1, 1, w, 112, 112, -1, 0.4); } catch {}
}
const KET = { solo: `Kamu dan dua relawan menjaga desa. Tiap 4 triwulan wilayah baru terbuka, sampai umur tambang ${MASA} triwulan.`, coop: 'Satu tim menjaga semua desa. Tiap 4 triwulan terbuka wilayah baru dengan masalah dan bencananya sendiri.', duel: `Tiap orang punya desa sendiri, maksimal 3. Pasang jebakan, panggil polisi, kirim buaya. ${DUEL_Q} triwulan.` };
function tombolMenu() {
  if (!KET[pilih]) pilih = 'coop'; if (!info) jalur = 'net'; const solo = pilih === 'solo', putus = akun.daring === false && !info;
  for (const b of $('modes').children) b.setAttribute('aria-checked', b.dataset.m === pilih); for (const b of $('jalur').children) b.setAttribute('aria-checked', b.dataset.j === jalur);
  $('mket').textContent = KET[pilih]; $('jalurW').hidden = solo || !info; $('roomW').hidden = solo || putus || jalur === 'lan'; $('bBot').hidden = pilih !== 'duel'; const g = $('go'); g.hidden = !solo && putus; g.disabled = !!calon; $('bMasuk').disabled = !!calon; g.textContent = solo ? 'Mulai main' : jalur === 'lan' ? 'Main bareng' : 'Buat room baru';
  if (!calon) pesan(solo ? '' : putus ? 'Main bareng butuh internet atau server WiFi. Halaman ini hanya bisa untuk main sendiri dan latihan.' : jalur === 'lan' ? (info.main ? `${info.main} orang sedang main di WiFi ini.` : 'Semua yang ada di WiFi ini masuk ke permainan yang sama.') : 'Buat room lalu bagikan kodenya, atau masuk pakai kode teman.');
}
for (const b of $('modes').children) b.onclick = () => { pilih = b.dataset.m; store.set('mode', pilih); snd.sfx('klik'); tombolMenu(); }; for (const b of $('jalur').children) b.onclick = () => { jalur = b.dataset.j; snd.sfx('klik'); tombolMenu(); };
$('nama').value = store.get('nama', ''); $('form').onsubmit = (e) => { e.preventDefault(); if (document.activeElement === $('room') && !$('roomW').hidden) { masukGame('gabung'); return; } if (!$('go').hidden && !$('go').disabled) masukGame(pilih === 'solo' ? 'solo' : jalur === 'lan' ? 'lan' : 'buat'); }; $('bMasuk').onclick = () => masukGame('gabung'); $('bBot').onclick = () => masukGame('bot'); $('bLemari').onclick = bukaLemari; $('bAkun').onclick = () => layarAkun(() => drawForm()); akun.onUbah = () => { toko.segar(); if (mode === 'menu') { $('akuPoin').textContent = akun.poin.toLocaleString('id-ID') + ' poin'; $('bAkun').textContent = akun.masuk ? akun.nama : 'Masuk akun'; } };
$('how').querySelectorAll('i').forEach((e) => (e.style.backgroundImage = `url(${ic(e.dataset.i)})`));
async function probe() {
  try { const r = await fetch('info', { cache: 'no-store' }); if (!r.ok) throw 0; info = await r.json(); if (!info.server) throw 0; info.main = info.rooms.reduce((a, r) => a + r.main, 0); if (!Q.has('net')) jalur = 'lan'; } catch { info = null; }
  const code = bersih(Q.get('r')); if (code) $('room').value = code; if (/^(coop|duel)$/.test(Q.get('m'))) pilih = Q.get('m'); if (mode === 'menu') tombolMenu(); if (!LAYAR) akun.cek().then(() => mode === 'menu' && drawForm());
}
const PUBLIK = 'https://ur-chillguy.github.io/ring-satu'; // alamat game di internet, dipakai saat room online dibuat dari komputer sendiri
const joinURL = () => { if (jalurNet === 'net' && location.protocol !== 'https:') return `${PUBLIK}/?net&m=${st.s.me?.[7] ? 'duel' : 'coop'}&r=${roomCode}`; const local = /^(localhost|127\.|\[::1\])/.test(location.hostname), base = local && info?.urls[0] ? info.urls[0] : location.origin + location.pathname.replace(/\/[^/]*$/, ''), rc = (roomCode || Q.get('r') || '').replace(/-.*/, ''); return base + '/' + (jalurNet === 'net' ? `?net&m=${st.s.me?.[7] ? 'duel' : 'coop'}&r=${rc}` : `?m=${st.s.me?.[7] ? 'duel' : 'coop'}` + (rc && rc !== 'RING1' ? '&r=' + rc : '')); };
async function share() { const u = joinURL(), b = $('share'); if (!b.hidden) { b.hidden = true; return; } const cb = h('button', { class: 'big', onclick: async () => { try { await navigator.clipboard.writeText(u); cb.textContent = 'Link tersalin'; } catch { cb.textContent = 'Salin manual dari teks di atas'; } } }, 'Salin link'); const wifi = /\/\/(192\.168|10\.|172\.|localhost|127\.)/.test(u); b.replaceChildren(h('h2', {}, jalurNet === 'net' ? 'Kode room: ' + roomCode : 'Ajak teman'), h('div', {}, jalurNet === 'net' ? (wifi ? 'Teman di mana pun bisa masuk pakai kode ini. Link di bawah hanya terbuka di WiFi yang sama.' : 'Kirim kode atau link ini.') : 'Pindai dari HP yang ada di WiFi yang sama.'), await qrSVG(u), h('code', {}, u), cb, h('button', { class: 'big alt', style: 'margin-top:8px', onclick: () => (b.hidden = true) }, 'Tutup')); b.hidden = false; }
$('bShare').onclick = share; $('bExit').onclick = keluar; ui.onShare = share; ui.onLemari = bukaLemari; ui.onMenu = toMenu; ui.onHop = (k) => { snd.sfx('klik'); net.send({ t: 'h', k }); }; ui.onBeli = beli; $('bToko').onclick = () => ui.bukaToko(!ui.tokoOn);
function beli(k) { const me = st.last?.pm.get(st.me), T = TOKO[k]; if (!me || !T) return; if (me[13] < T.harga) { ui.toast(`${T.nama} butuh ${T.harga} koin`, 'bad'); snd.sfx('gagal'); return; } net.send({ t: 'b', k }); }
const sndIcon = () => { $('bSound').innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z${snd.isMuted() ? 'M17 9l5 6M22 9l-5 6' : 'M17 9q2 3 0 6M20 6q4 6 0 12'}"/></svg>`; }; sndIcon(); $('bSound').onclick = () => { snd.unlock(); snd.toggle(); sndIcon(); };
$('emoL').replaceChildren(...EMOTE.map((t, i) => h('button', { onclick: () => { net.send({ t: 'e', k: i }); $('emoL').hidden = true; } }, t))); $('bEmo').onclick = () => ($('emoL').hidden = !$('emoL').hidden); ui.onChoose = (k) => { snd.sfx('klik'); net.send({ t: 'v', k }); };

// ---------- input ----------
const keys = new Set(), stick = { id: null, x: 0, z: 0 }, drag = { on: false, x: 0, z: 0 };
const doAct = () => { inp.a++; push(true); }, doDash = () => { if (st.dash()) { inp.d++; push(true); } };
addEventListener('keydown', (e) => {
  if (toko.buka || !$('akun').hidden) { if (e.code === 'Escape') { if (toko.buka) toko.tutup(); else { $('akun').hidden = true; drawForm(); } } return; } if (mode !== 'main' || e.target.tagName === 'INPUT') return; const k = e.code; if (e.repeat) { if (/Arrow|Space/.test(k)) e.preventDefault(); return; } keys.add(k); snd.unlock();
  if (k === 'Space' || k === 'KeyJ') { e.preventDefault(); document.activeElement?.blur(); doAct(); } else if (/^Shift/.test(k) || k === 'KeyK') doDash(); else if (k === 'KeyM') $('bSound').click(); else if (k === 'Escape') { $('share').hidden = true; $('emoL').hidden = true; ui.bukaToko(false); } else if (k === 'KeyB' && st.s.me?.[7]) ui.bukaToko(!ui.tokoOn); else if (/^(Digit|Numpad)[0-9]$/.test(k)) { const n = (+k.slice(-1) + 9) % 10; if (!$('report').hidden) ui.vote(n); else if (!$('ask').hidden) { if (n < 3) ui.answer(n); } else if (!$('halte').hidden) { if (ui.halL[n] != null) ui.onHop(ui.halL[n]); } else if (st.s.me?.[7]) beli(n); else if (n < 6) net.send({ t: 'e', k: n }); } else if (/Arrow/.test(k)) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); drag.on = false; }); addEventListener('contextmenu', (e) => { if (e.target.tagName !== 'INPUT') e.preventDefault(); }); document.addEventListener('gesturestart', (e) => e.preventDefault());
const pad = $('pad'), stk = $('stick'), nub = stk.firstElementChild;
pad.addEventListener('pointerdown', (e) => { if (stick.id !== null) return; snd.unlock(); stick.id = e.pointerId; pad.setPointerCapture(e.pointerId); const r = stk.offsetWidth / 2, b = pad.getBoundingClientRect(); stick.cx = e.clientX; stick.cy = clamp(e.clientY, b.top + r, b.bottom - r); stick.cx = clamp(stick.cx, r + 4, b.right - r); stk.style.left = stick.cx - r + 'px'; stk.style.bottom = 'auto'; stk.style.top = stick.cy - b.top - r + 'px'; mv(e); });
const mv = (e) => { if (e.pointerId !== stick.id) return; const r = stk.offsetWidth / 2; let x = (e.clientX - stick.cx) / r, y = (e.clientY - stick.cy) / r; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = l < 0.16 ? 0 : x; stick.z = l < 0.16 ? 0 : y; nub.style.transform = `translate(${x * r * 0.7}px,${y * r * 0.7}px)`; };
const up = (e) => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.z = 0; nub.style.transform = ''; stk.style.cssText = ''; }; pad.addEventListener('pointermove', mv); pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
for (const [b, f] of [[$('bAct'), doAct], [$('bDash'), doDash]]) { b.addEventListener('pointerdown', (e) => { e.preventDefault(); snd.unlock(); b.classList.add('on'); f(); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, () => b.classList.remove('on')); }
canvas.addEventListener('pointerdown', (e) => { snd.unlock(); ui.bukaToko(false); if (mode !== 'main' || touch) return; if (e.button === 2) { doDash(); return; } drag.on = true; canvas.setPointerCapture(e.pointerId); dr(e); }); const dr = (e) => { if (!drag.on || !st.pred) return; const [sx, sy] = proj(st.pred.x, 1, st.pred.z), x = e.clientX - sx, y = (e.clientY - sy) * 1.25, l = Math.hypot(x, y); drag.x = l < 24 ? 0 : x / l; drag.z = l < 24 ? 0 : y / l; }; canvas.addEventListener('pointermove', dr); for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => (drag.on = false));
const gp = { a: false, b: false };
function readInput() {
  let x = 0, z = 0; const K = (...a) => a.some((k) => keys.has(k)); if (K('KeyA', 'ArrowLeft')) x--; if (K('KeyD', 'ArrowRight')) x++; if (K('KeyW', 'ArrowUp')) z--; if (K('KeyS', 'ArrowDown')) z++; if (stick.x || stick.z) { x = stick.x; z = stick.z; } if (drag.on) { x = drag.x; z = drag.z; }
  const g = navigator.getGamepads?.()[0]; if (g) { if (Math.hypot(g.axes[0], g.axes[1]) > 0.25) { x = g.axes[0]; z = g.axes[1]; } const a = g.buttons[0]?.pressed, b = g.buttons[1]?.pressed || g.buttons[7]?.pressed; if (a && !gp.a) doAct(); if (b && !gp.b) doDash(); gp.a = a; gp.b = b; }
  const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } inp.x = mode === 'main' ? x : 0; inp.z = mode === 'main' ? z : 0;
}
let sendT = 0; function push(now) { if (!net || !st.me || mode !== 'main') return; const t = performance.now() / 1000; if (!now && t - sendT < 0.05) return; sendT = t; inp.seq++; st.sent(inp.seq, t); net.send({ t: 'i', x: +inp.x.toFixed(2), z: +inp.z.toFixed(2), d: inp.d, a: inp.a, s: inp.seq }); }

// ---------- kejadian -> suara, efek, pesan ----------
const nm = (id) => st.roster.get(id)?.name || 'Seseorang', near = (x, z) => hyp(x - cp.x, z - cp.z) < 42; const vp = (id) => st.vis.get(id);
function onEvent(e) {
  const [k, a, b, c, d, f, g] = e, mine = a === st.me, p = vp(a), quiet = mode !== 'main', S = (n, x) => { if (!quiet) snd.sfx(n, x); }, close = p && near(p.x, p.z), W = (n, i, o) => { if (!quiet) snd.di(n, VILLAGES[i].x, VILLAGES[i].z, { v: 0.55, R: 44, nada: snd.suaraDesa(i) * (n === 'makasih' ? 1 : 0.3), ...o }); }; // W: suara warga dari desanya
  switch (k) {
    case 'ambil': if (mine) S('ambil'); break;
    case 'lempar': if (close) S('lempar'); break;
    case 'tangkap': if (close) S('tangkap'); if (p) act.puff(p.x, 2.4, p.z, 8, { v: 3, up: 4, s: 0.18, life: 0.5, cols: [COLS[1]] }); if (b === st.me && p) ui.float(p.x, 3, p.z, 'Estafet +5', '#9be15d'); break;
    case 'antar': { const V = VILLAGES[b]; if (mine || Math.random() < 0.4) W('makasih', b, { v: 0.5, R: 26 }); act.folkJump.set(b, act.t + 1); if (near(V.x, V.z)) { act.puff(V.x, 1.5, V.z, 16, { v: 5, up: 8, s: 0.26, cols: [new THREE.Color(GOODS[c].warna), COLS[1], COLS[8]] }); } if (mine) { S('antar', g - 1); if (p) ui.float(p.x, 3, p.z, (f ? 'Jitu! ' : '') + '+' + d); if (g >= 4 && p) ui.float(p.x, 4.2, p.z, 'Beruntun ' + g, '#ff9a4d'); buzz(20); } else if (close) S('antar', 0); break; }
    case 'bantu': if (mine && p) ui.float(p.x, 3, p.z, 'Umpan +6', '#9be15d'); break;
    case 'setor': if (p) { act.puff(p.x, 1.5, p.z, 10, { v: 4, up: 6, s: 0.22, cols: [COLS[1]] }); if (mine) { S('antar', 1); ui.float(p.x, 3, p.z, '+' + d); } } break;
    case 'selesai': if (near(VILLAGES[a].x, VILLAGES[a].z)) S('selesai'); W('hore', a); break;
    case 'gagal': W('yah', a); if (st.s.me?.[7] && st.s.vi[a]?.[7] !== st.me) break; if (near(VILLAGES[a].x, VILLAGES[a].z) || Math.random() < 0.3) S('gagal'); if (!quiet) ui.toast(`${VILLAGES[a].nama} kecewa, ${GOODS[b].nama} tidak datang`, 'bad'); break;
    case 'naik': W('hore', a, { v: 0.7 }); if (!quiet && (!st.s.me?.[7] || st.s.vi[a]?.[7] === st.me)) ui.toast(`${VILLAGES[a].nama}: ${STAGE[b]}`, 'good'); act.confetti(VILLAGES[a].x, VILLAGES[a].z, 30); act.folkJump.set(a, act.t + 2); if (near(VILLAGES[a].x, VILLAGES[a].z)) S('naik'); break;
    case 'mandiri': W('hore', a, { v: 0.8, min: 0.3 }); act.confetti(VILLAGES[a].x, VILLAGES[a].z, 110); act.folkJump.set(a, act.t + 6); S('mandiri'); if (!quiet) ui.splash(`${VILLAGES[a].nama} mandiri!`, 'Desa ini sudah bisa jalan sendiri. Semua +25 poin.', 'good'); break;
    case 'wilayah': { const R = WILAYAH[a]; if (!quiet) { ui.splash('Wilayah baru: ' + R.nama, R.ket, 'good', 5200); setTimeout(() => ui.toast('Naik bus di halte untuk pindah wilayah', 'good'), 1500); } S('mandiri'); break; }
    case 'ombak': if (!quiet) { snd.di('deburan', REG[a].x + REG[a].c * 58, REG[a].z + REG[a].s * 58, { v: 1.6, R: 150, nada: -7 }); snd.di('ledak', REG[a].x + REG[a].c * 58, REG[a].z + REG[a].s * 58, { v: 0.8, R: 150, nada: -6 }); } if (hyp(cp.x - REG[a].x, cp.z - REG[a].z) > REG[a].r + 30) break; shake = Math.max(shake, 1); break;
    case 'turun1': if (!quiet) ui.toast(`${VILLAGES[a].nama} mundur satu tahap`, 'bad'); break;
    case 'panas': if (close && p) { act.puff(p.x, 1, p.z, 8, { v: 4, up: 6, s: 0.2, cols: [COLS[0], COLS[1]] }); if (mine) { S('tabrak'); ui.float(p.x, 3, p.z, 'Panas!', '#ff8a70'); buzz(60); } } break;
    case 'jatuh': if (near(a, b)) { act.puff(a, 0.6, b, 16, { v: 8, up: 9, s: 0.4, cols: [DUSTC, COLS[0]] }); shake = Math.max(shake, 0.35); } if (!quiet) snd.di('hantam', a, b, { v: 1, R: 48, nada: Math.random() * 4 - 2 }); break;
    case 'cair': if (mine && p) { ui.float(p.x, 3, p.z, 'Esnya meleleh', '#9fdcf0'); S('gagal'); } break;
    case 'selamat': if (p) { if (!quiet) snd.di('makasih', p.x, p.z, { v: 0.6, R: 30, nada: Math.random() * 6 - 3 }); act.puff(p.x, 2, p.z, 14, { v: 4, up: 8, s: 0.24, cols: [COLS[9], COLS[1]] }); if (mine) { S('antar', 3); ui.float(p.x, 3, p.z, 'Selamat! +22', '#9be15d'); } } break;
    case 'izin': { const V = VILLAGES[a]; act.folkJump.set(a, act.t + 1); if (near(V.x, V.z)) S('selesai'); if (b === st.me && !quiet) ui.toast(`Tetua ${V.nama} memberi izin`, 'good'); break; }
    case 'siram': act.puff(b, 1.4, c, 7, { v: 3, up: 5, s: 0.22, life: 0.5, cols: [WATER, COLS[8]] }); if (p) p.shout = 0.15; if (close) S('debu'); if (d <= 0 && mine && p) ui.float(p.x, 3, p.z, 'Padam! +9', '#9be15d'); break;
    case 'gali': if (p) { act.puff(p.x, 0.8, p.z, 4, { v: 4, up: 5, s: 0.2, life: 0.4, cols: [DUSTC] }); p.shout = 0.12; if (close) S('kerja'); } break;
    case 'bersih': W('hore', a); if (near(VILLAGES[a].x, VILLAGES[a].z)) S('naik'); if (!quiet) ui.toast(`Puing di ${VILLAGES[a].nama} sudah bersih`, 'good'); break;
    case 'usir': if (mine && p) { ui.float(p.x, 3, p.z, 'Terusir! +25', '#9be15d'); S('naik'); } break;
    case 'gigit': if (p && close) S('tabrak'); if (mine) { shake = 0.8; buzz(120); if (p) ui.float(p.x, 3, p.z, NPC[b] === 'ayam' ? 'Dipatuk!' : 'Digigit!', '#ff8a70'); } break;
    case 'curi': if (mine) { S('gagal'); buzz(60); ui.toast(NPC[b] === 'monyet' ? 'Barangmu dicuri bekantan. Teriaki biar dikembalikan!' : 'Preman memalakmu, barang dan 10 poin hilang', 'bad'); } break;
    case 'borgol': if (mine) { S('sirene'); buzz(200); } else if (b === st.me && !quiet) { ui.toast(`Polisimu menangkap ${nm(a)}!`, 'good'); S('naik'); } break;
    case 'hop': if (p) act.puff(HALTE[b].x, 1.5, HALTE[b].z, 14, { v: 5, up: 6, s: 0.3, cols: [COLS[1], COLS[8]] }); if (mine) { S('naik'); const H = HALTE[b]; cp.x = H.x; cp.z = H.z; if (!quiet) ui.splash(WILAYAH[b].nama, WILAYAH[b].ket, '', 2600); } break;
    case 'redam': act.confetti(a, b, 30); S('selesai'); break; case 'bujuk': if (p) { p.shout = 0.15; act.puff(p.x, 2.4, p.z, 2, { v: 2, up: 4, s: 0.16, life: 0.5, cols: [COLS[9]] }); if (close) S('emote'); } break;
    case 'demoReda': if (!quiet) snd.di('hore', cp.x, cp.z, { v: 0.8 }); if (!quiet) ui.splash('Demo reda', 'Warga memberi satu kesempatan lagi. Jangan sampai habis lagi.', 'good', 4200); S('mandiri'); break;
    case 'desaDuel': if (!quiet) ui.toast(mine ? `Desa barumu: ${VILLAGES[b].nama}` : `${nm(a)} dapat desa baru`, mine ? 'good' : ''); break;
    case 'demoDuel': if (!quiet) { if (mine) { snd.di('tolak', cp.x, cp.z, { v: 0.6 }); setTimeout(() => snd.di('huu', cp.x, cp.z, { v: 0.6 }), 900); ui.splash('Wargamu demo!', `Denda ${b} koin dan 60 poin`, 'bad'); S('gagal'); } else ui.toast(`Warga ${nm(a)} demo`, 'good'); } break;
    case 'kena': if (p) act.puff(p.x, 1, p.z, 16, { v: 5, up: 7, s: 0.26, cols: [DUSTC, COLS[1]] }); if (mine) { S('tabrak'); shake = 0.8; buzz(150); if (!quiet) ui.toast(`Kena ${TOKO[b].nama} punya ${nm(c)}`, 'bad'); } else if (c === st.me && !quiet) { ui.toast(`${nm(a)} kena ${TOKO[b].nama}mu!`, 'good'); S('naik'); } break;
    case 'tameng': if (p) { act.puff(p.x, 1.5, p.z, 14, { v: 6, up: 5, s: 0.2, cols: [COLS[7], COLS[8]] }); if (mine) { S('tangkap'); ui.float(p.x, 3, p.z, 'Rompi K3 menahan!', '#8fe08a'); } } break;
    case 'tebus': if (mine) { S('setor'); ui.toast('Denda dibayar, kamu bebas'); } break;
    case 'beli': { const T = TOKO[b]; if (mine) { S('ambil'); ui.toast(`${T.nama} dipakai`, 'good'); } else if (!quiet) { if (T.key === 'dukun') ui.toast(`${nm(a)} memanggil pawang hujan, langkahmu berat`, 'bad'); else if (d === st.me && (T.key === 'buaya' || T.key === 'provokator')) { ui.splash(T.nama + '!', `Kiriman ${nm(a)} menuju ${VILLAGES[c].nama}. Teriaki 3 kali!`, 'bad'); S('sirene'); } } if (T.key === 'kentut' && p) act.puff(p.x, 1, p.z, 40, { v: 9, up: 3, g: 0, s: 0.8, life: 1.4, grow: 0.6, cols: [new THREE.Color('#9bbf3f')] }); break; }
    case 'batalBeli': if (mine) { ui.toast({ kentut: 'Tidak ada lawan di dekatmu', ojek: 'Belum ada permintaan di desamu', tameng: 'Rompi K3 masih kepakai' }[TOKO[b].key] || 'Belum bisa dipakai sekarang', 'bad'); S('gagal'); } break;
    case 'maling': if (close) S('moo'); if (mine && p) { ui.float(p.x, 3, p.z, 'Dapat ternak! +18 koin', '#9be15d'); S('ambil'); } else if (c === st.me && !quiet) { ui.toast(`${nm(a)} menggondol ternak ${VILLAGES[b].nama}!`, 'bad'); S('moo'); } break;
    case 'mangsa': { const V = VILLAGES[a]; if (near(V.x, V.z)) act.puff(V.x, 1, V.z, 18, { v: 6, up: 7, cols: [COLS[8], COLS[3]] }); if (b === st.me && !quiet) { ui.toast(`Buaya memakan ternak ${V.nama}`, 'bad'); S('gagal'); } break; }
    case 'senggol': if (p) act.puff(p.x, 1.2, p.z, 10, { v: 6, up: 5, s: 0.22, cols: [COLS[1]] }); if (mine) { S('tabrak'); ui.float(p?.x || 0, 3, p?.z || 0, `Senggol! +${c} koin`, '#9be15d'); } else if (b === st.me) { S('tabrak'); shake = 0.6; if (!quiet) ui.toast(`${nm(a)} menyenggolmu, ${c} koin jatuh`, 'bad'); } break;
    case 'desa': if (!quiet) ui.toast(`Desa baru dibina: ${VILLAGES[a].nama}`, 'good'); break;
    case 'tabrak': if (p) { act.puff(p.x, 1, p.z, 22, { v: 8, up: 8, s: 0.32, cols: [DUSTC, COLS[8]] }); if (close) S('tabrak'); } if (mine) { shake = 1; buzz(120); if (!quiet) ui.float(p?.x || 0, 3, p?.z || 0, 'Aduh!', '#ff8a70'); } break;
    case 'ngebut': if (mine) S('ngebut'); break;
    case 'hus': if (p) { p.shout = 0.35; act.puff(p.x + Math.sin(p.dir) * 1.2, 1.7, p.z + Math.cos(p.dir) * 1.2, 5, { v: 6, up: 1.5, g: 0, life: 0.3, s: 0.16, cols: [COLS[8]] }); if (mine || close) S('hus'); } break;
    case 'kerja': if (p) { act.puff(p.x, 1, p.z, 3, { v: 3, up: 5, s: 0.16, life: 0.4, cols: [DUSTC] }); p.shout = 0.12; if (close) S('kerja'); } break;
    case 'emote': ui.say(a, b); if (close) S('emote'); break;
    case 'sapi': if (p) { act.puff(PEN.x, 2, PEN.z, 24, { v: 6, up: 9, cols: COLS }); if (mine) ui.float(p.x, 3, p.z, '+25'); } S('sapi'); break;
    case 'debu': act.puff(a, 1.4, b, 14, { v: 5, up: 5, s: 0.3, cols: [WATER, COLS[8]] }); if (near(a, b)) S('debu'); if (c === st.me) { const q = vp(c); if (q) ui.float(q.x, 4, q.z, '+8'); } break;
    case 'naikTruk': if (mine) { S('naik'); ui.toast('Kamu menyetir truk air. Sapu semua awan debu.', 'good'); } break;
    case 'acara': if (quiet) break; ui.splash(EVENTS[a].nama, (st.s.me?.[8] && b >= 0 ? WILAYAH[b].nama + ': ' : '') + EVENTS[a].ket, ALAMI.has(a) || a === 'blast' ? 'bad' : ''); S(a === 'blast' || ALAMI.has(a) ? 'sirene' : 'acara'); if (a === 'gempa') shake = 1.4; if (a === 'sapi') S('moo'); break;
    case 'acaraOk': if (quiet || a === 'hujan' || a === 'rembuk') break; ui.toast({ sapi: 'Semua sapi masuk kandang. Warga lega.', debu: 'Jalan bersih dari debu.', blast: 'Area steril, peledakan aman.', tamu: 'Tim penilai terkesan.', puting: 'Angin sudah reda.', letusan: 'Gunung kembali tenang.', karhutla: 'Kebakaran hutan padam!', kebakaran: 'Rumah warga selamat.', longsor: 'Desa bersih dari longsor.' }[a] || 'Semua warga selamat!', 'good'); S('naik'); break;
    case 'acaraFail': if (quiet) break; ui.toast({ sapi: 'Ada sapi yang belum pulang.', debu: 'Debu keburu masuk desa.', blast: 'Masih ada orang di area ledakan!', tamu: 'Tim penilai pulang kecewa.', rembuk: 'Musyawarah batal, warga kecewa.', karhutla: 'Hutan terlanjur habis terbakar.', kebakaran: 'Rumah warga keburu habis terbakar.', longsor: 'Puing longsor belum dibersihkan.', letusan: 'Api letusan masih menyala.' }[a] || 'Ada warga yang terlambat ditolong.', 'bad'); S('gagal'); break;
    case 'boom': act.puff(0, -2, 0, 120, { v: 17, up: 22, s: 1.2, life: 1.7, g: 16, r: 14, cols: [DUSTC, COLS[0], COLS[1], new THREE.Color('#5b4a45')] }); act.puff(0, 1, 0, 40, { v: 7, up: 9, s: 2.4, life: 2.4, g: 1, r: 12, grow: 0.8, cols: [DUSTC] }); shake = Math.max(shake, 1.4 * clamp(1.15 - hyp(cp.x, cp.z) / 150, 0.15, 1)); if (!quiet) snd.di('ledak', 0, 0, { v: 1.5, R: 210, min: 0.06, tunda: 1 }); buzz(200); break;
    case 'tanya': S('acara'); break;
    case 'jawab': if (quiet) break; if (c) ui.splash(a ? 'Warga sepakat!' : 'Kurang tepat', REMBUK[b].k, a ? 'good' : 'bad', 5200); S(a ? 'naik' : 'gagal'); break;
    case 'proyekBaru': if (!quiet) setTimeout(() => ui.toast(`Proyek baru: ${PROYEK[SITES[a].type].nama}. Lihat kotak kuning di peta.`), 2600); break;
    case 'gotong': if (!quiet) ui.splash('Gotong royong!', `Kumpul di ${PROYEK[SITES[a].type].nama}, pencet aksi berkali-kali`); S('acara'); break;
    case 'proyekJadi': { const s = SITES[a]; act.confetti(s.x, s.z, 90); if (!quiet) ui.splash(`${PROYEK[s.type].nama} jadi!`, 'Yang ikut kerja dapat +40 poin.', 'good'); S('mandiri'); break; }
    case 'fase': if (quiet) break; if (a === 'laporan') { S('lapor'); keys.clear(); } else if (a === 'tamat') { const r = st.s.rp; S(r?.cara === 'kalah' ? 'tamat' : 'mandiri'); if (r?.cara !== 'kalah') for (let k = 0; k < 6; k++) setTimeout(() => act.confetti(cp.x + (Math.random() - 0.5) * 24, cp.z + (Math.random() - 0.5) * 16, 60), k * 350); } else if (a === 'demo') { ui.splash('Warga demo!', 'Datangi tiap kerumunan dan pencet aksi untuk menenangkan', 'bad', 4500); S('sirene'); snd.di('huu', cp.x, cp.z, { v: 0.7 }); shake = 0.8; gd = null; } else if (a === 'rusuh') { keys.clear(); ui.splash('Warga mengamuk!', 'Sudah terlambat. Kamu cuma bisa menonton.', 'bad', 6000); S('sirene'); snd.di('amuk', cp.x, cp.z, { v: 0.5 }); shake = 1.6; buzz(400); } else if (a === 'kerja') { const g = GOODS[Math.min(b + 1, NG - 1)]; if (b > 1 && b % 4 === 1 && !st.s.me?.[7] && b < 22) break; ui.splash('Triwulan ' + b, st.s.me?.[7] && b === 1 ? 'Lingkaran warna rompimu adalah desamu' : b > 1 && b < 7 ? `Barang baru: ${g.nama}. Pilar ${g.pilar}.` : b === 1 ? 'Ambil barang di depo, antar ke desa' : 'Warga makin banyak maunya'); S('naik'); } break;
    case 'upgrade': if (!quiet) setTimeout(() => ui.toast(`Bekal baru: ${UPGRADES[a].nama}`, 'good'), 300); break;
    case 'masuk': if (!quiet && !mine) ui.toast(`${b} masuk lapangan`); break; case 'keluar': if (!quiet) ui.toast(`${b} pulang`); break;
  }
}
const ALAMI = new Set(ALAM);
const buzz = (n) => { if (mode === 'main') try { navigator.vibrate?.(n); } catch {} };

// ---------- pemandu ----------
let gd = null, gdT = 0;
const jauh = (ax, az, bx, bz) => { const a = regOf(ax, az), b = regOf(bx, bz); return a === b ? hyp(ax - bx, az - bz) : hyp(ax - HALTE[a].x, az - HALTE[a].z) + hyp(bx - HALTE[b].x, bz - HALTE[b].z) + 14; };
function tuju(me, x, z, k, ikon, teks, henti = 0) { // beda wilayah: arahkan dulu ke halte
  const a = regOf(me.x, me.z), b = regOf(x, z); if (a !== b) { const H = HALTE[a]; if (hyp(H.x - me.x, H.z - me.z) > 3) point(me, H.x, H.z); ui.hint('hop' + a + b, 'halte', ['Naik bus di halte ke ', h('em', {}, WILAYAH[b].nama)]); return; }
  if (hyp(x - me.x, z - me.z) > henti) point(me, x, z); ui.hint(k, ikon, teks);
}
function guide(dt, me, s, time, v) {
  act.arrow.visible = false; const ph = s.me[1], duel = s.me[7]; if (!me) { ui.hint('', null, null); return; }
  if (ph === 'demo') { const d = nearest((s.dm || []).filter((d) => d[2] < 100), me, (d) => d); if (d) tuju(me, d[0], d[1], 'dm', 'demo', ['Masuk kerumunan, ', h('em', {}, 'pencet aksi terus')], 3); return; }
  if (ph === 'rusuh') { ui.hint('rs', 'demo', ['Tidak ada yang bisa kamu lakukan sekarang']); return; }
  if (ph !== 'kerja') { ui.hint('', null, null); return; } gdT -= dt; const rg = regOf(me.x, me.z), es = s.es, bl = es.find((e) => e.k === 'blast'), r = hyp(me.x, me.z); if (bl && r < BLAST_R + 1) { point(me, me.x * 3, me.z * 3); ui.hint('bl', 'blast', ['Keluar dari ', h('em', {}, 'lingkaran merah')]); return; }
  const ts = es.find((e) => e.k === 'tsunami' && e.ph < 2 && e.r === rg); if (ts) { const B = BUKIT[rg]; tuju(me, B.x, B.z, 'ts', 'bukit', ['Lari ke ', h('em', {}, 'bukit evakuasi')], BUKIT_R - 2.5); return; }
  if (me.st > 3) { ui.hint('', null, null); return; } if (me.st === 2) { const d = nearest(s.du || [], me, (d) => [d[1], d[2]]); if (d) point(me, d[1], d[2]); ui.hint('wt', 'debu', ['Lindas ', h('em', {}, 'awan debu')]); return; }
  if (me.items.includes(WARGA)) { const H = HALTE[rg]; tuju(me, H.x, H.z, 'sl', 'warga', ['Bawa warga ke ', h('em', {}, 'halte')], 3); return; }
  const giliran = (e) => rg === (e.r ?? 0) || (me.id + e.r) % 2 === 0; // separuh tim diarahkan membantu wilayah yang kena bencana
  const ap = (s.ap || []).length && nearest(s.ap.filter((a) => regOf(a[1], a[2]) === rg || es.some((e) => giliran(e) && regOf(a[1], a[2]) === e.r)), me, (a) => [a[1], a[2]]); if (ap && jauh(me.x, me.z, ap[1], ap[2]) < 90) { tuju(me, ap[1], ap[2], 'ap', 'karhutla', ['Dekati api, ', h('em', {}, 'pencet aksi')], 3); return; }
  if (!me.items.length) { // kejadian yang dekat didahulukan, asal tangan kosong
    const ko = nearest(v.items.filter((i) => i.g === WARGA && es.some((e) => e.n && regOf(i.x, i.z) === e.r && giliran(e))), me, (i) => [i.x, i.z]); if (ko) { tuju(me, ko.x, ko.z, 'ko', 'warga', ['Gendong ', h('em', {}, 'warga yang terjebak')]); return; }
    const pu = (s.vi || []).findIndex((x, i) => x && x[6] > 0 && jauh(me.x, me.z, VILLAGES[i].x, VILLAGES[i].z) < 110); if (pu >= 0) { const V = VILLAGES[pu]; tuju(me, V.x, V.z, 'pu' + pu, 'longsor', ['Bersihkan puing di ', h('em', {}, V.nama)], 4); return; }
    const rb = es.find((e) => e.k === 'rembuk' && e.ph === 0 && e.n < e.need), cw = es.some((e) => e.k === 'sapi') && nearest((v.cows || []).filter((c) => !c.in), me, (c) => [c.x, c.z]), wt = es.some((e) => e.k === 'debu') && nearest(s.wt || [], me, (w) => w);
    if (rb && jauh(rb.x, rb.z, me.x, me.z) < 42) { tuju(me, rb.x, rb.z, 'rb', 'rembuk', ['Masuk ', h('em', {}, 'lingkaran musyawarah')], 3); return; }
    if (wt && hyp(wt[0] - me.x, wt[1] - me.z) < 30) { point(me, wt[0], wt[1]); ui.hint('nt', 'debu', ['Naik ', h('em', {}, 'truk air')]); return; }
    if (cw && hyp(cw.x - me.x, cw.z - me.z) < 34) { // panah ke belakang sapi, lalu ke kandang
      const d = hyp(cw.x - PEN.x, cw.z - PEN.z) || 1, bx = cw.x + (cw.x - PEN.x) / d * 3.5, bz = cw.z + (cw.z - PEN.z) / d * 3.5, siap = hyp(me.x - PEN.x, me.z - PEN.z) > d + 1.5 && hyp(cw.x - me.x, cw.z - me.z) < 7;
      if (siap) point(me, PEN.x, PEN.z); else point(me, bx, bz); ui.hint(siap ? 'sp2' : 'sp1', 'sapi', siap ? ['Teriak! Giring ke ', h('em', {}, 'kandang')] : ['Ke belakang ', h('em', {}, 'sapi')]); return;
    }
  }
  const pj = s.pj, boleh = (v) => v && (!duel || v[7] === st.me), asal = (g, x, z) => sumber(g, x, z, s.me[3], s.me[8]); if (gdT <= 0 || !valid(gd, me, s)) {
    gdT = 0.5; gd = null; let best = 1e9; const try_ = (o, c) => { if (c < best) { best = c; gd = o; } };
    if (pj && pj.ph === 1) { const q = SITES[pj.s], d = jauh(q.x, q.z, me.x, me.z); if (d < 60) try_({ k: 'gr', x: q.x, z: q.z }, d * 0.3); }
    if (me.items.length) { s.vi.forEach((v, i) => { if (boleh(v)) for (const n of v[4]) if (me.items.includes(n[1])) { const V = VILLAGES[i], d = jauh(V.x, V.z, me.x, me.z), left = n[4] - time; try_({ k: 'v', i, n: n[0], g: n[1], x: V.x, z: V.z }, left < d / 11 ? 500 + d : d + left * 0.3 - (n[6] ? 20 : 0)); } }); if (pj && !pj.ph) for (const n of pj.need) if (n[2] < n[1] && me.items.includes(n[0])) { const q = SITES[pj.s]; try_({ k: 'p', g: n[0], x: q.x, z: q.z }, jauh(q.x, q.z, me.x, me.z) + 12); } }
    else if (!gd) { s.vi.forEach((v, i) => { if (boleh(v)) for (const n of v[4]) { const V = VILLAGES[i], D = asal(n[1], V.x, V.z); if (!D) continue; const d = jauh(D.x, D.z, me.x, me.z) + jauh(V.x, V.z, D.x, D.z), left = n[4] - time; try_({ k: 'd', i, n: n[0], g: n[1], x: D.x, z: D.z, D }, left < d / 11 ? 500 + d : d + left * 0.5 - (n[6] ? 25 : 0)); } }); if (pj && !pj.ph) for (const n of pj.need) if (n[2] < n[1]) { const q = SITES[pj.s], D = asal(n[0], q.x, q.z); if (D) try_({ k: 'd', p: 1, g: n[0], x: D.x, z: D.z, D }, jauh(D.x, D.z, me.x, me.z) + 45); } }
  }
  if (!gd) { if (me.items.length) ui.hint('x' + me.items[0], GOODS[me.items[0]].key, ['Belum ada yang minta ini. Tunggu atau ', h('em', {}, 'lempar')]); else if (duel) ui.hint('idd', 'koin', ['Desamu aman. Saatnya ', h('em', {}, 'usil')]); else ui.hint('idle', null, ['Semua kebutuhan sedang aman']); return; }
  const G = GOODS[gd.g]; if (gd.k === 'd') tuju(me, gd.x, gd.z, 'd' + gd.g + gd.D.reg, G.key, ['Ambil ', h('em', {}, G.nama), ' di ' + (gd.D.reg && gd.g < NG ? 'Posko ' + WILAYAH[gd.D.reg].nama : G.depo)], 5);
  else if (gd.k === 'v') { const V = VILLAGES[gd.i], iz = s.vi[gd.i][5] < 10 && WILAYAH[V.reg].adat && regOf(me.x, me.z) === V.reg; tuju(me, V.x, V.z, 'v' + gd.i + gd.g + iz, iz ? 'adat' : G.key, iz ? ['Permisi dulu, ', h('em', {}, 'diam di lingkaran ' + V.nama)] : ['Antar ke ', h('em', {}, V.nama)], 5); }
  else if (gd.k === 'p') tuju(me, gd.x, gd.z, 'p' + gd.g, G.key, ['Antar ke proyek ', h('em', {}, PROYEK[SITES[pj.s].type].nama)], 5); else tuju(me, gd.x, gd.z, 'gr', 'proyek', ['Bantu bangun ', h('em', {}, PROYEK[SITES[pj.s].type].nama)], 4);
}
const nearest = (l, me, f) => { let b = null, m = 1e9; for (const o of l) { const [x, z] = f(o), d = jauh(x, z, me.x, me.z); if (d < m) { m = d; b = o; } } return b; };
function valid(g, me, s) { if (!g) return false; if (g.k === 'v' || (g.k === 'd' && !g.p)) return !!s.vi[g.i] && s.vi[g.i][4].some((n) => n[0] === g.n) && (g.k === 'd') === !me.items.length; if (g.k === 'd') return !me.items.length && !!s.pj; return !!s.pj; }
function point(me, x, z) { const a = Math.atan2(x - me.x, z - me.z), d = 2.5 + Math.sin(performance.now() / 160) * 0.16; act.arrow.visible = true; act.arrow.position.set(me.x + Math.sin(a) * d, 0.3, me.z + Math.cos(a) * d); act.arrow.rotation.y = a; }

// ---------- kualitas otomatis ----------
let qN = 0, qS = 0, qL = 0; function quality(dt) { if (document.hidden || dt > 0.12) return; qS += dt; if (++qN < 100) return; const ms = (qS / qN) * 1000; qN = qS = 0; if (ms > 23 && qL < 5) { qL++; if (qL === 1) pr = Math.min(pr, 1.35); if (qL === 2) pr = Math.min(pr, 1); if (qL === 3) { sun.castShadow = false; } if (qL === 4) pr = Math.min(pr, 0.8); if (qL === 5) pr = 0.65; size(); } }

// ---------- putaran utama ----------
let last = performance.now(), layT = 0, tikL = 0; const look = new THREE.Vector3(), MERAHSENJA = new THREE.Color('#d9705a'), ABU = new THREE.Color('#a8959a');
function frame(ms) {
  requestAnimationFrame(frame); const raw = (ms - last) / 1000; last = ms; const dt = clamp(raw, 0.001, 0.1), now = performance.now() / 1000; quality(raw); readInput(); push(false);
  const v = st.frame(dt, now, inp.x, inp.z), s = st.s; toko.render(dt, now); if (!v || !s.me) { R.render(scene, cam); return; } while (evq.length) onEvent(evq.shift());
  const me = v.players.find((p) => p.id === st.me) || null, T = st.time, tr = s.me[7] ? me?.trust ?? 70 : st.last.tr / 10, rusuh = s.me[1] === 'rusuh'; trust += (tr - trust) * Math.min(1, dt * 4);
  // kamera
  const pt = W < H; if (mode === 'main' && me && rusuh && !LAYAR) { cp.a += dt * 0.12; cp.x += (0 - cp.x) * Math.min(1, dt * 1.6); cp.z += (0 - cp.z) * Math.min(1, dt * 1.6); const rr = pt ? 56 : 44; cam.position.lerp(look.set(Math.sin(cp.a) * rr, pt ? 38 : 28, Math.cos(cp.a) * rr), Math.min(1, dt * 2)); look.set(0, 1, 0); }
  else if (mode === 'main' && me) { const P = st.pred, lx = P && !P.stun ? P.vx * 0.22 : 0, lz = P && !P.stun ? P.vz * 0.18 : 0; cp.x += (me.x + lx - cp.x) * (1 - Math.exp(-7 * dt)); cp.z += (me.z + lz - cp.z) * (1 - Math.exp(-7 * dt)); const D = pt ? 1.12 : 1; cam.position.set(cp.x, 25.5 * D, cp.z + 20.5 * D); look.set(cp.x, 0.6, cp.z - (pt ? 0.5 : 1.2)); }
  else { cp.a += dt * (calm ? 0.01 : 0.045); layT += dt; const luas = LAYAR && s.me[8] > 0 ? 1.9 : 1, rr = LAYAR ? (74 + Math.sin(layT * 0.09) * 14) * luas : 58, hh = LAYAR ? 50 * luas : 25; cp.x = 0; cp.z = 0; cam.position.set(Math.sin(cp.a) * rr, hh, Math.cos(cp.a) * rr); look.set(0, LAYAR ? 0 : 3, 0); if (!LAYAR && W > 860) { look.x += Math.cos(cp.a) * 11; look.z -= Math.sin(cp.a) * 11; } }
  if (shake > 0) { shake = Math.max(0, shake - dt * 2.2); if (!calm) { cam.position.x += (Math.random() - 0.5) * shake * 1.3; cam.position.y += (Math.random() - 0.5) * shake * 1.3; } } cam.lookAt(look); cam.updateMatrixWorld();
  // suasana: siang ke senja sepanjang triwulan
  const kerja = s.me[1] === 'kerja', day = kerja ? clamp(1 - (s.me[2] - T) / 80, 0, 1) : 1, dusk = clamp((day - 0.6) / 0.4, 0, 1), rain = st.env.rain; sky.lerp(rain ? RAIN : SKY.clone().lerp(DUSK, dusk * 0.75), Math.min(1, dt * 2)); scene.fog.color.copy(sky); if (rusuh || s.me[1] === 'demo') sky.lerp(MERAHSENJA, Math.min(1, dt * 3)); else if (s.es.some((e) => e.k === 'letusan')) sky.lerp(ABU, Math.min(1, dt * 1.5)); const far = mode === 'main' && !LAYAR && !rusuh; scene.fog.near = far ? 60 : 110; scene.fog.far = far ? 190 : 330;
  sun.intensity += ((rain ? 1.1 : 2.05 - dusk * 0.15) - sun.intensity) * Math.min(1, dt * 2); sun.color.setRGB(1, 0.95 - dusk * 0.13, 0.86 - dusk * 0.3); const sa = lerp(-0.7, 0.9, day), cx = far ? cp.x : 0, cz = far ? cp.z : 0; const ext = far ? 40 : 92; if (sun.shadow.camera.right !== ext) { Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, far: far ? 150 : 260 }); sun.shadow.camera.updateProjectionMatrix(); } const gx = Math.round(cx), gz = Math.round(cz), sd = far ? 1 : 2; sun.position.set(gx + Math.sin(sa) * 40 * sd, 52 * sd, gz + 24 * sd); sun.target.position.set(gx, 0, gz);
  // keadaan untuk dunia
  const held = new Set(me?.items || []), want = new Set(), needy = new Set(); s.vi.forEach((x, i) => { if (x && x[4].length) { needy.add(i); if ((!s.me[7] || x[7] === st.me) && x[4].some((n) => held.has(n[1]))) want.add(i); } });
  if (mode === 'main' && !LAYAR) guide(dt, me, s, T, v); else act.arrow.visible = false; world.update(dt, { want, depWant: mode === 'main' && gd?.k === 'd' ? DEPOTS.indexOf(gd.D) : -1, es: s.es });
  if (mode === 'main') { const x = me ? me.x : 0, z = me ? me.z : 0; snd.setLokasi(x, z, rain); snd.setDunia({ x, z, T, s, v }); } else { snd.setLokasi(null); snd.setDunia(null); }
  if (mode === 'main' && me) U.me.value.set(me.x, 0, me.z); else U.me.value.set(9999, 0, 9999); world.ghost(mode === 'main' ? me : null); act.halo.visible = !!me && mode === 'main' && me.st !== 1; if (me) { act.halo.position.set(me.x, 0.12, me.z); act.halo.scale.setScalar(me.st === 2 ? 2.4 : 1); }
  act.render(dt, { ...v, me: mode === 'main' ? st.me : 0, dust: s.du || [], wt: s.wt || [], stages: world.stages, needy, bridges: st.env.bridges, rain, reg: s.me[8] }, cp); world.wil.render(dt, s, v, { time: T, me, id: st.me, act, layar: LAYAR, cols: COLS, debu: DUSTC, air: WATER, warna: (id) => COLS[st.roster.get(id)?.color ?? 8], goyang: (n) => { if (mode === 'main') shake = Math.max(shake, n); } }); if (mode !== 'main') for (const n of act.names.values()) n.s.visible = LAYAR; else for (const n of act.names.values()) n.s.visible = true;
  if (mode === 'main') {
    ui.update(dt, { s, view: v, me, id: st.me, proj, W, H, time: T, trust, layar: LAYAR, room: jalurNet === 'net' || (roomCode && roomCode !== 'RING1') ? roomCode : '', roster: st.roster }); const atP = s.pj?.ph === 1 && me && hyp(me.x - SITES[s.pj.s].x, me.z - SITES[s.pj.s].z) < 5; const L = s.me[1] === 'demo' ? 'Bujuk' : me?.st > 3 ? 'Lepas!' : (s.ap || []).some((a) => me && hyp(a[1] - me.x, a[2] - me.z) < 3.7) ? 'Siram' : (s.vi || []).some((x, i) => x && x[6] > 0 && me && hyp(VILLAGES[i].x - me.x, VILLAGES[i].z - me.z) < V_RADIUS + 0.5) ? 'Gali' : s.me[7] && me && !me.items.length && (s.vi || []).some((x, i) => x && x[7] && x[7] !== st.me && x[8] > 0 && hyp(VILLAGES[i].x - me.x, VILLAGES[i].z - me.z) < V_RADIUS) ? 'Gondol' : me?.st === 2 ? 'Turun' : atP ? 'Kerja!' : me?.items.length ? 'Lempar' : 'Teriak'; if ($('actL').textContent !== L) $('actL').textContent = L;
    const cd = st.dashAt ? clamp(1 - (st.dashAt - T) / (st.dashCd || 1), 0, 1) : 1; $('bDash').style.setProperty('--p', cd * 100 + '%'); snd.setHeat(kerja ? clamp((60 - tr) / 60 + s.me[0] * 0.02 + day * 0.25, 0, 1) : 0); const lf = Math.ceil(s.me[2] - T); if (kerja && lf <= 5 && lf > 0 && lf !== tikL) { tikL = lf; snd.sfx('tik'); }
  } else for (const m of ui.marks.children) m.remove();
  R.render(scene, cam);
}

// ---------- mulai ----------
(async () => {
  try { await Promise.race([Promise.all([document.fonts.load('58px Anton'), document.fonts.load('800 34px "Work Sans"')]), new Promise((r) => setTimeout(r, 1500))]); } catch {}
  drawForm();
  if (LAYAR) { await probe(); mode = 'main'; document.body.classList.remove('menu'); $('menu').hidden = true; $('hud').hidden = false; if (info) { jalurNet = 'lan'; attach(new WsNet({ t: 'lihat', mode: Q.get('m') === 'duel' ? 'duel' : 'coop', room: Q.get('r') || 'RING1' })); const u = joinURL(); document.body.append(h('div', { id: 'qrb', class: 'paper' }, h('h3', {}, 'Ikut main'), await qrSVG(u), h('div', { style: 'overflow-wrap:anywhere;margin-top:6px' }, u.replace(/^https?:\/\//, '').replace(/\/$/, '')))); } else attach(new LocalNet({ minCrew: 0, botExtra: 12, botWeight: 1 })); }
  else { toMenu(); probe(); }
  requestAnimationFrame(frame);
})();
window.__ring = { get st() { return st; }, get net() { return net; }, R, scene, cam, world, act, inp, ui, get mode() { return mode; }, toko, akun, masukGame, set pilih(v) { pilih = v; tombolMenu(); }, cp };
