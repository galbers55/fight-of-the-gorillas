// The ping in Be the Monster: every 30 seconds a sound, and for a moment everybody sees the monster in red and the survivors in blue, also through walls. Ghosts are not in it.
import * as THREE from 'three';
import { apeShape } from './cheese.js';
const MAX = 32, UP = new THREE.Vector3(0, 1, 0);
// a strong bright edge and a faint middle. It fades in and out slowly, nothing blinks.
const glow = hex => new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(hex) }, k: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false,
  vertexShader: 'varying vec3 vN;varying vec3 vP;void main(){vec4 p=vec4(position,1.);vec3 n=normal;\n#ifdef USE_INSTANCING\np=instanceMatrix*p;n=mat3(instanceMatrix)*n;\n#endif\np=modelViewMatrix*p;vP=p.xyz;vN=normalMatrix*n;gl_Position=projectionMatrix*p;}',
  fragmentShader: 'uniform vec3 c;uniform float k;varying vec3 vN;varying vec3 vP;void main(){float e=1.-abs(dot(normalize(vN),normalize(vP)));gl_FragColor=vec4(c,k*(.16+.84*smoothstep(.25,.85,e)));\n#include <colorspace_fragment>\n}' });
export function makePing(ctx) { // ctx: scene, game, player, rat, army, net, audio, every, show, say
  const blue = glow(0x2f8bff), red = glow(0xff2a1c), M = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(); let apes = null, body = null, shells = [], n = -1, left = 0, told = 0;
  const off = () => { left = 0; if (apes) apes.visible = false; for (const s of shells) s.visible = false; };
  function dress(G) { for (const s of shells) s.removeFromParent(); shells = []; body = G; const L = []; G.traverse(m => { if (m.isMesh && !m.isInstancedMesh && !(m.material.transparent && m.material.opacity < .6)) L.push(m); }); for (const m of L) { const s = new THREE.Mesh(m.geometry, red); s.renderOrder = 60; s.frustumCulled = false; s.userData.noMir = s.userData.ping = true; m.add(s); shells.push(s); } }
  return { get on() { return left > 0; },
    tick(dt) { const { game, rat, army, player } = ctx; if (!rat.on || game.den?.on) { if (left > 0) off(); n = -1; return; }
      const k = Math.floor(game.time / ctx.every); if (n < 0) n = k; if (k !== n) { n = k; left = ctx.show; ctx.audio.ping(); if (told++ < 2) ctx.say('PING! The monster is red, survivors are blue.', 2.4, true); } if (!(left > 0)) return; if ((left -= dt) <= 0) { off(); return; }
      blue.uniforms.k.value = red.uniforms.k.value = Math.min(1, (ctx.show - left) * 2.5, left * 1.6);
      if (!apes) { apes = new THREE.InstancedMesh(apeShape(0, true), blue, MAX); apes.frustumCulled = false; apes.renderOrder = 59; apes.userData.noMir = true; ctx.scene.add(apes); }
      let c = 0; const put = (o, yaw) => { if (c < MAX) { M.compose(p.copy(o), q.setFromAxisAngle(UP, yaw), one); apes.setMatrixAt(c++, M); } }; for (const m of army.prey) if (!m.dead && !m.ghostly) put(m.p, m.yaw); const man = ctx.net.on ? ctx.net.man : null; if (man && rat.who !== 'friend' && !man.dead && !man.ghostly) put(man.p, man.yaw); apes.count = c; apes.visible = c > 0; apes.instanceMatrix.needsUpdate = true;
      const G = rat.body?.G; if (G && G !== body) dress(G); for (const s of shells) s.visible = !!G && rat.vic?.t !== 'you'; } }; // not while it catches you: you would only see red
}
