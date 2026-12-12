import { waist, torso, shoes, watch, cuff } from './tailor.js'
import { portrait } from './portraits.js'
import { T, V, PI, cos, sin, range, node, slab, oval, form, drum, fit, surfaceMat, brass, cream } from './workshop.js'

const cloth = [0x304c62, 0xa94e2e, 0xbca069, 0x243146, 0x34615c, 0x694654, 0xd6d2c6, 0x7d9299, 0x77352d].map((c) =>
  surfaceMat(c, 'linen', 2, 0.92, 0.0016),
)

const jeans = surfaceMat(0x29354a, 'linen', 3, 0.97, 0.002)
const skin = new T.MeshLambertMaterial({ color: 0xc38f70 })
export function palm(p, ring = false, gesture = false) {
  const hand = node(p)
  slab(hand, skin, 0, 0.033, 0, 0.079, 0.084, 0.032, 0.015)
  for (let i = 0; i < 4; i++) {
    const finger = node(hand, (i - 1.5) * 0.019, 0.068, 0)
    const length = [0.064, 0.078, 0.084, 0.073][i]
    finger.rotation.z = (1.5 - i) * 0.063
    const curl = gesture && i !== 2
    finger.rotation.x = curl ? 1.12 : 0.065
    const joint = node(finger, 0, length * 0.53, 0)
    joint.rotation.x = curl ? 1.75 : 0.16
    oval(finger, skin, 0, length * 0.25, 0, 0.01, length * 0.35, 0.011)
    oval(joint, skin, 0, length * 0.22, 0, 0.009, length * 0.3, 0.0095)
    oval(joint, 0xe7b197, 0, length * 0.355, -0.007, 0.0058, 0.007, 0.0025)
    if (ring && i === 1) {
      drum(finger, brass, 0, 0.019, 0, 0.0127, 0.014)
      slab(finger, brass, 0, 0.02, -0.011, 0.019, 0.019, 0.005, 0.002)
      oval(finger, 0x26524e, 0, 0.02, -0.014, 0.006, 0.007, 0.002)
    }
  }
  oval(hand, skin, 0.044, 0.043, 0.005, 0.016, 0.044, 0.016).rotation.z = -0.49
  return hand
}
const profiles = new Map()
function segment(p, m, r, w) {
  const key = [r, w].join()
  if (!profiles.has(key)) {
    const g = new T.CylinderGeometry(w, r, 1, 32, 12)
    const a = g.attributes.position
    for (let i = 0; i < a.count; i++) {
      const y = a.getY(i)
      const f = 1 + 0.09 * cos(PI * y) + 0.027 * sin(31 * y)
      a.setXYZ(i, a.getX(i) * f, y, a.getZ(i) * f)
    }
    g.computeVertexNormals()
    profiles.set(key, g)
  }
  return form(p, profiles.get(key), m)
}
// Two-bone reach in hip space. Keeping the elbow pole off-axis avoids flips at full reach.
function chain(root, start, length, material, r, leg, short) {
  const a = V(...start),
    end = node(root),
    [l1, l2] = length
  const top = segment(root, material, r, r * 0.79),
    low = segment(root, short ? skin : material, r * 0.775, r * 0.57)
  const joint = oval(root, material, 0, 0, 0, r * 0.8)
  oval(root, material, ...start, r, r, r * 1.03)
  if (leg) {
    if (short) oval(end, skin, 0, -0.045, 0.049, 0.054, 0.047, 0.131)
    else shoes(end)
  } else palm(end)
  const hem = leg || material === skin ? null : cuff(root, material, !short)
  return {
    end,
    move(target, rotation) {
      const d = V(...target).sub(a)
      const len = Math.max(0.045, Math.min(l1 + l2 - 0.001, d.length()))
      d.normalize()
      const along = (l1 * l1 + len * len - l2 * l2) / (2 * len)
      const pole = leg ? V(0.06 * Math.sign(a.x), 0, 1) : V(Math.sign(a.x) * 0.46, -0.54, -1)
      pole.addScaledVector(d, -pole.dot(d)).normalize()
      const elbow = a
        .clone()
        .addScaledVector(d, along)
        .addScaledVector(pole, Math.sqrt(Math.max(0, l1 * l1 - along * along)))
      const b = a.clone().addScaledVector(d, len)
      fit(top, a, elbow)
      fit(low, elbow, b)
      if (hem) {
        hem.position.copy(short ? elbow : b).lerp(short ? a : elbow, 0.121)
        hem.quaternion.copy(short ? top.quaternion : low.quaternion)
        if (!short) hem.scale.setScalar(0.78)
      }
      joint.position.copy(elbow)
      end.position.copy(b)
      if (rotation) end.rotation.set(...rotation)
      else if (!leg) end.quaternion.copy(low.quaternion)
    },
  }
}

export function player(p, id = 0, style = 'summer') {
  const root = node(p),
    shirt = ['skin', 'swim', 'briefs'].includes(style) ? skin : cloth[id]
  const shorts = ['skin', 'swim', 'briefs'].includes(style)
  const pants = shorts ? (style === 'swim' ? 0x185993 : cream) : jeans
  const body = node(root)
  const upper = torso(body, shirt, id, shorts, style === 'master', style === 'suit')
  oval(body, pants, 0, -0.014, 0, 0.182, 0.123, 0.123)
  waist(root, shorts)
  drum(body, skin, 0, 0.537, 0, 0.058, 0.164)
  const { head, play } = portrait(body, id, style)
  const arms = [-1, 1].map((s) =>
    chain(body, [s * 0.191, 0.423, 0], [0.312, 0.283], upper, 0.063, false, style !== 'suit' && style !== 'master'),
  )
  if (id === 0 || id === 1) watch(arms[0].end)
  const legs = [-1, 1].map((s) => chain(root, [s * 0.094, -0.04, 0], [0.421, 0.436], pants, 0.092, true, shorts))
  function pose(t, o = {}) {
    const {
      at = [0, 0.97, 0],
      turn = 0,
      lean = 0,
      twist = 0,
      stride = 0,
      sit = false,
      hands = [],
      wrists = [],
      feet = [],
      shrug = 0,
    } = o
    root.position.set(...at)
    root.rotation.y = turn
    body.rotation.set(lean, twist, o.sway || 0, 'YXZ')
    body.position.y = 0.004 * sin(3 * t + id) + 0.034 * shrug
    play(t, o)
    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1
      const step = stride * s
      arms[i].move(
        hands[i] || [s * (0.235 + 0.14 * shrug), -0.139 + 0.214 * shrug, 0.04 - step * 0.245 + 0.12 * shrug],
        wrists[i],
      )
      legs[i].move(
        feet[i] || (sit ? [s * 0.151, -0.41, 0.4] : [s * 0.126, -0.88 + Math.abs(step) * 0.076, step * 0.285]),
      )
    }
  }
  pose(0)
  return { root, body, head, arms, legs, pose }
}

export function crowd(p, n, place) {
  const cast = range(n, (i) => player(p, i % 6))
  return (t, k = 0) =>
    cast.forEach(({ pose }, i) => {
      const up = sin(t * 7 + i) * 0.093
      pose(t, {
        ...place(i),
        smile: k,
        open: k * 0.72,
        pitch: -k * 0.19,
        sway: k * up,
        hands:
          k > 0
            ? [
                [-0.403, 0.511 + up + 0.224 * sin(i * 3), 0.172],
                [0.314, 0.719 - up + 0.148 * sin(i * 7), 0.12],
              ]
            : [],
        wrists: [
          [0, 0, 0.171 * sin(t * 4 + i)],
          [0, 0, -0.416 * cos(t * 5 - i)],
        ],
      })
    })
}
