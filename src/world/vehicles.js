// Vehicle models and the systems that drive them: tractors, trucks, buses, trains, cars, the plane.
import * as THREE from 'three'
import { AIR } from '../data.js'
import { rng, clamp, smooth, lerp } from './geo.js'
import { part, merge, box, cyl, cone, wheel, MAT, mesh, signTexture } from './kit.js'
import { fromRunway, SITES } from './land.js'

const BLACK = 0x1d1f21, GLASS = 0x2d4656, CHROME = 0xc9cdd0

// ---------- models (forward = +x, ground at y = 0) ----------
export const MODELS = {}
function wheels(xs, z, r, w, y = r) { return xs.flatMap(x => [part(wheel(r, w), BLACK, { x, y, z }), part(wheel(r, w), BLACK, { x, y, z: -z })]) }
function lamps(front, rear, z, y) {
  return {
    front: merge([part(box(.2, .45, .6), 0xffffff, { x: front, y, z }), part(box(.2, .45, .6), 0xffffff, { x: front, y, z: -z })]),
    rear: merge([part(box(.2, .4, .5), 0xffffff, { x: rear, y, z }), part(box(.2, .4, .5), 0xffffff, { x: rear, y, z: -z })]),
  }
}
function vehicle(body, l) {
  const g = new THREE.Group()
  g.add(mesh(body, MAT.vcShiny))
  if (l) {
    const f = new THREE.Mesh(l.front, MAT.lamp), r = new THREE.Mesh(l.rear, MAT.red)
    g.add(f, r)
  }
  g.rotation.order = 'YZX'
  return g
}
const tractorGeo = merge([
  part(box(3.2, 1.3, 1.5), 0xc8312a, { x: .5, y: 1.2 }),
  part(box(1.4, .5, 1.6), 0xb02820, { x: 1.7, y: 2.3, sz: 1 }),
  part(box(1.9, 1.9, 2.1), 0xc8312a, { x: -.9, y: 1.3 }),
  part(box(1.8, 1.6, 2), 0x9fd3ea, { x: -.9, y: 3.2 }),
  part(box(2, .2, 2.2), 0xc8312a, { x: -.9, y: 4.8 }),
  part(cyl(.12, .12, 1.6, 6), 0x333333, { x: 1.3, y: 2.4, z: .5 }),
  ...wheels([-1.2], 1.25, 1.25, .8), ...wheels([1.6], 1.05, .7, .45),
  part(wheel(.5, 2.55), 0xe4b45c, { x: -1.2, y: 1.25, sx: 1, sy: 1, sz: 1 }),
])
const tractorLamps = lamps(2.2, -2, .5, 1.5)
MODELS.traktor = () => vehicle(tractorGeo, tractorLamps)

function truckGeo(tanker, color) {
  return merge([
    part(box(2.6, 2.8, 2.5), color, { x: 3.8, y: .9 }), part(box(.2, 1.1, 2.2), GLASS, { x: 5.1, y: 2.3 }),
    part(box(2.4, .6, 2.4), color, { x: 3.7, y: 3.7 }), part(box(.25, .6, 2.6), CHROME, { x: 5.12, y: 1.1 }),
    part(box(9, .4, 1.6), 0x333333, { x: -.5, y: .7 }),
    ...(tanker ? [
      // tank centred over the trailer chassis (x -5 .. 2.3), not hanging off the back
      part(new THREE.CylinderGeometry(1.2, 1.2, 7, 16), 0xd7dbde, { x: -1.5, y: 2.35, rz: Math.PI / 2 }),
      part(box(6.2, .25, .6), 0x9aa0a3, { x: -1.5, y: 3.45 }),
      part(new THREE.CylinderGeometry(1.22, 1.22, .35, 16), 0x2f6fb3, { x: -4.9, y: 2.35, rz: Math.PI / 2 }),
      part(new THREE.CylinderGeometry(1.22, 1.22, .35, 16), 0x2f6fb3, { x: 1.9, y: 2.35, rz: Math.PI / 2 }),
      part(box(.5, .4, 1.5), 0x555555, { x: -3.4, y: 1.05 }), part(box(.5, .4, 1.5), 0x555555, { x: .4, y: 1.05 }),
    ] : [
      part(box(7.8, 3.2, 2.5), 0xf4f1ea, { x: -1.6, y: 1 }), part(box(7.82, .7, 2.52), 0xe98b2a, { x: -1.6, y: 2.2 }),
    ]),
    ...wheels([3.8, -2.6, -4], 1.05, .55, .5),
  ])
}
const truckLamps = lamps(5.15, -5.55, .85, 1.1)
const truckGeos = [truckGeo(false, 0xc8312a), truckGeo(true, 0xc8312a), truckGeo(false, 0x2f6fb3), truckGeo(true, 0xf4f4f2)]
MODELS.lastbil = i => vehicle(truckGeos[i % truckGeos.length], truckLamps)

// ---------- dump trucks (Box Schakt), with a hockey club's sticker on each side of the tipper ----------
const dumperGeo = merge([
  part(box(2.6, 2.6, 2.6), 0xf2b630, { x: 3.4, y: .9 }), part(box(.2, 1.1, 2.3), GLASS, { x: 4.72, y: 2.2 }),
  part(box(9, .4, 1.8), 0x333333, { x: -.2, y: .7 }),
  part(box(6, 2.6, 2.7), 0xe0a020, { x: -1.6, y: 1.1 }), part(box(6.2, .3, 2.9), 0xb8862e, { x: -1.6, y: 3.7 }),
  part(box(5.6, .5, 2.3), 0x8f7a5a, { x: -1.6, y: 3.75 }),
  ...wheels([3.4, -2.6, -4], 1.1, .6, .55),
])
const dumperLamps = lamps(4.75, -4.65, .85, 1.1)
// stickers: IFK in red and blue, Jokerit in black and white (painted here, not the clubs' real logos)
const STICKERS = {}
const sticker = k => STICKERS[k] ??= new THREE.MeshStandardMaterial({
  roughness: .6,
  map: signTexture(k === 'jok' ? 'JOKERIT' : 'IFK', k === 'jok'
    ? { w: 256, h: 128, bg: '#111', fg: '#fff', font: '800 54px Rubik, sans-serif', border: '#d63f2e' }
    : { w: 256, h: 128, bg: '#fff', fg: '#c8312a', font: '900 78px Rubik, sans-serif', border: '#1d5fa8' }),
})
MODELS.dumper = () => {
  const g = vehicle(dumperGeo, dumperLamps), plane = new THREE.PlaneGeometry(3.4, 1.7)
  const sides = [1, -1].map(sd => { const m = new THREE.Mesh(plane, sticker('ifk')); m.position.set(-1.6, 2.4, sd * 1.37); if (sd < 0) m.rotation.y = Math.PI; g.add(m); return m })
  g.userData.setSponsor = jok => { sides.forEach(m => { m.material = sticker(jok ? 'jok' : 'ifk') }); g.userData.jokerit = !!jok }
  return g
}

const busGeo = merge([
  part(box(10.4, 2.6, 2.6), 0x2f6fb3, { y: .55 }),
  part(box(10.42, 1.1, 2.62), GLASS, { y: 1.9 }),
  part(box(10.4, .35, 2.6), 0xf4f4f2, { y: 3.1 }),
  part(box(.12, 1.7, 2.3), GLASS, { x: 5.2, y: 1.4 }),
  part(box(.12, .4, 1.6), 0xffb02e, { x: 5.22, y: 2.85 }),
  part(box(6, .25, 1.8), 0xd9dcde, { x: -1, y: 3.4 }),
  ...wheels([3.4, -3.2], 1.2, .55, .5),
])
MODELS.buss = () => vehicle(busGeo, lamps(5.25, -5.25, .95, .95))

function trainCarGeo(front) {
  const parts = [
    part(box(12.6, 3.3, 3.1), 0xf4f4f2, { y: .75 }),
    part(box(12.62, 1.1, 3.12), 0x24313a, { y: 2.2 }),
    part(box(12.62, .5, 3.12), 0xd63f2e, { y: 1.25 }),
    part(box(12.2, .5, 2.8), 0x9ba2a6, { y: 4.05 }),
    part(box(2.4, .7, 2.6), 0x333333, { x: 4.4, y: .1 }), part(box(2.4, .7, 2.6), 0x333333, { x: -4.4, y: .1 }),
  ]
  if (front) {
    parts.push(part(box(1.8, 2.6, 3.0), 0xf4f4f2, { x: 7, y: .75, sy: 1 }))
    parts.push(part(box(1.2, 1.2, 2.6), 0x24313a, { x: 7.1, y: 2.5, rz: -.5 }))
    parts.push(part(box(1.82, .5, 3.02), 0xd63f2e, { x: 7, y: 1.25 }))
    parts.push(part(box(.2, 1.4, .2), 0x444444, { x: 1, y: 4.3, rz: .6 }), part(box(.2, 1.4, .2), 0x444444, { x: 1.6, y: 4.3, rz: -.6 }), part(box(.3, .1, 2), 0x444444, { x: 1.3, y: 4.9 }))
  }
  return merge(parts)
}
const locoGeo = trainCarGeo(true), midGeo = trainCarGeo(false)
MODELS.tagCar = front => {
  const g = vehicle(front ? locoGeo : midGeo, front ? lamps(7.95, -6.35, 1, 1.1) : null)
  return g
}

// Neste's freight: a dark diesel loco and tank wagons
const freightLocoGeo = merge([
  part(box(12.6, 3.2, 3.1), 0x2b3a2f, { y: .75 }), part(box(4, 1.2, 3.12), 0x24313a, { x: 4.2, y: 2.4 }),
  part(box(12.62, .45, 3.12), 0xe4b45c, { y: 1.2 }), part(box(2.4, .7, 2.6), 0x333333, { x: 4.4, y: .1 }), part(box(2.4, .7, 2.6), 0x333333, { x: -4.4, y: .1 }),
])
const tankGeo = merge([
  part(box(12.4, .5, 2.6), 0x333333, { y: .55 }),
  part(new THREE.CylinderGeometry(1.45, 1.45, 11.6, 14).rotateZ(Math.PI / 2), 0x3b4a52, { y: 2.45 }),
  part(new THREE.CylinderGeometry(1.47, 1.47, 1.2, 14).rotateZ(Math.PI / 2), 0xe4b45c, { y: 2.45 }),
  part(cyl(.5, .5, .5, 8), 0x2a2f33, { y: 3.9 }),
  part(box(2.4, .7, 2.6), 0x333333, { x: 4.4, y: .1 }), part(box(2.4, .7, 2.6), 0x333333, { x: -4.4, y: .1 }),
])
MODELS.freight = loco => vehicle(loco ? freightLocoGeo : tankGeo, loco ? lamps(6.35, -6.35, 1, 1.1) : null)

// the cars on the roads, also parked at Kungsporten (towns.js)
export const carGeo = merge([
  part(box(4.2, .9, 1.9), 0xffffff, { y: .35 }),
  part(box(2.3, .75, 1.75), 0xffffff, { x: -.3, y: 1.25 }),
  part(box(2.35, .55, 1.78), 0x22303a, { x: -.3, y: 1.33 }),
  ...wheels([1.3, -1.3], .85, .42, .3),
])
const carLamps = lamps(2.12, -2.12, .65, .7)

// lift a centred x-axis piece more towards -x: 0 at x = +half, `lift` at x = -half
function shearUp(g, half, lift) {
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (half - p.getX(i)) / (2 * half) * lift)
  g.computeVertexNormals(); return g
}
export function planeGeo() {
  const C = (rt, rb, h, seg = 16) => new THREE.CylinderGeometry(rt, rb, h, seg).rotateZ(Math.PI / 2) // centred, along x (rt at -x)
  return merge([
    part(C(1.5, 1.5, 17), 0xf6f7f8, { x: 0 }),                                   // fuselage x -8.5 .. 8.5
    part(new THREE.SphereGeometry(1.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-Math.PI / 2).scale(1.8, 1, 1), 0xf6f7f8, { x: 8.5 }),
    part(shearUp(C(.45, 1.5, 6), 3, .95), 0xf6f7f8, { x: -11.5, y: 0 }),            // tail tapers up and back, flush with the fuselage
    part(box(15.5, .45, .1), 0x2f6fb3, { x: 0, y: .05, z: 1.47 }), part(box(15.5, .45, .1), 0x2f6fb3, { x: 0, y: .05, z: -1.47 }),
    part(box(1.1, .32, 1.7), 0x23313a, { x: 9.7, y: .85 }),                      // cockpit windows sit in the nose
    part(box(4.2, .3, 22), 0xe9ecee, { x: .5, y: -.6 }),
    part(box(2.4, .25, 7), 0xe9ecee, { x: -13, y: .6 }),                      // tailplane on the tail cone
    part(new THREE.BoxGeometry(3.2, 4.6, .3).translate(0, 2.3, 0), 0x2f6fb3, { x: -11.9, y: .75, rz: .38 }), // fin swept back, rooted in the tail
    part(C(.65, .75, 3.2, 12), 0xb8bec2, { x: 2.4, y: -1.25, z: 4.6 }), part(C(.65, .75, 3.2, 12), 0xb8bec2, { x: 2.4, y: -1.25, z: -4.6 }),
    part(box(.5, .7, .3), 0xb8bec2, { x: 2.4, y: -.9, z: 4.6 }), part(box(.5, .7, .3), 0xb8bec2, { x: 2.4, y: -.9, z: -4.6 }),
    part(box(.6, 1.2, .5), 0x333333, { x: 6, y: -2.2 }), part(box(.8, 1.2, .5), 0x333333, { x: -.5, y: -2.2, z: 1.4 }), part(box(.8, 1.2, .5), 0x333333, { x: -.5, y: -2.2, z: -1.4 }),
  ])
}

// trapezoid speed profile: distance covered after time t over a leg of length D
function legTime(D, V, A) { const ta = V / A; return D > V * ta ? D / V + ta : 2 * Math.sqrt(D / A) }
function legPos(D, V, A, t) {
  const T = legTime(D, V, A), ta = Math.min(V / A, T / 2), vm = A * ta
  if (t <= 0) return 0
  if (t >= T) return D
  if (t < ta) return .5 * A * t * t
  if (t > T - ta) return D - .5 * A * (T - t) ** 2
  return .5 * A * ta * ta + vm * (t - ta)
}

const _p = [0, 0, 0], _q = [0, 0, 0]
// put obj between two points on a path at s±wb/2, offset sideways
export function poseOnPath(obj, path, s, off, wb, dir) {
  path.side(s - dir * wb / 2, off, _p); path.side(s + dir * wb / 2, off, _q)
  obj.position.set((_p[0] + _q[0]) / 2, (_p[1] + _q[1]) / 2, (_p[2] + _q[2]) / 2)
  const dx = _q[0] - _p[0], dy = _q[1] - _p[1], dz = _q[2] - _p[2]
  obj.rotation.set(0, -Math.atan2(dz, dx), Math.atan2(dy, Math.hypot(dx, dz)))
}

const GOLD = .6180339887
export function buildVehicles(L, scene, infra, rail, emit, hooks) {
  const root = new THREE.Group()
  scene.add(root)
  const all = [] // pickable { obj, kind }
  // blocked(x, z): has this spot turned to paperclips? A vehicle that gets there is stuck for good, knocked askew
  let blocked = null, calm = false
  const stuckAt = (o, v) => {
    if (v.stuck || !blocked?.(o.position.x, o.position.z)) return !!v.stuck
    v.stuck = true
    o.rotation.x += (Math.random() - .5) * .9; o.rotation.z += (Math.random() - .5) * .7; o.rotation.y += (Math.random() - .5) * 1.4
    if (!calm) emit.burst(o.position.x, o.position.y + 2, o.position.z, 10, { color: 0xffe08a, size: 1.2, life: .7, rise: 6, speed: 10, bright: true, alpha: 1 })
    return true
  }

  // ----- the E18 blockade: traffic queues up behind it -----
  // gate: { x, z } of the blockade while it stands, else null. Every vehicle keeps a clock of its own (tc):
  // a held vehicle's clock stops, and once the road is open it runs a little fast until it is back on time,
  // so the queue spreads out again without anyone overtaking anyone.
  let gate = null
  const gateS = new Map()
  const sOnPath = path => {
    if (!gate || !path.e18) return null
    const key = path.id ?? path
    if (!gateS.has(key)) {
      let bi = 0, bd = 1e9
      for (let i = 0; i < path.n; i++) { const d = Math.hypot(path.x[i] - gate.x, path.z[i] - gate.z); if (d < bd) { bd = d; bi = i } }
      gateS.set(key, bd < 14 ? path.s[bi] : null)
    }
    return gateS.get(key)
  }
  // items: { s, sN, dir } now and where they would go this frame; sets hold on those that must wait
  function queue(path, items, stop, gap) {
    const sB = sOnPath(path)
    if (sB == null) return
    for (const dir of [1, -1]) {
      const q = items.filter(it => it.dir === dir && (sB - it.s) * dir > -1 && (sB - it.s) * dir < 700).sort((a, b) => (sB - a.s) * dir - (sB - b.s) * dir)
      let min = stop
      for (const it of q) {
        const d = (sB - it.s) * dir, dN = (sB - it.sN) * dir
        // one that was already past the stop line when the tractors came drives on
        if (dN < min && d >= min - 1.5) it.hold = true
        min = Math.max(stop, (it.hold ? d : dN) + gap)
      }
    }
  }
  const catchUp = (tc, t, dt) => Math.min(t, tc + dt * (1 + clamp((t - tc) * .05, 0, .45)))

  // ----- road fleets that shuttle back and forth -----
  // back: a different way home (the trucks leave the E18 by an off-ramp); without it they drive back the same way
  function shuttle(kind, path, make, { speed, dwell, wb, max }, back = null) {
    const list = []
    let lastT = null
    const T = path.len / speed + dwell, T1 = back ? back.len / speed + dwell : T
    const A = .08
    const ease = u => u < A ? u * u / (2 * A) / (1 - A) : u > 1 - A ? 1 - (1 - u) ** 2 / (2 * A) / (1 - A) : (u - A / 2) / (1 - A)
    return {
      kind, list,
      set(n) {
        n = Math.min(n, max)
        while (list.length < n) {
          const i = list.length, obj = make(i)
          Object.assign(obj.userData, { kind, born: performance.now() / 1000 })
          root.add(obj); all.push(obj)
          list.push({ obj, off: ((i * GOLD) % 1) * (T + T1), leg: -1 })
        }
        while (list.length > n) { const v = list.pop(); root.remove(v.obj); all.splice(all.indexOf(v.obj), 1) }
      },
      update(t, still) {
        const dt = Math.max(0, t - (lastT ?? t)); lastT = t
        const sAt = (v, tc) => {
          const tau = still ? v.off : (tc + v.off) % (T + T1), leg = tau < T ? 0 : 1, tl = leg ? tau - T : tau, TL = leg ? T1 : T
          const u = ease(clamp((tl - dwell) / (TL - dwell), 0, 1))
          if (back) return leg ? { s: u * back.len, dir: 1, leg, P: back } : { s: u * path.len, dir: 1, leg, P: path }
          return { s: leg ? (1 - u) * path.len : u * path.len, dir: leg ? -1 : 1, leg, P: path }
        }
        const items = []
        for (const v of list) {
          if (v.stuck) continue
          v.tc ??= t
          const tcN = catchUp(v.tc, t, dt), a = sAt(v, v.tc), b = sAt(v, tcN)
          items.push({ v, tcN, s: a.s, sN: a.P === b.P ? b.s : a.s, dir: a.dir, P: a.P, hold: false })
        }
        if (gate && !still) for (const P of back ? [path, back] : [path]) queue(P, items.filter(it => it.P === P), 16, wb + 4)
        for (const it of items) {
          const v = it.v
          if (!it.hold) v.tc = it.tcN
          const { s, dir, leg, P } = sAt(v, v.tc)
          poseOnPath(v.obj, P, s, P.laneAt(s) * dir, wb, dir)
          const age = t - v.obj.userData.born
          v.obj.scale.setScalar(age < .6 ? smooth(0, .6, age) : 1)
          if (stuckAt(v.obj, v)) continue
          if (v.leg !== -1 && v.leg !== leg && !still) hooks.onTrip(kind, v.obj.position)
          v.leg = leg
        }
      },
    }
  }
  // ----- a fleet that goes somewhere different every trip -----
  // paths: { name: Path } that all start at the same place (home). Each vehicle drives out along one, waits a moment,
  // drives back, and picks another at random. Slows down near either end. onHome(v): called each time one is home.
  function roam(kind, paths, make, { speed, dwell, wb, max, onHome }) {
    const list = [], all_ = Object.values(paths)
    let jobP = null, jobT = 0, mode = 'work'
    // the coffee break: parked in a row in front of Biltema, facing the store; 'tired': stopped where they are
    const lot = i => [SITES.biltema[0] - 10.6 + (i % 8) * 3.6, SITES.biltema[1] + 6 + Math.floor(i / 8) * 7]
    const pick = () => jobP || all_[Math.floor(Math.random() * all_.length)]
    return {
      kind, list,
      // job(P, secs): every trip goes along P for that long (a building site), then back to random ones
      job(P, secs) { jobP = P; jobT = secs },
      mode(m) {
        if (m === mode) return
        // off to Biltema, and back on the road: each pops up where it goes
        if (m === 'break' || mode === 'break') for (const v of list) v.obj.userData.born = performance.now() / 1000
        mode = m
      },
      set(n) {
        n = Math.min(n, max)
        while (list.length < n) {
          const obj = make(), P = pick()
          Object.assign(obj.userData, { kind, born: performance.now() / 1000 })
          root.add(obj); all.push(obj)
          list.push({ obj, P, s: Math.random() * P.len, dir: Math.random() < .5 ? 1 : -1, wait: 0 })
        }
        while (list.length > n) { const v = list.pop(); root.remove(v.obj); all.splice(all.indexOf(v.obj), 1) }
      },
      update(t, still, dt) {
        if (jobP && !still && (jobT -= dt) <= 0) jobP = null
        list.forEach((v, i) => {
          if (v.stuck) return
          const age = t - v.obj.userData.born
          v.obj.scale.setScalar(age < .6 ? smooth(0, .6, age) : 1)
          if (mode === 'break') {
            const [x, z] = lot(i)
            v.obj.position.set(x, L.height(x, z) + .1, z); v.obj.rotation.set(0, Math.PI, 0)
            return
          }
          if (!still && mode === 'work') {
            if (v.wait > 0) v.wait -= dt
            else {
              const ends = Math.min(v.s, v.P.len - v.s)
              v.s += v.dir * speed * dt * clamp(ends / 14, .3, 1)
              if (v.dir > 0 && v.s >= v.P.len) { v.s = v.P.len; v.dir = -1; v.wait = dwell; hooks.onTrip(kind, v.obj.position) }
              else if (v.dir < 0 && v.s <= 0) { v.s = 0; v.dir = 1; v.wait = dwell; v.P = pick(); onHome?.(v) }
            }
          }
          poseOnPath(v.obj, v.P, v.s, v.P.laneAt(v.s) * v.dir, wb, v.dir)
          stuckAt(v.obj, v)
        })
      },
    }
  }
  // a fleet with no route on this map (Lovisa has no depot, Box Schakt or bus line): never drives
  const idle = kind => ({ kind, list: [], set() {}, update() {}, job() {}, mode() {} })
  const trucks = infra.routes.lastbil ? shuttle('lastbil', infra.routes.lastbil, i => MODELS.lastbil(i), { speed: 24, dwell: 3, wb: 7, max: 14 }, infra.routes.lastbilHem) : idle('lastbil')
  // Box Schakt's dump trucks. jok: which of them (by purchase order) carry Jokerit's sticker; once Jokerit is bankrupt
  // (bust) they keep it until they are next back at the yard. destroy(i): Pedro sabotages truck i: it leaves the fleet
  // at once (game.js has already taken it off the count, and moved the later ones up), burns where it stands for
  // WRECK seconds and is gone.
  let jokBust = false
  const WRECK = 14, wrecks = []
  const dumpers = infra.routes.dumpers ? roam('dumper', infra.routes.dumpers, () => MODELS.dumper(), {
    speed: 20, dwell: 5, wb: 6, max: 8,
    // back at the yard: Jokerit's sticker comes off once the club is gone
    onHome(v) { if (jokBust && v.obj.userData.jokerit) v.obj.userData.setSponsor(false) },
  }) : idle('dumper')
  dumpers.sponsors = (jok, bust) => {
    jokBust = !!bust
    dumpers.list.forEach((v, i) => {
      const ud = v.obj.userData
      if (!v.sponsored) { v.sponsored = true; ud.setSponsor(jok.includes(i) && !bust) }
      else if (!bust && jok.includes(i) && !ud.jokerit) ud.setSponsor(true)
    })
  }
  const charred = new THREE.MeshStandardMaterial({ color: 0x2a2624, roughness: 1 })
  dumpers.destroy = i => {
    const v = dumpers.list[i]
    if (!v) return null
    dumpers.list.splice(i, 1); all.splice(all.indexOf(v.obj), 1)
    const o = v.obj
    // pushed onto the verge, out of the other trucks' way
    o.position.x += Math.sin(o.rotation.y) * 6; o.position.z += Math.cos(o.rotation.y) * 6; o.position.y -= .3
    const { x, y, z } = o.position
    o.traverse(m => { if (m.isMesh) m.material = charred })
    o.rotation.z += .12
    emit.burst(x, y + 2, z, 26, { color: 0xff8a2a, size: 2.4, grow: 5, life: 1.2, rise: 8, speed: 12, bright: true, alpha: 1 })
    const fire = emit.add({ x, y: y + 3, z, rate: 10, size: 2, grow: 3, life: .9, color: 0xff9a3a, rise: 6, drift: 1, alpha: .9, bright: true, on: true })
    const smoke = emit.add({ x, y: y + 4, z, rate: 6, size: 3, grow: 12, life: 3.5, color: 0x3a3532, rise: 5, drift: 2, alpha: .6, on: true })
    wrecks.push({ o, fire, smoke, t: 0 })
    return o.position
  }
  const updateWrecks = dt => {
    for (let k = wrecks.length - 1; k >= 0; k--) {
      const w = wrecks[k]
      w.t += dt
      if (w.t > WRECK * .6) w.fire.on = false
      if (w.t > WRECK) { emit.remove(w.fire); emit.remove(w.smoke); root.remove(w.o); wrecks.splice(k, 1) }
    }
  }
  const buses = infra.routes.buss ? shuttle('buss', infra.routes.buss, () => MODELS.buss(), { speed: 20, dwell: 4, wb: 6.6, max: 8 }) : idle('buss')

  // ----- tractors working the fields around Tjusterby (or round the map's home) -----
  const [hx0, hz0] = L.map.home
  const fields = L.fields.filter(f => f.w > 28 && f.d > 20).sort((a, b) => Math.hypot(a.x - hx0, a.z - hz0) - Math.hypot(b.x - hx0, b.z - hz0))
  const tractors = []
  let turbo = false
  const tractorFleet = {
    set(n) {
      n = Math.min(n, 18, fields.length)
      while (tractors.length < n) {
        const i = tractors.length, f = fields[i], obj = MODELS.traktor()
        obj.userData = { kind: 'traktor', born: performance.now() / 1000 }
        root.add(obj); all.push(obj)
        const a = f.w / 2 - 5, b = f.d / 2 - 4
        tractors.push({ obj, f, a, b, w: 3.2 / Math.sqrt((a * a + b * b) / 2), ph: i * 1.7, puff: 0 })
      }
      while (tractors.length > n) { const v = tractors.pop(); root.remove(v.obj); all.splice(all.indexOf(v.obj), 1) }
    },
    update(t, still, dt) {
      for (const v of tractors) {
        if (v.stuck) continue
        const th = v.ph + (still ? 0 : t * v.w), c = Math.cos(v.f.a), s = Math.sin(v.f.a)
        const u = Math.cos(th) * v.a, w = Math.sin(th) * v.b, du = -Math.sin(th) * v.a, dw = Math.cos(th) * v.b
        const x = v.f.x + u * c - w * s, z = v.f.z + u * s + w * c, dx = du * c - dw * s, dz = du * s + dw * c
        const l = Math.hypot(dx, dz), fx = dx / l * 1.6, fz = dz / l * 1.6
        const yf = L.height(x + fx, z + fz), yr = L.height(x - fx, z - fz)
        v.obj.position.set(x, (yf + yr) / 2, z)
        v.obj.rotation.set(0, -Math.atan2(dz, dx), Math.atan2(yf - yr, 3.2))
        if (stuckAt(v.obj, v)) continue
        const age = t - v.obj.userData.born
        v.obj.scale.setScalar(age < .6 ? smooth(0, .6, age) : 1)
        if (!still && (v.puff -= dt) < 0) {
          v.puff = turbo ? .25 : .9
          emit.puff(x + fx * .8, v.obj.position.y + 4.2, z + fz * .8, { size: turbo ? 2.4 : 1.4, grow: 5, life: 1.6, color: turbo ? 0x555555 : 0x9a9a9a, rise: 3 })
        }
      }
    },
    setTurbo(on) { turbo = on },
  }

  // ----- background traffic (instanced) -----
  const r = rng(99), cars = []
  // same speed for everyone on one lane, evenly spaced, so nobody drives through anybody
  infra.routes.cars.forEach((path, k) => {
    for (const dir of [1, -1]) {
      // the E18 (route 0) is busy, the rest get a car every 200 units or so
      const n = Math.ceil((k ? Math.max(2, path.len / 200) : 14) / 2), v = (k ? 15 : 26) + (dir > 0 ? 0 : 1.5), ph = r()
      for (let i = 0; i < n; i++) cars.push({ path, s0: ((i + ph + r() * .3) / n) * path.len, dir, v })
    }
  })
  // at night only the cars with k below the night's share drive (see updateCars)
  const rk = rng(101)
  for (const c of cars) c.k = rk()
  const carMesh = new THREE.InstancedMesh(carGeo, MAT.vcShiny, cars.length)
  const carLampF = new THREE.InstancedMesh(carLamps.front, MAT.lamp, cars.length)
  const carLampR = new THREE.InstancedMesh(carLamps.rear, MAT.red, cars.length)
  const palette = [0xc8312a, 0xf4f4f2, 0x2f6fb3, 0x1d1f21, 0x9aa3a8, 0xe4b45c, 0x3d7a4d, 0x7a2f5a, 0xdfe4e6]
  cars.forEach((c, i) => carMesh.setColorAt(i, new THREE.Color(r.pick(palette))))
  carMesh.castShadow = true
  // these move every frame: nothing else (the flood in Hammars) should touch their instances
  carMesh.userData.dynamic = carLampF.userData.dynamic = carLampR.userData.dynamic = true
  root.add(carMesh, carLampF, carLampR)
  const dummy = new THREE.Object3D(); dummy.rotation.order = 'YZX'
  // share: how many of the cars are out (1 by day, fewer at night). A car only comes or goes where nobody sees it:
  // at the end of its route, where it has shrunk to nothing, or where unseen(position) says so
  let carT = null
  function updateCars(t, share, still, unseen) {
    const dt = Math.max(0, t - (carT ?? t)); carT = t
    const sAt = (c, tc) => { const L0 = c.path.len; return (((c.s0 + c.dir * c.v * tc) % L0) + L0) % L0 }
    for (const c of cars) { c.tc ??= t; c.tcN = still ? 0 : catchUp(c.tc, t, dt); c.hold = false }
    if (gate && !still) {
      for (const path of infra.routes.cars) if (path.e18) {
        const items = cars.filter(c => c.path === path && c.on && !c.stuck).map(c => ({ c, s: sAt(c, c.tc), sN: sAt(c, c.tcN), dir: c.dir, hold: false }))
        queue(path, items, 15, 6.5)
        for (const it of items) it.c.hold = it.hold
      }
    }
    cars.forEach((c, i) => {
      if (c.stuck) return
      if (!c.hold) c.tc = still ? 0 : c.tcN
      const L0 = c.path.len, s = sAt(c, c.tc)
      poseOnPath(dummy, c.path, s, c.path.laneAt(s) * (c.dir > 0 ? 1 : -1), 2.6, c.dir)
      const size = smooth(0, 8, s) * smooth(0, 8, L0 - s)
      if (c.on !== (c.k < share) && (c.on === undefined || still || size < .15 || unseen?.(dummy.position))) c.on = c.k < share
      dummy.scale.setScalar(c.on ? size : 0)
      if (c.on) stuckAt(dummy, c)
      dummy.updateMatrix()
      carMesh.setMatrixAt(i, dummy.matrix); carLampF.setMatrixAt(i, dummy.matrix); carLampR.setMatrixAt(i, dummy.matrix)
    })
    carMesh.instanceMatrix.needsUpdate = carLampF.instanceMatrix.needsUpdate = carLampR.instanceMatrix.needsUpdate = true
  }

  // ----- trains on Östbanan -----
  const trains = []
  const CAR = 13.2, V = 38, ACC = 7, HID = 7
  let stops = [] // arc lengths of the platform centres: Borgå, and Tjusterby C once it exists
  let schedule = null
  function makeSchedule(nCars) {
    const P = rail.path, Lr = P.len, ps = rail.portalS, len = nCars * CAR
    const start = ps - HID - 1, end = Lr - ps + HID + len + 1
    const legs = [] // each { from, to, T } or { wait }
    const run = (a, b) => legs.push({ from: a, to: b, T: legTime(Math.abs(b - a), V, ACC) })
    const wait = (T, at, event) => legs.push({ wait: T, at, event })
    // eastbound, the front leads; arc length refers to the front of the train
    const east = stops.toSorted((a, b) => a - b)
    let at = start
    for (const s of east) { run(at, s + len / 2); wait(5, s + len / 2, 'station'); at = s + len / 2 }
    run(at, end)
    wait(2.5, end, 'east')
    // westbound
    const startW = Lr - start, endW = Lr - end
    at = startW
    for (const s of east.toReversed()) { run(at, s - len / 2); wait(5, s - len / 2, 'station'); at = s - len / 2 }
    run(at, endW)
    wait(2.5, endW, 'west')
    let T = 0
    for (const l of legs) { l.t0 = T; T += l.wait ?? l.T }
    return { legs, T, len, nCars, half: legs.length / 2 }
  }
  function trainState(tt) {
    const S = schedule, tau = ((tt % S.T) + S.T) % S.T
    for (let i = 0; i < S.legs.length; i++) {
      const l = S.legs[i]
      if (tau < l.t0 + (l.wait ?? l.T)) {
        const east = i < S.half
        if (l.wait !== undefined) return { s: l.at, east, leg: i }
        const d = legPos(Math.abs(l.to - l.from), V, ACC, tau - l.t0)
        return { s: l.from + Math.sign(l.to - l.from) * d, east, leg: i }
      }
    }
    return { s: 0, east: true, leg: 0 }
  }
  const trainFleet = {
    set(n, nCars = 3) {
      n = Math.min(n, 4)
      if (!schedule || schedule.nCars !== nCars) schedule = makeSchedule(nCars)
      while (trains.length < n) {
        const i = trains.length, cars = []
        for (let k = 0; k < nCars; k++) {
          const front = k === 0 || k === nCars - 1, o = MODELS.tagCar(front)
          if (k === nCars - 1) o.children.forEach(c => { c.rotation.y = Math.PI })
          o.userData = { kind: 'tag', train: i }
          root.add(o); all.push(o); cars.push(o)
        }
        trains.push({ cars, off: ((i * GOLD) % 1) * schedule.T, leg: -1 })
      }
      while (trains.length > n) { const tr = trains.pop(); tr.cars.forEach(o => { root.remove(o); all.splice(all.indexOf(o), 1) }) }
    },
    // Neste's contracts: the first n trains run as freight (a diesel loco and tank wagons) on the same timetable
    setFreight(n) {
      trains.forEach((tr, i) => {
        const f = i < n
        if (!!tr.freight === f) return
        tr.freight = f
        tr.cars.forEach((o, k) => {
          const front = k === 0 || k === tr.cars.length - 1
          o.children[0].geometry = f ? (k === 0 ? freightLocoGeo : tankGeo) : front ? locoGeo : midGeo
          o.userData.kind = f ? 'gods' : 'tag'
        })
      })
    },
    setStops(s) { if (s.join() === stops.join()) return; stops = s; if (schedule) schedule = makeSchedule(schedule.nCars) },
    update(t, still) {
      if (!schedule) return
      const P = rail.path, Lr = P.len, ps = rail.portalS
      for (const tr of trains) {
        if (tr.stuck) continue
        const st = trainState(still ? tr.off + 12 : t + tr.off)
        const dir = st.east ? 1 : -1, off = 2.4 * dir
        tr.cars.forEach((o, k) => {
          const sc = st.s - dir * (k + .5) * CAR
          o.visible = sc > ps - HID && sc < Lr - ps + HID
          if (o.visible) poseOnPath(o, P, sc, off, CAR * .68, dir)
        })
        // a train that runs into the paperclips derails: every car stays where it is, askew
        if (tr.cars.some(o => o.visible && blocked?.(o.position.x, o.position.z))) { tr.stuck = true; tr.cars.forEach(o => { if (o.visible) stuckAt(o, { stuck: false }) || (o.rotation.y += (Math.random() - .5) * .6) }); continue }
        if (tr.leg !== st.leg && tr.leg !== -1 && !still) {
          const l = schedule.legs[st.leg]
          if (l.wait !== undefined && l.event === 'station') hooks.onTrip('tag', tr.cars[1].position)
          else if (l.wait !== undefined) { const q = P.at(l.event === 'east' ? Lr - ps : ps); hooks.onTrip('tag', { x: q[0], y: q[1] + 6, z: q[2] }) }
        }
        tr.leg = st.leg
      }
    },
  }

  // ----- the plane -----
  let plane = null
  function buildPlaneRoute() {
    const g = L.airH + 2.3
    const R = (u, alt, v = 0) => { const [x, z] = fromRunway(u, v); return [x, g + alt, z] }
    const W = (x, alt, z) => [x, g + alt, z]
    // [point, speed]
    const K = [
      [R(-86, 0), 3], [R(-60, 0), 14], [R(0, 0), 34], [R(40, 0), 42], [R(90, 6), 46], [R(170, 22), 48],
      [W(500, 50, 70), 50], [W(660, 66, 220), 52], [W(720, 74, 420), 54], [W(600, 72, 650), 54], [W(380, 70, 760), 54],
      [W(140, 66, 700), 54], [W(-20, 60, 520), 52], [W(-90, 54, 260), 50], [R(-330, 44), 46], [R(-230, 26), 40], [R(-150, 10), 36],
      [R(-95, 1.5), 32], [R(-70, 0), 28], [R(-20, 0), 16], [R(30, 0), 8], [R(52, 0, -6), 6], [R(46, 0, -18), 6],
      [R(20, 0, -24), 7], [R(-60, 0, -24), 7], [R(-88, 0, -18), 5], [R(-96, 0, -6), 4],
    ].map(k => Array.isArray(k[0]) ? k : [k, 50])
    const curve = new THREE.CatmullRomCurve3(K.map(([p]) => new THREE.Vector3(...p)), true, 'centripetal')
    const N = 3000, pts = curve.getSpacedPoints(N)
    // speed per sample: from the nearest control point, smoothed
    const ctrlIdx = K.map(([p]) => { let bi = 0, bd = 1e18; pts.forEach((q, i) => { const d = q.distanceToSquared(new THREE.Vector3(...p)); if (d < bd) { bd = d; bi = i } }); return bi })
    const spd = new Float32Array(N + 1)
    for (let c = 0; c < K.length; c++) {
      const i0 = ctrlIdx[c], i1 = c + 1 < K.length ? ctrlIdx[c + 1] : N, v0 = K[c][1], v1 = K[(c + 1) % K.length][1]
      for (let i = i0; i <= i1 && i <= N; i++) spd[i] = lerp(v0, v1, i1 > i0 ? (i - i0) / (i1 - i0) : 0)
    }
    const time = new Float32Array(N + 1)
    for (let i = 1; i <= N; i++) time[i] = time[i - 1] + pts[i].distanceTo(pts[i - 1]) / Math.max(2, (spd[i] + spd[i - 1]) / 2)
    return { pts, time, T: time[N] + 3, N }
  }
  const planeFleet = {
    show(on) {
      if (on && !plane) {
        const obj = vehicle(planeGeo(), null)
        obj.userData = { kind: 'flyg' }
        const strobe = new THREE.Mesh(new THREE.SphereGeometry(.4, 6, 4), MAT.red)
        strobe.position.set(-14, 6, 0)
        obj.add(strobe)
        root.add(obj); all.push(obj)
        plane = { obj, route: buildPlaneRoute(), yaw: 0, t0: null }
      }
      if (!on && plane) { root.remove(plane.obj); all.splice(all.indexOf(plane.obj), 1); plane = null }
    },
    // seconds since the start of the current take-off roll
    update(t, still) {
      if (!plane) return
      const R = plane.route
      if (plane.t0 === null) plane.t0 = t
      let tau = still ? R.time[Math.floor(R.N * .3)] : (t - plane.t0) % R.T
      tau = Math.min(tau, R.time[R.N])
      let lo = 0, hi = R.N
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (R.time[m] <= tau) lo = m; else hi = m }
      const a = R.pts[lo], b = R.pts[Math.min(R.N, lo + 1)], f = (tau - R.time[lo]) / Math.max(1e-6, R.time[hi] - R.time[lo])
      plane.obj.position.lerpVectors(a, b, clamp(f, 0, 1))
      const c = R.pts[Math.min(R.N, lo + 8)], d = R.pts[Math.max(0, lo - 8)]
      const dx = c.x - d.x, dy = c.y - d.y, dz = c.z - d.z
      const yaw = -Math.atan2(dz, dx)
      let dyaw = yaw - plane.yaw
      while (dyaw > Math.PI) dyaw -= Math.PI * 2
      while (dyaw < -Math.PI) dyaw += Math.PI * 2
      plane.yaw = yaw
      const air = plane.obj.position.y - (L.airH + 2.3) > 1
      plane.bank = lerp(plane.bank || 0, air ? clamp(-dyaw * 22, -.6, .6) : 0, .08)
      plane.obj.rotation.set(plane.bank, yaw, Math.atan2(dy, Math.hypot(dx, dz)))
    },
    get obj() { return plane?.obj },
  }

  // ----- the gravel run to Hax (go): one dump truck out along routes.hax and back in `dur` seconds, bouncing on the
  // unpaved Hax road; break(): it breaks down where it is, smokes, and is towed away (hidden) after BROKEN seconds
  const BROKEN = 20
  const hx = { obj: null, P: infra.routes.hax, t0: 0, dur: 0, broke: 0, smoke: null, paved: false }
  // where it breaks down: well along the Hax road itself, whatever the clock says
  const brokeS = hx.P ? (() => { const i = hx.P.ids.indexOf('r12'), s0 = i < 0 ? 0 : hx.P.s[i]; return s0 + (hx.P.len - s0) * .6 })() : 0
  const hax = {
    go(dur) {
      if (!hx.P) return
      if (!hx.obj) {
        hx.obj = MODELS.dumper(); hx.obj.userData.setSponsor?.(false)
        Object.assign(hx.obj.userData, { kind: 'dumper', born: -10 })
        root.add(hx.obj); all.push(hx.obj)
      }
      if (hx.smoke) { emit.remove(hx.smoke); hx.smoke = null }
      hx.obj.visible = true; hx.t0 = performance.now() / 1000; hx.dur = dur; hx.broke = 0
    },
    break() {
      if (!hx.obj?.visible || hx.broke) return null
      hx.broke = BROKEN
      poseOnPath(hx.obj, hx.P, brokeS, hx.P.laneAt(brokeS), 6, 1)
      const { x, y, z } = hx.obj.position
      emit.burst(x, y + 1, z, 16, { color: 0x6a6158, size: 2, grow: 4, life: 1, rise: 4, speed: 8, alpha: .8 })
      hx.smoke = emit.add({ x, y: y + 3, z, rate: 5, size: 2.4, grow: 9, life: 3, color: 0x57524c, rise: 4, drift: 1.5, alpha: .55, on: true })
      hx.obj.rotation.z += .14; hx.obj.position.y -= .35
      return hx.obj.position
    },
    pave(on) { hx.paved = !!on },
    update(t, dt, still) {
      const o = hx.obj
      if (!o?.visible) return
      if (hx.broke) {
        if (!still && (hx.broke -= dt) <= 0) { emit.remove(hx.smoke); hx.smoke = null; o.visible = false; hx.broke = 0; hx.dur = 0 }
        return
      }
      // timed by the clock, like the job itself in game.js, so a slow frame rate doesn't leave it behind
      const tt = performance.now() / 1000 - hx.t0
      if (tt >= hx.dur) { o.visible = false; hx.dur = 0; return }
      const half = hx.dur / 2, out = tt < half, u = out ? tt / half : (tt - half) / half
      const s = hx.P.len * (out ? smooth(0, 1, u) : 1 - smooth(0, 1, u)), dir = out ? 1 : -1
      poseOnPath(o, hx.P, s, hx.P.laneAt(s) * dir, 6, dir)
      // the potholes
      if (!hx.paved && hx.P.ids[hx.P.index(s)] === 'r12') {
        o.position.y += Math.abs(Math.sin(t * 14)) * .4
        o.rotation.z += Math.sin(t * 9) * .08; o.rotation.x += Math.sin(t * 11.5) * .05
      }
    },
  }

  return {
    all, trucks, buses, dumpers, hax, tractors: tractorFleet, trains: trainFleet, plane: planeFleet,
    // blocked(x, z): where vehicles get stuck (the paperclip front), or null
    // night: 0 by day, 1 at night; it thins out the background traffic (unseen: see updateCars)
    update(t, dt, still, blockedAt = null, night = 0, unseen = null) {
      blocked = blockedAt; calm = still
      trucks.update(t, still); buses.update(t, still); dumpers.update(t, still, dt); hax.update(t, dt, still); updateWrecks(dt); tractorFleet.update(t, still, dt); trainFleet.update(t, still)
      updateCars(still ? 0 : t, lerp(1, .3, night), still, unseen); planeFleet.update(t, still)
    },
    // the E18 blockade: { x, z } while it stands, null when the road is open
    setGate(g) {
      if (g && gate && g.x === gate.x && g.z === gate.z) return
      gate = g; gateS.clear()
    },
    // a new game: everything drives again
    unstick() {
      for (const v of [...trucks.list, ...buses.list, ...dumpers.list, ...tractors, ...cars, ...trains]) v.stuck = false
    },
  }
}
