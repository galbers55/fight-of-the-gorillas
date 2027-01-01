// The real-life look: film colors, sun glow in the haze, a camera that gets used to bright and dark, and real grass and small stones around you.
import * as THREE from 'three';
import { SUN, GLOW_GLSL } from './world.js';
import { standH } from './shape.js';

// every surface goes through this: less candy color, deeper shadows, cool dark parts and warm bright parts, like a small body camera
const Ch = THREE.ShaderChunk, put = (k, a, b) => { if (!Ch[k].includes(a)) throw new Error('look: ' + k); Ch[k] = Ch[k].replace(a, b); };
{ const k = 'tonemapping_pars_fragment', i = Ch[k].indexOf('vec3 ACESFilmicToneMapping'), j = Ch[k].indexOf('return saturate( color );', i); if (i < 0 || j < 0) throw new Error('look: tone');
  Ch[k] = Ch[k].slice(0, j) + `color=saturate(color);float gl=dot(color,vec3(.2126,.7152,.0722));color=mix(vec3(gl),color,.93);vec3 gs=sqrt(max(color,vec3(0.)));gs=mix(gs,gs*gs*(3.-2.*gs),.34);color=gs*gs*mix(vec3(.9,1.,1.05),vec3(1.04,1.,.94),smoothstep(0.,.55,gl));` + Ch[k].slice(j); }
// haze: brighter and warmer when you look toward the sun, and thicker low above the ground
put('fog_pars_vertex', 'varying float vFogDepth;', 'varying float vFogDepth;varying vec3 vFogDir;');
put('fog_vertex', 'vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;vFogDir=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;');
put('fog_pars_fragment', 'varying float vFogDepth;', 'varying float vFogDepth;varying vec3 vFogDir;' + GLOW_GLSL);
// mist that lies low over the ground, only in the eerie mood (that is when the fog is between .008 and .0185 thick)
put('fog_fragment', 'mix( gl_FragColor.rgb, fogColor, fogFactor )', 'mix( gl_FragColor.rgb, sunHaze(fogColor,normalize(vFogDir))*(1.+mist*.9), max(fogFactor,mist) )');
put('fog_fragment', '#ifdef USE_FOG', `#ifdef USE_FOG
  float mist=0.;
  #ifdef FOG_EXP2
  if(fogDensity>.008&&fogDensity<.0185){vec2 q=(cameraPosition.xz+vFogDir.xz)*.11;mist=(.5+.25*sin(q.x+1.7*sin(q.y*.7))+.2*sin(q.y*1.3+1.5*sin(q.x*.6+2.)))*smoothstep(-.35,-1.7,vFogDir.y)*smoothstep(3.,20.,vFogDepth)*.75;}
  #endif`);

const hash = (i, j) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// Grass and stones only where you are: a square of 48 x 48 little fields that moves along with you.
export function makeNear(scene, groundH, splatAt, allowed) {
  const N = 48, CELL = .5, ids = new Float64Array(N * N).fill(NaN), time = { value: 0 }, eye = { value: new THREE.Vector3() };
  const mk = (geo, color, sway) => { const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]); const at = new THREE.InstancedBufferAttribute(new Float32Array(N * N * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('at', at); g.instanceCount = 0; const all = new Float32Array(N * N * 4);
    const m = new THREE.MeshLambertMaterial({ color, vertexColors: true, side: sway ? THREE.DoubleSide : THREE.FrontSide }); m.onBeforeCompile = s => { s.uniforms.wT = time; s.uniforms.eye = eye; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 at;uniform float wT;uniform vec3 eye;').replace('#include <color_vertex>', '#include <color_vertex>\nfloat hu=fract(at.w*7.13);vColor.rgb*=mix(vec3(.72,.8,.7),vec3(1.25,1.12,.85),hu);').replace('#include <begin_vertex>', `float an=at.w*40.,ca=cos(an),sa=sin(an),sz=abs(at.w)*smoothstep(10.4,7.4,distance(at.xz,eye.xz));vec3 transformed=position*sz;transformed.xz=vec2(ca*transformed.x+sa*transformed.z,-sa*transformed.x+ca*transformed.z);${sway ? 'float wd=position.y*position.y*sz*(sin(wT*1.7+at.x*.8+at.z*.5)*.9+sin(wT*4.1+at.x*3.)*.3);transformed.x+=wd;transformed.z+=wd*.5;' : ''}transformed+=at.xyz;`);
      if (sway) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }; m.customProgramCacheKey = () => 'near' + sway;
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = true; scene.add(mesh); return { mesh, set(k, x, y, z, w) { all[k * 4] = x; all[k * 4 + 1] = y; all[k * 4 + 2] = z; all[k * 4 + 3] = w; }, pack(p) { let c = 0; for (let k = 0; k < N * N; k++) { const q = k * 4; if (!all[q + 3] || (all[q] - p.x) ** 2 + (all[q + 2] - p.z) ** 2 > 110) continue; at.setXYZW(c++, all[q], all[q + 1], all[q + 2], all[q + 3]); } g.instanceCount = c; at.needsUpdate = true; } }; };
  const blades = () => { const p = [], n = [], c = [], ix = []; for (let b = 0; b < 8; b++) { const a = b * 2.4, r = .05 + .15 * hash(b, 5), x = Math.cos(a) * r, z = Math.sin(a) * r, h = .2 + .2 * hash(b, 9), w = .008, lx = Math.cos(a * 1.7) * h * .35, lz = Math.sin(a * 1.7) * h * .35, dx = Math.cos(a + 1) * w, dz = Math.sin(a + 1) * w, k = p.length / 3; p.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + lx * .4 - dx * .7, h * .6, z + lz * .4 - dz * .7, x + lx * .4 + dx * .7, h * .6, z + lz * .4 + dz * .7, x + lx, h, z + lz); for (let i = 0; i < 5; i++) { n.push(lx * .8, 1, lz * .8); const s = [.35, .35, .8, .8, 1.15][i]; c.push(.2 * s, .235 * s, .075 * s); } ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g; };
  const stone = () => { const g = new THREE.IcosahedronGeometry(.05, 1), P = g.attributes.position, c = []; for (let i = 0; i < P.count; i++) { { const k = .8 + .35 * Math.sin(P.getX(i) * 90 + 1) * Math.sin(P.getZ(i) * 80 + 2); P.setXYZ(i, P.getX(i) * 1.25 * k, P.getY(i) * .55 * k + .008, P.getZ(i) * .9 * k); }; c.push(.3, .275, .24); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
  const grass = mk(blades(), 0xffffff, 1), stones = mk(stone(), 0xffffff, 0); let scan = 0;
  return { grass, stones, update(dt, p) { time.value += dt; eye.value.copy(p); const ok = allowed(p); grass.mesh.visible = stones.mesh.visible = ok; if (!ok) return; const ci = Math.floor(p.x / CELL) - N / 2, cj = Math.floor(p.z / CELL) - N / 2; let left = 90, dirty = false;
    for (let q = 0; q < N * N && left; q++) { const k = scan; scan = (scan + 1) % (N * N); const a = k % N, b = k / N | 0, i = ci + ((a - ci) % N + N) % N, j = cj + ((b - cj) % N + N) % N, id = i * 65536 + j; if (ids[k] === id) continue; ids[k] = id; left--; dirty = true;
      const h1 = hash(i, j), h2 = hash(j + 71, i), x = (i + h1) * CELL, z = (j + h2) * CELL, y = groundH(x, z), [gr, di, wet] = splatAt(x, z, y), h3 = hash(i + 9, j + 33); let g = 0, s = 0; if (y > .08 && wet > -.1 && standH(x, z, y + .3) < y + .04) { if (gr > .35 && h3 < gr * 1.1) g = .55 + h1 * .75; else if (h3 > .8 && wet < .7) s = .25 + h2 * h2 * 1.5; }
      grass.set(k, x, y - .015, z, g); stones.set(k, x, y, z, s); }
    if (dirty) { grass.pack(p); stones.pack(p); } } };
}
// The camera gets used to the light: darker when you look into the sun or the sky, brighter when you look at the ground.
export const gloom = { k: 0 }; // the scarecrow's lantern: 0 = normal light, 1 = pitch dark
export function makeEye(renderer, base) { const d = new THREE.Vector3(); let e = base; return { update(dt, camera, on, inside, night = 0) { camera.getWorldDirection(d); const s = Math.max(0, d.dot(SUN)), to = !on ? base : inside ? base * 1.3 : base * (1.1 - Math.max(-.12, Math.min(.3, d.y * .45)) - s * s * s * .2); e += (to * (inside ? 1 : 1 + night * .75) - e) * Math.min(1, dt * 1.8); renderer.toneMappingExposure = e * (1 - .9 * gloom.k); } }; }
