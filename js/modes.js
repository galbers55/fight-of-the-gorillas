// The game modes you pick on the right wall of the lobby, and their rules. Numbers are under `modes` in config.js.
import { pushOut, groundH, floorH } from './world.js';
import { clamp } from './util.js';
export const MODES = {
  battle: { name: 'Team Battle', text: ['Your team against', 'the Capuchins'], map: 'beach' },
  monster: { name: 'Monster Mode', text: ['Somebody random is the', 'robot rat. Maybe you!'], map: 'town' },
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
  if (k === 'monster') { g.fillStyle = '#8b8178'; for (const q of [-1, 1]) { dot(q * 52, -48, 34); } g.fillStyle = '#9c5a4a'; for (const q of [-1, 1]) dot(q * 52, -48, 21); g.fillStyle = '#6d665e'; g.beginPath(); g.moveTo(-62, -30); g.quadraticCurveTo(0, -78, 62, -30); g.quadraticCurveTo(50, 40, 0, 72); g.quadraticCurveTo(-50, 40, -62, -30); g.fill(); g.fillStyle = '#ff3a1c'; dot(-27, -8, 12); dot(27, -8, 12); g.fillStyle = '#b06a5c'; dot(0, 52, 11); g.fillStyle = '#efe6cf'; g.fillRect(-11, 64, 10, 24); g.fillRect(1, 64, 10, 24); g.lineWidth = 7; g.strokeStyle = '#c9c9c6'; g.beginPath(); g.arc(104, 44, 30, 0, 7); g.stroke(); for (let i = 0; i < 10; i++) { const a = i * .628; line(104 + Math.cos(a) * 30, 44 + Math.sin(a) * 30, 104 + Math.cos(a + .25) * 43, 44 + Math.sin(a + .25) * 43); } }
  if (k === 'guns') { g.fillRect(-92, 34, 50, 34); g.fillRect(-28, 2, 50, 66); g.fillRect(36, -30, 50, 98); line(-80, 6, -4, -32, 54, -70); line(26, -76, 56, -72, 46, -44); }
  if (k === 'shot') { g.beginPath(); g.arc(0, 0, 56, 0, 7); g.stroke(); line(0, -86, 0, -30); line(0, 86, 0, 30); line(-86, 0, -30, 0); line(86, 0, 30, 0); g.fillStyle = '#ff5a3c'; dot(0, 0, 13); }
  if (k === 'life') { g.fillStyle = '#e0452f'; g.beginPath(); g.moveTo(0, 74); g.bezierCurveTo(-120, -10, -66, -92, 0, -38); g.bezierCurveTo(66, -92, 120, -10, 0, 74); g.fill(); g.fillStyle = '#fff3dc'; g.font = '800 84px Saira, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1', 0, 4); }
  if (k === 'explore') { g.beginPath(); g.arc(0, 0, 74, 0, 7); g.stroke(); g.fillStyle = '#ff5a3c'; g.beginPath(); g.moveTo(34, -44); g.lineTo(13, 13); g.lineTo(-13, -13); g.fill(); g.fillStyle = '#f4ecd8'; g.beginPath(); g.moveTo(-34, 44); g.lineTo(13, 13); g.lineTo(-13, -13); g.fill(); }
  g.restore();
}
export function makeModes(ctx) {
  const { game, player, opt, C, audio, store, V } = ctx, Q = C.modes, R = Q.monster, best = { life: 0, caught: 0, ...store.get('best', {}) }, ladder = () => Q.ladder.filter(k => C.guns[k]), xr = () => ctx.xr(), botKey = () => xr() ? 'vrBots' : 'bots';
  let home = null, who = null, newBest = false;
  const S = { step: 0, got: 0, caught: 0, left: 0, done: '',
    get now() { return opt.monster ? 'monster' : !opt[botKey()] ? 'explore' : MODES[opt.mode] && opt.mode !== 'explore' && opt.mode !== 'monster' ? opt.mode : 'battle'; }, // bots off = nobody to fight = explore
    pick(k) { if (!MODES[k]) return; if (k === 'monster') { opt.monster = !opt.monster; if (!opt.monster && ctx.only(opt.map)) opt.map = 'beach'; ctx.save(); return; } opt.monster = false; if (ctx.only(opt.map)) opt.map = 'beach'; if (k === 'explore') opt[botKey()] = false; else { opt[botKey()] = true; opt.mode = k; } ctx.save(); },
    next() { const l = Object.keys(MODES).filter(k => k !== 'monster'); S.pick(l[(l.indexOf(S.now) + 1) % l.length]); },
    // a match starts. The gun you picked yourself comes back after a gun game.
    begin(lobby) { if (opt.myGun) { opt.gun = opt.myGun; opt.myGun = null; ctx.save(); } const N = ctx.net; game.mode = lobby ? 'battle' : N.on ? N.monster ? 'monster' : 'battle' : S.now; ctx.rat.stop(); who = null; if (game.mode === 'monster' && !N.puppet) { const c = Math.random(); who = N.on ? ['me', 'friend', 'bot'][Math.random() * 3 | 0] : c < R.youChance ? 'me' : 'bot'; } Object.assign(S, { step: 0, got: 0, caught: 0, left: R.seconds, done: '' }); newBest = false; home = null; if (game.mode === 'guns') { opt.myGun = opt.gun; opt.gun = ladder()[0]; ctx.save(); } },
    // where the monster wakes up: in the middle of the map
    place(map) { const p = R.start[map]; if (game.mode !== 'monster' || !p) return null; const t = { x: p[0], z: p[1] }; if (p.length > 2) t.y = p[2]; pushOut(t, p[2] ?? groundH(t.x, t.z), .6, 1.6, true); home = t; if (who === 'me' || S.hunting) return t; for (const d of [26, 20, 14, 8]) { const q = spot([], d, ctx.rat.on ? ctx.rat.p : home); if (q) return q; } return t; },
    ready() { if (game.mode !== 'monster' || !home) return; const spots = []; while (spots.length < R.apes) { const p = spot(spots, 12); if (!p) break; spots.push(p); } ctx.army.hunt(spots, home, R); S.left = R.seconds; if (!ctx.net.puppet) crown(who); },
    get on() { return game.mode === 'monster' && game.state === 'play' && game.map !== 'lobby'; }, get hunting() { return S.on && ctx.rat.me; }, // on = Monster Mode, hunting = I am the rat
    crowned(w, k) { if (S.on && ctx.net.puppet) crown(w === 1 ? 'me' : w === 0 ? 'friend' : 'bot', k); }, // the other device picked
    size() { return S.hunting ? R.size : S.on ? 1 : 0; },
    knock() { // you knocked somebody out
      if (game.mode === 'monster') S.caught++;
      if (game.mode === 'guns' && ++S.got >= Q.perGun) { S.got = 0; if (++S.step >= ladder().length) return end(true); opt.gun = ladder()[S.step]; ctx.newGun(opt.gun); } },
    hurt(d) { return game.mode === 'shot' ? d * Q.shotHurt : d; },
    over() { if (game.mode !== 'life') return false; end(false); return true; }, // your one life is gone
    tick(dt) { if (S.end) { const f = S.end; S.end = null; f(); return; } if (!S.on || !(ctx.net.on ? game.running : game.live)) return; S.left = Math.max(0, R.seconds - game.time); if (S.left <= 0) { if (!ctx.net.puppet) end(false); return; } if (S.say && game.time > 1) { ctx.say(S.say, 4, true); S.say = ''; } if (!ctx.net.puppet) for (const m of ctx.army.prey) if (m.dead && m.respawn < -2) { const p = spot([], 20, ctx.rat.p); if (p) ctx.army.turnUp(m, p); } },
    clock() { return S.on ? `${S.left / 60 | 0}:${String(Math.floor(S.left % 60)).padStart(2, '0')}` : game.mode === 'guns' ? `Gun ${Math.min(S.step + 1, ladder().length)}/${ladder().length}` : game.mode === 'life' ? 'One life' : null; },
    ammo() { return S.hunting ? `${S.caught}` : null; }, name() { return S.hunting ? 'Apes caught' : null; },
    result() { const t = s => `${s / 60 | 0}:${String(Math.round(s % 60)).padStart(2, '0')}`, B = newBest ? ' That is your best ever!' : '';
      if (game.mode === 'monster') { const x = ctx.rat, n = player.deaths; if (x.role === 'me') return { title: 'Time is up!', sub: `You were the robot rat and caught ${S.caught} ${S.caught === 1 ? 'ape' : 'apes'}.${B || ` Your best is ${best.caught}.`}` }; return { title: n ? 'Time is up!' : 'You got away!', sub: `${x.nick || x.name} was the robot rat and made ${x.total} catches. ${n ? `It got you ${n} ${n === 1 ? 'time' : 'times'}.` : 'It never got you!'}` }; }
      if (game.mode === 'guns') return S.done === 'won' ? { title: 'You won the Gun Game!', sub: `Every weapon done in ${t(game.time)}. You were hit out ${player.deaths} times.` } : { title: 'Gun Game over', sub: `You got to weapon ${S.step + 1} of ${ladder().length}.` };
      if (game.mode === 'life') return { title: `${player.kills} ${player.kills === 1 ? 'knockout' : 'knockouts'}!`, sub: B ? B.trim() : `Your best with one life is ${best.life}.` }; return null; },
  };
  function crown(w, k) { who = w; let m = null; ctx.rat.begin(w, home); if (w === 'bot') { const l = ctx.army.men.filter(m => !m.human && m.prey && !m.dead && !(ctx.net.on && !m.team && m.i === 5)); m = k !== undefined ? ctx.army.men[k] : l[Math.random() * l.length | 0]; ctx.rat.isBot(m); } if (!ctx.net.puppet) ctx.net.ratIs(w === 'me' ? 0 : w === 'friend' ? 1 : 2, m ? ctx.army.men.indexOf(m) : -1); else if (w === 'me') ctx.move(); if (w === 'me') { player.slung = true; player.held = false; } S.say = w === 'me' ? 'You are the ROBOT RAT! Catch everybody!' : `${ctx.rat.name} is the robot rat! Run and hide!`; }
  function spot(taken, min, from = home) { { const L = ctx.spots(); if (L) { const X = ctx.cx(); for (let i = 0; i < 90; i++) { const q = L[Math.random() * L.length | 0], p = { x: X + q[0], y: q[1], z: q[2] }; if (Math.hypot(p.x - from.x, p.z - from.z, ((p.y || 0) - (from.y || 0)) * 3) < min || taken.some(s => Math.hypot(s.x - p.x, s.z - p.z) < 2 && Math.abs(s.y - p.y) < 2)) continue; return p; } return null; } } const deep = ctx.dive(home.x); for (let i = 0; i < 60; i++) { const w = Math.random() * 6.283, d = Math.sqrt(Math.random()) * (R.area - 2), p = { x: home.x + Math.cos(w) * d, z: home.z + Math.sin(w) * d }, y = groundH(p.x, p.z), o = { ...p }; if (!deep && y < -.25 || !ctx.inside(p.x, p.z) || Math.hypot(p.x - from.x, p.z - from.z) < min) continue; pushOut(o, y, .5, 1.1, true); if (Math.hypot(o.x - p.x, o.z - p.z) > .02 || floorH(p.x, p.z, y + .3) > y + .4) continue; if (taken.some(s => Math.hypot(s.x - p.x, s.z - p.z) < 2.5)) continue; return p; } return null; } // a free place for an ape
  function end(won) { if (S.done) return; S.done = won ? 'won' : 'lost'; const m = game.mode; if (m === 'life' && player.kills > best.life) { best.life = player.kills; newBest = true; } if (m === 'monster' && S.caught > best.caught) { best.caught = S.caught; newBest = true; } store.set('best', best); S.end = ctx.endMatch; } // ends at the next step, never in the middle of a hit
  return S;
}
