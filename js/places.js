// The separate places of the game. They all stand in one long row (far apart along x), so the ground, walls and soldiers work the same everywhere.
// h(x, z): how high the ground is. wet(x, z): can there be water here? top: how high you can fly.
import { icyH, icyLand } from './icy.js';
export const PLACES = {
  dday: { x0: -208, x1: 208, z0: -306, z1: 112, top: 90, wet: (x, z) => z > 58 },
  lobby: { cx: 600, cz: 0, x0: 582, x1: 618, z0: -14, z1: 14, top: 9, h: () => 0, wet: () => false },
  arctic: { cx: 1300, x0: 1062, x1: 1538, z0: -238, z1: 238, top: 190, h: icyH, land: icyLand, wet: () => false },
};
// nuke bunkers near the start places: x, z, which way the door looks. zero = where the nuke lands (z)
export const BUNKERS = [{ x: 14, z: 48, yaw: 0 }, { x: 25, z: -99, yaw: -1.57 }, { x: -24, z: -278, yaw: 0 }, { x: 1281, z: 95, yaw: .9 }, { x: 1304, z: -113, yaw: 0 }];
const ROW = []; for (const k in PLACES) { const P = PLACES[k]; P.key = k; ROW.push(P); } ROW.sort((a, b) => a.x0 - b.x0);
export const placeAt = x => { let P = ROW[0]; for (const q of ROW) if (x > q.x0 - 60) P = q; return x < 400 ? PLACES.dday : P; };
