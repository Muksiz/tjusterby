// Columns of light on the water at night under the lamps and windows by the shore. All of them are one instanced mesh:
// quads lying on the water, each fixed in the world (they don't follow the camera) from its light's place out over the
// water, broken into bars by the ripples, and cut off at the shore by the water's depth map (water.js).
import * as THREE from 'three/webgpu'
import {
  uniform, renderGroup, float, vec2, vec3, pow, saturate, smoothstep, abs, texture, uv, attribute,
  cameraPosition, positionWorld, length,
} from 'three/tsl'
import { lit } from './unseen.js'

// Where the water starts from (x, z) going (dx, dz), looked for every 2 units out to reach: { x, z, d }, or null
export function waterEdge(water, x, z, dx, dz, reach) {
  for (let d = 2; d <= reach; d += 2) if (water(x + dx * d, z + dz * d)) return { x: x + dx * (d - 1), z: z + dz * (d - 1), d }
  return null
}

// The houses' streaks: for each house with water within `reach` of it, one from the nearest water's edge straight on
// out, away from the house, at most one to a cell of `cell` units. water(x, z), waterY(x, z): the board's. Returns
// [{ x, y, z, dx, dz, color, w, len }]: y the water's level, (dx, dz) the way the streak runs
export function shoreLights(houses, { water, waterY, reach = 16, cell = 6 }) {
  const out = [], taken = new Set()
  for (const o of houses) {
    // (some windows are dark)
    if (((Math.floor(o.x * 7.3 + o.z * 3.1) % 10) + 10) % 10 < 3) continue
    let best = null
    for (let k = 0; k < 8 && (!best || best.d > 2); k++) {
      const dx = Math.cos(k * Math.PI / 4), dz = Math.sin(k * Math.PI / 4)
      const e = waterEdge(water, o.x, o.z, dx, dz, best ? best.d - 2 : reach)
      if (e) best = { ...e, dx, dz }
    }
    if (!best) continue
    const key = `${Math.floor(best.x / cell)},${Math.floor(best.z / cell)}`
    if (taken.has(key)) continue
    taken.add(key)
    out.push({ x: best.x, y: waterY(best.x + best.dx, best.z + best.dz), z: best.z, dx: best.dx, dz: best.dz, color: 0xffb45a, w: 1.5, len: 13 })
  }
  return out
}

// A ship's lamps along her middle: the bridge aft, the deck and the bow. hull: voyage.js HULL. Returns
// [{ at (along the ship, from her middle, +x forward), color }]
export const shipLights = hull => [
  { at: 6 - hull.AFT, color: 0xfff0d0 }, { at: 0, color: 0xffd27a }, { at: hull.FORE - 3, color: 0xff3a2a },
]

// lights: [{ x, y, z, dx, dz, color, w, len }] (w, len: the streak's half width and length). depth: { tex, frame: { x0, z0, w, d },
// nx, nz } the water's depth map; ripples: the water's normal map. Returns { mesh, set(i, light) (a light moved or put
// out: light null), update(night, winter, clock) }
export function buildWaterLights(lights, { depth, ripples }) {
  const n = lights.length
  const geo = new THREE.InstancedBufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1], 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  geo.setIndex([0, 2, 1, 0, 3, 2])
  const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3) // x, the water's level, z
  const size = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4) // half width, length, the way it runs
  const tint = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3)
  geo.setAttribute('lightAt', at); geo.setAttribute('lightSize', size); geo.setAttribute('lightTint', tint)
  geo.instanceCount = n
  const c = new THREE.Color()
  const set = (i, l) => {
    if (l) {
      at.setXYZ(i, l.x, l.y, l.z); size.setXYZW(i, l.w, l.len, l.dx, l.dz); c.set(l.color)
      tint.setXYZ(i, c.r, c.g, c.b)
    } else { size.setXYZW(i, 0, 0, 0, 0); tint.setXYZ(i, 0, 0, 0) }
    at.needsUpdate = size.needsUpdate = tint.needsUpdate = true
  }
  lights.forEach((l, i) => set(i, l))

  const strength = uniform(0).setGroup(renderGroup), clock = uniform(0).setGroup(renderGroup)
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })
  const a = attribute('lightAt', 'vec3'), s = attribute('lightSize', 'vec4')
  const dir = s.zw, side = vec2(s.w.negate(), s.z)
  const along = uv().y.mul(s.y), lateral = uv().x.sub(.5).mul(s.x).mul(2.8)
  const p = a.xz.add(dir.mul(along)).add(side.mul(lateral))
  m.positionNode = vec3(p.x, a.y.add(.08), p.y)

  const w = positionWorld.xz
  // ripples stretched across the streak, drifting along it: bars of light, as on real water
  const r1 = texture(ripples, vec2(lateral.mul(.04), along.mul(.11).sub(clock.mul(.05))))
  const r2 = texture(ripples, vec2(lateral.mul(.07), along.mul(.19).add(clock.mul(.035))))
  // (the wobble and the falloff both fit inside the quad, so its edges never show)
  const across = pow(saturate(float(1).sub(abs(uv().x.sub(.5).mul(2).add(r1.r.sub(.5).mul(.8))).mul(1.7))), 1.3)
  const ends = smoothstep(0, .12, uv().y).mul(smoothstep(1, .25, uv().y))
  const broken = smoothstep(.38, .62, r2.g.add(r1.g.sub(.5).mul(.5)))
  const { tex, frame, nx, nz } = depth
  const duv = vec2(w.x.sub(frame.x0).div(frame.w).mul(nx - 1).add(.5).div(nx), w.y.sub(frame.z0).div(frame.d).mul(nz - 1).add(.5).div(nz))
  const wetness = smoothstep(.01, .05, texture(tex, duv).r)
  // (fading far off, where the fog takes the rest of the map)
  const near = smoothstep(2600, 900, length(cameraPosition.sub(positionWorld)))
  m.colorNode = attribute('lightTint', 'vec3')
  m.opacityNode = across.mul(ends).mul(broken.mul(.85).add(.15)).mul(wetness).mul(near).mul(strength).mul(lit())

  const mesh = new THREE.Mesh(geo, m)
  mesh.name = 'water lights'
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.userData.dynamic = true
  mesh.raycast = () => {}
  return {
    mesh, set,
    update(night, winter, time) {
      // (none by day, nor on the ice)
      const k = Math.max(0, Math.min(1, (night - .25) / .5)) * Math.max(0, 1 - winter * 1.6)
      strength.value = k * 1.4
      clock.value = time
      mesh.visible = k > .01 && n > 0
    },
  }
}
