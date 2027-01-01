// Day and night. The sun turns golden, sets, the moon comes up, and it gets light again. The shadows stay where they are, because
// drawing them again and again is too much work for a headset: at night they are the moon's shadows.
import * as THREE from 'three';
import { lerp } from './util.js';

//            when, sun color, sun, sky light, ground light, how much, haze, sky tint, stars, shine on guns
const LOOK = [[0,   0xffdcae, 5.2,  0xb2cbea, 0x9c8565, 2.75, 0xb3bcc2, 0xffffff, 0, 1],
  [.40, 0xffdcae, 5.2,  0xb2cbea, 0x9c8565, 2.75, 0xb3bcc2, 0xffffff, 0, 1],
  [.50, 0xff9a4e, 4.0,  0xb9a8b4, 0x7a5a44, 1.9, 0xb08a70, 0xffb98c, 0, .75],
  [.56, 0xe0644a, 1.1,  0x7f7f9c, 0x4a3c3c, 1.05, 0x5a4c55, 0x8a5a62, .25, .4],
  [.62, 0x9dbcf0, 1.15, 0x7f9ccc, 0x4a5164, 1.75, 0x141b27, 0x1b2740, 1, .22],
  [.86, 0x9dbcf0, 1.15, 0x7f9ccc, 0x4a5164, 1.75, 0x141b27, 0x1b2740, 1, .22],
  [.92, 0xe89a7c, 1.2,  0x8a90a8, 0x51464a, 1.2, 0x7a6f78, 0x9c7f88, .2, .45],
  [1,   0xffdcae, 5.2,  0xb2cbea, 0x9c8565, 2.75, 0xb3bcc2, 0xffffff, 0, 1]].map(l => l.map((v, i) => [1, 3, 4, 6, 7].includes(i) ? new THREE.Color(v) : v)); // the day sky is a bit bluer and brighter than the photo
// dark and eerie: no sun, a sick green moon behind the clouds, and fog
const EERIE = [0, 0xb4d2c8, 1.5, 0x8fa9ab, 0x3f4745, 1.9, 0x46565a, 0x55676a, 0, .4].map((v, i) => [1, 3, 4, 6, 7].includes(i) ? new THREE.Color(v) : v);
for (const l of LOOK) if (l[7].r > .99 && l[7].b > .99) l[7].setRGB(1.22, 1.3, 1.46);

export function makeDaylight(scene, W, fx, shiny) {
  const { sun, hemi, haze, sky, sea, ships } = W.day, c = new THREE.Color(), white = new THREE.Color(1, 1, 1), ship = ships.color.clone(), base = shiny.map(m => m.envMapIntensity); let last = -1, blue = new THREE.Color(0x3fa3b0);
  // when: 0 = morning, .5 = sunset, .75 = the middle of the night
  return { at: 0, eerie: false, flash: 0, set(when) { when = ((when % 1) + 1) % 1; this.at = when; if (Math.abs(when - last) < .0006 && this.cold === W.day.cold && this.under === W.day.under && this.room === W.day.inside && this.was === this.eerie && !this.flash && !this.lit) return; this.was = this.eerie; this.lit = this.flash; this.cold = W.day.cold; this.under = W.day.under; this.room = W.day.inside; last = when; let i = 0; while (i < LOOK.length - 2 && when > LOOK[i + 1][0]) i++; const a = this.eerie ? EERIE : LOOK[i], b = this.eerie ? EERIE : LOOK[i + 1], k = this.eerie ? 0 : (when - a[0]) / (b[0] - a[0]);
    sun.color.lerpColors(a[1], b[1], k); sun.intensity = lerp(a[2], b[2], k); hemi.color.lerpColors(a[3], b[3], k); hemi.groundColor.lerpColors(a[4], b[4], k); hemi.intensity = lerp(a[5], b[5], k); W.day.fill.color.copy(hemi.color); W.day.fill.intensity = hemi.intensity * .3; haze.lerpColors(a[6], b[6], k); if (W.day.cold) { c.setHex(0xb6c4d2).multiply(sky.tint.value.lerpColors(a[7], b[7], k)); haze.lerp(c, .7); hemi.groundColor.lerp(hemi.color, .45); sun.color.lerp(white, .55); sun.intensity *= .7; hemi.intensity *= .5; } if (W.day.under) { sun.color.lerp(blue, .45); sun.intensity *= .62; hemi.color.lerp(blue, .55); hemi.groundColor.lerp(blue, .5); hemi.intensity *= .68; W.day.under.setRGB(.012, .115, .15).multiplyScalar(lerp(.28, 1, sun.intensity / 2.7)); scene.fog.color.copy(W.day.under); } else scene.fog.color.copy(haze); if (!W.day.under) { W.day.fill.color.copy(hemi.color); W.day.fill.intensity = hemi.intensity * .3; }
    { const R = W.day.inside; if (R) { sun.intensity = 0; hemi.color.setHex(R.sky); hemi.groundColor.setHex(R.ground); hemi.intensity = R.k; W.day.fill.color.copy(hemi.color); W.day.fill.intensity = R.k * .25; haze.setHex(R.haze); scene.fog.color.copy(haze); } }
    if (this.flash && !W.day.under) { const f = this.flash; hemi.intensity += f * 3.2; hemi.color.lerp(white, f * .5); c.setHex(0x9db4c4); haze.lerp(c, f * .55); scene.fog.color.copy(haze); } // lightning
    sky.tint.value.lerpColors(a[7], b[7], k); if (this.flash) sky.tint.value.lerp(white, this.flash * .6); sky.hz.value.copy(haze).multiplyScalar(.95); sky.stars.value = lerp(a[8], b[8], k); sea.tint.value.copy(sky.tint.value); const s = W.day.inside ? W.day.inside.shine ?? .3 : lerp(a[9], b[9], k); shiny.forEach((m, j) => { m.envMapIntensity = base[j] * s; });
    fx.lit.value.copy(c.copy(sky.tint.value).lerp(white, .12)); ships.color.copy(ship).multiply(sky.tint.value); } };
}
