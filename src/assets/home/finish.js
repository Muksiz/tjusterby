import * as THREE from 'three/webgpu'
import { texture, attribute, cameraWorldMatrix, float, fract, positionGeometry, sin, uv, mix, diffuseColor, normalWorldGeometry, positionWorld, renderGroup, smoothstep, uniform, vec3 } from 'three/tsl'
import { part, cyl } from '../../world/kit.js'
import { HOME_LAYOUT } from '../../world/homeplan.js'
import { rng } from '../../world/geo.js'
import { shelterHeight } from '../../world/homeclimate.js'

// Cylinders in the modelling kit start at the origin. Aim their local Y along the span.
export function spanPart(a, b, radius, color) {
  const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a))
  const g = cyl(radius, radius, v.length(), 6)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()))
  return part(g.translate(...a), color)
}

// Screen out the rooms beneath the roof and the open garage. Snow settles on the upper
// faces of the standing seams, garden furniture, rails and branches, leaving the glass clear.
export function outdoorFinish(material, house = false) {
  const snow = uniform(0).setGroup(renderGroup), wet = uniform(0).setGroup(renderGroup)
  const p = positionWorld
  const { house: roof, garage, greenhouse } = HOME_LAYOUT
  const outside = b => p.x.lessThan(b.x0).or(p.x.greaterThan(b.x1)).or(p.z.lessThan(b.z0)).or(p.z.greaterThan(b.z1))
  const exposed = house
    ? p.z.abs().greaterThan(roof.z1 + .46).or(p.y.add(p.x.abs().mul((roof.ridgeY - roof.kneeY) / roof.x1)).greaterThan(roof.ridgeY - .02))
    : outside(garage).or(p.y.greaterThan(garage.h - .01)).and(outside(greenhouse))
  const top = smoothstep(.34, .78, normalWorldGeometry.y).mul(exposed.select(1, 0))
  material.fx.snow = {
    key: house ? 'homeRoof' : 'homeYard',
    apply() {
      diffuseColor.rgb.mulAssign(wet.mul(top).mul(-.32).add(1))
      diffuseColor.rgb.assign(mix(diffuseColor.rgb, vec3(.8, .87, .95), top.mul(snow)))
    },
  }
  material.roughnessNode = wet.mul(top).mul(-.47).add(material.surfaceRough ?? material.roughness).max(.05)
  return climate => {
    snow.value = climate.winter
    wet.value = climate.wet * (1 - climate.winter)
  }
}

// One batch of short rain streaks or drifting snow crystals. Each column has a
// fixed roof clearance so the weather stays outside even when viewed from bed.
export function buildShowers() {
  const count = 3200, random = rng(420)
  const columns = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4)
  for (let i = 0; i < count; i++) {
    const x = random.range(-19, 19), z = random.range(-26, 16)
    columns.setXYZW(i, x, shelterHeight(x, z), z, random.range(0, 1))
  }
  const geo = new THREE.InstancedBufferGeometry()
  const shape = new THREE.PlaneGeometry()
  geo.index = shape.index
  geo.attributes = shape.attributes
  geo.setAttribute('column', columns)
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })
  mat.forceSinglePass = true
  const mesh = new THREE.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.visible = false
  // Only time, type and instance count change per frame. The GPU drifts and
  // billboards the flakes, and tapers the rain trails towards their upper ends.
  const time = uniform(0).setGroup(renderGroup), snowK = uniform(0).setGroup(renderGroup)
  const p = attribute('column', 'vec4'), height = float(12).sub(p.y)
  const age = fract(time.mul(p.w.mul(.4).add(.8)).div(height).add(p.w))
  const sway = sin(time.add(p.w.mul(500))).mul(.055).mul(snowK)
  const right = cameraWorldMatrix[0].xyz
  const up = mix(vec3(-.08, 1, .035), cameraWorldMatrix[1].xyz, snowK)
  mat.positionNode = p.xyz.add(vec3(sway, age.oneMinus().mul(height), 0))
    .add(right.mul(positionGeometry.x.mul(mix(.014, .048, snowK))))
    .add(up.mul(uv().y.mul(mix(.24, .048, snowK))))
  const round = smoothstep(.24, .5, uv().sub(.5).length()).oneMinus()
  mat.opacityNode = mix(uv().y.oneMinus().mul(.64), round.mul(.86), snowK)
  function update(clock, { snow, rain, night }) {
    const flakes = snow > rain
    geo.instanceCount = Math.round(count * Math.max(snow, rain))
    mesh.visible = geo.instanceCount > 0
    if (!mesh.visible) return
    mat.color.setHex(flakes ? 0xf6fbff : 0xb7d8f6).multiplyScalar(1 - night * .69)
    time.value = clock * (flakes ? 1.15 : 12)
    snowK.value = +flakes
  }
  return { mesh, update }
}

// Soft contact beneath furniture even on the low setting with shadow maps off.
// All ellipses share one draw, with opacity fading to zero at their edges.
export function contactShadows(spots) {
  const vertices = [], colors = []
  for (const [x, y, z, w, d, opacity] of spots) {
    for (let i = 0; i < 20; i++) {
      vertices.push(x, y, z)
      colors.push(0, 0, 0, opacity)
      for (let j = i + 1; j >= i; j--) {
        const a = j * Math.PI / 10
        vertices.push(x + Math.cos(a) * w, y, z + Math.sin(a) * d)
        colors.push(0, 0, 0, 0)
      }
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4))
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }))
}

// A small repeating relief map for water beads. Generate it once for all exterior glass.
// A brighter crescent along the edge gives each bead a small highlight.
export function rainGlass(mesh) {
  const { position, normal } = mesh.geometry.attributes
  const coords = new THREE.BufferAttribute(new Float32Array(position.count * 2), 2)
  for (let i = 0; i < position.count; i++) {
    const horizontal = Math.abs(normal.getZ(i)) > .5 ? position.getX(i) : position.getZ(i)
    coords.setXY(i, horizontal, position.getY(i))
  }
  mesh.geometry.setAttribute('uv', coords)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d'), random = rng(991)
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 460; i++) {
    const x = random.range(4, 252), y = random.range(5, 251), r = .55 + random.range(0, 1) ** 4 * 2.4
    ctx.fillStyle = '#acacac'
    ctx.beginPath()
    ctx.ellipse(x, y, r, r * 1.45, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.fillRect(x - r * .6, y - r, r, r * .65)
  }
  const beads = new THREE.CanvasTexture(canvas)
  beads.wrapS = beads.wrapT = THREE.RepeatWrapping
  const wet = uniform(0).setGroup(renderGroup)
  const relief = texture(beads).r.mul(wet)
  mesh.material.opacityNode = relief.mul(.64).add(.105).add(wet.mul(.04))
  mesh.material.roughnessNode = relief.mul(.26).add(.055)
  mesh.material.depthWrite = false
  mesh.material.forceSinglePass = true
  return {
    update(climate) { wet.value = climate.wet },
    dispose() { beads.dispose() },
  }
}
