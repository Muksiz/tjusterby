// Rain on the inside view of the windscreen, and the wipers clearing it (world/wipers.js). One pane that is only there
// while the glass is wet, its drops worked out in the shader: each shows the world upside down, as a real drop does (a
// bright foot, a dark top), so nothing has to be drawn twice or read back from the screen.
import * as THREE from 'three/webgpu'
import {
  uniform, attribute, Fn, float, vec2, vec3, abs, acos, atan, clamp, dot, floor, fract, length, max, min, mix, select, sin, smoothstep, step,
} from 'three/tsl'
import { nearEye } from './cabinparts.js'
import { ARC, SWEEP, WIPERS, createWipers, stepWipers, wiperAt } from '../../world/wipers.js'

// the glass between the pillars: its foot and head (x, y, half width) in the car's model space
const PANES = { m5: [[1.2, .965, .9], [.31, 1.465, .72]], supra: [[.98, .805, .78], [.2, 1.255, .62]], avant: [[1.07, .94, .7], [.38, 1.385, .575]], passat: [[1.15, .965, .73], [.34, 1.425, .6]] }
const BULGE = .04, NX = 14, NY = 6

function pane([[x0, y0, w0], [x1, y1, w1]]) {
  const L = Math.hypot(x1 - x0, y1 - y0), pos = [], glass = [], index = []
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const t = j / NY, a = i / NX * 2 - 1, z = a * (w0 + (w1 - w0) * t)
    pos.push(x0 + (x1 - x0) * t + BULGE * (1 - a * a), y0 + (y1 - y0) * t, z)
    glass.push(z, t * L)
    if (i < NX && j < NY) { const k = j * (NX + 1) + i; index.push(k, k + 1, k + NX + 1, k + 1, k + NX + 2, k + NX + 1) }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('glass', new THREE.Float32BufferAttribute(glass, 2))
  geo.setIndex(index)
  return geo
}

const hash = p => fract(sin(vec3(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)), dot(p, vec2(419.2, 371.9)))).mul(43758.5453))

function rainMaterial(wipers) {
  const u = { c: uniform(60), gap: uniform(60), n: uniform(0), water: uniform(0), flow: uniform(0), run: uniform(-1), sky: uniform(new THREE.Color()) }
  const shade = Fn(() => {
    const p = attribute('glass', 'vec2').toVar()
    // since: how long ago a blade passed here (wipers.js sinceWipe), and which pass it was, so new drops fall elsewhere
    const since = float(60).toVar(), pass = float(0).toVar()
    for (const w of wipers) {
      const d = p.sub(vec2(w.x, w.y)), r = length(d), q = atan(d.y, d.x).sub(ARC[0]).div(ARC[1] - ARC[0])
      const up = acos(clamp(q, 0, 1).mul(-2).add(1)).mul(SWEEP / (2 * Math.PI)), down = float(SWEEP).sub(up)
      const t = select(u.c.greaterThanEqual(down), u.c.sub(down), select(u.c.greaterThanEqual(up), u.c.sub(up), u.c.add(u.gap).sub(down)))
      const id = u.n.mul(2).add(select(u.c.greaterThanEqual(down), float(1), select(u.c.greaterThanEqual(up), float(0), float(-1))))
      const here = step(w.r0, r).mul(step(r, w.r1)).mul(step(0, q)).mul(step(q, 1)).mul(step(t, since))
      since.assign(mix(since, t, here))
      pass.assign(mix(pass, id, here))
    }
    const colour = vec3(0).toVar(), alpha = float(0).toVar()
    // a drop seen at v (-1..1 across it) covering m: its colour over what is there
    const drop = (v, m) => {
      const d = min(length(v), 1), foot = smoothstep(-.75, .7, v.y.negate())
      const glint = float(1).sub(smoothstep(.12, .34, length(v.sub(vec2(-.32, .42)))))
      const c = u.sky.mul(mix(float(.2), float(1.05), foot).mul(float(1).sub(d.mul(d).mul(d).mul(.45))).add(glint.mul(.75)))
      colour.assign(mix(colour, c, m))
      alpha.assign(max(alpha, m.mul(.68)))
    }
    // the still drops: one to a cell, each at its own time after the blade
    const still = (scale, seed, size, fill) => {
      const g = p.mul(scale), h = hash(floor(g).add(seed).add(pass.mul(7.3))).toVar()
      const r = h.y.mul(.6).add(.4).mul(size).mul(smoothstep(0, .3, since.sub(h.z.mul(fill)))).max(.001)
      const v = fract(g).sub(.5).sub(h.xy.sub(.5).mul(.5)).div(r)
      drop(v, float(1).sub(smoothstep(.72, 1, length(v))).mul(step(fract(h.x.mul(7.7).add(h.z)), u.water.mul(.85))))
    }
    still(95, 3, .34, 2.6)
    still(42, 17, .3, 5)
    // the drops that run, each column at its own pace, a thinning trail behind them
    const col = p.x.mul(24), lane = floor(col), pace = hash(vec2(lane, 5)).x.mul(.8).add(.6)
    const y = p.y.mul(4).sub(u.flow.mul(pace).mul(.9)), h = hash(vec2(lane, floor(y))).toVar()
    const dx = fract(col).sub(.5).sub(h.x.sub(.5).mul(.4)).add(sin(p.y.mul(38).add(h.y.mul(6))).mul(.07)), dy = fract(y).sub(.5).sub(h.y.sub(.5).mul(.3))
    const on = step(h.z, u.water.mul(.42)).mul(smoothstep(.15, .9, since))
    const v = vec2(dx, dy.mul(6)).div(.2)
    const tail = dy.negate().mul(select(u.run.greaterThan(0), float(1), float(-1)))
    const trail = smoothstep(0, .04, tail).mul(float(1).sub(smoothstep(.1, .42, tail))).mul(float(1).sub(smoothstep(.05, .13, abs(dx))))
    drop(vec2(dx.div(.13), -.15), trail.mul(on).mul(.45))
    drop(v, float(1).sub(smoothstep(.75, 1, length(v))).mul(on))
    // a thin film where no blade has been for a while
    const film = u.water.mul(.09).mul(smoothstep(0, 4, since))
    colour.assign(mix(u.sky.mul(.8), colour, smoothstep(0, .12, alpha)))
    return vec3(colour).toVec4(max(alpha, film))
  })()
  const mat = nearEye(new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }))
  mat.forceSinglePass = true
  mat.colorNode = shade.rgb
  mat.opacityNode = shade.a
  return { mat, u }
}

export function createWindscreen(kind = 'm5') {
  const [foot, head] = PANES[kind] ?? PANES.m5, wipers = WIPERS[kind] ?? WIPERS.m5
  const group = new THREE.Group(), { mat, u } = rainMaterial(wipers), state = createWipers()
  const glass = new THREE.Mesh(pane([foot, head]), mat)
  glass.renderOrder = 6
  // The blades, just outside the glass: turning in its plane (x across it, y up along it)
  const up = new THREE.Vector3(head[0] - foot[0], head[1] - foot[1], 0).normalize(), across = new THREE.Vector3(0, 0, 1)
  const plane = new THREE.Group(), black = nearEye(new THREE.MeshBasicMaterial({ color: 0x0a0c10 }))
  plane.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, up, new THREE.Vector3().crossVectors(across, up)))
  plane.position.set(foot[0] + BULGE, foot[1], 0)
  const blades = wipers.map(w => {
    const arm = new THREE.Group(), blade = new THREE.Mesh(new THREE.BoxGeometry(w.r1 - w.r0, .014, .012), black)
    const rod = new THREE.Mesh(new THREE.BoxGeometry((w.r0 + w.r1) / 2, .009, .01), black)
    blade.position.x = (w.r0 + w.r1) / 2
    rod.position.set((w.r0 + w.r1) / 4, -.004, -.014)
    arm.position.set(w.x, w.y, -.012)
    arm.add(blade, rod)
    plane.add(arm)
    return arm
  })
  group.add(glass, plane)
  group.traverse(m => { m.raycast = () => {} })
  return {
    group, glass, blades, state, uniforms: u,
    // rain 0..1, the car's speed, the night 0..1
    update(dt, rain, kmh, night) {
      stepWipers(state, dt, rain, kmh)
      for (const k of ['c', 'gap', 'n', 'water', 'flow', 'run']) u[k].value = state[k]
      u.sky.value.setRGB(.66, .74, .83).multiplyScalar(1 - .84 * night)
      const a = ARC[0] + (ARC[1] - ARC[0]) * wiperAt(state.c)
      for (const b of blades) b.rotation.z = a
      // (gone once the glass is dry and the blades are down)
      group.visible = state.water > .004 || state.c < SWEEP
    },
  }
}
