// Näste's vans and bicycles as one sees them (van.js, bike.js), standing or driven as world/oildrive.js has them: the
// livery, the lamps, the turning wheels, and for the one that is ridden the dials, a map of the refinery and one's own
// gloved hands. Everything is made once and shared; one far off is a single plain mesh.
import * as THREE from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Buf, paint } from '../../world/oilkit.js'
import { bufGeometry } from './geometry.js'
import { buildPoints } from './glows.js'
import { rideMaterials } from './ridemats.js'
import { VAN, buildHand, buildSleeve, buildSteering, buildVan, buildWheel, vanFlank } from './van.js'
import { BIKE, buildBikeWheel, buildCrank, buildFarBike, buildFork, buildFrame } from './bike.js'

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const picture = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
const join = bufs => { const L = bufs.filter(b => b.m).map(bufGeometry); if (L.length === 1) return L[0]; const g = mergeGeometries(L); for (const o of L) o.dispose(); g.computeBoundingSphere(); return g }
const FONT = 'Rubik, "Arial Narrow", sans-serif'

// quads [[corner x4], [u0, v0, u1, v1]] with their own normals, as one geometry
function patches(list) {
  const P = [], N = [], U = [], I = [], a = new THREE.Vector3(), b = new THREE.Vector3()
  for (const [c, [u0, v0, u1, v1]] of list) { const o = P.length / 3; a.set(c[1][0] - c[0][0], c[1][1] - c[0][1], c[1][2] - c[0][2]); b.set(c[3][0] - c[0][0], c[3][1] - c[0][1], c[3][2] - c[0][2]); a.cross(b).normalize(); for (const q of c) { P.push(...q); N.push(a.x, a.y, a.z) } U.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(o, o + 1, o + 2, o, o + 2, o + 3) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); g.computeBoundingSphere()
  return g
}
// ----- the livery: one picture for both kinds -----
function livery() {
  const cv = canvas(1024, 512), g = cv.getContext('2d')
  const put = (t, x, y, w, h, c, f = 800, o = '') => { g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; let px = h; g.font = `${o} ${f} ${px}px ${FONT}`; const m = g.measureText(t).width; if (m > w * .96) { px *= w * .96 / m; g.font = `${o} ${f} ${px}px ${FONT}` } g.fillText(t, x + w / 2, y + h * .54) }
  // the big name, with a drop in its Ä
  put('NÄSTE', 0, 0, 1024, 240, '#14733c', 900, 'italic'); put('Vi rinner till.', 0, 250, 500, 80, '#ffffff', 600, 'italic'); put('SKÖLDVIK  ·  DRIFT OCH UNDERHÅLL', 0, 340, 700, 44, '#14733c', 700)
  g.fillStyle = '#f2efe2'; g.fillRect(520, 250, 240, 56); g.fillStyle = '#1c3f9c'; g.fillRect(520, 250, 26, 56); put('NST-95', 546, 250, 214, 60, '#14181a', 700)
  g.fillStyle = '#e8e2cc'; g.fillRect(780, 250, 236, 150); put('NÄSTE', 780, 258, 236, 74, '#14733c', 900); put('LÄMNA TILLBAKA', 780, 334, 236, 34, '#7a2118', 700); put('(helst)', 780, 368, 236, 28, '#4a4438', 500)
  put('NÄSTE', 0, 400, 300, 90, '#ffffff', 900, 'italic'); put('Hur kör jag?  Ring: växeln', 320, 410, 440, 44, '#ffffff', 600)
  const U = (x, y, w, h) => [x / 1024, 1 - (y + h) / 512, (x + w) / 1024, 1 - y / 512]
  return { cv, big: U(0, 0, 1024, 240), motto: U(0, 250, 500, 80), dept: U(0, 340, 700, 44), plate: U(520, 250, 240, 56), tag: U(780, 250, 236, 150), small: U(0, 400, 300, 90), ring: U(320, 410, 440, 44) }
}
function vanStickers(L) {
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
const bikeStickers = L => patches([-1, 1].map(e => [e > 0 ? [[-.035, .575, .0045], [.175, .575, .0045], [.175, .705, .0045], [-.035, .705, .0045]] : [[.175, .575, -.0045], [-.035, .575, -.0045], [-.035, .705, -.0045], [.175, .705, -.0045]], L.tag]).concat([[[[-.42, .27, .0845], [-.12, .27, .0845], [-.12, .35, .0845], [-.42, .35, .0845]], L.small]]))
// a screen in the cab: middle, size, how far it leans; seen from the driver's seat
const screenOf = ([x, y, z, w, h, l]) => { const s = Math.sin(l) * h / 2, c = Math.cos(l) * h / 2; return [[x - s, y - c, z - w / 2], [x - s, y - c, z + w / 2], [x + s, y + c, z + w / 2], [x + s, y + c, z - w / 2]] }

// ----- the cab's screens: the dials and the map, painted a few times a second for the one that is driven -----
function screens(plan) {
  const cv = canvas(512, 512), g = cv.getContext('2d'), base = canvas(768, 1340), b = base.getContext('2d'), { x0, z0, x1, z1 } = plan.box, k = Math.min(768 / (x1 - x0), 1340 / (z1 - z0))
  // the whole site once, then cut out round the van
  const R = ([a, c, d, e], f) => { b.fillStyle = f; b.fillRect((a - x0) * k, (c - z0) * k, (d - a) * k, (e - c) * k) }
  b.fillStyle = '#12261c'; b.fillRect(0, 0, 768, 1340); for (const r of plan.roads) R(r, '#56645c'); for (const r of plan.blocks) R(r, '#24382d'); for (const r of plan.houses) R(r, '#d8b45a')
  for (const [x, z, r] of plan.tanks) { b.fillStyle = '#a9bdb2'; b.beginPath(); b.arc((x - x0) * k, (z - z0) * k, r * k, 0, 7); b.fill() }
  const arc = (x, y, r, a, e, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, e); g.stroke() }, A = 2.3562, E = 7.0686
  const dial = (x, y, v, top, step, unit, hot) => {
    arc(x, y, 62, A, E, '#2c3a36', 7); arc(x, y, 62, A, A + (E - A) * Math.min(1, v / top), hot ? '#ff6a3a' : '#63d98a', 7)
    g.fillStyle = '#e8f0ea'; g.font = `600 14px ${FONT}`; for (let i = 0; i <= top; i += step) { const a = A + (E - A) * i / top; g.fillText(String(i), x + Math.cos(a) * 45, y + Math.sin(a) * 45) }
    const a = A + (E - A) * Math.min(1, v / top); g.strokeStyle = '#ff5a34'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - Math.cos(a) * 9, y - Math.sin(a) * 9); g.lineTo(x + Math.cos(a) * 56, y + Math.sin(a) * 56); g.stroke(); g.fillStyle = '#d5ddd8'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.font = `500 12px ${FONT}`; g.fillText(unit, x, y + 26)
  }
  const tex = picture(cv)
  tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter
  return { tex, dispose() { tex.dispose() }, draw(q, clock) {
    // above: the dials (512 x 160); below: the map (512 x 322)
    const kmh = Math.abs(q.v) * 3.6
    g.fillStyle = '#070b0a'; g.fillRect(0, 0, 512, 160); g.textAlign = 'center'; g.textBaseline = 'middle'
    dial(92, 88, q.rpm * 50, 50, 10, 'x100/min', q.rpm > .86); dial(420, 88, kmh, 120, 20, 'km/h', kmh > 72)
    g.fillStyle = '#eef5ef'; g.font = `700 50px ${FONT}`; g.fillText(String(Math.round(kmh)), 256, 62); g.font = `600 19px ${FONT}`; g.fillStyle = kmh > 32 ? '#ff6a3a' : '#7fa48e'; g.fillText(kmh > 32 ? 'GRÄNS 30' : 'NÄSTE', 256, 98); g.fillStyle = '#eef5ef'; g.font = `700 24px ${FONT}`; g.fillText(q.v < -.2 ? 'R' : Math.abs(q.v) < .2 ? 'N' : String(q.gear), 256, 130)
    if (q.lights) { g.fillStyle = '#4fb4ff'; g.beginPath(); g.arc(196, 128, 8, 0, 7); g.fill() } if (q.brake) { g.fillStyle = '#ff4030'; g.beginPath(); g.arc(316, 128, 8, 0, 7); g.fill() }
    const cx = 256, cy = 160 + 190, Z = 1.62
    g.save(); g.beginPath(); g.rect(0, 160, 512, 322); g.clip(); g.fillStyle = '#0c1a13'; g.fillRect(0, 160, 512, 322); g.translate(cx, cy); g.rotate(q.h - Math.PI / 2); g.scale(Z, Z); g.translate(-(q.x - x0) * k, -(q.z - z0) * k); g.drawImage(base, 0, 0); g.restore()
    // (the names stay upright however the map turns)
    g.font = `600 19px ${FONT}`; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#0a1510'; const t = q.h - Math.PI / 2, ct = Math.cos(t) * Z * k, st = Math.sin(t) * Z * k
    for (const [name, x, z] of plan.names) { const dx = x - q.x, dz = z - q.z, px = cx + dx * ct - dz * st, py = cy + dx * st + dz * ct; if (px < 30 || px > 482 || py < 212 || py > 470) continue; g.strokeText(name, px, py); g.fillStyle = '#eaf4ea'; g.fillText(name, px, py) }
    g.fillStyle = '#5fe08a'; g.strokeStyle = '#07120c'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy - 20); g.lineTo(cx + 13, cy + 14); g.lineTo(cx, cy + 6); g.lineTo(cx - 13, cy + 14); g.closePath(); g.stroke(); g.fill()
    g.fillStyle = 'rgba(7,18,12,.82)'; g.fillRect(0, 160, 512, 40); g.fillStyle = '#eaf4ea'; g.font = `600 21px ${FONT}`; g.textAlign = 'left'; g.fillText(plan.where(q), 14, 181); g.textAlign = 'right'; const m = 3 * 60 + 12 + clock / 60 | 0; g.fillText(`${String(m / 60 | 0).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`, 498, 181)
    tex.needsUpdate = true
  } }
}

// list: createRides().list; plan: { box, roads, blocks, houses, tanks, names, where(q) } for the map in the cab
export function buildRides(air, list, plan, { low = false } = {}) {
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
  const rigs = list.map(q => {
    const g = new THREE.Group(), hull = new THREE.Group(), near = new THREE.Group(), rig = { q, g, hull, near, wheels: [], on: false }
    g.rotation.order = 'YZX'; g.add(hull); group.add(g); hull.add(near)
    if (q.kind === 'van') {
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
  // the rider's: hands, sleeves, the screens
  const handGeo = [-1, 1].map(e => keep(join([buildHand(e)]))), sleeveGeo = keep(join([buildSleeve()])), hands = handGeo.map(g => { const o = new THREE.Mesh(g, M.paint); o.rotation.order = 'YXZ'; return o }), sleeves = hands.map(() => new THREE.Mesh(sleeveGeo, M.paint))
  const sc = screens(plan), dash = M.picture(sc.tex, { glow: .9, gloss: .2, room: .2 }), cabScreens = new THREE.Mesh(keep(patches([[screenOf(VAN.plates.dials), [0, 1 - 160 / 512, 1, 1]], [screenOf(VAN.plates.map), [0, 1 - 482 / 512, 1, 1 - 160 / 512]]])), dash)
  const points = buildPoints(air, 12); points.mesh.visible = false; group.add(points.mesh)
  let ridden = null, drawn = 0
  const p = new THREE.Vector3(), p2 = new THREE.Vector3(), BACK = new THREE.Vector3(-1, 0, 0), UPRIGHT = new THREE.Vector3(0, 1, 0), qn = new THREE.Quaternion(), qm = new THREE.Quaternion()
  // an arm: the hand at p (in the rig's near group), its sleeve on towards the elbow
  const arm = (i, x, y, z, ex, ey, ez) => { const s = sleeves[i]; p2.set(ex - x, ey - y, ez - z).normalize(); s.position.set(x + p2.x * .085, y + p2.y * .085, z + p2.z * .085); s.quaternion.setFromUnitVectors(BACK, p2) }

  function pose(r, eyes, clock) {
    const q = r.q, van = q.kind === 'van', on = r === ridden, d = Math.hypot(q.x - eyes.x, q.z - eyes.z), seen = van ? d < 420 : d < 170, close = on || d < (van ? low ? 26 : 48 : low ? 14 : 30)
    r.g.visible = seen
    if (!seen) return
    r.near.visible = close; r.far.visible = !close; if (r.farGlass) r.farGlass.visible = !close; if (r.rolling) r.rolling.visible = close
    r.g.position.set(q.x, q.y, q.z); r.g.rotation.set(-q.roll, q.h, q.pitch)
    if (van) {
      r.hull.rotation.set(q.sway, 0, q.dive); r.hull.position.y = 0
      if (!close) return
      for (let i = 0; i < 4; i++) { const w = r.wheels[i], e = i % 2 ? 1 : -1; w.rotation.y = (i < 2 ? q.steer : 0) + (e < 0 ? Math.PI : 0); w.rotation.z = -q.spin * e }
      const turn = q.steer * 2.5; r.steer.rotation.x = -turn; r.lit.visible = q.lights; r.stop.visible = q.brake
      if (on) hands.forEach((h, i) => {
        const e = i ? 1 : -1, a = e * 1.45 - turn, R = .185, cy = Math.cos(a) * R, cz = Math.sin(a) * R, c = Math.cos(-VAN.lean), s = Math.sin(-VAN.lean), x = VAN.wheel[0] - cy * s, y = VAN.wheel[1] + cy * c, z = VAN.wheel[2] + cz
        h.position.set(x, y, z); qn.setFromAxisAngle(p.set(0, 0, 1), -VAN.lean); h.quaternion.copy(qn).multiply(qm.setFromAxisAngle(p.set(1, 0, 0), a)); arm(i, x - .05, y - .01, z, .45, 1.0, VAN.eye[2] + e * .25)
      })
    } else {
      r.hull.rotation.set(-q.lean, 0, 0)
      if (!close) return
      r.fork.rotation.y = q.steer; r.wheels[0].rotation.z = r.wheels[1].rotation.z = -q.spin; r.crank.rotation.z = -q.crank; r.lit.visible = q.lights
      if (on) hands.forEach((h, i) => { const e = i ? 1 : -1; p.set(.21, 1.072, e * .29).applyMatrix4(unhang).applyAxisAngle(UPRIGHT, q.steer).applyMatrix4(hang); h.position.copy(p); h.rotation.set(0, Math.PI / 2 * -1 + e * .22 + Math.PI / 2 + q.steer, 0); h.quaternion.setFromAxisAngle(UPRIGHT, q.steer + e * 1.32); arm(i, p.x - .03, p.y - .0, p.z, -.22, 1.12, e * .36) })
    }
    if (on && van && clock - drawn > .16) { drawn = clock; sc.draw(q, clock) }
  }
  return {
    group, rigs,
    // the one that is ridden, or null
    ride(q) { ridden = q ? rigs[list.indexOf(q)] : null; for (const o of [...hands, ...sleeves, cabScreens]) { o.removeFromParent(); if (ridden && (o !== cabScreens || q.kind === 'van')) ridden.near.add(o) } drawn = -1 },
    // the rider's eyes, before their head turns: in the world, into o
    eyes(o) { const e = ridden.q.kind === 'van' ? VAN.eye : BIKE.eye; ridden.g.position.set(ridden.q.x, ridden.q.y, ridden.q.z); ridden.g.rotation.set(-ridden.q.roll, ridden.q.h, ridden.q.pitch); ridden.hull.rotation.set(ridden.q.kind === 'van' ? ridden.q.sway : -ridden.q.lean, 0, ridden.q.kind === 'van' ? ridden.q.dive : 0); ridden.g.updateMatrix(); ridden.hull.updateMatrix(); return o.set(...e).applyMatrix4(ridden.hull.matrix).applyMatrix4(ridden.g.matrix) },
    update(eyes, clock) {
      for (const r of rigs) pose(r, eyes, clock)
      // the lamps' glare, and what they light
      let n = 0
      const lamp = (r, x, y, z, s, c) => { p.set(x, y, z).applyMatrix4(r.hull.matrix).applyMatrix4(r.g.matrix); points.set(n++, p.x, p.y, p.z, s, ...c) }
      for (const r of rigs) {
        const q = r.q
        if (!q.lights && !q.brake || !r.g.visible || n > 5) continue
        r.g.updateMatrix(); r.hull.updateMatrix()
        const ahead = (eyes.x - q.x) * Math.cos(q.h) - (eyes.z - q.z) * Math.sin(q.h)
        if (q.kind === 'van') { const flash = Math.max(0, Math.sin(clock * 7)) ** 3; for (const e of [-1, 1]) { if (ahead > 2) lamp(r, 2.64, .8, e * .76, 1.3, [1.3, 1.22, 1.05]); else if (ahead < -2) lamp(r, -2.68, 1.3, e * .9, .7, q.brake ? [2, .05, .03] : [.7, .02, .01]) } if (q.lights && r !== ridden) lamp(r, .35, 2.38, clock % .9 < .45 ? -.42 : .42, .5 + flash * 1.4, [1.5 * flash, .7 * flash, .05]) } else if (q.lights && r !== ridden) lamp(r, ahead > 0 ? .6 : -.9, ahead > 0 ? .8 : .72, 0, .5, ahead > 0 ? [1, .95, .8] : [.9, .02, .01])
      }
      const used = n; while (n < 12) points.set(n++, 0, -99, 0, 0, 0, 0, 0)
      points.mesh.visible = used > 0; if (used) points.send()
      const u = air.u, q = ridden?.q
      u.beam.value = q?.lights ? q.kind === 'van' ? 1 : .34 : 0
      if (u.beam.value) { p.set(q.kind === 'van' ? 2.7 : .7, .85, 0).applyMatrix4(ridden.hull.matrix).applyMatrix4(ridden.g.matrix); u.beamAt.value.copy(p); u.beamTo.value.set(1, -.07, 0).transformDirection(ridden.g.matrix); if (q.kind === 'bike') u.beamTo.value.applyAxisAngle(UPRIGHT, q.steer * .8) }
    },
    dispose() { for (const g of geos) g.dispose(); points.mesh.geometry.dispose(); points.mesh.material.dispose(); tex.dispose(); sc.dispose(); stick.dispose(); dash.dispose(); M.dispose(); air.u.beam.value = 0 },
  }
}
