// Still water at home, the sky or the room lying on it where one looks along it: what the rain barrel (backyard.js) and the
// dog's bowl (dogcorner.js) hold. Each is one round mesh that works out in its shader what is seen down in it.
import * as THREE from 'three/webgpu'
import { atan, cameraPosition, cameraViewMatrix, exp, float, mix, positionWorld, sin, smoothstep, vec2, vec3, vec4 } from 'three/tsl'

const HALF = Math.PI / 2

// How the surface leans at p: three slow swells across it (fine: how close together, tall: how steep), and the rings going
// out from `drop`, where something falls or drinks, as strong as `flow` says
function surface(p, { time, flow, wide, fine = 1, tall = 1, drop = vec2(0, 0) }) {
  const wave = (a, b, k, speed, h) => vec2(a, b).mul(sin(p.x.mul(a).add(p.y.mul(b)).mul(k * fine).add(time.mul(speed))).mul(h * tall))
  const from = p.sub(drop), away = from.length()
  const rings = sin(away.mul(95 * fine).sub(time.mul(15))).mul(smoothstep(wide * 1.3, .03, away)).mul(flow).mul(.22)
  const lean = wave(.8, .6, 21, 1.1, .022).add(wave(-.45, .89, 34, -1.5, .016)).add(wave(.97, -.24, 55, 2.1, .009)).add(from.div(away.max(.001)).mul(rings)).toVar()
  const n = vec3(lean.x.negate(), 1, lean.y.negate()).normalize(), eye = cameraPosition.sub(positionWorld).normalize()
  // the line of sight bent on its way down: which way it goes, how steeply, and how far it is to the wall
  const into = eye.negate().refract(n, float(1 / 1.33)), side = into.xz.div(into.xz.length().max(.02)), slope = into.y.abs().div(into.xz.length().max(.02))
  const along = p.dot(side), reach = along.negate().add(along.mul(along).add(wide * wide).sub(p.dot(p)).max(0).sqrt())
  return { lean, n, facing: eye.dot(n).clamp(0, 1), mirrored: eye.negate().reflect(n), side, slope, reach }
}
function disc(S, { x, z, wide, level, name, outside }, n, color, shine) {
  const mat = S.light(S.plain({ roughness: .06 }), outside)
  mat.colorNode = vec4(color, 1)
  mat.normalNode = n.transformDirection(cameraViewMatrix)
  mat.emissiveNode = shine
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(wide, 40).rotateX(-HALF).translate(x, level, z), mat)
  mesh.name = name
  mesh.receiveShadow = true
  return mesh
}

// The rain barrel's: dark and clear, the staves going down into it, the sky on it. time, flow: how hard the rain falls into it
export function barrelWater(S, { x, z, wide, level }, time, flow) {
  const p = positionWorld.xz.sub(vec2(x, z)), { n, facing, mirrored, side, slope, reach } = surface(p, { time, flow, wide })
  // what is seen down in it: the staves, greener and darker the deeper
  const deep = reach.mul(slope), hit = p.add(side.mul(reach))
  const staves = smoothstep(.06, .2, sin(atan(hit.y, hit.x).mul(22)).abs()).mul(.45).add(.55)
  const below = mix(vec3(.006, .012, .01), mix(vec3(.05, .055, .03), vec3(.2, .135, .075), exp(deep.mul(-5))).mul(staves), exp(deep.mul(-7.5)))
  // the sky, with the dark of the trees and the eaves round its edge
  const { skyAbove } = S.uniforms, sky = mix(vec3(.05, .075, .05), mix(vec3(.62, .75, .92), vec3(.3, .5, .85), mirrored.y), smoothstep(.2, .42, mirrored.y.add(sin(mirrored.x.mul(9)).mul(.05)))).mul(skyAbove)
  const fresnel = facing.oneMinus().pow(4).mul(.85).add(.055)
  return disc(S, { x, z, wide, level, name: 'barrel-water', outside: true }, n, below.mul(fresnel.oneMinus()), sky.mul(fresnel).mul(.8))
}

// The dog's: shallow and lighter, the glazed bottom of the bowl seen through it, with the light that the ripples gather
// moving over it, and the pale ceiling on it. depth: metres down to the bottom; flow: how eagerly it is drunk from
export function bowlWater(S, { x, z, wide, level, depth, glaze }, time, flow) {
  const p = positionWorld.xz.sub(vec2(x, z)), { lean, n, facing, mirrored, side, slope, reach } = surface(p, { time, flow, wide, fine: 2.2, tall: 1.3, drop: vec2(-wide * .45, 0) })
  // (the bottom, or the wall where the line of sight meets that first)
  const far = reach.min(float(depth).div(slope)), hit = p.add(side.mul(far)), wall = smoothstep(.72, 1, hit.length().div(wide))
  const net = q => sin(q.x.mul(70).add(sin(q.y.mul(52).add(time.mul(.9))).mul(1.5))).add(sin(q.y.mul(64).sub(sin(q.x.mul(58).sub(time.mul(.7))).mul(1.6)))).mul(.5).abs().oneMinus().pow(5)
  const c = new THREE.Color(glaze), bottom = vec3(c.r, c.g, c.b).mul(wall.mul(-.5).add(1)).add(vec3(.2, .3, .3).mul(net(hit.add(lean.mul(.3)))).mul(wall.oneMinus()).mul(.35))
  const below = mix(vec3(.1, .26, .29), bottom, exp(far.mul(slope.mul(slope).add(1).sqrt()).mul(-7)))
  const { skyAbove, lampLight } = S.uniforms, room = mix(vec3(.16, .11, .07), vec3(.62, .66, .7), smoothstep(.35, .95, mirrored.y)).mul(skyAbove.mul(.32).add(lampLight.mul(.05)))
  const fresnel = facing.oneMinus().pow(4).mul(.8).add(.05)
  return disc(S, { x, z, wide, level, name: 'bowl-water', outside: false }, n, below.mul(fresnel.oneMinus()), room.mul(fresnel))
}
