// Box Schakt's aggregate yard for reel.js. The game's linkage carries the load through a six-beat swing.
import { excavatorLoader } from '../../../src/assets/vehicles/excavator.js'
import { forFilm } from '../../trailer/art/gameModel.js'
import { T, PI, V, node, slab, rod, drum, form, type, instances, mist, lit, finish, light, shot, sin, cos, mix } from '../../trailer/art/workshop.js'
import { spruceGeometry, conifer } from '../../trailer/art/trees.js'
import { buildDumper } from './scenes_road.js'
import { setupCinema, gravelMat, concreteMat, corrugatedMat } from './setkit.js'
import { contact } from './shadow.js'

const iron = finish(0x394751, .48, .63), zinc = finish(0x97a4aa, .4, .72)
const yellow = finish(0xf4a11e, .46, .22)
export function mill(p) {
  const panel = corrugatedMat({ color: 0x316370, rx: 5, ry: 2 })
  // Crusher house on stilts with a discharge hopper, inspection gallery and safety rail.
  for (const x of [-2, 2]) for (const z of [-2, 2]) {
    slab(p, iron, x, 4, z, .24, 8, .24)
    rod(p, zinc, .07, [x, .3, z], [-x, 6, z])
    rod(p, iron, .08, [x, .3, z], [x, 6, -z])
  }
  form(p, new T.CylinderGeometry(3, .7, 3.8, 4), iron, 0, 4.5, 0).rotation.y = PI / 4
  slab(p, panel, 0, 8.6, 0, 5, 4.6, 5)
  slab(p, iron, 0, 11, 0, 5.6, .24, 5.6)
  slab(p, zinc, 0, 6.4, 0, 6.8, .23, 6.8)
  type(p, 'BOX SCHAKT', 4.65, 1.26, 0, 8.65, 2.52, '#162534', '#fbbb37')
  for (let k = -3; k <= 3; k++) {
    slab(p, lit(0xffda86, 1.45), k * .65, 10.1, 2.51, .55, .63, .03)
    for (const s of [-1, 1]) rod(p, yellow, .028, [k, 6.45, s * 3.25], [k, 7.5, s * 3.25])
  }
  for (const s of [-1, 1]) {
    for (const y of [7.05, 7.5]) rod(p, yellow, .035, [-3.25, y, s * 3.25], [3.25, y, s * 3.25])
    const belt = node(p, s * 11.6, 5.4, 0)
    belt.rotation.z = -s * .32
    slab(belt, 0x1e2224, 0, 0, 0, 20, .2, 1.36)
    for (const z of [-.74, .74]) {
      for (const y of [-.95, .15, 1.15]) slab(belt, y > 1 ? yellow : iron, 0, y, z, 20, .085, .085)
      for (let j = -10; j < 10; j++) {
        rod(belt, zinc, .048, [j, j % 2 ? .14 : -.95, z], [j + 1, j % 2 ? -.95 : .14, z])
        if (j % 2 === 0) slab(belt, yellow, j, .62, z, .055, 1.1, .055)
      }
    }
    for (let i = -9; i <= 9; i++) drum(belt, zinc, i, -.21, 0, .13, 1.65, 'z')
    for (const z of [-.72, .72]) slab(p, iron, s * 14, 2, z, .18, 4, .18)
  }
}

export function quarry(scene, ctx) {
  const { random } = ctx
  const sky = setupCinema(scene, ctx, {
    sunAlt: 6, sunDir: [-1, .29, -.48], fogColor: 0xe9b178, fogDensity: .018,
    shadowSpan: 24, envIntensity: .65, keyColor: 0xffc882, keyIntensity: 3.4, rimIntensity: 1.45,
  })
  const stone = gravelMat({ rx: 19, ry: 19, damp: .14 })
  const concrete = concreteMat({ rx: 3, ry: 1 })
  slab(scene, stone, 0, -.16, 0, 130, .3, 130).castShadow = false
  const crusher = node(scene, -15, 0, -6)
  crusher.rotation.y = 1.32
  mill(crusher)
  const rock = new T.DodecahedronGeometry(1)
  const tint = () => new T.Color().setHSL(.07 + .05 * random(), .08 + .2 * random(), .24 + random() * .39)
  for (let i = 0; i < 6; i++) {
    const bay = node(scene, -9, 0, -16 + 6 * i)
    slab(bay, concrete, 0, 1.35, -3, 8, 2.7, .27)
    slab(bay, concrete, -4, 1.5, 0, .3, 3, 6)
    type(bay, ['0–8', '8–16', '16–32'][i % 3], 1.32, .48, 4.02, 2.33, -3, '#222832', '#ffc338').rotation.y = PI / 2
    const pile = form(bay, new T.ConeGeometry(3.35, 3.8, 30), gravelMat({ rx: 3, ry: 1, seed: 70 + i }), .3, 1.82, 0)
    pile.scale.x = 1.45
    instances(bay, rock, 0xffffff, 540, o => {
      const r = Math.sqrt(random()), a = random() * PI * 2
      o.position.set(.3 + r * cos(a) * 4.85, 3.7 * (1 - r), r * sin(a) * 3.2)
      o.scale.setScalar(.04 + .21 * random())
      o.rotation.set(r * 4, a, r)
      return tint()
    })
  }
  instances(scene, spruceGeometry(2), conifer, 190, o => {
    const a = random() * 2 * PI, r = 30 + random() * 22
    o.position.set(r * cos(a), -.4, r * sin(a))
    o.scale.setScalar(8 + 14 * random())
  })
  for (const z of [-9, 9]) {
    drum(scene, zinc, -3, 5, z, .105, 10)
    for (const s of [-1, 1]) {
      slab(scene, iron, -3, 9.85, z + s * .54, .23, .6, 1)
      slab(scene, lit(0xffe6bb, 4), -2.87, 9.85, z + s * .54, .035, .48, .86)
    }
    mist(scene, 0xffcf82, -2.7, 9.85, z, 5, 3, .4)
  }
  const truck = buildDumper(scene)
  truck.position.set(3.2, .015, 5.35)
  // The receiving side of the tipper passes just over the lens.
  type(truck, 'BOX SCHAKT', 2.85, .55, -1.31, 2.03, -1.24, '#172635', '#ffc239').rotation.y = PI
  for (const x of [-4.47, -3.64, -2.83, .21, .94, 1.5])
    slab(truck, zinc, x, 2.03, -1.224, .085, .63, .078)
  for (let i = 0; i < 16; i++) {
    slab(truck, i % 2 ? yellow : zinc, -4.31 + i * .37, 2.402, -1.307, .356, .061, .016)
    drum(truck, iron, -4.31 + i * .37, 1.751, -1.227, .026, .016, 'z')
  }
  const dig = excavatorLoader()
  scene.add(forFilm(dig.g, { shadows: true }))
  contact(scene, 0, .01, 0, 5.4, 3.9)
  const glow = light(scene, 0xffce81, 13, 4, 3.6, 1.2)
  dig.lump.geometry.computeBoundingBox()
  const center = dig.lump.geometry.boundingBox
  const gravel = node(dig.lump.parent, ...center.getCenter(V()).toArray())
  gravel.rotation.z = -150 * PI / 180
  instances(gravel, rock, 0xffffff, 260, o => {
    const r = Math.sqrt(random()), a = random() * PI * 2
    o.position.set(r * cos(a) * .59, .25 * (1 - r), r * sin(a) * .54)
    o.rotation.set(a, a * 2, r)
    o.scale.setScalar(.034 + random() * .092)
    return tint()
  })
  const dust = Array.from({ length: 18 }, () => mist(scene, 0xebbf8d, 0, 0, 0, 1, 1, .2))
  // Record release positions along the moving cutting edge. After release each stone
  // travels independently, including when seeking straight to the last frame.
  const scatter = Array.from({ length: 270 }, () => {
    const release = 4.85 + .75 * random()
    dig.reach(-1.32, 5.3, 3, .3 - 1.18 * T.MathUtils.smoothstep(release, 4.4, 5.8))
    const origin = dig.lip(V())
    origin.x += random() * 1.03 - .25
    return { origin, release, speed: .4 + random(), size: .035 + random() * .065 }
  })
  const spill = instances(scene, rock, 0xffffff, scatter.length, tint)
  spill.frustumCulled = false
  const bit = new T.Object3D(), lip = V()
  return (cam, _id, u, t) => {
    sky.update(cam, t)
    const b = u * 6, rise = T.MathUtils.smoothstep(b, 0, 3), turn = T.MathUtils.smoothstep(b, .8, 4.95)
    const tip = T.MathUtils.smoothstep(b, 4.4, 5.8)
    dig.reach(mix(1.09, -1.32, turn), 5.3, .05 + rise * 2.95, .3 - tip * 1.18)
    dig.lip(lip)
    glow.position.copy(lip).addScalar(.9)
    gravel.scale.setScalar(1 - tip)
    dig.lump.visible = tip < .4
    scatter.forEach(({ origin, release, speed, size }, i) => {
      const dt = (b - release) * .46
      bit.position.copy(origin)
      bit.position.y -= speed * dt + 4.905 * dt * dt
      bit.position.z += dt * speed
      bit.rotation.set(i, dt * 13, dt * 9)
      bit.scale.setScalar(dt < 0 ? 0 : size)
      bit.updateMatrix()
      spill.setMatrixAt(i, bit.matrix)
    })
    spill.instanceMatrix.needsUpdate = true
    dust.forEach((m, i) => {
      const f = (u + i / dust.length) % 1
      m.position.set(2 + sin(i) * 3 - f * 2, .1 + f * 2, -3.8 + cos(i * 3) * 1.8)
      m.scale.setScalar(1.5 + 2.5 * f)
      m.material.opacity = .24 * sin(PI * f)
    })
    shot(cam, [8.6 - 3.45 * turn, .7 + .25 * rise, .12 + .72 * turn],
      [mix(1, lip.x, .9), 2.3 + rise * 2.35 - tip * 1.45, lip.z * .94], 66, -.055 + .11 * turn)
  }
}
