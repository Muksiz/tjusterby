// The data center's two upper levels: the entrance, the hall of racks, corridor 13, the control room and the shaft; the
// office, the waiting room, the archive, the paper maze and the stair. Every builder: (K, room, doors). No three.js.
import { TAU, dice, doorframe, paint, shell } from '../../world/datacenter/dckit.js'
import { CAR, LEVELS, PITCH, roomGrid } from '../../world/datacenter/dcrooms.js'
import { G } from './things.js'

const STEEL = [0xaab0b4, 'steel'], DARK = [0x2b3035, 'steel'], BLACK = [0x14171a, 'plain'], WHITE = [0xe8eaeb, 'plain']
// a maze's walls: wall(K, i, j, len) builds one along x round (0, 0, 0)
export function layMaze(K, r, wall) {
  const { p } = roomGrid(r), [x0, , z0] = r.box
  // (nobody gets up on them: a maze one can walk on top of isn't one)
  const laid = wall; wall = (...a) => K.shut(() => laid(...a))
  r.walls.x.forEach(([i, j], n) => K.at(x0 + (i + .5) * p, r.y, z0 + (j + 1) * p, 0, () => wall(K, n, p, i, j)))
  r.walls.z.forEach(([i, j], n) => K.at(x0 + (i + 1) * p, r.y, z0 + (j + .5) * p, Math.PI / 2, () => wall(K, n + 1000, p, i, j)))
}
export const cells = (r, f) => { const { p, cols, rows } = roomGrid(r); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) f(r.box[0] + (i + .5) * p, r.box[2] + (j + .5) * p, i, j) }
export const frames = (K, r, doors, p) => { const [x0, x1, z0, z1] = r.box; for (const d of doors) if (!d.lift) K.at(d.side === 'w' ? x0 : d.side === 'e' ? x1 : d.at, r.y + d.y, d.side === 'n' ? z0 : d.side === 's' ? z1 : d.at, d.side === 'w' || d.side === 'e' ? Math.PI / 2 : 0, () => doorframe(K, 0, 0, 0, d.w, d.h, 0, p)) }

export function entre(K, r, doors) {
  shell(K, r, { floor: paint(0xd9d6cd, 'terrazzo'), wall: { n: paint(0xe6e8e8, 'panel', { metal: 0 }), s: null, w: paint(0x6a4a30, 'wood'), e: paint(0x6a4a30, 'wood') }, ceil: [0x4d545a, 'ceiling'], doors })
  frames(K, r, doors)
  // the glass front, the pit and the night behind it
  for (let i = 0; i <= 8; i++) K.box(-16 + i * 4, 0, 94, .12, 5, .16, DARK)
  for (const y of [0, 2.6, 4.9]) K.box(0, y, 94, 32, .1, .14, DARK)
  K.glass(() => K.quad([[16, 0, 94], [-16, 0, 94], [-16, 5, 94], [16, 5, 94]], [0, 0, -1], paint(0x9fc4d4, 'plain', { rough: .04 })))
  K.quad([[34, -3, 104], [-34, -3, 104], [-34, 13, 104], [34, 13, 104]], [0, 0, -1], paint(0xb9c8ff, 'plain', { glow: .2 }), 'night'); K.quad([[-34, -.02, 104], [34, -.02, 104], [34, -.02, 94], [-34, -.02, 94]], [0, 1, 0], [0x4a4640, 'gravel'])
  K.lamp(0, 3.5, 97, 0x8fa8ff, 9, 16); K.spot('ut', 0, 0, 92.6, 1.9, 'Gå ut', { exit: true }); K.card(0, 3.05, 93.9, 1.2, .48, Math.PI, 'exit', { glow: .7 })
  for (const s of [-1, 1]) K.box(s * 1.05, 0, 93.9, .1, 2.6, .1, STEEL).box(s * .12, 1, 93.86, .03, .5, .05, STEEL)
  // the desk, the name over it
  K.at(4, 0, 80, 0, () => {
    K.tube(Array.from({ length: 13 }, (_, i) => { const a = Math.PI + i / 12 * Math.PI; return [Math.cos(a) * -3.4, 1.12, -Math.sin(a) * 1.9 + .2] }), .05, STEEL, 6)
    for (let i = 0; i < 12; i++) { const a = Math.PI * (i + .5) / 12; K.at(Math.cos(a) * 3.4, 0, Math.sin(a) * 1.9 + .2, Math.atan2(Math.cos(a) * 1.9, Math.sin(a) * 3.4), () => K.box(0, .08, 0, .98, 1, .06, [0xcfa878, 'wood']).box(0, 0, -.05, .9, .08, .06, BLACK).box(0, .1, .034, .98, .02, .01, G(0x7fd0ff, .8))) }
    K.wall(-3.5, 3.5, .8, 2.3, 0, 1.1, true, { ghost: true }).step(-2.3, 2.3, .5, 1.3, 0, .78); for (let i = 0; i < 12; i++) { const a = Math.PI * (i + .5) / 12; K.at(Math.cos(a) * 3.4, 0, Math.sin(a) * 1.9 + .2, Math.atan2(Math.cos(a) * 1.9, Math.sin(a) * 3.4), () => K.step(-.5, .5, -.05, .05, 0, 1.15)) }
    K.put('monitor', -1.2, .78, .9, { ry: Math.PI }); K.box(0, .74, .9, 4.6, .04, .8, WHITE); K.put('phone', .4, .78, .9, { ry: Math.PI }); K.put('office chair', .2, 0, -.2, { ry: 2.4 }); K.card(1.5, 1.2, 2.06, .5, .35, 0, 'besok', { rx: -1.2 }); K.card(-1.2, 1.28, 2.1, .9, .27, 0, 'valkommen', { glow: .3, rx: -.3 })
    K.put('mug', 1, .78, .7); K.spot('besok', 1.5, 0, 2.9, 1.3, 'Läs', { title: 'Besöksboken', text: 'Ditt namn står redan där, med din egen handstil. Tid in: i går. Tid ut: tomt. På raden under står det också du.' })
  })
  K.card(4, 3.5, 74.05, 9, 1.95, 0, 'logo', { glow: .12 }); K.lamp(4, 2.6, 75.6, 0xdfe9ff, 2.4, 9)
  // the island: a planter under rings of light, a pool running round it
  K.at(-3, 0, 87, 0, () => {
    K.cyl(0, 0, 0, 2.1, .42, [0xa9a79e, 'stone'], { n: 28 }).cyl(0, .42, 0, 2.16, .05, [0x6a4a30, 'wood'], { n: 28 }).cyl(0, .475, 0, 1.72, .004, paint(0x3f8fb0, 'plain', { rough: .03, glow: .04 }), { n: 28 }).cyl(0, .3, 0, 1.2, .34, [0xa9a79e, 'stone'], { n: 20 }).cyl(0, .64, 0, 1.1, .02, [0x33241a, 'gravel'], { n: 20 })
    K.wall(-1.9, 1.9, -1.9, 1.9, 0, .5, false, { ghost: true }).post(0, 0, 2.14, 0, .47).post(0, 0, 1.2, 0, 1.6, { slick: true }); K.blob(0, 0, 0, 5.4, 5.4, .5)
    for (let i = 0; i < 5; i++) K.put(['monstera', 'yucca', 'fikus', 'monstera', 'yucca'][i], Math.cos(i * 1.257) * .62, .42, Math.sin(i * 1.257) * .62, { ry: i * 2, s: 1.15, solid: false })
    for (const [y, q, t] of [[3.7, 1.9, .12], [3.2, 1.35, -.16], [2.75, .85, .1]]) {
      // (each ring hangs in three wires of its own from one point in the ceiling)
      const ends = []
      K.at(0, y, 0, { rx: t, rz: t * .6 }, () => {
        K.tube(Array.from({ length: 33 }, (_, i) => [Math.cos(i / 32 * 6.2832) * q, 0, Math.sin(i / 32 * 6.2832) * q]), .035, G(0xffe6c0, .95), 6)
        for (const a of [0, 2.1, 4.2]) ends.push(K.world(Math.cos(a) * q, 0, Math.sin(a) * q))
      })
      const o = K.world(0, 0, 0)
      for (const e of ends) K.tube([e.map((v, i) => v - o[i]), [0, 5, 0]], .005, STEEL, 3)
    }
    K.lamp(0, 3.1, 0, 0xffdcae, 5, 8).halo(0, 3.2, 0, 4, 0xffdcae, .12)
  })
  K.spot('dammen', -3, 0, 84.4, 1.4, 'Titta ner', { title: 'Dammen', text: 'Botten är täckt av mynt. Alla är från nästa år.' })
  // turnstiles before the hall
  for (let i = 0; i < 5; i++) { const x = -14 + i * 1.75; K.box(x, 0, 77.2, .22, 1, 1.3, STEEL, { solid: true, dark: false }).box(x, 1, 77.2, .24, .03, 1.32, paint(0x14171a, 'plain', { rough: .1 })).box(x, .99, 77.75, .1, .01, .14, G(i === 2 ? 0xff4030 : 0x3cff8f, 1)); if (i < 4 && i !== 1 && i !== 2) K.box(x + .87, .85, 77.2, 1.5, .05, .04, STEEL, { solid: true, dark: false }) }
  // sofas, plants the size of trees, posters
  for (const [x, z, a] of [[11, 86, -1.571], [11, 90, -1.571], [7, 91, Math.PI]]) K.at(x, 0, z, a, () => { K.box(0, .14, 0, 2.2, .3, .9, [0x3a5f7d, 'carpet'], { solid: true, dark: false }).box(0, .4, -.38, 2.2, .45, .18, [0x3a5f7d, 'carpet']); for (const s of [-1, 1]) K.box(s * 1.08, .1, 0, .16, .52, .9, [0x3a5f7d, 'carpet']).step(s * 1.08 - .08, s * 1.08 + .08, -.45, .45, 0, .62); K.step(-1.1, 1.1, -.47, -.29, 0, .85); K.blob(0, 0, 0, 3, 1.8) })
  K.post(8.6, 88, .7, 0, .4); K.cyl(8.6, .36, 88, .7, .04, paint(0x1b1e21, 'plain', { rough: .08 }), { n: 22 }).cyl(8.6, 0, 88, .05, .36, STEEL); for (let i = 0; i < 3; i++) K.card(8.4 + i * .2, .407 + i * .004, 87.9 + i * .12, .21, .28, 0, 'magazine', { rx: -Math.PI / 2 })
  for (const [x, z] of [[14.6, 92.6], [14.6, 82], [-14.6, 92.6], [-14.6, 84]]) { K.cyl(x, 0, z, .38, .7, WHITE, { r2: .46, n: 16, solid: { top: 1.6, slick: true } }); K.at(x, .6, z, x, () => { for (let i = 0; i < 16; i++) { const a = i * 2.4, l = .7 + (i % 4) * .22; K.tube([[0, 0, 0], [Math.cos(a) * l * .35, .9 + (i % 3) * .3, Math.sin(a) * l * .35], [Math.cos(a) * l, .8 + (i % 5) * .22, Math.sin(a) * l]], t => .07 * Math.sin(Math.min(1, t * 1.1 + .06) * Math.PI) + .008, [0x3b7a42, 'leaf'], 4) } }) }
  ;['poster1', 'poster2', 'poster3'].forEach((p, i) => K.card(-15.93, 2, 79 + i * 3.4, 1.35, 1.95, Math.PI / 2, p))
  for (let z = 76.5; z < 94; z += 3.5) for (let x = -13; x < 15; x += 5.2) { K.put('panel', x, 5, z); if ((x * 3 + z | 0) % 2 === 0) K.lamp(x, 4.5, z, 0xffe2b8, 2.3, 9) }
  // the first lift, which opens on a wall
  K.at(15.99, 0, 78, -Math.PI / 2, () => { doorframe(K, 0, 0, 0, 1.3, 2.15, 0, STEEL); K.card(0, 1.075, .01, 1.3, 2.15, 0, 'bricks'); K.card(.95, 1.4, .02, .32, .24, 0, 'urfunk'); K.card(0, 2.5, .02, .36, .36, 0, 'plan0', { glow: .5 }) })
  K.spot('mur', 15, 0, 78, 1.4, 'Tryck', { title: 'Hissen', text: 'Dörrarna är öppna, men där korgen ska vara är en tegelmur. Bakom teglet hörs hissmusik.' })
}

export function hall(K, r, doors) {
  shell(K, r, { floor: [0xcfd3d6, 'raised'], wall: [0xd3d8da, 'panel'], ceil: [0x3a4046, 'concrete'], doors, skirt: DARK }); frames(K, r, doors)
  const rnd = dice(5), rack = k => { const m = ['rack', 'rack', 'rackw'][Math.floor(rnd() * 3)], a = rnd() < .5 ? 0 : Math.PI; for (const s of [-1, 0, 1]) k.put(m, s * .92, 0, 0, { ry: a }); k.blob(0, 0, 0, 3.3, 1.7, .6) }
  layMaze(K, r, rack)
  // the walls that slide, on rails in the floor: datacenterworld.js moves them (dctricks.js says when)
  r.movers.forEach((m, n) => { const x = r.box[0] + (m.i + .5) * PITCH, z = r.box[2] + (m.j + 1) * PITCH; for (const s of [-1, 0, 1]) K.put('rackr', x + s * .92, 0, z, { group: `m${n}`, solid: false }); for (const s of [-.3, .3]) K.box(x + PITCH / 2, 0, z + s, 6, .012, .05, STEEL); m.x = x; m.z = z })
  // cold aisles and hot ones: the light says which, and the cold leads inwards
  const [x0, , z0] = r.box, vents = []
  cells(r, (x, z, i, j) => {
    const cold = Math.sin(i * .9 + 1) + Math.sin(j * .7 + i * .3) > -.1
    if ((i + j) % 2) { K.put('tube', x, 4.4 - .3, z, { ry: i % 4 < 2 ? 0 : Math.PI / 2 }); K.lamp(x, 3.9, z, cold ? 0xa8d4ff : 0xffa45c, cold ? 4.4 : 3.6, 8); for (const s of [-.7, .7]) K.box(x + (i % 4 < 2 ? 0 : s), 4.1, z + (i % 4 < 2 ? s : 0), .01, .3, .01, BLACK) }
    if (cold && (i * 3 + j) % 5 === 0) { vents.push([x, z]); K.quad([[x - .3, .004, z + .3], [x + .3, .004, z + .3], [x + .3, .004, z - .3], [x - .3, .004, z - .3]], [0, 1, 0], [0xb9c0c4, 'vent']); K.shaft(x, 0, z, 0, 2.4, 0, .3, .55, 0x9fd4ff, .16) }
  })
  // cable trays overhead, a thousand cables in them
  for (let j = 0; j < 18; j += 2) { const z = z0 + j * 3 + 3; K.box(0, 3.35, z, 72, .02, .5, [0x8d959a, 'mesh']); for (let k = 0; k < 6; k++) K.tube(Array.from({ length: 25 }, (_, i) => [-36 + i * 3, 3.41 + Math.abs(Math.sin(i * 1.3 + k)) * .05, z - .2 + k * .08 + Math.sin(i * .8 + k * 2) * .03]), .028, [[0x2a7fd0, 0x2a7fd0, 0xe0a92a, 0x3a3f44, 0xc43c3c, 0x35a060][k], 'cable'], 5) }
  for (let i = 1; i < 24; i += 4) K.box(x0 + i * 3, 3.75, 45, .5, .3, 54, [0xb9c0c4, 'steel'])
  // what somebody left: a ladder, a chair turned to a wall, tiles taken up over the dark
  K.at(x0 + 40.5, 0, z0 + 25.5, .5, () => { for (const s of [-.22, .22]) { K.tube([[s, 0, -.5], [s * .8, 2, 0]], .025, STEEL, 5).tube([[s, 0, .5], [s * .8, 2, 0]], .025, STEEL, 5) } for (let i = 1; i < 7; i++) K.box(0, i * .28, -.5 + i * .07, .42, .03, .08, STEEL); K.wall(-.3, .3, -.5, .5, 0, 2, false, { slick: true }) })
  for (const [i, j, a] of [[3, 4, .4], [17, 12, 2], [9, 15, 3.6]]) K.put('office chair', x0 + i * 3 + 1.5, 0, z0 + j * 3 + 1.2, { ry: a })
  for (const [i, j] of [[5, 9], [14, 3], [20, 14]]) { const x = x0 + i * 3 + 1.5, z = z0 + j * 3 + 1.5; K.quad([[x - .3, .006, z + .3], [x + .3, .006, z + .3], [x + .3, .006, z - .3], [x - .3, .006, z - .3]], [0, 1, 0], 0x020303); K.at(x + .75, .3, z, { rz: -1.2 }, () => K.box(0, 0, 0, .6, .04, .6, [0xcfd3d6, 'raised'])); K.sag([x - .2, .02, z], [x - .9, .02, z + .5], -.2, .02, [0xe0a92a, 'cable']); K.halo(x, .2, z, .9, 0xff3a20, .25) }
  K.spot('lucka', x0 + 14.5 * 3, 0, z0 + 10.5, 1.2, 'Lyssna', { title: 'Under golvet', text: 'En telefon ringer där nere, långt bort. Den slutar när du lutar dig fram.' })
}

export function gang(K, r, doors) {
  shell(K, r, { floor: [0x8d9498, 'tile'], wall: [0xc8ccc2, 'plain'], ceil: [0xe3e4df, 'ceiling'], doors, skirt: [0x4a5a50, 'plain'] })
  // the same six metres, over and over: a door on each side, a lamp, a pipe, the same scratch
  for (let z = -58; z < 68; z += 6) {
    K.put('tube', -41.5, 2.9, z + 3, { ry: 0 }); K.lamp(-41.5, 2.6, z + 3, 0xe9ffe6, 3, 6.4); K.halo(-41.5, 2.75, z + 3, 1.6, 0xe9ffe6, .16)
    for (const [x, a] of [[-42.985, Math.PI / 2], [-40.015, -Math.PI / 2]]) { if (doors.some(d => (d.side === 'w') === (a > 0) && Math.abs(d.at - (z + 3)) < 1.7)) continue; K.at(x, 0, z + 3, a, () => { doorframe(K, 0, 0, 0, 1, 2.1, 0, DARK, .08); K.box(0, 0, -.01, 1, 2.1, .03, [0x5f7a80, 'steel']).box(.38, 1, .03, .12, .03, .05, STEEL).box(0, 1.45, .008, .3, .36, .01, paint(0x101418, 'plain', { rough: .05 })) }); K.card(x + (a > 0 ? .012 : -.012), 2.35, z + 3, .5, .2, a, 'gang13') }
    K.tube([[-42.8, 2.6, z], [-42.8, 2.6, z + 6]], .07, [0xb7472e, 'plain'], 8).tube([[-42.8, 2.4, z], [-42.8, 2.4, z + 6]], .045, STEEL, 6).box(-42.9, 2.3, z + .4, .18, .4, .05, DARK)
    K.quad([[-42.98, 1.05, z + 5], [-42.98, 1.05, z + 4.3], [-42.98, 1.09, z + 4.3], [-42.98, 1.1, z + 5]], [1, 0, 0], 0x7a7f74)
  }
  frames(K, r, doors)
}

export function drift(K, r, doors) {
  shell(K, r, { floor: [0x3a4350, 'carpet'], wall: [0x222a33, 'panel'], ceil: [0x20262c, 'ceiling'], doors }); frames(K, r, doors)
  // the wall of screens: the one in the middle shows the one who looks at it (r.live)
  const S = ['cams', 'graph', 'code', 'gem', 'cams', 'snow', 'graph', 'blue']
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const z = -48 + i * 2, y = .8 + j * 1.05; if (i > 2 && i < 6 && j > 0 && j < 3) continue; K.box(-65.9, y, z, .12, 1.02, 1.9, BLACK).card(-65.83, y + .51, z, 1.82, .95, Math.PI / 2, S[(i * 3 + j * 5) % 8], { glow: .75 }) }
  K.box(-65.9, 1.85, -40, .12, 2.1, 5.9, BLACK); K.mark('live', -65.83, 2.9, -40, { w: 5.75, h: 1.98, ry: Math.PI / 2 })
  for (const z of [-46, -40, -34]) K.lamp(-64.4, 2.6, z, 0x7fc4ff, 6, 11)
  // three rows of desks in arcs, each lit by its own screens
  for (const [k, x] of [[0, -60], [1, -55], [2, -50]]) for (let i = 0; i < 5; i++) { const z = -47 + i * 3.5, y = 0; K.at(x + Math.abs(i - 2) * .35, y, z, -Math.PI / 2, () => { K.put('desk', 0, 0, 0, { tint: 0x8a94a0 }); for (const s of [-1, 1]) { K.put('monitor', s * .36, .735, -.12, { ry: s * -.2 }); K.at(s * .36, .735, -.12, s * -.2, () => K.card(0, .3, -.003, .54, .32, 0, S[(i + k + (s + 1)) % 6], { glow: .8 })) } K.put('keyboard', 0, .735, .2); K.put('mug', .62, .735, .2); if ((i + k) % 3) K.put('office chair', .1, 0, .8, { ry: (i * 5 + k) % 6 * .2 - .5 }); K.lamp(0, 1.2, .5, 0x8fd0ff, 1.1, 3.4) }) }
  for (let z = -48; z < -30; z += 5) for (const x of [-60, -51]) { K.put('panel', x, 5, z, { tint: 0x55606a }); K.lamp(x, 4.6, z, 0x9fb8d8, 1.3, 7) }
  K.spot('skarm', -63.4, 0, -40, 3, 'Titta', { title: 'Kamera 4', text: 'Skärmen visar dig bakifrån, i det här rummet, just nu. Du vänder dig om. Det finns ingen kamera där.' })
}

// how far under the lowest gallery the shaft's bottom is
const PIT = .3
// the shaft through all of it: a gallery round it on every level, and in its middle a column of machines from top to bottom
export function schakt(K, r, doors) {
  const Y = [...LEVELS].reverse(), top = r.y + r.h
  Y.forEach((y, n) => {
    const h = (Y[n + 1] ?? top) - y, plan = 4 - n
    shell(K, { box: r.box, y, h }, { floor: null, wall: [0x59626a, 'concrete'], ceil: n === 4 ? [0x15181b, 'concrete'] : null, doors: doors.filter(d => Math.abs(d.y + r.y - y) < .1).map(d => ({ ...d, y: 0 })) })
    r.floors.pop()
    for (const d of doors) if (!d.lift && Math.abs(d.y + r.y - y) < .1) { const e = d.side === 'w' || d.side === 'e'; K.at(d.side === 'w' ? -15 : d.side === 'e' ? 15 : d.at, y, d.side === 'n' ? -15 : d.side === 's' ? 15 : d.at, e ? Math.PI / 2 : 0, () => doorframe(K, 0, 0, 0, d.w, d.h, 0, DARK, .3)) }
    for (const [a, b, c, d] of [[-15, 15, -15, -10], [-15, 15, 10, 15], [-15, -10, -10, 10], [10, 15, -10, 10]]) { K.quad([[a, y, d], [b, y, d], [b, y, c], [a, y, c]], [0, 1, 0], [0x767f86, 'vent']); K.quad([[a, y - .25, c], [b, y - .25, c], [b, y - .25, d], [a, y - .25, d]], [0, -1, 0], [0x3b4248, 'steel']); K.floor(a, b, c, d, y); K.wall(a, b, c, d, y - .25, y - .02) }
    for (let s = 0; s < 4; s++) K.at(0, y, 0, s * Math.PI / 2, () => {
      const gate = n === 0 && s === 0 // (the bridge to the lift in the column)
      K.box(0, -.25, 10, 20, .27, .06, G(0x2f9fd8, .28)); const runs = gate ? [[-10, -1.1], [1.1, 10]] : [[-10, 10]]
      for (const [a, b] of runs) { const m = (a + b) / 2, l = b - a; for (const h1 of [.35, .7, 1.05]) K.box(m, h1, 10.08, l, .035, .035, STEEL); for (let x = a; x <= b + .01; x += l / Math.round(l / 2)) K.box(x, 0, 10.08, .05, 1.08, .05, STEEL); K.wall(a, b, 10, 10.15, 0, 1.6, false, { top: 1.08 }) }
      for (let x = -12; x <= 12; x += 8) { K.box(x, 3.1, 14.85, 1.4, .1, .16, WHITE).box(x, 3.06, 14.8, 1.3, .04, .1, G(0xffe2b8, 1)); K.lamp(x, 2.9, 14.4, 0xffd9a8, 5, 9); K.halo(x, 3.05, 14.7, 2.4, 0xffd9a8, .2) }
      K.card(5.4, 1.9, 14.98, 1.1, 1.1, Math.PI, `plan${plan}`, { glow: .55 })
    })
  })
  // the machines in the column, in rings, their lamps running down it
  for (let y = r.y + 3.2, n = 0; y < top - 1; y += 2.45, n++) { for (let i = 0; i < 16; i++) { const a = (i + (n % 2) * .5) / 16 * TAU; K.put('rack', Math.sin(a) * 4, y, Math.cos(a) * 4, { ry: a, solid: false }) } K.cyl(0, y - .16, 0, 4.7, .1, [0x20262b, 'steel'], { n: 32 }) ; if (n % 3 === 0) { K.cyl(0, y - .1, 0, 4.72, .05, G(n % 2 ? 0x2fb8ff : 0x7a5cff, .9), { n: 32, caps: false }); for (let i = 0; i < 4; i++) K.lamp(Math.sin(i * 1.571 + .8) * 6.4, y, Math.cos(i * 1.571 + .8) * 6.4, n % 2 ? 0x2fb8ff : 0x7a5cff, 5, 13) } }
  K.wall(-4.6, 4.6, -4.6, -1.5, r.y, top); K.wall(-4.6, -1.5, -1.5, 3.4, r.y, top); K.wall(1.5, 4.6, -1.5, 3.4, r.y, top)
  // great cables down past the galleries, and what holds the column
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU + (i % 3) * .06, R = 6.4 + (i % 4) * .7; const at = (_, j) => [Math.cos(a + Math.sin(j * .5 + i) * .05) * R, r.y - 1 + j * 5.2, Math.sin(a + Math.sin(j * .5 + i) * .05) * R], P = Array.from({ length: 24 }, at); P.forEach(([x, y, z], j) => { if (j) K.post((x + P[j - 1][0]) / 2, (z + P[j - 1][2]) / 2, .22, P[j - 1][1], y, { slick: true }) }); K.tube(P, .05 + (i % 5) * .035, [[0x1d2226, 0x233a52, 0x1d2226, 0x5a2a22][i % 4], 'cable'], 6) }
  for (const y of LEVELS) for (let i = 0; i < 4; i++) K.at(0, y - .6, 0, i * Math.PI / 2 + Math.PI / 4, () => K.box(0, 0, 9.4, .3, .3, 9.6, DARK).tube([[0, -2.4, 4.6], [0, 0, 12]], .09, DARK, 6))
  for (let i = 0; i < 4; i++) K.shaft(Math.cos(i * 1.57 + .8) * 7.4, top - 2, Math.sin(i * 1.57 + .8) * 7.4, 0, -70, 0, .5, 2.6, 0x9fd4ff, .07)
  // the bottom: nothing but light a long way down; and the bridge to the lift
  // (one falls down here over any of the railings, and jumps back up over the lowest)
  K.floor(-10, 10, -10, 10, r.y - PIT); K.quad([[-10, r.y - PIT, 10], [10, r.y - PIT, 10], [10, r.y - PIT, -10], [-10, r.y - PIT, -10]], [0, 1, 0], paint(0x06080a, 'steel', { rough: .08 }))
  K.box(0, r.y - .1, 6.6, 2.2, .1, 7, [0x767f86, 'vent']); K.floor(-1.1, 1.1, 3.1, 10.2, r.y); for (const s of [-1, 1]) { for (const h of [.5, 1.05]) K.box(s * 1.08, r.y + h, 6.7, .04, .04, 6.8, STEEL); K.wall(s > 0 ? 1.08 : -1.2, s > 0 ? 1.2 : -1.08, 3.3, 10.1, r.y, r.y + 1.6, false, { top: r.y + 1.08 }) }
}

const COPY = (K, y = .735, up = 1) => { K.put('monitor', -.1, y, -.16); K.at(-.1, y, -.16, 0, () => K.card(0, .3 * up, -.003, .54, .32, 0, 'desk', { glow: .7 })); K.put('keyboard', -.1, y, .14); K.put('mouse', .2, y, .14); K.put('mug', .42, y, .06, { ry: .6 }); K.put('photo', .6, y, -.18, { ry: -.4 }); K.put('plant', -.62, y, -.2); K.put('phone', -.6, y, .16, { ry: .2 }) }
// the office: a maze of partitions, and at every desk the same mug, the same plant, the same family
export function kontor(K, r, doors, { over = false } = {}) {
  const [x0, x1, z0, z1] = r.box, W = x1 - x0, D = z1 - z0
  if (!over) shell(K, r, { floor: [0x55677a, 'carpet'], wall: [0xdfe0da, 'plain'], ceil: [0xb9bcb8, 'ceiling'], doors, skirt: [0x3a3f44, 'plain'] })
  else shell(K, r, { floor: [0xf4f4ef, 'ceiling'], wall: [0xcfd4cf, 'plain'], ceil: [0x55677a, 'carpet'], doors })
  if (!over) frames(K, r, doors)
  const rnd = dice(3), set = (x, z, ry, n) => K.at(x, 0, z, ry, () => {
    K.put('partition', 0, 0, -.5); K.put('partition', -.92, 0, .4, { ry: Math.PI / 2 }); if (n % 3) K.put('partition', .92, 0, .4, { ry: Math.PI / 2 })
    K.put('desk', 0, 0, 0); COPY(K); K.put('office chair', .1, 0, .85, { ry: over ? 0 : Math.PI * (n % 4 === 0 ? 1 : .1) }); K.put('bin', .75, 0, .8); K.card(.3, 1.25, -.46, .24, .28, 0, 'calendar'); K.card(-.5, 1.2, -.46, .08, .08, 0, 'postit'); K.blob(0, 0, .1, 2, 1.2, .5)
  })
  let n = 0
  for (let x = x0 + 4; x < x1 - 3; x += 4.4) for (let z = z0 + 3; z < z1 - 2; z += 4.6) { if (rnd() < .1 || (!over && Math.abs(z) < 1.9 && x > -30) || (!over && x < x0 + 13 && z > 3)) { n++; continue } set(x, z, (Math.floor(rnd() * 4)) * Math.PI / 2, n++) }
  for (let x = x0 + 2.4; x < x1; x += 3.6) for (let z = z0 + 2.4; z < z1; z += 3.6) { const dead = rnd() < .14; K.put('panel', x, 3, z, { tint: dead ? 0x30343a : 0xffffff }); if (!dead) K.lamp(x, 2.75, z, over ? 0xbfe6c8 : 0xf6faff, over ? 1.5 : 1.9, 6) }
  if (over) { for (let i = 0; i < 46; i++) K.put('sheet', x0 + 1 + rnd() * (W - 2), .4 + rnd() * 2.2, z0 + 1 + rnd() * (D - 2), { ry: rnd() * 6, rx: rnd() - .5, rz: rnd() - .5 }); return }
  // a meeting where every chair is turned to the wall, the copier, the cooler, the board
  K.glass(() => { K.box(x0 + 12, 0, 8.4, .05, 3, 11, paint(0xbfe0e6, 'plain', { rough: .05 })).box(x0 + 4.4, 0, 3, 8.8, 3, .05, paint(0xbfe0e6, 'plain', { rough: .05 })) }); K.wall(x0 + 11.9, x0 + 12.1, 3, 14, 0, 3, false); K.wall(x0, x0 + 8.8, 2.9, 3.1, 0, 3, false)
  K.box(x0 + 6, .7, 8.6, 5, .05, 1.6, [0x6a4a30, 'wood']).box(x0 + 6, 0, 8.6, 3.4, .7, .5, BLACK); K.wall(x0 + 3.5, x0 + 8.5, 7.8, 9.4, 0, .75, false); K.blob(x0 + 6, 0, 8.6, 6.4, 3); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) K.put('office chair', x0 + 4 + i, 0, 8.6 + s * 1.5, { ry: s > 0 ? 0 : Math.PI })
  K.card(x0 + .05, 1.6, 8.6, 3.2, 2, Math.PI / 2, 'tavla'); K.spot('tavla', x0 + 1.2, 0, 8.6, 1.8, 'Läs', { title: 'Whiteboardtavlan', text: '”Mål: mer.” Under det, i grönt, en kurva som bara går uppåt. Längst ner: ”dörren var här i går”. Pennan är varm.' })
  K.box(-19, 0, 10, 1.2, 1.05, .8, WHITE, { solid: { top: 1.15 } }).box(-19, 1.05, 10.1, 1.1, .1, .6, BLACK).box(-19.8, .7, 10, .4, .03, .4, WHITE); for (let i = 0; i < 26; i++) K.put('sheet', -20.4 + Math.sin(i * 2.3) * 1.2, .006 + i * .003, 9.4 + Math.cos(i * 1.7) * 1.3, { ry: i })
  K.cyl(-19, 0, -11, .17, .95, WHITE, { solid: { top: 1.37, slick: true } }).cyl(-19, .95, -11, .14, .42, paint(0x6fb8e8, 'plain', { rough: .05, glow: .05 }), { n: 14 }); K.spot('kopiator', -19.6, 0, 9.3, 1.5, 'Ta ett papper', { title: 'Kopian', text: 'En kopia av en kopia av din hand. Du har aldrig lagt handen på glaset.' })
  const c = ['clock', 'clockb', 'clockc']; c.forEach((q, i) => K.disc(x1 - .02, 2.45, -5 - i * 1.2, .25, -Math.PI / 2, q)); K.spot('telefon', -40, 0, 0, 2.2, 'Svara', { ring: true, title: 'Telefonen', text: '”…och nu lyfter du luren”, säger en röst. Det är din egen. Klick.' })
}
// the same office, where the ceiling is the floor
export function kontor2(K, r, doors) {
  shell(K, r, { floor: [0xf4f4ef, 'ceiling'], wall: [0xcfd4cf, 'plain'], ceil: [0x55677a, 'carpet'], doors }); const kept = [r.solids.length, r.floors.length, r.lamps.length]
  K.at(0, r.h, 0, { sy: -1 }, () => { const was = K.quad; void was; upside(K, r) })
  // (the desks overhead are nothing to walk round, but one's head meets them)
  r.steps.push(...r.solids.slice(kept[0]))
  r.solids.length = kept[0]; r.floors.length = kept[1]
  // (the lamps are in the floor now, and one walks round them)
  const [x0, x1, z0, z1] = r.box, rnd = dice(12)
  for (let i = 0; i < 9; i++) { const x = x0 + 3 + rnd() * (x1 - x0 - 6), z = z0 + 4 + rnd() * (z1 - z0 - 8); if (Math.abs(x) < 1.6) continue; K.box(x, 0, z, .2, 3, 3.4, [0x7e93a3, 'carpet'], { solid: true }) }
  for (let z = z0 + 6; z < z1 - 5; z += 6) for (const s of [-1, 1]) K.box(s * 7.4, 0, z + s, 9.4, 3, .18, [0xcfd4cf, 'plain'], { solid: true })
  K.spot('tak', 0, 0, 40, 1.6, 'Titta upp', { title: 'Taket', text: 'Skrivborden hänger uppifrån, och kaffet ligger kvar i muggarna. Det är inte de som är fel. Det är du.' })
}
function upside(K, r) {
  const [x0, x1, z0, z1] = r.box, rnd = dice(8); let n = 0
  for (let x = x0 + 3; x < x1 - 2; x += 4.4) for (let z = z0 + 3; z < z1 - 2; z += 4.4) { if (rnd() < .12) continue; K.at(x, 0, z, Math.floor(rnd() * 4) * Math.PI / 2, () => { K.put('desk', 0, 0, 0); COPY(K, .735); K.put('office chair', .1, 0, .85, { ry: Math.PI * (n++ % 3) * .5 }); K.put('bin', .75, 0, .8) }) }
  for (let x = x0 + 2.4; x < x1; x += 3.6) for (let z = z0 + 2.4; z < z1; z += 3.6) { const dead = rnd() < .2; K.put('panel', x, 3, z, { tint: dead ? 0x30343a : 0xffffff }); if (!dead) K.lamp(x, 2.55, z, 0xc8f0d0, 1.9, 6) }
  for (let i = 0; i < 60; i++) K.put('sheet', x0 + 1 + rnd() * 26, .4 + rnd() * 2.2, z0 + 1 + rnd() * 42, { ry: rnd() * 6, rx: rnd() - .5, rz: rnd() - .5 })
}

export function vant(K, r, doors) {
  shell(K, r, { floor: [0x7a2f38, 'carpet'], wall: { n: [0xcbb98f, 'wood'], s: [0xcbb98f, 'wood'], w: [0xd9cda8, 'plain'], e: [0xd9cda8, 'plain'] }, ceil: [0xefe6cc, 'ceiling'], doors, skirt: [0x4a3320, 'wood'] }); frames(K, r, doors, [0x4a3320, 'wood'])
  // hundreds of chairs, in rows one has to find one's way through (their other side: r.turned)
  const rnd = dice(17)
  for (let i = 0; i < 13; i++) for (let j = 0; j < 27; j++) { const x = 22.4 + i * 2.7, z = -11.9 + j * .88; if ((j * 7 + i * 5) % 11 < 3 || (i === 12 && Math.abs(z) < 2)) continue; for (const [g, a] of [['fram', -Math.PI / 2], ['bak', Math.PI / 2]]) K.put('chair', x, 0, z, { ry: a + (rnd() < .04 ? .7 : 0), group: g, solid: false }); K.wall(x - .24, x + .24, z - .44, z + .44, 0, .9, false, { top: .47 }); K.blob(x, 0, z, .7) }
  // the queue: what is served now is told by datacenterworld.js
  K.box(59.86, 2.4, 0, .16, 1.3, 4.6, BLACK, { solid: false }); K.mark('ko', 59.77, 3.05, 0, { w: 4.3, h: 1.05, ry: -Math.PI / 2 }); K.lamp(58.4, 2.9, 0, 0xff4a30, 4, 9)
  K.at(20.2, 0, 3.4, Math.PI / 2, () => { K.box(0, 0, 0, .4, 1.3, .35, [0xb7472e, 'plain'], { solid: true }).box(0, 1.02, .18, .2, .05, .04, WHITE); K.card(0, 1.18, .18, .26, .1, 0, 'ko', { glow: .4 }) }); K.spot('lapp', 20.7, 0, 3.4, 1.4, 'Ta en nummerlapp', { title: 'Nummerlappen', text: 'Du får nummer 2. Displayen visar 4 294 967 295. Efter det kommer 0, sedan 1, sedan du.' })
  // the hatch that is shut, clocks that don't agree, a television nobody turned off
  K.box(59.9, .9, -8, .15, 1.3, 3, [0x8d959a, 'panel']).card(59.8, 1.6, -8, .8, .4, -Math.PI / 2, 'strax'); ['clock', 'clockb', 'clockc', 'clock13', 'clock'].forEach((c, i) => K.disc(26 + i * 6, 3.1, -12.97, .4, 0, c)); K.box(40, 2.3, 12.6, 1.5, 1, .5, BLACK).card(40, 2.8, 12.34, 1.35, .88, Math.PI, 'snow', { glow: .9 }); K.lamp(40, 2.6, 11.4, 0xcfd8ff, 2.4, 6)
  for (let i = 0; i < 6; i++) { const x = 24 + i * 6; K.card(x, 1.9, 12.97, 1, .8, Math.PI, 'painting'); K.box(x + 2.4, 0, 12.4, .7, .45, .7, [0x4a3320, 'wood'], { solid: { top: 1, slick: true }, dark: false }); K.put('plant', x + 2.4, .45, 12.4, { s: 2.6, tint: 0xa89060 }) }
  for (let x = 21; x < 60; x += 4.2) for (const z of [-9, -3, 3, 9]) { K.put('panel', x, 4.2, z, { tint: 0xffe0b0 }); K.lamp(x, 3.8, z, 0xffd49a, 2.5, 8) }
  K.box(39, .4, -12.3, 2, .04, .6, [0x4a3320, 'wood']).step(38, 40, -12.6, -12, 0, .44).box(39, 0, -12.3, 1.8, .4, .4, [0x4a3320, 'wood'], { solid: true, dark: false }); for (let i = 0; i < 8; i++) K.card(38.2 + i * .23, .447 + i * .002, -12.3 + (i % 3) * .1, .21, .28, i * .5, 'magazine', { rx: -Math.PI / 2 })
}

export function arkiv(K, r, doors) {
  const [, , z0, z1] = r.box, rnd = dice(23), L = [0x54381d, 'wood']
  shell(K, r, { floor: [0x4f3722, 'wood'], wall: [0x4a3524, 'wood'], ceil: [0x2a2018, 'concrete'], doors }); frames(K, r, doors, [0xb08d3e, 'steel'])
  const block = (x, z, ry, high) => { for (let n = 0; n < high; n++) { K.put('drawers', x, n * 2.46, z, { ry, solid: false }); if (rnd() < .3) K.at(x, n * 2.46, z, ry, () => K.put('drawer out', -.4 + Math.floor(rnd() * 5) * .2, .1 + Math.floor(rnd() * 11) * .19, .3)) } }
  // three storeys of drawers along the walls, and islands of them that make a maze of the floor
  for (let z = z0 + .5; z < z1; z += 1) for (const s of [-1, 1]) { const door = doors.find(d => d.side === (s < 0 ? 'w' : 'e') && Math.abs(d.at - z) < 1.7); if (door) { K.at(s * 13.7, 2.46, z, 0, () => K.box(0, 0, 0, .6, .1, 1, L)); for (const n of [1, 2]) K.put('drawers', s * 13.7, n * 2.46, z, { ry: -s * Math.PI / 2, solid: false }) } else { block(s * 13.7, z, -s * Math.PI / 2, 3); K.wall(s > 0 ? 13.4 : -14, s > 0 ? 14 : -13.4, z - .5, z + .5, 0, 7.4) } }
  for (let j = 0; j < 14; j++) { const z = z0 + 6 + j * 4.7; for (let i = -2; i <= 2; i++) { if (rnd() < .24 || (i === 0 && (j % 3 === 1 || j > 12 || j < 1))) continue; const turned = rnd() < .45, x = i * 4.6, high = rnd() < .3 ? 2 : 1; K.at(x, 0, z, turned ? Math.PI / 2 : 0, () => { for (const s of [-1.5, -.5, .5, 1.5]) { block(s, .3, 0, high); block(s, -.3, Math.PI, high) } K.wall(-2, 2, -.62, .62, 0, 2.46 * high); K.blob(0, 0, 0, 4.6, 2, .7); if (high === 1) { K.put('banker', -1, 2.46, 0); K.put('banker', 1, 2.46, 0, { ry: 1 }); K.lamp(0, 3, .9, 0xffd890, 2, 6); K.lamp(0, 3, -.9, 0xffd890, 2, 6) } }) } }
  // iron galleries, ladders on wheels, lamps on long chains
  for (const s of [-1, 1]) { for (const y of [4.95]) { K.box(s * 12.9, y - .06, (z0 + z1) / 2, 1, .06, z1 - z0, [0x3a3a3a, 'mesh']).box(s * 12.42, y + .95, (z0 + z1) / 2, .04, .04, z1 - z0, [0xb08d3e, 'steel']); for (let z = z0 + 1; z < z1; z += 2) K.box(s * 12.42, y, z, .03, .95, .03, [0xb08d3e, 'steel']) } for (let i = 0; i < 4; i++) { const z = z0 + 11 + i * 16; K.at(s * 12.6, 0, z, 0, () => { for (const q of [-.25, .25]) K.tube([[-s * .5, 0, q], [s * .5, 4.8, q]], .03, L, 6); for (let n = 1; n < 16; n++) K.tube([[-s * .5 + s * n / 16, n * .3, -.25], [-s * .5 + s * n / 16, n * .3, .25]], .015, L, 5) }) } }
  for (let z = z0 + 5, i = 0; z < z1; z += 7.5, i++) for (const x of [-6.5, 6.5]) { K.tube([[x, 9, z], [x, 5.6, z]], .012, BLACK, 4).lathe(x, 5.2, z, [[.42, 0], [.3, .2], [.06, .4]], [0x1f5a3c, 'plain'], 14).ball(x, 5.24, z, .11, G(0xffd890, 1), 6); K.lamp(x, 5, z, 0xffcf85, 7, 11); K.shaft(x, 5.2, z, 0, -5, 0, .35, 2.2, 0xffd890, .1); K.halo(x, 5.2, z, 1.6, 0xffd890, .35) }
  // cards that have come loose, and hang where they were let go of
  ;['card1', 'card2', 'card3', 'card4'].forEach((c, i) => { for (let n = 0; n < 9; n++) K.card(-11 + rnd() * 22, 1 + rnd() * 4.5, z0 + 5 + rnd() * 62, .3, .15, rnd() * 6, c, { rx: rnd() - .5, glow: .12 }); K.spot(`kort${i}`, [-2.4, 2.4, -2.4, 2.4][i], 0, z1 - 9 - i * 15, 1.7, 'Läs', { title: 'Arkivet', text: ['”varför hummar det i väggen”. Sökt 03.12. En träff: det här rummet.', '”kan en byggnad minnas mig”. Sökt 03.13. En träff: ja.', '”tjusterby finns det”. Sökt 03.13. Noll träffar. Menade du: Tjustreby?', '”hur stänger man av en dröm”. Sökt 03.14. Av dig.'][i] }); K.card([-2.4, 2.4, -2.4, 2.4][i], 1.6, z1 - 9 - i * 15, .5, .25, i, c, { glow: .3 }) })
  K.card(0, 5.4, z1 - .03, 4, .9, Math.PI, 'arkiv', { glow: .2 })
}

// paper to the ceiling: bundles, binders and boxes, nobody's order
export function papper(K, r, doors) {
  shell(K, r, { floor: [0x8a7a5c, 'boards'], wall: [0xd8cdb0, 'paper'], ceil: [0x4c4538, 'boards'], doors }); frames(K, r, doors, [0x4a3320, 'wood'])
  const rnd = dice(29), T = [0xf4efe0, 0xe6dcc0, 0xd8c8a0, 0xf0e8d2, 0xe8e2d4, 0xd9b98a]
  layMaze(K, r, (k, n, p) => { let x = -p / 2 - .3; while (x < p / 2 + .25) { const w = .34 + rnd() * .3; let y = 0; const H = 2.2 + rnd() * 1.5; while (y < H) { const h = .18 + rnd() * .5; k.at(x + w / 2, y, (rnd() - .5) * .12, (rnd() - .5) * .22, () => k.box(0, 0, 0, w, h, .62 + rnd() * .2, [T[Math.floor(rnd() * 6)], 'paper'], { bottom: false })); if (rnd() < .16) k.at(x + w / 2, y + .02, 0, 0, () => k.box(0, 0, 0, w + .01, .26, .9, 0xffffff, { art: 'bindrar', face: 'z+z-', bottom: false })); y += h } x += w - .02 } k.wall(-p / 2 - .3, p / 2 + .3, -.42, .42, 0, 3.4); k.blob(0, 0, 0, p + 1, 1.7, .6) })
  cells(r, (x, z, i, j) => { if ((i * 2 + j) % 3 === 0) { K.put('bulb', x, r.h, z); K.lamp(x, r.h - 1.15, z, 0xffb868, 3.6, 7); K.halo(x, r.h - 1.06, z, 1.1, 0xffc080, .4) } for (let n = 0; n < 3; n++) if (rnd() < .6) K.put('sheet', x + (rnd() - .5) * 2, .008 + n * .002, z + (rnd() - .5) * 2, { ry: rnd() * 6 }) ; if (rnd() < .2) K.put('sheet', x, 1 + rnd() * 1.4, z, { ry: rnd() * 6, rx: rnd(), rz: rnd() }) })
  K.spot('bunt', -40.5, 0, -40.5, 1.6, 'Dra ut ett papper', { title: 'Ett papper', text: 'En utskrift av allt du har sagt i dag. Sista raden är den du just tänker säga.' })
}

// the stair: three floors of it can be seen each way, and all of them are the same one (dctricks.js)
export function trapp(K, r) {
  const H = 4.8, W = paint(0xb9b2a0, 'concrete'), P = [0x6f7680, 'concrete'], z0 = r.box[2], one = r.id === 'trapp4'
  r.open = true // (no ceiling: there is always another flight)
  for (let n = -3; n <= 3; n++) K.at(0, n * H, 0, 0, () => {
    const slab = (a, b, c, d, y) => { K.quad([[a, y, d], [b, y, d], [b, y, c], [a, y, c]], [0, 1, 0], P); K.quad([[a, y - .2, c], [b, y - .2, c], [b, y - .2, d], [a, y - .2, d]], [0, -1, 0], W); K.floor(a, b, c, d, y) }
    slab(-4, 4, z0, z0 + 2, 0); slab(2, 4, z0 + 6, z0 + 8, -1.6); slab(-4, -2, z0 + 6, z0 + 8, -3.2)
    // (the steps: ten to a flight)
    for (let i = 0; i < 10; i++) { const h = .16, y = -h * (i + 1); K.box(3, y - .1, z0 + 2.2 + i * .4, 2, h + .1, .4, P).box(3, y + h - .012, z0 + 2.02 + i * .4, 2, .014, .05, [0xe2b526, 'plain']); K.box(1.8 - i * .4, -1.6 + y - .1, z0 + 7, .4, h + .1, 2, P).box(1.98 - i * .4, -1.6 + y + h - .012, z0 + 7, .05, .014, 2, [0xe2b526, 'plain']); K.box(-3, -3.2 + y - .1, z0 + 5.8 - i * .4, 2, h + .1, .4, P).box(-3, -3.2 + y + h - .012, z0 + 5.98 - i * .4, 2, .014, .05, [0xe2b526, 'plain']) }
    K.floor(2, 4, z0 + 2, z0 + 6, 0, -1.6, 'z'); K.floor(-2, 2, z0 + 6, z0 + 8, -3.2, -1.6, 'x'); K.floor(-4, -2, z0 + 2, z0 + 6, -4.8, -3.2, 'z')
    // the rail round the well, and its walls
    for (const [a, b] of [[[2, 0, z0 + 2], [2, -1.6, z0 + 6]], [[2, -1.6, z0 + 6], [-2, -3.2, z0 + 6]], [[-2, -3.2, z0 + 6], [-2, -4.8, z0 + 2]], [[-2, 0, z0 + 2], [2, 0, z0 + 2]]]) { for (const y of [.5, 1]) K.tube([[a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]]], .03, [0x2f69a3, 'plain'], 6); for (let i = 0; i <= 8; i++) { const t = i / 8; K.box(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, .03, 1, .03, [0x2f69a3, 'plain']) } }
    // (the well has no bottom, so nobody gets over its rail)
    K.wall(-1.95, 1.95, z0 + 2.05, z0 + 5.95, -4.6, 1.2, false, { top: Infinity })
    K.quad([[4, -4.8, z0 + 8], [4, -4.8, z0], [4, 0, z0], [4, 0, z0 + 8]], [-1, 0, 0], W); K.quad([[-4, -4.8, z0], [-4, -4.8, z0 + 8], [-4, 0, z0 + 8], [-4, 0, z0]], [1, 0, 0], W); K.quad([[4, -4.8, z0 + 8], [-4, -4.8, z0 + 8], [-4, 0, z0 + 8], [4, 0, z0 + 8]], [0, 0, -1], W)
    for (const [a, b, c, d] of [[-4, -1.1, 0, 2.4], [1.1, 4, 0, 2.4], [-4, 4, 2.4, 4.8]]) K.quad([[a, c, z0], [b, c, z0], [b, d, z0], [a, d, z0]], [0, 0, 1], W)
    K.wall(4, 4.5, z0, z0 + 8, -4.8, 0); K.wall(-4.5, -4, z0, z0 + 8, -4.8, 0); K.wall(-4, 4, z0 + 8, z0 + 8.5, -4.8, 0); K.wall(-4, -1.1, z0 - .5, z0, 0, 4.8); K.wall(1.1, 4, z0 - .5, z0, 0, 4.8); K.wall(-1.1, 1.1, z0 - .5, z0, 2.4, 4.8)
    doorframe(K, 0, 0, z0, 2.2, 2.4, 0, DARK)
    if (n) { K.wall(-1.1, 1.1, z0 - .5, z0 - .1, 0, 2.4); for (const s of [-1, 1]) K.quad([[s * 1.1, 0, z0 - 3], [s * 1.1, 0, z0], [s * 1.1, 2.4, z0], [s * 1.1, 2.4, z0 - 3]], [-s, 0, 0], [0x3b4046, 'panel']); K.quad([[-1.1, 0, z0], [1.1, 0, z0], [1.1, 0, z0 - 3], [-1.1, 0, z0 - 3]], [0, 1, 0], [0x55595e, 'steel']) }
    K.card(1.9, 1.7, z0 + .02, .7, .7, 0, 'trappa'); K.card(-1.9, 1.7, z0 + .02, .7, .7, 0, one ? 'plan4' : 'plan1', { glow: .3 })
    K.box(0, 3.5, z0 + .1, 1.6, .14, .14, WHITE).box(0, 3.46, z0 + .12, 1.5, .05, .1, G(0xfff0cc, 1)); K.lamp(0, 3.2, z0 + .8, 0xffe9c0, 4.6, 8); K.halo(0, 3.5, z0 + .3, 2, 0xffe9c0, .2)
    K.box(0, -.9, z0 + 7.9, 1.6, .14, .14, WHITE).box(0, -.94, z0 + 7.85, 1.5, .05, .1, G(0xcfe6ff, 1)); K.lamp(0, -1.1, z0 + 7.2, 0xcfe6ff, 3.6, 7)
    K.tube([[3.8, -4.8, z0 + 7.8], [3.8, 0, z0 + 7.8]], .09, [0xb7472e, 'plain'], 8)
  })
  K.spot('trappa', -2.8, 0, z0 + 1, 1.2, 'Läs', { title: 'På väggen', text: one ? '”Du gick upp. Grattis, du är längst ner.”' : '”Jag har gått ner i tre timmar. Dörren är alltid samma dörr. Prova uppåt.”' })
}
export { CAR }
