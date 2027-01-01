// Your friend's real head and hands. The other headset sends where they are; here one ape is drawn with two arms that really reach there: shoulder, elbow, wrist, fingers.
// Only for real players in a headset. Computer apes, and friends who play on a computer, keep the normal way of moving.
import * as THREE from 'three';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import { clamp, smooth } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), DOWN = V(0, -1, 0), OLD = .7; // OLD: seconds without news until the normal way of moving takes over
const r3 = v => Math.round(v * 1000) / 1000, eu = new THREE.Euler(0, 0, 0, 'YXZ');

// ---------- what gets sent: head (up and down, tilt), then for each hand its place, its turn, and how far it is closed ----------
export function packHands(ctrl, camQ, held) {
  eu.setFromQuaternion(camQ, 'YXZ'); const out = [r3(eu.x), r3(eu.z)];
  for (const s of ['left', 'right']) { const c = ctrl.find(c => c.src?.handedness === s); if (!c) return null; const p = c.anchor || c.pos, q = c.q; out.push(r3(p.x), r3(p.y), r3(p.z), r3(q.x), r3(q.y), r3(q.z), r3(q.w), held(c, 1) ? 1 : held(c, 0) ? .6 : .15); }
  return out; }
// what came in: checked number by number, never trusted. m = the ape of my friend
export function takeHands(m, l, now) {
  if (!Array.isArray(l) || l.length !== 18 || !l.every(Number.isFinite)) return; const H = m.live ||= { at: 0, head: [0, 0], to: [0, 0], hand: [0, 1].map(() => ({ p: V(), q: Q(), to: V(), turn: Q(), curl: 0, close: 0 })) }, fresh = now - H.at > OLD;
  H.to = [clamp(l[0], -1.5, 1.5), clamp(l[1], -1, 1)]; H.hand.forEach((h, i) => { const o = 2 + i * 8; h.to.set(clamp(l[o], -3000, 9000), clamp(l[o + 1], -50, 270), clamp(l[o + 2], -400, 400)); h.turn.set(l[o + 3], l[o + 4], l[o + 5], l[o + 6]); if (h.turn.lengthSq() < .5) h.turn.identity(); h.turn.normalize(); h.close = clamp(l[o + 7], 0, 1); if (fresh || h.p.distanceTo(h.to) > 6) { h.p.copy(h.to); h.q.copy(h.turn); } }); H.at = now; }
// glide to the newest place (dt 0 = only look). Gives the live pose, or null when there is none
export function liveHands(m, dt, now) { const H = m?.live; if (!H || now - H.at > OLD) return null; if (dt > 0) { const k = 1 - Math.exp(-dt * 20); for (const h of H.hand) { h.p.lerp(h.to, k); h.q.slerp(h.turn, k); h.curl += (h.close - h.curl) * k; } for (let i = 0; i < 2; i++) H.head[i] += (H.to[i] - H.head[i]) * k; } return H.hand.some(h => h.p.distanceTo(m.p) > 6) ? null : H; }

// ---------- the ape itself ----------
const E = V(.085, -.32, -.02), W = V(-.065, -.305, -.04), PALM = V(0, .035, .045); // from the shoulder to the elbow, and from the elbow to the wrist, when the arm hangs down
export function makePal(scene, apeParts, makeMat, sets, SHO) {
  const U = { uU: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uW: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uH: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uL: { value: [V(1, 1, 0), V(1, 1, 0)] } };
  const COLS = ['iFur', 'iHelm', 'iArmor'], kits = []; let mat = null;
  function kit(t) { if (kits[t]) return kits[t]; if (!mat) { mat = makeMat(true); const old = mat.onBeforeCompile; mat.onBeforeCompile = s => { old(s); Object.assign(s.uniforms, U); const a = s.vertexShader, i = a.indexOf('bool R=part>4.5;'), j = a.indexOf('}', a.indexOf('swing(p-e,dirOf(A.zw));', i)); if (i < 0 || j < 0) return; s.vertexShader = (a.slice(0, i) + `return arm(p,w);` + a.slice(j)).replace('transformed=pose(transformed,1.);', 'transformed=pose(transformed,1.);if(kind>1.1&&kind<1.3&&iFur.w>399.)transformed=vec3(0.);').replace('attribute vec4 iArmL;attribute vec4 iArmR;', `uniform vec4 uU[2];uniform vec4 uW[2];uniform vec4 uH[2];uniform vec3 uL[2];
      vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
      vec3 arm(vec3 p,float w){int i=part>4.5?1:0;float sd=i==1?1.:-1.;vec3 L=uL[i],sh=vec3(sd*${SHO.toFixed(3)},.68,0.)*w,e=vec3(sd*${E.x},${E.y},${E.z}),wr=vec3(sd*${W.x},${W.y},${W.z});
        vec3 u=p;u.y*=position.y<0.?mix(1.,L.x,w):1.;u=sh+qr(uU[i],u);float bend=smoothstep(-.2,-.44,position.y);if(bend<=0.)return u;
        vec3 o=position-e,h=o-wr,q=p-e*w;float k=max(smoothstep(.02,-.012,h.y),smoothstep(-.06,-.09,h.z)),c=L.z*2.2*smoothstep(-.09,-.2,h.z);
        vec3 el=sh+qr(uU[i],vec3(e.x,e.y*L.x,e.z))*w,a=q;a.y*=mix(1.,L.y,w);
        vec3 g=q-wr*w,pv=vec3(0.,-.035,-.1)*w;g-=pv;g.yz=vec2(cos(c)*g.y+sin(c)*g.z,-sin(c)*g.y+cos(c)*g.z);g+=pv;
        vec3 wp=el+qr(uW[i],vec3(wr.x,wr.y*L.y,wr.z))*w;return mix(u,mix(el+qr(uW[i],a),wp+qr(uH[i],g),k),bend);}`); }; mat.customProgramCacheKey = () => 'ape-live'; }
    const P = apeParts(t, false, true), shift = (g, f) => { const a = g.attributes.part.array; for (let i = 0; i < a.length; i++) a[i] = f(a[i]); return g; }, side = q => { const g = P.arm.clone(), sd = q ? 1 : -1, A = g.attributes; for (const a of [A.position, A.normal]) for (let i = 0; i < a.count; i++) a.setX(i, a.getX(i) * sd); if (!q) { if (g.index) g.index.array.reverse(); else for (const a of Object.values(A)) { const z = a.itemSize, x = a.array; for (let i = 0; i < a.count; i += 3) for (let k = 0; k < z; k++) { const o = x[i * z + k]; x[i * z + k] = x[(i + 2) * z + k]; x[(i + 2) * z + k] = o; } } } return shift(g, v => v + (q ? 5 : 3)); };
    const G = mergeGeometries([P.body, shift(P.bum.applyMatrix4(new THREE.Matrix4().makeTranslation(0, .27, .03)), () => 2), side(0), side(1)]); for (const a of COLS) { const z = a === 'iFur' ? 4 : 3; G.setAttribute(a, new THREE.InstancedBufferAttribute(new Float32Array(z), z)); } G.setAttribute('iHead', new THREE.InstancedBufferAttribute(new Float32Array(4), 4)); const me = new THREE.InstancedMesh(G, mat, 1); me.frustumCulled = false; me.receiveShadow = true; me.visible = false; me.userData.mir = true; scene.add(me); return kits[t] = { me, G }; }
  const M = new THREE.Matrix4(), HM = new THREE.Matrix4(), T = new THREE.Matrix4(), inv = new THREE.Matrix4(), gun = new THREE.Matrix4(), sc = V(), pos = V(), rot = Q(), ri = Q(), a = V(), b = V(), d = V(), e = V(), q = Q(), one = V(), pole = V(), e0 = V(), w0 = V(), fw = V(), up = V(), rt = V();
  return { M, HM, gun, hide() { for (const k of kits) if (k) k.me.visible = false; },
    // base = where the ape stands. left = holds its gun in the left hand
    draw(m, base, H, wob, hasGun, left) { const K = kit(m.team), { me, G } = K, hp = H.head[0], lean = clamp(hp * .3, -.35, .25); for (const k of kits) if (k) k.me.visible = k === K; M.multiplyMatrices(base, T.makeRotationX(lean)); me.setMatrixAt(0, M); me.instanceMatrix.needsUpdate = true;
      for (const c of COLS) { const A = sets[m.team].body.geometry.attributes[c], B = G.attributes[c]; for (let i = 0; i < A.itemSize; i++) B.array[i] = A.array[m.i * A.itemSize + i]; B.needsUpdate = true; } const pitch = clamp(hp - lean, -.95, .9), tilt = clamp(H.head[1], -.7, .7); G.attributes.iHead.setXYZW(0, pitch, 0, tilt, clamp(wob, -.3, .3)); G.attributes.iHead.needsUpdate = true;
      HM.copy(M).multiply(T.makeTranslation(0, .8, 0)).multiply(T.makeRotationX(pitch)).multiply(T.makeRotationZ(tilt)).multiply(T.makeTranslation(0, -.8, 0));
      M.decompose(pos, rot, sc); ri.copy(rot).invert(); inv.copy(M).invert();
      H.hand.forEach((h, i) => { const s = i ? 1 : -1; q.copy(ri).multiply(h.q); fw.copy(PALM).applyQuaternion(q); const hq = Q().copy(q);
        b.copy(h.p).applyMatrix4(inv).add(fw); a.set(s * SHO, .68, 0); d.subVectors(b, a); let D = d.length() || .01; d.divideScalar(D); const L1 = Math.hypot(E.x, E.y, E.z), L2 = Math.hypot(W.x, W.y, W.z), full = (L1 + L2) * .985, k = clamp(D / full, 1, 1.75); D = clamp(D, .16, full * k);
        e0.set(s * E.x, E.y * k, E.z); w0.set(s * W.x, W.y * k, W.z); const l1 = e0.length(), l2 = w0.length(); D = Math.min(D, l1 + l2 - .004); const co = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), si = Math.sqrt(1 - co * co); pole.set(s * .75, -.45, .65).addScaledVector(d, -(s * .75 * d.x - .45 * d.y + .65 * d.z)); if (pole.lengthSq() < 1e-4) pole.set(s, 0, 0); pole.normalize(); e.copy(d).multiplyScalar(co * l1).addScaledVector(pole, si * l1); // the elbow points out, down and back
        q.setFromUnitVectors(e0.normalize(), b.copy(e).normalize()); U.uU.value[i].copy(q); e.multiplyScalar(-1).addScaledVector(d, D); q.setFromUnitVectors(w0.normalize(), e.normalize()); U.uW.value[i].copy(q); U.uH.value[i].copy(hq); U.uL.value[i].set(k, k, h.curl); });
      if (hasGun) { const h = H.hand[left ? 0 : 1]; gun.compose(h.p, h.q, one.setScalar(m.size || 1)); } } }; }
