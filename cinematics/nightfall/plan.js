// Nightfall's edit in mission metres. The slow opening is free time, then the first kick starts a 94 BPM grid.
import { fromHarbour, SEA, SHIP_AT, X, Z } from '../../src/world/oil/oilplan.js'

export const DROP = 26.61, BEAT = 60 / 94
export const beat = n => DROP + n * BEAT
export const FILM = Math.round(beat(96) * 30) / 30
export const clamp = x => Math.min(1, Math.max(0, x))
export const ease = x => { x = clamp(x); return x * x * (3 - 2 * x) }
export const fadeAt = t => ease(Math.min(t / 1.15, (FILM - t - .22) / 2.4))
const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u)
export const ship = (x, y, z) => {
  const [a, b] = fromHarbour(SHIP_AT.x - x, SHIP_AT.z - z)
  return [a, SEA + y, b]
}

// Final tangent of the map's gravel road s77, at its eastern dead end n112.
export const end = [X(863.731), Z(1753.742)], slope = -.087 / 1.495
export const park = [end[0] - 3.2, end[1] - 3.2 * slope]
const car = (x, y, z) => [park[0] + x, y, park[1] + z]

// Start, subject, vertical lens angle, camera track, aim track, bank in radians. A new lens on each cut.
const cuts = [
  [0, 'car', 43, car(-4.4, 5, 3.1), car(-11, 33, 22), car(0, 4.65, 0), [11, 4, 458]],
  [3.15, 'smoke', 35, [2.83, 5.57, 443.94], [3.53, 5.43, 443.53], [3.9, 5.52, 441.5]],
  [4.49, 'hole', 41, [5.34, 5.1, 445.9], [4.24, 5.87, 442.4], [4, 5.2, 440], [4, 5.25, 437]],
  [7.31, 'aerial', 40, [-267, 137, 25], [-204, 128, -1], [6, 28, -204], [28, 43, -233]],
  [10.16, 'cad', 37, [-194.32, 10.83, 117.43], [-194.16, 10.76, 116.9], [-195.16, 10.31, 116.06]],
  [12.41, 'sample', 36, [-192.85, 6.42, 346.4], [-193.15, 6.65, 346.28], [-194.22, 6.51, 345.09]],
  [14.08, 'meeting', 40, [-183.9, 15.26, 103.4], [-180.8, 15.1, 103.25], [-174, 15.63, 103.25]],
  [15.72, 'director', 33, [-198.14, 15.32, 119.23], [-197.43, 15.2, 119.32], [-197.23, 15.04, 120.62]],
  [17.62, 'fox', 33, [13.97, 4.58, 450.5], [13.51, 4.46, 450.32], [12.94, 4.37, 449], [13, 4.21, 449]],
  [19.92, 'sleep', 30, [13.47, 4.52, 449.94], [13.31, 4.43, 449.87], [13.09, 4.2, 449.09], [13.06, 4.16, 449.1]],
  [21.44, 'stars', 61, [-35, 44, -33], [-26, 51, -64], [-42, 83, -280], [-48, 147, -279]],
  [beat(0), 'gate', 39, [-241, 2.45, -8], [-227, 3.2, -6], [-205, 5.4, -6], [-201, 5, -6]],
  [beat(4), 'van', 34, [-184.2, 1.05, 2.3], [-180.4, .77, 1.8], [-178.6, 1.2, 8.7]],
  [beat(8), 'bikes', 39, [-205.3, .46, 12.3], [-203.6, .84, 12], [-202.6, .68, 9.6]],
  [beat(10), 'rack', 64, [-88.8, 5, -72], [-88.8, 6.7, -115], [-88.8, 6.3, -102], [-88.8, 8, -144], -.065],
  [beat(14), 'columns', 43, [-108, 16, -106], [-109, 34, -122], [-142, 19, -137], [-142, 22, -139], .045],
  [beat(18), 'trucks', 46, [103, 27, 149], [84, 16, 136], [64, 2, 77], [63, 3, 73]],
  [beat(22), 'diesel', 38, [33, 1.1, 65], [46, 1.5, 65], [43, 2, 55], [56, 2, 55]],
  [beat(26), 'control', 53, [-184, 11.6, 57.6], [-190, 10.96, 57.6], [-199, 10.9, 57.6]],
  [beat(30), 'gauges', 34, [-196.6, 10.47, 56.3], [-196.8, 10.5, 57.55], [-198.3, 10.43, 56.65], [-198.3, 10.42, 57.6]],
  [beat(32), 'bensa', 33, [-50.82, 2.22, 166.95], [-50.91, 2.08, 166.29], [-51.92, 1.94, 166]],
  [beat(36), 'model', 41, [-186, 6.5, 68.9], [-188.7, 6.18, 68.5], [-188, 5.83, 66.8]],
  [beat(40), 'plant', 48, [107, 101, -341], [69, 72, -295], [-94, 20, -138], [-87, 19, -120], -.08],
  [beat(44), 'flare', 46, [178, 57, 57], [198, 83, 76], [218, 73, 43], [218, 84, 43]],
  [beat(48), 'farm', 53, [129, 42, -212], [83, 30, -232], [9, 18, -303], [-31, 22, -303], .089],
  [beat(52), 'lager', 44, [212, 13, 3], [220, 18, 18], [238, 16, 16], [238, 18, 17]],
  [beat(56), 'drums', 54, [246, 1.3, 6.6], [258, 2, 6.6], [275, 2.4, 6.6], [282, 2.7, 6.6]],
  [beat(60), 'cargo', 34, [247.7, 1.9, 6.4], [249.7, 1.73, 6.45], [249.25, 1.8, 4.9]],
  [beat(62), 'deck', 48, ship(70, 14.4, -18), ship(47, 14.9, -17), ship(53, 12.5, -12), ship(28, 12.5, -12)],
  [beat(66), 'wheelhouse', 38, ship(-28, 17, 26), ship(-40, 23, 24), ship(-74, 22, 0)],
  [beat(70), 'eagle', 37, ship(103, 3, -43), ship(74, 5, -39), ship(82.65, 7.8, -14)],
  [beat(74), 'manifold', 51, ship(21, 28, -3), ship(1, 21, .5), ship(0, 12, 0), ship(-17, 12, 0), -.12],
  [beat(78), 'vessels', 43, [-119, 26, -151], [-130, 25.5, -145], [-141.2, 23.9, -140], [-141.2, 23.65, -139.1]],
  [beat(80), 'stacks', 59, [35, 83, -358], [34, 69, -294], [3, 50, -276], [4, 51, -215], .14],
  [beat(84), 'spheres', 47, [73, 7, 213], [38, 13, 215], [31, 10, 186], [-5, 9, 186]],
  [beat(88), 'down', 57, [-68, 109, -146], [-81, 80, -110], [-71, 0, -158], [-84, 0, -122], -.48],
  [beat(90), 'coast', 44, [348, 149, 256], [301, 126, 238], [39, 20, -40], [12, 14, -33]],
  [beat(92), 'return', 44, car(-6.1, 7.9, 4.8), car(-4.4, 5, 3.1), car(0, 4.67, 0)],
]
export const shots = Object.fromEntries(cuts.map(([t, name], i) => [name, [t, cuts[i + 1]?.[0] ?? FILM]]))
// Hold the day through the last close-up. The entire sunset fits inside the sky shot.
export const lapse = t => clamp((t - shots.stars[0]) / (DROP - shots.stars[0]))
export const daylight = t => 1 - ease(lapse(t) / .56)
export function filmAt(t) {
  const [start, name, fov, a, b, c, d = c, bank = 0] = cuts.findLast(([s]) => s <= t)
  const u = clamp((t - start) / (shots[name][1] - start))
  const k = name === 'car' ? u ** 1.65 : name === 'fox' || name === 'return' ? ease(u) : u
  return { name, u, fov, eye: mix(a, b, k), target: mix(c, d, k), roll: bank * (1 - 1.6 * u) }
}
