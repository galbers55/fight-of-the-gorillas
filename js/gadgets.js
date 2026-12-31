// The RC car and the drone: throw one out of your hand and a moment later YOU are it. It blows up when it runs into something.
// Numbers (speed, battery, boom) are under rc and drone in config.js.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function makeGadgets(ctx) {
  const { game, player, C, scene, guns, fx, audio, army } = ctx, a = V(), b = V(), want = V(), side = V(), up = V(0, 1, 0), m1 = new THREE.Matrix4(), fw = V(), rt = V(); const mine = {}, theirs = {};
  const copy = (set, k) => { if (!set[k]) { const u = guns[k].userData; guns[k].userData = {}; const g = set[k] = guns[k].clone(); guns[k].userData = u; const all = [], got = []; guns[k].traverse(o => all.push(o)); g.traverse(o => got.push(o)); g.userData.turn = u.turn.map(t => got[all.indexOf(t)]); g.userData.on = u.spinOn; g.visible = false; g.position.set(0, 0, 0); g.quaternion.identity(); g.scale.setScalar(1); scene.add(g); } return set[k]; };
  const spin = (g, s) => { for (const t of g.userData.turn) t.rotation[g.userData.on] -= s; };
  // the car stands on the slope it drives over
  const place = (g, p, yaw, tilt, roll, n) => { g.position.copy(p); g.quaternion.setFromEuler(new THREE.Euler(tilt, yaw, roll, 'YXZ')); if (n) { fw.set(-Math.sin(yaw), 0, -Math.cos(yaw)); fw.addScaledVector(n, -fw.dot(n)).normalize(); rt.crossVectors(fw, n).normalize(); g.quaternion.setFromRotationMatrix(m1.makeBasis(rt, n, a.copy(fw).negate())); } };
  let far = null;
  const F = {
    // throw it: p = where your hand is, v = how fast you threw it
    launch(kind, p, v, body) { const S = C.guns[kind], g = copy(mine, kind); player.fly = { kind, S, g, p: p.clone(), v: v.clone(), yaw: Math.atan2(-v.x, -v.z), t: 0, go: false, tilt: 0, roll: 0, n: V(0, 1, 0), left: S.battery, body }; g.visible = true; audio.click(700, 0, .6); place(g, p, player.fly.yaw, 0, 0); },
    // inp: view = where you look, x/y = sideways and forward, up. Gives back 'boom' when it hit something.
    update(dt, inp) { const f = player.fly, S = f.S, car = f.kind === 'rc', p = f.p, v = f.v; f.t += dt; const inSea = !car && ctx.placeAt(p.x).dive && p.y < 0; // Atlantis: the drone dives too
      if (!f.go) { v.y -= C.gravity * dt * (car ? 1 : inSea ? .06 : .55); if (inSea) v.multiplyScalar(Math.exp(-dt * 2)); b.copy(p).addScaledVector(v, dt); const h = ctx.hitStep(p, b, false), fl = ctx.ground(b.x, b.z, p.y) + (car ? 0 : .35); if (h && h.mat !== 'dirt') { v.x *= -.2; v.z *= -.2; } else { p.x = b.x; p.z = b.z; } p.y = Math.max(b.y, fl); spin(f.g, dt * 20); place(f.g, p, f.yaw, 0, 0); if (f.t > .45 || (p.y <= fl + .001 && f.t > .15)) { f.go = true; f.t = 0; if (!car) v.y = Math.max(v.y, 1); return 'go'; } return ''; }
      f.left -= dt; const d = inp.view; want.set(d.x, car ? 0 : d.y, d.z); if (car) want.normalize(); side.set(-d.z, 0, d.x).normalize(); want.multiplyScalar(inp.y).addScaledVector(side, inp.x); if (!car) want.y += inp.up; const n = want.length(); if (n > 1) want.divideScalar(n); want.multiplyScalar(S.fly * (inSea ? .75 : 1)); const k = Math.min(1, dt * (car ? 3.5 : 3));
      v.x += (want.x - v.x) * k; v.z += (want.z - v.z) * k; if (car) v.y -= C.gravity * dt; else v.y += (want.y - v.y) * k; const sp = Math.hypot(v.x, v.z), P = ctx.placeAt(p.x);
      b.copy(p).addScaledVector(v, dt); b.x = Math.min(P.x1 - 2, Math.max(P.x0 + 2, b.x)); b.z = Math.min(P.z1 - 2, Math.max(P.z0 + 2, b.z)); b.y = Math.min(b.y, 60); let boom = false; const lift = car ? .11 : 0, A = a.copy(p); A.y += lift; b.y += lift; const L = Math.hypot(b.x - A.x, b.y - A.y, b.z - A.z), young = f.t < .3;
      if (L > 1e-5) { const h = ctx.hitStep(A, b, false), foe = army.hitMine(A, b), q = ctx.carHit(A, b); if (foe || q) boom = true; else if (h && !(car && h.mat === 'dirt') && !young) boom = car ? sp > 2 : true; else if (h && !(car && h.mat === 'dirt')) { b.copy(A); v.multiplyScalar(-.2); } }
      if (!boom) for (const m of army.foes) if (!m.dead && Math.hypot(m.p.x - b.x, m.p.z - b.z) < .55 && b.y > m.p.y - .2 && b.y < m.p.y + 1.35) { boom = true; break; } b.y -= lift;
      const fl = ctx.ground(b.x, b.z, p.y + .05), wet = !(ctx.placeAt(b.x).dive && !car) && ctx.placeAt(b.x).wet(b.x, b.z);
      if (car) { const was = ctx.ground(p.x, p.z, p.y + .05), rise = fl - was, run = Math.hypot(b.x - p.x, b.z - p.z); if (rise > .12 && rise > run * 1.6) { if (sp > 2 && !young) boom = true; else { b.x = p.x; b.z = p.z; } } else if (b.y <= fl + .02) { if (v.y < -9 && !young) boom = true; b.y = fl; v.y = Math.max(0, Math.min(3, rise / dt)); if (v.y > 0 && rise < .02) v.y = 0; } if (wet && fl < -.18) boom = true;
        const e = .16, hx = ctx.ground(b.x + e, b.z, b.y + .1) - ctx.ground(b.x - e, b.z, b.y + .1), hz = ctx.ground(b.x, b.z + e, b.y + .1) - ctx.ground(b.x, b.z - e, b.y + .1); if (Math.abs(hx) < .5 && Math.abs(hz) < .5) f.n.lerp(rt.set(-hx, e * 2, -hz).normalize(), Math.min(1, dt * 12)).normalize(); }
      else if (b.y < Math.max(fl, wet ? 0 : -99) + .06) { if (young) { b.y = fl + .07; v.y = 1; } else boom = true; }
      if (!car && ctx.placeAt(b.x).dive) { if ((b.y < 0) !== (p.y < 0)) { audio.splash(); for (let i = 0; i < 10; i++) fx.puff(b.x, .05, b.z, (Math.random() - .5) * 3, 1 + Math.random() * 2, (Math.random() - .5) * 3, .1, .5, .8, .85, .92, .94, .6, 5); } if (b.y < -.2) F.bubbles(b, dt); }
      p.copy(b); if (sp > .4) { const y = Math.atan2(-v.x, -v.z), q = Math.atan2(Math.sin(y - f.yaw), Math.cos(y - f.yaw)); f.yaw += q * Math.min(1, dt * 9); }
      const fwd = -(v.x * Math.sin(f.yaw) + v.z * Math.cos(f.yaw)); f.tilt += ((car ? 0 : -fwd * .028) - f.tilt) * Math.min(1, dt * 6); spin(f.g, car ? -sp * dt * 14 : dt * 55); place(f.g, p, f.yaw, f.tilt, 0, car ? f.n : null);
      if (car && sp > 3 && Math.random() < dt * 14) fx.puff(p.x, p.y + .05, p.z, 0, .3, 0, .08, .5, .7, .5, .42, .3, .3); audio.engine(car ? 'car' : inSea ? 'tank' : 'heli', .35 + sp / S.fly * .65); return boom || f.left <= 0 ? 'boom' : ''; },
    bubbles(p, dt) { if (Math.random() < dt * 22) fx.puff(p.x + (Math.random() - .5) * .4, p.y, p.z + (Math.random() - .5) * .4, 0, .7, 0, .03, .09, 1.1, .75, .92, .95, .5); },
    // where your eyes are: just above and behind the front, so you see what you are
    eye(out) { const f = player.fly, c = f.kind === 'rc' ? [.27, .1] : [.2, .12]; return out.set(f.p.x + Math.sin(f.yaw) * c[1], f.p.y + c[0], f.p.z + Math.cos(f.yaw) * c[1]); },
    end() { const f = player.fly; if (!f) return null; f.g.visible = false; player.fly = null; audio.engine(null); return f; },
    // what your friend is flying: kind 0 = nothing
    friend(kind, p, yaw, tilt) { if (far) far.g.visible = false; if (!kind) { far = null; return; } const g = copy(theirs, kind); if (!far || far.kind !== kind) { far = { kind, g, p: p.clone() }; g.position.copy(p); } far.g.visible = true; far.p.copy(p); far.yaw = yaw; far.tilt = tilt; },
    tick(dt) { if (!far) return; far.g.position.lerp(far.p, Math.min(1, dt * 14)); spin(far.g, dt * 50); place(far.g, far.g.position, far.yaw, far.tilt, 0); if (far.kind === 'drone' && far.g.position.y < -.2 && ctx.placeAt(far.p.x).dive) F.bubbles(far.g.position, dt); } };
  return F;
}
