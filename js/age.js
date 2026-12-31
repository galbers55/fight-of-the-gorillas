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
// How far every point of a box or a tube is from its edges, so paint and metal can wear off right there. [across, up, half width, half height]
export function edgeOf(src, g) { const n = g.attributes.position.count, A = new Float32Array(n * 4), P = src.parameters, U = src.attributes.uv, I = src.index; if (P && U && I && I.count === n) { const box = src.type === 'BoxGeometry' && n === 36, tube = src.type === 'CylinderGeometry' && P.thetaLength > 6; const F = box ? [[P.depth, P.height], [P.depth, P.height], [P.width, P.depth], [P.width, P.depth], [P.width, P.height], [P.width, P.height]] : null;
    if (box) for (let i = 0; i < n; i++) { const [w, h] = F[i / 6 | 0], k = I.getX(i); A.set([(U.getX(k) - .5) * w, (U.getY(k) - .5) * h, w / 2, h / 2], i * 4); }
    else if (tube) { const m = P.radialSegments * P.heightSegments * 6; for (let i = 0; i < Math.min(m, n); i++) A.set([0, (U.getY(I.getX(i)) - .5) * P.height, 9, P.height / 2], i * 4); } }
  g.setAttribute('edge', new THREE.BufferAttribute(A, 4)); return g; }
const EV = '#include <common>\nattribute vec4 edge;varying vec4 mE;varying vec3 mP;varying vec3 mN;', EB = '#include <begin_vertex>\nmE=edge;mP=position;mN=normal;';
const EF = `#include <common>
varying vec4 mE;varying vec3 mP;varying vec3 mN;uniform sampler2D aT;float mW;
float edgeD(){return mE.z>0.?min(mE.z-abs(mE.x),mE.w-abs(mE.y)):9.;}
vec2 flatUv(){vec3 a=abs(mN);return a.y>max(a.x,a.z)?mP.xz:a.x>a.z?mP.zy:mP.xy;}`;
const wire = (m, T, key, body, more) => { m.onBeforeCompile = s => { s.uniforms.aT = { value: T.stain }; s.vertexShader = s.vertexShader.replace('#include <common>', EV).replace('#include <begin_vertex>', EB); s.fragmentShader = s.fragmentShader.replace('#include <common>', EF).replace('#include <color_fragment>', '#include <color_fragment>\n{' + body + '}'); more?.(s); }; m.customProgramCacheKey = () => key; return m; };
// painted machines: mud, dust, rain streaks, rust, chipped edges, and on aircraft rows of rivets
export function machine(m, T, { mud = 0, seams = 0, rust = .8, chips = 1 } = {}) { const f = v => v.toFixed(3); return wire(m, T, 'machine' + [mud, seams, rust, chips], `
  vec2 q=flatUv();float up=smoothstep(.35,.9,mN.y),sd=1.-smoothstep(.4,.8,abs(mN.y));float a2=(texture2D(aT,q*.17+.13).r-.5)*2.4,a1=(texture2D(aT,q*.83).b-.5)*2.4,st=(texture2D(aT,vec2(q.x*.7,q.y*.21)).g-.5)*2.4;
  diffuseColor.rgb*=1.+a2*.2+a1*.13;diffuseColor.rgb*=1.-.36*sd*smoothstep(.05,.8,st);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.26,.19)*(1.+a1*.3),up*(.2+.16*a2));
  ${seams ? `{vec2 per=vec2(.92,.46),c=abs(fract(q/per)-.5)*per;float w=fwidth(q.x)+fwidth(q.y),near=smoothstep(.07,.012,w);vec2 d=per*.5-c;float ln=(1.-smoothstep(.003,.006+w,min(d.x,d.y)))*near;vec2 rv=abs(fract(q/.075)-.5)*.075;float r1=length(vec2(d.x-.028,rv.y)),r2=length(vec2(d.y-.028,rv.x));float ri=1.-smoothstep(.005,.008+w*.5,min(r1,r2));diffuseColor.rgb*=1.-.5*ln*${f(seams)};diffuseColor.rgb*=1.+(.35*ri-.0)*near*${f(seams)};diffuseColor.rgb*=1.-.12*near*smoothstep(.07,.0,min(d.x,d.y));}` : ''}
  float ru=smoothstep(.62,.8,a2*.6+a1*.75)*${f(rust)};diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.075,.032)*(1.+a1*.5),ru);
  float e=edgeD(),we=smoothstep(.0,.008,.017*(a1*1.6+a2*.8)-e)*${f(chips)};diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.143,.13),we*.8);diffuseColor.rgb*=1.-.22*smoothstep(.09,.0,e)*(1.-we);
  ${mud ? `float lo=smoothstep(1.15,.25,mP.y-a1*.32-max(st,0.)*.22-a2*.2)*${f(mud)};diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.165,.125,.08)*(1.+a1*.45),lo);` : ''}`); }
// gun steel: dark blued metal, scratched, and shiny where hands and holsters rub it
export function gunSteel(m, T) { return wire(m, T, 'gunsteel', `
  vec2 q=flatUv();float a1=(texture2D(aT,q*3.1).b-.5)*2.4,a2=(texture2D(aT,q*1.3+.4).r-.5)*2.4,sc=texture2D(aT,vec2(q.y*9.,q.x*1.6)).g;float lum=max(vColor.r,max(vColor.g,vColor.b));
  float e=edgeD();mW=smoothstep(.0,.0016,.0016+.0034*(a1+a2*.6)-e)*.75+smoothstep(.8,1.,sc)*.22;mW+=smoothstep(.72,1.05,a2+a1*.4)*.18;mW=clamp(mW,0.,1.)*smoothstep(.02,.05,lum);
  diffuseColor.rgb*=vec3(1.62,1.68,1.8)*(1.+a2*.22+a1*.16);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.35,.335),mW);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.07,.04),smoothstep(.75,1.,a1*.7-a2*.7)*.35);`,
  s => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(clamp(roughnessFactor*.9+(texture2D(aT,flatUv()*2.3).r-.5)*.3,.2,1.),.3,mW);'); }); }
// gun wood: oiled walnut with grain along the gun, dents, and dark from sweaty hands
export function gunWood(m, T) { return wire(m, T, 'gunwood', `
  vec3 a=abs(mN);vec2 q=a.y>a.x?mP.xz:vec2(mP.y,mP.z);float gr=texture2D(aT,vec2(q.x*5.5+sin(mP.z*9.)*.12,mP.z*.55)).g,g2=texture2D(aT,vec2(q.x*16.,mP.z*1.3+.3)).g,a1=(texture2D(aT,q*4.).b-.5)*2.4,a2=(texture2D(aT,q*1.7).r-.5)*2.4;
  float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.72)*(.42+.62*gr+.28*g2)*(1.+a2*.16);diffuseColor.rgb*=1.-.45*smoothstep(.72,.95,a1);mW=smoothstep(.75,1.,a2+a1*.35);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.7+.02,mW*.4);`,
  s => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(.42+.35*mW+(texture2D(aT,flatUv()*3.).b-.5)*.5,.25,1.);'); }); }
