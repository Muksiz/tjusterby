// The trees of the film (land.js plants the first ones), and the forest reclaiming the yard in decay.js. One instanced crown per tree, in staggered generations.
import * as T from 'three'
import { group, piece } from '../arkivet-lib/model.js'
import { random } from '../arkivet-lib/print.js'
import { ease } from '../arkivet-lib/reel.js'
import { height, YARD } from './land.js'

export function spruceCrown(rnd, tiers = 17, spokes = 9) {
  const pos = [], colors = []
  function triangle(a, b, c, k) {
    pos.push(...a, ...b, ...c)
    for (const v of [k, k * .74, k * .83]) colors.push(v, v, v)
  }
  for (let j = 0; j < tiers; j++) {
    const y = .18 + .816 * j / tiers, r = (.024 + (1 - y) * .19) * (.8 + rnd() * .28)
    for (let i = 0; i < spokes; i++) {
      const a = i * Math.PI * 2 / spokes + j * 2.4
      const at = (da, d, h) => [Math.cos(a + da * 9 / spokes) * r * d, y + h, Math.sin(a + da * 9 / spokes) * r * d]
      const tip = at(0, .9 + rnd() * .34, -.035 - rnd() * .04 - (17 - tiers) * .003)
      const peak = [0, y + 1.5 / tiers, 0], middle = at(0, .64, .006)
      for (const side of [-1, 1]) {
        const edge = at(side * .48, .85, -.05)
        const left = side < 0 ? edge : middle, right = side < 0 ? middle : edge
        triangle(peak, right, left, .58 + y * .5)
        triangle(left, right, tip, .7 + y * .6)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

// A birch has a pale forked stem with sprays of hanging leaves. Use a single geometry for each grove.
export function birchCrown(rnd, sprays = 52, leaf = 8) {
  const pos = []
  const big = .055 * Math.sqrt(52 / sprays) * .92
  for (let j = 0; j < sprays; j++) {
    const a = j * 2.4, y = .4 + rnd() * .61, r = (.055 + rnd() * .13) * Math.sin((y - .26) * 3.97)
    const x = Math.cos(a) * r, z = Math.sin(a) * r
    for (let k = 0; k < leaf; k++) {
      const t = k * 2 * Math.PI / leaf, u = t + 2 * Math.PI / leaf
      const ax = x + big * Math.cos(t), az = z + big * Math.sin(t)
      const bx = x + big * Math.cos(u), bz = z + big * Math.sin(u)
      pos.push(x, y + .064, z, ax, y, az, bx, y, bz, ax, y, az, x, y - .09 - rnd() * .07, z, bx, y, bz)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.computeVertexNormals()
  return geo
}

// Keep each sapling rooted. fall: the film time a tree is felled (none: never). Its crown fills out as it gains height, without compressing the whole forest.
export function grove(parent, shape, locations, deciduous) {
  const material = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .95, vertexColors: !!shape.attributes.color })
  const trees = new T.InstancedMesh(shape, material, locations.length)
  const trunks = new T.InstancedMesh(new T.CylinderGeometry(.005, .012, 1, 6), new T.MeshStandardMaterial(), locations.length)
  const pose = new T.Object3D()
  const color = new T.Color(), gold = new T.Color(0xff9232), bare = new T.Color(0x9c7f92)
  parent.add(trees, trunks)
  trees.userData.own = trunks.userData.own = true
  let settled = false
  trees.frustumCulled = trunks.frustumCulled = false
  locations.forEach(({ tint }, i) => {
    trees.setColorAt(i, color.set(tint))
    trunks.setColorAt(i, color.set(deciduous ? 0xbab5a4 : 0x513524))
  })
  return (age, winter, autumn, t = 0) => {
    const leaf = deciduous ? .96 - winter * .6 : 1
    material.color.set(0xffffff)
    if (deciduous) material.color.lerp(gold, autumn).lerp(bare, winter * .8)
    material.emissive.setScalar(winter * (deciduous ? .13 : .15))
    // (trees that neither grow nor fall just now stay as they were placed)
    const still = !deciduous && locations.every(o => o.start < 0 && !(o.fall < 900))
    if (still && settled) return
    settled = still
    locations.forEach(({ x, y = 0, z, h, start, yaw, width, fall = 999, bend = 0 }, i) => {
      const growth = start < 0 ? 1 : ease((age - start) / .56), down = (t - fall) / .55
      const height = down > 1.5 ? .001 : h * growth * (1 - ease(down - .5)) + .001, tip = bend
        ? bend * (ease((t + .09) / .31) + .25 * Math.sin(12 * Math.max(0, t)) * Math.exp(-3 * Math.max(0, t)))
        : 1.5 * ease(down) ** 1.5
      const r = width * height * leaf
      pose.position.set(x, y, z)
      pose.rotation.set(0, yaw, tip)
      pose.scale.set(r, height, r)
      pose.updateMatrix()
      trees.setMatrixAt(i, pose.matrix)
      pose.position.set(x - Math.sin(tip) * Math.cos(yaw) * height * .37, y + Math.cos(tip) * height * .37, z + Math.sin(tip) * Math.sin(yaw) * height * .37)
      pose.scale.set(height, height * .78, height)
      pose.updateMatrix()
      trunks.setMatrixAt(i, pose.matrix)
    })
    trees.instanceMatrix.needsUpdate = trunks.instanceMatrix.needsUpdate = true
  }
}

export function forest(g, tanks) {
  const rnd = random(228)
  const birches = [], firs = []
  const plant = (x, z, h, start) => {
    const pale = rnd() + .21 * Math.sin(x * .2 + z * .07) < .33
    const colors = pale ? [0x749e38, 0x507d31, 0x668d37, 0x44813c] : [0x214932, 0x284f32, 0x356042, 0x193e2f]
    const tint = colors[Math.floor(4 * rnd())]
    const trees = pale ? birches : firs
    const y = height(x + YARD.x, z + YARD.z) - YARD.y
    trees.push({ x, y, z, h, start, tint, yaw: rnd() * 6.28, width: .68 + .52 * rnd() })
  }
  for (let j = 0; j < 920; j++) {
    const x = rnd() * 154 - 70, z = rnd() * 105 - 85
    if ((Math.abs(x) < 8 && Math.abs(z) < 6) || (x < -6 && Math.abs(z - 9) < 4) ||
      (Math.abs(x - 48) < 10 && Math.abs(z - 2) < 8) || (Math.abs(x - 24) < 6.5 && z > 0 && z < 12) ||
      tanks.some(t => Math.hypot(x - t.x, z - t.z) < t.r + 1)) continue
    // Clear the path along the fallen shell, the tank stairs and the sight line into the pump house.
    const low = (z > 6 && x < 8) || (z < -25 && z > -41) || (z > -24 && Math.abs(x + .86 * z) < 9)
    const h = (low ? 2 + rnd() * 5 : 6 + rnd() * 14) * (z < -59 ? 1.16 : 1)
    plant(x, z, h, .065 + rnd() * .48)
  }
  // Scrub either side of the fence, with the old maintenance corridor left open.
  for (let i = 0; i < 430; i++) {
    const x = rnd() * 196 - 95, z = 22 + rnd() * 31
    if (z > 27 && z < 40) continue
    const h = x < -55 || x > 12 ? 5 + rnd() * 13 : 1 + rnd() * 5
    plant(x, z, h, rnd() * .6)
  }
  for (let i = 0; i < 190; i++) plant(-65 + rnd() * 153, -62 + rnd() * 3, 5 + rnd() * 11, rnd() * .48)
  // The near-side pipes flatten saplings as they shear off. Taller trees farther out stay clear.
  for (const tree of [...firs, ...birches]) {
    if (tree.x < -49 || tree.x > -4 || tree.z < 13 || tree.z > 15.5) continue
    tree.bend = .86 * ease((15.5 - tree.z) / 2.5)
    tree.yaw = Math.PI / 2 + .28 * Math.sin(tree.x)
  }
  const evergreen = grove(g, spruceCrown(rnd), firs, false)
  const leaves = grove(g, birchCrown(rnd), birches, true)
  const undergrowth = group(g)
  const blade = new T.ConeGeometry(.42, 1, 5)
  for (let i = 0; i < 4200; i++) {
    const x = rnd() * 163 - 73, z = rnd() * 96 - 64
    if (Math.abs(x - 48) < 9 && Math.abs(z - 2) < 7 || Math.abs(x - 24) < 5.4 && Math.abs(z - 5.4) < 4) continue
    const h = .32 + rnd() ** 2 * 1.42
    for (const side of [-1, 0, 1]) {
      const stem = piece(undergrowth, blade, [0x416331, 0x799040, 0x506f25][i % 3],
        x + .28 * side, h * .38, z + side * .11, .59, h, .55)
      stem.rotation.z = -.59 * side
    }
  }
  // Ivy follows seams around the tank shell. Build in tiers so it climbs from the ground rather than sliding up.
  const ivy = Array.from({ length: 10 }, () => group(g))
  const tuft = new T.DodecahedronGeometry(.5)
  for (const { x, z, r, h } of tanks) {
    for (let j = 0; j < 42; j++) {
      const a = rnd() * 6.28, high = h * (.13 + .78 * rnd() ** 2)
      for (let y = .15; y < high; y += .22) {
        const angle = a + .04 * Math.sin(y * 1.9) + rnd() * .064
        const w = rnd() * .55 + .3
        piece(ivy[Math.floor(y / h * 10)], tuft, j % 3 ? 0x29461c : 0x55722a,
          x + Math.cos(angle) * (r + .08), y, z + Math.sin(angle) * (r + .08), w, .46, w)
      }
    }
  }
  // Fireweed and pale seed heads follow the broken asphalt at the edge of the road.
  const flowers = group(g)
  const flower = new T.OctahedronGeometry(.5)
  for (let j = 0; j < 130; j++) {
    const x = rnd() * 116 - 61, z = j % 3 ? 15 + rnd() * 6 : rnd() * 35 - 30
    for (let i = 0; i < 10; i++) {
      const px = x + rnd() * 1.8, pz = z + rnd(), h = .46 + rnd() * .91
      piece(flowers, blade, 0x637b32, px, h * .46, pz, .22, h, .21)
      piece(flowers, flower, j % 4 ? 0xc0778c : 0xe7d59e, px, h, pz, .12, .38, .12)
    }
  }
  // The downed column accumulates moss and a row of seedlings along the upper seam.
  const colonists = group(g)
  for (let i = 0; i < 155; i++) {
    const x = -49 + rnd() * 41.7, dz = Math.sin(i * 1.7) * .96
    const y = 1.75 + Math.sqrt(2.3 ** 2 - dz ** 2)
    piece(colonists, tuft, i % 4 ? 0x3e5a29 : 0x789036, x, y, 9 + dz, .36 + rnd() * .72, .24, .69)
    if (i % 5 === 0) piece(colonists, blade, 0x567c2d, x, y + .24, 9 + dz, .42, .79, .37)
  }
  return (age, winter, autumn, after) => {
    colonists.visible = after > 0
    colonists.scale.y = .001 + ease(after / 5.3)
    evergreen(age, winter, autumn, after)
    leaves(age, winter, autumn, after)
    flowers.scale.y = .001 + ease((age - .2) / .4) * (1 - winter * .95)
    undergrowth.visible = flowers.visible = age > .03
    undergrowth.scale.y = .001 + ease((age - .02) / .47) * (1 - winter * .85)
    ivy.forEach((layer, i) => {
      const growth = ease((age - .23 - i * .06) / .19)
      layer.visible = growth > .01
      layer.scale.y = .01 + .99 * growth
    })
  }
}
