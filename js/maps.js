// The places you can vote for, the small camp you start from when it is not the beach, and the menu pictures.
import * as THREE from 'three';
import { Batch, box, addSolid, groundH } from './world.js';
import { SPOT } from './lobby.js';
import { canvas } from './util.js';
export const MAPS = {
  beach: { name: 'D-Day: Omaha Beach', x: 0, z: 0, yaw: 0 }, // one big map: beach, bunker, wrecked town and the Capuchin base
  arctic: { name: 'Arctic', x: 1300, z: 98, yaw: 0, duel: 'north', hidden: true }, // put away 2027-01-01, still works: snow, igloos and really big mountains
  north: { name: 'Arctic, north side', x: 1296, z: -96, yaw: Math.PI, hidden: true },
  ocean: { name: 'Atlantis', x: 2100, z: 108, y: 1.9, yaw: 0, duel: 'atoll', hidden: true }, // y = you start this high, on the deck of a ship
  atoll: { name: 'Atlantis, other ship', x: 2100, z: -108, y: 1.9, yaw: Math.PI, hidden: true },
  arena: { name: 'Arena', x: 760, z: 46, yaw: 0, duel: 'gate', hidden: true }, // a stone Colosseum
  gate: { name: 'Arena, other gate', x: 760, z: -46, yaw: Math.PI, hidden: true },
  trench: { name: 'The Trenches', x: 2700, z: 96, yaw: 0, duel: 'trench2' }, // mud, barbed wire and two long trench lines
  trench2: { name: 'The Trenches, other side', x: 2700, z: -96, yaw: Math.PI, hidden: true },
  swamp: { name: 'The Swamp', x: 3200, z: 95, yaw: 0, duel: 'swamp2' }, // dark water, big trees, huts on legs
  swamp2: { name: 'The Swamp, other side', x: 3200, z: -95, yaw: Math.PI, hidden: true },
  suburbs: { name: 'The Suburbs', x: 3700, z: 98, yaw: 0, duel: 'suburbs2' }, // streets, houses and gardens
  suburbs2: { name: 'The Suburbs, other side', x: 3700, z: -98, yaw: Math.PI, hidden: true },
  rooms: { name: 'The Empty Rooms', x: 5200, z: 28, yaw: 0, only: 'monster' }, // only for Monster Mode
  mansion: { name: 'The Old Mansion', x: 5600, z: 32, yaw: 0, only: 'monster' },
  office: { name: 'The Office at Night', x: 6000, z: 12, yaw: 0, only: 'monster' },
  vents: { name: 'The Dark Vents', x: 6400, z: 0, yaw: 0, only: 'monster' }, // a new maze every match
  tagwoods: { name: 'The Old Camp', x: 4200, z: 10, yaw: 0, hidden: true, only: 'tag' }, // Infection Tag picks one of these three
  tagmetro: { name: 'Banana Street Station', x: 4500, z: 0, yaw: 0, hidden: true, only: 'tag' },
  tagrooms: { name: 'The Tiny Empty Rooms', x: 4800, z: 0, yaw: 0, hidden: true, only: 'tag' },
  hill: { name: 'The hill', x: 13.5, z: -97, yaw: Math.PI, hidden: true }, // where the Capuchin player starts when two friends fight each other
  lobby: { name: 'Lobby', x: SPOT.camp[0], z: SPOT.camp[1], sx: SPOT.spawn[0], sz: SPOT.spawn[1], yaw: 0, hidden: true }, // where you start and pick a map
}; // to add a map: a name, a start place (x, z), which way you face, a picture tex/map_<key>.jpg and its fairness in townAim (config.js)
export function makeCamp(scene, mats) { // two board walls that hold the weapons, open at both ends
  const g = new THREE.Group(), b = new Batch(), solids = {};
  for (const s of [-1, 1]) { for (const z of [-2.1, 0, 1.6]) b.add('wood', box(.1, 1.5, .1, s * 1.56, .72, z), null, 1.2, 0x8d8068); for (let i = 0; i < 4; i++) b.add('wood', box(.05, .3, 4, s * 1.5, .2 + i * .33, -.25), null, 1.2, i % 2 ? 0xa39782 : 0xb8ab93); }
  b.build(g, mats); g.traverse(m => { m.castShadow = false; }); g.visible = false; scene.add(g);
  let on = 'beach'; const camp = { g,
    has: (x, z) => on !== 'beach' && Math.abs(x - g.position.x) < 1.6 && Math.abs(z - g.position.z) < 2.6,
    use(map) { on = map; const M = MAPS[map]; g.visible = map !== 'beach' && map !== 'lobby' && !M.only; g.position.set(M.x, (M.y ?? groundH(M.x, M.z)) + .02, M.z); g.updateMatrixWorld(true);
      if (g.visible && !solids[map]) solids[map] = [-1, 1].map(s => addSolid(M.x + s * 1.54, g.position.y + .7, M.z - .25, .07, .75, 2, 0, 'wood')); for (const k in solids) for (const s of solids[k]) s.off = k !== map; } };
  return camp;
}
export function mapPics(done) { const o = {}; for (const k in MAPS) if (!MAPS[k].hidden) { const c = o[k] = canvas(400, 200), x = c.getContext('2d'); x.fillStyle = '#59604a'; x.fillRect(0, 0, 400, 200); const i = new Image(); i.onload = () => { x.drawImage(i, 0, 0, 400, 200); done(); }; i.src = `./tex/map_${k}.jpg`; } return o; }
export function icons() { // simple drawings for the big menu buttons
  const mk = f => { const c = canvas(160, 160), g = c.getContext('2d'); g.strokeStyle = g.fillStyle = '#f0cd86'; g.lineWidth = 11; g.lineJoin = g.lineCap = 'round'; f(g); return c; };
  return {
    maps: mk(g => { for (const [x, d] of [[18, 0], [59, 1], [100, 0]]) { g.beginPath(); g.moveTo(x, 34 + d * 14); g.lineTo(x + 41, 48 - d * 14); g.lineTo(x + 41, 138 - d * 14); g.lineTo(x, 124 + d * 14); g.closePath(); g.stroke(); } g.lineWidth = 9; g.beginPath(); g.moveTo(70, 82); g.lineTo(92, 104); g.moveTo(92, 82); g.lineTo(70, 104); g.stroke(); }),
    settings: mk(g => { g.translate(80, 80); g.beginPath(); g.arc(0, 0, 38, 0, 6.2832); g.moveTo(17, 0); g.arc(0, 0, 17, 0, 6.2832); g.fill('evenodd'); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillRect(-11, 33, 22, 25); } }),
    shop: mk(g => { g.strokeRect(30, 72, 100, 62); g.beginPath(); g.moveTo(16, 66); g.lineTo(32, 26); g.lineTo(128, 26); g.lineTo(144, 66); g.closePath(); g.fill(); g.fillRect(66, 92, 28, 42); }),
    locker: mk(g => { g.strokeRect(36, 20, 88, 116); g.beginPath(); g.moveTo(80, 20); g.lineTo(80, 136); g.stroke(); g.lineWidth = 8; g.beginPath(); for (const x of [50, 94]) for (const y of [42, 58]) { g.moveTo(x, y); g.lineTo(x + 16, y); } for (const x of [68, 92]) { g.moveTo(x, 84); g.lineTo(x, 98); } g.stroke(); }),
  };
}
export function soon() { const c = canvas(400, 200), g = c.getContext('2d'); g.fillStyle = '#272a20'; g.fillRect(0, 0, 400, 200); g.fillStyle = '#7d8265'; g.font = '700 120px Saira, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 200, 106); return c; }
