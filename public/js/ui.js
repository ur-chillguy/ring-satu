// HUD, penanda, panel laporan, musyawarah, bagikan.
import { iconURL } from './toon.js';
import { GOODS, EVENTS, PROYEK, UPGRADES, PROPER, REMBUK, WARNA, EMOTE, STAGE, WILAYAH, TOKO, MASA, T_BAHAGIA, DUEL_Q, NG } from '../shared/config.js';
import { VILLAGES, DEPOTS, SITES, R_ROAD, R_PIT, R_MAX, PEN, LAKE, riverX, TAU, hyp, clamp, BLAST_R, REG, HALTE, BUKIT, BUKIT_R, regOf, depoBuka } from '../shared/world.js';

export const $ = (i) => document.getElementById(i);
export function h(tag, p, ...kids) { const e = document.createElement(tag); for (const k in p || {}) { if (k === 'class') e.className = p[k]; else if (k.startsWith('on')) e[k] = p[k]; else if (k === 'style') e.style.cssText = p[k]; else e.setAttribute(k, p[k]); } for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c)); return e; }
const IC = {}; export const ic = (k) => (IC[k] ||= iconURL(k)); const img = (k) => h('img', { src: ic(k), alt: '' });
const txt = (e, s) => { if (e._t !== s) { e._t = s; e.textContent = s; } };

const REG_K = 58, JUDUL = { kalah: 'Warga rusuh, operasional lumpuh', masa: 'Tambang tutup dengan terhormat', bahagia: 'Semua desa bahagia!', duel: 'Duel selesai' }, CERITA = { kalah: 'Demo tidak berhasil diredam.', masa: `Umur tambang ${MASA} triwulan tuntas dan warga siap mandiri.`, bahagia: 'Enam wilayah hidup tenteram bareng.' };
export class UI {
  constructor() { this.mk = new Map(); this.says = new Map(); this.floats = []; this.marks = $('marks'); this.mini = $('mini').getContext('2d'); this.miniT = 0; this.evK = ''; this.repK = ''; this.askK = ''; this.hintK = ''; this.boardT = 0; this.chipK = this.halK = ''; this.tokoOn = false; this.siapToko(); }
  reset() { this.marks.textContent = ''; this.mk.clear(); this.says.clear(); this.floats = []; $('toasts').textContent = ''; $('splash').textContent = ''; $('ask').hidden = $('report').hidden = true; this.repK = this.askK = this.evK = this.hintK = this.chipK = this.halK = ''; $('halte').hidden = true; $('chips').textContent = ''; this.stunE?.remove(); this.stunE = null; this.bukaToko(false); }
  toast(t, cls = '') { const b = $('toasts'), e = h('div', { class: 'toast ' + cls }, t); b.append(e); while (b.children.length > 4) b.firstChild.remove(); setTimeout(() => e.remove(), 3400); }
  splash(t, s, cls = '', ms = 2300) { const b = $('splash'), e = h('div', { class: cls }, h('b', {}, t), s ? h('span', {}, s) : null); b.replaceChildren(e); clearTimeout(this.spT); this.spT = setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 320); }, ms); }
  say(id, k) { const o = this.says.get(id); if (o) o.e.remove(); const e = h('div', { class: 'say' }, EMOTE[k]); this.marks.append(e); this.says.set(id, { e, t: 2.4 }); }
  float(x, y, z, t, c) { if (this.floats.length > 14) this.floats.shift().e.remove(); const e = h('div', { class: 'fl', style: c ? 'color:' + c : '' }, t); this.marks.append(e); this.floats.push({ e, x, y, z, t: 0 }); }

  // g: {state, view, me, proj(x,y,z)->[sx,sy,behind], W,H, time}
  update(dt, g) {
    const { s, time, me } = g, m = s.me; if (!m) return;
    const duel = m[7], ph = m[1], N = duel ? DUEL_Q : MASA; txt($('twn'), ph === 'demo' ? 'Demo' : ph === 'rusuh' ? 'Rusuh' : ph === 'tamat' ? 'Selesai' : (g.W < 860 ? 'Tw ' : 'Triwulan ') + m[0] + '/' + N); const left = Math.max(0, Math.ceil(m[2] - time)); txt($('twt'), String(left)); $('twt').className = left <= 10 && m[1] === 'kerja' ? 'low' : '';
    const dm = ph === 'demo' && s.dm, tr = dm ? dm.reduce((a, d) => a + d[2], 0) / dm.length : ph === 'rusuh' ? 0 : g.trust; txt($('trl'), dm ? 'Massa yang tenang' : ph === 'rusuh' ? 'Warga mengamuk' : duel ? 'Warga desamu' : g.W < 480 ? 'Kepercayaan' : 'Kepercayaan warga'); txt($('trv'), Math.ceil(tr) + (dm ? '%' : '')); $('trb').style.transform = `scaleX(${tr / 100})`; $('trb').style.backgroundColor = tr > 55 ? 'var(--grn)' : tr > 28 ? 'var(--yel)' : 'var(--red)'; $('trust').className = tr < 20 && m[1] === 'kerja' ? 'bad' : '';
    document.body.classList.toggle('demo', ph === 'demo'); document.body.classList.toggle('rusuh', ph === 'rusuh'); document.body.classList.toggle('duel', !!duel); this.markers(dt, g); this.chips(g); this.halte(g); this.belanja(g); this.stun(g); this.events(g); this.report(g); this.ask(g);
    if ((this.miniT -= dt) <= 0) { this.miniT = 0.12; this.drawMini(g); } if ((this.boardT -= dt) <= 0) { this.boardT = 0.5; this.board(g); }
  }
  // ---------- keping info: room, desa bahagia, koin ----------
  chips(g) {
    const { s, me } = g, m = s.me, duel = m[7], hp = s.hp, on = hp && hp[1] === hp[2] && g.trust > 40, reg = me ? regOf(me.x, me.z) : 0;
    const L = [g.room && ['room', null, 'Room ' + g.room], duel && me && ['koin', 'koin', String(me.koin | 0)], hp && [on ? 'baik' : '', 'tamu', on ? `Semua bahagia, tahan ${Math.max(0, T_BAHAGIA - hp[0])} detik` : `Desa bahagia ${hp[1]}/${hp[2]}`], m[8] > 0 && ['', 'halte', WILAYAH[reg].nama]].filter(Boolean), k = JSON.stringify(L);
    if (k !== this.chipK) { this.chipK = k; $('chips').replaceChildren(...L.map(([c, i, t]) => (c === 'room' ? h('button', { onclick: () => this.onShare?.() }, t) : h('div', { class: c }, i && img(i), t)))); }
  }
  halte(g) {
    const { s, me } = g, m = s.me, b = $('halte'), r = me ? regOf(me.x, me.z) : 0, H = HALTE[r], ada = me && m[1] === 'kerja' && m[8] > 0 && !me.st && hyp(me.x - H.x, me.z - H.z) < 5.2 && !g.layar && $('ask').hidden;
    if (!ada) { if (!b.hidden) { b.hidden = true; this.halK = ''; } return; }
    const n = REG.map((_, i) => (s.vi || []).reduce((a, v, j) => a + (v && VILLAGES[j].reg === i ? v[4].length : 0), 0)), L = []; for (let i = 0; i <= m[8]; i++) if (i !== r) L.push(i); const k = r + ':' + L.map((i) => i + '.' + n[i]).join(); this.halL = L; if (k === this.halK) return; this.halK = k;
    b.replaceChildren(h('h3', {}, 'Mau ke mana?'), h('div', { class: 'hl' }, L.map((i) => h('button', { class: n[i] ? 'ada' : '', onclick: () => this.onHop?.(i) }, WILAYAH[i].nama, n[i] ? h('span', {}, n[i] + ' permintaan') : null)))); b.hidden = false;
  }
  // ---------- toko gangguan duel ----------
  siapToko() { $('dlist').replaceChildren(...(this.tkB = TOKO.map((t, i) => h('button', { 'aria-label': `${t.nama}, ${t.harga} koin. ${t.ket}`, onclick: () => { this.onBeli?.(i); this.bukaToko(false); }, onpointerenter: () => $('dket').replaceChildren(h('em', {}, t.nama + ' '), t.ket), onpointerleave: () => ($('dket').textContent = '') }, i < 10 ? h('kbd', {}, String((i + 1) % 10)) : null, img(t.key), h('b', {}, String(t.harga)), h('span', {}, t.nama), h('small', {}, t.ket))))); }
  bukaToko(on) { this.tokoOn = on; }
  belanja(g) { const duel = g.s.me[7] && g.s.me[1] === 'kerja' && g.me && !g.layar, kecil = g.W < 860 || document.body.classList.contains('touch'); $('bToko').hidden = !(duel && kecil); $('dtoko').hidden = !(duel && (!kecil || this.tokoOn)); if (duel) this.tkB.forEach((b, i) => b.classList.toggle('no', TOKO[i].harga > g.me.koin || g.me.st > 3)); }
  stun(g) {
    const S = g.me?.st, t = S > 3 ? g.me.sisa : 0; if (!t) { this.stunE?.remove(); this.stunE = null; return; } if (!this.stunE) { this.stunE = h('div', { id: 'stunb' }, h('b', {}), h('span', {})); $('hud').append(this.stunE); }
    txt(this.stunE.firstChild, `${{ 4: 'Tersangkut jerat', 5: 'Ditangkap polisi', 6: 'Masuk lubang' }[S]} ${t}`); txt(this.stunE.lastChild, S === 5 ? (g.me.koin >= 40 ? 'Pencet aksi untuk bayar denda 40 koin' : 'Pencet aksi terus biar cepat bebas') : 'Pencet aksi terus biar cepat lepas');
  }
  hint(k, icon, parts) { if (k === this.hintK) return; this.hintK = k; $('hint').replaceChildren(...(parts ? [icon && img(icon), h('span', {}, parts)].filter(Boolean) : [])); }

  markers(dt, g) {
    const { s, time, me, W, H } = g, held = new Set(me?.items || []), live = new Set(), edge = [], put = [], duel = s.me[7], rg = me ? regOf(me.x, me.z) : 0;
    (s.vi || []).forEach((v, i) => {
      if (!v || !v[4].length || s.me[1] !== 'kerja' || (duel && v[7] !== g.id) || (me && VILLAGES[i].reg !== rg)) return; live.add(i); let o = this.mk.get(i); const key = v[4].map((n) => n.slice(0, 4).join()).join('|');
      if (!o) { o = { e: h('div', { class: 'mk' }), key: '' }; this.marks.append(o.e); this.mk.set(i, o); }
      if (o.key !== key) { o.key = key; o.n = v[4].map((n) => { const e = h('div', { class: 'nd' + (n[6] ? ' tamu' : '') }, img(GOODS[n[1]].key), n[2] - n[3] > 1 ? h('b', {}, '×' + (n[2] - n[3])) : null); return { e, n }; }); o.e.replaceChildren(h('i', { class: 'ar' }), ...o.n.map((x) => x.e)); }
      const best = o.n.reduce((a, b) => (held.has(b.n[1]) - held.has(a.n[1]) || a.n[4] - b.n[4]) > 0 ? b : a); let urg = 1; for (const x of o.n) { x.e.classList.toggle('pri', x === best); const p = clamp((x.n[4] - time) / x.n[5], 0, 1); urg = Math.min(urg, p); x.e.style.setProperty('--p', (p * 100).toFixed(0) + '%'); x.e.style.setProperty('--c', p > 0.5 ? '#3fa34d' : p > 0.22 ? '#f2c230' : '#e5383b'); x.e.classList.toggle('hit', held.has(x.n[1])); }
      const [sx, sy, back] = g.proj(VILLAGES[i].x, 8.2, VILLAGES[i].z), w = o.e.offsetWidth || 60, hh = 58, top = W < 860 ? 160 : 130, L = 10, R = W - 10, B = H - 30, out = back || sx < L || sx > R || sy < top - 30 || sy > B; const hit = v[4].some((n) => held.has(n[1]));
      o.out = out; o.sx = sx; o.sy = sy; o.back = back; o.pr = (hit ? 0 : held.size ? 5 : 1) + urg; if (out) edge.push(o); else { o.e.className = 'mk'; o.e.style.opacity = 1; o.e.style.zIndex = 0; o.e.style.transform = `translate(${sx - w / 2}px,${sy - hh}px)`; }
    });
    edge.sort((a, b) => a.pr - b.pr); edge.forEach((o, k) => {
      if (k >= (W < 860 ? 3 : 5) || g.layar) { o.e.style.opacity = 0; return; } const cx = W / 2, cy = H / 2; let dx = o.sx - cx, dy = o.sy - cy; if (o.back) { dx = -dx; dy = -dy; } const mx = W / 2 - 44, my0 = Math.max(56, H / 2 - (W < 860 ? 236 : 160)), my1 = Math.max(56, H / 2 - (W < 860 ? 190 : 150)), my = dy < 0 ? my0 : my1, q = Math.min(mx / Math.abs(dx || 1), my / Math.abs(dy || 1)); o.e.className = 'mk edge'; const x = cx + dx * q, w = o.e.offsetWidth || 44, X = clamp(x - w / 2, 6, W - w - 6); let y = cy + dy * q; for (let t = 0; t < 4; t++) { const c = put.find((c) => Math.abs(c[1] - y) < 48 && X < c[0] + c[2] + 14 && c[0] < X + w + 14); if (!c) break; y = c[1] + (y >= c[1] || c[1] < 260 ? 52 : -52); } put.push([X, y, w]);
      o.e.style.opacity = 0.95; o.e.style.transform = `translate(${X}px,${y - 22}px)`; o.e.firstChild.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
    });
    for (const [i, o] of this.mk) if (!live.has(i)) { o.e.remove(); this.mk.delete(i); }
    for (const [id, o] of this.says) { const p = g.view.players.find((p) => p.id === id); o.t -= dt; if (o.t <= 0 || !p) { o.e.remove(); this.says.delete(id); continue; } const [x, y] = g.proj(p.x, p.y + 4.2 + p.items.length * 0.6, p.z); o.e.style.transform = `translate(${x - o.e.offsetWidth / 2}px,${y - 34}px)`; }
    for (let i = this.floats.length - 1; i >= 0; i--) { const f = this.floats[i]; f.t += dt; if (f.t > 1.1) { f.e.remove(); this.floats.splice(i, 1); continue; } const [x, y] = g.proj(f.x, f.y + f.t * 2.4, f.z); f.e.style.transform = `translate(${x - 18}px,${y - 30}px)`; f.e.style.opacity = f.t > 0.7 ? 1 - (f.t - 0.7) / 0.4 : 1; }
  }

  events(g) {
    const { s, time } = g, L = (s.es || []).map((e) => [e.k, e]), pj = s.pj && s.me[1] === 'kerja' ? s.pj : null, key = L.map(([k, e]) => k + (e.ph ?? '') + (e.n ?? '')).join() + (pj ? JSON.stringify([pj.ph, pj.need, pj.n]) : '');
    if (key !== this.evK) {
      this.evK = key; this.evT = []; const out = L.map(([k, e]) => { const b = h('b', {}); this.evT.push([b, e]); const ket = k === 'rembuk' ? (e.ph === 0 ? `Musyawarah: butuh ${e.need} orang, baru ${e.n}` : 'Musyawarah berjalan') : k === 'tamu' ? 'Penilai di ' + VILLAGES[e.v].nama + ', poin x3' : k === 'blast' ? 'Peledakan sebentar lagi' : (g.s.me[8] ? WILAYAH[e.r]?.nama + ': ' : '') + (k === 'tsunami' && e.ph === 0 ? 'ombak datang, lari ke bukit' : k === 'tsunami' && e.ph === 1 ? 'ombak masuk!' : e.n ? `${e.n} warga belum selamat, bawa ke halte` : EVENTS[k].ket); return h('div', { class: 'ev' }, img(k), h('span', {}, ket), b); });
      if (pj) { const P = PROYEK[SITES[pj.s].type]; out.push(h('div', { class: 'ev proyek' }, img('proyek'), h('span', {}, pj.ph ? `${P.nama}: kumpul dan pencet aksi!` : P.nama), ...(pj.ph ? [this.pjb = h('b', {})] : pj.need.map((n) => h('span', { class: 'g' }, img(GOODS[n[0]].key), `${n[2]}/${n[1]}`))))); }
      $('evs').replaceChildren(...out);
    }
    for (const [b, e] of this.evT || []) txt(b, Math.max(0, Math.ceil(e.e - time)) + ''); if (pj?.ph && this.pjb) txt(this.pjb, Math.min(100, pj.w) + '%');
  }

  board(g) {
    const duel = g.s.me[7], nl = (p) => p.score + (duel ? Math.round(p.trust || 0) + (g.s.vi || []).reduce((a, v) => a + (v && v[7] === p.id ? v[0] * 25 + v[8] * 10 : 0), 0) : 0), L = [...g.view.players].map((p) => ({ id: p.id, name: p.name, color: p.color, score: nl(p) })).sort((a, b) => b.score - a.score), n = g.layar ? 12 : 6, top = L.slice(0, n), mine = L.findIndex((p) => p.id === g.id), rows = top.map((p, i) => [i + 1, p]); if (mine >= n) rows.push([mine + 1, L[mine]]);
    $('board').replaceChildren(...rows.map(([r, p]) => h('div', { class: p.id === g.id ? 'me' : '' }, h('i', { style: 'background:' + WARNA[p.color] }), h('span', {}, r + '. ' + p.name), h('b', {}, String(p.score)))));
  }

  drawMini(g) {
    const c = this.mini, S = 260, s = g.s, rg = g.me && !g.layar ? regOf(g.me.x, g.me.z) : 0, luar = g.layar && s.me[8] > 0, q = REG[rg], R = rg ? q.r : luar ? 236 : R_MAX, k = S / 2 / (R + 4), X = (x) => S / 2 + (x - q.x) * k, Z = (z) => S / 2 + (z - q.z) * k; c.clearRect(0, 0, S, S); c.save(); c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 3, 0, TAU); c.fillStyle = rg ? ['', '#ecd9a0', '#6f9f62', '#a3ad82', '#b9b8be', '#7a727e'][rg] : '#cfe3ae'; c.fill(); c.clip();
    const lebar = (x, z, r, f, st = 2, ln = '#15141a') => { c.beginPath(); c.arc(X(x), Z(z), r, 0, TAU); if (f) { c.fillStyle = f; c.fill(); } if (st) { c.lineWidth = st; c.strokeStyle = ln; c.stroke(); } }, dot = lebar;
    if (rg && q.laut) { c.save(); c.translate(S / 2, S / 2); c.rotate(q.a); c.fillStyle = '#39a9c4'; c.fillRect(q.laut * k, -S, S, S * 2); c.restore(); }
    if (luar) for (let i = 1; i <= s.me[8]; i++) lebar(REG[i].x, REG[i].z, REG_K * k, ['', '#ecd9a0', '#6f9f62', '#a3ad82', '#b9b8be', '#7a727e'][i], 3);
    if (!rg) {
      c.strokeStyle = '#39b3b5'; c.lineWidth = 7.4 * k; c.beginPath(); for (let z = -104; z <= 104; z += 6) c.lineTo(X(riverX(z)), Z(z)); c.stroke(); lebar(LAKE.x, LAKE.z, 9 * k, '#39b3b5', 0);
      lebar(0, 0, 34 * k, '#e7b27c', 0); lebar(0, 0, R_ROAD * k, null, 6.5 * k, '#94694a'); lebar(0, 0, R_PIT * k, '#5b4a45', 0);
    } else { const b = BUKIT[rg]; lebar(b.x, b.z, BUKIT_R * k, '#8fcf6a', 3); }
    for (const e of s.es || []) if (e.k === 'banjir' && e.r === rg) { c.fillStyle = 'rgba(57,150,190,.4)'; c.fillRect(0, 0, S, S); }
    for (const d of DEPOTS) if (depoBuka(d, s.me[3], s.me[8])) dot(d.x, d.z, rg ? 8 : 6, GOODS[d.g].warna); const duel = s.me[7];
    (s.vi || []).forEach((v, i) => { if (!v) return; const V = VILLAGES[i], punya = duel && v[7] === g.id, minta = v[4].length && (!duel || punya); dot(V.x, V.z, minta ? 10 : 7, minta ? '#ff6a13' : duel ? WARNA[g.roster?.get(v[7])?.color] || '#f4efe3' : v[0] >= 5 ? '#f2c230' : v[0] >= 3 ? '#9be15d' : '#f4efe3', punya ? 5 : 3); });
    if (s.me[8] > 0) { const H = HALTE[rg]; c.fillStyle = '#f2c230'; c.strokeStyle = '#15141a'; c.lineWidth = 3; c.fillRect(X(H.x) - 9, Z(H.z) - 6, 18, 12); c.strokeRect(X(H.x) - 9, Z(H.z) - 6, 18, 12); }
    if (s.pj) { const q = SITES[s.pj.s]; c.fillStyle = '#f2c230'; c.strokeStyle = '#15141a'; c.lineWidth = 3; c.fillRect(X(q.x) - 7, Z(q.z) - 7, 14, 14); c.strokeRect(X(q.x) - 7, Z(q.z) - 7, 14, 14); }
    for (const e of s.es || []) { if (e.k === 'rembuk') dot(e.x, e.z, 13, null, 5, '#7b4fd0'); if (e.k === 'blast') dot(0, 0, BLAST_R * k, null, 6, '#e5383b'); if (e.k === 'sapi') dot(PEN.x, PEN.z, 8, '#fff'); }
    for (const d of s.dm || []) dot(d[0], d[1], 9, d[2] >= 100 ? '#3fa34d' : '#e5383b'); for (const a of s.ap || []) dot(a[1], a[2], 5, '#ff6a13', 1.5); for (const i of g.view.items) if (i.g > 12) dot(i.x, i.z, 6, '#f0a35e'); for (const n of g.view.npc) dot(n.x, n.z, 4, '#e5383b', 1.5);
    for (const q of g.view.cows) dot(q.x, q.z, 4, '#fff', 1.5); for (const d of s.du || []) dot(d[1], d[2], 4, '#b98a55', 0); for (const w of s.wt || []) dot(w[0], w[1], 6, '#19b5b0'); for (const p of g.view.players) if (p.id !== g.id) dot(p.x, p.z, 4, WARNA[p.color], 1.2); if (g.me) dot(g.me.x, g.me.z, 7, '#fff', 4);
    c.restore(); c.lineWidth = 6; c.strokeStyle = '#15141a'; c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 4, 0, TAU); c.stroke();
  }

  ask(g) {
    const e = (g.s.es || []).find((e) => e.k === 'rembuk' && e.ph === 1), near = e && g.me && hyp(g.me.x - e.x, g.me.z - e.z) < 5, b = $('ask'); if (!near) { if (!b.hidden) { b.hidden = true; this.askK = ''; this.ans = -1; } return; }
    const k = e.qi + ':' + e.e; if (k !== this.askK) { this.askK = k; this.ans = -1; const q = REMBUK[e.qi]; this.askB = e.ord.map((o, i) => h('button', { onclick: () => this.answer(i) }, h('kbd', {}, i + 1), h('span', {}, q.o[o]), h('b', {}))); b.replaceChildren(h('div', { class: 'tb' }, (this.askT = h('i', {}))), h('h3', {}, q.t), h('div', { class: 'o' }, this.askB)); b.hidden = false; }
    this.askT.style.transform = `scaleX(${clamp((e.e - g.time) / e.T, 0, 1)})`; this.askB.forEach((x, i) => txt(x.lastChild, e.cnt?.[i] ? e.cnt[i] + ' suara' : ''));
  }
  answer(i) { this.ans = i; this.askB?.forEach((x, k) => x.classList.toggle('on', k === i)); this.onChoose?.(i); }

  report(g) {
    const b = $('report'), r = g.s.rp; if (!r) { if (!b.hidden) { b.hidden = true; this.repK = ''; } return; } const k = (r.tamat ? 'T' : 'L') + r.q + g.s.me[2];
    if (k !== this.repK) {
      this.repK = k; this.pick = -1; this.cd = h('div', { class: 'cd' }); const row = (a, c, me) => h('div', { class: 'r' + (me ? ' me' : '') }, h('span', {}, a), h('b', {}, c)); const top = h('div', {}, h('h3', {}, 'Poin tertinggi'), r.top.slice(0, g.W < 860 ? 3 : 6).map((t, i) => row(`${i + 1}. ${t[1]}`, t[2], t[0] === g.id))), aw = h('div', { class: 'aw' }, h('h3', {}, 'Penghargaan'), r.aw.length ? r.aw.map((a) => row(a[0] + ': ' + a[1], a[2])) : row('Belum ada', ''));
      if (r.tamat) { const duel = r.cara === 'duel', J = duel ? (r.top[0]?.[0] === g.id ? 'Kamu juara duel!' : `${r.top[0]?.[1]} juara duel`) : JUDUL[r.cara], hd = r.hd.find((x) => x[0] === g.id); b.replaceChildren(h('div', { class: 'hd' }, h('h2', {}, J), this.cd), h('p', { class: 'sum' }, duel ? 'Nilai dihitung dari poin, kepercayaan warga, tahap desa, dan sisa ternak.' : `${CERITA[r.cara]} ${r.q} triwulan, ${r.wil} wilayah, ${r.desa} desa mandiri, ${r.bangun} proyek, ${r.team} poin. ` + (r.rec ? 'Rekor baru!' : `Rekor: ${r.best.q} triwulan, ${r.best.skor} poin.`)), h('div', { class: 'two' }, top, aw), g.layar ? null : h('div', { class: 'poin' }, hd ? h('b', {}, `+${hd[1]} poin kostum`) : null, h('span', {}, 'Main lagi otomatis sebentar lagi.'), h('button', { onclick: () => this.onLemari?.() }, 'Buka lemari'), h('button', { onclick: () => this.onMenu?.() }, 'Ke menu'))); }
      else {
        const pr = r.proper && PROPER[r.proper[0]], tot = r.antar + r.gagal; this.vb = r.opt.map((u, i) => h('button', { onclick: () => this.vote(i) }, h('kbd', {}, i + 1), h('span', {}, UPGRADES[u].nama, h('small', {}, UPGRADES[u].ket)), h('span', { class: 'n' })));
        b.replaceChildren(h('div', { class: 'hd' }, h('h2', {}, pr ? `Rapor Tahun ${r.proper[2]}` : `Laporan Triwulan ${r.q}`), pr ? h('div', { class: 'stamp', style: `color:${pr.nama === 'EMAS' ? '#a87900' : pr.warna}` }, pr.nama, h('small', {}, 'PROPER, nilai ' + r.proper[1])) : null, this.cd),
          h('p', { class: 'sum' }, (tot ? `${r.antar} dari ${tot} kebutuhan warga terpenuhi. ` : '') + (pr ? pr.ket : r.opt.length ? `Kepercayaan warga ${r.trust}.` : 'Makin lama permintaan warga makin rapat.')), h('div', { class: 'two' }, top, aw), !r.opt.length ? null : h('div', { class: 'vt' }, h('h3', {}, g.layar ? 'Tim sedang memilih bekal' : 'Pilih bekal triwulan depan'), h('div', { class: 'v' }, this.vb)));
      } b.hidden = false; b.scrollTop = 0;
    }
    txt(this.cd, Math.max(0, Math.ceil(g.s.me[2] - g.time)) + ''); if (!r.tamat && r.cnt) this.vb.forEach((x, i) => txt(x.lastChild, r.cnt[i] ? String(r.cnt[i]) : ''));
  }
  vote(i) { if (!this.vb?.[i]) return; this.pick = i; this.vb.forEach((x, k) => x.classList.toggle('on', k === i)); this.onChoose?.(i); }
}

let qrP; export async function qrSVG(text) { qrP ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/qrcode.js'; s.onload = () => ok(window.qrcode); s.onerror = no; document.head.append(s); }); const Q = (await qrP)(0, 'M'); Q.addData(text); Q.make(); const n = Q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (Q.isDark(y, x)) d += `M${x + 2} ${y + 2}h1v1h-1z`; const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', `0 0 ${n + 4} ${n + 4}`); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Kode QR untuk ' + text); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', d); p.setAttribute('fill', '#15141a'); s.append(p); return s; }
