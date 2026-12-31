import * as THREE from 'three';
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const bump = (v, c, w) => { const t = Math.abs(v - c) / w; return t >= 1 ? 0 : (1 - t * t) * (1 - t * t); };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());

// Smooth noise that repeats every `per` cells, so textures tile without seams.
const P = new Float32Array(65536); { const r = rng(7); for (let i = 0; i < 65536; i++) P[i] = r(); }
const cell = (x, y) => P[((y & 255) << 8) | (x & 255)];
export function noise(x, y, per = 256) {
  const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const m = v => ((v % per) + per) % per, x0 = m(xi), x1 = m(xi + 1), y0 = m(yi), y1 = m(yi + 1);
  const a = cell(x0, y0), b = cell(x1, y0), c = cell(x0, y1), d = cell(x1, y1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
export function fbm(x, y, oct = 4, per = 256) { let s = 0, a = 0.5, n = 0; for (let i = 0; i < oct; i++) { s += a * noise(x, y, per); n += a; x *= 2; y *= 2; per = Math.min(256, per * 2); a *= 0.5; } return s / n; }

export function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function toTex(c, srgb = true, repeat = true) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
export function pixels(size, fn, h = size) {
  const c = canvas(size, h), g = c.getContext('2d'), im = g.createImageData(size, h), d = im.data, o = [0, 0, 0, 255];
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < size; x++, i += 4) { o[3] = 255; fn(x / size, y / h, o); d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = o[3]; }
  g.putImageData(im, 0, 0); return c;
}
export function normalFrom(size, hfn, strength) {
  const H = new Float32Array(size * size); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) H[y * size + x] = hfn(x / size, y / size);
  const at = (x, y) => H[((y + size) % size) * size + (x + size) % size]; let i = 0;
  return toTex(pixels(size, (u, v, o) => { const x = i % size, y = (i / size) | 0; i++; const dx = (at(x - 1, y) - at(x + 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength, l = 1 / Math.hypot(dx, dy, 1); o[0] = (dx * l * .5 + .5) * 255; o[1] = (dy * l * .5 + .5) * 255; o[2] = (l * .5 + .5) * 255; }), false);
}
const mix3 = (o, a, b, t) => { o[0] = lerp(a[0], b[0], t); o[1] = lerp(a[1], b[1], t); o[2] = lerp(a[2], b[2], t); };

// Photo textures (CC0, see tex/CREDITS.txt), plus a few that are painted in code.
const PHOTOS = ['sand', 'dirt', 'grass', 'wood', 'bark', 'walnut', 'concrete', 'rust', 'paint', 'brick', 'cloth', 'sky', 'sand_n', 'dirt_n', 'wood_n', 'bark_n', 'concrete_n', 'paint_n', 'brick_n', 'fieldstone', 'fieldstone_n', 'cobble', 'cobble_n', 'stain', 'pine', 'palm', 'tracks', 'ashlar', 'ashlar_n'];
export async function loadTextures(progress) {
  const T = makeTextures(), L = new THREE.TextureLoader(); let n = 0;
  await Promise.all(PHOTOS.map(async k => { const t = await L.loadAsync(new URL(`../tex/${k}.${['pine', 'palm', 'tracks'].includes(k) ? 'png' : 'jpg'}`, import.meta.url).href); if (!k.endsWith('_n') && k !== 'stain') t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = k === 'sky' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = 8; T[k] = t; progress(++n / PHOTOS.length); }));
  return T;
}
function makeTextures() {
  const T = {}, r = rng(21);
  { // fur: lots of little hairs
    const c = canvas(256), g = c.getContext('2d'); g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { const x = r() * 256, y = r() * 256, l = 7 + r() * 13, a = 1.57 + (r() - .5) * .8, b = 88 + r() * 167 | 0; g.strokeStyle = `rgb(${b},${b},${b})`; g.lineWidth = .7 + r() * .7; for (const ox of [0, -256]) for (const oy of [0, -256]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l * .5, y + oy + l * .5, x + ox + Math.cos(a) * l + (r() - .5) * 3, y + oy + Math.sin(a) * l); g.stroke(); } } T.fur = toTex(c);
  }
  { // leaves: lots of small ones, darker inside and lighter outside
    const c = canvas(512), g = c.getContext('2d'); g.strokeStyle = '#2f271d'; for (let i = 0; i < 16; i++) { g.lineWidth = 2 + r() * 2.5; g.beginPath(); g.moveTo(256, 430); g.quadraticCurveTo(256 + (r() - .5) * 60, 260, 60 + i * 26, 60 + r() * 200); g.stroke(); }
    for (let i = 0; i < 1500; i++) { const o = i / 1500, a = r() * 6.283, q = Math.sqrt(r()) * (236 - o * 20) * (.72 + .28 * Math.sin(a * 5 + 1)), x = 256 + Math.cos(a) * q, y = 246 + Math.sin(a) * q * .95, b = .25 + o * .55 + r() * .2; g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.fillStyle = `rgb(${34 + b * 72 | 0},${42 + b * 70 | 0},${20 + b * 34 | 0})`; g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(0, -6 - r() * 2, 11, 0); g.quadraticCurveTo(0, 6 + r() * 2, -10, 0); g.fill(); g.restore(); }
    T.leaf = toTex(c, true, false);
  }
  { // beach grass
    const c = canvas(256), g = c.getContext('2d'); for (let i = 0; i < 150; i++) { const x = 24 + r() * 208, b = r(), h = 60 + r() * 170, dry = r() < .35, top = x + (x - 128) * .5 + (r() - .5) * 50, w = 1.6 + r() * 2, bx = 128 + (x - 128) * .55; const gr = g.createLinearGradient(0, 256, 0, 256 - h); gr.addColorStop(0, '#2b2a18'); gr.addColorStop(.5, dry ? `rgb(${92 + b * 36 | 0},${82 + b * 30 | 0},${50 + b * 18 | 0})` : `rgb(${50 + b * 30 | 0},${60 + b * 28 | 0},${30 + b * 14 | 0})`); gr.addColorStop(1, dry ? '#93855c' : `rgb(${80 + b * 34 | 0},${86 + b * 28 | 0},${46 + b * 18 | 0})`); g.fillStyle = gr; g.beginPath(); g.moveTo(bx - w, 256); g.quadraticCurveTo(x - w * .6, 256 - h * .6, top, 256 - h); g.quadraticCurveTo(x + w * .8, 256 - h * .55, bx + w, 256); g.fill(); } T.tuft = toTex(c, true, false); }
  { const c = canvas(256, 128), g = c.getContext('2d'); g.strokeStyle = '#5b514a'; g.lineWidth = 3; for (let i = -1; i < 9; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.bezierCurveTo(i * 32 + 60, 40, i * 32 - 20, 90, i * 32 + 32, 128); g.stroke(); g.beginPath(); g.moveTo(i * 32 + 16, 128); g.lineTo(i * 32 + 48, 0); g.stroke(); for (let k = 0; k < 4; k++) { const x = i * 32 + 16 + k * 8, y = 128 - k * 32; g.beginPath(); g.moveTo(x - 6, y - 6); g.lineTo(x + 6, y + 6); g.stroke(); } } T.wire = toTex(c); }
  T.puff = toTex(pixels(128, (u, v, o) => { const d = Math.hypot(u - .5, v - .5) * 2, n = fbm(u * 5, v * 5, 4); o[0] = o[1] = o[2] = 200 + n * 55; o[3] = 255 * clamp((1 - d) * 1.6, 0, 1) * smooth(.15, .7, n + (1 - d) * .45); }), false, false);
  T.waterN = normalFrom(256, (u, v) => fbm(u * 6, v * 6, 5, 6), 7);
  return T;
}
