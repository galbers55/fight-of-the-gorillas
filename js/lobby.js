// The lobby: a warm old army hall where you start. Pick a map on the wall, take a gun, visit the shop and see what you are wearing.
import * as THREE from 'three';
import { Batch, box, addSolid } from './world.js';
import { PLACES } from './places.js';
import { canvas, toTex } from './util.js';
const P = PLACES.lobby, X = P.cx, HW = 12.5, HD = 8.5, H = 5.2;
export const SPOT = { spawn: [X, 5.6], camp: [X - 9.3, 2.6], shop: [X + 8.4, -3.2, -1.15], stage: [X + 8.6, 3.4], wall: -HD + .32 };
export function buildLobby(scene, mats, maps, pics, soonPic) {
  const G = new THREE.Group(), b = new Batch(), PI = Math.PI, lamps = [[-7, -3.5], [0, -3.5], [7, -3.5], [-7, 3.5], [0, 3.5], [7, 3.5]]; scene.add(G);
  // light that is painted on: everything gets warmer and brighter close to a lamp
  const put = (mat, g, col = 0xffffff, uv = .5) => b.add(mat, g, null, uv, col), solid = (x, y, z, hx, hy, hz, mat, yaw = 0) => addSolid(X + x, y, z, hx, hy, hz, yaw, mat), B = (mat, w, h, d, x, y, z, col, uv, hard = true) => { put(mat, box(w, h, d, x, y, z), col, uv); if (hard) solid(x, y, z, w / 2, h / 2, d / 2, { brick: 'brick', boards: 'wood', wood: 'wood', cloth: 'dirt', rust: 'metal', paint: 'metal' }[mat] || 'concrete'); };
  for (let i = 0; i < 25; i++) put('boards', box(1, .1, HD * 2, -12 + i, -.05, 0), i % 3 ? i % 2 ? 0x9b7a54 : 0x8f6f4b : 0xa6845c, .45); // wooden floor
  for (const s of [-1, 1]) { B('brick', HW * 2 + .8, H, .4, 0, H / 2, s * (HD + .2), 0xb7a79c, .42); B('brick', .4, H, HD * 2, s * (HW + .2), H / 2, 0, 0xb7a79c, .42); B('wood', HW * 2, 1.1, .06, 0, .55, s * (HD - .03), 0xc8a680, .7, false); B('wood', .06, 1.1, HD * 2, s * (HW - .03), .55, 0, 0xc8a680, .7, false); B('wood', HW * 2, .09, .14, 0, 1.13, s * (HD - .06), 0x9c7c58, .7, false); B('wood', .14, .09, HD * 2, s * (HW - .06), 1.13, 0, 0x9c7c58, .7, false); }
  // pointed roof with beams
  for (const s of [-1, 1]) { const L = Math.hypot(HD + .4, 2.2), a = Math.atan2(2.2, HD + .4), g = new THREE.BoxGeometry(HW * 2 + 1, .12, L); g.rotateX(s * a).translate(0, H + 1.1, s * (HD + .4) / 2); put('boards', g, 0xb09070, .4); solid(0, H + 1.2, s * (HD + .4) / 2, HW, 1.1, HD / 2, 'wood'); }
  for (let i = -2; i <= 2; i++) { const x = i * 5.2; put('wood', box(.26, .3, HD * 2, x, H - .1, 0), 0x9c7c58, .8); put('wood', box(.2, 2.1, .2, x, H + 1, 0), 0x9c7c58, .8); for (const s of [-1, 1]) { put('wood', new THREE.BoxGeometry(.18, .2, 5.4).rotateX(s * .42).translate(x, H + .95, s * 2.5), 0xa08260, .8); B('wood', .3, H, .3, x, H / 2, s * (HD - .16), 0x9c7c58, .8); } }
  for (const s of [-1, 1]) put('brick', new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([s * HW, H, -HD, s * HW, H, HD, s * HW, H + 2.2, 0], 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, .5, 1], 2)).setAttribute('normal', new THREE.Float32BufferAttribute([-s, 0, 0, -s, 0, 0, -s, 0, 0], 3)), 0xa89a90, .42);
  // lamps
  for (const [x, z] of lamps) { put('rust', new THREE.CylinderGeometry(.02, .02, 1.3, 6).translate(x, H - .85, z), 0x3a3a34); put('rust', new THREE.CylinderGeometry(.1, .44, .3, 18, 1, true).translate(x, H - 1.55, z), 0x5c6b4c); }
  // a rug, crates, barrels, sandbag sofas and a round table with a map of the world
  put('cloth', box(8, .02, 4.6, 0, .012, 1.2), 0x7d2f28, .5); put('cloth', box(7.3, .024, 3.9, 0, .013, 1.2), 0xa88f5e, .5); put('cloth', box(6.9, .028, 3.5, 0, .014, 1.2), 0x7d2f28, .5);
  for (const [x, z, s, y] of [[-11.3, -7.2, 1.1, 0], [-10.1, -7.4, .9, 0], [-11.1, -7.2, .8, 1.1], [11.5, 7.3, 1.1, 0], [10.4, 7.5, .85, 0]]) B('boards', s, s, s, x, y + s / 2, z, 0xb08a58, .6);
  for (const [x, z] of [[-11.8, 7.7], [-11.1, 7.8], [11.7, -7.7]]) { put('rust', new THREE.CylinderGeometry(.34, .34, .95, 16).translate(x, .48, z), 0x7f9068, .6); solid(x, .48, z, .32, .48, .32, 'metal'); }
  const bag = (x, y, z, yaw) => put('cloth', new THREE.SphereGeometry(.32, 9, 6).scale(1, .4, .6).rotateY(yaw).translate(x, y, z), 0xa39470, 1.6);
  for (const s of [-1, 1]) { for (let q = 0; q < 2; q++) for (let i = 0; i < 5; i++) bag(-1.2 + i * .58 + (q % 2) * .2 + s * 0, .13 + q * .22, 7.45 * 1, 0); }
  solid(0, .24, 7.45, 1.6, .24, .25, 'dirt');
  put('wood', new THREE.CylinderGeometry(1.1, 1.1, .07, 28).translate(-3.9, .72, 3.6), 0x8a6a48, .7); put('wood', new THREE.CylinderGeometry(.13, .3, .7, 12).translate(-3.9, .35, 3.6), 0x9c7c58, .7); solid(-3.9, .38, 3.6, .9, .38, .9, 'wood');
  for (const [a, r] of [[0, 1.5], [2.1, 1.5], [4.2, 1.5]]) { const x = -3.9 + Math.cos(a) * r, z = 3.6 + Math.sin(a) * r; put('wood', new THREE.CylinderGeometry(.24, .2, .42, 14).translate(x, .21, z), 0x7c5f42, .8); solid(x, .21, z, .2, .21, .2, 'wood'); }
  // bananas on the table
  for (let i = 0; i < 6; i++) { const c = []; for (let j = 0; j <= 8; j++) { const t = j / 8 - .5; c.push(new THREE.Vector3(t * .3, .79 + t * t * .35, 0)); } put('dark2', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 10, .026, 7).rotateY(-.5 + i * .2).translate(-3.75, 0, 3.4 + i * .035), 0xe8bf2c, 1); }
  // the stage where your ape stands
  put('wood', new THREE.CylinderGeometry(1.15, 1.25, .3, 30).translate(SPOT.stage[0] - X, .15, SPOT.stage[1]), 0x8a6a48, .7); put('rust', new THREE.TorusGeometry(1.17, .035, 8, 40).rotateX(PI / 2).translate(SPOT.stage[0] - X, .3, SPOT.stage[1]), 0xb99a4a); solid(SPOT.stage[0] - X, .15, SPOT.stage[1], .95, .15, .95, 'wood');
  mats = { ...mats, dark2: new THREE.MeshLambertMaterial({ vertexColors: true }) }; b.build(G, mats); G.position.x = X; G.traverse(m => { m.castShadow = m.receiveShadow = false; });
  // paint the lamp light into the colors
  for (const m of G.children) { const p = m.geometry.attributes.position, c = m.geometry.attributes.color, n = m.geometry.attributes.normal; for (let i = 0; i < p.count; i++) { let s = 1.5; for (const [lx, lz] of lamps) { const dx = lx - p.getX(i), dy = H - 1.6 - p.getY(i), dz = lz - p.getZ(i), d = Math.hypot(dx, dy, dz) + .3; s += Math.max(.12, (dx * n.getX(i) + dy * n.getY(i) + dz * n.getZ(i)) / d) * 15 / (2.2 + d * d) * (dy > -.1 ? 1 : .35); } s = Math.min(5, s); c.setXYZ(i, c.getX(i) * s * 1.06, c.getY(i) * s, c.getZ(i) * s * .9); } }
  const glow = new THREE.MeshBasicMaterial({ color: 0xffe2a8, toneMapped: false, fog: false }); for (const [x, z] of lamps) { const m = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 8), glow); m.position.set(x, H - 1.6, z); G.add(m); }
  const sign = (w, h, x, y, z, yaw, draw) => { const c = canvas(1024, Math.round(1024 * h / w)), g = c.getContext('2d'), t = toTex(c, true, false), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, fog: false })); m.position.set(x, y, z); m.rotation.y = yaw; G.add(m); const go = () => { draw(g, c.width, c.height); t.needsUpdate = true; }; go(); document.fonts?.ready.then(go); return { m, go }; };
  const text = (g, t, x, y, size, col, w, font = '"Saira Stencil One", Impact, sans-serif') => { g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${font}`; g.fillText(t, x, y, w); }, plate = (g, w, h) => { g.fillStyle = '#23271b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e9b44c'; g.lineWidth = 10; g.strokeRect(9, 9, w - 18, h - 18); };
  sign(9, .95, 0, H - .62, SPOT.wall + .02, 0, (g, w, h) => { plate(g, w, h); text(g, 'PICK YOUR MAP', w / 2, h / 2 + 4, 74, '#ffd36a', w - 60); });
  sign(8, 1.1, 0, 3.4, HD - .32, PI, (g, w, h) => { plate(g, w, h); text(g, 'FIGHT OF THE GORILLAS', w / 2, h / 2 + 5, 82, '#ffd36a', w - 60); });
  sign(2.6, .42, SPOT.stage[0] - X + 2.4, 2.9, SPOT.stage[1], -PI / 2, (g, w, h) => { plate(g, w, h); text(g, 'YOUR APE', w / 2, h / 2 + 5, 100, '#ffd36a', w - 60); });
  // the map wall
  const keys = Object.keys(maps).filter(k => !maps[k].hidden), boards = [], N = Math.max(3, keys.length), bw = Math.min(5.1, 21 / N - .7), bh = bw * .72;
  for (let i = 0; i < N; i++) { const k = keys[i], x = (i - (N - 1) / 2) * (bw + .7), y = .62 + bh / 2, B0 = { key: k, x: X + x, y, z: SPOT.wall, w: bw, h: bh, hot: 0 }; const S = sign(bw, bh, x, y, SPOT.wall + .03, 0, (g, w, h) => { plate(g, w, h); const pic = k ? pics[k] : soonPic; g.drawImage(pic, 22, 22, w - 44, (w - 44) * .5); g.fillStyle = B0.hot ? '#e9b44c' : '#4c5338'; g.fillRect(22, h - 104, w - 44, 80); text(g, k ? maps[k].name : 'Coming soon', w / 2, h - 158, 62, '#f4ecd8', w - 70); text(g, k ? B0.hot ? B0.xr ? 'Squeeze your grip to go!' : 'Press E to go!' : 'Walk up to me' : 'A new map', w / 2, h - 62, 50, B0.hot ? '#1f2216' : '#f4ecd8', w - 80, '600 50px Saira, Arial'); }); B0.redraw = S.go; boards.push(B0);
    const fr = new THREE.Mesh(box(bw + .24, bh + .24, .1), mats.wood); fr.position.set(x, y, SPOT.wall - .04); G.add(fr); { const a = fr.geometry, c = new Float32Array(a.attributes.position.count * 3).fill(.55); a.setAttribute('color', new THREE.BufferAttribute(c, 3)); } }
  G.visible = false;
  return { G, boards, redraw() { for (const q of boards) q.redraw(); },
    // which board are you at? hands: a hand close to it. head and look: standing in front of it and facing it.
    at(head, dir, hands) { let best = null; for (const q of boards) { if (!q.key) continue; let on = false; for (const h of hands) if (Math.abs(h.x - q.x) < q.w / 2 && Math.abs(h.y - q.y) < q.h / 2 + .2 && h.z - q.z < .6) on = true; if (!hands.length && dir.z < -.2) { const t = (q.z - head.z) / dir.z, x = head.x + dir.x * t; if (t < 5.5 && Math.abs(x - q.x) < q.w / 2 + .1) on = true; } if (hands.length && !on && head.z - q.z < 1.9 && Math.abs(head.x - q.x) < q.w / 2) on = true; if (on) best = q; } for (const q of boards) { const h = q === best ? 1 : 0; if (h !== q.hot || (h && q.xr !== !!hands.length)) { q.hot = h; q.xr = !!hands.length; q.redraw(); } } return best; } };
}
