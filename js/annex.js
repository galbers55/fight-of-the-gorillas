// The left side of the lobby, all together: the shop, the hangout, the parkour hall, the skate park and the mirrors.
import * as THREE from 'three';
import { ROOM, DOORS, LX, roomAt } from './siderooms.js';
import { Room, big, plate, small } from './roomkit.js';
import { buildStore, makeStore, photographer } from './store.js';
import { buildParkour, makeParkour } from './parkour.js';
import { buildSkate, makeSkate } from './skate.js';
import { buildHang, makeHang, makeJukebox } from './hangout.js';
import { makeMirrors, seen } from './mirror.js';
import { dressUp, wearMats } from './wear.js';
import { buildMine, makeMine } from './mine.js';
import { DOOR } from './minecave.js';
const PI = Math.PI;
// ctx: scene, renderer, camera, mats, env, lobby, shop, player, ctrl, army, audio, fx, look, keys, opt, LU, SHO, EYE, pushOut, xr(), held(c, i), buzz(c, a, ms), store, wear(), placeRig(), say, beasts
export function makeAnnex(ctx) {
  const { scene, mats, env, lobby, shop, player, ctrl, audio, renderer } = ctx; wearMats(env); const shopR = buildStore(scene, mats, env), P = buildParkour(scene, mats), K = buildSkate(scene, mats), H = buildHang(scene, mats), D = buildMine(scene, mats, ctx.T), rooms = [shopR.R.G, P.R.G, K.R.G, H.R.G, D.G, D.R.G];
  // signs and couches in the lobby itself
  const L = new Room(scene, mats, [[-7, 3.6, -3.5], [0, 3.6, -3.5], [7, 3.6, -3.5], [-7, 3.6, 3.5], [0, 3.6, 3.5], [7, 3.6, 3.5]], 5.2, 15); L.lampsOut = () => L; L.couch(3.5, 1.5, -PI / 2, 0x7d3b2c).couch(1.7, -.85, 0, 0x7d3b2c); for (const s of [-1, 1]) L.put('wood', new THREE.BoxGeometry(.1, 2.36, .12).translate(-12.37, 1.24, -1.75 + s * .86), 0xb08a4a, .8); L.put('wood', new THREE.BoxGeometry(.1, .14, 1.84).translate(-12.37, 2.38, -1.75), 0xb08a4a, .8); L.build(); L.G.children.filter(m => m.isInstancedMesh).forEach(m => L.G.remove(m)); rooms.push(L.G);
  L.sign(2.5, .8, -12.46, DOORS.h + .62, (DOORS.shop[0] + DOORS.shop[1]) / 2, PI / 2, big('SHOP', 260)); L.sign(2.7, .8, -12.46, DOORS.h + .62, (DOORS.hang[0] + DOORS.hang[1]) / 2, PI / 2, big('HANGOUT', 190)); L.sign(1.3, .26, -12.46, 2.74, -1.75, PI / 2, (g, w, h) => { plate(g, w, h); small(g, 'Version ' + (window.GAME?.v || '?'), w / 2, h / 2 + 4, 110, '#f4ecd8', w - 60); }, 768);
  const mirrors = makeMirrors(scene, { player, camera: ctx.camera, ctrl, xr: ctx.xr, army: ctx.army, renderer, SHO: ctx.SHO }); mirrors.add(1.6, 2.2, -12.34, 1.2, -1.75, PI / 2); mirrors.add(...shopR.mirror);
  // mirrors show these
  const light = () => { for (const G of [...rooms, lobby.G]) seen(G); for (const k in ctx.army.sets[0]) for (const t of ctx.army.sets) seen(t[k]); for (const b of H.balls) seen(b.m); seen(K.G); for (const s of ctx.stands) if (roomAt(s.p.x, s.p.z) === 'shop') seen(s.G); mirrors.ready(); store.photos(ctx.xr); };
  let lit = false, formOn = false;
  const S = { shopAt: null, page: false }, store = makeStore({ scene, shop, audio, mirrors, onWear: () => ctx.wear(), beasts: ctx.beasts }); store.photo = photographer(renderer); store.where = () => S.where; S.store = store; S.mirrors = mirrors;
  const place = (x, y, z) => { player.pos.set(x, y + .02, z); player.vel.set(0, 0, 0); for (const c of ctrl) { c.anchor = c.tip = null; } ctx.trail.length = 0; ctx.placeRig(); }, shift = (x, y, z) => { if (ctx.xr()) { ctx.rig.position.x += x; ctx.rig.position.y += y; ctx.rig.position.z += z; ctx.rig.updateMatrixWorld(true); ctx.camera.getWorldPosition(player.head); } else ctx.placeRig(); };
  player.carried = shift; player.boing = v => { player.vel.y = v; for (const c of ctrl) { c.anchor = null; c.tip = null; } };
  const park = S.park = makeParkour({ P, player, ctrl, store: ctx.store, audio, fx: ctx.fx, place, buzz: ctx.buzz, win: c => store.win(c) }), skate = S.skate = makeSkate({ A: K, player, ctrl, camera: ctx.camera, keys: ctx.keys, look: ctx.look, xr: ctx.xr, held: ctx.held, audio, buzz: ctx.buzz, pushOut: ctx.pushOut, EYE: ctx.EYE, place: shift, LU: ctx.LU, opt: ctx.opt }), hang = S.hang = makeHang({ A: H, player, ctrl, camera: ctx.camera, xr: ctx.xr, held: ctx.held, audio, fx: ctx.fx, buzz: ctx.buzz }), juke = S.juke = makeJukebox(audio);
  lobby.boards.push(...shopR.items, H.juke, K.rack, ...D.boards); const mine = S.mine = makeMine({ A: D, player, camera: ctx.camera, trade: ctx.trade, shop, audio, fx: ctx.fx, xr: ctx.xr, buzz: ctx.buzz, ctrl }); S.hoop = H.score;
  const dressMe = team => dressUp(scene, 'me', store.shown(), 0, shop.trying('outfit'));
  S.extra = () => dressMe(0); S.friend = (w, team, outfit) => dressUp(scene, 'pal', w, team, outfit); S.worn = store.worn; // for army.look
  S.dressed = () => { mirrors.wear(store.shown(), shop.trying('outfit')); const k = ctx.form?.() || null, b = store.beasts.find(b => b.key === k); if (b && (!mirrors.dressedAs || formOn)) { mirrors.costume(b.made ||= b.make()); formOn = true; } else if (!b && formOn) { mirrors.costume(null); formOn = false; } }; // the makers' monster skins show in the mirror too
  S.pick = (q, open) => { if (q.mine) mine.pick(q); else if (q.store) { store.tab = ctx.tabOf(q.store); store.sel = q.store; open('store'); } else if (q.juke) { H.setSong(juke.next()); audio.click(900); } else if (q.skate) { if (!skate.on) skate.take(ctx.xr() ? q.by || null : null); } };
  S.menu = close => store.menu(() => { store.open = false; store.sel = null; close(); });
  S.closed = () => { if (store.open) { store.open = false; store.sel = null; ctx.wear(); } };
  // E on the computer. true = used
  S.use = () => { if (skate.on) { skate.drop(); return true; } return hang.hold ? hang.use() : false; }; S.use2 = () => hang.use();
  S.drive = dt => skate.tick(dt, S.on);
  let fb = null; skate.board = K.G; S.palBoard = l => { if (!l) { if (fb) fb.visible = false; return; } if (!fb) { fb = K.G.clone(); ctx.scene.add(fb); } fb.visible = true; fb.position.set(l[0], l[1], l[2]); if (Math.hypot(l[3], l[4], l[5], l[6]) > .5) fb.quaternion.set(l[3], l[4], l[5], l[6]).normalize(); };
  // from the lobby you only see a side room through its door. Is that door in front of you (with plenty to spare on both sides)?
  const fw = new THREE.Vector3(), door = d => { const x = player.head.x - LX + 12.5, z = player.head.z; if (x < .9) return true; ctx.camera.getWorldDirection(fw); if (Math.abs(fw.y) > .7) return true; const a = Math.atan2(fw.z, -fw.x), lo = Math.atan2(d[0] - z, x), hi = Math.atan2(d[1] - z, x), q = Math.atan2(Math.sin(a - (lo + hi) / 2), Math.cos(a - (lo + hi) / 2)); return Math.abs(q) < (hi - lo) / 2 + 1.02; };
  const back = d => { const x = player.head.x - LX, z = 8.5 - player.head.z; if (z < .9) return true; ctx.camera.getWorldDirection(fw); if (Math.abs(fw.y) > .7) return true; const a = Math.atan2(fw.x, fw.z), lo = Math.atan2(d[0] - x, z), hi = Math.atan2(d[1] - x, z), q = Math.atan2(Math.sin(a - (lo + hi) / 2), Math.cos(a - (lo + hi) / 2)); return Math.abs(q) < (hi - lo) / 2 + 1.02; }; // the door to the mine
  let clicked = false; S.tick = (dt, on, paused) => { if (on && !lit) { lit = true; light(); } S.on = on && !paused; for (const G of rooms) G.visible = on; for (const b of H.balls) b.m.visible = on; if (!on) { mine.tick(dt, false); if (S.where) { S.where = ''; store.left(); } park.tick(dt, false); if (skate.on) skate.tick(dt, false); if (hang.hold) hang.drop(); mirrors.tick(dt, false); if (juke.on >= 0) { juke.tick(0); } return; }
    const was = S.where; S.where = roomAt(player.pos.x, player.pos.z); if (was === 'shop' && S.where !== 'shop') store.left(); { const w = S.where, x = player.pos.x - LX, z = player.pos.z; shopR.R.G.visible = w === 'shop' || !w && door(DOORS.shop); const away = w === 'shop' || w === 'mine' || !w && !door(DOORS.hang); H.R.G.visible = !away; P.R.G.visible = !away && !!(w || z < 4); K.R.G.visible = !away && !!(w || x < -7 && z < 4); D.G.visible = D.R.G.visible = w === 'mine' || !w && back(DOOR); lobby.G.visible = w !== 'mine' || z < 26; L.G.visible = w !== 'mine'; mine.tick(dt, w === 'mine', paused); for (const b of H.balls) b.m.visible = H.R.G.visible; } /* only the rooms you can see from here */ if (!paused) { park.tick(dt, true); hang.tick(dt, true); if (!ctx.xr() && ctx.look.fire && !clicked && hang.hold) hang.use(); clicked = ctx.look.fire; } mirrors.tick(dt, true);
    const d = player.head.distanceTo(H.jukeAt), beat = juke.tick(Math.min(1, Math.max(0, 1.15 - d / 24))); H.neon.forEach((m, i) => m.material.color.copy(m.userData.c).multiplyScalar(juke.on < 0 ? .55 : .5 + .9 * Math.max(0, beat - i * .12)));
    const q = ctx.look.board; shopR.frame.visible = !!q?.store; if (q?.store) { shopR.frame.position.set(q.x - LX, q.y - .32, q.z - 0); shopR.frame.position.x -= Math.sin(q.yaw) * .004; shopR.frame.position.z -= Math.cos(q.yaw) * .004; shopR.frame.rotation.y = q.yaw; const w = Math.min(.72, q.w - .02) + .06; shopR.frame.scale.set(w, (w - .06) / 2 / .56 + .1, 1); } };
  return S;
}
