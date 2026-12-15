// The swap between the old assets and the high-detail ones, with no pop (src/assets-hd/README.md). Both sets are drawn
// in the band where they overlap, each through a screen-door dissolve: a fragment belongs to the high-detail set where the
// pixel's blue-noise-like dither is under the amount `hd`, to the old set where it is over, so exactly one of them is
// drawn at every pixel, no blending and no sorting, and the share of pixels moves smoothly from 0 to 1 with distance.
//
//   hd(d) = blend × (1 − smoothstep(near, far, d)),   d: the fragment's distance from the focus (the camera), in 3D: up on
//                                                      the map nothing is near, and the dive down brings things into range
//
// `blend` is the transition's own dial (the dive from the map down to the eyes raises it from 0 to 1; on the way up it goes
// back), `near`/`far` are the radius inside which everything is high-detail and the one beyond which nothing is.
// The pure maths is in swapmath.js (tested); this file is the shader side: one fx hook ('swap', material.js) on every
// material of both sets, driven by shared uniforms, so there is nothing to do per object per frame.
import { uniform, renderGroup, positionWorld, screenCoordinate, smoothstep, fract, dot, vec2, float, If, Discard, length } from 'three/tsl'
import * as THREE from 'three/webgpu'

export const swapUniforms = {
  focus: uniform(new THREE.Vector3()).setGroup(renderGroup),
  near: uniform(30).setGroup(renderGroup),
  far: uniform(60).setGroup(renderGroup),
  blend: uniform(1).setGroup(renderGroup),
}
// interleaved gradient noise (Jimenez 2014): a cheap dither with no visible pattern in motion
const dither = p => fract(float(52.9829189).mul(fract(dot(p, vec2(.06711056, .00583715)))))

// the amount of the high-detail set at this fragment, 0..1
const amount = () => {
  const u = swapUniforms, d = length(positionWorld.sub(u.focus))
  return u.blend.mul(float(1).sub(smoothstep(u.near, u.far, d)))
}

// make a material take part: side 'hd' keeps the pixels the dither puts under the amount, 'old' the rest
export function takePart(mat, side) {
  // (only the game's own materials have the hook: a plain three.js material is left as it is)
  if (!mat.isWorldStandardMaterial) return mat
  mat.fx.swap = {
    key: 'swap-' + side,
    discard() {
      const f = amount(), n = dither(screenCoordinate.xy)
      if (side === 'hd') If(n.greaterThanEqual(f), () => { Discard() })
      else If(n.lessThan(f), () => { Discard() })
    },
  }
  mat.needsUpdate = true
  return mat
}
