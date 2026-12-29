// The gravel turnout at the mission's fence and the water outside the quay, for main.js.
import * as THREE from 'three/webgpu'
import { Fn, mix, positionWorld, smoothstep, texture, uniform, vec2, vec3, vec4 } from 'three/tsl'
import { noise } from '../../src/world/refinerygreen.js'
import { CHUNK } from '../../src/world/treechunks.js'
import { rng } from '../../src/world/geo.js'
import { PAINT as C, paint } from '../../src/world/oil/oilkit.js'
import { X, Z, S, lift, FLARE_AT, SHIP_AT, SEA, fromHarbour } from '../../src/world/oil/oilplan.js'
import { PAD } from '../../src/assets/oil/land.js'
import { supraCar } from '../../src/assets/vehicles/supra.js'
import { fox } from './fox.js'
import { shift } from './crew.js'
import { fittings } from './vessels.js'
import { bensa, crate } from './bensa.js'
import { daylight, ease, end, park, slope, shots } from './plan.js'

// Continue the site's shore below Eagle S. Keep a level patch outside the hole for the parked car.
export const surroundings = {
  roads: [], houses: [], garages: [],
  plant(i, j) {
    const r = rng(731 * i + 3717 * j + 19), woods = []
    for (let k = 0; k < 580; k++) {
      const x = (i + r()) * CHUNK, z = (j + r()) * CHUNK
      if (X(x) > 277 && X(x) < 356 || Math.abs(Z(z)) < 30 || Math.hypot(X(x), Z(z) - 465) < 50 || noise(x, z, 42, 913) < .24) continue
      woods.push({ x, z, kind: r.int(0, 2), s: r.range(.76, 1.48), a: r.range(0, 6.28) })
    }
    return woods
  },
  height(x, z) {
    const east = X(x), south = Z(z)
    const hills = noise(x, z, 160, 710) * 41 + noise(x, z, 43, 3) * 12 + noise(x, z, 16, 84) * 3 - 10
    const shore = ease((east - 295 + (noise(x, z, 71, 31) - .5) * 26) / 23) * ease((830 - Math.abs(south)) / 230)
    const west = ease((-east - 202) / 11) * ease((60 - Math.abs(south)) / 25)
    const land = 4 + hills * ease((Math.hypot(east, south - 465) - 56) / 300)
    return PAD + ((1 - shore) * (1 - west) * land - 26 * shore) / S
  },
}

// The intro follows the bow up towards the plant. Grade the strip between
// the fence and the water down to quay level so it cannot hide the tanks.
surroundings.quay = {
  ...surroundings,
  height(x, z) {
    const east = X(x)
    const h = surroundings.height(x, z)
    const k = ease((east - 289) / 5) * ease((390 - Math.abs(Z(z))) / 150)
    return h + k * (Math.min(h, PAD - (3 + 22 * ease((east - 293) / 22)) / S) - h)
  },
}

export function dress(s) {
  const r = rng(414)
  fittings(s)
  // Keep the walk through the cut wire clear of low spruce boughs.
  for (const p of s.plants) if (p.kind === 'spruce' && Math.abs(p.x - 4) < 7 && Math.abs(p.z - 440) < 10) {
    p.x += Math.sign(p.x - 4) * 3.2
    p.s = Math.min(.95, p.s)
  }
  s.chunk('crate')
  s.box(crate.x, -.2, crate.z, 1.5, crate.y + .2, 1, paint(0x9a7248, .15), { solid: true })
  for (let k = 1; k < 6; k++) s.box(crate.x, k * .21, crate.z, 1.54, .04, 1.04, paint(0x6b4a2e, .15))
  const boards = [0x896346, 0x865b37, 0x986a46, 0xa07857].map(c => paint(c, .18, { tex: 'plank' }))
  for (let i = 0; i < 8; i++) {
    const z = crate.z + (i - 3.5) * .125
    s.box(crate.x, crate.y, z, 1.492, .009, .121, boards[(i * 3) % boards.length])
    for (const dx of [-.68, .68]) s.cyl(crate.x + dx, crate.y + .009, z, .009, .003, C.dark)
  }
  s.soft(crate.x, crate.y + .012, crate.z, .7, .58, { k: .95, r: .48 })
  for (const e of [-1, 1]) {
    const x = crate.x + e * .56
    s.box(x, crate.y + .01, crate.z, .048, .004, 1.02, C.alu2)
    s.box(x, 0, crate.z + .523, .048, crate.y + .012, .012, C.steel)
  }
  s.lamp(crate.x + .97, 2.1, crate.z + .85, 'warm', 2.1, { body: false, see: false })
  s.lamp(crate.x - .9, 2.3, crate.z - 1.2, 'warm', 1.3, { body: false, see: false })
  s.chunk('turnout').rust(false)
  const grow = (kind, x, z, size) => s.plant(kind, x, 3.97 - lift(x, z), z, size)
  for (let i = 0; i < 3400; i++) {
    const x = r.range(-32, 38), z = r.range(440, 500)
    if (x < end[0] + 1 && Math.abs(z - park[1] - slope * (x - park[0])) < r.range(3.2, 4.7) || Math.abs(x - 4) < 2 && z < 446 || Math.hypot(x - 13, z - 449) < 2) continue
    grow(r.pick(['fern', 'berry', 'grass', 'grass', 'fireweed']), x, z, r.range(.33, 1.2))
    if (i % 10 === 0 && (x < 0 || x > 16 && z < 467 || x > 26 || z > 494 || z > 449 && z < 465 && x < 8)) grow(r.pick(['spruce', 'pine', 'birch']), x, z, r.range(.52, 1.22))
  }
  for (let i = 0; i < 480; i++) {
    const a = i * 2.4, d = r.range(.41, 2)
    const x = Math.cos(a) * d, z = Math.sin(a) * d
    grow(r.pick(['fern', 'moss', 'grass', 'grass']), 13 + x, 449 + z, r.range(.14, .62) * (z > 0 ? .43 : 1))
  }
  for (let i = 0; i < 180; i++) {
    const a = i * 2.4, d = r.range(.33, .85)
    grow('grass', 13 + Math.cos(a) * d, 449 + Math.sin(a) * d, r.range(.06, .16))
  }
  s.lamp(11, 5, 448, 'sodium', 3, { body: false, see: false })
  s.lamp(park[0], 5, park[1], 'warm', 1.5, { body: false, see: false })
  // Cable trays, signal lamps, relief valves and escaping vapour under the pipe run.
  s.chunk('service')
  for (const sign of [-1, 1]) {
    const x = -88.8 + sign * 2.65
    for (let j = 0; j < 5; j++) {
      const y = 1.15 + j * .37
      const color = [C.red, C.alu, C.alu2, C.yellow, C.green][j]
      s.pipe([[x, -.2, -68], [x, y, -68], [x, y, -144], [x, -.2, -144]], .107, color, { seg: 18 })
      for (let z = -72 - j; z > -142; z -= 8) s.flange(x, y, z, .107, C.steel, 'z')
    }
    for (let z = -72; z > -142; z -= 4) {
      s.bar(x + sign * .2, 0, z, x + sign * .2, 3.1, z, .09, C.dark)
      s.box(x, .92, z, .66, .11, .13, C.steel)
      s.box(x, 2.95, z, .66, .045, .18, C.cool)
      s.lamp(x, 3, z, sign > 0 ? 'warm' : 'sodium', .74, { body: false })
      s.valve(x, 2.63, z - 1.1, .12, C.red, 'z')
      for (let k = 0; k < 3; k++) {
        const dx = .15 * Math.cos(k * Math.PI / 3), dz = .15 * Math.sin(k * Math.PI / 3)
        s.bar(x - dx, 3.04, z - 1.1 - dz, x + dx, 3.04, z - 1.1 + dz, .018, C.red)
      }
      s.cyl(x, 3, z - 1.1, .042, .073, C.steel, { seg: 8 })
      if (r() < .36) s.steam(x, 1.4, z, .55, { rise: 1.1, size: .81 })
    }
  }
  // Painted gate curbs and recessed lights along the maintenance lane.
  s.chunk('kerbs')
  s.box(-232, -.13, -6, 32, .2, 20, paint(0x494950, .15))
  for (let x = -246; x < -218; x += 4) s.box(x, .074, -6, 2, .01, .16, C.white)
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 33; i++) {
      const x = -242 + i * 1.16, z = -6 + 10.1 * sign
      s.box(x, 0, z, 1.15, .16, .32, i % 2 ? C.yellow : C.soot)
      if (i % 3 === 0) s.box(x, .165, z, .35, .033, .16, C.warm)
    }
    s.lamp(-181.19, .8, 8.7 + sign * .74, 'warm', .46, { body: false })
  }
  // Fasteners and rub rails on the warehouse, with steady overhead aisle lighting.
  s.chunk('warehouse')
  for (let z = 4; z < 35; z += 1.2) {
    for (const y of [2.4, 4.2, 12, 16, 22]) s.lathe(237.72, y, z, [[0, 0], [.05, 0], [.05, .2]], C.silver, { axis: 'x', seg: 6, sharp: true })
    if (z < 12) s.box(237.73, .78, z, .14, .29, 1.195, Math.round(z / 1.2) % 2 ? C.black : C.yellow)
  }
  // Standing seams, downpipes, a louvred intake and the conduit feeding the hooded sign lamps.
  const zinc = paint(0x728287, .68, { rust: .08 })
  for (const y of [10.1, 15.6, 23.45]) {
    s.box(237.71, y, 13.5, .15, .16, 45, C.dark)
    s.box(237.62, y + .11, 13.5, .1, .045, 45, C.alu2)
  }
  for (const z of [4, 6.5, 28.5, 34]) {
    s.box(237.69, .1, z, .24, 23.4, .31, zinc)
    s.box(237.56, .1, z, .06, 23.4, .44, C.steel)
  }
  for (const z of [5.1, 31.7]) {
    s.cyl(237.37, 0, z, .14, 23.62, zinc)
    for (let i = 1; i < 24; i += 2) {
      s.cyl(237.37, i, z, .16, .08, C.alu)
      s.box(237.64, i, z, .44, .08, .08, C.dark)
    }
    s.box(237.42, 23.38, z, .58, .48, .68, C.steel)
  }
  for (const z of [10.5, 24.5]) {
    s.box(237.61, 11.5, z, .34, 2.45, 4.1, zinc)
    s.box(237.41, 11.62, z, .1, 2.2, 3.86, C.black)
    for (let i = 0; i < 12; i++) s.box(237.29, 11.68 + i * .18, z, .28, .075, 3.85, C.dark)
    for (const e of [-1, 1]) s.box(237.17, 11.59, z + e * .72, .06, 2.29, .065, C.steel)
  }
  s.pipe([[237.43, 9.5, 28.9], [237.43, 22.25, 28.9], [237.43, 22.25, 7.6]], .045, C.black)
  for (const z of [7.6, 12.6, 17.6, 22.6, 27.6]) {
    s.box(237.54, 21.8, z, .31, .62, .32, C.dark)
    s.bar(237.7, 22, z, 236.2, 22, z, .09, C.dark)
    s.bar(237.46, 22.32, z, 236.45, 22, z, .045, zinc)
    s.box(236.2, 21.94, z, .4, .17, .99, C.dark)
    s.box(236.2, 21.9, z, .34, .05, .91, C.warm)
    s.lamp(236.2, 21.87, z, 'warm', 1.1, { body: false })
  }
  // Heat shields, retaining bolts, pilot lines and an incandescent lip at each flare tip.
  for (const { x, z, y } of FLARE_AT) {
    const top = y - lift(x, z)
    for (const dy of [-12, -9, -6, -3.4, -2.35, -.64, -.21]) {
      const r = dy < -3 ? .85 : 1.32
      s.cyl(x, top + dy, z, r + .065, .12, C.steel, { seg: 48 })
      for (let i = 0; i < 20; i++) {
        const a = i * Math.PI / 10
        s.cyl(x + r * Math.cos(a), top + dy + .12, z + r * Math.sin(a), .047, .076, C.dark, { seg: 6 })
      }
    }
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, point = (r, h) => [x + r * Math.cos(a), top + h, z + r * Math.sin(a)]
      s.pipe([point(.91, -15), point(.91, -4), point(1.47, -3), point(1.47, -.3), point(1.16, .05)], .059, i % 3 ? C.dark : C.silver)
    }
    s.lathe(x, top, z, [[1.14, -.067], [1.14, .04], [.95, .04]], C.ember, { seg: 48 })
  }
  for (let i = 0; i < 7; i++) {
    const x = 245 + i * 6
    for (const z of [5.26, 7.94]) {
      s.box(x, .06, z, 5.84, .025, .14, C.yellow)
    }
    s.lamp(x, 5.5, 6.6, i % 2 ? 'sodium' : 'warm', 1.5, { body: false })
    s.bar(x, 5.65, 6.6, x, 22, 6.6, .025, C.dark)
    s.box(x, 5.61, 6.6, 1.25, .085, .32, C.dark)
    s.box(x, 5.58, 6.6, 1.19, .035, .28, C.warm)
  }
  // Expansion joints, conduit and drip trays under the roof along the storage aisle.
  for (let i = 0; i < 10; i++) {
    const x = 245 + i * 4
    s.bar(x, 6.18, 4.7, x, 6.18, 8.5, .12, C.steel)
    for (const z of [5.16, 8.04]) {
      s.box(x, 6.29, z, 3.97, .056, .45, C.dark)
      s.box(x, 6.31, z, 3.97, .025, .04, C.yellow)
      s.bar(x, 6.21, z, x, 22.3, z, .045, C.alu2)
    }
  }
  for (const z of [5.8, 7.4]) {
    s.pipe([[243, 6.5, z], [285, 6.5, z]], .19, C.green, { seg: 18 })
    for (let x = 245; x < 285; x += 2) s.flange(x, 6.5, z, .19, C.alu)
  }
  // The ship's deck lights and reflected work lights along the seaward rail.
  for (let i = 0; i < 17; i++) {
    const [x, z] = fromHarbour(SHIP_AT.x - (85 - i * 10), SHIP_AT.z - 14)
    s.lamp(x, SEA + 13.2 - lift(x, z), z, i % 3 ? 'warm' : 'warm', 1.8, { body: false })
  }
  for (const side of [-1, 1]) {
    const [x, z] = fromHarbour(SHIP_AT.x - 80, SHIP_AT.z + 20 * side)
    s.lamp(x, SEA + 12 - lift(x, z), z, 'warm', 4.5, { body: false, see: false })
  }
  // An amber beacon in the van's light bar and reflective strips outside the truck bays.
  s.chunk('parking')
  s.soft(-178.5, .04, 8.7, 5.85, 2.6, { k: .82, r: .78 })
  s.lamp(-178.85, 2.53, 8.7, 'sodium', 2.5, { body: false })
  const strip = paint(0x9ab8e5, .8, { glow: .23 })
  for (let x = 35; x < 97; x += 5.6) {
    s.box(x, .018, 61, .095, .015, 2.4, strip)
    s.box(x, .018, 91, .095, .015, 2.4, strip)
  }
}

// Damp gravel in two wheel tracks. Soft contact shadows follow the turnout's shape, including under the fox.
export function verge(scene, air) {
  const dayLight = uniform(1), act = shift(scene), cat = bensa(scene, air)
  const dirt = new THREE.MeshBasicNodeMaterial()
  dirt.colorNode = Fn(() => {
    const p = positionWorld.xz.sub(vec2(...park))
    const a = texture(air.noise, p.mul(.071)), b = texture(air.noise, p.mul(1.2))
    const x = p.y.sub(p.x.mul(slope)).add(a.r.sub(.5).mul(.46))
    const road = smoothstep(4, 2.35, x.abs().add(a.g)).mul(smoothstep(3.75, 2.85, p.x.add(b.r.mul(.25))))
    const tyre = smoothstep(.44, .12, x.abs().sub(.86).abs()).mul(road)
    const soil = mix(vec3(.073, .108, .029), vec3(.24, .17, .114), road)
    const canopy = smoothstep(.33, .71, a.w.add(b.x.mul(.12))).mul(.6).add(.4)
    const shadow = smoothstep(.58, 1.24, vec2(x.mul(.72), p.x.mul(.36)).length())
    const nest = smoothstep(.24, .45, p.sub(vec2(13 - park[0], 449 - park[1])).length())
    const gravel = a.x.mul(.62).add(b.z.mul(1.4)).add(.19).mul(tyre.mul(-.53).add(1))
    return vec4(soil.mul(gravel).mul(canopy).mul(dayLight).mul(shadow.mul(.9).add(.1)).mul(nest.mul(.8).add(.2)), 1)
  })()
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(86, 63).rotateX(-Math.PI / 2), dirt)
  ground.position.set(0, 4.018, 471.5)
  scene.add(ground)
  const car = supraCar(), den = fox()
  car.rotation.y = -Math.atan(slope)
  car.position.set(park[0], 4.02, park[1])
  den.position.set(13, 4.02, 449)
  den.rotation.y = -.18
  const sun = new THREE.DirectionalLight(0xffcc88, 3)
  sun.position.set(-6, 3, 1)
  const fill = new THREE.HemisphereLight(0xd0eaff, 0x916045, 1.8)
  scene.add(car, den, sun, fill)
  return (t, shot) => {
    den.visible = t >= shots.fox[0] && t < shots.sleep[1]
    const day = daylight(t)
    dayLight.value = .13 + day * .59
    sun.intensity = 2.45 * day
    car.userData.rear.emissiveIntensity = shot.name === 'return' ? 3 : .12
    fill.intensity = .44 + day * 1.4
    act(t, shot)
    cat(t, shot)
    if (den.visible) den.userData.pose((t - shots.fox[0]) / (shots.sleep[1] - shots.fox[0]))
  }
}
