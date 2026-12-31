// Monk Money, the shop, the locker, the shop stands and the coins you can find. Money is only ever earned by playing.
import * as THREE from 'three';
import { CONFIG as C } from './config.js';
import { pixels, canvas, toTex, noise, fbm, smooth, clamp, rng } from './util.js';
import { SPOT } from './lobby.js';
import { DECK } from './sea.js';
import { outfitPic } from './outfits.js';
import { Batch, addSolid, groundH, floorH, pushOut } from './world.js';

const M = C.money, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------- patterns: every one repeats without a seam ----------
const set = (o, a, b, t) => { for (let i = 0; i < 3; i++) o[i] = a[i] + (b[i] - a[i]) * t; };
const dots = (n, seed) => { const r = rng(seed); return Array.from({ length: n }, () => [r(), r(), .6 + r() * .7]); };
const nearest = (P, u, v) => { let d = 9, k = 0; P.forEach((p, i) => { const x = Math.abs(u - p[0]), y = Math.abs(v - p[1]), q = Math.hypot(Math.min(x, 1 - x), Math.min(y, 1 - y)) / p[2]; if (q < d) { d = q; k = i; } }); return [d, k]; };
const stripes = (u, v, n, w, seed) => Math.sin((v * n + (noise(u * 4 + seed, v * 4, 4) - .5) * w) * 6.2832);
const plush = (o, u, v, a, b) => set(o, a, b, fbm(u * 24, v * 24, 2, 24)), sprinkles = dots(26, 31), leo = dots(26, 5), stars = dots(46, 9), nana = dots(9, 21), gum = dots(16, 3);
const PAT = {
  camo: (u, v, o) => { const n = fbm(u * 4, v * 4, 3, 4), m = fbm(u * 5 + 2, v * 5, 3, 5); const c = n > .56 ? [38, 44, 26] : m > .54 ? [122, 104, 66] : n > .44 ? [74, 92, 46] : [98, 116, 62]; set(o, c, c, 0); },
  banana: (u, v, o) => { set(o, [255, 205, 40], [255, 222, 90], noise(u * 3, v * 3, 3)); for (const [x, y, s] of nana) { let a = u - x, b = v - y; a -= Math.round(a); b -= Math.round(b); const t = s * 9, p = a * Math.cos(t) + b * Math.sin(t), q = -a * Math.sin(t) + b * Math.cos(t), c = q - p * p * 5 + .02; if (Math.abs(p) < .12 && Math.abs(c) < .034 * (1 - Math.pow(Math.abs(p) / .12, 3)) + .006) set(o, Math.abs(p) > .1 ? [70, 48, 20] : [120, 74, 10], [0, 0, 0], 0); } },
  gum: (u, v, o) => { const [d] = nearest(gum, u, v); set(o, [255, 120, 185], d < .075 ? [255, 235, 245] : [255, 95, 170], d < .075 ? 1 : noise(u * 4, v * 4, 4)); },
  tiger: (u, v, o) => { const s = stripes(u, v, 4, 2.1, 1) + (noise(u * 9, v * 9, 9) - .5) * .5; set(o, [240, 128, 24], [22, 14, 10], smooth(.28, .5, s)); },
  zebra: (u, v, o) => { const s = stripes(u, v, 4, 2.4, 7); set(o, [240, 238, 230], [18, 17, 18], smooth(-.1, .1, s)); },
  leopard: (u, v, o) => { const [d, k] = nearest(leo, u + (noise(u * 9, v * 9, 9) - .5) * .05, v), a = noise(u * 11 + k * 3, v * 11, 11); set(o, [214, 158, 82], [232, 184, 112], noise(u * 3, v * 3, 3)); if (d < .05) set(o, [150, 92, 36], [150, 92, 36], 0); if (d > .043 && d < .082 && a > .34) set(o, [34, 22, 14], [34, 22, 14], 0); },
  rainbow: (u, v, o) => { const t = ((u + v + (noise(u * 3, v * 3, 3) - .5) * .12) % 1 + 1) % 1, c = new THREE.Color().setHSL(t, .95, .55); o[0] = c.r * 255; o[1] = c.g * 255; o[2] = c.b * 255; },
  lava: (u, v, o) => { const n = Math.abs(fbm(u * 4, v * 4, 4, 4) - .5) * 9, h = noise(u * 16, v * 16, 16); set(o, [26, 16, 15], [52, 38, 34], h); if (n < 1) set(o, [255, 236, 120], n < .45 ? [255, 120, 14] : [140, 22, 6], clamp(n * 1.5, 0, 1)); },
  galaxy: (u, v, o) => { const n = fbm(u * 3, v * 3, 4, 3), m = fbm(u * 4 + 1, v * 4 + 2, 3, 4); set(o, [16, 10, 46], [150, 40, 190], smooth(.42, .72, n)); const q = smooth(.5, .7, m); o[0] += (30 - o[0]) * q * .7; o[1] += (120 - o[1]) * q * .7; o[2] += (235 - o[2]) * q * .7; const [d] = nearest(stars, u, v); if (d < .017) set(o, [255, 255, 255], [190, 200, 255], d / .017); },
  ginger: (u, v, o) => { const n = fbm(u * 6, v * 6, 4, 6), w = Math.abs(((v * 2 + .035 * Math.sin(u * 37.7)) % 1 + 1) % 1 - .5); set(o, [150, 82, 30], [196, 120, 52], n); if (w < .032) set(o, [255, 250, 240], [236, 226, 210], w / .032); },
  candy: (u, v, o) => { const t = ((u * 3 + v * 3) % 1 + 1) % 1; set(o, [208, 28, 40], [250, 247, 242], smooth(.0, .03, t) * (1 - smooth(.5, .53, t))); if (t > .7 && t < .77) set(o, [208, 28, 40], o, 0); },
  santa: (u, v, o) => plush(o, u, v, [148, 14, 20], [196, 28, 34]), elf: (u, v, o) => plush(o, u, v, [22, 98, 42], [40, 140, 62]), deer: (u, v, o) => plush(o, u, v, [96, 60, 32], [138, 92, 54]),
  snow: (u, v, o) => { const [d] = nearest(sprinkles, u, v); set(o, [226, 234, 242], [250, 252, 255], fbm(u * 8, v * 8, 3, 8)); if (d < .012) set(o, [190, 215, 245], [190, 215, 245], 0); },
  black: (u, v, o) => plush(o, u, v, [15, 15, 17], [40, 40, 44]),
  storm: (u, v, o) => { const z = (a, b) => Math.abs(fbm(u * 3 + a, v * 3 + b, 4, 3) - .5), L = d => 1 - smooth(.006, .03, d), g = d => (1 - smooth(0, .13, d)) * .4, r = z(0, 0), b = z(1, 2); set(o, [8, 7, 20], [8, 7, 20], 0); o[0] += 247 * clamp(L(r) + g(r), 0, 1); o[2] += 235 * clamp(L(b) + g(b), 0, 1); o[1] += 170 * L(b) + 60 * L(r); o[1] = Math.min(255, o[1]); },
  gold: (u, v, o) => { set(o, [255, 186, 52], [255, 214, 104], noise(u * 6, v * 6, 6)); },
};
const GLOW = { storm: 1, lava: .75, galaxy: .3, rainbow: .12 }, texs = {}, pics = {};
const pat = k => texs[k] ||= toTex(pics[k] = pixels(256, PAT[k])), patCanvas = k => (pat(k), pics[k]);

// ---------- everything you can buy ----------
export const ITEMS = {
  outfit: [['ginger', 'Gingerbread', 500], ['santa', 'Santa', 400], ['elf', 'Elf', 300], ['deer', 'Reindeer', 350], ['snowman', 'Snowman', 450], ['candy', 'Candy cane', 400], ['face', 'Giant face', 0, null, true]], // true at the end = only for the makers of the game
  wrap: [['banana', 'Banana', 100], ['camo', 'Jungle camo', 150], ['gum', 'Bubblegum', 200], ['candy', 'Candy cane', 250], ['ginger', 'Gingerbread', 250], ['tiger', 'Tiger', 400], ['lava', 'Lava', 750], ['galaxy', 'Galaxy', 1000], ['gold', 'Solid gold', 2000], ['storm', 'Lightning', 1000000]],
  skin: [['zebra', 'Zebra', 200], ['leopard', 'Leopard', 300], ['tiger', 'Tiger', 400], ['rainbow', 'Rainbow', 600], ['lava', 'Lava', 900], ['galaxy', 'Galaxy', 1200], ['gold', 'Golden ape', 2500]],
  trail: [['ice', 'Ice blue', 100, [.15, .62, 1]], ['slime', 'Slime green', 100, [.25, 1, .12]], ['pink', 'Hot pink', 150, [1, .16, .62]], ['fire', 'Fire red', 200, [1, .1, .03]], ['rainbow', 'Rainbow', 500, 'rainbow']],
};
export const furOf = (outfit, skin) => outfit ? outfit === 'snowman' ? 'snow' : outfit === 'face' ? 'black' : outfit : skin; // the pattern on the fur: an outfit goes over a skin
const TABS = [['outfit', 'Outfits'], ['wrap', 'Gun wraps'], ['skin', 'Ape skins'], ['trail', 'Bullet trails']], item = (t, k) => ITEMS[t].find(i => i[0] === k), num = n => n.toLocaleString('en-US');

// Paint a pattern over a material, from all sides, so it never stretches.
function patterned(mat, U, body, key) {
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 pP;varying vec3 pN;').replace('#include <begin_vertex>', '#include <begin_vertex>\npP=position;pN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 pP;varying vec3 pN;uniform sampler2D pT;uniform float pS;uniform float pG;uniform float pOn;uniform float pA;uniform float pTm;uniform float pF;vec3 pC=vec3(0.);\nvec3 triAt(vec3 p){vec3 w=pow(abs(normalize(pN)),vec3(5.));w/=w.x+w.y+w.z;return texture2D(pT,p.zy).rgb*w.x+texture2D(pT,p.xz).rgb*w.y+texture2D(pT,p.xy).rgb*w.z;}vec3 tri(){return triAt(pP*pS);}').replace('#include <color_fragment>', body).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=pA>.5?pC*pOn:pC*pG*pOn*dot(pC,vec3(.6,.3,.1));'); };
  mat.customProgramCacheKey = () => key;
}
const TM = { value: 0 }, uni = s => ({ pA: { value: 0 }, pTm: TM, pF: { value: 0 }, pT: { value: null }, pS: { value: s }, pG: { value: 0 }, pOn: { value: 0 } });
// The lightning wrap: red and blue bolts that crawl over the gun in opposite directions, jump and flicker. pF goes up when you shoot.
const WRAP = `float sh=max(vColor.r,max(vColor.g,vColor.b));if(pA>.5){float k=floor(pTm*7.);vec3 j=fract(sin(vec3(k,k+3.,k+7.)*91.7)*4375.5)*.05;vec3 ra=triAt(pP*pS+vec3(pTm*.13,-pTm*.21,pTm*.17)+j),bl=triAt(pP*pS*1.15+vec3(-pTm*.19,pTm*.16,-pTm*.23)-j);float fr=.55+.45*sin(pTm*9.+sin(pTm*3.7)*4.),fb=.55+.45*sin(pTm*7.3+2.+sin(pTm*4.9)*4.);float R=ra.r*ra.r*(.45+.75*fr+pF*1.3),B=bl.b*bl.b*(.45+.75*fb+pF*1.3);pC=vec3(.012,.01,.035)+vec3(1.,.06,.05)*R+vec3(.07,.28,1.)*B+vec3(1.)*(smoothstep(.75,1.,ra.r)*fr+smoothstep(.75,1.,bl.b)*fb)*.12+vec3(.2,.22,.7)*pF*.2;diffuseColor.rgb=pC*.5;}else{pC=tri();diffuseColor.rgb=pC*(.35+.65*smoothstep(0.,.12,sh));}`;
export function makeCosmetics(GM, env, SKIN) {
  const wm = new THREE.MeshStandardMaterial({ vertexColors: true, envMap: env, envMapIntensity: .9, side: THREE.DoubleSide, roughness: .5, metalness: .1 }), WU = uni(3.4), FU = uni(5);
  patterned(wm, WU, WRAP, 'wrap'); WU.pOn.value = 1;
  patterned(GM.fur, FU, '#include <color_fragment>\npC=tri();diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*pC*1.7,pOn);', 'furskin'); FU.pT.value = pat('zebra');
  const wm2 = wm.clone(), WU2 = uni(3.4); patterned(wm2, WU2, WRAP, 'wrap'); WU2.pOn.value = 1; // the same for your friend
  const home = new Map();
  return {
    // the lightning moves all the time and lights up with every shot (it stays bright while you keep firing, so it never strobes)
    tick(dt) { TM.value = (TM.value + dt) % 1000; for (const U of [WU, WU2]) U.pF.value = Math.max(0, U.pF.value - dt * 4.5); }, flash(pal) { (pal ? WU2 : WU).pF.value = 1; }, storm: WU,
    wrap(k, list) { WU.pA.value = k === 'storm' ? 1 : 0; if (k) { WU.pT.value = pat(k); WU.pG.value = GLOW[k] || 0; wm.metalness = k === 'gold' ? 1 : .1; wm.roughness = k === 'gold' ? .28 : .5; } for (const g of list) g.traverse(m => { if (!m.isMesh || !(m.name === 'steel' || m.name === 'wood')) return; if (!home.has(m)) home.set(m, m.material); m.material = k ? wm : home.get(m); }); },
    // your friend's gun: a copy of ours in its own paint, wearing their wrap. And their skin.
    copy(g) { const u = g.userData; g.userData = {}; const c = g.clone(); g.userData = u; const a = [], b = []; g.traverse(m => a.push(m)); c.traverse(m => b.push(m)); b.forEach((m, i) => { if (a[i] === u.mag) m.visible = true; if (m.isMesh) m.userData.plain = home.get(a[i]) || a[i].material; }); c.matrixAutoUpdate = false; return c; },
    pal(skin, wrap, g) { if (skin) { SKIN.pT2.value = pat(skin); SKIN.pG2.value = GLOW[skin] || 0; } WU2.pA.value = wrap === 'storm' ? 1 : 0; if (wrap) { WU2.pT.value = pat(wrap); WU2.pG.value = GLOW[wrap] || 0; wm2.metalness = wrap === 'gold' ? 1 : .1; wm2.roughness = wrap === 'gold' ? .28 : .5; } g.traverse(m => { if (m.isMesh) m.material = wrap && (m.name === 'steel' || m.name === 'wood') ? wm2 : m.userData.plain; }); },
    skin(k) { FU.pOn.value = k ? 1 : 0; if (k) { FU.pT.value = SKIN.pT.value = pat(k); FU.pG.value = SKIN.pG.value = GLOW[k] || 0; } },
  };
}

// ---------- little pictures for the shop ----------
function apePic(k) {
  const c = canvas(400, 150), g = c.getContext('2d'), p = g.createPattern(patCanvas(k), 'repeat'), el = (x, y, a, b, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  el(200, 158, 96, 46, p); el(138, 74, 17, 19, p); el(262, 74, 17, 19, p); el(200, 72, 62, 62, p); el(200, 88, 45, 36, '#4a3c3a'); el(200, 101, 32, 21, '#6a5550'); for (const s of [-1, 1]) { el(200 + s * 18, 74, 9, 10, '#fff'); el(200 + s * 16, 75, 4.5, 5.5, '#1a1512'); el(200 + s * 7, 94, 3.5, 3, '#2a1f1d'); } g.strokeStyle = '#2a1f1d'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(200, 96, 18, .5, 2.64); g.stroke(); return c;
}
function trailPic(col) {
  const c = canvas(400, 150), g = c.getContext('2d'), G = g.createLinearGradient(40, 0, 350, 0), q = a => `rgba(${col.map(v => Math.round(Math.pow(v, .45) * 255))},${a})`; if (col === 'rainbow') for (let i = 0; i <= 8; i++) G.addColorStop(i / 8, `hsla(${i * 42},95%,60%,${.15 + i / 9})`); else { G.addColorStop(0, q(0)); G.addColorStop(1, q(1)); }
  g.strokeStyle = G; g.lineCap = 'round'; for (const [y, w] of [[45, 9], [82, 14], [118, 8]]) { g.lineWidth = w; g.beginPath(); g.moveTo(50 + y * .3, y + 14); g.quadraticCurveTo(210, y - 16, 330 - y * .2, y); g.stroke(); g.fillStyle = '#fff8e0'; g.beginPath(); g.arc(330 - y * .2, y, w * .6, 0, 7); g.fill(); } return c;
}
function plainPic(t, gun) { if (t === 'wrap') return gun; if (t === 'trail') return trailPic([1, .66, .03]); if (t === 'outfit') { const c = canvas(400, 150), g = c.getContext('2d'); g.font = '600 34px Saira, Arial, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#d3cbb2'; g.fillText('Army gear', 200, 88); return c; } const c = canvas(400, 150), g = c.getContext('2d'); g.font = '600 34px Saira, Arial, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#d3cbb2'; g.fillText('Your own', 200, 68); g.fillText('fur color', 200, 108); return c; }

// ---------- the bank ----------
export function makeShop({ store, say, audio, onChange }) {
  let S = null;
  const bank = { money: M.gift, kills: 0, own: [], outfit: null, wrap: null, skin: null, trail: null, ...store.get('bank', {}) }, keep = () => store.set('bank', bank), owns = (t, k) => S?.dev || (bank.own.includes(t + ':' + k) && !item(t, k)?.[4]); if (!(bank.money >= 0)) bank.money = 0; for (const t in ITEMS) if (bank[t] && !(owns(t, bank[t]) && item(t, bank[t]))) bank[t] = null;
  S = { bank, dev: false,
    setDev() { S.dev = true; const w = store.get('devwear', {}); for (const t in ITEMS) if (w[t] && item(t, w[t])) bank[t] = w[t]; onChange(); }, // the makers of the game own everything; see whoPlays in main.js
    tab: 'outfit', sel: null, streak: 0, cheers: [], gun: null, stand: false,
    earn(n, why) { bank.money += n; keep(); if (why) S.cheers.push(`${why} +${num(n)} Monk Money`); },
    // your level comes from all the knockouts you ever made
    get level() { return 1 + Math.floor(Math.sqrt(bank.kills / C.levelCurve) + 1e-9); }, need: l => Math.ceil(C.levelCurve * (l - 1) ** 2 - 1e-9), laser: false, locked: g => !S.dev && (S.level < (C.guns[g].level || 1) || (!!C.guns[g].only && !S.laser) || !!C.guns[g].dev),
    get levelText() { const l = S.level, n = S.need(l + 1) - bank.kills; return `You are level ${l}. ${n} more knockout${n === 1 ? '' : 's'} to level ${l + 1}.`; },
    kill() { const was = S.level; S.streak++; bank.kills++; if (S.level > was) { const g = Object.values(C.guns).find(q => q.level > was && q.level <= S.level); S.cheers.push(`Level ${S.level}!` + (g ? ` You unlocked the ${g.name}!` : '')); audio.levelUp(!!g); } bank.money += M.perKill; if (S.streak % M.streak === 0) S.earn(M.streakBonus, `${S.streak} in a row!`); if (bank.kills % M.milestone === 0) S.earn(M.milestoneBonus, `${num(bank.kills)} knockouts!`); keep(); },
    trying(t) { return S.page === 'shop' && S.tab === t && S.sel ? S.sel : bank[t]; },
    buy(t, k) { const it = item(t, k); if (!it || owns(t, k) || bank.money < it[2]) return false; bank.money -= it[2]; bank.own.push(t + ':' + k); bank[t] = k; keep(); audio.coin(3); onChange(); return true; },
    wear(t, k) { if (k && !owns(t, k)) return; bank[t] = k; keep(); if (S.dev) store.set('devwear', { outfit: bank.outfit, wrap: bank.wrap, skin: bank.skin, trail: bank.trail }); onChange(); },
    pic(t, k) { return S.pics[t + k] ||= k === null ? plainPic(t, S.gun) : t === 'skin' ? apePic(k) : t === 'outfit' ? (c => { outfitPic(c.getContext('2d'), k); return c; })(apePic(furOf(k))) : t === 'trail' ? trailPic(item(t, k)[3]) : patCanvas(k); }, pics: {},
    // the two menu pages, as a list of buttons
    menu(page, go, extra) {
      S.page = page; const t = S.tab, tabs = { tabs: TABS.map(([k, n]) => ({ t: n, on: k === t, f: () => { S.tab = k; S.sel = null; onChange(); } })) }, back = { t: S.stand ? 'Back to the battle' : 'Back', f: () => go('') }, have = S.dev ? 'You made this game, so you own everything!' : `You have ${num(bank.money)} Monk Money.`;
      if (page === 'locker') { const L = [[null, 'Plain'], ...ITEMS[t].filter(i => owns(t, i[0]))]; return { title: 'Locker', sub: L.length > 1 ? 'Pick what you want to wear.' : 'Nothing here yet. Buy something in the shop!', rows: [tabs, { tiles: L.map(([k, n]) => ({ t: n, pic: S.pic(t, k), note: bank[t] === k ? 'Wearing it' : 'Owned', on: bank[t] === k, f: () => S.wear(t, k) })) }, { t: 'Go to the shop', f: () => go('shop') }, ...extra, back] }; }
      const s = S.sel && item(t, S.sel), got = s && owns(t, s[0]), short = s ? s[2] - bank.money : 0;
      return { title: 'Monk Money shop', sub: S.dev ? have : have + ' ' + (S.hint || ''), rows: [tabs, { tiles: ITEMS[t].filter(i => !i[4] || S.dev).map(([k, n, p]) => ({ t: n, pic: S.pic(t, k), note: owns(t, k) ? 'Owned' : num(p), coin: !owns(t, k), on: S.sel === k, f: () => { S.sel = S.sel === k ? null : k; onChange(); } })) },
        !s ? { t: 'Pick something to look at', big: true, dim: true, f() {} } : got ? { t: bank[t] === s[0] ? `You are wearing ${s[1]}` : `Put on ${s[1]}`, big: true, dim: bank[t] === s[0], f: () => S.wear(t, s[0]) } : short > 0 ? { t: `You need ${num(short)} more Monk Money`, big: true, dim: true, f: () => audio.click(400) } : { t: `Buy ${s[1]} for ${num(s[2])}`, big: true, f: () => S.buy(t, s[0]) },
        { t: 'Go to your locker', f: () => go('locker') }, back] };
    } };
  return S;
}

// ---------- shop stands and coins out on the map ----------
function coinTex() { const c = canvas(128), g = c.getContext('2d'); g.fillStyle = '#e0a020'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ffcf4a'; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fill(); g.strokeStyle = '#b87a12'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#96600c'; g.font = '900 76px Saira, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('M', 64, 69); return toTex(c, true, false); }
export const STANDS = [[8.5, 50, 0], [6.6, -163, -.75], [-9.5, -229, .9], [146, 24, 0], [-104, -125, 0], [...SPOT.shop], [1293, 92, .6], [773, 43, -.5], [747, -43, Math.PI - .5], [2097.2, 98.5, .5, DECK], [2102.8, -98.5, .5 + Math.PI, DECK]]; // x, z, turn: one on the beach near the boat, one by the fountain in town
export function buildStands(scene, T, env) {
  const m = (map, k = 1) => new THREE.MeshLambertMaterial({ map, color: new THREE.Color(k, k, k), vertexColors: true, side: THREE.DoubleSide }), mats = { wood: m(T.wood, 3), cloth: m(T.cloth, 1.7), paint: m(T.paint) }, box = (x, y, z, px, py, pz) => new THREE.BoxGeometry(x, y, z).translate(px, py, pz), gold = new THREE.MeshStandardMaterial({ map: coinTex(), envMap: env, metalness: .55, roughness: .35, emissive: 0x6a4200, emissiveIntensity: .5 }), coinG = new THREE.CylinderGeometry(.17, .17, .035, 26).rotateX(Math.PI / 2).rotateZ(Math.PI / 2);
  const sg = canvas(1024, 200), g = sg.getContext('2d'); g.fillStyle = '#2b2f20'; g.fillRect(0, 0, 1024, 200); g.strokeStyle = '#e9b44c'; g.lineWidth = 12; g.strokeRect(12, 12, 1000, 176); g.fillStyle = '#ffd36a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '104px "Saira Stencil One", Impact, sans-serif'; const write = () => { g.fillStyle = '#2b2f20'; g.fillRect(24, 24, 976, 152); g.fillStyle = '#ffd36a'; g.fillText('MONK MONEY SHOP', 512, 106, 930); sign.needsUpdate = true; }, sign = toTex(sg, true, false); write(); document.fonts?.ready.then(write);
  return STANDS.map(([x, z, yaw, deck]) => {
    const G = new THREE.Group(), b = new Batch(), y = deck ?? Math.min(...[[-1, -.5], [1, -.5], [-1, .5], [1, .5]].map(([a, c]) => groundH(x + a, z + c))); let top = deck ?? groundH(x, z); G.position.set(x, top, z); G.rotation.y = yaw; const low = y - top - .1;
    for (let i = 0; i < 9; i++) b.add('wood', box(.215, .5 - low, .05, -.92 + i * .23, (.5 + low) / 2, .3), null, .9, i % 2 ? 0xb89a72 : 0xa48660); b.add('wood', box(2.14, .06, .62, 0, .52, .08), null, .8, 0xc9ab80).add('wood', box(.05, .5 - low, .5, -1, (.5 + low) / 2, .05), null, .9, 0xa48660).add('wood', box(.05, .5 - low, .5, 1, (.5 + low) / 2, .05), null, .9, 0xa48660);
    for (const q of [-1, 1]) { b.add('wood', box(.08, 1.62 - low, .08, q * 1.06, (1.62 + low) / 2, .34), null, .9, 0x8d6f4d).add('wood', box(.08, 1.95 - low, .08, q * 1.06, (1.95 + low) / 2, -.75), null, .9, 0x8d6f4d); } b.add('wood', box(2.2, .05, .3, 0, .78, -.68), null, .8, 0xb08f66).add('wood', box(2.2, 1.25, .04, 0, 1.1, -.82), null, .7, 0x7d654a);
    for (let i = 0; i < 10; i++) { const c = i % 2 ? 0xf0e6cc : 0xb8322a, X = -1.17 + i * .26; b.add('cloth', new THREE.BoxGeometry(.26, .03, 1.5).rotateX(.29).translate(X, 1.76, -.18), null, 1.2, c).add('cloth', box(.26, .16, .02, X, 1.47, .55), null, 1.2, c); }
    b.build(G, mats); const S = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .37), new THREE.MeshBasicMaterial({ map: sign, toneMapped: false })); S.position.set(0, .26, .33); G.add(S);
    [['tiger', -.72], ['lava', -.24], ['galaxy', .24], ['zebra', .72]].forEach(([k, X]) => { const t = pat(k), q = new THREE.Mesh(new THREE.BoxGeometry(.3, .3, .24), new THREE.MeshLambertMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: GLOW[k] || .05 })); q.position.set(X, .955, -.68); q.rotation.y = X * .4; G.add(q); });
    for (const [X, n] of [[-.75, 6], [-.55, 3], [.72, 5]]) for (let i = 0; i < n; i++) { const q = new THREE.Mesh(coinG, gold); q.rotation.x = Math.PI / 2; q.scale.setScalar(.45); q.position.set(X + (i % 2) * .008, .56 + i * .016, .12); G.add(q); }
    const big = new THREE.Mesh(coinG, gold); big.scale.setScalar(1.9); big.position.set(0, 2.45, -.2); G.add(big); G.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = o !== big && o !== S; }); scene.add(G);
    const s = Math.sin(yaw), c = Math.cos(yaw), at = (a, q) => [x + a * c + q * s, z - a * s + q * c]; addSolid(...(([a, q]) => [a, top + .27, q])(at(0, .08)), 1.07, .28, .31, yaw, 'wood'); addSolid(...(([a, q]) => [a, top + 1, q])(at(0, -.78)), 1.1, 1, .1, yaw, 'wood');
    return { G, big, p: V(x, top + .55, z) };
  });
}
export function makeCoins(scene, env) { // coins to find: each one comes back after a while
  const r = rng(404), spots = [], ok = (x, z) => { const y = groundH(x, z), q = { x, z }; if (y < .12) return null; pushOut(q, y, .45, 1.2, true); return Math.hypot(q.x - x, q.z - z) > .01 || STANDS.some(s => Math.hypot(s[0] - x, s[1] - z) < 3) ? null : y; };
  for (const [n, x0, x1, z0, z1, lo] of [[10, -38, 38, -14, 50], [6, -45, 45, -31, -24, true], [5, -34, 34, -60, -38], [11, -34, 34, -192, -112], [8, -42, 42, -288, -220], [9, 105, 181, 32, 79], [9, -178, -94, 8, 54], [10, 100, 188, -290, -125], [10, -194, -95, -290, -125], [4, 95, 190, -100, -20], [4, -190, -95, -100, -20]]) for (let i = 0, k = 0; i < n && k < 600; k++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), y = ok(x, z); if (y === null || spots.some(s => Math.hypot(s.x - x, s.z - z) < 7) || (lo && y > groundH(x, z - 4) - .5 && k < 400)) continue; spots.push({ x, y: y + .45, z, t: 0 }); i++; }
  const me = new THREE.InstancedMesh(new THREE.CylinderGeometry(.17, .17, .035, 26).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ map: coinTex(), envMap: env, metalness: .55, roughness: .35, emissive: 0x8a5600, emissiveIntensity: .6 }), spots.length + 80); me.frustumCulled = false; scene.add(me); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = V(0, 1, 0), s = V(1, 1, 1), p = V(); let t = 0;
  return { spots, me, more(l) { for (const [x, y, z] of l) spots.push({ x, y: y + .45, z, t: 0 }); }, update(dt, head, feet, hands, got) { t += dt; q.setFromAxisAngle(Y, t * 2.2); let n = 0; for (const c of spots) { if (c.t > 0) { c.t -= dt; continue; } const d = Math.hypot(c.x - head.x, c.z - head.z); if (got && ((d < .75 && c.y > feet - .3 && c.y < head.y + .5) || hands.some(h => Math.hypot(h.x - c.x, h.y - c.y, h.z - c.z) < .35))) { c.t = M.coinBack; got(c); continue; } if (d > 75) continue; me.setMatrixAt(n++, m.compose(p.set(c.x, c.y + Math.sin(t * 2 + c.x) * .05, c.z), q, s)); } me.count = n; me.instanceMatrix.needsUpdate = true; } };
}
