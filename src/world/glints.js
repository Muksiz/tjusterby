// Reflections besides the water's own (watershader.js): the sun's or moon's path on wet roads, house windows catching
// the low sun, and the headlights' and tail lights' streaks on wet asphalt. index.js sets the uniforms every frame.
import * as THREE from 'three/webgpu'
import {
  uniform, renderGroup, float, vec2, vec3, vec4, sin, dot, pow, mix, saturate, smoothstep, fract, floor, abs,
  uv, attribute, positionWorld, cameraPosition, reflect, normalWorld, materialOpacity,
} from 'three/tsl'
import { lit } from './unseen.js'
import { wet } from './seasons.js'
import { waterSun, waterGlow, waterSky } from './watershader.js'

// the low sun on the windows: its colour and strength, black but at dawn and dusk
export const sunFlare = uniform(new THREE.Color(0)).setGroup(renderGroup)

const viewRay = () => positionWorld.sub(cameraPosition).normalize()
// how near a reflected ray points to the disc's side of the sky: sharp across, forgiving in height (a path towards the
// sun on a flat surface, whatever the camera's tilt)
export const sunPath = (ray, across) => pow(saturate(dot(ray.xz.normalize(), waterSun.xz.normalize())), across)
  .mul(pow(float(1).sub(saturate(ray.y.sub(waterSun.y))), 3))

// wet asphalt: the sky's colour at low angles, and a broken path towards the sun or moon
export function wetRoad(outputNode) {
  const p = positionWorld
  const n = vec3(sin(p.x.mul(3.1).add(sin(p.z.mul(1.7)))).mul(.035), 1, sin(p.z.mul(2.7).add(sin(p.x.mul(2.3)))).mul(.035)).normalize()
  const v = viewRay(), ray = reflect(v, n)
  const fr = pow(float(1).sub(saturate(v.y.negate())), 3)
  const rgb = mix(outputNode.rgb, waterSky, fr.mul(wet).mul(.3))
  return vec4(rgb.add(waterGlow.mul(sunPath(ray, 90)).mul(wet).mul(.3)), outputNode.a)
}

// window glass that flares orange where it faces the low sun (it shows with the sun behind the camera or beside it)
export function sunGlass(mat) {
  mat.fx.sunGlass = {
    key: 'sunGlass',
    output(_builder, outputNode) {
      const ray = reflect(viewRay(), normalWorld)
      const align = pow(saturate(dot(ray.xz.normalize(), waterSun.xz.normalize())), 3)
      // (walls only, and not every pane as bright)
      const wall = float(1).sub(smoothstep(.3, .6, abs(normalWorld.y)))
      const cell = floor(positionWorld.mul(.9))
      const pane = fract(sin(dot(cell, vec3(12.99, 78.23, 37.72))).mul(43758.5))
      return vec4(outputNode.rgb.add(sunFlare.mul(align).mul(wall).mul(smoothstep(.15, .8, pane))), outputNode.a)
    },
  }
  return mat
}

// The streaks under a car on a wet road, in its own frame (+x forward): red behind the tail lights, white ahead of the
// headlights. One geometry for an InstancedMesh that shares the car bodies' matrices.
export function carStreaks(front = 2.1, rear = -2.1, half = .62) {
  const pos = [], uvs = [], col = [], index = []
  const quad = (x0, x1, z, w, c) => {
    const at = pos.length / 3
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      pos.push(x0 + (x1 - x0) * v, .12, z + (u - .5) * w)
      uvs.push(u, v); col.push(...c)
    }
    index.push(at, at + 1, at + 2, at, at + 2, at + 3)
  }
  for (const s of [-1, 1]) {
    quad(rear, rear - 4.5, s * half, .5, [1, .06, .03])
    quad(front, front + 4, s * half, .55, [.75, .68, .5])
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  g.setAttribute('tint', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(index)
  return g
}
export function carStreakMat() {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
  // (v: 0 at the lamp, 1 at the streak's end; broken up along the road)
  const across = pow(saturate(float(1).sub(abs(uv().x.sub(.5)).mul(2))), 2)
  const along = smoothstep(0, .12, uv().y).mul(pow(float(1).sub(uv().y), 1.5))
  const rough = sin(dot(positionWorld.xz, vec2(5.3, 4.1))).mul(.25).add(.75)
  m.colorNode = attribute('tint', 'vec3')
  m.opacityNode = materialOpacity.mul(across).mul(along).mul(rough).mul(1.4).mul(lit())
  return m
}
