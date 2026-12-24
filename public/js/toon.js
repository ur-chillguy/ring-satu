// Toolkit gambar: low-poly + arsiran titik ala manga + garis tinta.
import * as THREE from '../vendor/three.module.js';
export { THREE };
export const INK = 0x15141a, PAPER = 0xf4efe3;
export const U = { dot: { value: 5 }, line: { value: 1 }, me: { value: new THREE.Vector3(9999, 0, 9999) } };
// tanaman yang menutupi pemain merunduk sendiri
const DUCK = `
#ifdef USE_INSTANCING
  float dkz = instanceMatrix[3].z - uMe.z, dkx = abs( instanceMatrix[3].x - uMe.x );
  transformed.y *= 1.0 - 0.85 * smoothstep( 0.0, 1.2, dkz ) * ( 1.0 - smoothstep( 5.0, 7.0, dkz ) ) * ( 1.0 - smoothstep( 1.9, 3.3, dkx ) );
#endif`;

const TONE = /* glsl */`
uniform float uDot;
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  float d = dot( normal, lightDirection );
  if ( d > 0.42 ) return vec3( 1.0 );
  if ( d < -0.1 ) return vec3( 0.42 );
  vec2 p = mat2( 0.7071, -0.7071, 0.7071, 0.7071 ) * gl_FragCoord.xy / uDot;
  float r = length( fract( p ) - 0.5 );
  float want = mix( 0.62, 0.1, ( d + 0.1 ) / 0.52 );
  return vec3( mix( 0.46, 0.94, smoothstep( want - 0.08, want + 0.08, r ) ) );
}`;

// opt.inst: warna per instance lewat atribut iCol, hanya pada bagian bertanda aT
export function toon(opt = {}) {
  const { inst, duck, ...rest } = opt;
  const m = new THREE.MeshToonMaterial({ vertexColors: true, ...rest });
  m.onBeforeCompile = (s) => {
    s.uniforms.uDot = U.dot;
    s.fragmentShader = s.fragmentShader.replace('#include <gradientmap_pars_fragment>', TONE);
    if (duck) { s.uniforms.uMe = U.me; s.vertexShader = s.vertexShader.replace('#include <common>', 'uniform vec3 uMe;\n#include <common>').replace('#include <begin_vertex>', '#include <begin_vertex>' + DUCK); }
    if (inst) {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 iCol; attribute float aT;')
        .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= mix( vec3( 1.0 ), iCol, aT );');
    }
  };
  m.customProgramCacheKey = () => 'toon' + (inst ? 1 : 0) + (duck ? 'd' : '');
  return m;
}
const inkCache = {};
export function ink(w = 0.06, duck = false) {
  const ck = w + (duck ? 'd' : ''); if (inkCache[ck]) return inkCache[ck];
  const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uLine = U.line;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 sn; uniform float uLine;')
      .replace('#include <begin_vertex>', `vec3 transformed = position + sn * ${w.toFixed(4)} * uLine;` + (duck ? DUCK : ''));
    if (duck) { s.uniforms.uMe = U.me; s.vertexShader = 'uniform vec3 uMe;\n' + s.vertexShader; }
  };
  m.customProgramCacheKey = () => 'ink' + ck;
  return (inkCache[ck] = m);
}

// ---------- pembangun geometri ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _c = new THREE.Color();
export class Geo {
  constructor() { this.p = []; this.c = []; this.t = []; this.stack = [new THREE.Matrix4()]; }
  get M() { return this.stack[this.stack.length - 1]; }
  at(x = 0, y = 0, z = 0, ry = 0, s = 1, fn) { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)); this.stack.push(this.M.clone().multiply(m)); fn(this); this.stack.pop(); return this; }
  // o: {x,y,z,rx,ry,rz,sx,sy,sz,tint,jit}
  add(g, col, o = {}) {
    const src = g.index ? g.toNonIndexed() : g, a = src.attributes.position;
    _m.compose(_v.set(o.x || 0, o.y || 0, o.z || 0), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0)), _s.set(o.sx || 1, o.sy || 1, o.sz || 1)).premultiply(this.M);
    _c.set(col); const r = _c.r, gg = _c.g, b = _c.b; let f = 1;
    for (let i = 0; i < a.count; i++) {
      if (i % 3 === 0 && o.jit) f = 1 + (Math.random() - 0.5) * o.jit;
      _v.fromBufferAttribute(a, i).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z); this.c.push(r * f, gg * f, b * f); this.t.push(o.tint ? 1 : 0);
    }
    return this;
  }
  box(w, h, d, col, o = {}) { const g = new THREE.BoxGeometry(w, h, d); if (o.taper != null) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * o.taper); p.setZ(i, p.getZ(i) * (o.taperZ ?? o.taper)); } } return this.add(g, col, o); }
  cyl(rt, rb, h, col, o = {}) { return this.add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 8, 1), col, o); }
  cone(r, h, col, o = {}) { return this.add(new THREE.ConeGeometry(r, h, o.seg || 7, 1), col, o); }
  ball(r, col, o = {}) { return this.add(new THREE.IcosahedronGeometry(r, o.det ?? 1), col, o); }
  tor(r, t, col, o = {}) { return this.add(new THREE.TorusGeometry(r, t, 5, o.seg || 12, o.arc || Math.PI * 2), col, o); }
  // atap pelana: w lebar, h tinggi, d panjang
  roof(w, h, d, col, o = {}) {
    const x = w / 2, z = d / 2, r = (o.ridge ?? 1) * z, V = [[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], [0, h, -r], [0, h, r]];
    const F = [[0, 4, 1], [3, 2, 5], [0, 3, 5], [0, 5, 4], [1, 4, 5], [1, 5, 2], [0, 1, 2], [0, 2, 3]], p = [];
    for (const f of F) for (const i of f) p.push(...V[i]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return this.add(g, col, o);
  }
  build() {
    const g = new THREE.BufferGeometry(), P = this.p, n = P.length / 3, N = new Float32Array(P.length), S = new Float32Array(P.length), map = new Map();
    const key = (i) => `${Math.round(P[i * 3] * 500)},${Math.round(P[i * 3 + 1] * 500)},${Math.round(P[i * 3 + 2] * 500)}`;
    for (let i = 0; i < n; i += 3) {
      const a = i * 3, ax = P[a + 3] - P[a], ay = P[a + 4] - P[a + 1], az = P[a + 5] - P[a + 2], bx = P[a + 6] - P[a], by = P[a + 7] - P[a + 1], bz = P[a + 8] - P[a + 2];
      let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      for (let k = 0; k < 3; k++) {
        N[a + k * 3] = x; N[a + k * 3 + 1] = y; N[a + k * 3 + 2] = z; const kk = key(i + k); let s = map.get(kk); if (!s) map.set(kk, (s = [0, 0, 0, []]));
        if (!s[3].some((q) => q[0] * x + q[1] * y + q[2] * z > 0.98)) { s[0] += x; s[1] += y; s[2] += z; s[3].push([x, y, z]); }
      }
    }
    for (let i = 0; i < n; i++) { const s = map.get(key(i)), l = Math.hypot(s[0], s[1], s[2]) || 1; S[i * 3] = s[0] / l; S[i * 3 + 1] = s[1] / l; S[i * 3 + 2] = s[2] / l; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('sn', new THREE.BufferAttribute(S, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(this.t, 1));
    return g;
  }
}

// ---------- mesh ----------
export const MAT = toon(), MATI = toon({ inst: true }), MATD = toon({ inst: true, duck: true });
export function solid(geo, line = 0.06, o = {}) {
  if (geo instanceof Geo) geo = geo.build();
  const g = new THREE.Group(), m = new THREE.Mesh(geo, o.mat || MAT); m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; g.add(m);
  if (line) g.add(new THREE.Mesh(geo, ink(line)));
  return g;
}

// Sekumpulan benda sejenis dalam satu draw call + garis tinta
export class Pool {
  constructor(scene, geo, max, line = 0.05, o = {}) {
    if (geo instanceof Geo) geo = geo.build();
    this.max = max; this.n = 0;
    this.col = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); this.col.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iCol', this.col);
    this.m = new THREE.InstancedMesh(geo, o.mat || (o.duck ? MATD : MATI), max); this.m.castShadow = o.cast !== false; this.m.receiveShadow = !!o.recv; this.m.frustumCulled = false;
    this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(this.m); this.all = [this.m];
    if (line) { const l = new THREE.InstancedMesh(geo, ink(line, !!o.duck), max); l.instanceMatrix = this.m.instanceMatrix; l.frustumCulled = false; scene.add(l); this.all.push(l); }
    this.end();
  }
  begin() { this.n = 0; return this; }
  dispose() { for (const m of this.all) { m.removeFromParent(); m.dispose(); } this.m.geometry.dispose(); }
  push(mat, col) { if (this.n >= this.max) return; this.m.setMatrixAt(this.n, mat); if (col) this.col.setXYZ(this.n, col.r, col.g, col.b); else this.col.setXYZ(this.n, 1, 1, 1); this.n++; }
  end() { for (const m of this.all) { m.count = this.n; m.visible = this.n > 0; } if (this.n) { this.m.instanceMatrix.needsUpdate = true; this.col.needsUpdate = true; } }
}
export const mat4 = (() => { const p = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(); return (out, x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => { e.set(rx, ry, rz, 'YXZ'); return out.compose(p.set(x, y, z), q.setFromEuler(e), s.set(sx, sy, sz)); }; })();

// ---------- ikon 2D (dipakai papan 3D, penanda, dan HUD) ----------
export function icon(c, k, s, x = 0, y = 0) {
  c.save(); c.translate(x, y); c.scale(s / 100, s / 100); c.lineWidth = 6; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#15141a';
  const P = (d, f) => { const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } c.stroke(p); };
  ({
    buku: () => { P('M12 78V86C26 82 40 84 50 92C60 84 74 82 88 86V78', '#2f7fe0'); P('M50 28C38 18 22 18 12 22V78C24 74 38 74 50 84C62 74 76 74 88 78V22C78 18 62 18 50 28Z', '#fff'); P('M50 28V84'); P('M22 38L40 41M22 52L40 55M60 41L78 38M60 55L78 52'); },
    obat: () => { P('M38 26V16H62V26'); P('M14 26H86V84H14Z', '#fff'); P('M43 37H57V48H68V62H57V73H43V62H32V48H43Z', '#e5383b'); },
    bibit: () => { P('M28 60H72L66 92H34Z', '#b5633c'); P('M50 60V34'); P('M50 40C50 20 34 12 16 14C16 32 30 44 50 40Z', '#5cc26a'); P('M50 34C52 18 66 10 84 14C82 30 70 38 50 34Z', '#3fa34d'); },
    modal: () => { P('M36 30C16 44 10 62 14 78C18 92 82 92 86 78C90 62 84 44 64 30Z', '#f2c230'); P('M32 12L40 28H60L68 12L56 18L50 10L44 18Z', '#f2c230'); P('M36 30H64'); c.fillStyle = '#15141a'; c.font = '800 34px "Work Sans",sans-serif'; c.textAlign = 'center'; c.fillText('Rp', 50, 74); },
    semen: () => { P('M18 22L28 16H72L82 22V84L72 90H28L18 84Z', '#c9d0dc'); P('M18 38H82V66H18Z', '#8d99ae'); P('M34 52H66'); },
    alat: () => { P('M36 34V22H64V34'); P('M10 34H90V84H10Z', '#ff6a13'); P('M10 54H90'); P('M42 46H58V64H42Z', '#f2c230'); },
    rebana: () => { P('M50 14A36 36 0 1 1 49.9 14Z', '#d63a8e'); P('M50 26A24 24 0 1 1 49.9 26Z', '#fff'); P('M16 42L8 40M84 42L92 40M28 78L22 86M72 78L78 86'); },
    stempel: () => { P('M50 10C64 10 66 24 60 34C56 42 58 50 60 56H40C42 50 44 42 40 34C34 24 36 10 50 10Z', '#7b4fd0'); P('M22 56H78V74H22Z', '#a98af0'); P('M28 74H72V84H28Z', '#15141a'); },
    sapi: () => { P('M14 28C6 20 8 10 14 8C18 18 26 22 32 24M86 28C94 20 92 10 86 8C82 18 74 22 68 24', '#f4efe3'); P('M28 24H72L80 44L66 88H34L20 44Z', '#fff'); P('M34 66H66L62 90H38Z', '#f2a5a0'); P('M28 24L46 24L36 42L23 40Z', '#5b4636'); P('M36 48V54M64 48V54'); },
    debu: () => { P('M26 78C6 78 6 52 24 52C20 30 50 24 56 42C72 32 90 46 82 60C96 66 88 80 76 78Z', '#d9b382'); P('M36 62C40 56 48 56 50 62M60 66C64 60 72 62 72 68'); },
    hujan: () => { P('M26 58C6 58 6 34 24 34C20 12 50 6 56 24C72 14 90 28 82 42C96 48 88 60 76 58Z', '#9db4cc'); P('M30 70L24 88M50 70L44 92M70 70L64 88'); },
    blast: () => { P('M50 6L60 30L84 16L76 42L96 52L74 62L82 88L56 74L42 94L38 70L10 76L26 54L6 38L32 36L30 12L46 28Z', '#ff6a13'); P('M50 34L56 46L68 50L56 56L50 68L44 56L32 50L44 46Z', '#f2c230'); },
    rembuk: () => { P('M44 34H92V66H82V80L70 66H44Z', '#f2c230'); P('M10 14H66V52H36L22 66V52H10Z', '#fff'); P('M24 28H52M24 39H44'); },
    tamu: () => { P('M50 8L61 36L92 38L68 57L76 88L50 71L24 88L32 57L8 38L39 36Z', '#f2c230'); },
    es: () => { P('M14 36L50 20L88 34V70L50 88L14 72Z', '#bfe9f7'); P('M14 36L50 50L88 34M50 50V88', null); P('M26 50V62M66 54L74 51'); },
    adat: () => { P('M18 50H82L72 86H28Z', '#b5633c'); P('M24 50C24 28 76 28 76 50Z', '#f2c230'); P('M50 34V14M38 36L30 18M62 36L70 18'); P('M22 66L34 74L46 66L58 74L70 66', null); },
    pipa: () => { P('M8 40H62V64H8Z', '#7fa2c8'); P('M62 32H76V72H62Z', '#5b7fa6'); P('M88 44C96 56 96 66 88 66C80 66 80 56 88 44Z', '#39b3e5'); P('M8 32H20V72H8Z', '#5b7fa6'); },
    berkas: () => { P('M10 26H40L48 36H90V84H10Z', '#e8b04a'); P('M24 14H72V36H48L40 26H24Z', '#fff'); P('M34 58L46 70L68 48', null); },
    masker: () => { P('M20 38C36 28 64 28 80 38V60C72 78 28 78 20 60Z', '#cfe8ee'); P('M20 42C4 40 4 60 20 58M80 42C96 40 96 60 80 58M32 48H68M34 58H66'); },
    warga: () => { P('M50 12A15 15 0 1 1 49.9 12Z', '#d79a6c'); P('M28 86C26 56 36 46 50 46C64 46 74 56 72 86Z', '#f0a35e'); P('M28 58L12 32M72 58L88 32'); },
    banjir: () => { P('M28 48V26L50 10L72 26V48Z', '#f4efe3'); P('M6 56C18 44 30 44 40 56C50 68 62 68 72 56C80 48 88 48 94 54V90H6Z', '#39a9c4'); P('M16 74C26 66 34 66 42 74C52 82 62 82 72 74'); },
    tsunami: () => { P('M6 88V60C10 26 40 8 70 18C52 20 46 34 56 42C62 48 74 44 76 36C90 52 84 74 94 88Z', '#2f8fc0'); P('M22 74C28 60 38 56 48 60', null); },
    karhutla: () => { P('M50 6C58 26 82 36 80 62C78 82 64 92 50 92C36 92 20 82 20 60C20 46 32 42 32 28C42 34 48 26 50 6Z', '#ff6a13'); P('M50 46C56 58 66 62 64 74C62 84 38 84 36 72C36 62 46 60 50 46Z', '#f2c230'); },
    kebakaran: () => { P('M16 90V52L50 24L84 52V90Z', '#f4efe3'); P('M50 34C56 48 72 54 70 72C68 88 32 88 30 70C30 60 40 60 42 48C48 52 50 46 50 34Z', '#ff6a13'); },
    gempa: () => { P('M12 86V44L50 14L88 44V86H58L50 68L58 56L46 46L52 30L40 46L50 58L42 68L48 86Z', '#d9b382'); },
    longsor: () => { P('M6 90L34 18L92 90Z', '#8f9a6e'); P('M60 34A10 10 0 1 1 59.9 34ZM78 56A9 9 0 1 1 77.9 56Z', '#8f7f70'); P('M40 44L52 58L46 70', null); },
    letusan: () => { P('M8 90L36 44H64L92 90Z', '#5b4a45'); P('M36 44L44 62L50 50L58 66L64 44Z', '#ff6a13'); P('M34 32C20 28 28 10 42 16C48 4 66 8 64 20C78 20 76 36 62 34Z', '#b9b2b8'); },
    puting: () => { P('M12 14H88L80 28H22Z', '#b9c4cc'); P('M26 34H76L68 48H36Z', '#9aa7b0'); P('M40 54H68L60 68H46Z', '#b9c4cc'); P('M50 72L58 72L52 92Z', '#9aa7b0'); },
    pagar: () => { P('M14 90V30L22 18L30 30V90ZM42 90V30L50 18L58 30V90ZM70 90V30L78 18L86 30V90Z', '#a9764c'); P('M8 44H92M8 70H92'); },
    pisang: () => { P('M50 34C40 34 40 14 48 10H54C60 16 60 34 50 34Z', '#d9a41e'); P('M46 30C30 40 16 56 8 84C30 80 42 66 48 50C54 66 68 80 92 84C82 56 68 40 54 30Z', '#f2c230'); P('M48 50V84'); },
    jerat: () => { P('M50 30A28 28 0 1 1 49.9 30ZM50 42A16 16 0 1 0 50.1 42Z', '#d8b47a'); P('M50 30V6'); },
    lubang: () => { P('M50 40C78 40 94 50 94 62C94 76 76 86 50 86C24 86 6 76 6 62C6 50 22 40 50 40Z', '#a8744c'); P('M50 50C68 50 80 56 80 63C80 71 68 76 50 76C32 76 20 71 20 63C20 56 32 50 50 50Z', '#15141a'); P('M66 44L84 10M78 8L92 16'); },
    polisi: () => { P('M50 8L86 22V50C86 72 70 86 50 94C30 86 14 72 14 50V22Z', '#8a7a4a'); P('M50 28L56 42L71 43L59 53L63 68L50 59L37 68L41 53L29 43L44 42Z', '#f2c230'); },
    buaya: () => { P('M6 58L18 38C28 30 40 32 48 42L94 48V60L60 64L94 70V80H30C14 80 6 72 6 58Z', '#6f8f45'); P('M56 62L60 54L66 62L72 55L78 62L84 56'); P('M28 34A7 7 0 1 1 27.9 34Z', '#fff'); },
    ayam: () => { P('M26 40C20 66 34 86 56 86C78 86 90 68 86 42L70 54L58 46C60 26 48 16 38 18C28 20 26 30 26 40Z', '#c1272d'); P('M26 32L10 38L26 44Z', '#f2c230'); P('M34 18L36 6L43 14L50 6L54 18', '#ff6a13'); P('M40 30V34'); },
    provokator: () => { P('M12 42H34L78 18V82L34 58H12Z', '#e5383b'); P('M22 58L30 86H42L36 60', '#f4efe3'); P('M88 38L96 32M88 50H98M88 62L96 68'); },
    dukun: () => { P('M24 50C6 50 6 28 24 28C22 8 52 4 56 20C72 10 90 24 82 38C94 44 86 54 74 50Z', '#6d7f92'); P('M54 46L38 70H52L44 94L70 62H56L64 46Z', '#f2c230'); },
    kentut: () => { P('M30 80C8 80 8 54 28 54C22 32 52 24 58 42C76 32 94 50 80 64C92 76 80 88 68 80Z', '#9bbf3f'); P('M40 60V64M60 60V64M42 72H60M30 30C24 22 34 18 28 8M52 24C46 16 56 12 50 4'); },
    lem: () => { P('M8 72C14 54 30 60 36 48C44 34 64 38 66 52C84 48 96 62 90 74C82 90 18 92 8 72Z', '#3d3c43'); P('M30 70C36 64 44 64 48 68'); P('M60 34V14M46 36V24'); },
    kopi: () => { P('M16 42H70V68C70 82 60 90 50 90H36C24 90 16 82 16 68Z', '#fff'); P('M70 50H80C92 50 92 72 78 72H70'); P('M20 48H66V56H20Z', '#6b3f22'); P('M32 32C26 24 38 20 32 10M52 32C46 24 58 20 52 10'); },
    ojek: () => { P('M22 60A16 16 0 1 1 21.9 60ZM78 60A16 16 0 1 1 77.9 60Z', '#8d99ae'); P('M22 74L38 48H62L78 76L66 30H80M38 48L28 40H46', null); P('M34 48H64L58 62H40Z', '#3fa34d'); },
    tameng: () => { P('M26 14L42 22H58L74 14L88 34L76 44V88H24V44L12 34Z', '#ff6a13'); P('M36 22V88M64 22V88M24 64H76'); },
    halte: () => { P('M12 26C12 14 88 14 88 26V74H12Z', '#f2c230'); P('M20 32H46V50H20ZM54 32H80V50H54Z', '#cfeef5'); P('M28 70A9 9 0 1 1 27.9 70ZM72 70A9 9 0 1 1 71.9 70Z', '#fff'); },
    koin: () => { P('M50 10A40 40 0 1 1 49.9 10Z', '#f2c230'); P('M50 24A26 26 0 1 1 49.9 24Z', '#ffe27a'); P('M50 36L55 46L66 47L58 55L60 66L50 60L40 66L42 55L34 47L45 46Z', '#ff6a13'); },
    bukit: () => { P('M6 88C22 40 38 30 50 30C62 30 78 40 94 88Z', '#8fcf6a'); P('M50 30V6L72 14L50 22', '#3fa34d'); },
    demo: () => { P('M12 12H70V48H12Z', '#fff'); P('M40 48V92M24 24H58M24 36H50'); P('M74 58A11 11 0 1 1 73.9 58ZM56 94C56 80 64 78 74 78C84 78 92 80 92 94Z', '#e5383b'); },
    proyek: () => { P('M12 88H88V72H12Z', '#8d99ae'); P('M22 72V34L50 14L78 34V72Z', '#f2c230'); P('M42 72V50H58V72', '#fff'); },
  })[k]?.();
  c.restore();
}
export function iconURL(k, s = 96) { const c = document.createElement('canvas'); c.width = c.height = s; icon(c.getContext('2d'), k, s); return c.toDataURL(); }
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
export function sprite(tex, w, h) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false })); s.scale.set(w, h, 1); return s; }
