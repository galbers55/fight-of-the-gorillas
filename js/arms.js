// How your hands push you around in the headset: run, jump and climb with your arms.
// The way it works follows GorillaLocomotion by Another Axiom, the code they share for Gorilla Tag, written again for this game:
// a hand that hits something stays on that spot and your body moves instead. Only pushing INTO something counts. The moment a hand goes away from it, it is free,
// and you fly on with the speed your arms gave you in the last moment.
// GorillaLocomotion is under the MIT License, Copyright (c) 2021 Another-Axiom: "Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
// documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included
// in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
// OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE."
import * as THREE from 'three';
const V = () => new THREE.Vector3(), a = V(), b = V(), d = V(), end = V(), was = V();
// feel(point, extra) says what a hand touches there ({x, y, z, mat}) or null.
export function makeArms(C, feel) {
  // c = one hand. now = where your real hand is. Gives the push for your body in out, or false when this hand is free.
  function reach(c, now, dt, out) {
    const on = !!c.anchor, from = on ? c.anchor : (c.tip ||= V().copy(now)); if (!on && from.distanceTo(now) > 1.5) from.copy(now);
    // Climbing: a hand on a wall may drift a few centimetres away while you pull yourself along it. Pull it away from the wall, or stop moving, and it is free.
    if (on && c.side) { d.subVectors(now, from); const L = d.length(), o = d.dot(c.side); c.out = Math.max(0, c.out + o); c.still = L < .25 * dt ? c.still + dt : 0; if (o > 0 && c.out < C.armWall && o < .5 * L && c.still < .25) { c.off = 0; c.fresh = false; out.subVectors(from, now); return true; } }
    end.copy(now); end.y -= Math.min(.006, 2 * C.gravity * dt * dt) * C.armGrip; const keep = on ? C.armHold : 0; d.subVectors(end, from); const n = clampN(d.length()); let inn = !!feel(from, 0), hit = null; was.copy(from);
    for (let i = 1; i <= n; i++) { a.copy(from).addScaledVector(d, i / n); const t = feel(a, i === n ? keep : 0); if (!t) { inn = false; was.copy(a); continue; } if (inn) continue; hit = t; break; }
    if (!hit && inn) { const t = feel(end, keep); if (on) hit = t; else if (t && t.y > end.y && t.y - end.y < .25) { hit = t; was.set(end.x, t.y, end.z); } } // the thing itself moved against your hand
    if (!hit) { c.anchor = null; c.off = (c.off || 0) + dt; (c.tip ||= V()).copy(now); return false; }
    if (!on) { b.copy(was); if (!feel(b, 0)) for (let k = 0; k < 5; k++) { was.addVectors(a, b).multiplyScalar(.5); if (feel(was, 0)) a.copy(was); else b.copy(was); } c.anchor = V().copy(b); c.hit = hit; c.fresh = (c.off ?? 1) > .07; } else c.fresh = false;
    c.off = 0; if (c.fresh || (!on && hit)) { c.out = c.still = 0; c.side = sideOf(c.anchor); } out.subVectors(c.anchor, now); return true; }
  // which way a wall faces (null = you are on top of something, not at its side)
  function sideOf(q) { a.copy(q); a.y -= .05; if (feel(a, 0)) { let n = 0; for (let i = 0; i < 4; i++) { a.set(q.x + [.1, -.1, 0, 0][i], q.y - .05, q.z + [0, 0, .1, -.1][i]); if (feel(a, 0)) n++; } if (n > 2) return null; } const s = V(); for (let i = 0; i < 8; i++) { const x = Math.cos(i * .7854), z = Math.sin(i * .7854); a.set(q.x + x * .07, q.y, q.z + z * .07); if (feel(a, 0)) { s.x -= x; s.z -= z; } } return s.lengthSq() > .5 ? s.normalize() : null; }
  // After your body moved: a hand can't stay far behind you. It slips along, and lets go when it is really stuck.
  function settle(c, now, both) { if (!c.anchor) return; const q = c.anchor; if (c.glide) { a.set(now.x, Math.max(now.y, q.y - .05), now.z); const t = feel(a, 0); if (t && t.y > a.y) a.y = t.y + .0005; q.copy(a); return; } d.subVectors(now, q); let L = d.length(); if (L < 1e-4) return; let s = both ? L * C.armSlide : 0; if (L > C.armSlip) s = Math.max(s, L - C.armSlip);
    if (s > 0) { a.copy(q).addScaledVector(d, s / L); let t = feel(a, 0); if (t && t.y > a.y && t.y - a.y < .3) { a.y = t.y + .0005; t = feel(a, 0); } if (!t) q.copy(a); }
    L = q.distanceTo(now); if (L > C.armLetGo && (!feel(now, 0) || L > C.armLetGo * 2)) { c.anchor = null; (c.tip ||= V()).copy(now); } }
  // What a hand on the ground does while you fly along. 1 = it rests: you slow down softly. 2 = it swings back, but slower than you already fly: you keep your speed, and a good swing adds some.
  // 3 = it just landed and still moves forward: nothing. 0 = it grips: your body moves exactly with your hand, also when you push forward to brake.
  // S = the numbers for no sliding (null = a little sliding): a hand that rests or barely moves always grips.
  const glides = (c, v, dt, S) => { c.age = c.fresh ? 0 : (c.age || 0) + dt; const sp = Math.hypot(v.x, v.z); if (c.side || sp < C.armGlideFrom || !c.hv) return c.glide = 0; if (c.hv.length() < (S ? S.swing : C.armGrab)) return c.glide = S ? 0 : 1; c.back = -(c.hv.x * v.x + c.hv.z * v.z) / sp; const lo = S ? S.swing : .2; return c.glide = c.back > lo && c.back < sp ? 2 : c.back <= lo && c.age < (S ? S.land : C.armLand) ? 3 : 0; };
  return { reach, settle, glides }; }
const clampN = L => Math.max(1, Math.min(40, Math.ceil(L / .03)));
