// Be the Monster: what stays of a caught ape until the round is over (two halves and a puddle of orange cheese, on purpose like a cartoon), and the blue ghosts.
import * as THREE from 'three';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import { pushOut } from './world.js';
import { duckling } from './finish.js';
import { apeShape, cheeseCap, CHEESE } from './cheese.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), CUT = .55, MAX = 30;

function half(team, top) { // one half of an ape: every triangle on its side of the cut, and a slice of cheese over the open end
  const g = apeShape(team, true), P = g.attributes.position, W = g.attributes.who, keep = []; for (let i = 0; i < P.count; i += 3) { const y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, arm = W.getY(i) > .5; if ((y > CUT || arm) === top) keep.push(i, i + 1, i + 2); }
  const take = (A, n) => { const o = new Float32Array(keep.length * n); keep.forEach((k, j) => { for (let q = 0; q < n; q++) o[j * n + q] = A.array[k * A.itemSize + q]; }); return new THREE.BufferAttribute(o, n); }, G = new THREE.BufferGeometry(); G.setAttribute('position', take(P, 3)); G.setAttribute('normal', take(g.attributes.normal, 3)); G.setAttribute('color', take(g.attributes.color, 3)); G.setAttribute('who', take(W, 1));
  const c = cheeseCap(.19, .16, top ? 3 : 7).toNonIndexed(); if (top) c.scale(1, -1, -1); c.translate(0, CUT, 0); c.setAttribute('who', new THREE.BufferAttribute(new Float32Array(c.attributes.position.count).fill(1), 1)); c.deleteAttribute('uv'); return mergeGeometries([G, c]).translate(0, top ? -.78 : -.28, 0);
}
function puddle() { const pos = [0, .03, 0], idx = [], col = [CHEESE.b.r, CHEESE.b.g, CHEESE.b.b], n = 48; for (let j = 1; j <= 3; j++) for (let i = 0; i < n; i++) { const a = i / n * 6.2832, r = j / 3 * (.52 + .09 * Math.sin(a * 3 + 1) + .035 * Math.sin(a * 7 + 2)), c = CHEESE.b.clone().lerp(CHEESE.a, j / 3); pos.push(Math.cos(a) * r, j === 3 ? .004 : .034 - j * .006, Math.sin(a) * r); col.push(c.r, c.g, c.b); } for (let i = 0; i < n; i++) { idx.push(0, 1 + (i + 1) % n, 1 + i); for (let j = 0; j < 2; j++) { const a = 1 + j * n + i, b = 1 + j * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }

export function makeLeftovers(scene, floor, ctx = {}) {
  let sets = null, pool = null, tiny = null; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = V(1, 1, 1), c = new THREE.Color();
  const build = () => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float who;attribute vec3 iFur;').replace('#include <color_vertex>', '#include <color_vertex>\nif(who<.5)vColor.rgb=iFur*(.75+.4*abs(sin(position.x*71.+position.y*93.+position.z*57.)));'); }; m.customProgramCacheKey = () => 'left-ape';
    const mk = (g, mat) => { const o = new THREE.InstancedMesh(g, mat, MAX); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; scene.add(o); return o; };
    sets = [0, 1].map(t => [0, 1, 2].map(top => { const g = top === 2 ? apeShape(t, true).clone() : half(t, !!top); if (top === 2) g.setAttribute('who', new THREE.BufferAttribute(Float32Array.from({ length: g.attributes.position.count }, (_, i) => g.attributes.who.getX(i)), 1)); g.setAttribute('iFur', new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3)); return mk(g, m); })); pool = mk(puddle(), new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x8a7440, shininess: 46, emissive: 0x3a2500 })); };
  // every piece is a body you can pick up: it hangs from your hand like a wet towel, flies when you throw it and lies down again
  let list = []; const R = .15, F0 = V(), d0 = V(), d1 = V(), t1 = V(), qt = new THREE.Quaternion(), UP = V(0, 1, 0);
  const show = b => { t1.set(0, b.mid, 0).applyQuaternion(b.q); M.compose(F0.copy(b.p).sub(t1), b.q, one); b.o.setMatrixAt(b.i, M); b.o.instanceMatrix.needsUpdate = true; };
  const put = (o, x, y, z, rx, ry, rz, fur, id, mid = 0) => { if (o.count >= MAX) return; q.setFromEuler(e.set(rx, ry, rz, 'YXZ')); if (fur) { o.geometry.attributes.iFur.setXYZ(o.count, fur.r, fur.g, fur.b); o.geometry.attributes.iFur.needsUpdate = true; const b = { o, i: o.count, id, mid, p: V(0, mid, 0).applyQuaternion(q).add(F0.set(x, y, z)), q: q.clone(), v: V(), spin: V(), pin: null, far: null, mine: false, still: 9 }; list.push(b); show(b); } else { M.compose(V(x, y, z), q, one); o.setMatrixAt(o.count, M); o.instanceMatrix.needsUpdate = true; } o.count++; };
  const turnTo = (b, from, to) => b.q.premultiply(qt.setFromUnitVectors(from, to)).normalize();
  function move(b, dt) {
    if (b.far) { const k = 1 - Math.exp(-dt * 14); b.p.lerp(b.far.p, k); b.q.slerp(b.far.q, k); show(b); if ((b.far.t -= dt) < 0) { b.far = null; b.still = 0; b.v.set(0, 0, 0); b.spin.set(0, 0, 0); } return; }
    if (b.still > 1.2 && !b.pin) { b.mine = false; return; } const n = Math.max(1, Math.ceil(dt / .014)), h = dt / n; for (let j = 0; j < n; j++) { F0.copy(b.p); b.v.y -= 9.8 * h; if (b.pin) { b.v.multiplyScalar(Math.exp(-2.2 * h)); d0.subVectors(b.p, b.pin.was).normalize(); b.p.addScaledVector(b.v, h); d1.subVectors(b.p, b.pin.p); if (d1.lengthSq() < 1e-6) d1.set(0, -1, 0); d1.normalize(); b.p.copy(b.pin.p).addScaledVector(d1, b.pin.L); } else b.p.addScaledVector(b.v, h);
      const f = floor(b.p.x, b.p.z, b.p.y + .1) + R; let down = false; if (b.p.y < f) { b.p.y = Math.min(f, b.p.y + .2); down = true; } pushOut(b.p, b.p.y - R - .3, .16, .6, true);
      if (b.pin) { d1.subVectors(b.p, b.pin.p).normalize(); turnTo(b, d0, d1); b.pin.was.copy(b.pin.p); b.v.subVectors(b.p, F0).divideScalar(h).clampLength(0, 12); b.still = 0; continue; }
      const sp = b.spin.length(); if (sp > .01) b.q.premultiply(qt.setFromAxisAngle(t1.copy(b.spin).divideScalar(sp), sp * h)).normalize();
      if (Math.abs(b.p.x - F0.x - b.v.x * h) + Math.abs(b.p.z - F0.z - b.v.z * h) > .002) { b.v.x *= .3; b.v.z *= .3; } // a wall
      if (down) { if (b.v.y < -2.2) ctx.thud?.(b.p); b.v.y = b.v.y < -3 ? -b.v.y * .22 : 0; const k = Math.exp(-6 * h); b.v.x *= k; b.v.z *= k; b.spin.multiplyScalar(Math.exp(-7 * h)); d0.copy(UP).applyQuaternion(b.q); d1.copy(d0).setY(0); if (d1.lengthSq() < .02) d1.set(1, 0, 0); d1.normalize(); t1.copy(d0).lerp(d1, Math.min(1, h * 7)).normalize(); turnTo(b, d0, t1); } }
    b.still = !b.pin && b.v.lengthSq() < .02 ? b.still + dt : 0; show(b); }
  return { get n() { return sets ? pool.count + sets[0][2].count + sets[1][2].count : 0; }, get list() { return list; }, get moving() { return list.filter(b => b.mine); },
    tick(dt) { for (const b of list) move(b, dt); },
    near(p, reach = .24) { let w = null, bd = reach; for (const b of list) { d0.copy(UP).applyQuaternion(b.q); const t = Math.max(-.3, Math.min(.3, t1.subVectors(p, b.p).dot(d0))), d = t1.addScaledVector(d0, -t).length() - .17; if (d < bd) { bd = d; w = b; } } return w && { lo: w }; },
    // shaped like the grips of carry.js, so that a hand can hold either kind of body
    grab(hit, pos, quat) { const b = hit.lo; if (b.pin) b.pin.c.ph.pins.length = 0; const pin = { lo: b, arm: -1, p: pos.clone(), q: quat.clone(), was: pos.clone(), fl: V(), off: 0, L: Math.min(.55, Math.max(.16, pos.distanceTo(b.p))) }; pin.c = { ph: { pins: [pin] } }; b.pin = pin; b.far = null; b.mine = b.fresh = true; b.still = 0; return pin; },
    release(pin, v) { const b = pin.lo; if (b.pin !== pin) return; b.pin = null; b.still = 0; if (v) { b.v.lerp(v, .95).clampLength(0, 11); b.spin.set(b.v.z, (Math.random() - .5) * 3, -b.v.x).multiplyScalar(.9); } },
    // my friend moves it
    remote(id, p, q, grab) { const b = list.find(b => b.id === id); if (!b) return; if (b.pin) { if (!grab) return; b.pin.c.ph.pins.length = 0; b.pin = null; } b.mine = false; b.far = { p, q: new THREE.Quaternion(q.x, q.y, q.z, q.w), t: .6 }; },
    add(p, team, fur, style = 'cheese', id = list.length + 500) { if (!sets) build(); const w = id * 2.399 % 6.283, F = new THREE.Color().set(fur ?? (team ? 0x9a4f1e : 0x3b3836)), y = floor(p.x, p.z, p.y + .4);
      if (style !== 'cheese') { put(sets[team][2], p.x, y + .15, p.z, -1.45, w, 0, F, id * 3, .55); if (style === 'ducks') { if (!tiny) { tiny = new THREE.InstancedMesh(duckling(), new THREE.MeshLambertMaterial({ vertexColors: true }), MAX * 4); tiny.count = 0; tiny.frustumCulled = false; scene.add(tiny); } for (let i = 0; i < 4 && tiny.count < MAX * 4; i++) { const a = i * 1.6 + w, x = p.x + Math.cos(a) * (.5 + i * .1), z = p.z + Math.sin(a) * (.5 + i * .1); M.compose(V(x, y + .04, z), q.setFromEuler(e.set(0, a * 3, 0)), V(.1, .1, .1)); tiny.setMatrixAt(tiny.count++, M); } tiny.instanceMatrix.needsUpdate = true; } return; }
      const y0 = p.y + .4, sx = Math.cos(w), sz = Math.sin(w), T = { x: p.x + sx * .36, z: p.z + sz * .36 }, B = { x: p.x - sx * .34, z: p.z - sz * .34 }, near = (a, b) => Math.abs(a - b) < .5 ? a : b; put(pool, p.x, y + .012 + pool.count * .0008, p.z, 0, w, 0); put(sets[team][1], T.x, near(floor(T.x, T.z, y0), y) + .15, T.z, 1.45, w + 1.3, 0, F, id * 3 + 1); put(sets[team][0], B.x, near(floor(B.x, B.z, y0), y) + .16, B.z, -1.4, w - 1.2, 0, F, id * 3 + 2); },
    clear() { for (const b of list) if (b.pin) b.pin.c.ph.pins.length = 0; list = []; if (sets) for (const o of [...sets.flat(), pool, ...(tiny ? [tiny] : [])]) o.count = 0; } };
}

// a caught player walks around as a see-through blue ape until the round ends. Only ghosts see ghosts.
export function makeGhost(scene) {
  const mat = new THREE.MeshLambertMaterial({ color: 0x4f9dff, emissive: 0x16407e, transparent: true, opacity: .42, depthWrite: true }); let pal = null, t = 0, seen = 0; const to = V(), was = new Map(); let blue = false;
  return { mat, get pal() { return pal; },
    at(x, y, z, yaw) { to.set(x, y, z); to.yaw = yaw; seen = .8; if (!pal) { pal = new THREE.Mesh(apeShape(0, true), mat); pal.frustumCulled = false; pal.visible = false; pal.renderOrder = 4; scene.add(pal); pal.position.copy(to); } },
    // your own hands turn blue too
    hands(on, list) { if (on === blue) return; blue = on; for (const g of list) g.traverse(o => { if (!o.isMesh) return; if (on) { was.set(o, o.material); o.material = mat; } else if (was.has(o)) { o.material = was.get(o); was.delete(o); } }); },
    tick(dt, me) { t += dt; seen -= dt; if (!pal) return; pal.visible = me && seen > 0; if (!pal.visible) return; const far = pal.position.distanceTo(to) > 6, k = far ? 1 : 1 - Math.exp(-dt * 12); pal.position.x += (to.x - pal.position.x) * k; pal.position.z += (to.z - pal.position.z) * k; pal.position.y += (to.y + .12 + .05 * Math.sin(t * 2) - pal.position.y) * k; pal.rotation.y = to.yaw; } };
}
