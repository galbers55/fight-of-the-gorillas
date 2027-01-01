// The game modes you pick on the right wall of the lobby, and their rules. Numbers are under `modes` in config.js.
import * as THREE from 'three';
import { pushOut, groundH, floorH } from './world.js';
import { clamp } from './util.js';
export const MODES = {
  battle: { name: 'Team Battle', text: ['Your team against', 'the Capuchins'], map: 'beach' },
  monster: { name: 'You Are the Monster', text: ['Catch all the apes you', 'can in 4 minutes'], map: 'town' },
  guns: { name: 'Gun Game', text: ['Knockouts give you', 'the next weapon'], map: 'trench' },
  shot: { name: 'One Shot', text: ['One hit knocks out.', 'You are weaker too'], map: 'swamp' },
  life: { name: 'One Life', text: ['How many can you get', 'before they get you?'], map: 'base' },
  explore: { name: 'Explore', text: ['No enemies.', 'Just look around'], map: 'suburbs' },
};
// the picture on a board: a dark map photo with a drawing on it
export function modeArt(k, g, x, y, w, h, photo) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = '#1b1f16'; g.fillRect(x, y, w, h); if (photo) { const s = Math.max(w / photo.width, h / photo.height); g.drawImage(photo, x + (w - photo.width * s) / 2, y + (h - photo.height * s) / 2, photo.width * s, photo.height * s); }
  g.fillStyle = k === 'monster' ? 'rgba(40,4,4,.72)' : 'rgba(14,17,11,.58)'; g.fillRect(x, y, w, h); g.translate(x + w / 2, y + h / 2); g.scale(h / 200, h / 200); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#f4d58c'; g.lineWidth = 12;
  const line = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }, dot = (a, b, r) => { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); };
  if (k === 'battle') for (const [s, c] of [[-1, '#7fb2e8'], [1, '#e8876a']]) { g.strokeStyle = g.fillStyle = c; line(s * 74, 72, s * 74, -72); g.beginPath(); g.moveTo(s * 74, -72); g.quadraticCurveTo(s * 44, -84, s * 14, -66); g.lineTo(s * 14, -10); g.quadraticCurveTo(s * 44, -28, s * 74, -14); g.fill(); }
  if (k === 'monster') { g.fillStyle = '#ff5a3c'; for (let i = 0; i < 3; i++) { const a = -46 + i * 46; g.beginPath(); g.moveTo(a + 26, -80); g.quadraticCurveTo(a + 16, 0, a - 30, 82); g.quadraticCurveTo(a - 12, 0, a + 26, -80); g.fill(); } }
  if (k === 'guns') { g.fillRect(-92, 34, 50, 34); g.fillRect(-28, 2, 50, 66); g.fillRect(36, -30, 50, 98); line(-80, 6, -4, -32, 54, -70); line(26, -76, 56, -72, 46, -44); }
  if (k === 'shot') { g.beginPath(); g.arc(0, 0, 56, 0, 7); g.stroke(); line(0, -86, 0, -30); line(0, 86, 0, 30); line(-86, 0, -30, 0); line(86, 0, 30, 0); g.fillStyle = '#ff5a3c'; dot(0, 0, 13); }
  if (k === 'life') { g.fillStyle = '#e0452f'; g.beginPath(); g.moveTo(0, 74); g.bezierCurveTo(-120, -10, -66, -92, 0, -38); g.bezierCurveTo(66, -92, 120, -10, 0, 74); g.fill(); g.fillStyle = '#fff3dc'; g.font = '800 84px Saira, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1', 0, 4); }
  if (k === 'explore') { g.beginPath(); g.arc(0, 0, 74, 0, 7); g.stroke(); g.fillStyle = '#ff5a3c'; g.beginPath(); g.moveTo(34, -44); g.lineTo(13, 13); g.lineTo(-13, -13); g.fill(); g.fillStyle = '#f4ecd8'; g.beginPath(); g.moveTo(-34, 44); g.lineTo(13, 13); g.lineTo(-13, -13); g.fill(); }
  g.restore();
}
export function makeModes(ctx) {
  const { game, player, opt, C, audio, store, V } = ctx, R = C.modes, best = { life: 0, caught: 0, ...store.get('best', {}) }, ladder = () => R.ladder.filter(k => C.guns[k]), xr = () => ctx.xr(), botKey = () => xr() ? 'vrBots' : 'bots';
  let home = null, swipe = 0, hitAt = 0, growl = 0, newBest = false, a = V(), f = V(), r = V(), q = new THREE.Quaternion();
  const S = { step: 0, got: 0, caught: 0, left: 0, done: '',
    get now() { return !opt[botKey()] ? 'explore' : MODES[opt.mode] && opt.mode !== 'explore' ? opt.mode : 'battle'; }, // bots off = nobody to fight = explore
    pick(k) { if (!MODES[k]) return; if (k === 'explore') opt[botKey()] = false; else { opt[botKey()] = true; opt.mode = k; } ctx.save(); },
    next() { const l = Object.keys(MODES); S.pick(l[(l.indexOf(S.now) + 1) % l.length]); },
    // a match starts. The gun you picked yourself comes back after a gun game.
    begin(lobby) { if (opt.myGun) { opt.gun = opt.myGun; opt.myGun = null; ctx.save(); } game.mode = lobby || ctx.net.on ? 'battle' : S.now; Object.assign(S, { step: 0, got: 0, caught: 0, left: R.monster.seconds, done: '' }); newBest = false; home = null; if (game.mode === 'guns') { opt.myGun = opt.gun; opt.gun = ladder()[0]; ctx.save(); } },
    // where the monster wakes up: in the middle of the map
    place(map) { const p = R.monster.start[map]; if (game.mode !== 'monster' || !p) return null; const t = { x: p[0], z: p[1] }; pushOut(t, groundH(t.x, t.z), .6, 1.6, true); home = t; return t; },
    ready() { if (game.mode !== 'monster' || !home) return; const spots = []; while (spots.length < R.monster.apes) { const p = spot(spots, 12); if (!p) break; spots.push(p); } ctx.army.hunt(spots, home, R.monster); S.left = R.monster.seconds; player.slung = true; player.held = false; },
    get hunting() { return game.mode === 'monster' && game.state === 'play' && game.map !== 'lobby'; },
    size() { return S.hunting ? R.monster.size : 0; },
    knock() { // you knocked somebody out
      if (game.mode === 'monster') { S.caught++; audio.spook(0, player.head); }
      if (game.mode === 'guns' && ++S.got >= R.perGun) { S.got = 0; if (++S.step >= ladder().length) return end(true); opt.gun = ladder()[S.step]; ctx.newGun(opt.gun); } },
    hurt(d) { return game.mode === 'shot' ? d * R.shotHurt : d; },
    over() { if (game.mode !== 'life') return false; end(false); return true; }, // your one life is gone
    tick(dt) { if (S.end) { const f = S.end; S.end = null; f(); return; } if (!S.hunting || !game.live) return; S.left -= dt; if (S.left <= 0) { S.left = 0; return end(false); } swipe = Math.max(0, swipe - dt * 3.2); claw(dt); for (const m of ctx.army.prey) if (m.dead && m.respawn < -2) { const p = spot([], 24); if (p) ctx.army.turnUp(m, p); } if ((growl -= dt) < 0) { growl = 11 + Math.random() * 9; audio.growl(.5); } },
    clock() { return S.hunting ? `${S.left / 60 | 0}:${String(Math.floor(S.left % 60)).padStart(2, '0')}` : game.mode === 'guns' ? `Gun ${Math.min(S.step + 1, ladder().length)}/${ladder().length}` : game.mode === 'life' ? 'One life' : null; },
    ammo() { return S.hunting ? `${S.caught}` : null; }, name() { return S.hunting ? 'Apes caught' : null; },
    hands(hand, hand2, cam, dt) { if (xr()) return; // on the computer you see your claws, and a click swipes them
      cam.getWorldQuaternion(q); const z = player.size, w = Math.sin(Math.min(1, swipe) * Math.PI); [[hand, -1], [hand2, 1]].forEach(([h, s]) => { h.visible = !player.dead; h.scale.setScalar(z); if (h === hand) h.scale.x = z; h.position.set(s * (.27 - .2 * w), -.25 + .12 * w, -.42 - .26 * w).multiplyScalar(z).applyQuaternion(q).add(player.head); h.quaternion.copy(q).multiply(r0.setFromEuler(e0.set(.35 + w * .5, s * (.25 + .5 * w), -s * .5))); h.userData.fingers(.25 + .3 * w, .25 + .3 * w, .2, dt); }); },
    result() { const t = s => `${s / 60 | 0}:${String(Math.round(s % 60)).padStart(2, '0')}`, B = newBest ? ' That is your best ever!' : '';
      if (game.mode === 'monster') return { title: 'Time is up!', sub: `You caught ${S.caught} ${S.caught === 1 ? 'ape' : 'apes'}.${B || ` Your best is ${best.caught}.`}` };
      if (game.mode === 'guns') return S.done === 'won' ? { title: 'You won the Gun Game!', sub: `Every weapon done in ${t(game.time)}. You were hit out ${player.deaths} times.` } : { title: 'Gun Game over', sub: `You got to weapon ${S.step + 1} of ${ladder().length}.` };
      if (game.mode === 'life') return { title: `${player.kills} ${player.kills === 1 ? 'knockout' : 'knockouts'}!`, sub: B ? B.trim() : `Your best with one life is ${best.life}.` }; return null; },
  };
  function spot(taken, min) { const deep = ctx.dive(home.x); for (let i = 0; i < 60; i++) { const w = Math.random() * 6.283, d = min + Math.sqrt(Math.random()) * (R.monster.area - min - 2), p = { x: home.x + Math.cos(w) * d, z: home.z + Math.sin(w) * d }, y = groundH(p.x, p.z), o = { ...p }; if (!deep && y < -.25 || !ctx.inside(p.x, p.z) || Math.hypot(p.x - player.pos.x, p.z - player.pos.z) < Math.min(min, 16)) continue; pushOut(o, y, .5, 1.1, true); if (Math.hypot(o.x - p.x, o.z - p.z) > .02 || floorH(p.x, p.z, y + .3) > y + .4) continue; if (taken.some(s => Math.hypot(s.x - p.x, s.z - p.z) < 2.5)) continue; return p; } return null; } // a free place for an ape
  const e0 = new THREE.Euler(), r0 = new THREE.Quaternion();
  function end(won) { if (S.done) return; S.done = won ? 'won' : 'lost'; const m = game.mode; if (m === 'life' && player.kills > best.life) { best.life = player.kills; newBest = true; } if (m === 'monster' && S.caught > best.caught) { best.caught = S.caught; newBest = true; } store.set('best', best); S.end = ctx.endMatch; } // ends at the next step, never in the middle of a hit
  // catching: in the headset touch an ape with a hand, on the computer click close to one
  function claw(dt) {
    const Z = player.size; if (xr()) { for (const c of ctx.ctrl) if (c.src) for (const m of ctx.army.prey) if (!m.dead && Math.hypot(c.pos.x - m.p.x, c.pos.z - m.p.z) < .34 + .14 * Z && c.pos.y > m.p.y - .1 && c.pos.y < m.p.y + 1.05 + .1 * Z) { got(m, c); } return; }
    if (ctx.look.fire && !ctx.look.noFire && !(hitAt > 0)) { hitAt = .42; swipe = 1; audio.shot('knife', null); ctx.camera.getWorldDirection(f); let w = null, bd = 1.35 * Z + .5; for (const m of ctx.army.prey) { if (m.dead) continue; a.set(m.p.x - player.head.x, m.p.y + .5 - player.head.y, m.p.z - player.head.z); const d = a.length(); if (d < bd && (a.x * f.x + a.z * f.z) / (Math.hypot(a.x, a.z) * Math.hypot(f.x, f.z) + .001) > .55) { bd = d; w = m; } } if (w) got(w); } hitAt -= dt; }
  function got(m, c) { r.set(m.p.x - player.head.x, 0, m.p.z - player.head.z).normalize(); if (opt.blood) ctx.blood({ x: m.p.x, y: m.p.y + .55, z: m.p.z }, { x: -r.x, y: .3, z: -r.z }); ctx.army.hurt(m, 999, false, true, r.clone()); if (c) ctx.buzz(c, 1, 120); else ctx.mark(); }
  return S;
}
