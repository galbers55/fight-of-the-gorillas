// The separate places of the game. They all stand in one long row (far apart along x), so the ground, walls and soldiers work the same everywhere.
// h(x, z): how high the ground is. wet(x, z): can there be water here? top: how high you can fly.
import { lobbyH } from './siderooms.js';
import { icyH, icyLand } from './icy.js';
import { pitH, pitLand, RX, RZ } from './pit.js';
import { seaH, seaLand, DECK } from './sea.js';
import { RX0, HALF } from './rooms.js';
import { VX, VHALF } from './vents.js';
import { OX, OU, OV } from './office.js';
import { MX, MU, MV, mansionH, poolAt } from './mansion.js';
import { TX, SX, UX, trench, swamp, suburb } from './front.js';
import { TAGPLACES } from './tagland.js';
export const PLACES = {
  dday: { x0: -208, x1: 208, z0: -306, z1: 112, top: 90, wet: (x, z) => z > 58 },
  lobby: { cx: 600, cz: 0, x0: 534, x1: 618, z0: -14, z1: 34, top: 12, h: lobbyH, wet: () => false },
  arena: { cx: 760, x0: 760 - RX * 1.53, x1: 760 + RX * 1.53, z0: -RZ * 1.53, z1: RZ * 1.53, top: 60, h: pitH, land: pitLand, wet: () => false },
  arctic: { cx: 1300, x0: 942, x1: 1658, z0: -358, z1: 358, top: 190, h: icyH, land: icyLand, wet: () => false },
  ocean: { cx: 2100, x0: 1862, x1: 2338, z0: -238, z1: 238, top: 90, h: seaH, land: seaLand, wet: () => true, dive: true }, // dive: you can swim and shoot under water
  trench: { cx: TX, x0: TX - 81, x1: TX + 81, z0: -108, z1: 108, top: 80, h: trench.h, land: trench.land, dig: trench.dig, wet: () => false },
  swamp: { cx: SX, x0: SX - 81, x1: SX + 81, z0: -108, z1: 108, top: 80, h: swamp.h, land: swamp.land, wet: () => true },
  rooms: { cx: RX0, x0: RX0 - HALF - 4, x1: RX0 + HALF + 4, z0: -HALF - 4, z1: HALF + 4, top: 9.9, h: () => 0, wet: () => false, inside: true },
  mansion: { cx: MX, x0: MX - MU - 4, x1: MX + MU + 4, z0: -MV - 4, z1: MV + 4, top: 7, h: mansionH, wet: poolAt, dive: true, inside: true },
  office: { cx: OX, x0: OX - OU - 4, x1: OX + OU + 4, z0: -OV - 4, z1: OV + 4, top: 10, h: () => 0, wet: () => false, inside: true },
  vents: { cx: VX, x0: VX - VHALF - 5, x1: VX + VHALF + 5, z0: -VHALF - 5, z1: VHALF + 5, top: 2, h: () => 0, wet: () => false, inside: true },
  suburb: { cx: UX, x0: UX - 88, x1: UX + 88, z0: -108, z1: 108, top: 80, h: suburb.h, land: suburb.land, wet: () => false },
  ...TAGPLACES, // the three small maps of Infection Tag
};
// nuke bunkers near the start places: x, z, which way the door looks. zero = where the nuke lands (z)
export const BUNKERS = [{ x: 14, z: 48, yaw: 0 }, { x: 25, z: -99, yaw: -1.57 }, { x: -24, z: -278, yaw: 0 }, { x: 742, z: 41, yaw: 2.6 }, { x: 778, z: -41, yaw: -.54 }, { x: 1281, z: 95, yaw: .9 }, { x: 1304, z: -113, yaw: 0 }, { x: 2100, z: 117.5, yaw: Math.PI, deck: DECK }, { x: 2100, z: -117.5, yaw: 0, deck: DECK }, { x: TX + 24, z: 90, yaw: 1.2 }, { x: TX - 24, z: -90, yaw: -1.94 }, { x: SX + 15, z: 97, yaw: 1.2 }, { x: SX - 15, z: -97, yaw: -1.94 }, { x: UX + 17, z: 96, yaw: 1.57 }, { x: UX - 17, z: -96, yaw: -1.57 }]; // deck: it stands on a ship, this high
const ROW = []; for (const k in PLACES) { const P = PLACES[k]; P.key = k; ROW.push(P); } ROW.sort((a, b) => a.x0 - b.x0);
export const deep = x => x > 1800 && x < 2400; // the Atlantis map
export const placeAt = x => { let P = ROW[0]; for (const q of ROW) if (x > q.x0 - 60) P = q; return !(x > 400) ? PLACES.dday : P === PLACES.dday ? PLACES.lobby : P; };
