// The data center's third level, where it has begun to grow: the forest of cables, the field of glass fibre, the cooling
// lake, the maze of pipes, the flooded culvert and the corridor that shrinks. No three.js.
import { TAU, dice, paint, shell } from '../../world/datacenter/dckit.js'
import { cells, frames, layMaze } from './upper.js'
import { G } from './things.js'

const STEEL = [0xaab0b4, 'steel'], DARK = [0x2b3035, 'steel'], BLACK = [0x14171a, 'plain']
const CABLES = [0x23292e, 0x2b3a2f, 0x39424a, 0x274a5e, 0x5c3a24, 0x2f5a3a, 0x1c1f22]

export function skog(K, r, doors) {
  const [x0, x1, z0, z1] = r.box, rnd = dice(41), hump = (x, z) => { const e = Math.min(x - x0, x1 - x, z - z0, z1 - z); return (Math.sin(x * .31) * Math.cos(z * .27) * .32 + Math.sin(x * .13 + z * .17) * .3 + .3) * Math.min(1, Math.max(0, e - 2) / 5) }
  shell(K, r, { floor: null, wall: [0x1a221e, 'concrete'], ceil: [0x101513, 'concrete'], doors }); frames(K, r, doors)
  r.ground = hump
  K.land(x0, x1, z0, z1, 1, hump, [0x3b4238, 'cable'], (x, z) => Math.sin(x * .7 + z * .4) > .3 ? [0x3f5a3c, 'leaf'] : [0x3b4238, 'cable'])
  // trunks of cable, bound together, their roots spread over the floor; between some of them it hangs too thick to pass
  const T = [], paths = [[-20, 0], [-28, 4], [-38, -2], [-46, 6], [-56, 2], [-52.5, -14], [-52.5, -28]], onPath = (x, z) => paths.some((p, i) => { if (!i) return false; const q = paths[i - 1], dx = p[0] - q[0], dz = p[1] - q[1], t = Math.max(0, Math.min(1, ((x - q[0]) * dx + (z - q[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - q[0] - dx * t, z - q[1] - dz * t) < 2.2 })
  for (let i = 0; i < 900 && T.length < 92; i++) { const x = x0 + 2 + rnd() * (x1 - x0 - 4), z = z0 + 2 + rnd() * (z1 - z0 - 4), R = .35 + rnd() * rnd() * 1.1; if (onPath(x, z) || Math.hypot(x + 62, z - 16) < 6.5 || T.some(t => Math.hypot(t.x - x, t.z - z) < 3 + t.R + R)) continue; T.push({ x, z, R }) }
  for (const t of T) {
    const n = Math.round(7 + t.R * 9), h0 = hump(t.x, t.z), lean = rnd() * TAU, off = rnd() * 1.6
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, tw = .5 + rnd() * .9, root = 1.1 + t.R * 1.7 + rnd() * 1.6, e = a + rnd() * .5 - .25, P = []
      const ex = t.x + Math.cos(e) * root, ez = t.z + Math.sin(e) * root; P.push([ex, hump(ex, ez) - .06, ez], [t.x + Math.cos(e) * root * .55, h0 + .16, t.z + Math.sin(e) * root * .55])
      for (let y = .9; y < 16.1; y += 1.9) { const k = t.R * (1 - Math.min(.35, y * .03) + Math.max(0, y - 12) * .28), g = a + y * tw * .16, s = off * Math.sin(y * .2); P.push([t.x + Math.cos(lean) * s + Math.cos(g) * k, h0 + y, t.z + Math.sin(lean) * s + Math.sin(g) * k]) }
      K.tube(P, .09 + t.R * .13 + (i % 3) * .03, [CABLES[Math.floor(rnd() * 7)], 'cable'], 6)
    }
    for (let y = 2.4; y < 12; y += 3.1) K.cyl(t.x + Math.cos(lean) * off * Math.sin(y * .2), h0 + y, t.z + Math.sin(lean) * off * Math.sin(y * .2), t.R * 1.12 + .1, .16, [0xe9e5d0, 'plain'], { n: 12, caps: false })
    const s = t.R * .85 + .12; K.wall(t.x - s, t.x + s, t.z - s, t.z + s, 0, 16); K.blob(t.x, h0 + .05, t.z, t.R * 5 + 1.6, undefined, .7)
    K.fine(() => { for (let i = 0; i < 5; i++) { const a = rnd() * TAU, y = 1 + rnd() * 3; K.box(t.x + Math.cos(a) * (t.R + .16), h0 + y, t.z + Math.sin(a) * (t.R + .16), .04, .04, .04, G([0x4dffa0, 0x9fe8ff, 0xffd873][i % 3], 1, 20 + Math.floor(rnd() * 200))) } })
  }
  T.forEach((a, i) => T.forEach((b, j) => { if (j <= i) return; const d = Math.hypot(a.x - b.x, a.z - b.z); if (d > 8) return; for (let k = 0; k < 2; k++) K.sag([a.x, 7 + rnd() * 7, a.z], [b.x, 7 + rnd() * 7, b.z], 1 + rnd() * 3.5, .03 + rnd() * .05, [CABLES[k * 3 + i % 3], 'cable'], 9, 5); if (d < 5.6 && (i + j) % 3 === 0 && !onPath((a.x + b.x) / 2, (a.z + b.z) / 2)) { const n = Math.ceil(d * 4); for (let k = 1; k < n; k++) { const t = k / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; K.tube([[x, hump(x, z), z], [x + rnd() * .4 - .2, 1.6, z + rnd() * .4 - .2], [x + rnd() - .5, 5, z + rnd() - .5], [x, 8 + rnd() * 3, z]], .04 + rnd() * .04, [CABLES[k % 7], 'cable'], 5); K.wall(x - .2, x + .2, z - .2, z + .2, 0, 6, false) } } }))
  // undergrowth: flat cable for ferns, sockets for mushrooms, machines the forest has taken
  for (let i = 0; i < 1500; i++) { const x = x0 + 1 + rnd() * (x1 - x0 - 2), z = z0 + 1 + rnd() * (z1 - z0 - 2); if (onPath(x, z) && rnd() < .85) continue; K.put('reed', x, hump(x, z) - .03, z, { ry: rnd() * TAU, s: .6 + rnd() * 1.1 }) }
  K.fine(() => { for (let i = 0; i < 260; i++) { const x = x0 + 1 + rnd() * 58, z = z0 + 1 + rnd() * 58, y = hump(x, z), h = .08 + rnd() * .2, c = [0x5cffb0, 0x59c8ff, 0xff9a4d][i % 3]; K.cyl(x, y, z, .015, h, 0xe0e4e2, { n: 5, caps: false }).lathe(x, y + h, z, [[.07, -.01], [.055, .03], [0, .05]], G(c, .7), 7) } })
  for (const [x, z, a, l] of [[-26, -14, .5, .14], [-34, 18, 2.2, -.2], [-68, -18, 1.1, .1], [-70, 8, 4, .3], [-44, 22, 3, -.1]]) { K.at(x, hump(x, z) - .15, z, { ry: a, rz: l }, () => { K.put('rack', 0, 0, 0, { solid: false }); for (let i = 0; i < 9; i++) K.sag([-.4 + i * .1, 2.2, .4], [-1.2 + i * .3, 0, 1 + (i % 3) * .3], -.2, .035, [CABLES[i % 7], 'cable'], 7) }); K.wall(x - .7, x + .7, z - .7, z + .7, 0, 2.2); K.lamp(x, 1.4, z + 1, 0x59ffb0, 2, 6) }
  // the clearing: a ring of old screens round a fire that is a film of one
  K.at(-62, hump(-62, 16), 16, 0, () => { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; K.at(Math.sin(a) * 3.2, 0, Math.cos(a) * 3.2, a + Math.PI, () => { K.box(0, 0, -.1, .7, .55, .55, [0xcfc8b0, 'plain'], { solid: true, dark: false }).card(0, .3, .18, .56, .4, 0, ['snow', 'gem', 'code', 'snow', 'blue', 'snow', 'graph'][i], { glow: .8, beat: i % 3 ? 0 : 30 }) }) } K.box(0, 0, 0, .9, .75, .7, BLACK, { solid: true, dark: false }); for (let i = 0; i < 4; i++) K.at(0, 0, 0, i * Math.PI / 2, () => K.box(0, .1, .36, .74, .52, .01, G([0xff7a1c, 0xffa53a, 0xff5a10, 0xffc04a][i], .9, 12 + i * 5))) })
  K.lamp(-62, 1.3, 16, 0xff8a3a, 9, 12); K.halo(-62, .5, 16, 3, 0xff8a3a, .4); K.spot('eld', -62, 0, 18.2, 2.2, 'Värm händerna', { title: 'Lägerelden', text: 'En film av en brasa på en gammal bildskärm. Den är varm. I slutet av slingan sitter det någon på stubben där du står, med din jacka.' })
  // what light there is comes down through the cables
  for (let i = 0; i < 13; i++) { const x = x0 + 6 + rnd() * 48, z = z0 + 6 + rnd() * 48, c = i % 3 ? 0x8fffc4 : 0xbfe8ff; K.lamp(x, 11, z, c, 34, 20); K.shaft(x, 16, z, rnd() * 5 - 2.5, -16, rnd() * 5 - 2.5, .3, 1.9, c, .17); K.lamp(x + 1, 1.2, z, c, 2.6, 8) }
  for (const [x, z] of paths) K.lamp(x, 2.6, z, 0xa6ffd0, 3, 9)
}

export function falt(K, r, doors) {
  const [x0, x1, z0, z1] = r.box, rnd = dice(43)
  shell(K, r, { floor: [0x6a4f34, 'gravel'], wall: null, ceil: null, doors }); frames(K, r, doors)
  // a painted world round it, that stops at the skirting board; the sky is screens (datacenterworld.js draws it on r.sky)
  for (const [P, n] of [[[[x0, 0, z0], [x1, 0, z0]], [0, 0, 1]], [[[x1, 0, z1], [x0, 0, z1]], [0, 0, -1]], [[[x0, 0, z1], [x0, 0, z0]], [1, 0, 0]], [[[x1, 0, z0], [x1, 0, z1]], [-1, 0, 0]]]) {
    const side = n[2] > 0 ? 'n' : n[2] < 0 ? 's' : n[0] > 0 ? 'w' : 'e', [a, b] = P, door = doors.find(d => d.side === side), at = (t, y) => [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t], F = n[2] ? 'x' : 'z', t = v => F === 'x' ? (v - a[0]) / (b[0] - a[0]) : (v - a[2]) / (b[2] - a[2])
    const cuts = door ? [t(door.at) - door.w / 144, t(door.at) + door.w / 144] : null, sky = paint(0xffffff, 'plain', { glow: .22 })
    if (cuts) { K.quad([at(0, 0), at(cuts[0], 0), at(cuts[0], door.h), at(0, door.h)], n, sky, 'panorama', [cuts[0], door.h / 13]); K.quad([at(cuts[1], 0), at(1, 0), at(1, door.h), at(cuts[1], door.h)], n, [0x7f8f52, 'grass']); K.quad([at(0, door.h), at(1, door.h), at(1, 13), at(0, 13)], n, sky, 'panorama') } else K.quad([at(0, 0), at(1, 0), at(1, 13), at(0, 13)], n, sky, 'panorama')
    K.quad([at(0, 13), at(1, 13), at(1, r.h), at(0, r.h)], n, paint(0xffb36b, 'plain', { glow: .2 }))
  }
  K.mark('sky', 54, r.h, 0)
  // the field is a maze: stalks taller than one stands, with ways mown through them
  const p = r.maze.pitch
  layMaze(K, r, k => { for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) k.put('stalk', -p / 2 + (i + .3 + rnd() * .5) * p / 9 * 1.08, 0, -.66 + j * .56 + rnd() * .22, { ry: rnd() * TAU, s: .92 + rnd() * .34 }); k.wall(-p / 2 - .6, p / 2 + .6, -.75, .75, 0, 2.3); })
  for (const [a, b, c, d] of [[x0, x1, z0, z0 + .9], [x0, x1, z1 - .9, z1], [x0, x0 + .9, z0, z1], [x1 - .9, x1, z0, z1]]) for (let i = 0; i < (b - a > 2 ? 150 : 150); i++) { const x = a + rnd() * (b - a), z = c + rnd() * (d - c); if (doors.some(q => q.side === 'w' ? x < x0 + 1 && Math.abs(z - q.at) < 1.9 : z < z0 + 1 && Math.abs(x - q.at) < 1.9)) continue; K.put('stalk', x, 0, z, { ry: rnd() * TAU, s: .9 + rnd() * .35 }) }
  cells(r, (x, z, i, j) => { if ((i + j) % 2 === 0) K.lamp(x, 11, z, 0xffe2b0, 30, 17); if ((i * 5 + j * 3) % 7 === 0) K.lamp(x, 1.9, z, 0xffd873, 1.8, 6) })
  // what stands in it: somebody made of a coat and a computer, a harvester that has stopped, a barn door with nothing behind
  for (const [n, i, j] of [[0, 8, 9], [1, 13, 4], [2, 4, 14]]) { const x = x0 + (i + .5) * p, z = z0 + (j + .5) * p + .9; K.at(x, 0, z, 0, () => { const o = { group: `krake${n}`, solid: false }; K.put('scarecrow', 0, 0, 0, o) }); r.crows = [...r.crows ?? [], K.world(x, 0, z)] ; K.wall(x - .15, x + .15, z - .15, z + .15, 0, 2, false) }
  K.spot('krake', x0 + 8.5 * p, 0, z0 + 9.5 * p, 1.9, 'Känn i rockens ficka', { title: 'Fågelskrämman', text: 'Ett presskort från Gupibladet. Bilden är bortklippt. Den vänder sig bara när du inte tittar.' })
}
export function fieldModels(K) {
  K.model('scarecrow', k => { k.box(0, 0, 0, .09, 2.1, .09, [0x6a4a30, 'boards']).box(0, 1.5, 0, 1.7, .08, .08, [0x6a4a30, 'boards']); k.box(0, .75, .02, .5, .85, .24, [0xc9b27a, 'velvet']).box(.52, 1.36, .02, .6, .2, .18, [0xc9b27a, 'velvet']).box(-.52, 1.36, .02, .6, .2, .18, [0xc9b27a, 'velvet']).box(0, 1.75, .04, .44, .36, .36, [0xcfc8b0, 'plain']).card(0, 1.93, .223, .36, .28, 0, 'gem', { glow: .8 }); k.lathe(0, 2.1, .04, [[.36, 0], [.34, .02], [.17, .04], [.14, .2], [0, .23]], [0x4a3a28, 'velvet'], 12); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.sag([s * .8, 1.45, .02], [s * (.9 + i * .03), 1.1 - i * .04, .1 * i - .2], .05, .01, [CABLES[i], 'cable'], 4, 4) })
}

export function sjo(K, r, doors) {
  const [x0, x1, z0, z1] = r.box, rnd = dice(47), Y = -.35
  shell(K, r, { floor: null, wall: [0x3c4a50, 'concrete'], ceil: [0x232c30, 'concrete'], doors }); frames(K, r, doors); r.floors.pop(); r.water = Y
  // quays by the doors, and a way of floating floor tiles between them, with turns that lead nowhere
  for (const [a, b, c, d] of [[-6, 6, z1 - 4, z1], [-5, 5, z0, z0 + 4], [x1 - 4, x1, -67.5, -59.5], [x0, x0 + 4, -55.5, -47.5]]) { K.box((a + b) / 2, -1.2, (c + d) / 2, b - a, 1.2, d - c, [0x6f7a7f, 'concrete']); K.floor(a, b, c, d, 0); for (const [e, f] of [[a, c], [b, c], [a, d], [b, d]]) K.cyl(e, -1, f, .12, 1.5, [0xe2b526, 'plain'], { n: 8 }) }
  const way = [[0, -22.5], [0, -28], [-8, -28], [-8, -38], [5, -38], [5, -47], [-4, -47], [-4, -56], [9, -56], [9, -64], [0, -64], [0, -76], [0, -85.6]], more = [[[9, -63.5], [20, -63.5], [20, -58], [27, -58], [27, -63.5], [29.8, -63.5]], [[-4, -51.5], [-14, -51.5], [-14, -43], [-22, -43], [-22, -51.5], [-29.8, -51.5]], [[-8, -33], [-19, -33], [-19, -26]], [[5, -42], [18, -42], [18, -33], [26, -33]], [[0, -70], [-13, -70], [-13, -79]], [[9, -60], [14, -60], [14, -74], [22, -74]]], seen = new Set()
  r.tiles = []
  for (const P of [way, ...more]) for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], n = Math.round(Math.hypot(bx - ax, bz - az) / 1.25); for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, key = `${Math.round(x)},${Math.round(z)}`; if (seen.has(key)) continue; seen.add(key); K.put('float', x, -.02, z, { ry: (rnd() - .5) * .09 }); r.tiles.push([...K.world(x, 0, z)]); K.floor(x - .72, x + .72, z - .72, z + .72, 0); if (rnd() < .2) { K.box(x + .52, .1, z, .05, .03, .5, G(0x4fd0ff, .9)); K.lamp(x + .5, .5, z, 0x4fd0ff, 1.3, 5) } } }
  // machines standing in the water, some upright, some going under, all of them running
  for (let i = 0; i < 230; i++) { const x = x0 + 2 + rnd() * 64, z = z0 + 2 + rnd() * 68; if (r.tiles.some(t => Math.abs(t[0] - x) < 1.6 && Math.abs(t[2] - z) < 1.6) || (Math.abs(x) < 7.5 && (z > z1 - 6 || z < z0 + 6)) || Math.abs(x) > 28 && z > -70 && z < -45) continue; const k = rnd() < .28; K.put(rnd() < .7 ? 'rack' : 'rackw', x, k ? -1.2 - rnd() : -.7, z, { ry: Math.floor(rnd() * 4) * Math.PI / 2 + (k ? rnd() - .5 : 0), rx: k ? (rnd() - .5) * .8 : 0, rz: k ? (rnd() - .5) * .8 : 0, solid: false, s: 1.15 }); if (i % 6 === 0) K.lamp(x, .8, z + .9, [0x4fd0ff, 0x52ffb0][i % 2], 2.4, 7) }
  for (const [x, z] of [[-12, -34], [12, -34], [-20, -60], [16, -50], [-12, -74], [22, -80], [24, -44], [-26, -38]]) { K.cyl(x, -1, z, .8, 10, [0x5b676c, 'concrete'], { n: 20 }); K.cyl(x, 1.6, z, .83, .12, G(0x2f9fd8, .7), { n: 20, caps: false }); K.lamp(x + 1.4, 1.8, z, 0x2f9fd8, 4, 9); K.lamp(x - 1.4, 1.8, z, 0x2f9fd8, 4, 9) }
  for (let i = 0; i < 6; i++) { const y = 7.4 - (i % 3) * .5, z = z0 + 6 + i * 11; K.tube([[x0, y, z], [-10 + i, y, z], [-10 + i, y, z + 4], [x1, y, z + 4]], .34, [i % 2 ? 0x5d8fae : 0xb9c4c8, 'panel'], 12); for (let k = 0; k < 7; k++) K.cyl(-31 + k * 10, y - .4, z + (k > 2 ? 4 : 0), .45, .05, DARK, { n: 12 }) }
  for (const [x, z] of [[-7, -30], [10, -44], [2, -60], [-6, -78], [22, -64], [-20, -47]]) { K.lamp(x, 7.6, z, 0xbfeaff, 26, 14); K.shaft(x, 9, z, 0, -9.3, 0, .2, 2.4, 0xbfeaff, .16); K.cyl(x, 8.6, z, .3, .4, DARK, { n: 12 }).cyl(x, 8.58, z, .25, .02, G(0xe6f8ff, 1), { n: 12 }) }
  // a rowing boat with a machine for its passenger
  K.at(-19, -.42, -24.4, { ry: .7, rz: .03 }, () => { for (const s of [-1, 1]) K.tube([[-1.6, .42, 0], [-.8, .34, s * .55], [.5, .32, s * .62], [1.5, .4, s * .3]], .05, [0x8a3a2a, 'boards'], 6); K.lathe(0, 0, 0, [[.3, 0], [.6, .16], [.68, .36]], [0x7a5030, 'boards'], 12).box(0, .3, 0, .3, .04, 1.2, [0x9a7048, 'boards']).box(.1, .34, 0, .5, .62, .4, BLACK).card(.1, .66, .205, .44, .3, 0, 'code', { glow: .9 }) })
  K.spot('vatten', 0, 0, -47, 1.8, 'Titta ner i vattnet', { title: 'Kylsjön', text: 'Vattnet är alldeles stilla. Droppar lossnar från ytan och faller uppåt. Din spegelbild är lite sen.' })
}
export function lakeModels(K) { K.model('float', k => { k.box(0, -.16, 0, 1.2, .16, 1.2, [0x596268, 'steel']).box(0, 0, 0, 1.2, .02, 1.2, [0xdbe0e2, 'raised']); for (const s of [-1, 1]) k.box(s * .45, -.3, 0, .2, .15, 1.1, BLACK) }) }

export function ror(K, r, doors) {
  const rnd = dice(53)
  shell(K, r, { floor: [0x4a5054, 'vent'], wall: [0x4f595e, 'panel'], ceil: [0x22282b, 'concrete'], doors }); frames(K, r, doors)
  // walls of pipes: cold ones white with frost, hot ones that glow a little, and one that has a pulse
  const C = [[0xdfeaf0, 'concrete'], [0x4f86b0, 'panel'], [0xc9ccc8, 'panel'], [0xb8542a, 'rust'], [0x5f8f6a, 'panel'], [0x9aa0a2, 'steel']]
  layMaze(K, r, (k, n, p) => { let y = .1; const e = p / 2 + .32; for (let i = 0; y < 3.7; i++) { const R = [.38, .26, .44, .2][Math.floor(rnd() * 4)], c = C[Math.floor(rnd() * 6)]; k.at(0, y + R, (rnd() - .5) * .16, { rz: Math.PI / 2 }, () => { k.cyl(0, -e, 0, R, e * 2, c, { n: 14, caps: true }); for (const s of [-.9, .1, 1.05]) if (rnd() < .6) k.cyl(0, s, 0, R + .05, .09, DARK, { n: 14 }) }); if (rnd() < .13) { const x = rnd() * 2 - 1; k.at(x, y + R, R + .2, 0, () => { k.tube(Array.from({ length: 13 }, (_, i) => [Math.cos(i / 12 * TAU) * .2, Math.sin(i / 12 * TAU) * .2, 0]), .025, [0xc13030, 'plain'], 6).box(0, -.02, -.1, .04, .04, .24, STEEL).box(0, -.2, 0, .03, .4, .02, [0xc13030, 'plain']).box(0, -.015, 0, .4, .03, .02, [0xc13030, 'plain']) }) } y += R * 2 + .04 } k.wall(-e, e, -.45, .45, 0, 4); k.blob(0, 0, 0, p + .8, 1.5, .6) })
  cells(r, (x, z, i, j) => { const hot = Math.sin(i * .5) + Math.cos(j * .45) > .4; if ((i + j) % 2 === 0) { K.box(x, 4.5, z, .3, .16, .3, DARK).box(x, 4.47, z, .22, .03, .22, G(hot ? 0xffa050 : 0x9fdcff, 1)); K.lamp(x, 4.1, z, hot ? 0xff8a3c : 0x86d0ff, 6.4, 7.5); K.halo(x, 4.4, z, 1.5, hot ? 0xff8a3c : 0x86d0ff, .3); K.shaft(x, 4.4, z, 0, -4.2, 0, .16, 1.1, hot ? 0xff9a50 : 0x9fdcff, .1) } if ((i * 3 + j * 7) % 13 === 0) K.shaft(x + .8, .1, z, 0, 3, 0, .06, .5, 0xffffff, .22) })
  for (let i = 0; i < 15; i += 2) K.tube([[r.box[0], 4.75, r.box[2] + i * 3 + 1], [r.box[1], 4.75, r.box[2] + i * 3 + 1]], .12, [[0xb8342a, 0x3a6ea5, 0xd9b84a][i % 3], 'plain'], 8)
  K.spot('puls', 58.5, 0, -60.5, 1.7, 'Lägg handen på röret', { title: 'Röret', text: 'Det är varmt och slår långsamt. Efter en stund märker du att det slår i takt med dig. Sedan att du slår i takt med det.' })
}
export function kulvert(K, r, doors) {
  const rnd = dice(59)
  shell(K, r, { floor: [0x2a3230, 'concrete'], wall: [0x5a5f58, 'concrete'], ceil: [0x4a4e48, 'concrete'], doors }); frames(K, r, doors)
  layMaze(K, r, (k, n, p) => { k.box(0, 0, 0, p + .5, 3, .5, [n % 3 ? 0x6d7068 : 0x5c6660, 'concrete']); k.wall(-p / 2 - .25, p / 2 + .25, -.25, .25, 0, 3); for (const s of [-1, 1]) { for (const y of [1.2, 1.7, 2.2]) if (rnd() < .75) { k.box(0, y, s * .36, p, .02, .24, DARK); for (let i = 0; i < 4; i++) k.tube([[-p / 2, y + .04, s * (.28 + i * .05)], [0, y + .05, s * (.28 + i * .05)], [p / 2, y + .04, s * (.28 + i * .05)]], .02, [CABLES[(i + n) % 7], 'cable'], 4) } if (rnd() < .4) for (let i = 0; i < 3; i++) { const x = (rnd() - .5) * p * .7; k.tube([[x, 2.98, s * .29], [x + .02, 1.5 + rnd(), s * .3], [x + .1, .03, s * .34], [x + .5, .02, s * .5]], .018, [CABLES[(i + n) % 7], 'cable'], 4) } } })
  K.glass(() => K.quad([[r.box[0], .07, r.box[3]], [r.box[1], .07, r.box[3]], [r.box[1], .07, r.box[2]], [r.box[0], .07, r.box[2]]], [0, 1, 0], paint(0x24453f, 'plain', { rough: .02, glow: .02 })))
  cells(r, (x, z, i, j) => { if ((i * 2 + j) % 5 === 0) { K.box(x, 2.9, z, .24, .1, .24, DARK).ball(x, 2.84, z, .08, G(0xff3a22, 1, (i + j) % 4 ? 0 : 60), 6); K.lamp(x, 2.5, z, 0xff4a2c, 5, 7.5); K.halo(x, 2.8, z, 1.6, 0xff4a2c, .4) } else if ((i + j * 3) % 7 === 0) { K.lamp(x, .5, z, 0x3cffb0, 1.6, 5); K.box(x + .9, .1, z + .9, .14, .05, .14, G(0x3cffb0, .9)) } })
  K.spot('kulvert', -49.5, 0, -48.5, 1.6, 'Lys på väggen', { title: 'Kulverten', text: 'Någon har ritat en pil med krita. Och en till. Det är din handstil, och alla pilar pekar på varandra.' })
}

// it is as long as it looks, but not as big: everything in it gets smaller on the way
export function krymp(K, r, doors) {
  const z0 = r.box[2], z1 = r.box[3], N = 12, at = i => z0 + (z1 - z0) * (1 - (1 - i / N) ** 1.0), S = i => 1 - .6 * (i / N)
  // (down to 1.28 m high: the last of it is walked with bent knees, but the lift is as it should be)
  for (let i = 0; i < N; i++) {
    const a = at(i), b = at(i + 1), s = S(i), w = 2 * s, h = 3.2 * s, m = (a + b) / 2, l = b - a
    K.quad([[-w, 0, b], [w, 0, b], [w, 0, a], [-w, 0, a]], [0, 1, 0], [i % 2 ? 0x8a2f36 : 0x7a2830, 'carpet']); K.quad([[-w, h, a], [w, h, a], [w, h, b], [-w, h, b]], [0, -1, 0], [0xece4cf, 'plain'])
    for (const k of [-1, 1]) { K.quad([[k * w, 0, a], [k * w, 0, b], [k * w, h * .32, b], [k * w, h * .32, a]], [-k, 0, 0], [0x6a4a30, 'wood']); K.quad([[k * w, h * .32, a], [k * w, h * .32, b], [k * w, h, b], [k * w, h, a]], [-k, 0, 0], [0x31564a, 'velvet']); K.wall(k > 0 ? w : -w - .5, k > 0 ? w + .5 : -w, a, b, 0, 3.2); K.box(k * (w - .02), h * .32, m, .05, .05 * s, l, [0x53381f, 'wood']); K.at(k * (w - .012), 0, m, -k * Math.PI / 2, () => { if (i % 2) K.card(0, h * .62, 0, .95 * s, .76 * s, 0, 'painting'); else { doorframe(K, s); K.card(0, 1.05 * s, .004, .95 * s, 2.1 * s, 0, 'door2') } }) }
    K.box(0, h - .1 * s, m, .5 * s, .09 * s, .5 * s, [0xb08d3e, 'steel']).box(0, h - .14 * s, m, .36 * s, .05 * s, .36 * s, G(0xffe0a8, 1)); K.lamp(0, h - .3 * s, m, 0xffd8a0, 4.2 * s, 7); K.halo(0, h - .15 * s, m, 1.4 * s, 0xffd8a0, .25)
    const sn = S(i + 1); if (i < N - 1) { K.quad([[-w, 3.2 * sn, b], [w, 3.2 * sn, b], [w, h, b], [-w, h, b]], [0, 0, -1], [0x31564a, 'velvet']); for (const k of [-1, 1]) K.quad([[k * w, 0, b], [k * 2 * sn, 0, b], [k * 2 * sn, h, b], [k * w, h, b]], [0, 0, -1], [0x31564a, 'velvet']) }
    K.wall(-w, w, a, b, h, 3.6)
  }
  K.floor(-2, 2, z0, z1, 0); K.wall(-2, -.6, z1, z1 + .4, 0, 3.2); K.wall(.6, 2, z1, z1 + .4, 0, 3.2); K.wall(-2, -1.1, z0 - .4, z0, 0, 3.2); K.wall(1.1, 2, z0 - .4, z0, 0, 3.2); K.quad([[2, 0, z0], [1.1, 0, z0], [1.1, 3.2, z0], [2, 3.2, z0]], [0, 0, 1], [0x31564a, 'velvet']); K.quad([[-1.1, 0, z0], [-2, 0, z0], [-2, 3.2, z0], [-1.1, 3.2, z0]], [0, 0, 1], [0x31564a, 'velvet']); K.quad([[1.1, 2.4, z0], [-1.1, 2.4, z0], [-1.1, 3.2, z0], [1.1, 3.2, z0]], [0, 0, 1], [0x31564a, 'velvet'])
  void doors
}
function doorframe(K, s) { for (const k of [-1, 1]) K.box(k * .52 * s, 0, 0, .09 * s, 2.18 * s, .05, [0x53381f, 'wood']); K.box(0, 2.1 * s, 0, 1.13 * s, .09 * s, .05, [0x53381f, 'wood']) }
