// Makes walls, planks and steel look used: mud splashed up from the ground, rain streaks, dark patches, moss, and plaster that falls off the stones.
import * as THREE from 'three';

const V = `#include <common>
attribute float gy;varying vec3 vA;varying vec2 vB;`;
const P = `#include <project_vertex>
vec4 aq=vec4(transformed,1.);vec3 an=objectNormal;
#ifdef USE_INSTANCING
aq=instanceMatrix*aq;an=mat3(instanceMatrix)*an;
#endif
aq=modelMatrix*aq;vA=aq.xyz;vB=vec2(gy>500.?aq.y-(gy-1000.):9.,abs((mat3(modelMatrix)*an).y));`;
// k: mud = how much ground dirt, rain = streaks, blot = big light and dark patches, moss, peel = plaster with this wall under it
export function age(m, T, k = {}) {
  const f = n => (n || 0).toFixed(3), { mud = .6, rain = .3, blot = .35, moss = 0, peel, mudCol = [.115, .088, .058], key = '' } = k;
  m.onBeforeCompile = s => { s.uniforms.aT = { value: T.stain }; if (peel) s.uniforms.pT = { value: peel };
    s.vertexShader = s.vertexShader.replace('#include <common>', V).replace('#include <project_vertex>', P);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vA;varying vec2 vB;uniform sampler2D aT;' + (peel ? 'uniform sampler2D pT;' : '')).replace('#include <color_fragment>', `#include <color_fragment>
      float al=vA.x*.83+vA.z*.91,up=smoothstep(.75,.45,vB.y);vec2 au=mix(vA.xz,vec2(al,vA.y),up);
      float a1=(texture2D(aT,au*.29).b-.5)*2.4,a2=(texture2D(aT,au*.071+.37).r-.5)*2.4,a3=(texture2D(aT,vec2(al*.21,vA.y*.13)).g-.5)*2.4;
      ${peel ? `float pe=smoothstep(.3,.36,a2*.95+a1*.2+.35*smoothstep(1.2,.0,vB.x));float rim=smoothstep(.12,.3,a2*.95+a1*.2+.35*smoothstep(1.2,.0,vB.x))*(1.-pe);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.3*rim),texture2D(pT,vMapUv).rgb*vec3(.98,.9,.78),pe);` : ''}
      diffuseColor.rgb*=clamp(1.+a2*${f(blot)}+a1*${f(blot * .4)},.45,1.5);
      diffuseColor.rgb*=1.-${f(rain * .62)}*up*smoothstep(.02,.6,a3+a2*.35);
      ${moss ? `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.1,.042)*(1.+a1),${f(moss)}*smoothstep(.15,.7,a1*.6+a2*.7+.5*smoothstep(1.6,.1,vB.x)+.35*(1.-up)));` : ''}
      float mu=${f(mud)}*smoothstep(.95,.02,vB.x-a1*.35-max(a3,0.)*.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${mudCol.map(f)})*(1.+a1*.7),mu);
      diffuseColor.rgb*=1.-.35*smoothstep(.22,.0,vB.x);`);
  }; m.customProgramCacheKey = () => 'age' + JSON.stringify([mud, rain, blot, moss, !!peel, mudCol, key]); return m;
}
export function ageAll(T, mats) { const c = (n, k) => age(mats[n].clone(), T, k); mats.aged = {
  brick: c('brick', { mud: .62, rain: .38, blot: .34, moss: .25 }), fieldstone: c('fieldstone', { mud: .6, rain: .34, blot: .3, moss: .4 }), plaster: c('plaster', { mud: .6, rain: .42, blot: .22, peel: T.fieldstone }), concrete: c('concrete', { mud: .6, rain: .45, blot: .34, moss: .3 }),
  wood: c('wood', { mud: .5, rain: .25, blot: .3 }), boards: c('boards', { mud: .5, rain: .25, blot: .3 }), paint: c('paint', { mud: .62, rain: .3, blot: .16 }), rust: c('rust', { mud: .35, rain: .2, blot: .25 }) }; return mats; }
// how high the ground is under every point, so the mud starts at the ground
export function groundMark(g, groundAt) { const p = g.attributes.position, a = new Float32Array(p.count), seen = new Map(); for (let i = 0; i < p.count; i++) { const x = Math.round(p.getX(i) * 2) / 2, z = Math.round(p.getZ(i) * 2) / 2, k = x * 4096 + z; let y = seen.get(k); if (y === undefined) seen.set(k, y = groundAt(x, z)); a[i] = y + 1000; } g.setAttribute('gy', new THREE.BufferAttribute(a, 1)); }
// rocks: the stone picture from three sides, so nothing gets stretched, darker underneath and dusty on top
export function rocky(m, T, k = 1.4, dust = [.5, .42, .3], much = .35) { m.map = null; m.normalMap = null;
  m.onBeforeCompile = s => { s.uniforms.rT = { value: T.concrete }; s.uniforms.aT = { value: T.stain }; const D = dust.map(v => v.toFixed(3));
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;varying vec3 vRn;varying float vUp;').replace('#include <project_vertex>', `#include <project_vertex>
      float rs=1.;vec3 ru=objectNormal;
      #ifdef USE_INSTANCING
      rs=length(instanceMatrix[0].xyz);ru=mat3(instanceMatrix)*ru/rs;
      vR=position*rs+instanceMatrix[3].xyz*.37;
      #else
      vR=position;
      #endif
      vRn=objectNormal;vUp=normalize(ru).y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;varying vec3 vRn;varying float vUp;uniform sampler2D rT;uniform sampler2D aT;').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 rw=pow(abs(normalize(vRn)),vec3(5.));rw/=rw.x+rw.y+rw.z;vec3 rc=texture2D(rT,vR.zy*${k.toFixed(2)}).rgb*rw.x+texture2D(rT,vR.xz*${k.toFixed(2)}).rgb*rw.y+texture2D(rT,vR.xy*${k.toFixed(2)}).rgb*rw.z;
      float rb=texture2D(aT,vR.xz*.55+vR.y*.4).b*rw.y+texture2D(aT,vec2(vR.x+vR.z,vR.y)*.55).b*(1.-rw.y);rc*=.45+1.1*rb;diffuseColor.rgb*=rc;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${D})*(.7+.6*rb),${much.toFixed(2)}*smoothstep(.25,.85,vUp+rb*.5-.25));diffuseColor.rgb*=.62+.38*smoothstep(-.7,.4,vUp);`); }; m.customProgramCacheKey = () => 'rocky' + k + dust + much; return m; }
