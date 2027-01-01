// Picking up fallen apes: grab one anywhere, or by an arm, then drag, carry, drop or throw it.
// A held body is a stick (hips to neck) that swings from your hand; the head and arms hang loose from it.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { clamp } from './util.js';
import { groundH, floorH, pushOut, inBoat } from './world.js';
import { deep } from './places.js';
import { standH } from './shape.js';
import { audio } from './audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), HIP = .1, NECK = .8, R = .29, REACH = .2, ARM = .63;
export function makeCarry({ bodies, men, S, spring, lay, fx }) {
  const inv = new THREE.Matrix4(), lp = V(), a = V(), b = V(), c3 = V(), X = V(), Y = V(), Z = V(), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), qi = new THREE.Quaternion(), O = V(), sh = V(), g = V(), one = V(1, 1, 1);
  const floorAt = (x, z, y) => inBoat(x, z) ? .26 : Math.max(deep(x) ? -99 : -.3, standH(x, z, y));
  const segT = (p, s, e) => { c3.copy(e).sub(s); return clamp(a.copy(p).sub(s).dot(c3) / (c3.lengthSq() || 1), 0, 1); };
  // which body, and which part of it, is this hand touching?
  function near(p) {
    let best = null, bd = REACH;
    for (const set of bodies) for (const c of set.list) {
      const e = c.mx.elements; if (Math.abs(e[12] - p.x) > 1.7 || Math.abs(e[13] - p.y) > 1.7 || Math.abs(e[14] - p.z) > 1.7) continue;
      const k = Math.hypot(e[4], e[5], e[6]); lp.copy(p).applyMatrix4(inv.copy(c.mx).invert());
      const y = clamp(lp.y, .15, 1), d = (Math.hypot(lp.x, lp.y - y, lp.z) - .27) * k; if (d < bd) { bd = d; const o = Math.hypot(lp.x, lp.z), f = o > .2 ? .2 / o : 1; best = { c, arm: -1, u: (y - HIP) / (NECK - HIP), ox: lp.x * f, oz: lp.z * f }; }
      c.arms.forEach((A, i) => { const s = V(A.s * .21, .68, 0), m = V().copy(A.up.p).normalize().multiplyScalar(.33).add(s), f = V().copy(A.lo.p).normalize().multiplyScalar(.32).add(m); for (const [p0, p1] of [[s, m], [m, f]]) { const t = segT(lp, p0, p1), d = (b.copy(p0).lerp(p1, t).distanceTo(lp) - .07) * k - .03; if (d < bd) { bd = d; best = { c, arm: i }; } } });
    }
    return best;
  }
  function wake(c) { // turn a lying body into a swinging one
    for (const m of men) if (m.body === c) m.body = null;
    const e = c.mx.elements, set = bodies.find(s => s.list.includes(c)); if (set) { set.list.splice(set.list.indexOf(c), 1); set.list.push(c); }
    if (!c.ph) { const P = y => V(0, y, 0).applyMatrix4(c.mx); c.ph = { N: P(NECK), H: P(HIP), vN: V(), vH: V(), F: V(-e[8], -e[9], -e[10]).normalize(), pins: [], sc: V(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])), k: S * (set === bodies[1] ? .94 : 1), acc: V(), wv: 0, still: 0, air: 0 }; }
    c.ph.still = 0; c.t = CONFIG.bodySeconds; return c.ph;
  }
  function grab(hit, pos, quat) { const ph = wake(hit.c), pin = { ...hit, p: pos.clone(), q: quat.clone(), off: 0, fl: ph.F.clone().applyQuaternion(quat.clone().invert()) }; ph.pins.push(pin); ph.mine = ph.fresh = true; ph.far = null; const c = hit.c; c.turn = (Math.random() < .5 ? -1 : 1) * (.6 + Math.random() * .6); for (const A of c.arms) { A.a = Math.random() * 2.3 - 1.1; A.b = clamp(A.a + Math.random() * 3 - 1.5, -1.3, 1.4); } return pin; }
  function release(pin, v) { const ph = pin.c.ph; if (!ph) return; ph.pins = ph.pins.filter(x => x !== pin); ph.still = 0; if (ph.pins.length) return; for (const u of [ph.vN, ph.vH]) { if (v) u.lerp(v, .95); u.clampLength(0, 10); } pin.c.t = CONFIG.bodySeconds; }
  function frame(ph) { Y.copy(ph.N).sub(ph.H).normalize(); Z.copy(ph.F).addScaledVector(Y, -ph.F.dot(Y)); if (Z.lengthSq() < 1e-4) Z.set(Y.y, -Y.x, .01).addScaledVector(Y, -(Y.y * Y.x - Y.x * Y.y + .01 * Y.z)); ph.F.copy(Z.normalize()); Z.negate(); X.crossVectors(Y, Z); }
  function solve(ph, h) {
    const L = (NECK - HIP) * ph.k, r = R * ph.k, oN = ph.oN ||= V(), oH = ph.oH ||= V(); oN.copy(ph.N); oH.copy(ph.H); ph.hit = 0;
    for (const [p, v] of [[ph.N, ph.vN], [ph.H, ph.vH]]) { v.y -= 9.8 * h; v.multiplyScalar(Math.exp(-(ph.pins.length ? 1.6 : .15) * h)); p.addScaledVector(v, h); }
    for (let i = 0; i < 7; i++) {
      a.copy(ph.N).sub(ph.H); const d = a.length() || 1e-4; a.multiplyScalar((d - L) / d / 2); ph.N.sub(a); ph.H.add(a); frame(ph);
      for (const n of ph.pins) { const arm = n.arm >= 0, u = arm ? (.68 - HIP) / (NECK - HIP) : n.u, w = u * u + (1 - u) * (1 - u); a.copy(ph.H).lerp(ph.N, u).addScaledVector(X, (arm ? (n.arm ? .24 : -.24) : n.ox) * ph.k); if (!arm) a.addScaledVector(Z, n.oz * ph.k); b.copy(n.p).sub(a); const e = b.length(); if (arm) { const max = ARM * ph.k; if (e <= max) { n.off = 0; continue; } b.multiplyScalar((e - max) / e); n.off = e - max; } else n.off = e; ph.N.addScaledVector(b, u / w); ph.H.addScaledVector(b, (1 - u) / w); }
      for (const [p, o] of [[ph.N, oN], [ph.H, oH]]) { let f = floorAt(p.x, p.z, p.y - r); if (f + r - p.y > .5 && floorAt(o.x, o.z, o.y - r) + r - o.y < .3) { p.x = o.x; p.z = o.z; f = floorAt(p.x, p.z, p.y - r); } /* a trench side: stay on this side until lifted over it */ if (p.y < f + r) { p.y = f + r; ph.hit |= p === ph.N ? 1 : 2; } if (!inBoat(p.x, p.z)) pushOut(p, p.y - r - .3, .2, .3 + 2 * r); }
    }
    for (const [p, o, v, bit] of [[ph.N, oN, ph.vN, 1], [ph.H, oH, ph.vH, 2]]) { v.copy(p).sub(o).divideScalar(h).clampLength(0, 14); if (ph.hit & bit) { const s = Math.exp(-7 * h); v.x *= s; v.z *= s; v.y = Math.min(v.y, .6); } }
  }
  // my friend moves this body
  function remote(id, N, H, F, grab) { for (const set of bodies) for (const c of set.list) if (c.id === id) { if (c.ph?.pins.length) { if (!grab) return; c.ph.pins = []; } const ph = c.ph || wake(c); ph.mine = false; ph.far = { N, H, F, t: .6 }; return; } }
  const moving = () => { const L = []; for (const set of bodies) for (const c of set.list) if (c.ph?.mine) L.push(c); return L; };
  function update(dt) {
    for (const set of bodies) for (const c of set.list) { const ph = c.ph; if (!ph) continue; if (ph.pins.length) c.t = CONFIG.bodySeconds; const v0 = O.copy(ph.vN).add(ph.vH).multiplyScalar(.5).clone(), fall = Math.min(ph.vN.y, ph.vH.y);
      for (const n of ph.pins) { a.copy(n.fl).applyQuaternion(n.q); ph.F.lerp(a, Math.min(1, dt * 8 / ph.pins.length)); } if (ph.hit === 3) { frame(ph); ph.F.lerp(a.set(0, ph.F.y < 0 ? -1 : 1, 0), Math.min(1, dt * 6)); } ph.F.normalize();
      const steps = Math.max(1, Math.ceil(dt / .012)); let hit = 0; for (let i = 0; i < steps; i++) { solve(ph, dt / steps); hit |= ph.hit; } if (ph.far) { const k = 1 - Math.exp(-dt * 14); ph.N.copy(ph.oN.lerp(ph.far.N, k)); ph.H.copy(ph.oH.lerp(ph.far.H, k)); ph.F.lerp(ph.far.F, k).normalize(); ph.vN.set(0, 0, 0); ph.vH.set(0, 0, 0); ph.still = 0; if ((ph.far.t -= dt) < 0) ph.far = null; }
      if (!hit) ph.air += dt; else { if (ph.air > .12 && fall < -2) { audio.impact(ph.H, 'dirt'); ph.wv -= 3; if (ph.H.y > .1) fx.impact(a.copy(ph.H).setY(ph.H.y - R * ph.k), 'dirt'); } ph.air = 0; }
      const dv = a.copy(ph.vN).add(ph.vH).multiplyScalar(.5).sub(v0); ph.acc.lerp(b.copy(dv).divideScalar(dt).clampLength(0, 30), Math.min(1, dt * 14)); frame(ph); mt.makeBasis(X, Y, Z); q.setFromRotationMatrix(mt); qi.copy(q).invert();
      ph.wv += (-c.wob * 210 - ph.wv * 5.5) * dt - clamp(dv.dot(Y), -2, 2) * .5; c.wob = clamp(c.wob + ph.wv * dt, -.34, .34); ph.sc.lerp(a.copy(one).multiplyScalar(ph.k), Math.min(1, dt * 6)); O.copy(ph.H).addScaledVector(Y, -HIP * ph.k); c.mx.compose(O, q, ph.sc);
      const flat = ph.hit === 3 && Math.abs(Y.y) < .8, held = i => ph.pins.find(n => n.arm === i);
      if (flat) lay(c, ph.F.y < 0, O, q, qi, (x, z) => floorAt(x, z, O.y));
      else { g.set(0, -9.8, 0).sub(ph.acc).applyQuaternion(qi).normalize(); c.head.to.set(clamp(g.z * 1.2 - (g.y < -.5 ? .5 : 0), -1, 1.3), c.turn * .4, clamp(-g.x, -.8, .8)); for (const A of c.arms) { A.up.to.copy(g).addScaledVector(X.set(A.s, 0, 0), .16 + Math.max(0, -g.x * A.s) * .8).normalize(); A.lo.to.copy(g).addScaledVector(X.set(0, 0, -1), .25).normalize(); } }
      c.arms.forEach((A, i) => { const n = held(i); if (!n) return; sh.set(A.s * .21, .68, 0).applyMatrix4(c.mx); a.copy(n.p).sub(sh).applyQuaternion(qi).divideScalar(ph.k); const d = clamp(a.length(), .12, .645), U = .33, W = .32; a.normalize(); const co = clamp((U * U + d * d - W * W) / (2 * U * d), -1, 1), si = Math.sqrt(1 - co * co); b.set(A.s, -.6, .2).addScaledVector(a, -b.dot(a)).normalize(); A.up.p.copy(a).multiplyScalar(co).addScaledVector(b, si); A.lo.p.copy(a).multiplyScalar(d).addScaledVector(A.up.p, -U).normalize(); A.up.to.copy(A.up.p); A.lo.to.copy(A.lo.p); A.up.v.set(0, 0, 0); A.lo.v.set(0, 0, 0); });
      for (let i = 0; i < 2; i++) { const h = dt / 2; spring(c.head, h, flat ? 130 : 60, flat ? 9 : 5); for (const A of c.arms) { spring(A.up, h, flat ? 170 : 75, flat ? 14 : 6); spring(A.lo, h, flat ? 130 : 50, flat ? 11 : 4.5); } }
      a.copy(ph.N).add(ph.H).multiplyScalar(.5); c.x = a.x; c.z = a.z; c.y = floorAt(a.x, a.z, a.y - R * ph.k);
      if (ph.pins.length || !hit || !ph.rest || ph.rest.distanceToSquared(a) > .0036) { ph.still = 0; (ph.rest ||= V()).copy(a); } else if ((ph.still += dt) > 1.6) { c.ph = null; c.wob = 0; } }
  }
  return { near, grab, release, update, remote, moving };
}
