// The first guns, built piece by piece. -Z is forward; the origin is the pistol grip.
import * as THREE from 'three';
import { Batch, box, xform, loft, ring } from './world.js';
import { canvas, toTex } from './util.js';
import { gunSteel, gunWood } from './age.js';
import { hand as apeHand } from './sculpt.js';
export const cyl = (r0, r1, len, z, y = 0, n = 18, x = 0) => new THREE.CylinderGeometry(r1, r0, len, n).rotateX(-Math.PI / 2).translate(x, y, z);
export const slab = (pts, w, bevel = .006) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); const r = bevel >= .008 ? w * .36 : bevel, g = new THREE.ExtrudeGeometry(s, { depth: w - r * 2, bevelEnabled: true, bevelSize: r, bevelOffset: bevel - r, bevelThickness: r, bevelSegments: r > bevel ? 4 : 2, steps: 1 }); return g.translate(0, 0, -(w - r * 2) / 2).rotateY(Math.PI / 2); }; // pts are [forward, up]
export function gunMats(T, env) {
  const m = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, envMap: env, envMapIntensity: .9, side: THREE.DoubleSide, ...o });
  return { steel: gunSteel(m({ map: T.paint, normalMap: T.paint_n, normalScale: new THREE.Vector2(.35, .35), roughnessMap: T.concrete, roughness: .72, metalness: .72 }), T), wood: gunWood(m({ map: T.walnut, normalMap: T.wood_n, normalScale: new THREE.Vector2(.3, .3), roughness: .85, metalness: 0 }), T), black: m({ roughness: .7, metalness: .2 }), skin: m({ roughness: .62, metalness: 0 }), glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }), fur: new THREE.MeshLambertMaterial({ map: T.fur, vertexColors: true, side: THREE.DoubleSide }) };
}
export const BLUE = 0x5b5e64, DARK = 0x3a3c40, WORN = 0x8d8f92;
export function makeTommy(mats) {
  const b = new Batch(1), g = new THREE.Group(), y = .085;
  b.add('steel', box(.044, .05, .30, 0, y, -.085), null, 6, BLUE).add('steel', cyl(.022, .022, .30, -.085, y + .025), null, 6, BLUE).add('steel', box(.04, .03, .17, 0, y - .035, -.03), null, 6, BLUE);
  b.add('steel', cyl(.0125, .0115, .30, -.385, y + .012), null, 6, BLUE); for (let i = 0; i < 16; i++) b.add('steel', cyl(.0205 - i * .00025, .0205 - i * .00025, .0035, -.25 - i * .0085, y + .012, 16), null, 6, DARK);
  b.add('steel', cyl(.0165, .0165, .055, -.555, y + .012), null, 6, BLUE); for (let i = 0; i < 4; i++) b.add('black', box(.006, .012, .005, 0, y + .026, -.538 - i * .010), null, 0, 0x0b0b0b); b.add('black', cyl(.007, .007, .004, -.5835, y + .012, 12), null, 0, 0x050505);
  b.add('steel', box(.003, .014, .012, 0, y + .034, -.53), null, 6, DARK).add('steel', box(.024, .003, .02, 0, y + .049, .045), null, 6, DARK); for (const q of [-1, 1]) b.add('steel', box(.003, .02, .022, q * .012, y + .058, .045), null, 6, DARK);
  b.add('steel', cyl(.005, .005, .035, -.12, y + .03, 10, .03).rotateY(0), null, 6, WORN).add('steel', new THREE.SphereGeometry(.0085, 10, 8).translate(.047, y + .03, -.12), null, 6, WORN); b.add('black', box(.002, .018, .075, .0225, y + .018, -.09), null, 0, 0x101010);
  b.add('wood', slab([[.19, y - .012], [.40, y - .008], [.41, y - .03], [.395, y - .042], [.20, y - .04]], .044), null, 3); // front grip
  b.add('wood', slab([[-.022, y - .045], [.022, y - .045], [.008, -.055], [-.008, -.066], [-.042, -.058]], .034, .008), null, 4);
  b.add('wood', slab([[-.085, y + .012], [-.085, y - .035], [-.20, y - .075], [-.345, y - .135], [-.355, y - .015], [-.22, y - .002]], .042, .008), null, 3).add('steel', box(.044, .122, .006, 0, y - .075, .359), null, 5, DARK);
  b.add('steel', new THREE.TorusGeometry(.024, .003, 6, 18).rotateY(Math.PI / 2).scale(1, .8, 1.2).translate(0, y - .063, -.052), null, 5, BLUE).add('steel', box(.005, .024, .006, 0, y - .06, -.045), null, 5, WORN); b.build(g, mats);
  const mb = new Batch(1), mag = new THREE.Group(); mb.add('steel', box(.021, .215, .036, 0, -.107, 0), null, 6, BLUE); for (const q of [-.009, .009]) mb.add('steel', box(.023, .19, .003, 0, -.105, q), null, 6, DARK); mb.add('steel', box(.026, .005, .042, 0, -.216, 0), null, 6, DARK); mb.build(mag, mats); mag.position.set(0, y - .03, -.115); g.add(mag);
  const bolt = new THREE.Group(); g.add(bolt); return finish(g, { mag, bolt, muzzle: new THREE.Vector3(0, y + .012, -.60), fore: new THREE.Vector3(0, y - .03, -.31), eject: new THREE.Vector3(.03, y + .03, -.09), sight: new THREE.Vector3(0, y + .06, .16) });
}
export function makeRifle(mats, big = false) { // big = the bolt-action sniper: longer, green, with a leg stand and a stronger scope
  const WD = big ? 'black' : 'wood', WC = big ? 0x4b5236 : undefined;
  const b = new Batch(1), g = new THREE.Group(), y = .07;
  b.add(WD, slab([[-.10, y - .006], [-.03, y + .0], [.30, y + .002], [.46, y - .002], [.465, y - .026], [.28, y - .042], [.02, y - .052], [-.02, y - .058], [-.04, -.03], [-.075, -.052], [-.10, -.04], [-.10, y - .055], [-.24, y - .10], [-.375, y - .145], [-.39, y - .022], [-.22, y - .016]], .046, .009), null, 2.6, WC);
  b.add(WD, cyl(.0205, .017, .24, -.36, y + .008), null, 4, WC).add('steel', box(.048, .125, .008, 0, y - .083, .398), null, 5, DARK);
  b.add('steel', box(.034, .03, .20, 0, y + .013, -.085), null, 6, BLUE).add('steel', cyl(.0165, .0165, .2, -.085, y + .025), null, 6, BLUE).add('steel', cyl(.012, .0095, .42, -.45, y + .014), null, 6, BLUE).add('steel', cyl(.0075, .0075, .15, -.55, y - .008), null, 6, DARK); for (const z of [-.475, -.62]) b.add('steel', box(.026, .044, .012, 0, y + .004, z), null, 6, DARK);
  b.add('steel', cyl(.0125, .0135, .05, -.675, y + .014), null, 6, DARK).add('black', cyl(.006, .006, .003, -.7005, y + .014, 12), null, 0, 0x050505).add('steel', box(.003, .022, .008, 0, y + .038, -.625), null, 6, DARK);
  b.add('steel', new THREE.TorusGeometry(.024, .003, 6, 18).rotateY(Math.PI / 2).scale(1, .8, 1.25).translate(0, y - .066, -.012), null, 5, BLUE).add('steel', box(.005, .024, .006, 0, y - .064, -.008), null, 5, WORN); b.add('black', box(.002, .012, .075, .0168, y + .03, -.07), null, 0, 0x101010);
  if (big) { b.add('steel', cyl(.0095, .0085, .2, -.8, y + .014), null, 6, BLUE).add('steel', cyl(.015, .015, .07, -.91, y + .014, 10), null, 6, DARK); for (const q of [-1, 1]) b.add('steel', new THREE.CylinderGeometry(.005, .005, .2, 8), xform(q * .016, y - .035, -.43, 1.45, 0, 0), 6, DARK); b.add('steel', cyl(.007, .007, .06, 0, 0, 10).rotateY(Math.PI / 2).translate(.045, y + .02, -.03), null, 6, WORN).add('steel', new THREE.SphereGeometry(.013, 12, 10).translate(.078, y + .012, -.03), null, 6, WORN); }
  const sy = y + .083, sc = z => cyl(.0128, .0128, .16, z, sy, 24); b.add('steel', sc(-.05), null, 6, DARK).add('steel', cyl(.0128, .0185, .03, -.143, sy, 24), null, 6, DARK).add('steel', new THREE.CylinderGeometry(.0185, .0185, .05, 24, 1, true).rotateX(1.5708).translate(0, sy, -.182), null, 6, DARK).add('steel', cyl(.0185, .0128, .03, .043, sy, 24), null, 6, DARK).add('steel', new THREE.CylinderGeometry(.0185, .0185, .04, 24, 1, true).rotateX(1.5708).translate(0, sy, .076), null, 6, DARK);
  b.add('steel', cyl(.009, .009, .016, 0, 0, 14).rotateX(Math.PI / 2).translate(0, sy + .017, -.05), null, 6, WORN).add('steel', cyl(.009, .009, .016, 0, 0, 14).rotateY(Math.PI / 2).translate(.017, sy, -.05), null, 6, WORN); for (const z of [-.105, .005]) b.add('steel', box(.012, .06, .014, -.008, sy - .035, z), null, 6, BLUE).add('steel', new THREE.TorusGeometry(.0145, .003, 6, 18).translate(0, sy, z), null, 6, BLUE);
  b.build(g, mats); const bolt = new THREE.Group(), bb = new Batch(1); bb.add('steel', box(.014, .008, .012, .023, y + .03, -.10), null, 6, WORN).add('steel', new THREE.SphereGeometry(.0075, 10, 8).translate(.033, y + .031, -.10), null, 6, WORN); bb.build(bolt, mats); g.add(bolt);
  const mb = new Batch(1), mag = new THREE.Group(); mb.add('steel', box(.024, .06, .075, 0, -.03, 0), null, 6, BLUE); mb.build(mag, mats); mag.position.set(0, y - .042, -.085); g.add(mag);
  // a scope you can really look through
  const rt = new THREE.WebGLRenderTarget(384, 384, { type: THREE.HalfFloatType, samples: 0 }), cam = new THREE.PerspectiveCamera(big ? 4.6 : 7.5, 1, .8, 500); cam.position.set(0, sy, -.22); g.add(cam);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(.0172, 32), new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, on: { value: 0 }, off: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D t;uniform float on;uniform vec2 off;varying vec2 u;void main(){vec2 p=u-.5;vec3 c=mix(vec3(.03,.045,.06),texture2D(t,u).rgb,on);float w=fwidth(p.x)*.8;float l=min(abs(p.x),abs(p.y));float post=smoothstep(.007+w,.007,l)*step(.16,max(abs(p.x),abs(p.y)));float hair=smoothstep(.0022+w,.0022,l);c=mix(c,vec3(.01),max(post,hair)*on);c*=mix(1.,smoothstep(.5,.40,length(p-off))*smoothstep(.5,.46,length(p)),on);gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` })); lens.position.set(0, sy, .085); g.add(lens);
  return finish(g, { mag, bolt, muzzle: new THREE.Vector3(0, y + .014, big ? -.95 : -.715), fore: new THREE.Vector3(0, y - .03, -.30), eject: new THREE.Vector3(.025, y + .04, -.08), sight: new THREE.Vector3(0, sy, .16), scope: { rt, cam, lens } });
}
export function finish(g, o) { g.userData = o; o.magHome = o.mag.position.clone(); g.traverse(m => { if (m.isMesh) { m.castShadow = false; m.frustumCulled = false; } }); return g; }
function handShape(mats, left, open) { // the same shaped hand as every ape: two long jointed fingers and a thumb, in the color of your fur
  const b = new Batch(1), g = new THREE.Group(), q = left ? 1 : -1, F = 0xffffff;
  for (const m of apeHand([0, 0, 0], q, !open, false, .86)) b.add('fur', open ? m.rotateZ(q * Math.PI / 2) : m, null, 7, F);
  b.add('fur', loft([ring(.022, .034, .04, 0, 16), ring(.06, .044, .05, 0, 16), ring(.11, .052, .056, 0, 16), ring(.17, .057, .06, 0, 16)]), null, 5, F); b.build(g, mats); g.traverse(m => { m.frustumCulled = false; m.castShadow = false; }); return g;
}
export function makeHand(mats, left) { // your own big gorilla hand: open, or closed while you squeeze the grip
  const g = new THREE.Group(), a = handShape(mats, left, false), o = handShape(mats, left, true); o.visible = false; g.add(a, o); g.userData.close = on => { a.visible = on; o.visible = !on; }; return g;
}
export function makeArm(mats) { const b = new Batch(1), g = new THREE.Group(); b.add('fur', loft([ring(0, .055, .057, 0, 16), ring(.3, .057, .059, 0, 16), ring(.5, .052, .054, 0, 16), ring(.75, .06, .062, 0, 16), ring(1, .066, .066, 0, 16)]), null, 5, 0xffffff); b.build(g, mats); g.traverse(m => { m.frustumCulled = false; m.castShadow = false; }); return g; }
// small screen on the gun: health, bullets, score, clock
export function makePanel(w = 256, h = 128) { const c = canvas(w, h), t = toTex(c, true, false); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, h / w), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, fog: false })); m.userData = { c, g: c.getContext('2d'), t }; return m; }
