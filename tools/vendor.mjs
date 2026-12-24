// Salin library & font ke public/vendor supaya game jalan tanpa internet.
import { copyFileSync, mkdirSync } from 'node:fs';
mkdirSync('public/vendor/fonts', { recursive: true });
const c = (a, b) => copyFileSync('node_modules/' + a, 'public/vendor/' + b);
c('three/build/three.module.js', 'three.module.js');
c('three/build/three.core.js', 'three.core.js');
c('three/LICENSE', 'three.LICENSE');
c('qrcode-generator/dist/qrcode.js', 'qrcode.js');
c('@fontsource/anton/files/anton-latin-400-normal.woff2', 'fonts/anton.woff2');
for (const w of [500, 700, 800]) c(`@fontsource/work-sans/files/work-sans-latin-${w}-normal.woff2`, `fonts/work-${w}.woff2`);
console.log('vendor ok');
