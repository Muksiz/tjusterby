// Näste's vans, bicycles and trucks as one sees them (van.js, bike.js, truckrig.js), standing or driven as world/oil/oildrive.js has them: the
// livery, the lamps, the turning wheels, and for the one that is ridden its dials and, in chase view, the driver.
// Everything is made once and shared; one far off is a single plain mesh.
import { NASTE_DEEP_CSS } from '../../world/refineryplan.js'
import * as THREE from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Buf, paint } from '../../world/oil/oilkit.js'
import { bufGeometry } from './geometry.js'
import { buildPoints } from './glows.js'
import { createVanDriver } from './driver.js'
import { rideMaterials } from './ridemats.js'
import { RIM, STEERED, VAN, buildSteering, buildVan, buildWheel, vanFlank } from './van.js'
import { BIKE, buildBikeWheel, buildCrank, buildFarBike, buildFork, buildFrame } from './bike.js'
import { canvas, picture } from './panels.js'
import { TRUCK_CAB } from './truck.js'
import { createTruckRigs } from './truckrig.js'
import { gearOf, revsOf } from '../../world/oil/oildrive.js'

export const join = bufs => { const L = bufs.filter(b => b.m).map(bufGeometry); if (L.length === 1) return L[0]; const g = mergeGeometries(L); for (const o of L) o.dispose(); g.computeBoundingSphere(); return g }
const FONT = 'Rubik, "Arial Narrow", sans-serif'

// quads [[corner x4], [u0, v0, u1, v1]] with their own normals, as one geometry
function patches(list) {
  const P = [], N = [], U = [], I = [], a = new THREE.Vector3(), b = new THREE.Vector3()
  for (const [c, [u0, v0, u1, v1]] of list) { const o = P.length / 3; a.set(c[1][0] - c[0][0], c[1][1] - c[0][1], c[1][2] - c[0][2]); b.set(c[3][0] - c[0][0], c[3][1] - c[0][1], c[3][2] - c[0][2]); a.cross(b).normalize(); for (const q of c) { P.push(...q); N.push(a.x, a.y, a.z) } U.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(o, o + 1, o + 2, o, o + 2, o + 3) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); g.computeBoundingSphere()
  return g
}
// ----- the livery: one picture for both kinds -----
export function livery() {
  const cv = canvas(1024, 512), g = cv.getContext('2d')
  const put = (t, x, y, w, h, c, f = 800, o = '') => { g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; let px = h; g.font = `${o} ${f} ${px}px ${FONT}`; const m = g.measureText(t).width; if (m > w * .96) { px *= w * .96 / m; g.font = `${o} ${f} ${px}px ${FONT}` } g.fillText(t, x + w / 2, y + h * .54) }
  // the big name, with a drop in its Ä
  put('NÄSTE', 0, 0, 1024, 240, NASTE_DEEP_CSS, 900, 'italic'); put('Vi rinner till.', 0, 250, 500, 80, '#ffffff', 600, 'italic'); put('SKÖLDVIK  ·  DRIFT OCH UNDERHÅLL', 0, 340, 700, 44, NASTE_DEEP_CSS, 700)
  g.fillStyle = '#f2efe2'; g.fillRect(520, 250, 240, 56); g.fillStyle = '#1c3f9c'; g.fillRect(520, 250, 26, 56); put('NST-95', 546, 250, 214, 60, '#14181a', 700)
  put('NÄSTE', 0, 400, 300, 90, '#ffffff', 900, 'italic'); put('Hur kör jag?  Ring: växeln', 320, 410, 440, 44, '#ffffff', 600)
  const U = (x, y, w, h) => [x / 1024, 1 - (y + h) / 512, (x + w) / 1024, 1 - y / 512]
  return { cv, big: U(0, 0, 1024, 240), motto: U(0, 250, 500, 80), dept: U(0, 340, 700, 44), plate: U(520, 250, 240, 56), small: U(0, 400, 300, 90), ring: U(320, 410, 440, 44) }
}
export function vanStickers(L) {
  const list = [], on = (sg, x0, x1, y0, y1, uv, n = 6) => {
    // (read from outside: on the left flank it runs from the nose backwards)
    const f = vanFlank(sg), [a, b] = sg > 0 ? [x0, x1] : [x1, x0]
    for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const u = t => a + (b - a) * t, v = t => y0 + (y1 - y0) * t, w = (p, q) => f(u(p), v(q), -.0035); list.push([[w(k / n, j / 2), w((k + 1) / n, j / 2), w((k + 1) / n, (j + 1) / 2), w(k / n, (j + 1) / 2)], [uv[0] + (uv[2] - uv[0]) * k / n, uv[1] + (uv[3] - uv[1]) * j / 2, uv[0] + (uv[2] - uv[0]) * (k + 1) / n, uv[1] + (uv[3] - uv[1]) * (j + 1) / 2]]) }
  }
  for (const sg of [-1, 1]) { on(sg, -2.36, -.3, 1.52, 2.0, L.big, 10); on(sg, -2.5, -1.95, .92, 1.01, L.motto, 3); on(sg, .52, 1.5, .84, .9, L.dept, 4) }
  const back = (z0, z1, y0, y1, uv, x = -2.683) => list.push([[[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], uv]), front = (z0, z1, y0, y1, uv, x = 2.676) => list.push([[[x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]], uv])
  back(-.655, -.145, .722, .833, L.plate); front(-.255, .255, .372, .483, L.plate); back(.2, .8, .96, 1.14, L.small, -2.672); back(.18, .82, .82, .885, L.ring, -2.676)
  return patches(list)
}
export const bikeStickers = L => patches([[[[-.42, .27, .0845], [-.12, .27, .0845], [-.12, .35, .0845], [-.42, .35, .0845]], L.small]])

// ----- a van's or a truck's dash: two dials whose faces are painted once, with needles that are things of their own, so they turn as
// smoothly as the game runs, and between them a picture with the speed in figures, painted only when what it says changes -----
const SWEEP = [2.3562, 7.0686], FACE = 512, TALL = 160, MIDDLE = [171, 341]
// (where the dials' middles are on it: small and close together, so that the steering wheel's rim hides nothing of them)
const DIAL = 108, REVS = 122, SPEED = 390
// spec: where it is (van.js VAN.dials), and its dials' tops: revs [top, step, what it counts in, the red from, revs a step of one]
export const DASHES = { van: { dials: VAN.dials, revs: [5, 1, 'x1000/min', 4.2, 1000] }, truck: { dials: TRUCK_CAB.dials, revs: [25, 5, 'x100/min', 21, 100] } }
export function dashboard(M, spec = DASHES.van) {
  const [w, h] = [spec.dials[3], spec.dials[4]], group = new THREE.Group(), K = 2
  // (drawn at twice the size it is laid out in, and made smaller by the graphics card: sharp, and still at any distance)
  const board = (x0, x1) => {
    const cv = canvas((x1 - x0) * K, TALL * K), g = cv.getContext('2d'), tex = picture(cv), mat = M.picture(tex, { glow: .9, gloss: .2, room: .2 })
    g.setTransform(K, 0, 0, K, -x0 * K, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#070b0a'; g.fillRect(x0, 0, x1 - x0, TALL)
    const at = x => (x / FACE - .5) * w, geo = patches([[[[0, -h / 2, at(x0)], [0, -h / 2, at(x1)], [0, h / 2, at(x1)], [0, h / 2, at(x0)]], [0, 0, 1, 1]]])
    group.add(new THREE.Mesh(geo, mat))
    return { g, tex, mat, geo }
  }
  const angle = k => SWEEP[0] + (SWEEP[1] - SWEEP[0]) * Math.max(0, Math.min(1, k))
  const face = (g, x, top, step, unit, red) => {
    const ray = (k, r0, r1, c, wide) => { const a = angle(k), t = Math.cos(a), n = Math.sin(a); g.strokeStyle = c; g.lineWidth = wide; g.beginPath(); g.moveTo(x + t * r0, DIAL + n * r0); g.lineTo(x + t * r1, DIAL + n * r1); g.stroke() }
    const arc = (a, b, c, wide) => { g.strokeStyle = c; g.lineWidth = wide; g.beginPath(); g.arc(x, DIAL, 47, angle(a), angle(b)); g.stroke() }
    arc(0, 1, '#4a5c56', 2); if (red) arc(red / top, 1, '#ff4a2a', 4)
    for (let v = 0; v <= top; v += step / 2) ray(v / top, v % step ? 42 : 39, 46, v % step ? '#7d8d86' : '#e8f0ea', v % step ? 1.5 : 2.5)
    g.fillStyle = '#e8f0ea'; g.font = `600 12px ${FONT}`; for (let v = 0; v <= top; v += step) { const a = angle(v / top); g.fillText(String(v), x + Math.cos(a) * 30, DIAL + Math.sin(a) * 30) }
    g.fillStyle = '#9fb0a8'; g.font = `500 10px ${FONT}`; g.fillText(unit, x, DIAL + 44)
  }
  const left = board(0, MIDDLE[0]), mid = board(...MIDDLE), right = board(MIDDLE[1], FACE), boards = [left, mid, right]
  face(left.g, REVS, ...spec.revs.slice(0, 4)); face(right.g, SPEED, 120, 20, 'km/h')
  // the needles, along y from the middle of a dial, a little out from its face; and the caps they turn on
  const needleGeo = (() => { const b = new Buf(), p = paint(0xff5a34, 0, { glow: .75 }), u = w / FACE, v = (y, z, n) => b.v(-.003, y * u, z * u, n, 0, 0, p); b.q(v(-8, -2, -1), v(-8, 2, -1), v(43, .9, -1), v(43, -.9, -1)); return bufGeometry(b) })()
  const capGeo = (() => { const b = new Buf(), p = paint(0x2c3432, .4, { room: .3 }), r = 5 * w / FACE, v = (x, y, z) => b.v(x, y, z, -1, 0, 0, p), c = v(-.0045, 0, 0), R = Array.from({ length: 21 }, (_, k) => v(-.0045, Math.cos(k / 20 * 6.2832) * r, Math.sin(k / 20 * 6.2832) * r)); for (let k = 0; k < 20; k++) b.t(c, R[k], R[k + 1]); return bufGeometry(b) })()
  const needle = x => { const o = new THREE.Mesh(needleGeo, M.paint), cap = new THREE.Mesh(capGeo, M.paint); o.position.set(0, (.5 - DIAL / TALL) * h, (x / FACE - .5) * w); cap.position.copy(o.position); group.add(o, cap); return o }
  const revs = needle(REVS), speed = needle(SPEED)
  // (an angle on the picture, clockwise from its right, as a turn round x from straight up)
  const turn = (o, k) => { o.rotation.x = angle(k) + Math.PI / 2 }
  group.position.set(...spec.dials.slice(0, 3)); group.rotation.z = -spec.dials[5]
  let said = ''
  return {
    group,
    update(q) {
      const kmh = Math.abs(q.v) * 3.6, n = Math.round(kmh), gear = gearOf(q), now = `${n}|${gear}|${+q.lights}|${+q.brake}`
      turn(revs, revsOf(q) / (spec.revs[0] * spec.revs[4])); turn(speed, kmh / 120)
      if (now === said) return
      said = now
      const { g, tex } = mid
      g.fillStyle = '#070b0a'; g.fillRect(MIDDLE[0], 0, MIDDLE[1] - MIDDLE[0], TALL)
      g.fillStyle = '#eef5ef'; g.font = `700 56px ${FONT}`; g.fillText(String(n), 256, 84); g.font = `700 26px ${FONT}`; g.fillText(gear, 256, 130)
      if (q.lights) { g.fillStyle = '#4fb4ff'; g.beginPath(); g.arc(214, 129, 6, 0, 7); g.fill() }
      if (q.brake) { g.fillStyle = '#ff4030'; g.beginPath(); g.arc(298, 129, 6, 0, 7); g.fill() }
      tex.needsUpdate = true
    },
    dispose() { for (const o of boards) { o.tex.dispose(); o.mat.dispose(); o.geo.dispose() } needleGeo.dispose(); capGeo.dispose() },
  }
}

// where a bicycle's own frame is. The hull is turned about the back axle where it leans or lies over, or its front wheel is up,
// then about the line it stands on; the group g it hangs in (rotation order YZX) stands on the ground
export function tilt(hull, q) {
  const L = q.lean + q.tip, c = Math.cos(q.up), s = Math.sin(q.up), y = BIKE.r - BIKE.back * s - BIKE.r * c + Math.abs(q.tip) * .06
  hull.rotation.set(-L, 0, q.up); hull.position.set(BIKE.back * (1 - c) + BIKE.r * s, y * Math.cos(L), -y * Math.sin(L))
}
export function standBike(g, hull, q) { g.position.set(q.x, q.y, q.z); g.rotation.set(-q.roll, q.h, q.pitch, 'YZX'); tilt(hull, q) }

// the driver's seat of each kind that has one: the eye, the wheel (its rim, and how many times further than the front wheels it is
// turned), the lamps in front
export const SEATS = { van: { ...VAN, rim: RIM, steered: STEERED }, truck: TRUCK_CAB }
// and where a van's or a truck's is: its body rocks about its axles, not about the ground (the wheels keep their arches). As standBike
export function rock(hull, q, kind = q.kind) { const y = SEATS[kind].r; hull.rotation.set(q.sway, 0, q.dive); hull.position.set(y * Math.sin(q.dive), y * (1 - Math.cos(q.sway) * Math.cos(q.dive)), -y * Math.sin(q.sway)) }
export function standVan(g, hull, q) { g.position.set(q.x, q.y, q.z); g.rotation.set(-q.roll, q.h, q.pitch, 'YZX'); rock(hull, q) }

// where the steering wheel is held, a radians from its top to the right and turned as q has it, `out` outside its rim;
// in the hull's frame, into o
export function rimAt(q, a, out, o) { const { wheel, lean, rim, steered } = SEATS[q.kind], r = rim + out, b = a - q.steer * steered, up = Math.cos(b) * r; return o.set(wheel[0] + up * Math.sin(lean), wheel[1] + up * Math.cos(lean), wheel[2] + Math.sin(b) * r) }

// list: createRides().list; tankers: buildTankers(), which the trucks among them are cut out of
export function buildRides(air, list, { low = false, tankers = null } = {}) {
  const M = rideMaterials(air), group = new THREE.Group(), geos = [], keep = g => { geos.push(g); return g }
  const v = buildVan(), vl = buildVan({ low: true }), wheelB = buildWheel(), wheelL = buildWheel({ low: true })
  const moved = (g, x, y, z, turn = 0) => { if (turn) g.rotateY(turn); g.translate(x, y, z); return g }
  // (a low wheel turned about: nrm is not three's own normal, so it is turned by hand)
  const spun = g => { const P = g.attributes.position, N = g.attributes.nrm; for (let i = 0; i < P.count; i++) { P.setXYZ(i, -P.getX(i), P.getY(i), -P.getZ(i)); N.array[i * 4] *= -1; N.array[i * 4 + 2] *= -1 } return g }
  const vanGeo = { body: keep(join(v.body)), glass: keep(join([v.glass])), wheel: keep(join([wheelB])), steer: keep(join([buildSteering()])) }
  { const parts = vl.body.filter(b => b.m).map(bufGeometry); for (const x of [VAN.front, VAN.back]) for (const e of [-1, 1]) { const w = bufGeometry(wheelL); parts.push(moved(e < 0 ? spun(w) : w, x, VAN.r, e * VAN.track)) } vanGeo.far = keep(mergeGeometries(parts)); for (const p of parts) p.dispose(); vanGeo.farGlass = keep(join([vl.glass])) }
  const L = livery(), tex = picture(L.cv), stick = M.picture(tex), vanStick = keep(vanStickers(L)), bikeStick = keep(bikeStickers(L))
  // the fork's own frame: its pivot on the head, leaning back
  const hang = new THREE.Matrix4().makeTranslation(BIKE.head[0], BIKE.head[1], 0).multiply(new THREE.Matrix4().makeRotationZ(BIKE.tilt)), unhang = hang.clone().invert()
  const fork = keep(join(buildFork())); { const P = fork.attributes.position, N = fork.attributes.nrm, p = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(unhang); P.setXYZ(i, p.x, p.y, p.z); p.set(N.array[i * 4], N.array[i * 4 + 1], N.array[i * 4 + 2]).transformDirection(unhang); N.array[i * 4] = p.x * 127; N.array[i * 4 + 1] = p.y * 127; N.array[i * 4 + 2] = p.z * 127 } fork.computeBoundingSphere() }
  const frontAxle = new THREE.Vector3(BIKE.front, BIKE.r, 0).applyMatrix4(unhang)
  const bikeGeo = { frame: keep(join(buildFrame())), fork, wheel: keep(join(buildBikeWheel())), crank: keep(join(buildCrank())), far: keep(join(buildFarBike())) }
  // what shines: the lamps lit, the brake lamps
  const patch = (fn) => { const b = new Buf(); fn(b); return keep(bufGeometry(b)) }, white = paint(0xfff6e0, 0, { glow: 1 }), red = paint(0xff2410, 0, { glow: 1 }), quad = (b, c, n, p) => b.q(...c.map(q => b.v(...q, ...n, p))), round = (b, x, y, z, r, nx, p) => { const c = b.v(x, y, z, nx, 0, 0, p), R = Array.from({ length: 15 }, (_, k) => b.v(x, y + Math.cos(k / 14 * 6.2832) * r, z + Math.sin(k / 14 * 6.2832) * r, nx, 0, 0, p)); for (let k = 0; k < 14; k++) b.t(c, R[k], R[k + 1]) }
  const vanLit = patch(b => { for (const e of [-1, 1]) round(b, 2.606, .8, e * .76, .05, 1, white) }), vanStop = patch(b => { for (const e of [-1, 1]) quad(b, [[-2.668, 1.2, e * .86], [-2.668, 1.2, e * .92], [-2.655, 1.48, e * .92], [-2.655, 1.48, e * .86]], [-1, 0, 0], red) }), bikeLit = patch(b => round(b, .59, BIKE.lamp[1], 0, .04, 1, white)); { const P = bikeLit.attributes.position, p = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(unhang); P.setXYZ(i, p.x, p.y, p.z) } bikeLit.computeBoundingSphere() }

  const mesh = (g, m, parent, order = 0) => { const o = new THREE.Mesh(g, m); o.renderOrder = order; parent.add(o); return o }
  // (the truck's dash is made as somebody gets into one)
  let truckDash = null
  const trucks = tankers && createTruckRigs({ air, M, tankers, keep, join, rock, dash: () => (truckDash = dashboard(M, DASHES.truck)).group })
  const rigs = list.filter(q => trucks || q.kind !== 'truck').map(q => {
    const g = new THREE.Group(), hull = new THREE.Group(), near = new THREE.Group(), rig = { q, g, hull, near, wheels: [], on: false }
    g.rotation.order = 'YZX'; g.add(hull); group.add(g); hull.add(near)
    if (q.kind === 'truck') trucks.add(rig)
    else if (q.kind === 'van') {
      mesh(vanGeo.body, M.paint, near); mesh(vanGeo.glass, M.glass, near, 4); mesh(vanStick, stick, near); rig.steer = mesh(vanGeo.steer, M.paint, near); rig.steer.position.set(...VAN.wheel); rig.steer.rotation.order = 'ZXY'; rig.steer.rotation.z = -VAN.lean
      rig.lit = mesh(vanLit, M.paint, near); rig.stop = mesh(vanStop, M.paint, near)
      // (the wheels stay on the ground while the body sways)
      rig.rolling = new THREE.Group(); g.add(rig.rolling)
      for (const x of [VAN.front, VAN.back]) for (const e of [-1, 1]) { const w = mesh(vanGeo.wheel, M.paint, rig.rolling); w.position.set(x, VAN.r, e * VAN.track); w.rotation.order = 'YZX'; rig.wheels.push(w) }
      rig.far = mesh(vanGeo.far, M.paint, hull); rig.farGlass = mesh(vanGeo.farGlass, M.glass, hull, 4)
    } else {
      mesh(bikeGeo.frame, M.paint, near); mesh(bikeStick, stick, near); const h = new THREE.Group(); h.matrixAutoUpdate = false; h.matrix.copy(hang); near.add(h); rig.fork = new THREE.Group(); h.add(rig.fork); mesh(bikeGeo.fork, M.paint, rig.fork); rig.lit = mesh(bikeLit, M.paint, rig.fork)
      const a = mesh(bikeGeo.wheel, M.paint, rig.fork), b = mesh(bikeGeo.wheel, M.paint, near); a.position.copy(frontAxle); b.position.set(BIKE.back, BIKE.r, 0); rig.wheels.push(a, b); rig.crank = mesh(bikeGeo.crank, M.paint, near); rig.crank.position.set(...BIKE.crank, 0)
      rig.far = mesh(bikeGeo.far, M.paint, hull)
    }
    return rig
  })
  // the dash of the van that is driven
  const dash = dashboard(M), seatDriver = createVanDriver(M.paint, keep)
  const points = buildPoints(air, 12); points.mesh.visible = false; group.add(points.mesh)
  let ridden = null
  const p = new THREE.Vector3(), UPRIGHT = new THREE.Vector3(0, 1, 0)

  function pose(r, eyes, fullDetail, seen0) {
    if (r.q.kind === 'truck') { const { q } = r; trucks.stand(r); trucks.pose(r, fullDetail ? 0 : Math.hypot(q.x - eyes.x, q.z - eyes.z), r === ridden, eyes, fullDetail ? 0 : seen0); if (r === ridden) truckDash.update(q); return }
    const q = r.q, van = q.kind === 'van', on = r === ridden, d = fullDetail ? 0 : Math.hypot(q.x - eyes.x, q.z - eyes.z), seen = van ? d < 420 : d < 170, close = on || d < (van ? low ? 26 : 48 : low ? 14 : 30)
    r.g.visible = seen
    if (!seen) return
    r.near.visible = close; r.far.visible = !close; if (r.farGlass) r.farGlass.visible = !close; if (r.rolling) r.rolling.visible = close
    r.g.position.set(q.x, q.y, q.z); r.g.rotation.set(-q.roll, q.h, q.pitch)
    if (van) {
      rock(r.hull, q)
      if (!close) return
      for (let i = 0; i < 4; i++) { const w = r.wheels[i], e = i % 2 ? 1 : -1; w.rotation.y = (i < 2 ? q.steer : 0) + (e < 0 ? Math.PI : 0); w.rotation.z = -q.spin * e }
      const turn = q.steer * STEERED; r.steer.rotation.x = -turn; r.lit.visible = q.lights; r.stop.visible = q.brake
    } else {
      tilt(r.hull, q)
      if (!close) return
      r.fork.rotation.y = q.steer; r.wheels[0].rotation.z = r.wheels[1].rotation.z = -q.spin; r.crank.rotation.z = -q.crank; r.lit.visible = q.lights
    }
    if (on) dash.update(q)
  }
  return {
    group, rigs,
    // the trucks nobody has taken, for the sun's shadows (truckrig.js)
    parked: () => trucks?.parked(rigs) ?? [],
    // the one that is ridden, or null
    ride(q) { ridden = q ? rigs.find(r => r.q === q) : null; dash.group.removeFromParent(); if (q?.kind === 'van') ridden.near.add(dash.group); trucks?.ride(q?.kind === 'truck' ? ridden : null) },
    // the rider's eyes, before their head turns: in the world, into o
    eyes(o) { const q = ridden.q, van = q.kind !== 'bike'; ridden.g.position.set(ridden.q.x, ridden.q.y, ridden.q.z); ridden.g.rotation.set(-ridden.q.roll, ridden.q.h, ridden.q.pitch); if (van) { rock(ridden.hull, q); o.set(...SEATS[q.kind].eye) } else { tilt(ridden.hull, q); o.set(...BIKE.eye); o.y -= Math.abs(q.tip) * .5 } ridden.g.updateMatrix(); ridden.hull.updateMatrix(); return o.applyMatrix4(ridden.hull.matrix).applyMatrix4(ridden.g.matrix) },
    // seen: the least the eye tells apart a metre off (tankers.js detail)
    update(eyes, clock, fullDetail = false, outside = false, seen = 0) {
      seatDriver(ridden, outside)
      for (const r of rigs) pose(r, eyes, fullDetail, seen)
      // the lamps' glare, and what they light
      let n = 0
      const lamp = (r, x, y, z, s, c) => { p.set(x, y, z).applyMatrix4(r.hull.matrix).applyMatrix4(r.g.matrix); points.set(n++, p.x, p.y, p.z, s, ...c) }
      for (const r of rigs) {
        const q = r.q
        if (!q.lights && !q.brake || !r.g.visible || n > 5 || q.kind === 'truck' && !q.moved) continue
        r.g.updateMatrix(); r.hull.updateMatrix()
        const ahead = (eyes.x - q.x) * Math.cos(q.h) - (eyes.z - q.z) * Math.sin(q.h)
        if (q.kind === 'truck') {
          const { lamps: [x, y, z], tails: [d, ty, tz] } = TRUCK_CAB, c = Math.cos(q.th), t = Math.sin(q.th), k = q.brake ? [2.4, .05, .03] : [.9, .03, .02], to = (eyes.x - r.trailer.position.x) * c - (eyes.z - r.trailer.position.z) * t
          for (const e of [-1, 1]) { if (ahead > x && q.lights && r !== ridden) lamp(r, x + .05, y, e * z, 2.1, [1.5, 1.4, 1.2]); if (to < -d) { p.set(-d - .05, ty, e * tz); r.trailer.updateMatrix(); p.applyMatrix4(r.trailer.matrix); points.set(n++, p.x, p.y, p.z, 1, ...k) } }
        } else if (q.kind === 'van') { const flash = Math.max(0, Math.sin(clock * 7)) ** 3; for (const e of [-1, 1]) { if (ahead > 2) lamp(r, 2.64, .8, e * .76, 1.3, [1.3, 1.22, 1.05]); else if (ahead < -2) lamp(r, -2.68, 1.3, e * .9, .7, q.brake ? [2, .05, .03] : [.7, .02, .01]) } if (q.lights && r !== ridden) lamp(r, .35, 2.38, clock % .9 < .45 ? -.42 : .42, .5 + flash * 1.4, [1.5 * flash, .7 * flash, .05]) } else if (q.lights && r !== ridden) lamp(r, ahead > 0 ? .6 : -.9, ahead > 0 ? .8 : .72, 0, .5, ahead > 0 ? [1, .95, .8] : [.9, .02, .01])
      }
      const used = n; while (n < 12) points.set(n++, 0, -99, 0, 0, 0, 0, 0)
      points.mesh.visible = used > 0; if (used) points.send()
      const u = air.u, q = ridden?.q
      u.beam.value = q?.lights ? q.kind !== 'bike' ? 1 : .34 : 0
      if (u.beam.value) { p.set(q.kind === 'van' ? 2.7 : q.kind === 'truck' ? 3.7 : .7, q.kind === 'truck' ? 1.05 : .85, 0).applyMatrix4(ridden.hull.matrix).applyMatrix4(ridden.g.matrix); u.beamAt.value.copy(p); u.beamTo.value.set(1, -.07, 0); if (q.kind === 'bike') u.beamTo.value.transformDirection(ridden.hull.matrix); u.beamTo.value.transformDirection(ridden.g.matrix); if (q.kind === 'bike') u.beamTo.value.applyAxisAngle(UPRIGHT, q.steer * .8) }
    },
    dispose() { for (const g of geos) g.dispose(); points.mesh.geometry.dispose(); points.mesh.material.dispose(); tex.dispose(); stick.dispose(); dash.dispose(); truckDash?.dispose(); M.dispose(); air.u.beam.value = 0 },
  }
}
