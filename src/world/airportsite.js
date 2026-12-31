// Helsingfors–Tjusterby flygplats as it is built on its plot (airport.js), stage by stage: in runway coordinates, x along the runway
// and z across it, the runway along the plot's north edge, then the taxiway, the apron with its gates, the terminal, the drive
// before its doors and the car park, whose way in is Fallasvägen's end (airport.js ROAD). The models: assets/buildings/airport.js.
import * as THREE from 'three/webgpu'
import { standardMat } from './material.js'
import { AIR } from './data.js'
import { PLOT, ROAD } from './airport.js'
import { clamp, rng, smooth } from './geo.js'
import { MAT, asphaltLot, box, cone, cyl, instanced, merge, mesh, part } from './kit.js'
import { BIG_SIZE, CAR_SIZE } from './vehicles.js'
import { TERMINAL, baggageTrain, hangar, lampPost, terminal, tower } from '../assets/buildings/airport.js'
import { runwayTexture } from '../assets/buildings/runway.js'
import { airliner } from '../assets/vehicles/airliner.js'
import { carParts, STAFF_COLORS } from '../assets/vehicles/car.js'
import { excavatorStatic } from '../assets/vehicles/excavator.js'
import { crane } from '../assets/machines/crane.js'

// where each stands: [x, z]; the taxiway's middle; the apron and the hangar's pad [x0, x1, z0, z1]
// (how high over the plot the apron's concrete lies, which the planes at the gates stand on)
const APRON = .15
export const LAYOUT = { taxi: 20, apron: [-40, 44, 24, 55.5], pad: [-93, -63, 16, 47], terminal: [2, 63], tower: [68, 60], hangar: [-78, 60], plane: 41 }
// the car park: the drive before the terminal's doors, two rows of bays with an aisle between them, and the lane along its south
// edge that the road comes in on. slab: all of its asphalt; rows: [the bays' far end, their near end], the cars nosed in
export const LOT = { slab: [-44, 50, 73.5, 103], drive: [73.5, 80], rows: [[82, 86.6], [92.8, 97.4]], x: [-37, 43], w: 2.5 }
// the excavators at the earthworks (the runway ±11 and its lights at ±11.5, the taxiway and the apron south of it): [x, z, turned, pose]
export const AIR_DIGGERS = [[-60, -21, .6, [-.3, 1.4, .6, .4]], [10, -21.5, 2.2, [.5, 1.1, 1.6, -.8]], [82, 34, -1, [.1, 1.9, 1.2, 0]]]

function carPark() {
  const g = new THREE.Group(), { slab: [x0, x1, z0, z1], rows, x: [b0, b1], w, drive } = LOT, r = rng(29), Y = .17
  const flat = (a, b, c, d, color, y = Y) => part(new THREE.PlaneGeometry(b - a, d - c).rotateX(-Math.PI / 2).translate((a + b) / 2, y, (c + d) / 2), color)
  const line = 0xeeeeee, kerb = 0xaaa79d, grass = 0x86a857, P = [flat(x0, x1, z0, z1, 0x55595c, .14)], K = [], cars = []
  const n = Math.floor((b1 - b0) / w)
  for (const [k, [a, b]] of rows.entries()) {
    for (let i = 0; i <= n; i++) P.push(flat(b0 + i * w - .06, b0 + i * w + .06, a, b, line))
    for (let i = 0; i < n; i++) {
      const x = b0 + (i + .5) * w
      // (a gap in the south row where the road comes in; the two bays by the doors for the disabled)
      if (k === 0 && i > 15 && i < 18) { P.push(flat(x - 1, x + 1, a + .7, b - .7, 0x2f6fb3)); if (r() < .4) continue }
      if (r() < .68) cars.push({ x: x + r.range(-.12, .12), y: .15, z: (a + b) / 2 + r.range(-.25, .25), ry: (r() < .8 ? 1 : -1) * Math.PI / 2 * (k ? -1 : 1) + r.range(-.03, .03), s: CAR_SIZE, color: STAFF_COLORS[Math.floor(r() * STAFF_COLORS.length)] })
    }
    // a planted strip at the head of each row, and an island at each end, with the lamps on them
    const z = k ? b + .55 : a - .55
    K.push(part(box(b1 - b0 + 5.4, .3, 1), kerb, { x: (b0 + b1) / 2, z }), part(box(b1 - b0 + 5, .06, .7), grass, { x: (b0 + b1) / 2, y: .3, z }), ...[b0 - 1.3, b1 + 1.3].flatMap(x => [part(box(2.2, .3, b - a), kerb, { x, z: (a + b) / 2 }), part(box(1.9, .06, b - a - .3), grass, { x, y: .3, z: (a + b) / 2 })]))
    for (let i = 0; i < 5; i++) K.push(...lampPost(b0 + 4 + i * (b1 - b0 - 8) / 4, z))
  }
  // the zebra crossings from the bays to the doors, the drive's arrows and its bus bay
  for (const x of [-18, 8, 30]) for (let i = 0; i < 6; i++) P.push(flat(x - 1.6, x + 1.6, drive[0] + 1 + i * .95, drive[0] + 1.5 + i * .95, line))
  for (const [x, z, s] of [[-32, 78, 1], [20, 78, 1], [-6, 89.7, -1], [26, 89.7, -1], [0, 100.6, 1], [34, 100.6, 1]]) P.push(flat(x - 1.3, x + .7, z - .11, z + .11, line), part(new THREE.CircleGeometry(.6, 3).rotateX(-Math.PI / 2).rotateY(s > 0 ? 0 : Math.PI).translate(x + s * .9, Y, z), line))
  for (let i = 0; i < 9; i++) P.push(flat(36 + i * 1.1, 36.5 + i * 1.1, 74.2, 74.35, 0xf2d64a), flat(36 + i * 1.1, 36.5 + i * 1.1, 76.8, 76.95, 0xf2d64a))
  // the barriers where the road comes in: a machine, a post and the arm up
  for (const s of [-1, 1]) K.push(part(box(.5, 1.3, .4), 0xe8b830, { x: ROAD.u + s * 4.4, z: z1 - 1.2, y: .1 }), part(box(.08, 3.6, .14), 0xf0f2f2, { x: ROAD.u + s * 4.1, y: 1, z: z1 - 1.2, rz: s * .22 }))
  const top = mesh(merge(P), asphaltLot(standardMat({ vertexColors: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })), { shadow: false })
  // (the mouth of the road, opening out into the lane)
  const u = ROAD.u, mouth = new THREE.ShapeGeometry(new THREE.Shape([[u - 8, -z1], [u + 8, -z1], [u + 1.2, -z1 - 6.5], [u - 6.6, -z1 - 6.5]].map(p => new THREE.Vector2(...p)))).rotateX(-Math.PI / 2).translate(0, .09, 0)
  g.add(top, mesh(merge(K)), carParts(cars), mesh(part(mouth, 0x55595c), MAT.lot, { shadow: false }))
  return g
}

export function airport(L) {
  const g = new THREE.Group(), len = AIR.len, y0 = L.airH, mid = (PLOT.v0 + PLOT.v1) / 2, across = PLOT.v1 - PLOT.v0
  g.position.set(AIR.x, y0, AIR.y)
  g.rotation.y = -AIR.a * Math.PI / 180
  const flat = (w, d, mat, x, z, y = .1) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat)
    m.position.set(x, y, z); m.receiveShadow = true
    return m
  }
  // (the runway, the taxiways and the apron drawn over everything laid on the ground under them: the dump trucks' haul
  // roads and digs, infra.js dirtWorks at -2 and -3, gone anyway once the terminal stands)
  const lay = (color, k = -4) => standardMat({ color, roughness: .9, polygonOffset: true, polygonOffsetFactor: k, polygonOffsetUnits: k })
  const concrete = lay(0xb9bab4), asphalt = lay(0x55595c)
  const dirt = flat(len + 2 * PLOT.du - 8, across - 2, standardMat({ color: 0x9c7b52, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }), 0, mid, .05)
  const runwayMat = standardMat({ map: runwayTexture(), roughness: .85, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })
  const runway = flat(len, 22, runwayMat, 0, 0, .16)
  const done = new THREE.Group()
  const lawn = flat(len + 2 * PLOT.du - 4, across - 4, standardMat({ color: 0x9ec46e, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }), 0, mid, .06)
  const [a0, a1, b0, b1] = LAYOUT.apron, [p0, p1, q0, q1] = LAYOUT.pad, T = LAYOUT.taxi, apron = new THREE.Group()
  apron.add(flat(147, 8, asphalt, -19.5, T, .14), flat(8, T - 7, asphalt, -88, (T + 7) / 2, .13), flat(8, T - 7, asphalt, 50, (T + 7) / 2, .13),
    flat(a1 - a0, b1 - b0, concrete, (a0 + a1) / 2, (b0 + b1) / 2, APRON), flat(p1 - p0, q1 - q0, asphalt, (p0 + p1) / 2, (q0 + q1) / 2, .13), flat(25.6, 27.6, concrete, ...LAYOUT.hangar, .15))
  // the yellow lines the planes follow: along the taxiway, off it onto the runway, and in to each gate
  const Yl = 0xf0c22a, gates = TERMINAL.gates.map(x => LAYOUT.terminal[0] + x), mark = (w, d, x, z) => part(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, .17, z), Yl)
  apron.add(mesh(merge([mark(146, .25, -19.5, T), mark(.25, T - 9, -88, T / 2 + 4.5), mark(.25, T - 9, 50, T / 2 + 4.5), mark(.25, 18, -78, T + 9), ...gates.flatMap(x => [mark(.25, 30, x, T + 15), mark(3, .25, x, T + 30)])]), standardMat({ vertexColors: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), { shadow: false }))
  done.add(lawn, apron)
  const put = (o, [x, z], a = 0) => { o.position.set(x, 0, z); o.rotation.y = a; return o }
  const term = put(terminal(), LAYOUT.terminal), lot = carPark(), twr = put(tower(), LAYOUT.tower), hang = put(hangar(), LAYOUT.hangar)
  done.add(term, lot, twr, hang)
  // the planes at the gates, nosed in to the terminal, and the baggage trains
  // (standing on their wheels; their navigation lights on, nothing flashing: airliner.js)
  const parked = new THREE.Group()
  for (const x of gates) { const p = put(airliner({ parked: true }), [x, LAYOUT.plane], -Math.PI / 2); p.scale.setScalar(.85); p.position.y = APRON; parked.add(p) }
  for (const [at, a] of [[[gates[0] - 5, 43], 1.5], [[2, 49], .1]]) { const b = put(mesh(baggageTrain()), at, a); b.position.y = APRON; parked.add(b) }
  done.add(parked)
  // runway edge lights and windsock
  const lights = []
  for (let u = -len / 2; u <= len / 2; u += 8) for (const v of [-11.5, 11.5]) lights.push({ x: u, y: .1, z: v })
  const lightMesh = instanced(box(.5, .4, .5), MAT.lamp, lights, { shadow: false })
  done.add(lightMesh)
  const sock = mesh(merge([part(cyl(.15, .15, 7, 5), 0xdddddd), part(cone(.8, 4, 8).rotateZ(-Math.PI / 2), 0xff7a2a, { y: 6.5, x: 0 })]))
  sock.position.set(60, 0, -18)
  done.add(sock)
  // construction kit
  const build = new THREE.Group()
  build.add(dirt)
  const cranes = [[30, 46], [-46, 70]].map(([x, z]) => { const c = put(crane(), [x, z]); build.add(c); return c })
  // (each posed once, digging, reaching or with its bucket up, and baked: excavator.js excavatorStatic)
  for (const [x, z, a, p] of AIR_DIGGERS) { const e = put(excavatorStatic(...p), [x, z], a); e.scale.setScalar(BIG_SIZE); build.add(e) }
  g.add(build, runway, done)
  return {
    group: g, runway, done, build, term, lot, cranes, sock,
    // the airport is built in stages; x runs from 0 (nothing) to 5 (open): 1 the earthworks, 2 the runway,
    // 3 the terminal and its car park, 4 the tower and hangar, 5 the first flight (lawn, parked planes, windsock, no more cranes)
    setLevel(x) {
      g.visible = x > 0
      build.visible = x > 0 && x < 5
      const k = clamp(x - 1, 0, 1)
      runway.visible = k > 0; runway.scale.x = Math.max(.001, k); runway.position.x = -len / 2 * (1 - k)
      lightMesh.visible = x >= 2
      apron.visible = x >= 2.4; lot.visible = x >= 3
      term.visible = x > 2; term.scale.y = Math.max(.001, smooth(0, 1, x - 2))
      twr.visible = hang.visible = x > 3; twr.scale.y = hang.scale.y = Math.max(.001, smooth(0, 1, x - 3))
      lawn.visible = parked.visible = sock.visible = x >= 5
    },
    // stage 0: nothing, 1: building (p: 0…1 of the whole thing), 2: open
    setStage(stage, p = 1) { this.setLevel(stage === 0 ? 0 : stage === 2 ? 5 : 5 * p) },
  }
}
