// The night over the refinery: air.js's haze, with clouds the plant lights from below, stars where they part, and the moon.
import * as THREE from 'three/webgpu'
import { MOON_AT as MOON } from './air.js'
import { Fn, cameraPosition, exp, float, floor, fract, max, mix, normalize, positionWorld, sin, smoothstep, texture, vec2, vec3, vec4 } from 'three/tsl'

export function buildSky(air) {
  const { u, noise, haze } = air, m = air.material(THREE.BackSide)
  m.depthTest = false; m.depthWrite = false
  m.colorNode = Fn(() => {
    const d = normalize(positionWorld.sub(cameraPosition)), y = max(d.y, .02), uv = d.xz.div(y.add(.12)).mul(.09).add(vec2(u.time.mul(.0006), u.time.mul(.0003)))
    const a = texture(noise, uv).x.mul(.65).add(texture(noise, uv.mul(2.7)).w.mul(.35)), cloud = smoothstep(.5, .74, a).mul(smoothstep(.0, .2, d.y))
    const c = haze(d).toVar()
    // stars: one here and there in a grid laid over the dome's three faces
    const n = d.abs(), face = n.y.greaterThan(max(n.x, n.z)), side = n.x.greaterThan(n.z), g = face.select(d.xz.div(n.y), side.select(d.yz.div(n.x), d.xy.div(n.z).add(7))).mul(46)
    const cell = floor(g), h = fract(sin(cell.dot(vec2(127.1, 311.7))).mul(43758.5453)), h2 = fract(h.mul(91.7)), off = vec2(h2, fract(h.mul(57.3))).mul(.6).add(.2), r = fract(g).sub(off).length()
    const twinkle = sin(u.time.mul(h2.mul(3).add(1)).add(h.mul(40))).mul(.25).add(.75)
    c.addAssign(vec3(.8, .9, 1).mul(smoothstep(.075, .0, r)).mul(smoothstep(.8, 1, h)).mul(twinkle).mul(float(1).sub(cloud)).mul(smoothstep(.04, .3, d.y)).mul(.9))
    // the moon behind thin cloud
    const toward = d.dot(vec3(MOON.x, MOON.y, MOON.z)), seas = texture(noise, d.xz.mul(5)).x
    c.addAssign(vec3(.95, .93, .84).mul(smoothstep(.99986, .9999, toward)).mul(seas.mul(.6).add(.5)).mul(float(1).sub(cloud.mul(.75))))
    c.addAssign(vec3(.05, .06, .075).mul(exp(toward.sub(1).mul(260)).add(exp(toward.sub(1).mul(22)).mul(.22))))
    // (the clouds: dark, their undersides orange from the flares and the lamps, more the lower they hang)
    const glow = vec3(.1, .047, .017).mul(smoothstep(.75, .1, d.y)).mul(u.fire[0].add(u.fire[1]).mul(.3).add(.4))
    return vec4(mix(c, haze(d).mul(.55).add(glow.mul(a.mul(1.6).sub(.4))), cloud.mul(.88)), 1)
  })()
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), m)
  dome.frustumCulled = false; dome.renderOrder = -20
  return { dome, follow(eye) { dome.position.copy(eye) } }
}
