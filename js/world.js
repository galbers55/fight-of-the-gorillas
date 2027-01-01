// The battlefield: ground shape, sea, wrecks, trenches, hill and bunker.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from '../lib/BufferGeometryUtils.js';
import { clamp, lerp, smooth, bump, rng, noise, fbm, toTex } from './util.js';
import { ageAll, groundMark, rocky, edgeOf } from './age.js';
import { makeTracks } from './tracks.js';
import { townH, roadAt, nearHole, inTownArea, inBase, buildTown } from './town.js';
import { buildBase } from './base.js';
import { placeAt, deep } from './places.js';
import { wildH, wildRoad, RUNWAY, EDGE } from './lands.js';
import { buildWilds } from './wilds.js';

// Map: the sea is at +z, the hill is at -z. Units are metres.
export const SHORE = 60, HALF_W = EDGE, BUNKER = { x: 0, z: -98.5, y: 22, w: 15, d: 6 };
export const SUN = new THREE.Vector3(.84, .47, -.27).normalize();
export const GLOW_GLSL = `vec3 sunHaze(vec3 c,vec3 d){float s=max(dot(d,vec3(${SUN.toArray().map(v => v.toFixed(4)).join(',')})),0.);return c*(1.+vec3(.62,.42,.2)*(pow(s,5.)*.75+pow(s,40.)*.5));}`; // haze shines when you look toward the sun
const HAZE = new THREE.Color(0xa7aba8);
let R = rng(1944);

const segs = [];   // trench centre lines
{ const line = p => { for (let i = 1; i < p.length; i++) segs.push([...p[i - 1], ...p[i]]); };
  const zig = []; for (let i = -6; i <= 6; i++) zig.push([i * 9, -44 + (i % 2 ? 2.2 : -2.2)]); line(zig);
  line([[-18, -46.2], [-20, -40], [-17, -34]]); line([[27, -41.8], [25, -37], [28, -33.5]]);
  line([[18, -46.2], [16, -53], [20, -60]]); line([[-27, -41.8], [-30, -52], [-27, -61]]);
  line([[-24, -76], [-12, -78], [0, -76], [12, -78], [24, -76]]); }
const craters = [];
for (let i = 0; i < 46; i++) craters.push([R() * 124 - 62, R() * 84 - 26, 1.3 + R() * 2.4, .4 + R() * .55]);
for (let i = 0; i < 12; i++) craters.push([R() * 110 - 55, -36 - R() * 20, 1.4 + R() * 1.6, .5 + R() * .4]);
export function trenchDist(x, z) {
  if (x > 400) return placeAt(x).dig?.(x, z).d ?? 99;
  if (z > -31 || z < -81) return 99; let m = 99;
  for (const s of segs) { const dx = s[2] - s[0], dz = s[3] - s[1], t = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t); if (d < m) m = d; } return m;
}
// nearest spot on a trench's centre line, and which way that trench runs
export function nearTrench(x, z) {
  if (x > 400) { const q = placeAt(x).dig?.(x, z); return q && q.d < 99 ? q : null; }
  let m = 99, r = null; for (const s of segs) { const dx = s[2] - s[0], dz = s[3] - s[1], L = Math.hypot(dx, dz), t = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / (L * L), 0, 1), cx = s[0] + dx * t, cz = s[1] + dz * t, d = Math.hypot(x - cx, z - cz); if (d < m) { m = d; r = { d, cx, cz, ux: dx / L, uz: dz / L }; } } return r;
}
export function groundH(x, z) {
  if (x > 400) return placeAt(x).h(x, z); let h;
  if (z > SHORE) { h = -(z - SHORE) * .05 - Math.max(0, z - 84) * .1; const bar = Math.max(bump(x, -30, 9), bump(x, 32, 9)); h -= 1.45 * bump(z, 70, 7) * (1 - bar * .9); h = Math.max(h, -7); }
  else if (z > -30) h = 2.6 * Math.pow((SHORE - z) / 90, 1.1);
  else h = 2.6 + .5 * smooth(-30, -36, z);
  h += .85 * bump(z, -31, 3.6) * (.75 + .5 * noise(x * .13 + 9, 3));
  const side = smooth(38, 70, Math.abs(x)); h += side * 4 * smooth(-30, -50, z);
  h += (18.9 - side * 4) * smooth(-57, -94, z);
  const land = smooth(-34, -40, z), flat = smooth(13, 9, Math.abs(x)) * smooth(-90, -93, z) * smooth(-108, -104, z);
  h += (fbm(x * .07 + 20, z * .07 + 20, 4) - .5) * (.7 + land * 2.4) + (noise(x * .5 + 5, z * .5 + 5) - .5) * .14;
  if (z < -104) h = townH(x, z, h); if (x > 80 || x < -80) return wildH(x, z, h);
  h = lerp(h, BUNKER.y, flat);
  if (z < 62 && z > -58) for (const c of craters) { const dx = x - c[0], dz = z - c[1], q = Math.sqrt(dx * dx + dz * dz) / c[2]; if (q < 1.5) h += q < 1 ? -c[3] * (1 - q * q) + .16 * q * q : .16 * (1 - (q - 1) * 2); }
  const t = trenchDist(x, z); if (t < 2.7) h += .4 * bump(t, 1.75, .95) - 1.8 * smooth(1.2, .78, t);
  return h;
}

// Solid things. Boxes that can turn left or right; stored in a grid so checks stay quick.
export const solids = []; const grid = new Map(), CS = 6, key = (i, j) => i * 1000 + j;
export function addSolid(x, y, z, hx, hy, hz, yaw = 0, mat = 'dirt', opt = {}) {
  const s = { x, y, z, hx, hy, hz, c: Math.cos(yaw), s: Math.sin(yaw), mat, ...opt }; solids.push(s);
  place(s, true); return s;
}
function place(s, add) { const ex = Math.abs(s.hx * s.c) + Math.abs(s.hz * s.s), ez = Math.abs(s.hx * s.s) + Math.abs(s.hz * s.c);
  for (let i = Math.floor((s.x - ex - .4) / CS); i <= Math.floor((s.x + ex + .4) / CS); i++) for (let j = Math.floor((s.z - ez - .4) / CS); j <= Math.floor((s.z + ez + .4) / CS); j++) { const k = key(i, j); if (!grid.has(k)) grid.set(k, []); const l = grid.get(k); if (add) l.push(s); else { const q = l.indexOf(s); if (q >= 0) l.splice(q, 1); } } }
export function moveSolid(s, x, y, z, yaw) { place(s, false); Object.assign(s, { x, y, z, c: Math.cos(yaw), s: Math.sin(yaw) }); place(s, true); } // for things that get parked somewhere else
export const dropSolid = s => { place(s, false); const i = solids.indexOf(s); if (i >= 0) solids.splice(i, 1); }; // for spawned things that go away again
const near = (x, z) => grid.get(key(Math.floor(x / CS), Math.floor(z / CS))) || [];
export const nearSolids = near;
// Push a walking circle out of solid boxes. pos = {x,z}, feet = height of the feet.
export function pushOut(pos, feet, rad, height = 1.6, boards = false) {
  for (let pass = 0; pass < 2; pass++) for (const s of near(pos.x, pos.z)) {
    if (s.off || s.noWalk || (s.board && !boards) || s.y + s.hy < feet + .5 || s.y - s.hy > feet + height) continue;
    const dx = pos.x - s.x, dz = pos.z - s.z, lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c, qx = clamp(lx, -s.hx, s.hx), qz = clamp(lz, -s.hz, s.hz);
    let nx = lx - qx, nz = lz - qz; const d = Math.hypot(nx, nz); if (d >= rad) continue;
    let ox = lx, oz = lz;
    if (d > 1e-5) { ox = qx + nx / d * rad; oz = qz + nz / d * rad; } else if (s.hx - Math.abs(lx) < s.hz - Math.abs(lz)) ox = Math.sign(lx || 1) * (s.hx + rad); else oz = Math.sign(lz || 1) * (s.hz + rad);
    pos.x = s.x + ox * s.c + oz * s.s; pos.z = s.z - ox * s.s + oz * s.c;
  }
  const P = placeAt(pos.x); pos.x = clamp(pos.x, P.x0 + 4, P.x1 - 4); pos.z = clamp(pos.z, P.z0, P.z1);
}
// Height you stand on, including low things you can step onto.
export function floorH(x, z, feet) {
  let h = groundH(x, z);
  for (const s of near(x, z)) { if (s.off || s.noWalk) continue; const top = s.y + s.hy; if (top <= h || top > feet + .5) continue; const dx = x - s.x, dz = z - s.z; if (Math.abs(dx * s.c - dz * s.s) <= s.hx && Math.abs(dx * s.s + dz * s.c) <= s.hz) h = top; }
  return h;
}
// Is a hand touching something solid? Returns the spot on the surface, or null.
export function touch(p, slack, extraFloor) {
  let g = groundH(p.x, p.z); if (extraFloor > g) g = extraFloor; if (p.y < g + slack) return { x: p.x, y: Math.max(g, p.y), z: p.z, mat: g < -.02 ? 'water' : 'dirt' };
  for (const s of near(p.x, p.z)) { if (s.off) continue; const dx = p.x - s.x, dz = p.z - s.z, lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c, ly = p.y - s.y, e = .035 + slack; if (Math.abs(lx) > s.hx + e || Math.abs(lz) > s.hz + e || Math.abs(ly) > s.hy + e) continue; return { x: p.x, y: p.y, z: p.z, mat: s.mat }; }
  return null;
}
// First thing a short bullet step hits. Returns {t, mat} or null.
export function hitStep(a, b, enemy) {
  let best = null, bt = 1.0001, side = -1, who = null; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const test = s => { if (s.off || (s.cover && !enemy)) return; const px = a.x - s.x, pz = a.z - s.z, o = [px * s.c - pz * s.s, a.y - s.y, px * s.s + pz * s.c], d = [dx * s.c - dz * s.s, dy, dx * s.s + dz * s.c], h = [s.hx, s.hy, s.hz]; let t0 = 0, t1 = bt, ax = -1; for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) { if (Math.abs(o[i]) > h[i]) return; } else { let u = (-h[i] - o[i]) / d[i], v = (h[i] - o[i]) / d[i]; if (u > v) [u, v] = [v, u]; if (u > t0) { t0 = u; ax = i; } if (v < t1) t1 = v; if (t0 > t1) return; } } if (t0 < bt) { bt = t0; best = s.mat; side = ax; who = s; } };
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / CS)); let last = null; for (let i = 0; i <= n; i++) { const c = near(a.x + dx * i / n, a.z + dz * i / n); if (c !== last) { last = c; for (const s of c) test(s); } }
  const m = 4; for (let i = 1; i <= m; i++) { const t = i / m; if (t > bt + .25) break; const x = a.x + dx * t, y = a.y + dy * t, z = a.z + dz * t, g = groundH(x, z); if (g < 0 && y < 0 && !deep(x) && !(x > 400 && !placeAt(x).wet(x, z))) { if (t < bt) { bt = t; best = 'water'; } break; } if (y < g) { if (t - .5 / m < bt) { bt = t - .5 / m; best = 'dirt'; } break; } }
  if (!best) return null; const r = { t: Math.max(0, bt), mat: best };
  if (who && side >= 0 && side !== 1 && who.hy > .3 && best === who.mat) { r.top = who.y + who.hy; r.low = who.y - who.hy; r.wide = side === 0 ? who.hz : who.hx; r.along = side === 0 ? [who.s, who.c] : [who.c, -who.s]; r.mid = side === 0 ? (a.x + dx * bt - who.x) * who.s + (a.z + dz * bt - who.z) * who.c : (a.x + dx * bt - who.x) * who.c - (a.z + dz * bt - who.z) * who.s; const l = side === 0 ? [dx * who.c - dz * who.s, 0] : [0, dx * who.s + dz * who.c], k = side === 0 ? -Math.sign(l[0]) : -Math.sign(l[1]); r.nx = side === 0 ? k * who.c : k * who.s; r.nz = side === 0 ? -k * who.s : k * who.c; } // which way the wall faces, for bullet holes
  return r;
}

// ---------- building helpers ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler();
export const xform = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? V(s, s, s) : V(...s));
export function prep(geo, uvScale = 0, color = 0xffffff) { // same layout for every piece so they can be joined
  let g = geo.index ? geo.toNonIndexed() : geo; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  const own = geo.userData.own; const p = g.attributes.position, n = g.attributes.normal, c = new THREE.Color(color), col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(own || col, 3));
  if (uvScale) { const uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); let u, v; if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); } else if (ax >= az) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); } uv[i * 2] = u * uvScale; uv[i * 2 + 1] = v * uvScale; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  return g;
}
export const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
// Two walls that lie in exactly the same spot flicker, and worst of all in a headset. So every piece is a hair bigger than the one before it: never two sides in the same plane.
let hairN = 0; export function hair(geo, step = .00027) { const k0 = step * (1 + (hairN = (hairN + 1) % 23) * 9 % 23), p = geo.attributes.position, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], a = p.array; if (p.isInterleavedBufferAttribute) return geo; for (let i = 0; i < a.length; i++) { const j = i % 3, v = a[i]; if (v < lo[j]) lo[j] = v; if (v > hi[j]) hi[j] = v; } const h = lo.map((v, j) => (hi[j] - v) / 2), s = h.map(v => v > .004 ? 1 + Math.min(k0, v * .06) / v : 1); for (let i = 0; i < a.length; i++) { const j = i % 3, c = lo[j] + h[j]; a[i] = c + (a[i] - c) * s[j]; } return geo; }
export class Batch { constructor(edges) { this.m = {}; this.e = edges; } add(mat, geo, mtx, uv = .5, color) { const src = this.e && geo.index ? { type: geo.type, parameters: geo.parameters, index: geo.index, attributes: { uv: geo.attributes.uv?.clone() } } : geo, g = hair(prep(geo, uv, color)); if (this.e) edgeOf(src, g); if (mtx) g.applyMatrix4(mtx); (this.m[mat] ||= []).push(g); return this; } build(parent, mats, groundAt) { for (const k in this.m) { const g = mergeGeometries(this.m[k]), old = groundAt && mats.aged?.[k], me = new THREE.Mesh(g, old || mats[k]); if (groundAt) groundMark(g, groundAt); me.castShadow = me.receiveShadow = true; me.name = k; parent.add(me); } } }
// Skin stretched over a row of rings: used for ships, planes and soldiers.
export function loft(rings, closed = true) {
  const n = rings[0].length, pos = [], idx = [], uv = []; rings.forEach((r, j) => r.forEach((p, i) => { pos.push(...p); uv.push(i / n * 4, j); })); const m = closed ? n : n - 1;
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < m; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const ring = (z, rx, ry, y = 0, n = 14, pow = 1, x = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.28318, c = Math.cos(a), s = Math.sin(a); return [x + Math.sign(c) * Math.pow(Math.abs(c), pow) * rx, y + Math.sign(s) * Math.pow(Math.abs(s), pow) * ry, z]; });

export const boat = { x: 0, z: 112, y: .18, len: 9.6, half: 1.55, ramp: 0, solids: [] };
export const inBoat = (x, z) => Math.abs(x - boat.x) < boat.half && z > boat.z - boat.len / 2 && z < boat.z + boat.len / 2;

export function buildWorld(scene, T) {
  const W = { anim: [], smokes: [] }, beachOnly = [];
  scene.background = HAZE; W.haze = HAZE; scene.fog = new THREE.FogExp2(HAZE, .0062);
  const lam = (map, o = {}) => new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide, ...o });
  const leafy = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }; m.customProgramCacheKey = () => 'leafy'; return m; };
  const nm = (n, k = 1) => ({ normalMap: n, normalScale: new THREE.Vector2(k, k) }), mats = { brick: lam(T.brick, nm(T.brick_n, 1.1)), fieldstone: lam(T.fieldstone, nm(T.fieldstone_n, 1.2)), plaster: lam(T.concrete, nm(T.concrete_n, .7)), concrete: lam(T.concrete, nm(T.concrete_n, 1.2)), rust: lam(T.rust, { ...nm(T.dirt_n, 1.3), color: 0xb4c4c8 }), paint: lam(T.paint, nm(T.paint_n)), wood: lam(T.wood, { ...nm(T.wood_n, 1.4), color: 0xc9d6e2 }), boards: lam(T.wood, { ...nm(T.wood_n, 1.2), color: new THREE.Color(2.3, 2.15, 1.95) }), cloth: lam(T.cloth), wire: lam(T.wire, { alphaTest: .45, transparent: false }), dark: new THREE.MeshLambertMaterial({ color: 0x15130f, side: THREE.DoubleSide }) };
  ageAll(T, mats); W.mats = mats; const mainB = new Batch(), mainR = R; let B = mainB;

  // light and sky
  const sun = new THREE.DirectionalLight(0xffd9a8, 3.5); sun.position.copy(SUN).multiplyScalar(300); sun.target.position.set(0, 10, -116); sun.position.add(sun.target.position); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 2048); Object.assign(sun.shadow.camera, { left: -205, right: 205, top: 128, bottom: -128, near: 1, far: 620 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .12;
  const hemi = new THREE.HemisphereLight(0xbccbdc, 0x8a765a, 2.15); scene.add(hemi); const fill = new THREE.DirectionalLight(0xbccbdc, .8); fill.position.set(-.5, .35, .8).multiplyScalar(100); scene.add(fill); const skyU = { tint: { value: new THREE.Color(1, 1, 1) }, stars: { value: 0 }, hz: { value: new THREE.Color(0x9da19f) } }; W.day = { sun, hemi, fill, haze: HAZE, sky: skyU };
  const skyTex = T.sky, turn = (.6135 - (Math.atan2(SUN.z, SUN.x) / 6.28319 + .5)).toFixed(4);
  { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), o = +turn * 512; g.fillStyle = '#8d8776'; g.fillRect(0, 0, 512, 256); for (const k of [-1, 0, 1]) g.drawImage(skyTex.image, -o + k * 512, 0, 512, 128); W.envTex = toTex(c, true, false); W.envTex.mapping = THREE.EquirectangularReflectionMapping; }
  const skyAt = `vec3 skyAt(sampler2D s,vec3 n,float l){return textureLod(s,vec2(atan(n.z,n.x)*.15915494+.5+(${turn}),asin(clamp(n.y,0.,1.))*.63661977),l).rgb;}`;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 40, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { m: { value: skyTex }, ...skyU, moon: { value: SUN } }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_Position.z=gl_Position.w*.99999;}', fragmentShader: 'uniform sampler2D m;uniform vec3 hz;uniform vec3 tint;uniform vec3 moon;uniform float stars;varying vec3 d;' + GLOW_GLSL + skyAt + 'float h3(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}void main(){vec3 n=normalize(d);vec3 c=skyAt(m,n,0.)*1.12*tint;if(stars>0.){vec3 q=n*95.,i=floor(q),f=fract(q)-.5;float r=h3(i);vec3 o=vec3(h3(i+3.),h3(i+7.),h3(i+11.))*.6-.3;float cl=1.-smoothstep(.02,.1,dot(c,vec3(.33)));c+=stars*step(.93,r)*smoothstep(.17,.03,length(f-o))*(.35+.65*h3(i+5.))*(.35+.65*cl)*vec3(.85,.92,1.);float md=distance(n,moon);float cr=.82+.18*sin(n.x*140.+3.*sin(n.y*90.))*sin(n.z*120.);c=mix(c,vec3(.93,.95,1.)*cr,stars*smoothstep(.052,.048,md));c+=stars*vec3(.16,.2,.3)*exp(-md*9.);}float sg=max(dot(n,moon),0.);c=mix(sunHaze(hz,n),c,smoothstep(-.01,.16,n.y)*.75+.25*step(0.,n.y)*smoothstep(0.,.3,n.y));c+=(1.-stars)*tint*vec3(1.,.86,.62)*(pow(sg,900.)*3.+pow(sg,60.)*.35+pow(sg,8.)*.12);c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.72);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); sky.frustumCulled = false; sky.renderOrder = 5; scene.add(sky); W.sky = sky;

  const splatAt = W.splatAt = (x, z, h) => { // how much grass, dirt and wet sand (or road, below 0) there is
    const t = trenchDist(x, z), n = fbm(x * .16 + 50, z * .16 + 50, 4), slope = Math.hypot(groundH(x + .6, z) - h, groundH(x, z + .6) - h) / .6;
      let grass = smooth(-31, -36, z) * smooth(.3, .5, n + .08) * smooth(1.6, 3.4, t) * smooth(1, .6, slope), dirt = Math.max(smooth(2.8, 1.7, t), smooth(-33, -38, z) * .9), wet = smooth(.75, .05, h) * (z > 20 ? 1 : 0); if (z < 62 && z > -58) for (const c of craters) { const q = Math.hypot(x - c[0], z - c[1]) / c[2]; if (q < 1.3) { dirt = Math.max(dirt, (1 - q / 1.3) * .75); grass *= smooth(.8, 1.3, q); } }
      if (z < -84) { const rd = roadAt(x, z); if (z < -108) { const nh = nearHole(x, z); grass *= .8 * smooth(.8, 1.5, nh); dirt = Math.max(dirt, smooth(1.3, .7, nh)); wet = -rd * smooth(.75, 1.15, nh); } else { dirt = Math.max(dirt, rd); wet = 0; } grass *= 1 - rd; if (inBase(x, z)) { grass *= .55; dirt = Math.max(dirt, .62 * (1 - rd)); } }
      if (x > 80 || x < -80) { const rd = wildRoad(x, z); if (rd > 0) { wet = -Math.max(rd, -wet); grass *= 1 - rd; dirt = Math.max(dirt, rd); } if (z < RUNWAY.z0 + 4 && z > RUNWAY.z1 - 4 && x > 0) { const q = smooth(RUNWAY.w + 1.5, RUNWAY.w - .5, Math.abs(x - RUNWAY.x)); grass *= 1 - q; dirt = Math.max(dirt, q); } }
      return [grass, dirt, wet]; };
  // ground: finer squares where the trenches are
  { const xs = [], zs = []; for (let x = -84; x <= 84.01;) { xs.push(x); x += Math.abs(x + .01) > 64 ? 2 : (Math.abs(Math.abs(x) - 23) < 9 ? .55 : 1.1); }
    for (let z = 190; z >= -380;) { zs.push(z); z -= z > 86 ? 8 : z > 62 ? 1.6 : z > -28 ? 1.15 : z > -62 ? .5 : z > -72 ? 1.2 : z > -82 ? .5 : z > -110 ? 1 : z > -218 ? 1.15 : z > -310 ? 3.5 : 7; }
    const nx = xs.length, nz = zs.length, pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), sp = new Float32Array(nx * nz * 4), idx = [];
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const x = xs[i], z = zs[j], h = groundH(x, z); pos.set([x, h, z], k * 3); uv.set([x / 2.6, z / 2.6], k * 2);
      const [grass, dirt, wet] = splatAt(x, z, h);
      sp.set([grass, dirt, wet, 1], k * 4); if (i < nx - 1 && j < nz - 1) (idx[z > -60 ? 0 : z > -110 ? 1 : 2] ||= []).push(k, k + 1, k + nx, k + 1, k + nx + 1, k + nx); }
    { const at = (i, j) => pos[(clamp(j, 0, nz - 1) * nx + clamp(i, 0, nx - 1)) * 3 + 1]; for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { let s = 0; for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2], [4, 4], [-4, 4], [4, -4], [-4, -4]]) s += Math.max(-.3, at(i + a, j + b) - pos[k * 3 + 1]); sp[k * 4 + 3] = clamp(1.04 - s / 8 * .62, .3, 1.08); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('splat', new THREE.BufferAttribute(sp, 4)); g.setIndex(idx.flat()); g.computeVertexNormals(); { const N = g.attributes.normal, v = V(); for (let j = 0; j < nz; j++) for (const i of [0, nx - 1]) { const x = xs[i], z = zs[j]; v.set(groundH(x - .8, z) - groundH(x + .8, z), 1.6, groundH(x, z - .8) - groundH(x, z + .8)).normalize(); N.setXYZ(j * nx + i, v.x, v.y, v.z); } }
    const m = W.groundMat = new THREE.MeshLambertMaterial({ map: T.sand, normalMap: T.sand_n, normalScale: new THREE.Vector2(1.3, 1.3) });
    m.onBeforeCompile = s => { s.uniforms.skyTint = skyU.tint; s.uniforms.gT = { value: T.grass }; s.uniforms.dT = { value: T.dirt }; s.uniforms.dN = { value: T.dirt_n }; s.uniforms.cT = { value: T.cobble }; s.uniforms.cN = { value: T.cobble_n }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 splat;uniform sampler2D dT;varying vec2 vM;varying vec4 vS;varying vec3 vP;varying vec3 vG;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvS=splat;vP=(modelMatrix*vec4(position,1.)).xyz;vM=clamp(.33+(vec2(textureLod(dT,vP.xz*.021,3.).g,textureLod(dT,vP.xz*.0067+.3,3.).g)-.114)*6.,0.,.8);vG=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vM;varying vec4 vS;varying vec3 vP;varying vec3 vG;uniform vec3 skyTint;uniform sampler2D gT;uniform sampler2D cT;uniform sampler2D cN;uniform sampler2D dT;uniform sampler2D dN;').replace('#include <map_fragment>', `
      float steep=smoothstep(.8,.55,vG.y);vec2 dU=mix(vMapUv*1.1,vec2(vP.x+vP.z,vP.y)*.42,step(.5,steep));
      vec3 sa=texture2D(map,vMapUv).rgb;vec3 di=texture2D(dT,dU).rgb;di=mix(vec3(dot(di,vec3(.4,.45,.15))),di,.42)*vec3(1.75,1.6,1.4);vec3 gr=texture2D(gT,vMapUv*.8).rgb*vec3(1.9,1.85,1.5);float mac=vM.x;float mac2=vM.y;
      sa*=mix(vec3(1.),texture2D(map,vMapUv*.23+.4).rgb*1.75,.55);float rip=sin(vP.z*7.5+mac*22.+sin(vP.x*.7)*1.3);sa*=1.+rip*.045*smoothstep(1.2,2.,mac2*7.);
      float dd=smoothstep(.3,.7,vS.y+(di.g-.33)*.9);float gg=smoothstep(.3,.7,vS.x+(gr.g-.36)*1.3)*(1.-steep);vec3 c=mix(mix(sa,di*1.05,dd),gr*1.05,gg);
      float rd=smoothstep(.3,.62,-vS.z+(di.g-.33)*.8);vec2 kU=vP.xz*vec2(.265,.25)+vec2(sin(vP.z*.09),sin(vP.x*.11))*.35;float kn=0.;if(rd>0.){vec3 as=texture2D(cT,kU).rgb*1.12;float mu=smoothstep(.02,.6,(di.g-.33)*1.6+(mac-.33)*2.6+(mac2-.33)*1.5+.32);as=mix(as*(.75+mac*.75),di*vec3(.8,.76,.7),mu*.72);c=mix(c,as,rd);kn=rd*(1.-mu*.8);dd*=1.-rd;gg*=1.-rd;}
      float wet=max(vS.z,0.)*(1.-dd);c*=mix(vec3(1.),vec3(.44,.42,.40),wet)*(.5+mac*.55+mac2*.45)*vS.w;diffuseColor.rgb*=c;`).replace('#include <normal_fragment_maps>', `vec3 mapN=mix(mix(texture2D(normalMap,vNormalMapUv).xyz,texture2D(dN,dU).xyz,dd),texture2D(cN,kU).xyz,kn)*2.-1.;mapN.xy*=normalScale*(1.-.75*wet);mapN.y+=cos(vP.z*7.5+mac*22.+sin(vP.x*.7)*1.3)*.16*(1.-dd)*(1.-gg)*(1.-wet)*smoothstep(1.2,2.,mac2*7.);normal=normalize(tbn*mapN);`).replace('#include <emissivemap_fragment>', `vec3 wv=normalize(vViewPosition);totalEmissiveRadiance+=skyTint*vec3(.27,.29,.31)*wet*(.05+.95*pow(1.-max(dot(normal,wv),0.),4.));`); };
    [[0, 65, 165], [1, -85, 108], [2, -245, 175]].forEach(([i, cz, r]) => { const q = new THREE.BufferGeometry(); for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.setIndex(idx[i]); q.boundingSphere = new THREE.Sphere(V(0, 8, cz), r); q.boundingBox = new THREE.Box3(V(-100, -8, cz - r), V(100, 45, cz + r)); const mesh = new THREE.Mesh(q, m); mesh.receiveShadow = mesh.castShadow = true; scene.add(mesh); if (i === 0) beachOnly.push(mesh); }); }

  // sea
  { const xs = [], zs = []; for (let x = -420; x <= 420; x += Math.abs(x + .1) > 246 ? 29 : Math.abs(x + .1) > 90 ? 6 : 1.5) xs.push(x); for (let z = 42; z < 520; z += z < 66 ? .75 : z < 130 ? 1.6 : 24) zs.push(z); const nx = xs.length, pos = [], dep = [], idx = []; zs.forEach((z, j) => xs.forEach((x, i) => { pos.push(x, 0, z); dep.push(-groundH(clamp(x, -240, 240), z)); if (i < nx - 1 && j < zs.length - 1) { const k = j * nx + i; idx.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); } }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('dep', new THREE.Float32BufferAttribute(dep, 1)); g.setIndex(idx);
    const u = { tint: { value: new THREE.Color(1, 1, 1) }, time: { value: 0 }, nT: { value: T.waterN }, sky: { value: skyTex }, sun: { value: SUN }, fogColor: { value: HAZE }, fogDensity: { value: .0062 }, boat: { value: new THREE.Vector4() }, deepC: { value: new THREE.Color(.028, .058, .06) } }; W.sea = u; W.day.sea = u;
    const sea = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: u,
      vertexShader: `attribute float dep;uniform float time;varying vec3 w;varying float d;void main(){vec3 p=position;float a=smoothstep(.1,2.5,dep);p.y+=(sin(p.x*.21+p.z*.33+time*1.1)*.09+sin(p.z*.55-p.x*.13+time*1.6)*.06)*a+sin(time*.55)*.035;w=p;d=dep+p.y;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform vec3 tint;uniform float time;uniform sampler2D nT;uniform sampler2D sky;uniform vec3 sun;uniform vec3 fogColor;uniform float fogDensity;uniform vec4 boat;uniform vec3 deepC;varying vec3 w;varying float d;${GLOW_GLSL}${skyAt}
      void main(){if(abs(w.x-boat.x)<boat.y&&abs(w.z-boat.z)<boat.w)discard;vec3 v=cameraPosition-w;float L=length(v);v/=L;
      vec3 a=texture2D(nT,w.xz*.09+vec2(time*.012,time*.03)).rgb*2.-1.,b=texture2D(nT,w.xz*.27+vec2(-time*.03,time*.045)).rgb*2.-1.;float k=1./(1.+L*.012);vec3 n=normalize(vec3((a.x+b.x)*.42*k,1.,(a.y+b.y)*.42*k));if(v.y<0.)n=-n;
      float f=.03+.97*pow(1.-max(dot(n,v),0.),5.);vec3 r=reflect(-v,n);r.y=abs(r.y);vec3 s=skyAt(sky,normalize(r),2.5);
      vec3 body=mix(vec3(.15,.16,.115),deepC,smoothstep(.1,2.4,d));vec3 c=mix(body,s,clamp(f,0.,.85));c+=vec3(1.,.85,.62)*pow(max(dot(r,sun),0.),180.)*1.2;
      float q=(a.x+b.y)*.9;float sh=smoothstep(.34,.0,d+q*.13);float ln=smoothstep(.80,1.,sin(d*4.2+time*.75+q*1.8+w.x*.05))*smoothstep(1.7,.25,d)*step(.0,d);float foam=clamp(sh*.8+ln*.75,0.,1.)*(.55+.45*smoothstep(-.3,.35,b.x+a.y));c=mix(c,vec3(.78,.79,.76),foam);
      float al=clamp(max(smoothstep(-.02,1.1,d)*.92,max(foam,f)),0.,1.)*smoothstep(-.015,.075,d+q*.05);c*=tint;float fo=1.-exp(-fogDensity*fogDensity*L*L);al*=1.-smoothstep(.7,.985,fo);gl_FragColor=vec4(mix(c,sunHaze(fogColor,-v),fo),al);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); sea.frustumCulled = false; sea.renderOrder = 6; scene.add(sea); beachOnly.push(sea); W.seaMat = sea.material; }

  // X-shaped barricades
  { const beam = () => mergeGeometries([box(.2, .035, 2.5, 0, .1, 0), box(.2, .035, 2.5, 0, -.1, 0), box(.035, .2, 2.5)].map(g => prep(g, .8))); const parts = [[.62, .78, 0], [.62, -.78 + 1.57 * 2, 0], [-.05, 2.36, .95]].map(([a, y, z], i) => { const g = beam(); g.applyMatrix4(i === 2 ? xform(0, 0, 0, .62, 1.5707, 0) : xform(0, 0, 0, i ? -.75 : .75, .5, 0)); return g; }); parts.push(prep(box(.42, .42, .06), .8)); const g = mergeGeometries(parts), spots = [];
    for (let row = 0; row < 7; row++) for (let i = -5; i <= 5; i++) { const x = i * 11 + (row % 2 ? 5.5 : 0) + (R() - .5) * 5, z = 63 - row * 12.2 + (R() - .5) * 5; if (R() < .16 || Math.abs(x) > 62 || (Math.abs(x - 32) < 8 && Math.abs(z - 13) < 10) || (Math.abs(x + 30) < 9 && Math.abs(z + 8) < 8) || (Math.abs(x - 22) < 5 && Math.abs(z - 44) < 8)) continue; spots.push([x, z]); }
    const im = new THREE.InstancedMesh(g, mats.rust, spots.length); im.name = 'rust'; im.castShadow = im.receiveShadow = true; spots.forEach(([x, z], i) => { const y = groundH(x, z) + .66, ry = R() * 6.28, s = .92 + R() * .22; im.setMatrixAt(i, xform(x, y, z, (R() - .5) * .3, ry, (R() - .5) * .3, s)); addSolid(x, y, z, .62, .72, .62, 0, 'metal', { cover: true }); }); scene.add(im); beachOnly.push(im); W.hedgehogs = spots; }
  // slanted wooden posts in the shallows
  for (let i = 0; i < 26; i++) { const x = -60 + i * 4.8 + (R() - .5) * 2, z = 54 + R() * 9; if (Math.abs(x) < 3) continue; const y = groundH(x, z); B.add('wood', new THREE.CylinderGeometry(.13, .16, 3, 7), xform(x, y + 1, z, .55, (R() - .5) * .4, 0), .5, 0x9a8f80); addSolid(x, y + 1, z, .18, 1.1, .5, 0, 'wood', { noWalk: true }); }

  // sandbags
  const bags = []; const bagWall = (x, z, yaw, len, rows, y0) => { const c = Math.cos(yaw), s = Math.sin(yaw), y = y0 ?? groundH(x, z) - .05; for (let r = 0; r < rows; r++) for (let i = 0; i < len / .58; i++) { const o = (i + .5) * .58 - len / 2 + (r % 2 ? .25 : 0); bags.push([x + o * c, y + .12 + r * .21, z - o * s, yaw + (R() - .5) * .16]); } addSolid(x, y + rows * .105, z, len / 2, rows * .105, .2, yaw, 'dirt'); };

  // brick wall with a broken top and window holes
  const wall = (x, z, yaw, len, ht, holes = [], broken = 1, y0, mat = 'brick', wc = 0xffffff, gable = 0) => { const c = Math.cos(yaw), s = Math.sin(yaw), seed = R() * 99, st = .5, edge = o => ht + gable * (1 - Math.abs(o) / (len / 2)) - broken * ht * smooth(.38, .85, fbm(o * .32 + seed, seed, 3)) * 1.35 - broken * (noise(o * 2.1 + seed, 4) * .4 + noise(o * 5.3 + seed, 9) * .34 - .1); let y = y0 ?? Infinity; if (y === Infinity) for (let i = 0; i <= 4; i++) { const o = (i / 4 - .5) * len; y = Math.min(y, groundH(x + o * c, z - o * s)); } y -= y0 === undefined ? .15 : 0; const m = xform(x, y, z, 0, yaw, 0);
    for (let i = 0; i < len / st; i++) { const o = i * st - len / 2 + st / 2, top = Math.max(.35, ht + gable * (1 - Math.abs(o) / (len / 2)) - broken * ht * smooth(.38, .85, fbm(o * .32 + seed, seed, 3)) * 1.35 - broken * noise(o * 2.1 + seed, 4) * .4), sp = [[0, top]]; for (const [hx, hw, a, b] of holes) if (Math.abs(o - hx) < hw / 2) { const l = sp.pop(); if (a > l[0]) sp.push([l[0], Math.min(a, l[1])]); if (b < l[1]) sp.push([b, l[1]]); }
      for (const [a, b] of sp) { if (b - a < .05) continue; const g = box(st, b - a, .34, o, (a + b) / 2, 0); if (b === top) { const P = g.attributes.position; for (let q = 0; q < 24; q++) if (P.getY(q) > b - .01) P.setY(q, Math.max(a + .05, edge(P.getX(q)) + (P.getZ(q) > 0 ? .5 - noise(P.getX(q) * 3 + seed, 2) : 0) * broken * .3)); } B.add(mat, g, m, .5, wc); addSolid(x + o * c, y + (a + b) / 2, z - o * s, st / 2, (b - a) / 2, .17, yaw, mat); } }
    for (const [hx, hw, a] of holes) if (a > .3) B.add('concrete', box(hw + .2, .12, .46, hx, a - .06, 0), m, .5); return y; };
  const rubble = (x, z, r, n) => { for (let i = 0; i < n; i++) { const a = R() * 6.28, q = Math.sqrt(R()) * r, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q, s = .12 + R() * .42; B.add(R() < .75 ? 'brick' : 'concrete', box(s * 1.5, s, s), xform(px, groundH(px, pz) + s * .2, pz, R() * 3, R() * 3, R() * 3), .6); } };
  const house = (x, z, yaw, w, d, h, broken = 1) => { const c = Math.cos(yaw), s = Math.sin(yaw), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c]; const win = [-w * .28, 1.1, 1, 2.3], win2 = [w * .28, 1.1, 1, 2.3], up = h > 4 ? [[-w * .28, 1.1, 3.8, 5], [w * .28, 1.1, 3.8, 5]] : [];
    wall(...at(0, d / 2), yaw, w, h, [win, win2, [0, 1.3, 0, 2.3], ...up], broken); wall(...at(0, -d / 2), yaw, w, h * .8, [[w * .2, 1.6, 0, 2.3]], broken); wall(...at(-w / 2, 0), yaw + Math.PI / 2, d, h, [[0, 1.1, 1, 2.3]], broken); wall(...at(w / 2, 0), yaw + Math.PI / 2, d, h * .75, [], broken);
    rubble(...at(w * .3, d * .3), w * .5, 46); for (let i = 0; i < 5; i++) { const p = at((R() - .5) * w * .6, (R() - .5) * d * .6); B.add('wood', box(.2, .24, 3.4), xform(p[0], groundH(...p) + .8 + R(), p[1], .5 + R() * .4, R() * 6, 0), .5, 0x5c5046); } };
  house(-40, -36.5, .12, 9, 7, 5.6); house(44, -35, -.2, 10, 7.5, 6); house(52, 2, -.35, 8, 6, 3.6, 1.1); house(-54, 14, .3, 7.5, 6, 3.4, 1.15); house(8, -56, .08, 8, 6, 4.6, 1.1);

  { const sand = [[0, 2.5, [2, 52], [5, 34], [-4, 12], [3, -8], [-1, -30]], [0, 2.5, [-44, 50], [-36, 26], [-41, 2], [-30, -20]], [0, 2.3, [40, 48], [33, 24], [38, 4], [28, -18]], [1, 1.1, [-3, 50], [-12, 30], [-9, 8], [-20, -14], [-17, -30]], [1, 1.1, [10, 50], [17, 28], [12, 6], [22, -12], [16, -30]], [1, 1.1, [-24, 48], [-20, 26], [-28, 10], [-24, -12]], [1, 1.1, [62, 46], [54, 24], [60, 2], [48, -14]], [1, 1.1, [-62, 40], [-52, 20], [-14, 12], [6, 18], [30, 10], [58, 16]]];
    const mud = [[0, 2.4, [1.2, -112], [.6, -128], [1.5, -146], [4.2, -156]], [0, 2.4, [-1.4, -200], [-.8, -184], [-1.6, -168]], [0, 2.4, [-50, -127.6], [-24, -128], [0, -127.4], [26, -128], [50, -127.6]], [0, 2.4, [-3, -222], [-14, -236], [-12, -256], [4, -268], [18, -254]], [0, 2.4, [4, -224], [16, -238], [10, -262]], [1, 1.1, [-8, -112], [-6.4, -132], [-8, -152], [-6, -176]]];
    const a = makeTracks(T, sand, groundH, 0x8f7450, 1, .75); scene.add(a, makeTracks(T, mud, groundH, 0x5d4f3c, 1, .55)); beachOnly.push(a); }
  buildTown(scene, { Batch, box, xform, prep, addSolid, groundH, mats, wall, rubble, bagWall, W, T, setBatch: (b, r) => { B = b || mainB; R = r || mainR; } });
  { const b = new Batch(), K = { Batch, box, xform, addSolid, mats, loft, ring, W, T, envTex: W.envTex }; K.wall = (...a) => { const o = B; B = b; wall(...a); B = o; }; K.shared = b; buildBase(scene, K); b.build(W.base, mats, groundH); }

  // sunk ship: a torn grey hull lying in the shallows
  const hull = (len, w, h, cut) => { const rings = [], N = 16; for (let j = 0; j <= N; j++) { const t = j / N, bow = Math.pow(smooth(0, .3, t), .6), ww = w / 2 * bow, r = []; const jag = cut && j > N - 3 ? 1 : 0; for (let i = 0; i <= 10; i++) { const a = i / 10 * 2 - 1, k = Math.abs(a); let y = k < .5 ? 0 : (k - .5) * 2 * h; const x = Math.sign(a) * ww * (k < .5 ? k * 1.7 : .85 + (k - .5) * .3); y += (1 - bow) * .4 * h * (1 - k); r.push([x, y + (1 - bow) * .7 * (k > .9 ? 1 : 0), -len / 2 + t * len + jag * (R() - .4) * 1.5 - (1 - bow) * k * 1.4]); } rings.push(r); } return loft(rings, false); };
  { const m = xform(-46, -2.1, 72, .06, 2.45, .3), g = c => 0x6f7a80; B.add('paint', hull(30, 8.5, 5.2, true), m, .12, 0x7a858a); B.add('paint', box(7.2, .15, 26, 0, 4.2, 1), m, .15, 0x5d6365); B.add('paint', box(5, 2.6, 6, 0, 5.6, 8), m, .2, 0x84908f); B.add('paint', box(3.6, 2, 3.6, 0, 7.8, 8), m, .2, 0x84908f); for (const x of [-1.1, 0, 1.1]) B.add('dark', box(.7, .5, .1, x, 8.1, 6.18), m, 0); B.add('rust', new THREE.CylinderGeometry(.1, .16, 8, 8).translate(0, 11, 9), m, .4); B.add('rust', box(3, .1, .1, 0, 13, 9), m, .4); B.add('rust', new THREE.CylinderGeometry(.55, .65, 2.6, 12).translate(0, 7.6, 11.5), m, .3); addSolid(-46, .5, 72, 4, 4.6, 14.5, 2.45, 'metal'); W.smokes.push({ p: V(-49, 5.5, 69), s: 1.5 }); }
  { const m = xform(36, -1.5, 88, -.1, -.5, -.35); B.add('rust', hull(17, 6, 4, true), m, .15, 0xb0a79c); B.add('rust', box(3.4, 2.2, 3.4, 0, 4.4, 4), m, .2); addSolid(36, 0, 88, 2.9, 3, 8, -.5, 'metal'); }

  // landing craft: one burned out on the sand, others still coming in
  const craft = (ramp) => { const b = new Batch(), L = 9.6, w = 1.62, p = 0x7d8668; for (const s of [-1, 1]) { b.add('paint', box(.12, 1.95, L, s * w, .72, 0), null, .35, p); b.add('paint', box(.32, .1, L, s * (w + .05), 1.72, 0), null, .35, 0x6b7358); for (let i = 0; i < 6; i++) b.add('paint', box(.1, 1.8, .1, s * (w - .1), .75, -4 + i * 1.6), null, .4, 0x676f55); } b.add('wood', box(3.2, .12, L, 0, 0, 0), null, .5, 0xa39782); b.add('paint', box(3.3, 1.95, .12, 0, .72, L / 2), null, .35, p); b.add('paint', box(1.5, 1, 1.4, .6, .55, 3.9), null, .35, 0x6b7358); b.add('dark', new THREE.TorusGeometry(.26, .03, 6, 18), xform(.6, 1.25, 3.25, -.5), 0); if (ramp !== undefined) b.add('paint', box(3.1, .1, 2.4, 0, 1.2, 0), xform(0, 0, -L / 2, ramp), .35, p); return b; };
  { const g = new THREE.Group(); craft(-1.45).build(g, mats); g.position.set(22, .72, 44); g.rotation.set(.05, -.5, .13); scene.add(g); addSolid(22, 1.4, 44, 1.75, 1.1, 4.9, -.5, 'metal'); W.smokes.push({ p: V(23, 1.8, 45), s: 1.1 }); }
  W.convoy = []; for (const [x, z, v] of [[-18, 84, 0], [20, 86, 0], [-36, 150, 1.7], [44, 165, 1.5], [12, 190, 1.6]]) { const g = new THREE.Group(); craft(v ? 0 : -1.75).build(g, mats); g.position.set(x, .15, z); g.traverse(o => { o.castShadow = false; }); scene.add(g); if (!v) addSolid(x, .9, z, 1.75, 1.1, 4.8, 0, 'metal'); else W.convoy.push({ g, v, z0: z }); }
  // your boat
  { const g = new THREE.Group(); craft().build(g, mats); g.traverse(o => { o.castShadow = false; }); const rb = new Batch(); rb.add('paint', box(3.1, .1, 2.5, 0, 1.25 - .0, 0).rotateX(0), null, .35, 0x7d8668); for (let i = 0; i < 5; i++) rb.add('paint', box(2.9, .04, .08, 0, 1.3, -.9 + i * .45), null, .4, 0x5f664e); const rg = new THREE.Group(); { const im = new Batch(); im.add('paint', box(3.1, 2.5, .1, 0, 1.25, 0), null, .35, 0x7d8668); for (let i = 0; i < 6; i++) im.add('paint', box(2.9, .07, .05, 0, .25 + i * .4, .07), null, .4, 0x5f664e); im.build(rg, mats); } rg.traverse(o => { o.castShadow = false; }); rg.position.z = -boat.len / 2; g.add(rg); scene.add(g); boat.group = g; boat.rampG = rg; }
  // battleships on the horizon
  { const sm = new THREE.MeshBasicMaterial({ color: 0x868e90, fog: false }); W.day.ships = sm; for (const [x, z, s] of [[-150, 330, 1], [60, 370, 1.2], [210, 340, .9]]) { const g = mergeGeometries([box(70, 6, 8, 0, 3, 0), box(20, 8, 6, -4, 10, 0), box(9, 9, 5, 2, 17, 0), box(1.2, 16, 1.2, 2, 28, 0), box(5, 8, 5, -14, 16, 0), box(11, 3, 6, 21, 7.5, 0), box(12, .9, .9, 31, 8.5, 0), box(11, 3, 6, -26, 7.5, 0), box(12, .9, .9, -36, 8.5, 0)]); const m = new THREE.Mesh(g, sm); m.position.set(x, -1, z); m.scale.setScalar(s); m.rotation.y = (R() - .5) * .5; scene.add(m); } W.ships = [V(-150, 9, 330), V(60, 11, 370), V(210, 8, 340)]; }

  // plane wrecks
  const wing = (span, c0, c1, th, sweep = 0) => loft([[0, c0, th], [.5, (c0 + c1) / 2, th * .75], [.93, c1, th * .5], [1, c1 * .5, th * .2]].map(([t, c, h]) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283; return [t * span, Math.sin(a) * h * (Math.cos(a) < 0 ? 1.1 : .75), Math.cos(a) * c / 2 + sweep * t]; })));
  const plane = (o) => { const { mtx, s = 1, col = 0x6d7355, belly = 0xa9adab, twin, tail = true, front = true } = o, f = m => mtx.clone().multiply(m || new THREE.Matrix4()), ad = (mat, g, m, uv = .3, c = col) => B.add(mat, g.scale(s, s, s), f(m), uv, c);
    const prof = [[-4.6, .42, .42, 0], [-4.2, .6, .62, 0], [-3, .68, .74, 0], [-1, .72, .86, .03], [1, .62, .78, .06], [3, .4, .55, .15], [4.7, .16, .32, .3], [5.1, .05, .1, .35]], cut = prof.filter(p => (front || p[0] > .5) && (tail || p[0] < 1.5)); ad('paint', loft(cut.map(([z, a, b, y]) => ring(z, a, b, y, 18)))); 
    if (!tail || !front) { const e = front ? cut[cut.length - 1] : cut[0]; ad('dark', new THREE.CircleGeometry(e[1] * .97, 16), xform(0, e[3] * s, (e[0] + (front ? -.1 : .1)) * s, 0, 0, 0, [1, e[2] / e[1], 1]), 0); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; ad('rust', box(.05, .05, .5 + R() * .7), xform(Math.cos(a) * e[1] * s, (e[3] + Math.sin(a) * e[2]) * s, e[0] * s, (R() - .5) * .7, (R() - .5) * .7), .5, 0xffffff); } }
    if (front) { for (const q of [-1, 1]) { if (o.lost === q) { ad('paint', wing(1.7, 2.1, 1.9, .17), q < 0 ? xform(0, -.3 * s, -1.6 * s, 0, Math.PI, 0) : xform(0, -.3 * s, -1.6 * s, 0, 0, .1)); continue; } const wm = q < 0 ? xform(0, -.3 * s, -1.6 * s, 0, Math.PI, .09) : xform(0, -.3 * s, -1.6 * s, 0, 0, .09); ad('paint', wing(5.6, 2.2, 1.2, .17), wm); for (let i = 0; i < 5; i++) ad('paint', box(.2, .02, 1.72 - i * .05), wm.clone().multiply(xform((2.2 + i * .2) * s, (.15 - i * .003) * s, 0)), .3, i % 2 ? 0x1c1c1c : 0xe2e0d6); if (twin) { ad('paint', loft([[-1.9, .3], [-1.6, .5], [0, .5], [1.5, .15]].map(([z, r]) => ring(z, r, r, 0, 14))), wm.clone().multiply(xform(2 * s, 0, q < 0 ? .5 * s : -.5 * s, 0, q < 0 ? Math.PI : 0))); } }
      ad('dark', new THREE.CircleGeometry(.4, 18), xform(0, 0, -4.61 * s, 0, Math.PI), 0); ad('rust', new THREE.SphereGeometry(.2, 10, 8).scale(1, 1, 1.5), xform(0, 0, -4.8 * s), .5, 0x9a9a90); for (let i = 0; i < 3; i++) ad('rust', box(.2, 1.5, .05, 0, .8, 0), xform(0, 0, -4.85 * s, i === 1 ? .7 : .15, 0, i * 2.094 + .4), .4, 0x55524c);
      ad('dark', loft([[-1.5, .1], [-1.1, .4], [.1, .42], [1, .12]].map(([z, r]) => ring(z, .4 * Math.min(1, r * 2.4), r, .72, 12))), null, 0); for (const z of [-1.1, -.5, .1]) ad('paint', new THREE.TorusGeometry(.42, .025, 4, 12, Math.PI), xform(0, .72 * s, z * s), .3); }
    if (tail) { for (const q of [0, Math.PI]) ad('paint', wing(1.9, 1.1, .7, .07), xform(0, .35 * s, 4.3 * s, 0, q)); ad('paint', wing(1.75, 1.3, .7, .07), xform(0, .4 * s, 4.4 * s, 0, 0, Math.PI / 2)); } };
  { const y = groundH(32, 13); plane({ mtx: xform(32, y + .95, 13, -.13, .7, .14), s: 1.25, lost: 1 }); addSolid(32, y + 1, 13, .95, 1.1, 5.6, .7, 'metal'); addSolid(32 - 2.9, y + .5, 14.5, 3, .35, 1.2, .7, 'metal'); W.smokes.push({ p: V(29, y + 1.6, 9.6), s: 1.4 }); }
  { const y = groundH(-30, -8); plane({ mtx: xform(-31, y + 1.5, -9, .07, -1.1, -.1), s: 1.9, twin: true, tail: false, lost: -1, col: 0x646a4d }); addSolid(-31, y + 1.5, -9, 1.4, 1.7, 5, -1.1, 'metal'); plane({ mtx: xform(-41, y + 1.1, -2, .1, -2, .25), s: 1.9, front: false, col: 0x646a4d }); addSolid(-46, y + 1.4, -4, 1, 1.5, 3.6, -2, 'metal'); }
  plane({ mtx: xform(17, .55, 71, .5, 2.6, .1), s: 1.2, front: false }); addSolid(18.8, .4, 68.4, .7, 1.2, 3, 2.6, 'metal');

  // barbed wire along the bank, with gaps to run through
  W.wire = []; for (let x = -64; x < 64; x += 8) { if ([-24, -16, 0, 24, 32].includes(x)) continue; const pts = []; for (let i = 0; i <= 8; i++) pts.push(V(x + i, groundH(x + i, -26.2) + .42, -26.2 + Math.sin(i + x) * .25)); const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, .46, 9); g.attributes.uv.array.forEach((v, i, a) => { a[i] = i % 2 ? v * 2 : v * 9; }); B.add('wire', g, null, 0, 0xc0b4a8); W.wire.push([x, x + 8, -26.2]); for (const px of [x, x + 4]) B.add('wood', new THREE.CylinderGeometry(.05, .06, 1.4, 6), xform(px, groundH(px, -26.2) + .5, -26.2, .1, 0, .1), .6, 0x8a7a66); }

  // trench boards, posts and sandbags
  for (const s of segs) { const len = Math.hypot(s[2] - s[0], s[3] - s[1]), n = Math.max(1, Math.round(len / 1.5)), yaw = Math.atan2(-(s[3] - s[1]), s[2] - s[0]), c = Math.cos(yaw), sn = Math.sin(yaw); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = lerp(s[0], s[2], t), z = lerp(s[1], s[3], t), fl = groundH(x, z); for (const q of [-1, 1]) { const px = x + sn * q * .8, pz = z + c * q * .8; if (trenchDist(x + sn * q * 1.6, z + c * q * 1.6) < 1.15) continue; const dep = groundH(x + sn * q * 1.8, z + c * q * 1.8) - fl; if (dep < .7) continue; const h = Math.min(1.75, dep); B.add('wood', box(len / n + .06, h, .07, 0, h / 2 - .1, 0), xform(px, fl, pz, q * -.05, yaw), .55, 0xffffff); addSolid(px, fl + h / 2 - .1, pz, len / n / 2 + .03, h / 2, .06, yaw, 'wood', { board: true }); B.add('wood', box(.13, h + .35, .13, 0, h / 2, 0), xform(px - sn * q * .08, fl, pz - c * q * .08, 0, yaw), .5, 0xd8c8ae); } B.add('wood', box(len / n - .1, .05, .75), xform(x, fl + .03, z, 0, yaw), .6, 0xe0d2ba); } }
  for (const [x, z, y, l] of [[-45, -42, .1, 4], [-33, -40.4, -.1, 5], [-9, -40, .1, 5], [2, -41.6, -.1, 5], [11, -40.2, 0, 4], [36, -42, .1, 5], [47, -40, 0, 4], [-6, -74.6, .1, 6], [7, -74.6, -.1, 6]]) bagWall(x, z, y, l, 3);
  bagWall(-10, 22, .1, 4, 3); bagWall(12, 4, -.2, 4.4, 3); bagWall(-6, -14, 0, 4, 3); bagWall(42, -12, .15, 5, 3); bagWall(-52, -14, -.1, 4, 3);

  // the bunker
  { const b = BUNKER, F = b.z + b.d / 2, y = b.y; const w = b.w, base = xform(b.x, y, b.z); const part = (mat, sx, sy, sz, x, yy, z, solid = true, uv = .42, col) => { B.add(mat, box(sx, sy, sz, x, yy, z), base, uv, col); if (solid) addSolid(b.x + x, y + yy, b.z + z, sx / 2, sy / 2, sz / 2, 0, mat === 'brick' ? 'brick' : 'concrete'); };
    part('concrete', w, .5, b.d, 0, -.22, 0, false); part('brick', w, 1.45, .6, 0, .45, b.d / 2 - .3); part('brick', w, .6, .6, 0, 2.2, b.d / 2 - .3); for (const q of [-1, 1]) { part('brick', 1.3, .75, .6, q * (w / 2 - .65), 1.54, b.d / 2 - .3); part('brick', .5, 3, b.d, q * (w / 2 - .25), 1, 0); part('brick', w / 2 - .8, 3, .5, q * (w / 4 + .4), 1, -b.d / 2 + .25); } part('brick', 1.7, .5, .5, 0, 2.25, -b.d / 2 + .25);
    part('concrete', w + 1.2, .55, b.d + 1.2, 0, 2.77, 0, true, .3); part('concrete', w - 1.5, .1, .8, 0, 1.19, b.d / 2 - .3, false); part('concrete', w - 1.2, .22, .8, 0, 1.98, b.d / 2 - .28, false, .4); part('concrete', .3, .9, .3, -2.3, 1.55, b.d / 2 - .35); part('concrete', .3, .9, .3, 2.3, 1.55, b.d / 2 - .35);
    part('wood', w - 1.2, .24, 1.5, 0, .14, b.d / 2 - 1.35, true, .6, 0x9a8c76); part('wood', w - 1.2, .24, 1.0, 0, .38, b.d / 2 - 1.1, true, .6, 0x9a8c76); for (const x of [-6.5, -5.2, 5.4]) part('wood', .8, .5, .5, x, .3, -1.8 + x * .05, true, .8, 0x7d7c5c); bagWall(-5, F + .75, .02, 5, 4, y - .1); bagWall(5, F + .75, -.02, 5, 4, y - .1);
    const mgG = new Batch(); W.mgs = [-4.6, 0, 4.6].map(x => { const g = new THREE.Group(); g.position.set(b.x + x, y + 1.42, F - .35); scene.add(g); return g; }); const s = 0x2d2e30; mgG.add('rust', new THREE.CylinderGeometry(.034, .034, .62, 10).rotateX(1.5708).translate(0, 0, .42), null, .8, s).add('rust', new THREE.CylinderGeometry(.012, .012, .8, 8).rotateX(1.5708).translate(0, 0, .5), null, .8, s).add('rust', box(.075, .11, .5, 0, 0, -.13), null, .8, s).add('rust', box(.05, .09, .22, 0, -.02, -.48), null, .8, 0x4a3526).add('rust', box(.2, .12, .16, .13, -.03, -.05), null, .8, 0x4b5038).add('rust', box(.03, .12, .04, 0, -.1, -.3), null, .8, s); for (const q of [-1, 1]) mgG.add('rust', new THREE.CylinderGeometry(.012, .012, .32, 6), xform(q * .09, -.12, .42, 0, 0, q * .6), .8, s); W.mgs.forEach(g => { mgG.build(g, mats); g.traverse(o => o.castShadow = false); }); }

  // bags, trees, bushes and grass
  { const bg = prep(new THREE.SphereGeometry(.32, 9, 5).scale(1, .38, .58), 2, 0xa39470), sets = [bags.filter(b => b[2] > -108), bags.filter(b => b[2] <= -108)]; sets.forEach((l, t) => { const im = new THREE.InstancedMesh(bg, mats.cloth, l.length); im.name = 'cloth'; l.forEach((b, i) => im.setMatrixAt(i, xform(b[0], b[1], b[2], 0, b[3], 0))); im.castShadow = im.receiveShadow = true; (t ? W.town : scene).add(im); }); W.bagGeo = bg; }
  { const trunk = [], lv = []; const limb = (a, b, r0, r1) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), 7, 1, true); g.applyQuaternion(Q.setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); g.translate(...a.clone().add(b).multiplyScalar(.5)); trunk.push(prep(g)); };
    const top = V(.15, 3.4, .1); limb(V(0, -.4, 0), top, .24, .15); const cl = []; for (let i = 0; i < 6; i++) { const a = i * 1.05 + R(), e = V(Math.cos(a) * (1.1 + R() * .8), 4.3 + R() * 1.9, Math.sin(a) * (1.1 + R() * .8)); limb(top.clone().lerp(V(0, 2.2, 0), R() * .6), e, .1, .035); cl.push(e); } cl.push(V(.1, 6.2, 0)); limb(top, cl[6], .13, .03);
    for (const c of cl) for (let i = 0; i < 10; i++) { const g = new THREE.PlaneGeometry(1.75, 1.75); g.applyMatrix4(xform(c.x + (R() - .5) * 1.3, c.y + (R() - .5) * 1, c.z + (R() - .5) * 1.3, (R() - .5) * 1.4, R() * 6.28, (R() - .5) * 1.2)); const p = g.attributes.position, n = g.attributes.normal; for (let k = 0; k < p.count; k++) { const q = V(p.getX(k), p.getY(k) - 4.7, p.getZ(k)).normalize(); n.setXYZ(k, q.x, q.y + .35, q.z); } lv.push(prep(g, 0, new THREE.Color().setHSL(.2, .1, .72 + R() * .2))); }
    const spots = [], bare = []; let tries = 0; while (spots.length < 78 && tries++ < 4000) { const z = -37 - R() * 100, x = (R() - .5) * (z < -108 ? 180 : 132); if (trenchDist(x, z) < 2.6 || (Math.abs(x) < 15 && z > -109 && z < -84) || (Math.abs(x) < 7 && z < -44 && z > -96) || inTownArea(x, z) || roadAt(x, z) > 0 || spots.some(p => Math.hypot(p[0] - x, p[1] - z) < 3.6)) continue; if (solids.some(s => Math.hypot(s.x - x, s.z - z) < 2.2 + Math.min(s.hx, 2))) continue; if (z < -62 && z > -96 && Math.abs(x) < 26 && R() < .7) continue; spots.push([x, z, R() < .22 && z > -70]); }
    { const r = rng(31); for (let i = 0; i < 520 && spots.length < 78 + 96; i++) { const a = r() < .62, x = a ? (r() < .5 ? -1 : 1) * (59 + r() * 34) : (r() - .5) * 180, z = a ? -112 - r() * 200 : -308 - r() * 45; if (roadAt(x, z) > 0 || inBase(x, z, 7) || noise(x * .05 + 40, z * .05 + 90) < .56) continue; if (spots.some(p => Math.hypot(p[0] - x, p[1] - z) < 2.2)) continue; spots.push([x, z, false]); } for (const [x, z] of [[-34, -133], [35, -124], [-7, -123], [26, -163], [-36.5, -176], [37, -181], [-50, -142], [50, -170], [-26, -194], [6, -192.5]]) spots.push([x, z, true]); }
    { const q = spots.filter(s => Math.abs(s[0]) < 96 && !(wildRoad(s[0], s[1]) > 0)); spots.length = 0; spots.push(...q); } const live = spots.filter(s => !s[2]); const tm = new THREE.InstancedMesh(mergeGeometries(trunk), lam(T.bark, nm(T.bark_n, 1.3)), spots.length), lm = new THREE.InstancedMesh(mergeGeometries(lv), leafy(lam(T.leaf, { alphaTest: .5 })), live.length); W.flora = { trunk: tm.geometry, bark: tm.material, leaves: lm.geometry, leaf: lm.material }; const col = new THREE.Color(); let k = 0; spots.forEach(([x, z, d], i) => { const s = .8 + R() * .55, y = groundH(x, z), m = xform(x, y, z, (R() - .5) * .1, R() * 6.28, (R() - .5) * .1, [s, s * (.9 + R() * .3), s]); tm.setMatrixAt(i, m); tm.setColorAt(i, col.setScalar(d ? .45 : 1)); if (!d) { lm.setMatrixAt(k, m); lm.setColorAt(k++, col.setHSL(.13 + R() * .1, .18, .78 + R() * .2)); } if (z > -307) addSolid(x, y + 1.6, z, .2 * s, 2, .2 * s, 0, 'wood'); }); for (const m of [tm, lm]) { m.castShadow = true; m.receiveShadow = m === tm; scene.add(m); }
    // hedges
    const bs = []; for (let i = 0; i < 16; i++) { const g = new THREE.PlaneGeometry(1.5, 1.3); g.applyMatrix4(xform((R() - .5) * 1.1, .5 + R() * .35, (R() - .5) * 1.1, (R() - .5) * .6, R() * 6.28, (R() - .5) * .5)); const n = g.attributes.normal; for (let q = 0; q < 4; q++) n.setXYZ(q, 0, 1, .1); bs.push(prep(g, 0, 0xd0d2b8)); } const bp = []; for (let i = 0; i < 900 && bp.length < 90; i++) { const z = -35 - R() * 72, x = (R() - .5) * 134; if (trenchDist(x, z) < 2.3 || (Math.abs(x) < 11 && z < -88) || (Math.abs(x) < 5 && z < -34)) continue; bp.push([x, z]); } const bm = new THREE.InstancedMesh(mergeGeometries(bs), leafy(lam(T.leaf, { alphaTest: .5 })), bp.length); bp.forEach(([x, z], i) => bm.setMatrixAt(i, xform(x, groundH(x, z) - .1, z, 0, R() * 6, 0, .7 + R() * .7))); bm.castShadow = true; scene.add(bm); W.flora.bush = bm.geometry;
    const tg = []; for (let i = 0; i < 3; i++) { const g = new THREE.PlaneGeometry(.7, .5).translate(0, .21, 0).rotateY(i * 1.05), n = g.attributes.normal; for (let q = 0; q < 4; q++) n.setXYZ(q, 0, 1, 0); tg.push(prep(g)); } const tp = []; for (let i = 0; i < 26000 && tp.length < 3800; i++) { const z = -33 - R() * 74, x = (R() - .5) * 132; if (trenchDist(x, z) < 1.7 || (Math.abs(x) < 8.5 && z < -94) || roadAt(x, z) > 0 || fbm(x * .16 + 50, z * .16 + 50, 4) < .38) continue; tp.push([x, z]); } const gm = new THREE.InstancedMesh(mergeGeometries(tg), leafy(lam(T.tuft, { alphaTest: .4 })), tp.length); tp.forEach(([x, z], i) => gm.setMatrixAt(i, xform(x, groundH(x, z) - .03, z, 0, R() * 6, 0, .7 + R() * .9))); scene.add(gm); W.flora.tuft = gm.geometry; W.flora.grass = gm.material;
    { const r = rng(9), t2 = []; for (let i = 0; i < 9000 && t2.length < 900; i++) { const x = (r() - .5) * 124, z = -108 - r() * 96; if (roadAt(x, z) > .02 || W.townHouses.some(h => Math.abs(h[0] - x) < h[3] / 2 + .3 && Math.abs(h[1] - z) < h[4] / 2 + .3) || (Math.abs(x - 14) < 10 && Math.abs(z + 149) < 5) || nearHole(x, z) < 1.2) continue; t2.push([x, z]); } const m2 = new THREE.InstancedMesh(gm.geometry, gm.material, t2.length); t2.forEach(([x, z], i) => m2.setMatrixAt(i, xform(x, groundH(x, z) - .03, z, 0, r() * 6, 0, .7 + r() * .9))); W.town.add(m2); } }
  // rocks and pebbles on the bank
  { let rockM; const rockAt = (det, n0, n1) => { const rk = mergeVertices(new THREE.IcosahedronGeometry(.33, det).deleteAttribute('uv').deleteAttribute('normal'), 1e-3), p = rk.attributes.position; for (let i = 0; i < p.count; i++) { const k = .7 + noise(p.getX(i) * 6 + 9, p.getY(i) * 6 + p.getZ(i) * 5 + 9) * .5 + (det ? noise(p.getX(i) * 15 + 30, p.getY(i) * 13 + p.getZ(i) * 14 + 30) * .22 - .06 : 0); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .65, p.getZ(i) * k); } rk.computeVertexNormals(); const im = new THREE.InstancedMesh(prep(rk, 1), rockM ||= rocky(mats.concrete.clone(), T), n1 - n0), c = new THREE.Color(); for (let i = n0; i < n1; i++) { const bank = i < 300, x = (R() - .5) * 136, z = bank ? -29.5 + (R() + R() - 1) * 4 : 58 - R() * 80, s = bank ? .25 + R() * .7 : .3 + R() * R() * 2; im.setMatrixAt(i - n0, xform(x, groundH(x, z) + .02, z, R(), R() * 6, R(), s)); im.setColorAt(i - n0, c.setHSL(.09, .08, .5 + R() * .4)); } im.receiveShadow = true; scene.add(im); beachOnly.push(im); }; rockAt(1, 0, 300); rockAt(2, 300, 380); }

  buildWilds(scene, W.kit = { Batch, box, xform, prep, addSolid, nearSolids: near, loft, groundH, mats, wall, rubble, plane, W, T, groundMat: W.groundMat, splatAt, flora: { ...W.flora, bag: W.bagGeo }, setBatch: (b, r) => { B = b || mainB; R = r || mainR; } });
  B.build(scene, mats, groundH); { let n = 0, tiny = null, wasHi = false; W.showAll = () => { n = 0; W.town.visible = true; for (const o of beachOnly) o.visible = true; if (tiny) for (const q of tiny) q.visible = true; wasHi = false; W.wildAll(); }; W.showTown = (p, dt = 0) => { if (p.x > 400) return; W.showWilds(p, dt); const out = Math.abs(p.x) > 94 && p.y < 34; if (n < 3) n++; else { W.town.visible = (p.z < -58 || p.y > 20) && !out; if (!tiny) { tiny = []; scene.traverse(q => { if (q.isInstancedMesh && q.count > 500) tiny.push(q); }); } const hi = p.y - groundH(p.x, p.z) > 24 || Math.abs(p.x) > 118; if (hi !== wasHi) { wasHi = hi; for (const q of tiny) q.visible = !hi; } const b = !(p.z < -112 && p.y < 26.5 && (Math.abs(p.x) < 62 || p.z < -170)); for (const o of beachOnly) o.visible = b; } }; } W.smokes.push({ p: V(47, 6, -36), s: 1.6 });
  // boat sides you can't walk through (they move with the boat)
  W.setBoat = (z, ramp) => { boat.z = z; boat.ramp = ramp; };
  return W;
}
