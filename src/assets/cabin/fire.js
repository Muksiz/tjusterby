// What burns, smokes and drifts in the cabin: every flame (the fires' and the candles') in one draw call, the smoke from
// the chimneys, the steam off the kettle, the dust in the sunbeams. Moved by the GPU alone.
import { Fn, attribute, cameraPosition, cameraWorldMatrix, float, fract, mix, mx_noise_float, positionGeometry, renderGroup, sin, smoothstep, uniform, uv, vec3 } from 'three/tsl'
import * as THREE from 'three/webgpu'
import { rng } from '../../world/geo.js'

const U = v => uniform(v).setGroup(renderGroup)
// n quads, each with four numbers (and four more) of its own
function quads(list, more) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry()
  g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv)
  g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(list.flat()), 4)); g.setAttribute('also', new THREE.InstancedBufferAttribute(new Float32Array(more.flat()), 4))
  g.instanceCount = list.length
  return g
}
const sheet = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.frustumCulled = false; m.castShadow = false; m.matrixAutoUpdate = false; return m }
const drawn = more => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, ...more })

// flames: [x, y, z, w, h]: its foot, how wide and how high
export function buildFlames(flames, time) {
  const geo = quads(flames.map(([x, y, z, w]) => [x, y, z, w]), flames.map(([, , , , h], i) => [h, i * 1.37 % 9, 0, 0])), mat = drawn({ blending: THREE.AdditiveBlending })
  const at = attribute('at', 'vec4'), also = attribute('also', 'vec4'), t = time.add(also.y.mul(7))
  // turned to the eye about its own foot
  mat.positionNode = Fn(() => {
    const to = cameraPosition.xz.sub(at.xz).normalize(), side = vec3(to.y, 0, to.x.negate()), k = positionGeometry.y.add(.5), sway = sin(t.mul(3.1)).mul(.12).add(sin(t.mul(7.3)).mul(.06)).mul(k.mul(k))
    return at.xyz.add(side.mul(positionGeometry.x.mul(1.5).add(sway).mul(at.w))).add(vec3(0, k.mul(also.x).mul(sin(t.mul(9.1)).mul(.07).add(1)), 0))
  })()
  const p = uv(), big = smoothstep(.05, .2, at.w), n = mx_noise_float(vec3(p.x.mul(3), p.y.mul(2.2).sub(t.mul(1.9)), also.y.mul(3))).mul(big.mul(.34).add(.03)).mul(p.y.add(.15))
  const x = p.x.sub(.5).add(n).abs().mul(2), wide = p.y.mul(4).min(1).sqrt().mul(p.y.oneMinus().max(0).pow(.72)).mul(.62), body = smoothstep(wide, wide.mul(.25), x)
  const hot = smoothstep(.95, .1, p.y.add(x.mul(.7)))
  mat.colorNode = mix(vec3(1, .2, .025), vec3(1, .74, .3), hot).mul(body).mul(smoothstep(0, .16, p.x)).mul(smoothstep(1, .84, p.x)).mul(smoothstep(1, .8, p.y)).mul(mix(1.9, 1.5, big))
  return sheet(geo, mat, 'flames')
}
// smoke and steam: sources [x, y, z, how wide it grows, how high, opacity]; a dozen puffs each
export function buildSmoke(sources, time) {
  const list = [], more = [], N = 11
  sources.forEach(([x, y, z, w, h, k], s) => { for (let i = 0; i < N; i++) { list.push([x, y, z, i / N + s * .37]); more.push([w, h, k, s * 5 + i * 1.7]) } })
  const mat = drawn({ side: THREE.FrontSide }), at = attribute('at', 'vec4'), also = attribute('also', 'vec4'), light = U(new THREE.Color(.7, .7, .7)), age = fract(time.mul(.09).mul(also.y.pow(-.35)).add(at.w))
  const size = also.x.mul(age.mul(.85).add(.15)), right = cameraWorldMatrix[0].xyz, up = cameraWorldMatrix[1].xyz
  mat.positionNode = at.xyz.add(vec3(age.mul(age).mul(also.y).mul(.42).add(sin(age.mul(6).add(also.w)).mul(also.x).mul(.22)), age.mul(also.y), sin(age.mul(5).add(also.w.mul(2))).mul(also.x).mul(.2))).add(right.mul(positionGeometry.x.mul(size))).add(up.mul(positionGeometry.y.mul(size)))
  const p = uv().sub(.5), n = mx_noise_float(vec3(p.mul(4), also.w.add(time.mul(.15)))).mul(.18)
  mat.colorNode = light
  mat.opacityNode = smoothstep(.5, .05, p.length().add(n)).mul(also.z).mul(smoothstep(0, .12, age)).mul(age.oneMinus())
  return Object.assign(sheet(quads(list, more), mat, 'smoke'), { light: light.value })
}
// dust in the air of the rooms, seen where the sun comes in: boxes [x0, x1, y0, y1, z0, z1]
export function buildDust(boxes, time) {
  const r = rng(77), list = [], more = []
  for (const [x0, x1, y0, y1, z0, z1] of boxes) for (let i = 0; i < 90; i++) { list.push([r.range(x0, x1), r.range(y0, y1), r.range(z0, z1), r() * 9]); more.push([r.range(.0012, .003), r.range(.3, 1), 0, 0]) }
  const mat = drawn({ blending: THREE.AdditiveBlending }), at = attribute('at', 'vec4'), also = attribute('also', 'vec4'), light = U(new THREE.Color(1, .8, .5)), t = time.mul(.12).add(at.w.mul(5))
  mat.positionNode = at.xyz.add(vec3(sin(t).mul(.16), sin(t.mul(.7).add(at.w)).mul(.12), sin(t.mul(.83).add(2)).mul(.16))).add(cameraWorldMatrix[0].xyz.mul(positionGeometry.x.mul(also.x).mul(2))).add(cameraWorldMatrix[1].xyz.mul(positionGeometry.y.mul(also.x).mul(2)))
  mat.colorNode = vec3(light).mul(smoothstep(.5, .1, uv().sub(.5).length())).mul(also.y).mul(sin(t.mul(3)).mul(.4).add(.6)).mul(float(.55))
  return Object.assign(sheet(quads(list, more), mat, 'dust'), { light: light.value })
}
