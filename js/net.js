// Playing with a friend in a private room. The two devices talk straight to each other; a free helper service only introduces them.
// Who decides what: you decide where you are and when you are knocked out. The player who made the room ("host") runs the computer soldiers, the clock and the score.
import { clamp } from './util.js';
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', LEN = 6, APP = 'fight-of-the-gorillas/rooms-1', RATE = 1 / 20;
export const CODE = { abc: ABC, len: LEN, show: c => (c.slice(0, 3) + ' ' + c.slice(3)).trim() };
export const NICK = ['Banana Boss', 'Turbo Tummy', 'Captain Coconut', 'Mango Muncher', 'Sir Wobble', 'Jungle Jet', 'Thunder Thumbs', 'Silver Sneeze', 'Rocket Monkey', 'King Kaboom', 'Noodle Arms', 'Big Belly Bob'];
const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(LEN)), v => ABC[v % ABC.length]).join('');

// The room's real name is worked out slowly from the code, so nobody can guess rooms by trying lots of codes.
async function secret(code) { const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(code), 'PBKDF2', false, ['deriveBits']), b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode(APP), iterations: 400000 }, k, 384)), h = a => Array.from(a, v => v.toString(16).padStart(2, '0')).join(''); return [h(b.slice(0, 16)), h(b.slice(16))]; }
async function p2p(code, on) {
  const { joinRoom } = await import('../lib/trystero.min.js'), [id, password] = await secret(code), room = joinRoom({ appId: APP, password, maxUsers: 2, identity: 'none', ...(globalThis.__relay ? { relayConfig: { urls: globalThis.__relay } } : {}) }, id);
  const J = room.makeAction('msg'), S = room.makeAction('men'); let peer = null;
  room.onPeerJoin(({ peerId }) => { if (peer) return; peer = peerId; on.join(); }); room.onPeerLeave(({ peerId }) => { if (peerId === peer) { peer = null; on.leave(); } }); room.onError(e => on.error(e.code)); room.onPeerStream((s, { peerId }) => { if (peerId === peer) on.stream(s); });
  J.onMessage((d, { peerId }) => { if (peerId === peer) on.msg(d); }); S.onMessage((d, { peerId }) => { if (peerId === peer) on.men(new Int16Array(d instanceof ArrayBuffer ? d.slice(0) : new Uint8Array(d.buffer, d.byteOffset, d.byteLength).slice().buffer)); });
  return { send: d => { J.send(d).catch(() => {}); }, men: a => { S.send(new Uint8Array(a.buffer)).catch(() => {}); }, stream: s => room.addStream(s), close: () => room.leave() };
}

export function makeNet(ctx) { // ctx: game, player, army, drive, fx, audio, V, hurtMe, credit, startMatch, endMatch, toMenu, redraw, me(), gun(), yaw(), friendLook(l)
  const { game, player, fx, audio, V } = ctx, a = V(), b = V(); let link = null, out = [], t = 0, tMen = 0, tClock = 0, quiet = 0, tries = 0, mic = null; const el = document.createElement('audio'); el.autoplay = true;
  const N = { state: 'off', code: '', host: false, friend: null, mode: 'team', bots: true, mods: true, friendMaker: false, blocked: 0, on: false, note: '', man: null, mic: false, heard: false, abc: '',
    get puppet() { return N.on && !N.host; }, // the friend's device runs the computer soldiers for us
    get here() { return !!N.friend; },
    async open(code) { N.leave(); const n = ++tries; N.host = !code; N.code = code || newCode(); N.state = 'joining'; N.note = ''; ctx.redraw(); try { const l = await (N.transport || p2p)(N.code, on); if (n !== tries) { l.close(); return; } link = l; if (N.state === 'joining') N.state = 'waiting'; if (N.pending) { N.pending = false; on.join(); } setTimeout(() => { if (n === tries && !N.friend && N.state === 'waiting' && !N.host) { N.note = 'Nobody is in that room yet. Check the code with your friend.'; ctx.redraw(); } }, 25000); } catch (e) { if (n !== tries) return; N.state = 'off'; N.note = 'The room could not open here. Check your internet and try again.'; } ctx.redraw(); },
    leave() { tries++; if (N.on) N.stop(); N.friendMaker = false; N.theirs = asked = ''; if (link) { try { link.close(); } catch {} } link = null; N.pending = false; N.state = 'off'; N.friend = null; N.code = ''; N.note = ''; N.heard = false; out = []; if (mic) { for (const k of mic.getTracks()) k.stop(); mic = null; } N.mic = false; el.srcObject = null; },
    async voice() { if (mic) { N.mic = !N.mic; for (const k of mic.getAudioTracks()) k.enabled = N.mic; return ctx.redraw(); } const l = link; if (!l) return; try { const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); if (l !== link) { for (const k of s.getTracks()) k.stop(); return; } mic = s; N.mic = true; if (N.friend) l.stream(s).catch(() => {}); } catch { N.note = 'The microphone is blocked. Allow it for this page, then try again.'; } ctx.redraw(); },
    options() { say('o', N.mode, N.bots, N.mods); flush(); },
    go() { if (!N.host || !N.friend) return; N.round = (N.round || 0) + 1; const side = N.mode === 'duel' ? N.round % 2 : 0; say('g', N.mode, N.bots, side, N.mods); flush(); begin(N.mode === 'duel' ? 1 - side : 0); }, // against each other: you swap sides every battle
    stop() { N.on = false; const m = N.man; N.man = null; game.side = 0; if (m) ctx.army.freeHuman(m); if (N.car) { N.car.far = false; N.car = null; } },
    quit() { if (!N.on) return; say('l'); flush(); N.stop(); },
    end() { if (N.on && N.host) { say('e', ...game.score); flush(); } N.stop(); },
    // things that happen in the battle and that the friend must know about
    hit(dmg, head, d) { say('x', r(dmg), head ? 1 : 0, r(d.x), r(d.z)); }, botHit(k, dmg, head, d) { say('b', k, r(dmg), head ? 1 : 0, r(d.x), r(d.y || 0), r(d.z)); }, died(by) { say('d', by ? 1 : 0); }, harm(v, d, end) { say('j', v.id, r(d), end ? 1 : 0); }, crash(v, p) { say('w', v.id, ...xyz(p)); }, spawn(kind, x, z, yaw, id) { say('n', kind, r(x), r(z), r(yaw), id); }, unspawn() { say('u'); }, beam(p, q) { if (N.on) say('z', ...xyz(p), ...xyz(q)); },
    shot(p, v, o) { if (!N.on || o.ghost || (!o.mine && N.puppet)) return; const sp = o.mine ? player.ride ? { tank: 'rocket', jet: 'rocket', heli: 'lmg', jeep: 'lmg' }[player.ride.kind] : ctx.gun() : o.dmg >= 15 ? 'lmg' : o.dmg <= 5 ? 'smg' : 'rifle'; say('f', ...xyz(p), ...xyz(v), sp, o.blast || 0, o.mine ? 0 : o.dmg, o.team, o.life || 2.2); },
    update(dt) {
      if (!link || !N.friend) return; if ((quiet += dt) > 4 && N.on && N.man && !N.man.dead) N.man.to && (N.man.to.run = false); t += dt; if (t < RATE) return; t %= RATE; if ((tLook += RATE) > .25) { tLook = 0; const l = ctx.me(), s = JSON.stringify(l); if (s !== told) { told = s; say('i', l); } }
      if (N.on) { const p = player.pos, v = player.ride; say('p', r(p.x), r(ctx.feet()), r(p.z), r(ctx.yaw()), r(ctx.squat()), (player.dead ? 1 : 0) | (player.moving ? 2 : 0), v ? v.id : -1, r(player.size), player.sit ? player.sit.v.id : -1, player.sit ? player.sit.i : 0); if (ctx.drive.honked) { ctx.drive.honked = false; say('y'); } if (v) say('v', r(v.p.x), r(v.p.y), r(v.p.z), r(v.yaw), r(v.pitch), r(v.roll), r(v.ty || 0), r(v.tp || 0));
        if (N.host) { if ((tMen += RATE) > .066 && game.bots) { tMen = 0; link.men(ctx.army.pack()); } if ((tClock += RATE) > .25) { tClock = 0; say('c', r(game.time), ...game.score); } } }
      flush(); } };
  const r = v => Math.round(v * 1000) / 1000, xyz = p => [r(p.x), r(p.y), r(p.z)], say = (...m) => { if (N.friend || m[0] === 'h') out.push(m); }, flush = () => { if (link && out.length) { link.send(out); out = []; } };
  function begin(side) { if (N.on) N.stop(); N.on = true; fair.reset(); game.side = side; ctx.startMatch(); const team = N.mode === 'duel' ? 1 - side : 0; N.man = ctx.army.addHuman(team, N.friend.name); ctx.dress(N.friend, N.man); }
  // what my friend has on: colors, skin, gun, gun wrap and bullet trail. Only things that really exist in the shop.
  const worn = l => { const c = v => num(v, 0, 11) | 0, it = t => typeof l[t] === 'string' && ctx.sold(t, l[t]) ? l[t] : null; return { name: NICK[num(l.n, 0, NICK.length - 1) | 0], fur: [0, 1, 2].map(i => Math.min(9, c(l.fur?.[i]))), helm: Math.min(ctx.paints - 1, c(l.helm)), armor: Math.min(ctx.paints - 1, c(l.armor)), skin: it('skin'), outfit: it('outfit'), wrap: it('wrap'), trail: it('trail'), gun: typeof l.gun === 'string' && Object.hasOwn(ctx.C.guns, l.gun) ? l.gun : 'tommy', slung: !!l.slung }; }; let told = '', tLook = 0;
  // ---------- anti-cheat: this device checks everything the other one claims ----------
  // A hit counts only if a real shot was seen first, it is not stronger than our strongest weapon, and nobody shoots faster than our fastest gun or jumps across the map.
  const fair = { shots: [], fast: 60, at: 0, close: 0, bad: 0, last: null, now: () => performance.now() / 1000,
    reset() { this.shots = []; this.fast = 60; this.at = this.now(); this.close = this.bad = 0; this.last = null; N.blocked = 0; },
    block(why) { N.blocked++; N.why = why; ctx.caught(why); return false; },
    shot(boom) { const n = this.now(); this.fast = Math.min(60, this.fast + (n - this.at) * 32); this.at = n; if (this.fast < 1) return this.block('Too many shots'); this.fast--; for (let i = boom ? 14 : 1; i--;) this.shots.push(n + (boom ? 5 : 3)); return true; },
    car(d) { const n = this.now(); this.hull = Math.min(1600, (this.hull ?? 1600) + (n - (this.hullAt || n)) * 500); this.hullAt = n; if (n < this.bad) return false; if (n - this.at > 6 || this.hull < d) return this.block('A vehicle hit without a shot'); this.hull -= d; return true; }, // hits on vehicles: a real shot just before, and not more than any gun can do
    hit(dmg, p) { const n = this.now(), m = N.man, near = m && Math.hypot(m.p.x - p.x, m.p.z - p.z) < 12; if (n < this.bad) return this.block('Moved too fast'); if (!(dmg > 0) || dmg > (near ? 300 : 100)) return this.block('A hit that was too strong'); this.shots = this.shots.filter(t => t > n); if (this.shots.length) { this.shots.shift(); return true; } if (near && n - this.close > .12) { this.close = n; return true; } return this.block('A hit without a shot'); } }; // close by: knife, or run over by a tank
  function watch(x, z, fl, v) { const n = fair.now(), L = fair.last; fair.last = { x, z, n, free: !!(fl & 1) || !!v, since: L && !(fl & 1) && !v ? (L.free ? n : L.since) : n }; if (!L || L.free || fl & 1 || v || n - fair.last.since < 1.5) return; const d = Math.hypot(x - L.x, z - L.z); if (d > 12 + 30 * (n - L.n)) { fair.bad = n + 3; fair.block('Moved too fast'); } }
  let asked = ''; const role = h => '|' + N.code + '|' + (h ? 'host' : 'guest'); // is my friend a real maker? ask a random question that only the maker key can answer
  N.proveIt = async () => { if (!N.theirs || !ctx.maker.on) return; const l = link, s = await ctx.maker.sign(N.theirs + role(N.host)); if (s && l === link) { say('a', s); flush(); } };
  const num = (v, lo, hi) => clamp(Number.isFinite(+v) ? +v : 0, lo, hi), vec = (o, x, y, z, m = 900) => o.set(num(x, -m, m), num(y, -m, m), num(z, -m, m)); // never trust numbers from outside
  const DO = {
    i(l) { if (!N.friend || !l || typeof l !== 'object') return; N.friend = worn(l); if (N.on && N.man) ctx.dress(N.friend, N.man); }, // they changed something
    h(l) { N.friend = worn(l); N.state = 'ready'; N.note = ''; if (N.host) { N.options(); if (game.state === 'play' && N.on) { say('g', N.mode, N.bots, N.mode === 'duel' ? 1 - game.side : 0, N.mods); flush(); } } audio.levelUp(false); ctx.redraw(); },
    q(n) { N.theirs = String(n).slice(0, 60); N.proveIt(); },
    async a(s) { const l = link, m = asked + role(!N.host); if (asked && await ctx.maker.verify(m, String(s).slice(0, 200)) && l === link) { N.friendMaker = true; asked = ''; ctx.redraw(); } },
    o(m, bots, mods) { if (N.host) return; N.mods = mods !== false; N.mode = m === 'duel' ? 'duel' : 'team'; N.bots = !!bots; ctx.redraw(); },
    g(m, bots, side, mods) { if (N.host || !N.friend) return; N.mods = mods !== false; N.mode = m === 'duel' ? 'duel' : 'team'; N.bots = !!bots; begin(side ? 1 : 0); },
    y() { if (N.on && N.car?.kind === 'truck' && fair.now() - (N.beep || 0) > .8) { N.beep = fair.now(); audio.horn(N.car.p); ctx.army.call(N.car); } }, // the truck's horn
    p(x, y, z, yaw, cr, fl, car, size, sv, si) { if (!N.on || !N.man) return; const v = ctx.drive.get(car); if (N.car && N.car !== v) { N.car.far = false; } if (v && v !== N.car) { if (player.ride === v) return; ctx.drive.lend(v); } N.car = v; ctx.army.remote(N.man, { x: num(x, -400, 400), y: num(y, -20, 200), z: num(z, -400, 400), yaw: num(yaw, -99, 99), crouch: num(cr, 0, 1), lift: 0, dead: !!(fl & 1), run: !!(fl & 2) && !v, ride: !!v && !v.K.open, seat: (q => q && q.K.seats && q === player.ride && Number.isInteger(si) && si >= 0 && si < q.K.seats.length ? [q, si] : null)(ctx.drive.get(sv)), size: N.mods && N.friendMaker ? num(size ?? 1, ctx.C.sizes.Small, ctx.C.sizes.Big) : 1 }); watch(x, z, fl, v); },
    v(x, y, z, yaw, pi, ro, ty, tp) { if (N.on && N.car) ctx.drive.move(N.car, [x, y, z, yaw, pi, ro, ty, tp].map(q => num(q, -500, 500))); },
    f(x, y, z, vx, vy, vz, k, blast, dmg, team, life) { if (!N.on) return; vec(a, x, y, z); vec(b, vx, vy, vz); if (b.lengthSq() < 1) return; const bot = dmg > 0; if (bot && N.host) return; if (!bot && !fair.shot(blast > 0)) return; const G = ctx.C.guns[k] || k === 'rifle'; fx.fire(a, b, { pal: !bot, team: team ? 1 : 0, dmg: bot ? num(dmg, 0, 30) : 0, ghost: true, bot, life: num(life, .1, 4), blast: num(blast, 0, 8) }); fx.flash(a, 1); if (G) audio.shot(k, a.clone(), 1); },
    z(x, y, z, q, w, e) { if (!N.on || !fair.shot(false)) return; const p0 = vec(V(), x, y, z), p1 = vec(V(), q, w, e); if (ctx.sees('laser')) { fx.beam(p0, p1); audio.shot('laser', p0, 1); } else { fx.fire(p0, p1.sub(p0).normalize().multiplyScalar(260), { team: N.man?.team ? 1 : 0, dmg: 0, ghost: true, life: 1.5 }); fx.flash(p0, 1); audio.shot('ak47', p0, 1); } },
    n(kind, x, z, yaw, id) { if (N.on && N.mods && N.friendMaker) ctx.spawned(kind, num(x, -202, 202), num(z, -300, 72), num(yaw, -99, 99), id); },
    u() { if (N.on && N.mods && N.friendMaker) ctx.unspawned(); },
    j(i, d, end) { const v = ctx.drive.get(i); d = num(d, 0, 400); if (!N.on || !v || !d) return; if ((N.host || N.mode === 'duel') && !fair.car(d)) return; ctx.harmed(v, d, !!end && v.hp - d < ctx.C.vehicles[v.kind].health * .35); }, // my friend's shots hit a vehicle
    w(i, x, y, z) { const v = ctx.drive.get(i); if (!N.on || !v || v !== N.car || !fair.shot(true)) return; N.car = null; ctx.drive.wreck(v); ctx.crash(vec(V(), x, y, z)); },
    x(dmg) { if (!N.on || !game.canBeShot() || game.side === (N.man?.team ?? game.side)) return; if (fair.hit(dmg, player.pos)) ctx.hurtMe(num(dmg, 0, 300), true); },
    b(k, dmg, head, x, y, z) { if (!N.on || !N.host) return; const m = ctx.army.men[k | 0]; if (!m || m.human || m.dead || !fair.hit(dmg, m.p)) return; if (ctx.army.hurt(m, num(dmg, 0, 300), !!head, false, vec(V(), x, y, z, 1e3))) say('k', head ? 1 : 0); },
    k(head) { if (N.on) ctx.credit(!!head); },
    d(by) { if (!N.on || !N.man) return; if (N.host) game.score[1 - N.man.team] += ctx.C.pointsPerDeath; if (by) ctx.credit(false); },
    c(time, s0, s1) { if (!N.puppet) return; if (Math.abs(game.time - time) > .4) game.time = num(time, 0, 1e5); game.score = [num(s0, 0, 1e5), num(s1, 0, 1e5)]; },
    e(s0, s1) { if (!N.puppet) return; game.score = [num(s0, 0, 1e5), num(s1, 0, 1e5)]; ctx.endMatch(); },
    l() { if (!N.on) return; const guest = !N.host; N.stop(); if (guest) ctx.toMenu(); else N.note = 'Your friend went back to the menu.'; ctx.redraw(); } };
  const on = {
    join() { if (!link) { N.pending = true; return; } quiet = 0; N.friendMaker = false; N.theirs = ''; asked = ctx.maker.question(); out = [['h', ctx.me()], ['q', asked]]; flush(); if (mic) link.stream(mic).catch(() => {}); },
    leave() { const was = N.on; N.friend = null; N.friendMaker = false; N.theirs = asked = ''; N.heard = false; el.srcObject = null; N.stop(); N.state = link ? 'waiting' : 'off'; N.note = 'Your friend left the room.'; if (was && !N.host) ctx.army.takeOver(); ctx.redraw(); },
    msg(list) { quiet = 0; if (!Array.isArray(list)) return; for (const m of list.slice(0, 400)) if (Array.isArray(m) && Object.hasOwn(DO, m[0])) try { DO[m[0]](...m.slice(1)); } catch (e) { console.warn('room message', m[0], e.message); } },
    men(d) { if (N.puppet) ctx.army.unpack(d); }, stream(s) { el.srcObject = s; el.play?.().catch(() => {}); N.heard = true; ctx.redraw(); },
    error(c) { if (c === 'room-full' && !N.friend) { N.note = 'That room already has two players.'; ctx.redraw(); } else if (c === 'peer-connect-failed' && !N.friend) { N.note = 'Your friend is there, but this Wi-Fi blocks the connection. Try another Wi-Fi or a phone hotspot.'; ctx.redraw(); } } };
  N.transportEvents = on; addEventListener('pagehide', () => { if (link) try { link.close(); } catch {} }); return N;
}
