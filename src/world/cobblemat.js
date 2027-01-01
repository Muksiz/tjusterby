// The cobbles (cobbles.js) as a material's nodes: colour, relief, roughness and depth (parallax.js), for the cobbled
// lanes (lanemesh.js) and the cobbled road type with its junctions (roadmesh.js). The two textures are shared by all.
import * as THREE from 'three/webgpu'
import { dFdx, dFdy, float, mix, normalMap, texture, vec2, vec3, vec4 } from 'three/tsl'
import { DEPTH, SPAN, cobbles } from './cobbles.js'
import { parallax } from './parallax.js'

let pictures = null
function maps() {
  if (pictures) return pictures
  const { n, tone, relief } = cobbles(), made = (data, space) => {
    const t = new THREE.DataTexture(data, n, n)
    Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8, colorSpace: space, needsUpdate: true })
    return t
  }
  return pictures = { tone: made(tone, THREE.SRGBColorSpace), relief: made(relief, THREE.NoColorSpace) }
}

// at: where on the cobbles, in units (a vec2, the way the surface's own uv runs); on: 0..1, where they are deep.
// { color, normal, rough }
export function cobbleNodes(at, { on = float(1) } = {}) {
  const { tone, relief } = maps(), q = at.div(SPAN).toVar(), gx = dFdx(q).toVar(), gy = dFdy(q).toVar()
  const p = parallax(q, { gx, gy, on, depth: float(DEPTH), height: w => texture(tone, w).grad(gx, gy).a }).toVar()
  const c = texture(tone, p).grad(gx, gy), r = texture(relief, p).grad(gx, gy).toVar()
  // (lighter and darker stretches, so that the picture's repeats don't show: its own colours, far apart)
  const patch = texture(tone, at.div(SPAN * 11.3)).level(3).r.sub(.2).mul(.9).add(1)
  const xy = r.rg.mul(2).sub(1), z = xy.dot(xy).oneMinus().max(.05).sqrt()
  return { color: c.rgb.mul(patch), normal: vec3(xy, z).mul(.5).add(.5), rough: r.b }
}
// a whole material of them: m, as made, with its colour and relief from there. kerb: a node, 1 where its own picture stays
export function cobbled(m, at, kerb = null) {
  const N = cobbleNodes(at, { on: kerb ? kerb.oneMinus() : float(1) }), own = kerb && texture(m.map)
  m.colorNode = vec4(kerb ? mix(N.color, own.rgb, kerb) : N.color, 1)
  m.normalNode = normalMap(kerb ? mix(N.normal, vec3(.5, .5, 1), kerb) : N.normal, vec2(1))
  m.roughnessNode = kerb ? mix(N.rough, float(.9), kerb) : N.rough
  return m
}
