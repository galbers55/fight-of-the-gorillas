// Be the Monster: what stays of a caught ape until the round is over (two halves and a puddle of orange cheese, on purpose like a cartoon), and the blue ghosts.
import * as THREE from 'three';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import { apeShape, cheeseCap, CHEESE } from './cheese.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), CUT = .55, MAX = 30;

function half(team, top) { // one half of an ape: every triangle on its side of the cut, and a slice of cheese over the open end
  const g = apeShape(team, true), P = g.attributes.position, W = g.attributes.who, keep = []; for (let i = 0; i < P.count; i += 3) { const y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, arm = W.getY(i) > .5; if ((y > CUT || arm) === top) keep.push(i, i + 1, i + 2); }
  const take = (A, n) => { const o = new Float32Array(keep.length * n); keep.forEach((k, j) => { for (let q = 0; q < n; q++) o[j * n + q] = A.array[k * A.itemSize + q]; }); return new THREE.BufferAttribute(o, n); }, G = new THREE.BufferGeometry(); G.setAttribute('position', take(P, 3)); G.setAttribute('normal', take(g.attributes.normal, 3)); G.setAttribute('color', take(g.attributes.color, 3)); G.setAttribute('who', take(W, 1));
  const c = cheeseCap(.19, .16, top ? 3 : 7).toNonIndexed(); if (top) c.scale(1, -1, -1); c.translate(0, CUT, 0); c.setAttribute('who', new THREE.BufferAttribute(new Float32Array(c.attributes.position.count).fill(1), 1)); c.deleteAttribute('uv'); return mergeGeometries([G, c]).translate(0, top ? -.78 : -.28, 0);
}
function puddle() { const pos = [0, .03, 0], idx = [], col = [CHEESE.b.r, CHEESE.b.g, CHEESE.b.b], n = 48; for (let j = 1; j <= 3; j++) for (let i = 0; i < n; i++) { const a = i / n * 6.2832, r = j / 3 * (.52 + .09 * Math.sin(a * 3 + 1) + .035 * Math.sin(a * 7 + 2)), c = CHEESE.b.clone().lerp(CHEESE.a, j / 3); pos.push(Math.cos(a) * r, j === 3 ? .004 : .034 - j * .006, Math.sin(a) * r); col.push(c.r, c.g, c.b); } for (let i = 0; i < n; i++) { idx.push(0, 1 + (i + 1) % n, 1 + i); for (let j = 0; j < 2; j++) { const a = 1 + j * n + i, b = 1 + j * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }

export function makeLeftovers(scene, floor) {
  let sets = null, pool = null; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = V(1, 1, 1), c = new THREE.Color();
  const build = () => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float who;attribute vec3 iFur;').replace('#include <color_vertex>', '#include <color_vertex>\nif(who<.5)vColor.rgb=iFur*(.75+.4*abs(sin(position.x*71.+position.y*93.+position.z*57.)));'); }; m.customProgramCacheKey = () => 'left-ape';
    const mk = (g, mat) => { const o = new THREE.InstancedMesh(g, mat, MAX); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; scene.add(o); return o; };
    sets = [0, 1].map(t => [false, true].map(top => { const g = half(t, top); g.setAttribute('iFur', new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3)); return mk(g, m); })); pool = mk(puddle(), new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x8a7440, shininess: 46, emissive: 0x3a2500 })); };
  const put = (o, x, y, z, rx, ry, rz, fur) => { if (o.count >= MAX) return; M.compose(V(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), one); o.setMatrixAt(o.count, M); if (fur) { o.geometry.attributes.iFur.setXYZ(o.count, fur.r, fur.g, fur.b); o.geometry.attributes.iFur.needsUpdate = true; } o.count++; o.instanceMatrix.needsUpdate = true; };
  return { get n() { return pool ? pool.count : 0; },
    add(p, team, fur) { if (!sets) build(); const y0 = p.y + .4, w = Math.random() * 6.28, sx = Math.cos(w), sz = Math.sin(w), F = c.set(fur ?? (team ? 0x9a4f1e : 0x3b3836)), T = { x: p.x + sx * .36, z: p.z + sz * .36 }, B = { x: p.x - sx * .34, z: p.z - sz * .34 }, near = (a, b) => Math.abs(a - b) < .5 ? a : b, y = floor(p.x, p.z, y0); put(pool, p.x, y + .012 + pool.count * .0008, p.z, 0, w, 0); put(sets[team][1], T.x, near(floor(T.x, T.z, y0), y) + .15, T.z, 1.45, w + 1.3, 0, F); put(sets[team][0], B.x, near(floor(B.x, B.z, y0), y) + .16, B.z, -1.4, w - 1.2, 0, F); },
    clear() { if (sets) for (const o of [...sets.flat(), pool]) o.count = 0; } };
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
