// Tinkercad models turned into the game's own code (scripts/model-import.js): the OBJ read with its colours, each shape
// sorted by colour (lights, paint, body), turned, sized and placed; the source it writes, which the asset editor can
// read and edit part by part; and the raggare's yank and Volvo made that way (yank.js, cruiser.js, volvo.js).
import '../scripts/lib/canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import { parseObj, placeShapes, placePair, placeRig, PIN, roleOf, pieces, modelSource, shapesSource, ROLE_COLORS } from '../scripts/model-import.js'
import { partInfo, editPart } from '../src/editor/source.js'

// an OBJ as Tinkercad writes one: z up, in millimetres, each shape an object (o) and group (g) in one colour
// (color_<n>), the lights grouped (two lamps one shape). A car 40 long, 16 wide, 12 high, its front at -x
const quadBox = (x0, x1, y0, y1, z0, z1) => [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]
const BOX_F = [[1, 3, 2], [1, 4, 3], [5, 6, 7], [5, 7, 8], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 4, 8], [3, 8, 7], [4, 1, 5], [4, 5, 8]]
function tinkerObj(shapes) {
  let out = ['mtllib obj.mtl'], n = 0, i = 0
  for (const [color, boxes] of shapes) {
    out.push(`o obj_${n}`, `g group_${n}_${color}`, `usemtl color_${color}`)
    for (const b of boxes) { const v = quadBox(...b); out.push(...v.map(p => `v ${p.join(' ')}`)); out.push(...BOX_F.map(f => `f ${f.map(k => k + i).join(' ')}`)); i += 8 }
    n++
  }
  return out.join('\n')
}
const CAR = tinkerObj([
  [0x61676a, [[-20, 20, -8, 8, 1, 12]]], // the body (its paint, by --tint)
  [0xffffff, [[-21, -20, -6, -4, 5, 7], [-21, -20, 4, 6, 5, 7]]], // two headlights, one shape, at -x
  [0xff0000, [[20, 21, -6, -4, 5, 7], [20, 21, 4, 6, 5, 7]]], // two tail lights at +x
  [0x1d1f21, [[-14, -10, -9, 9, 0, 4], [10, 14, -9, 9, 0, 4]]], // the wheels: black
])
const placed = () => placeShapes(parseObj(CAR), { length: 4.2, tint: 0x61676a })

describe('model import', () => {
  test('the OBJ is read a shape an object, its colour from the material name or the .mtl', () => {
    const S = parseObj(CAR)
    expect(S.map(s => s.name)).toEqual(['obj_0', 'obj_1', 'obj_2', 'obj_3'])
    expect(S.map(s => s.color)).toEqual([0x61676a, 0xffffff, 0xff0000, 0x1d1f21])
    expect(S[1].f.length).toBe(24)
    // an .mtl's Kd wins, as 0..1 per channel
    const own = parseObj('o a\nusemtl mine\nv 0 0 0\nv 1 0 0\nv 0 1 0\nv 0 0 1\nf 1 2 3 4\n', 'newmtl mine\nKd 1 0.5 0\n')
    expect(own[0].color).toBe(0xff8000)
    // a polygon is a fan of triangles
    expect(own[0].f).toEqual([[0, 1, 2], [0, 2, 3]])
  })
  test('a colour says what a shape is, a shade off still counts, and a tint colour is paint', () => {
    expect(roleOf(0xffffff)).toBe('head'); expect(roleOf(0xfdfdfd)).toBe('head'); expect(roleOf(0xf0f0ee)).toBe('body')
    expect(roleOf(0xff0000)).toBe('tail'); expect(roleOf(0xc8312a)).toBe('body')
    expect(roleOf(ROLE_COLORS.blink)).toBe('blink'); expect(roleOf(0xffb02e)).toBe('body')
    expect(roleOf(0xff00ff)).toBe('paint'); expect(roleOf(0x00ffff)).toBe('paint2')
    expect(roleOf(0x61676a, 0x61676a)).toBe('paint'); expect(roleOf(0xe91d2d)).toBe('body'); expect(roleOf(0xf4f4f2, null, 0xf4f4f2)).toBe('paint2')
    // the running lights' near-white is not a headlight: the nearest rule colour wins
    expect(roleOf(0xfafafa)).toBe('drl'); expect(roleOf(0xfefefe)).toBe('body'); expect(roleOf(0xf9f9f9)).toBe('body'); expect(roleOf(0xfbfbfb)).toBe('sign'); expect(roleOf(0xffdd00)).toBe('fog'); expect(roleOf(0xffffff)).toBe('head'); expect(roleOf(0xfdfdfd)).toBe('head'); expect(roleOf(0xf6f6f6)).toBe('drl'); expect(roleOf(0xf4f4f4)).toBe('head')
  })
  test('lights only at the ends: a white piece mid-car (a hubcap) is body', () => {
    const P = placeShapes(parseObj(tinkerObj([
      [0x61676a, [[-20, 20, -8, 8, 1, 12]]],
      [0xffffff, [[-21, -20, -6, -4, 5, 7], [-21, -20, 4, 6, 5, 7], [-13, -11, -9, -8, 1, 3], [11, 13, -9, -8, 1, 3]]],
      [0xfafafa, [[-21, -20, -3, -2, 4, 5], [-21, -20, 2, 3, 4, 5]]],
      [0xff0000, [[20, 21, -6, -4, 5, 7], [20, 21, 4, 6, 5, 7]]],
    ])), { length: 4.2, tint: 0x61676a })
    const of = r => P.filter(p => p.role === r)
    expect(of('head').length).toBe(2); expect(of('drl').length).toBe(2)
    for (const p of [...of('head'), ...of('drl')]) expect(p.at[0]).toBeGreaterThan(2)
    expect(of('body').filter(p => p.color === 0xffffff).length).toBe(2)
    expect(modelSource(P, { name: 't' })).toContain('export const drl = merge([')
  })
  test('placed: z up to y up, its length, on the ground, centred, its headlights at the front (+x)', () => {
    const P = placed(), all = P.flatMap(p => p.v.map(v => v.map((c, k) => c + p.at[k])))
    const lo = k => Math.min(...all.map(v => v[k])), hi = k => Math.max(...all.map(v => v[k]))
    expect(hi(0) - lo(0)).toBeCloseTo(4.2, 2)
    expect(lo(1)).toBeCloseTo(0, 3)
    expect(hi(1) - lo(1)).toBeCloseTo(12 * 4.2 / 42, 2)
    expect((lo(0) + hi(0)) / 2).toBeCloseTo(0, 3)
    expect((lo(2) + hi(2)) / 2).toBeCloseTo(0, 3)
    const heads = P.filter(p => p.role === 'head'), tails = P.filter(p => p.role === 'tail')
    // turned round: the white lamps were at -x in the file
    for (const h of heads) expect(h.at[0]).toBeGreaterThan(2)
    for (const t of tails) expect(t.at[0]).toBeLessThan(-2)
  })
  test('the lights a part a lamp (a group split into its pieces); the body and paint stay whole', () => {
    const P = placed()
    expect(P.filter(p => p.role === 'head').length).toBe(2)
    expect(P.filter(p => p.role === 'tail').length).toBe(2)
    expect(P.filter(p => p.role === 'paint').length).toBe(1)
    // the two wheels are one body shape: not split
    expect(P.filter(p => p.role === 'body').length).toBe(1)
    expect(pieces({ name: 'x', v: [[0, 0, 0], [1, 0, 0], [0, 1, 0]], f: [[0, 1, 2]] }).length).toBe(1)
    // named by what they are: head1, head2, …
    expect(P.map(p => p.name).sort()).toEqual(['body1', 'head1', 'head2', 'paint1', 'tail1', 'tail2'])
  })
  test('a model built sideways is turned to run along x', () => {
    const side = tinkerObj([[0x61676a, [[-8, 8, -20, 20, 1, 12]]], [0xffffff, [[-6, -4, -21, -20, 5, 7]]], [0xff0000, [[-6, -4, 20, 21, 5, 7]]]])
    const P = placeShapes(parseObj(side), { length: 4.2 }), xs = P.flatMap(p => p.v.map(v => v[0] + p.at[0]))
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(4.2, 2)
    expect(P.find(p => p.role === 'head').at[0]).toBeGreaterThan(2)
  })
  test('the source it writes: a part(…) a shape, which the asset editor reads and moves part by part', () => {
    const P = placed(), src = modelSource(P, { name: 'toy' })
    expect(shapesSource(P, { name: 'toy' })).toContain('head1: { v: [')
    expect(src).toContain('export const paint = merge([')
    expect(src).toContain('export const front = merge([')
    expect(src).toContain('export const paint2 = null')
    // the first headlight's call: where it is, as the editor finds it from a stack trace
    const lines = src.split('\n'), line = lines.findIndex(l => l.includes('S.head1')) + 1, col = lines[line - 1].indexOf('part(') + 1
    const info = partInfo(src, line, col, 'src/assets/vehicles/toy.js')
    expect(info.color).toBe(0xffffff)
    expect(info.values.x).toBeGreaterThan(2)
    const moved = editPart(src, line, col, { move: [0, .1, 0] })
    expect(partInfo(moved, line, col).values.y).toBeCloseTo(info.values.y + .1, 3)
    // the paint is drawn white, to be tinted
    const pl = lines.findIndex(l => l.includes('S.paint1')) + 1
    expect(partInfo(src, pl, lines[pl - 1].indexOf('part(') + 1).color).toBe(0xffffff)
  })
})

describe('the raggare yank, from Tinkercad (yank.js)', () => {
  test('its lamps at the front and back, its length, no roof of its own colour', async () => {
    const { cruiserBody, cruiserRoof, cruiserRest, cruiserLamps, AMBER_AT, TAIL_AT, cruiserAmber, cruiserTail, CRUISER_BEAM } = await import('../src/assets/vehicles/cruiser.js')
    const b = g => (g.computeBoundingBox(), g.boundingBox)
    expect(b(cruiserRest).max.x - b(cruiserRest).min.x).toBeCloseTo(5.4, 1)
    expect(b(cruiserRest).min.y).toBeCloseTo(0, 2)
    expect(b(cruiserLamps.front).min.x).toBeGreaterThan(2.4)
    expect(b(cruiserLamps.rear).max.x).toBeLessThan(-2.4)
    expect(cruiserRoof).toBeNull()
    expect(cruiserBody.attributes.color.getX(0)).toBe(1)
    // amber flashers in front only, one glow a side; behind, the red tail lights flash (one glow a side); the beam from the front of its headlights
    expect(AMBER_AT.length).toBe(2)
    for (const [x, , z] of AMBER_AT) { expect(x).toBeGreaterThan(2.3); expect(Math.abs(z)).toBeGreaterThan(.5) }
    expect(AMBER_AT[0][2] * AMBER_AT[1][2]).toBeLessThan(0)
    expect(TAIL_AT.length).toBe(2)
    for (const [x, , z] of TAIL_AT) { expect(x).toBeLessThan(-2.3); expect(Math.abs(z)).toBeGreaterThan(.3) }
    expect(TAIL_AT[0][2] * TAIL_AT[1][2]).toBeLessThan(0)
    // of its two tail lights a side the outer one flashes, the inner one stays lit
    const n = g => g.attributes.position.count, zs = g => { const p = g.attributes.position; return [...Array(n(g)).keys()].map(i => Math.abs(p.getZ(i))) }
    expect(n(cruiserTail.flash) + n(cruiserTail.steady)).toBe(n(cruiserLamps.rear))
    expect(n(cruiserTail.flash)).toBe(n(cruiserTail.steady))
    expect(Math.min(...zs(cruiserTail.flash))).toBeGreaterThan(Math.max(...zs(cruiserTail.steady)))
    for (const [, , z] of TAIL_AT) expect(Math.abs(z)).toBeGreaterThan(.5)
    expect(cruiserAmber.attributes.position.count).toBeGreaterThan(0)
    expect(CRUISER_BEAM.front).toBeCloseTo(b(cruiserLamps.front).max.x, 3)
  })
  test('at a meetup: painted per car, its lamps lit and beams on', async () => {
    const { raggCar } = await import('../src/assets/vehicles/raggare.js')
    const { rng } = await import('../src/world/geo.js')
    const r = rng(3), cars = Array.from({ length: 8 }, () => raggCar('yank', r))
    const paintOf = o => o.children.find(c => c.isMesh && c.material.color && c.material.color.getHex() !== 0xffffff)?.material.color.getHex()
    expect(new Set(cars.map(paintOf)).size).toBeGreaterThan(2)
    expect(cars[0].userData.beam.length).toBe(1)
  })
  test('every raggare car is an imported model with its lamps at its ends', async () => {
    const { raggCar } = await import('../src/assets/vehicles/raggare.js')
    const { MAT } = await import('../src/world/kit.js'), { rng } = await import('../src/world/geo.js')
    for (const k of ['golf', 'corolla', 'lada', 'volvo', 'yank']) {
      const car = raggCar(k, rng(1))
      const lamp = m => car.children.find(c => c.material === m).geometry
      const b = g => (g.computeBoundingBox(), g.boundingBox), box = b(lamp(MAT.vcShiny))
      expect(b(lamp(MAT.red)).max.x).toBeLessThan(box.min.x + .4)
      expect(car.userData.lamps.length).toBe(1)
      expect(b(car.userData.lamps[0].geometry).min.x).toBeGreaterThan(box.max.x - .4)
    }
  })
  test("the Corolla's fog lights are at its front, lit at night only", async () => {
    const C = await import('../src/assets/vehicles/corolla.js'), { raggCar } = await import('../src/assets/vehicles/raggare.js')
    const { MAT, NIGHT_MATS } = await import('../src/world/kit.js'), { rng } = await import('../src/world/geo.js')
    C.fog.computeBoundingBox(); expect(C.fog.boundingBox.min.x).toBeGreaterThan(1.8)
    expect(raggCar('corolla', rng(2)).children.some(c => c.material === MAT.fog)).toBe(true)
    const [, day, night] = NIGHT_MATS.find(([m]) => m === MAT.fog), [, , head] = NIGHT_MATS.find(([m]) => m === MAT.lamp)
    expect(day).toBe(0); expect(night).toBeGreaterThan(0); expect(night).toBeLessThan(head)
  })
  test("Ville's taxi (ville206.js): its own colours, lamps at its ends, no indicators", async () => {
    const V = await import('../src/assets/vehicles/ville206.js'), { ville } = await import('../src/assets/vehicles/ville.js')
    expect(V.paint).toBe(null); expect(V.blink).toBe(null)
    const b = g => (g.computeBoundingBox(), g.boundingBox)
    expect(b(V.rest).max.x - b(V.rest).min.x).toBeGreaterThan(3.7)
    expect(b(V.front).min.x).toBeGreaterThan(1.6); expect(b(V.rear).max.x).toBeLessThan(-1.5)
    const g = ville(); expect(g.userData.lamps.length).toBe(1); expect(g.userData.beam.length).toBe(1)
  })
  test('the bus (bus10.js): indicators at its ends, side markers along its sides, route boards front and back', async () => {
    const { buss, BUS_SIGN } = await import('../src/assets/vehicles/bus.js'), { BLINK_ON, BLINK_OFF } = await import('../src/assets/vehicles/lights.js')
    const b = g => (g.computeBoundingBox(), g.boundingBox)
    expect(b(BUS_SIGN).max.x).toBeGreaterThan(5); expect(b(BUS_SIGN).min.x).toBeLessThan(-5)
    const g = buss(), mats = () => g.children.map(c => c.material)
    g.userData.blink(-1, .1); expect(mats()).toContain(BLINK_ON)
    g.userData.blink(0, .1); expect(mats()).not.toContain(BLINK_ON); expect(mats()).toContain(BLINK_OFF)
    expect(typeof g.userData.markers).toBe('function')
    // the side repeaters blink with the turn signals: lit on their side, somewhere behind the front corner
    const B = await import('../src/assets/vehicles/bus10.js'), bx = g2 => (g2.computeBoundingBox(), g2.boundingBox)
    expect(bx(B.indicators).max.x).toBeGreaterThan(5); expect(bx(B.indicators).min.x).toBeLessThan(-5)
    expect(bx(B.markers).max.x).toBeLessThan(bx(B.indicators).max.x - .5)
    // the displays: see-through, only the number, front and back, dark until it has one
    const disp = () => g.children.filter(c => c.userData.display)
    expect(disp().length).toBe(2); expect(disp().every(c => !c.visible)).toBe(true)
    g.userData.route('2H'); expect(disp().every(c => c.visible && c.material.map)).toBe(true)
    expect(disp().map(c => Math.sign(c.position.x)).sort()).toEqual([-1, 1])
  })
  test('a truck and its trailer: coupled at their green cylinders, one scale, the hinge and the trailer\'s wheels', () => {
    // the trailer exported somewhere else entirely (+100 along x): its cylinder still brings it to the truck's
    const sh = (d, list) => list.map(([c, bs]) => [c, bs.map(([x0, x1, y0, y1, z0, z1]) => [x0 + d, x1 + d, y0, y1, z0, z1])])
    const truck = parseObj(tinkerObj([
      [0x3b55a3, [[20, 40, -8, 8, 3, 30]]], [0x2b2e31, [[34, 38, -9, 9, 0, 6], [22, 26, -9, 9, 0, 6]]],
      [0xffffff, [[40, 41, -7, -5, 5, 7], [40, 41, 5, 7, 5, 7]]], [0xff0000, [[19, 20, -7, -5, 4, 5], [19, 20, 5, 7, 4, 5]]],
      [0x00ff00, [[24, 26, -1, 1, 8, 10]]],
    ]))
    const trailer = parseObj(tinkerObj(sh(100, [
      [0xdde2e4, [[-20, 28, -8, 8, 8, 30]]], [0x2b2e31, [[-15, -11, -9, 9, 0, 6], [-10, -6, -9, 9, 0, 6]]],
      [0x4c4c4c, [[18, 19, -6, 6, 2, 8]]], [0xff0000, [[-21, -20, -7, -5, 4, 5], [-21, -20, 5, 7, 4, 5]]],
      [0x00ff00, [[24, 26, -1, 1, 8, 10]]],
    ])))
    const R = placePair(truck, trailer, { length: 6.1 })
    const all = [...R.truck, ...R.trailer], X = p => p.at[0]
    // one scale for both (61 long coupled: 6.1), the trailer behind, nothing green left
    expect(Math.max(...all.map(X)) - Math.min(...all.map(X))).toBeLessThan(6.1)
    expect(all.some(p => p.role === 'hinge')).toBe(false)
    expect(R.trailer.length).toBe(5); expect(R.truck.length).toBe(6)
    // (x -21..41 coupled, so scaled by 6.1 / 62 about its middle, 10) the hinge where the cylinders were, x 25, and the
    // trailer's wheels' middle, -10.5
    const k = 6.1 / 62
    expect(R.hinge[0]).toBeCloseTo((25 - 10) * k, 2)
    expect(R.axle).toBeCloseTo((-10.5 - 10) * k, 2)
    // both ends' tail lights: the truck's own at its back (under the trailer), the trailer's at its
    expect(R.truck.filter(p => p.role === 'tail').length).toBe(2); expect(R.trailer.filter(p => p.role === 'tail').length).toBe(2)
    expect(() => placePair(truck, parseObj(tinkerObj([[0xdde2e4, [[0, 10, -8, 8, 8, 30]]]])), { length: 6 })).toThrow(/green/)
  })
  test('the tanker (tanker.js): hinged at the cylinders, side markers always lit, only the low corner lamps blink', async () => {
    const { lastbil, KINGPIN, TRAILER_AXLE } = await import('../src/assets/vehicles/tanker.js')
    const { BLINK_ON, MARK_ON } = await import('../src/assets/vehicles/lights.js'), cab = await import('../src/assets/vehicles/tanker-cab.js')
    expect(KINGPIN).toBe(cab.HINGE[0]); expect(TRAILER_AXLE).toBeLessThan(-4)
    const g = lastbil(0), tr = g.userData.trailer, lamps = () => [...g.children, ...tr.children]
    expect(tr.position.x).toBe(KINGPIN)
    const lit = () => lamps().filter(c => c.material === BLINK_ON).length, marks = () => lamps().filter(c => c.material === MARK_ON).length
    g.userData.markers(null, .1); expect(lit()).toBe(0); expect(marks()).toBe(4)
    g.userData.markers(-1, .1); expect(lit()).toBe(2); expect(marks()).toBe(4)
    g.userData.markers(2, .1); expect(lit()).toBe(4)
    // the cab's paint in the hauliers' colours, one a truck
    const { TANKER_PAINT } = await import('../src/assets/vehicles/tanker.js')
    const paintOf = t => t.children.find(c => c.geometry === cab.paint).material.color.getHex()
    expect(paintOf(lastbil(0))).toBe(TANKER_PAINT[0]); expect(paintOf(lastbil(1))).toBe(TANKER_PAINT[1])
    expect(paintOf(lastbil(TANKER_PAINT.length))).toBe(TANKER_PAINT[0])
    // the beams from the low corner headlights
    expect(g.userData.flare[0].position.y).toBeLessThan(1.2)
    // the trailer's white front marker lamps (running lights, lit day and night) and its red ones at the back (tail lights)
    const { MAT } = await import('../src/world/kit.js'), trm = await import('../src/assets/vehicles/tanker-cab-trailer.js')
    expect(tr.children.some(c => c.material === MAT.drl)).toBe(true); expect(tr.children.some(c => c.material === MAT.red)).toBe(true)
    trm.drl.computeBoundingBox(); expect(trm.drl.boundingBox.min.y).toBeGreaterThan(1)
  })
  test('a dump truck (--bed, --cylinder): the bed on the hinge, the cylinder between its pivots, no lights on either', () => {
    const sh = (dx, dy, list) => list.map(([c, bs]) => [c, bs.map(([x0, x1, y0, y1, z0, z1]) => [x0 + dx, x1 + dx, y0 + dy, y1 + dy, z0, z1])])
    // the truck: front at +x, the hinge at its back (x 0), the frame's pivot ahead of it (x 30)
    const truck = parseObj(tinkerObj([
      [0x61676a, [[-2, 50, -10, 10, 1, 8]]], [0xffffff, [[50, 51, -8, -6, 5, 7], [50, 51, 6, 8, 5, 7]]],
      [0x00ff00, [[-1, 1, -1, 1, 9, 11]]], [0x0000ff, [[29, 31, -1, 1, 5, 7]]],
    ]))
    // the bed drawn elsewhere, its hinge and its pivot (x 15 from the hinge, a little higher); its sticker white (#FAFAFA)
    const bed = parseObj(tinkerObj(sh(200, 50, [
      [0x0076a9, [[-3, 35, -10, 10, 10, 25]]], [0xfafafa, [[10, 20, -11, -10, 15, 20]]],
      [0x00ff00, [[-1, 1, -1, 1, 9, 11]]], [0x0000ff, [[14, 16, -1, 1, 9, 11]]],
    ])))
    // the cylinder, drawn elsewhere: its markers 15 apart along x and up 4 (as from the frame's pivot to the bed's), the
    // barrel at the frame's end
    const cyl = parseObj(tinkerObj(sh(-100, -50, [
      [0x61676a, [[17, 29, -1, 1, 5, 8]]], [0xbfc7cc, [[15, 22, -.5, .5, 7, 10]]],
      [0x0000ff, [[29, 31, -1, 1, 5, 7]]], [0x0000ff, [[14, 16, -1, 1, 9, 11]]],
    ])))
    const R = placeRig(truck, bed, cyl, { length: 5.3 })
    const all = [...R.truck, ...R.bed, ...R.barrel, ...R.rod]
    // the markers not drawn as such: the hinge and the frame's and the bed's pivots drawn as grey pins, with the truck and the bed
    expect(all.some(p => p.role === 'hinge' || p.role === 'pivot')).toBe(false)
    expect(R.truck.filter(p => p.color === PIN).length).toBe(2); expect(R.bed.filter(p => p.color === PIN).length).toBe(1)
    // the bed's white sticker stays body; the truck's headlights stay lights
    expect(R.bed.every(p => p.role === 'body')).toBe(true); expect(R.truck.filter(p => p.role === 'head').length).toBe(2)
    expect(R.barrel.length).toBe(1); expect(R.rod.length).toBe(1)
    // (x -3..51, so scaled by 5.3 / 54 about 24) the hinge at x 0, the pivots at 30 and 15, the bed's higher up
    const k = 5.3 / 54
    expect(R.hinge[0]).toBeCloseTo(-24 * k, 2); expect(R.frame[0]).toBeCloseTo(6 * k, 2); expect(R.bedPivot[0]).toBeCloseTo(-9 * k, 2)
    expect(R.bedPivot[1] - R.frame[1]).toBeCloseTo(4 * k, 2)
    // the barrel on the frame's pivot, the rod toward the bed's
    expect(R.barrel[0].at[0]).toBeGreaterThan(R.rod[0].at[0])
    expect(() => placeRig(truck, bed, parseObj(tinkerObj([[0x61676a, [[0, 10, -1, 1, 0, 2]]]])), { length: 5 })).toThrow(/blue/)
    // winter gear (--attach), each on the truck's mount of its own size, drawn elsewhere: not counted in the length, its lamps kept
    const truck2 = parseObj(tinkerObj([
      [0x61676a, [[-2, 50, -10, 10, 1, 8]]], [0xffffff, [[50, 51, -8, -6, 5, 7], [50, 51, 6, 8, 5, 7]]],
      [0x00ff00, [[-1, 1, -1, 1, 9, 11]]], [0x0000ff, [[29, 31, -1, 1, 5, 7]]],
      [0x00ff80, [[50, 52, -6, 6, 2, 6]]], [0x00ff80, [[-3, -1, -2, 2, 3, 5]]],
    ]))
    const plough = parseObj(tinkerObj(sh(300, 0, [[0x525252, [[2, 20, -15, 15, 0, 10]]], [0xff8000, [[15, 16, 14, 15, 9, 10]]], [0x00ff80, [[0, 2, -6, 6, 2, 6]]]])))
    const salter = parseObj(tinkerObj(sh(-300, 0, [[0xa7adb1, [[-10, -2, -8, 8, 3, 12]]], [0x00ff80, [[-2, 0, -2, 2, 3, 5]]]])))
    const G = placeRig(truck2, bed, cyl, { length: 5.3 }, { plough, salter })
    expect(G.attach.plough.some(p => p.role === 'blink')).toBe(true); expect(G.attach.plough.some(p => p.role === 'mount')).toBe(false)
    expect(G.mounts.plough[0]).toBeCloseTo(27 * k, 2); expect(G.mounts.salter[0]).toBeCloseTo(-26 * k, 2)
    expect(Math.max(...G.attach.plough.map(p => p.at[0]))).toBeGreaterThan(Math.max(...G.truck.map(p => p.at[0])))
  })
  test('the dump truck (dumpTruck.js): the cylinder follows the bed, the rod stays in the barrel; IFK painted, Jokerit not', async () => {
    const { dumper, HINGE, FRAME_PIVOT, BED_PIVOT, TIP_MAX, IFK_BLUE } = await import('../src/assets/vehicles/dumpTruck.js')
    const T = await import('../src/assets/vehicles/dumper-ifk.js'), J = await import('../src/assets/vehicles/dumper-jokerit.js')
    // the two trucks' pivots in the same places (they share the cylinder)
    expect(J.HINGE).toEqual(HINGE); expect(J.FRAME_PIVOT).toEqual(FRAME_PIVOT); expect(J.BED_PIVOT).toEqual(BED_PIVOT)
    expect(TIP_MAX).toBeGreaterThan(.5); expect(TIP_MAX).toBeLessThanOrEqual(.8)
    const THREE = await import('three/webgpu')
    const g = dumper(), ud = g.userData
    const barrel = g.children.find(c => c.isGroup && c.position.x === FRAME_PIVOT[0]), rod = barrel.children[1]
    for (const f of [0, .5, 1]) {
      ud.tipTo(f); g.updateMatrixWorld(true)
      // the rod's end (the bed's pivot as drawn, in the rod's frame) where the bed's pivot has gone
      const end = new THREE.Vector3(BED_PIVOT[0] - FRAME_PIVOT[0], BED_PIVOT[1] - FRAME_PIVOT[1], 0).applyMatrix4(rod.matrixWorld)
      const onBed = new THREE.Vector3(BED_PIVOT[0] - HINGE[0], BED_PIVOT[1] - HINGE[1], 0).applyMatrix4(ud.bed.matrixWorld)
      expect(end.distanceTo(onBed)).toBeLessThan(1e-6)
      expect(ud.bed.rotation.z).toBeCloseTo(f * TIP_MAX, 6)
    }
    const paint = g.children.find(c => c.geometry === T.paint)
    expect(paint.material.color.getHex()).toBe(IFK_BLUE); expect(paint.visible).toBe(true)
    // IFK's trucks one colour each, in turn; never Jokerit's red
    const { DUMPER_PAINT } = await import('../src/assets/vehicles/dumpTruck.js')
    const paintOf = t => t.children.find(c => c.geometry === T.paint).material.color.getHex()
    expect(paintOf(dumper(1))).toBe(DUMPER_PAINT[1]); expect(paintOf(dumper(DUMPER_PAINT.length))).toBe(IFK_BLUE)
    expect(DUMPER_PAINT.every(c => (c >> 16) - (c & 0xff) < 0x80 || (c >> 8 & 0xff) > 0x50)).toBe(true)
    // (the body without its reversing lights: parts.js splitReverse)
    const { splitReverse } = await import('../src/assets/vehicles/parts.js')
    ud.setSponsor(true); expect(ud.jokerit).toBe(true); expect(paint.visible).toBe(false); expect(g.children[0].geometry).toBe(splitReverse(J.rest).body)
    ud.setSponsor(false); expect(paint.visible).toBe(true); expect(g.children[0].geometry).toBe(splitReverse(T.rest).body)
    // the hazards and the beacon blink; the side markers lit, blinking with the turn signals
    const { BLINK_ON, MARK_ON } = await import('../src/assets/vehicles/lights.js')
    const lit = () => g.children.filter(c => c.material === BLINK_ON).length
    ud.hazard(false, .1); ud.markers(0, .1); expect(lit()).toBe(0); expect(g.children.filter(c => c.material === MARK_ON).length).toBe(2)
    // the oblong lamps up on the cab's front are marker lamps (lit, with the side markers), not hazards
    const markGeo = g.children.filter(c => c.material === MARK_ON).map(c => (c.geometry.computeBoundingBox(), c.geometry.boundingBox))
    expect(markGeo.every(b => b.max.x > 4.3 && b.max.y > 1.4)).toBe(true)
    // a turn: the turn signals on its side flash, the marker lamps stay lit; the hazards: both sides' and the beacons
    ud.markers(-1, .1); expect(lit()).toBe(1); expect(g.children.filter(c => c.material === MARK_ON).length).toBe(2)
    ud.markers(-1, .4); expect(lit()).toBe(0); expect(g.children.filter(c => c.material === MARK_ON).length).toBe(2)
    ud.markers(0, .1)
    ud.hazard(true, .1); expect(lit()).toBe(4); expect(g.children.filter(c => c.material === MARK_ON).length).toBe(2)
    // ploughing: the beacons alone, left then right, and the plough's and the spreader's lamps with the one on the other side,
    // glowing as the roof's do
    ud.gear(true)
    const gearLit = () => g.children.filter(c => c.visible).flatMap(c => c.children).filter(c => c.material === BLINK_ON)
    const sideOf = m => { m.geometry.computeBoundingBox(); return m.geometry.boundingBox.max.z < 0 ? 'L' : 'R' }
    const shining = () => g.children.filter(c => c.visible).flatMap(c => c.children).filter(c => c.isSprite && c.visible).length
    ud.hazard(false, 0, true); expect(lit()).toBe(1); expect(gearLit().map(sideOf)).toEqual(['R', 'R']); expect(shining()).toBe(2)
    ud.hazard(false, .4, true); expect(lit()).toBe(1); expect(gearLit().map(sideOf)).toEqual(['L', 'L'])
  })
  test('running lights count in the front quarter (a trailer\'s front markers), headlights only in the front tenth', () => {
    const P = placeShapes(parseObj(tinkerObj([
      [0x61676a, [[-50, 50, -10, 10, 1, 30]]],
      [0xfafafa, [[30, 31, -10, -9, 20, 22], [-10, -9, -10, -9, 20, 22]]],
      [0xffffff, [[30, 31, 9, 10, 20, 22]]],
    ])), { length: 10 })
    expect(P.filter(p => p.role === 'drl').map(p => Math.round(p.at[0]))).toEqual([3]); expect(P.some(p => p.role === 'head')).toBe(false)
  })
  test("a machine's lamps (--work): white (reverse-light white too) up high work lamps front and back, low white headlights only at the front and lettering elsewhere, red tail lights anywhere in the back half", () => {
    // (a tractor 100 long, its front at -x: linkage behind its fenders, so its tail lights sit 15 in from the back)
    const P = placeShapes(parseObj(tinkerObj([
      [0x61676a, [[-50, 50, -10, 10, 1, 30]]],
      [0xffffff, [[-51, -50, 4, 6, 8, 10]]], // a headlight in the bonnet, low
      [0xfafafa, [[-20, -19, 4, 6, 28, 30], [20, 21, 4, 6, 28, 30], [0, 2, -11, -10, 3, 6]]], // roof lamps front and back, a low letter
      [0xff0000, [[34, 35, 4, 6, 12, 14]]], // a tail light on the fender
      [0xfefefe, [[39, 40, 4, 6, 27, 29]]], // a reverse-light white lamp up at the back of the roof: a work lamp facing back
    ])), { length: 10, work: true })
    const xs = role => P.filter(p => p.role === role).map(p => Math.round(p.at[0])).sort((a, b) => a - b)
    expect(xs('head')).toEqual([-4, -2, 2, 5]); expect(xs('tail')).toEqual([-3]); expect(xs('drl')).toEqual([])
    // (without it: the roof lamps are running lights at most, the red one paint)
    const Q = placeShapes(parseObj(tinkerObj([[0x61676a, [[-50, 50, -10, 10, 1, 30]]], [0xff0000, [[34, 35, 4, 6, 12, 14]]]])), { length: 10 })
    expect(Q.some(p => p.role === 'tail')).toBe(false)
  })
  test("--work-low: running-light white low down is a work lamp too, not lettering; reverse-light white low down stays a reverse light", () => {
    const P = placeShapes(parseObj(tinkerObj([
      [0x61676a, [[-50, 50, -10, 10, 1, 30]]],
      [0xffffff, [[50, 51, 4, 6, 8, 10]]], // a headlight, low at the front
      [0xfafafa, [[-20, -19, 4, 6, 28, 30], [-50, -49, 9, 10, 6, 8], [30, 31, 9, 10, 10, 12]]], // a roof lamp; lamps at the corners
      [0xfefefe, [[-51, -50, 4, 6, 6, 8]]], // a reverse light, low at the back
    ])), { length: 10, work: true, workLow: true })
    const xs = role => P.filter(p => p.role === role).map(p => Math.round(p.at[0])).sort((a, b) => a - b)
    expect(xs('head')).toEqual([-5, -2, 3, 5]); expect(xs('drl')).toEqual([])
    expect(P.some(p => p.color === 0xfefefe && p.role === 'head')).toBe(false)
  })
  test('the rubbish truck (rubbishTruck.js): work lamps on its roof and corners lit with its headlights; its beams from the headlights, not the corner lamps', async () => {
    const M = await import('../src/assets/vehicles/sopbil.js'), { sopbil } = await import('../src/assets/vehicles/rubbishTruck.js')
    const p = M.front.attributes.position, xs = [], zs = []
    for (let i = 0; i < p.count; i++) { xs.push(p.getX(i)); zs.push(Math.abs(p.getZ(i))) }
    const B = (M.rest.computeBoundingBox(), M.rest.boundingBox)
    // (lamps at both ends: the work lamps facing back too)
    expect(Math.min(...xs)).toBeLessThan(B.min.x + 1); expect(Math.max(...xs)).toBeGreaterThan(B.max.x - .3)
    const g = sopbil(), beam = g.userData.flare[0].position
    // (the corner lamps reach further out than the headlights: the glares stay on the headlights)
    expect(Math.max(...zs)).toBeGreaterThan(Math.abs(beam.z) + .25)
  })
  test('the tractor (tractor.js): headlights in its bonnet and work lamps on its roof, tail lights at the back, its axles', async () => {
    const M = await import('../src/assets/vehicles/traktor.js'), { traktor } = await import('../src/assets/vehicles/tractor.js')
    const box = g => (g.computeBoundingBox(), g.boundingBox), F = box(M.front), R = box(M.rear), B = box(M.rest)
    expect(F.max.x).toBeGreaterThan(B.max.x - .2); expect(F.max.y).toBeGreaterThan(B.max.y * .8)
    expect(R.max.x).toBeLessThan(0)
    expect(M.AXLES).toHaveLength(2)
    const g = traktor()
    expect(g.userData.axles).toBe(M.AXLES); expect(g.userData.beam).toBeTruthy()
  })
  test('the rubbish truck (rubbishTruck.js): its indicators flash, front and back (the back ones higher, by its tail lights)', async () => {
    const { sopbil } = await import('../src/assets/vehicles/rubbishTruck.js')
    const { BLINK_ON, MARK_ON } = await import('../src/assets/vehicles/lights.js')
    const g = sopbil()
    g.userData.markers(-1, .1)
    const on = g.children.filter(c => c.material === BLINK_ON).map(c => (c.geometry.computeBoundingBox(), c.geometry.boundingBox))
    expect(on.length).toBe(1)
    // (the left ones: at the front and at the back, all on the left)
    expect(on[0].max.z).toBeLessThan(0); expect(on[0].max.x).toBeGreaterThan(4); expect(on[0].min.x).toBeLessThan(-4)
    expect(g.children.filter(c => c.material === MARK_ON).length).toBe(2)
  })
  test('the orange lamps sorted (tanker.js sortAmber): side repeaters and rear indicators flash, side markers stay lit', async () => {
    const { sortAmber } = await import('../src/assets/vehicles/tanker.js')
    const ptsOf = g => { if (!g) return []; const p = g.attributes.position, out = []; for (let i = 0; i < p.count; i++) out.push([p.getX(i), p.getY(i)]); return out }
    const xsOf = g => ptsOf(g).map(([x]) => x)
    const sorted = async f => { const M = await import(`../src/assets/vehicles/${f}.js`); return sortAmber(M.blink, M.rest, M.rear) }
    // the Skaanja: its side repeater just behind the front corner (x 6.3-6.5) whole among the indicators
    const cab = await sorted('tanker-cab')
    expect(ptsOf(cab.markL).some(([x, y]) => x > 6.2 && x < 6.6 && y < 1)).toBe(false); expect(xsOf(cab.indL).some(x => x > 6.3 && x < 6.55)).toBe(true)
    // the Näste trailer: its last side marker, by the rear wheels (x -5.97), a marker; the rear indicators by the tail lights
    const tr = await sorted('tanker-cab-trailer')
    expect(xsOf(tr.markL).some(x => x < -5.8)).toBe(true); expect(xsOf(tr.indL).every(x => x < -6.5)).toBe(true)
    // the low-loader's and the rubbish truck's rear indicators (beside their tail lights, in from the end, or higher up)
    const lv = await sorted('lavett-trailer'), sb = await sorted('sopbil')
    expect(xsOf(lv.indL).length).toBeGreaterThan(0); expect(xsOf(lv.markL).some(x => x < -6.2)).toBe(false)
    expect(xsOf(sb.indL).some(x => x < -4.3)).toBe(true); expect(xsOf(sb.markL).some(x => x < -4.3)).toBe(false)
  })
  test('orange groups: one with a lamp at an end is indicators (side repeaters too), one without is side markers', () => {
    const P = placeShapes(parseObj(tinkerObj([
      [0x61676a, [[-50, 50, -10, 10, 1, 30]]],
      [0xffffff, [[50, 51, -8, -6, 5, 7], [50, 51, 6, 8, 5, 7]]],
      // a side's turn signals in one group: front corner, rear corner, and a repeater on the side behind the front
      [0xff8000, [[50, 51, -10, -9, 3, 5], [-51, -50, -10, -9, 3, 5], [30, 32, -11, -10, 8, 9]]],
      // the side markers: along the side, none at an end
      [0xff8000, [[10, 12, -11, -10, 3, 4], [-10, -8, -11, -10, 3, 4]]],
    ])), { length: 10.2 })
    const ind = P.filter(p => p.role === 'blink' && p.ind), mark = P.filter(p => p.role === 'blink' && !p.ind)
    expect(ind.length).toBe(3); expect(mark.length).toBe(2)
    expect(ind.some(p => Math.abs(p.at[0]) < 4)).toBe(true)
    const src = modelSource(P, { name: 't' })
    expect(src).toContain('export const indicators = merge([')
    expect(src).toContain('export const markers = merge([')
    expect(src).toContain('export const blink = indicators || markers ? merge([indicators, markers]) : null')
  })
  test('the Volvo (volvo.js): headlights, running lights and indicators at its ends, lit as they should be', async () => {
    const V = await import('../src/assets/vehicles/volvo.js')
    const { raggCar } = await import('../src/assets/vehicles/raggare.js')
    const { MAT } = await import('../src/world/kit.js'), { BLINK_OFF } = await import('../src/assets/vehicles/lights.js')
    const { rng } = await import('../src/world/geo.js')
    const b = g => (g.computeBoundingBox(), g.boundingBox)
    expect(b(V.rest).max.x - b(V.rest).min.x).toBeGreaterThan(4.6)
    expect(b(V.front).min.x).toBeGreaterThan(2.1); expect(b(V.drl).min.x).toBeGreaterThan(2.1); expect(b(V.rear).max.x).toBeLessThan(-2.1)
    // the indicators at both ends, on both sides
    const p = V.blink.attributes.position, xs = [], zs = []
    for (let i = 0; i < p.count; i++) { xs.push(p.getX(i)); zs.push(p.getZ(i)) }
    expect(Math.max(...xs)).toBeGreaterThan(2.1); expect(Math.min(...xs)).toBeLessThan(-2.1)
    expect(Math.max(...zs)).toBeGreaterThan(.7); expect(Math.min(...zs)).toBeLessThan(-.7)
    const car = raggCar('volvo', rng(5)), mats = car.children.map(c => c.material)
    expect(mats).toContain(MAT.drl); expect(mats).toContain(BLINK_OFF)
    expect(car.userData.lamps.length).toBe(1)
    expect(car.userData.lamps[0].geometry).toBe(V.front)
  })
})
