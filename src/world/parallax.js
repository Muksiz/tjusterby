// Parallax occlusion mapping: a flat surface that looks deep. In the fragment shader the ray from the eye is followed
// down into a height picture to where it meets a stone, and the surface's pictures are read there. Only the picture
// changes: what stands on the surface stands on top of the stones. For surfaces laid from above and seen close by, with
// their heights in a texture (cobbles.js); not for round things, whose outline would stay smooth.
import { Break, Fn, If, Loop, cameraPosition, cross, dFdx, dFdy, float, normalWorldGeometry, positionWorld, renderGroup, smoothstep, uniform, vec2 } from 'three/tsl'

// 1 on Hög, 0 on Låg, where nothing of it is worked out (index.js)
export const parallaxOn = uniform(1).setGroup(renderGroup)
export const setParallax = on => { parallaxOn.value = on ? 1 : 0 }

const STEPS = 14

// Where the eye's ray meets the surface, in the pictures' coordinates. at: where the flat surface is; gx, gy: how `at`
// changes from pixel to pixel (worked out before any branch); height(at): 0 at the bottom .. 1 at the top; depth: from
// the top to the bottom, in the world's units; near, far: it fades out between them; on: 0..1, where it is wanted; steps:
// how many looks at the heights (a shallow surface needs fewer)
export const parallax = (at, { gx, gy, height, depth, near = 12, far = 22, on = float(1), steps = STEPS }) => Fn(() => {
  const out = vec2(at).toVar()
  const P1 = dFdx(positionWorld).toVar(), P2 = dFdy(positionWorld).toVar()
  const V = cameraPosition.sub(positionWorld).toVar(), away = V.length().toVar()
  const k = smoothstep(near, far, away).oneMinus().mul(on).mul(parallaxOn).toVar()
  If(k.greaterThan(.01), () => {
    const N = normalWorldGeometry.normalize().toVar(), v = V.div(away).toVar()
    // (how `at` changes a unit along the surface, whichever way it was laid: from its changes between pixels)
    const a = cross(P2, N).toVar(), b = cross(N, P1).toVar(), det = P1.dot(a).toVar()
    const size = det.sign().div(det.abs().max(1e-9)).toVar()
    // (at a flat angle the ray would run on for ever: no longer than five times the depth)
    const down = v.negate().div(v.dot(N).max(.2)).toVar()
    const way = vec2(a.mul(gx.x).add(b.mul(gy.x)).dot(down), a.mul(gx.y).add(b.mul(gy.y)).dot(down)).mul(size).mul(k.mul(depth)).toVar()
    const t = float(0).toVar(), was = float(1).toVar()
    Loop(steps, () => {
      const gap = height(vec2(at).add(way.mul(t))).oneMinus().sub(t).toVar()
      If(gap.lessThanEqual(0), () => {
        // (between the last two looks: where the line between them crosses the surface)
        t.subAssign(gap.negate().div(was.sub(gap).max(1e-4)).div(steps))
        Break()
      })
      was.assign(gap)
      t.addAssign(1 / steps)
    })
    out.assign(vec2(at).add(way.mul(t.clamp(0, 1))))
  })
  return out
})()
