// A worker in Näste's workwear with joints, for the few who walk about, climb, sit down and answer with their hands and head
// (the first mission's whistleblower and night guard: story/tipworld.js). The same clothes and head as worker.js, whose
// people stand still in one mesh. In metres, 1.8 tall, the feet at the origin and the face to +z.
import * as THREE from 'three/webgpu'
import { NASTE_BLUE } from '../../world/refineryplan.js'
import { cyl, part } from '../../world/kit.js'
import { hand } from './features.js'
import { workerHead } from './worker.js'

const { sin, cos, PI, max, min, abs } = Math
const NAVY = 0x1b2f57, HIVIS = 0xf2c61f, BOOT = 0x26221f, GLOVE = 0xd9b44a
const HIP = .84, THIGH = .4, SHIN = .36, SHOULDER = 1.36, UPPER = .28, FORE = .26
// a limb's half, hanging down from its joint
const half = (r0, r1, l, color) => part(new THREE.CylinderGeometry(r0, r1, l, 9).translate(0, -l / 2, 0), color, {}), knob = (r, color) => part(new THREE.SphereGeometry(r, 9, 7), color, {})

// mesh(parts): the parts (coloured geometries) as one mesh in the place's own material; i, look: worker.js workerParts
export function createWalker(mesh, i = 0, look = {}) {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group()
  root.add(body)
  body.position.y = HIP
  const trunk = mesh([
    part(cyl(.2, .22, .62, 12), NASTE_BLUE, { y: .8 - HIP }), part(cyl(.215, .215, .07, 12), HIVIS, { y: 1.12 - HIP }), part(cyl(.225, .225, .06, 12), HIVIS, { y: .9 - HIP }),
    part(cyl(.11, .17, .08, 12), NASTE_BLUE, { y: 1.42 - HIP }), part(cyl(.2, .17, .12, 12), NAVY, { y: .72 - HIP }),
  ])
  trunk.scale.z = .84; body.add(trunk)
  const skull = mesh(workerHead(i, look).map(g => g.translate(0, -1.45, 0))); head.add(skull); head.position.y = 1.45 - HIP; body.add(head)
  const joint = (up, x, y, parts) => { const g = new THREE.Group(); g.position.set(x, y, 0); g.add(mesh(parts)); up.add(g); return g }
  const legs = [-1, 1].map(e => {
    const thigh = joint(body, e * .105, 0, [knob(.1, NAVY), half(.1, .085, THIGH, NAVY)])
    const shin = joint(thigh, 0, -THIGH, [knob(.086, NAVY), half(.086, .078, SHIN, NAVY), part(cyl(.09, .09, .07, 9), HIVIS, { y: -.16 })])
    const foot = joint(shin, 0, -SHIN, [part(new THREE.BoxGeometry(.13, .1, .28), BOOT, { y: -.03, z: .055 })])
    return { thigh, shin, foot }
  })
  const arms = [-1, 1].map(e => {
    const upper = joint(body, e * .245, SHOULDER - HIP, [knob(.078, NASTE_BLUE), half(.072, .066, UPPER, NASTE_BLUE)])
    const fore = joint(upper, 0, -UPPER, [knob(.067, NASTE_BLUE), half(.066, .055, FORE, NASTE_BLUE), part(cyl(.068, .068, .06, 9), HIVIS, { y: -.15 }), ...hand(GLOVE, 0, -FORE - .04, 0, .07, e)])
    return { upper, fore, e }
  })
  // (all angles: forward is over 0 for a thigh or an arm; a knee bends back, an elbow forward)
  const leg = (l, t, k) => { l.thigh.rotation.x = -t; l.shin.rotation.x = k; l.foot.rotation.x = t - k }
  const arm = (a, t, k, out = .1) => { a.upper.rotation.set(-t, 0, a.e * out); a.fore.rotation.x = -k }
  const ease = k => k * k * (3 - 2 * k), swell = (k, a, b) => ease(max(0, min(1, k / a))) * ease(max(0, min(1, (1 - k) / b)))
  const S = {
    root, head, arms,
    // how: 'stand', 'walk' (gone: how far, metres; v: how fast), 'climb' (gone: how far down) or 'sit' (on a seat .45 high);
    // limbs: how the joints stand instead of a how: { legs: [[thigh, knee], ...], arms: [[shoulder, elbow, out], ...], low, lean } (story/faults.js);
    // does: what tipster.js createGuard's guard does, k: how far into it, 0..1; t: the clock, for breathing; turn, nod: the head
    pose({ limbs = null, how = limbs ? 'limbs' : 'stand', gone = 0, v = 0, does = null, k = 0, t = 0, turn = 0, nod = 0 }) {
      let low = 0, lean = 0
      const breath = sin(t * 1.7 + i) * .012
      if (limbs) {
        legs.forEach((l, n) => leg(l, ...limbs.legs[n])); arms.forEach((a, n) => arm(a, ...limbs.arms[n])); low = limbs.low ?? 0; lean = limbs.lean ?? 0; body.rotation.y = 0
      } else if (how === 'walk') {
        const run = max(0, min(1, (v - 3.4) / 2.4)), stride = .78 + run * .5, w = gone / stride * PI, wide = .42 + run * .24
        legs.forEach((l, n) => { const a = w + n * PI, s = sin(a); leg(l, s * wide, max(0, cos(a)) * (.75 + run * .7) + .06) })
        arms.forEach((a, n) => arm(a, -sin(w + n * PI) * (.36 + run * .4), .25 + run * 1.1))
        low = -.02 - abs(sin(w)) * .035; lean = .04 + run * .12; body.rotation.y = sin(w) * .06
      } else if (how === 'climb') {
        const w = gone / .3 * PI * .5
        legs.forEach((l, n) => { const u = .5 + .5 * sin(w + n * PI); leg(l, .35 + u * .65, .5 + u * .8) }); arms.forEach((a, n) => { const u = .5 + .5 * sin(w + n * PI); arm(a, 1.9 + u * .5, .8 - u * .5, .02) }); body.rotation.y = 0
      } else if (how === 'sit') {
        legs.forEach((l, n) => leg(l, 1.5, 1.45 - n * .1)); arms.forEach(a => arm(a, .5, .8, .06)); low = .5 - HIP; lean = -.14; body.rotation.y = 0
      } else {
        legs.forEach(l => leg(l, 0, 0)); arms.forEach(a => arm(a, .06 + breath, .16)); body.rotation.y = 0
      }
      body.position.y = HIP + low; body.rotation.x = lean
      let ry = turn, rx = nod + breath
      if (does === 'nej') ry += sin(k * PI * 5) * .5 * swell(k, .12, .15)
      else if (does === 'ser') rx += .42 * sin(k * PI) - .06
      // (a hand before a wide yawn)
      else if (does === 'gaspar') { const s = swell(k, .3, .3); rx -= .34 * s; arm(arms[1], .06 + 1.02 * s, .16 + 2.1 * s, .1 - .28 * s) }
      else if (does === 'trycker') { const s = swell(k, .4, .3); arm(arms[0], .06 + 1.25 * s, .16, .1 + .35 * s) }
      head.rotation.set(rx, ry, 0)
    },
  }
  S.pose({})
  return S
}
