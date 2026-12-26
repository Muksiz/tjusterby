// Nightfall's edit in mission metres. The slow opening is free time, then the first kick starts a 94 BPM grid.
import { fromHarbour, SEA, SHIP_AT } from '../../src/world/oil/oilplan.js'

export const DROP = 26.61, BEAT = 60 / 94
export const beat = n => DROP + n * BEAT
export const FILM = Math.round(beat(128) * 30) / 30
export const clamp = x => Math.min(1, Math.max(0, x))
export const ease = x => { x = clamp(x); return x * x * (3 - 2 * x) }
export const fadeAt = t => ease(Math.min(t / 1.15, (FILM - t - .22) / 2.4))
const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u)
const ship = (x, y, z) => {
  const [a, b] = fromHarbour(SHIP_AT.x - x, SHIP_AT.z - z)
  return [a, SEA + y, b]
}

// Start, subject, vertical lens angle, camera track, aim track, bank in radians. A new lens on each cut.
const cuts = [
  [0, 'car', 43, [8.6, 5.15, 455.9], [13, 30, 471], [4, 4.65, 451], [1, 6, 444]],
  [7.31, 'dusk', 40, [-280, 167, 344], [-173, 125, 320], [0, 29, -70], [20, 45, -74]],
  [12.4, 'fox', 33, [13.66, 4.55, 450.8], [13.03, 4.43, 450.34], [13, 4.36, 449], [13, 4.18, 449]],
  [18.59, 'stars', 61, [-37, 31, 172], [-10, 40, 160], [-42, 102, -75], [-43, 134, -70]],
  [beat(0), 'gate', 39, [-241, 2.45, -8], [-227, 3.2, -6], [-205, 5.4, -6], [-201, 5, -6]],
  [beat(8), 'van', 34, [-184.2, 1.05, 2.3], [-180.4, .77, 1.8], [-178.6, 1.2, 8.7]],
  [beat(12), 'bikes', 39, [-205.3, .46, 12.3], [-203.6, .84, 12], [-202.6, .68, 9.6]],
  [beat(16), 'rack', 64, [-88.8, 5, -72], [-88.8, 6.7, -115], [-88.8, 6.3, -102], [-88.8, 8, -144], -.065],
  [beat(20), 'columns', 51, [-97, 19, -93], [-96, 36, -112], [-147, 19, -132], [-147, 22, -139], .055],
  [beat(24), 'trucks', 46, [103, 27, 149], [84, 16, 136], [64, 2, 77], [63, 3, 73]],
  [beat(28), 'diesel', 38, [33, 1.1, 65], [46, 1.5, 65], [43, 2, 55], [56, 2, 55]],
  [beat(32), 'control', 53, [-184, 11.6, 57.6], [-190, 10.96, 57.6], [-199, 10.9, 57.6]],
  [beat(38), 'gauges', 34, [-196.6, 10.47, 56.3], [-196.8, 10.5, 57.55], [-198.3, 10.43, 56.65], [-198.3, 10.42, 57.6]],
  [beat(40), 'lab', 52, [-189, 6.72, 350], [-191.8, 6.36, 348.2], [-194, 6.24, 345.8]],
  [beat(44), 'model', 41, [-186, 6.5, 68.9], [-188.7, 6.18, 68.5], [-188, 5.83, 66.8]],
  [beat(48), 'plant', 48, [107, 101, -341], [69, 72, -295], [-94, 20, -138], [-87, 19, -120], -.08],
  [beat(56), 'flare', 46, [178, 57, 57], [198, 83, 76], [218, 73, 43], [218, 84, 43]],
  [beat(60), 'bridge', 55, [248, 26.4, -26], [248, 25.9, -11], [248, 25, 16]],
  [beat(64), 'lager', 39, [216, 16, 5], [220, 18, 18], [238, 17, 16], [238, 18, 17]],
  [beat(70), 'warning', 28, [232, 2.9, 6.8], [233, 3.45, 9.3], [238, 3.4, 8.9]],
  [beat(72), 'drums', 54, [246, 1.3, 6.6], [258, 2, 6.6], [275, 2.4, 6.6], [282, 2.7, 6.6]],
  [beat(76), 'cargo', 34, [247.7, 1.9, 6.4], [249.7, 1.73, 6.45], [249.25, 1.8, 4.9]],
  [beat(80), 'deck', 48, ship(70, 14.4, -18), ship(47, 14.9, -17), ship(53, 12.5, -12), ship(28, 12.5, -12)],
  [beat(84), 'wheelhouse', 38, ship(-28, 17, 26), ship(-40, 23, 24), ship(-74, 22, 0)],
  [beat(88), 'eagle', 37, ship(103, 3, -43), ship(74, 5, -39), ship(80, 8, -14)],
  [beat(96), 'ship', 35, ship(140, 38, 196), ship(59, 49, 210), ship(0, 11, 0)],
  [beat(104), 'stacks', 59, [35, 83, -358], [34, 69, -294], [3, 50, -276], [4, 51, -215], .14],
  [beat(108), 'spheres', 47, [73, 7, 213], [38, 13, 215], [31, 10, 186], [-5, 9, 186]],
  [beat(112), 'down', 57, [-68, 109, -146], [-81, 80, -110], [-71, 0, -158], [-84, 0, -122], -.48],
  [beat(116), 'coast', 44, [348, 149, 256], [301, 126, 238], [39, 20, -40], [12, 14, -33]],
  [beat(120), 'return', 44, [8.6, 7.9, 458], [7, 5, 455.4], [4, 4.67, 451]],
]
export const shots = Object.fromEntries(cuts.map(([t, name], i) => [name, [t, cuts[i + 1]?.[0] ?? FILM]]))
export function filmAt(t) {
  const [start, name, fov, a, b, c, d = c, bank = 0] = cuts.findLast(([s]) => s <= t)
  const u = clamp((t - start) / (shots[name][1] - start))
  const k = name === 'car' ? u ** 2.4 : name === 'fox' || name === 'return' ? ease(u) : u
  return { name, u, fov, eye: mix(a, b, k), target: mix(c, d, k), roll: bank * (1 - 1.6 * u) }
}
