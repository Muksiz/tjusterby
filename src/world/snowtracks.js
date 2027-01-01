// Tyre tracks in the snow behind the player's car: a groove for each rear wheel, with a tread and raised rims, on the
// ground, the gravel and the paved roads no plough has cleared. One mesh and one draw call, built on the first tracks;
// a ring of SEGMENTS pieces, the oldest fading out as they are used again. New snow fills them: each piece keeps the
// snow's level when it was pressed and the shader fades it as the level rises, so nothing is stepped piece by piece.
import * as THREE from 'three/webgpu'
import { abs, attribute, float, fract, fwidth, mix, saturate, sign, smoothstep, transformNormalToView, uniform, vec3 } from 'three/tsl'
import { standardMat } from './material.js'
import { snowUniforms, SNOW_LINE } from './winter.js'

export const SEGMENTS = 2400
// a piece's shortest length, and the longest step between two frames that is still one track (units)
export const STEP = .8, GAP = 9
// the snow's rise a second, in track depths: the wind alone, and the heaviest shower on top of it
export const DRIFT = 1 / 900, SHOWER = 1 / 80
const LIFT = .03
// where the rear wheels are (units from the car's middle: back, to the side) and the track's half width, rims included
const WHEELS = { m5: [-1.27, .76, .27], supra: [-1.07, .72, .25], avant: [-1.19, .67, .2], passat: [-1.17, .71, .21], s1000rr: [-.65, 0, .14], van: [-1.35, .756, .2] }

// how much of a track shows at (x, z) on a surface at height y, 0..1. winter: the snow on the ground 0..1;
// roadSnow: the paved roads' (roadsnow.js), null if none
export function trackDepth(surface, x, z, y, winter, roadSnow) {
  if (winter < .25) return 0
  // (as roadSnowify draws it)
  if (surface === 'asphalt') {
    const d = roadSnow ? roadSnow.depthAt(x, z, y) : 0
    return Math.min(1, Math.max(0, (d - .16) / .44))
  }
  return y > SNOW_LINE[1] ? 1 : 0
}

export function createSnowTracks(scene) {
  const N = SEGMENTS * 4
  const geo = new THREE.BufferGeometry()
  const buffer = size => new THREE.BufferAttribute(new Float32Array(N * size), size).setUsage(THREE.DynamicDrawUsage)
  // track: across (-1..1), along (units), the snow's level when pressed, the piece's number; rim: the way to its
  // right (x, z) and how deep it is
  const position = buffer(3), track = buffer(4), rim = buffer(3), attrs = [position, track, rim]
  geo.setAttribute('position', position)
  geo.setAttribute('track', track)
  geo.setAttribute('rim', rim)
  const index = new Uint16Array(SEGMENTS * 6)
  for (let i = 0; i < SEGMENTS; i++) index.set([0, 1, 2, 2, 1, 3].map(k => i * 4 + k), i * 6)
  geo.setIndex(new THREE.BufferAttribute(index, 1))
  geo.setDrawRange(0, 0)

  const uLevel = uniform(0), uHead = uniform(0)
  const mat = standardMat({ roughness: .9, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
  mat.userData.noSnow = true
  const tr = attribute('track', 'vec4'), rm = attribute('rim', 'vec3'), across = abs(tr.x)
  // the tread: slanted bars, gone before they would shimmer far off
  const bars = tr.y.mul(4.5).add(across.mul(.8))
  const tread = smoothstep(.2, .34, abs(fract(bars).sub(.5))).mul(saturate(float(1).sub(fwidth(bars).mul(2)))).mul(float(1).sub(smoothstep(.42, .52, across)))
  // the groove's wall leans in to the middle, the rim's outside away from it
  const wall = smoothstep(.45, .56, across).mul(float(1).sub(smoothstep(.62, .72, across)))
  const bank = smoothstep(.7, .8, across).mul(float(1).sub(smoothstep(.92, 1, across)))
  const lean = sign(tr.x).mul(bank.mul(.55).sub(wall.mul(.95)))
  mat.normalNode = transformNormalToView(vec3(rm.x.mul(lean), 1, rm.y.mul(lean)).normalize())
  const packed = vec3(.47, .54, .64).mul(float(1).sub(tread.mul(.16)))
  mat.colorNode = mix(packed, vec3(.84, .87, .91), smoothstep(.52, .74, across))
  const age = uHead.sub(tr.w).div(SEGMENTS)
  mat.opacityNode = float(1).sub(smoothstep(.8, 1, across)).mul(.82).mul(rm.z)
    .mul(saturate(float(1).sub(uLevel.sub(tr.z))))
    .mul(float(1).sub(smoothstep(.85, .98, age)))
    .mul(snowUniforms.uSnow)

  const mesh = new THREE.Mesh(geo, mat)
  mesh.name = 'snowTracks'
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.userData.dynamic = true
  mesh.raycast = () => {}
  scene.add(mesh)

  let head = 0, level = 0
  // each rear wheel's last point, the edge there (its way right) and how deep
  const wheels = [-1, 1].map(side => ({ side, has: false, edge: false, x: 0, y: 0, z: 0, rx: 0, rz: 0, k: 0, along: 0 }))
  const contact = { surface: 'ground' }

  function vertex(v, w, half, across) {
    position.setXYZ(v, w.x + w.rx * half * across, w.y + LIFT, w.z + w.rz * half * across)
    track.setXYZW(v, across, w.along, level, head)
    rim.setXYZ(v, w.rx, w.rz, w.k)
  }
  function lift() { for (const w of wheels) w.has = w.edge = false }

  return {
    mesh, lift,
    get count() { return Math.min(head, SEGMENTS) },
    get level() { return level },
    // the car's wheels on the snow now. Returns how many pieces were laid
    record(car, surface, winter, roadSnow = null) {
      if (!car || car.crashed || winter < .25) { lift(); return 0 }
      const [back, out, half] = WHEELS[car.kind] ?? WHEELS.m5
      const fx = Math.cos(car.h), fz = -Math.sin(car.h)
      let laid = 0
      for (const w of wheels) {
        if (!out && w.side > 0) { w.has = w.edge = false; continue }
        const x = car.x + fx * back - fz * out * w.side, z = car.z + fz * back + fx * out * w.side
        const d = w.has ? Math.hypot(x - w.x, z - w.z) : 0
        if (w.has && d < STEP) continue
        const y = surface.wheel(x, z, car.y + 1, contact), k = trackDepth(contact.surface, x, z, y, winter, roadSnow)
        if (!w.has || d > GAP || (k <= 0 && w.k <= 0)) {
          w.x = x; w.y = y; w.z = z; w.k = k; w.has = true; w.edge = false
          continue
        }
        const rx = -(z - w.z) / d, rz = (x - w.x) / d, v = head % SEGMENTS * 4
        // (the piece starts on the edge the last one ended on, so the bends have no gaps; a car turning back on its
        // own track starts a new edge)
        if (!w.edge || w.rx * rx + w.rz * rz < .3) { w.rx = rx; w.rz = rz }
        vertex(v, w, half, -1); vertex(v + 1, w, half, 1)
        w.x = x; w.y = y; w.z = z; w.rx = rx; w.rz = rz; w.k = k; w.along = (w.along + d) % 1024; w.edge = true
        vertex(v + 2, w, half, -1); vertex(v + 3, w, half, 1)
        // (the wrap must not draw the tread backwards over a kilometre)
        if (w.along < d) for (const i of [v, v + 1]) track.setY(i, w.along - d)
        for (const a of attrs) { a.addUpdateRange(v * a.itemSize, 4 * a.itemSize); a.needsUpdate = true }
        head++; laid++
      }
      if (laid) {
        uHead.value = head
        geo.setDrawRange(0, Math.min(head, SEGMENTS) * 6)
        mesh.visible = true
      }
      return laid
    },
    // the snow that falls into them (fall: 0..1); all gone with the winter
    update(dt, winter, fall) {
      if (!head) return
      if (winter <= .001) { this.clear(); return }
      level += dt * (DRIFT + SHOWER * fall)
      uLevel.value = level
    },
    show(v) { mesh.visible = v && head > 0 },
    clear() {
      lift()
      head = level = uHead.value = uLevel.value = 0
      geo.setDrawRange(0, 0)
      mesh.visible = false
    },
  }
}
