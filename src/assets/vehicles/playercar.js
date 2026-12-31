// What the player's cars (m5.js, supra.js, avant.js) are built with and how both are driven: the pieces, their plates, wheels, paint
// and reflections, the whole car put together, and its lights, wheels, dents and backfires (facets.js draws their bodies).
// +X forward, +Z right, in metres.
import * as THREE from 'three/webgpu'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { MAT, part, merge, mesh } from '../../world/kit.js'
import { standardMat } from '../../world/material.js'
import { addBeams } from './lights.js'
import { createBackfire } from './backfire.js'

const BLACK = 0x0b0e12

export const block = (c, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) =>
  part(new THREE.BoxGeometry(w, h, d), c, { x, y, z, rz, rx, ry })
export const disc = (c, x, y, z, r, depth, ry = 0) =>
  part(new THREE.CylinderGeometry(r, r, depth, 12).rotateX(Math.PI / 2), c, { x, y, z, ry })

// A polygon (a fan from its first point), mirrored onto the left with its winding reversed.
export function panel(c, s, ...points) {
  const vertices = []
  if (s < 0) points.reverse()
  for (let i = 2; i < points.length; i++) {
    for (const [x, y, z] of [points[0], points[i - 1], points[i]]) vertices.push(x, y, s * z)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geo.computeVertexNormals()
  return part(geo, c)
}

// A reflective plate reading TJ- and three figures, facing forward (dir 1) or back (-1): strokes that share the trim's draw
// call. size: { h, w, band: the blue end's width, row, line, first, step, col } in metres
const SEGMENTS = [[0, 1, 4, 1], [0, 0, 4, 1], [0, -1, 4, 1], [1, .5, 1, 3], [1, -.5, 1, 3], [0, 0, 1, 5], [-1, .5, 1, 3], [-1, -.5, 1, 3]]
const FIGURES = { 0: [0, 2, 3, 4, 6, 7], 1: [3, 4], 2: [0, 1, 2, 3, 7], 5: [0, 1, 2, 4, 6], 9: [0, 1, 2, 3, 4, 6] }
export function plate(parts, x, y, dir, figures, { h, w, band, at, row, line, first, step, col }) {
  const glyphs = [[0, 5], [2, 3, 4], [1], ...[...figures].map(f => FIGURES[f])]
  parts.push(block(0xe2e6df, x, y, 0, .008, h, w),
    block(0x1548a8, x + dir * .003, y, dir * at, .008, h, band))
  glyphs.forEach((glyph, i) => {
    for (const index of glyph) {
      const [u, v, sw, sh] = SEGMENTS[index]
      // (dir 1 faces forward, where the text reads towards -z)
      parts.push(block(BLACK, x + dir * .007, y + row * v, -dir * (first + step * i + col * u), .004, line * sh, .01 * sw))
    }
  })
}

// parts → one geometry, flat-shaded, its panels cut fine enough to bend
function body(parts, cut) {
  const geo = merge(parts)
  geo.computeVertexNormals()
  return new TessellateModifier(cut, 8).modify(geo)
}

// A wheel as on the traffic's cars, a dark tyre round a light rim, but open between five plain spokes, so the brake behind
// shows. rim: its radius; hub: what is in the middle
export function spokedWheel(radius, rim, { tyre, dish, metal, hub }) {
  const w = .14, tube = [[rim, -w], [radius - .02, -w], [radius, -w + .03], [radius, w - .03], [radius - .02, w], [rim, w - .005], [rim, -w]]
  const parts = [
    part(new THREE.LatheGeometry(tube.map(p => new THREE.Vector2(...p)), 20).rotateX(Math.PI / 2), tyre),
    disc(dish, 0, 0, -.02, rim, .02),
    part(new THREE.RingGeometry(rim - .025, rim + .004, 20), metal, { z: w - .003 }),
    ...hub,
  ]
  for (let i = 0; i < 5; i++) parts.push(block(metal, rim * .5, 0, w - .028, rim * .94, .062, .03).rotateZ(i * Math.PI * 2 / 5 + Math.PI / 2))
  const geo = merge(parts)
  geo.computeVertexNormals()
  return geo
}
// the brake behind it, one block (r: how far out)
export const caliper = (c, r) => merge([block(c, -r, .03, .064, .07, .19, .04)])

// What the paint and the glass reflect: a sky over a dark ground with a bright horizon and a few lamps of a studio, in
// a small picture of its own, so it shines alike at every quality
function reflections() {
  const W = 128, H = 64, data = new Uint8Array(W * H * 4)
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    // (row 0 is straight down)
    const v = j / (H - 1), sky = v > .5
    let k = sky ? 225 - (v - .5) * 220 : 40 + v * 90
    k += 76 * Math.exp(-(((v - .54) / .035) ** 2))
    if (v > .66 && v < .82 && (i + 8) % 32 < 7) k = 255
    const o = (j * W + i) * 4
    data[o] = Math.min(255, k * .96); data[o + 1] = Math.min(255, k); data[o + 2] = Math.min(255, sky ? k * 1.08 : k * .9); data[o + 3] = 255
  }
  const map = new THREE.DataTexture(data, W, H)
  map.mapping = THREE.EquirectangularReflectionMapping
  map.colorSpace = THREE.SRGBColorSpace
  map.magFilter = map.minFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

// a car's own materials: it is always out driving, so no snow settles on it
export function carMaterials() {
  const envMap = reflections()
  const mat = (roughness, metalness, envMapIntensity) => {
    const m = standardMat({ vertexColors: true, roughness, metalness, envMap, envMapIntensity })
    m.userData.noSnow = true
    m.userData.shine = envMapIntensity
    return m
  }
  return { paint: mat(.34, .3, .6), trim: mat(.32, .25, .5), wheel: mat(.6, .2, .4) }
}

// The whole car, its handles in userData. parts: what is on its middle line already; sides(parts, lamps, lights,
// revLights, s): adds one side's (s 1 right, -1 left); paint: the colour of what is painted; cut: see body();
// wheel, caliper: geometries; axles: [x, half the track]; tips: the exhausts' [z], on which sides (both), their height and end; beams: addBeams' place
export function assembleCar({ parts, sides, paint, cut, M, wheel, caliper, radius, axles, tips, beams, halfLen, roofY }) {
  const car = new THREE.Group(), exterior = new THREE.Group(), lamps = [], lights = [], revLights = [], wheels = []
  car.rotation.order = 'YZX'
  for (const s of [-1, 1]) {
    sides(parts, lamps, lights, revLights, s)
    for (const [x, z] of axles) {
      const pivot = new THREE.Group(), spin = new THREE.Group()
      const rim = mesh(wheel, M.wheel, { shadow: false }), grip = mesh(caliper, M.wheel, { shadow: false })
      pivot.position.set(x, radius, s * z)
      if (s < 0) rim.rotation.y = grip.rotation.y = Math.PI
      spin.add(rim)
      pivot.add(spin, grip)
      pivot.userData.spin = spin
      exterior.add(pivot)
      wheels.push(pivot)
    }
  }
  const rear = MAT.red.clone()
  rear.userData.noSnow = true
  const reverse = standardMat({ color: 0xdce6f0, emissive: 0xffffff, emissiveIntensity: 0, roughness: .22 })
  reverse.userData.noSnow = true
  const P = new THREE.Color(paint).toArray(), painted = g => { const c = g.getAttribute('color').array; return P.every((v, i) => Math.abs(c[i] - v) < 1e-3) }
  const bent = list => body(list, cut)
  const fire = createBackfire((tips.sides ?? [-1, 1]).flatMap(s => tips.at.map(z => [tips.x, tips.y, s * z])))
  car.add(...fire.glow)
  const paintMesh = mesh(bent(parts.filter(painted)), M.paint)
  const trimMesh = mesh(bent(parts.filter(g => !painted(g))), M.trim)
  const rearMesh = new THREE.Mesh(bent(lights), rear)
  const revMesh = new THREE.Mesh(bent(revLights), reverse)
  const front = new THREE.Mesh(bent(lamps), MAT.ledLamp)
  exterior.add(paintMesh, trimMesh, rearMesh, revMesh)
  car.add(front)
  car.add(exterior, fire.mesh)
  Object.assign(car.userData, {
    exterior, rear, reverse, wheels, fire, flames: fire.mesh, glow: fire.glow, materials: M, reflective: Object.values(M),
    damageMeshes: [paintMesh, trimMesh, rearMesh, revMesh, front], damaged: false, brokenFront: false, brokenRear: false,
    wheelRadius: radius, halfLen, roofY,
  })
  addBeams(car, ...beams)
  // Lamp glare faces outside. Keep only the road illumination in the cabin.
  exterior.add(front, ...car.userData.flare)
  return car
}

// Snapshot rest geometry once before first crumple, so zero cost until a collision happens.
function ensureRest(car) {
  const meshes = car.userData.damageMeshes
  if (!meshes || car.userData.restGeo) return
  car.userData.restGeo = meshes.map(m => {
    const g = m.geometry
    return {
      pos: new Float32Array(g.attributes.position.array),
      norm: g.attributes.normal ? new Float32Array(g.attributes.normal.array) : null,
      col: g.attributes.color ? new Float32Array(g.attributes.color.array) : null,
    }
  })
}

// Crumple the car's exterior panels around an impact point (lx, lz in world car units), skewing nearby wheels
// and charring/scuffing crushed paint. Runs only on impact events, never per frame.
export function damageCar(car, impact, damageState) {
  if (!car?.userData?.damageMeshes || !impact) return
  ensureRest(car)
  const fatal = !!impact.fatal
  const sev = Math.min(1, Math.max(.12, impact.severity ?? .5))
  const { halfLen, roofY } = car.userData
  const x0 = car.userData.damageCenterX ?? 0
  const scale = car.userData.damageScale ?? .9
  const halfW = car.userData.damageHalfW ?? .98
  // Model space (+X forward, +Z right)
  const mx = x0 + Math.max(-halfLen, Math.min(halfLen, (impact.lx ?? 2.0) / scale))
  const mz = Math.max(-halfW, Math.min(halfW, (impact.lz ?? 0) / scale))
  const my = impact.zone === 'roof' ? roofY : .72
  const R = (1.0 + sev * (fatal ? 1.5 : 1.15)) * (halfW / .98), R2 = R * R
  const depth = (.18 + sev * (fatal ? .72 : .48)) * (halfW / .98)
  const relMx = mx - x0
  for (const m of car.userData.damageMeshes) {
    const g = m.geometry, pos = g.attributes.position, col = g.attributes.color
    let dirty = false
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
      // Protect cabin roof/glass only on light taps; heavy & fatal wrecks cave pillars and roof too
      if (y > roofY && !fatal && sev < .62 && impact.zone !== 'roof') continue
      const dx = x - mx, dy = (y - my) * .72, dz = z - mz
      const d2 = dx * dx + dy * dy + dz * dz
      if (d2 >= R2) continue
      dirty = true
      const f = (1 - Math.sqrt(d2) / R) ** 1.38
      // Multi-octave jagged folds so crushed sheet metal looks torn and mangled instead of softly dented
      const w = Math.sin(x * 11.3 + z * 7.7) * .45 + Math.cos(y * 15.7 - x * 9.1) * .35 + Math.sin((x + y - z) * 23.1) * .2
      const push = f * depth * (.62 + .48 * Math.abs(w))
      const rx = x - x0
      // Push inward toward car core, with dramatic bonnet/boot accordion buckling and roof cave-in on fatal/rollover hits
      const nx = x - Math.sign(rx || relMx) * push * (Math.abs(relMx) > halfLen * .38 ? 1.15 : .48)
      const nz = z - Math.sign(z || mz) * push * (Math.abs(mz) > halfW * .42 ? 1.05 : .42)
      const roofCrush = (impact.zone === 'roof' || (fatal && y > roofY * .88)) ? -f * depth * .42 : 0
      const buckle = (rx > halfLen * .36 || rx < -halfLen * .44) && y > .62 && !roofCrush
        ? f * depth * .54 * (.55 + .45 * w) : -f * depth * .14 * w
      const ny = Math.max(.12, y + buckle + roofCrush)
      pos.setXYZ(i, nx, ny, nz)
      if (col && f > .16) {
        const scuff = 1 - Math.min(.76, f * (.48 + .42 * sev + (fatal ? .15 : 0)))
        col.setXYZ(i, col.getX(i) * scuff, col.getY(i) * scuff, col.getZ(i) * scuff)
      }
    }
    if (dirty) {
      pos.needsUpdate = true
      if (col) col.needsUpdate = true
      g.computeVertexNormals()
    }
  }
  // Collapse and splay nearby wheels on heavy/fatal impacts so axles look visibly snapped
  if (sev > .3 || fatal) {
    const wx = (impact.lx ?? 2.0) / (car.scale.x || .9), wz = (impact.lz ?? 0) / (car.scale.x || .9)
    const reach = fatal ? 3.4 : 2.3
    for (const wheel of car.userData.wheels) {
      const d = Math.hypot(wheel.position.x - wx, wheel.position.z - wz)
      if (d >= reach) continue
      const k = (1 - d / reach) * (fatal ? 1 : .7)
      const side = Math.sign(wheel.position.z) || 1
      wheel.rotation.x = Math.max(-.58, Math.min(.58, wheel.rotation.x + side * (sev * .42 + (fatal ? .22 : 0)) * k))
      wheel.rotation.z = Math.max(-.34, Math.min(.34, wheel.rotation.z + (wheel.position.x > 0 ? 1 : -1) * (sev * .26 + (fatal ? .14 : 0)) * k))
    }
  }
  car.userData.damaged = true
  if (damageState) {
    car.userData.brokenFront = damageState.front > .4
    car.userData.brokenRear = damageState.rear > .4
  }
}

export function resetCarDamage(car) {
  if (!car?.userData?.damaged) return
  const meshes = car.userData.damageMeshes, rest = car.userData.restGeo
  if (meshes && rest) {
    for (let i = 0; i < meshes.length; i++) {
      const g = meshes[i].geometry, r = rest[i]
      g.attributes.position.array.set(r.pos)
      g.attributes.position.needsUpdate = true
      if (r.norm && g.attributes.normal) { g.attributes.normal.array.set(r.norm); g.attributes.normal.needsUpdate = true }
      if (r.col && g.attributes.color) { g.attributes.color.array.set(r.col); g.attributes.color.needsUpdate = true }
    }
  }
  for (const wheel of car.userData.wheels) wheel.rotation.x = wheel.rotation.z = 0
  car.userData.damaged = false
  car.userData.brokenFront = false
  car.userData.brokenRear = false
}

// The wheels up and down in their arches: ride: how far each stands over the car's own level, in world units (walk.js
// settle), front left, front right, rear left, rear right
export function rideWheels(car, ride) {
  const { wheels, wheelRadius } = car.userData, k = 1 / car.scale.y
  for (const w of wheels) w.position.y = wheelRadius + ride[(w.position.x > 0 ? 0 : 2) + (w.position.z > 0 ? 1 : 0)] * k
}

// distance: front wheel roll (model units); rearDistance: rear wheel roll (differs during RWD/AWD wheelspin);
// box: the gearbox while driven (its last backfire and gear); night: 0..1
export function poseCar(car, distance, steer, braking, box = null, night = 0, rearDistance = distance) {
  const { rear, reverse, wheels, fire, brokenRear, wheelRadius } = car.userData
  rear.emissiveIntensity = brokenRear ? 0 : (braking ? 4 : MAT.red.emissiveIntensity)
  if (reverse) reverse.emissiveIntensity = brokenRear ? 0 : (box?.gear < 0 ? 4.5 : 0)
  for (const wheel of wheels) {
    const isFront = wheel.position.x > 0
    if (isFront) wheel.rotation.y = steer
    wheel.userData.spin.rotation.z -= (isFront ? distance : rearDistance) / wheelRadius
  }
  fire.burn(box?.bangs ? box.bangAge : 1, box?.bangs ?? 0, night, box?.intensity)
  // (less to reflect after dark)
  for (const m of car.userData.reflective) m.envMapIntensity = m.userData.shine * (1 - .82 * night)
}
