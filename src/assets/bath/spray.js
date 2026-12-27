// Water in the air in the simhall (issue #427): the falls between the pools, the showers' jets, the steam in the steam
// baths and over the warm pools. Sheets and soft clouds; nothing here casts a shadow.
import * as THREE from 'three/webgpu'
import { attribute, positionView, smoothstep, texture, uniform, uv, varying, vec2, vec3, vec4 } from 'three/tsl'
import { UP } from '../../world/bath/bathplan.js'
import { probeCoords } from './kit.js'
import { WATERS } from './surfaces.js'

export function buildSpray(S) {
  const group = new THREE.Group(), rooms = {}, own = [], { time } = S.uniforms
  // a sheet of falling water: u across it, v down it in metres, thin: how much air there is in it
  const sheets = {}
  function sheet(room, rows, across, { thin = .2, seg = 24 } = {}) { // rows: v => [x offset out, y]; across: u => place
    const L = sheets[room] ??= { pos: [], uv: [], nor: [], air: [], idx: [] }, at = L.pos.length / 3
    let v = 0, last = null
    rows.forEach((r, j) => {
      if (last) v += Math.hypot(r[0] - last[0], r[1] - last[1]); last = r
      const p = rows[Math.max(0, j - 1)], q = rows[Math.min(rows.length - 1, j + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
      for (let i = 0; i <= seg; i++) { const c = across(i / seg, r[0]); L.pos.push(c.x, r[1], c.z); L.nor.push(c.nx * -(q[1] - p[1]) / l, Math.max(.05, (q[0] - p[0]) / l), c.nz * -(q[1] - p[1]) / l); L.uv.push(c.u, v); L.air.push(Math.min(1, thin + j / rows.length * .5), i === 0 || i === seg ? (c.round ? 1 : 0) : 1) }
      if (j) for (let i = 0; i < seg; i++) { const a = at + (j - 1) * (seg + 1) + i, b = a + seg + 1; L.idx.push(a, b, a + 1, a + 1, b, b + 1) }
    })
  }
  const fall = (y0, y1, out, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [out * t, y0 - (y0 - y1) * t * t] })
  const south = (x0, x1, z, dir) => (u, o) => ({ x: x0 + (x1 - x0) * u, z: z + dir * o, nx: 0, nz: dir, u: u * (x1 - x0) })
  sheet('hall', fall(UP - .125, -.14, .62), south(-46.6, -35.2, -26.52, -1), { thin: .1, seg: 60 })
  sheet('hall', [[0, 8.97], [1.2, 8.96], [2.4, 8.94], ...fall(8.94, -.14, 1.3, 20).map(([o, y]) => [2.4 + o, y])], south(-44.6, -42.2, -51, 1), { thin: .3 })
  sheet('hall', [[0, 3.1], [.9, 3.1], [1.8, 3.08], ...fall(3.08, 1.46, .55).map(([o, y]) => [1.8 + o, y])], south(38.7, 42.3, -22.3, 1), { thin: .12, seg: 36 })
  sheet('hall', fall(1.84, -.14, .16), (u, o) => { const a = u * Math.PI * 2, r = 1.37 + o; return { x: 14 + Math.cos(a) * r, z: -21 + Math.sin(a) * r, nx: Math.cos(a), nz: Math.sin(a), u: u * 8.5, round: true } }, { thin: .25, seg: 48 })
  sheet('vita', [[-.3, 1.89], ...Array.from({ length: 19 }, (_, i) => { const u = i / 18; return [u * 4.1, 1.975 - 2.1 * u * u * (3 - 2 * u)] })], south(.36, 5.14, 23, -1), { thin: .05, seg: 40 })
  // the rain forest's: a great one from the cleft, and two thin ones from the ledges beside it
  sheet('djungel', [[0, 4.95], [.4, 4.95], ...fall(4.92, -.14, .95, 18).map(([o, y]) => [.4 + o, y])], south(-106.7, -103.4, -89.35, 1), { thin: .16, seg: 44 })
  sheet('djungel', fall(3.3, -.14, .55), south(-109, -107.9, -88.75, 1), { thin: .34, seg: 16 }); sheet('djungel', fall(2.7, -.14, .5), south(-102.2, -101, -88.7, 1), { thin: .34, seg: 16 })
  const fallMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }); fallMat.forceSinglePass = true; own.push(fallMat)
  { // strands, each falling at its own pace; light comes through it as through milk
    const air = varying(attribute('air', 'vec2')), p = uv(), run = time.mul(.72), W = (a, b, s) => texture(S.waveTex, vec2(p.x.mul(a), p.y.mul(b).sub(run.mul(s)))).r
    const strands = W(.62, .085, .2).mul(.5).add(W(1.7, .16, .36).mul(.32)).add(W(4.3, .5, .8).mul(.18)), body = smoothstep(air.x.mul(.5).add(.2), air.x.mul(.35).add(.68), strands)
    fallMat.colorNode = vec4(vec3(.8, .95, .97).mul(S.irradiance).mul(strands.mul(.42).add(.12)), 1)
    fallMat.opacityNode = body.mul(.66).add(.12).mul(smoothstep(0, .6, air.y)).mul(smoothstep(.2, .8, positionView.z.negate()))
  }
  const room = id => rooms[id] ??= (() => { const g = new THREE.Group(); group.add(g); return g })() // (seen until the first frame, so that its shaders are made behind the veil and not at the first turn of the head)
  for (const [id, L] of Object.entries(sheets)) {
    const g = new THREE.BufferGeometry(), n = L.pos.length / 3
    g.setAttribute('position', new THREE.Float32BufferAttribute(L.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(L.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(L.uv, 2)); g.setAttribute('air', new THREE.Float32BufferAttribute(L.air, 2)); g.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(n * 4).fill(2184), 4, true)); g.setIndex(L.idx); probeCoords(g, id)
    const m = new THREE.Mesh(g, fallMat); m.renderOrder = 7; m.name = 'falls'; room(id).add(m)
  }
  // soft clouds that turn towards the eye: each its own strength (steam, the mist at the foot of a fall)
  function cloud(id, x, y, z, s, k, rise = .15, tint = [1, 1, 1]) {
    const m = new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false }), strength = uniform(k), t = time.mul(.05).add(x * .37 + z * .71), c = uv().sub(.5).length().mul(2)
    m.colorNode = vec4(vec3(...tint), 1); m.scaleNode = vec2(s, s * .8)
    const curl = texture(S.waveTex, uv().mul(.55).add(vec2(t.mul(.4), t.mul(-rise * 3)))).r.mul(.6).add(texture(S.waveTex, uv().mul(1.3).add(vec2(t.mul(-.5), t.mul(-rise * 5)))).g.mul(.4))
    m.opacityNode = smoothstep(1, .15, c).mul(smoothstep(.25, .8, curl)).mul(strength).mul(smoothstep(.15, 1.2, positionView.z.negate()))
    const sp = new THREE.Sprite(m); sp.position.set(x, y, z); sp.renderOrder = 8; sp.layers.set(WATERS); own.push(m); room(id).add(sp)
    return { strength, k }
  }
  for (const [id, x0] of [['dAnga', -24.8], ['hAnga', -31.7]]) for (let i = 0; i < 9; i++) cloud(id, x0 + Math.sin(i * 2.4) * 1.9, UP + .7 + (i % 3) * .75, 2.7 + Math.cos(i * 2.4) * 1.5, 2.6, .3, .16, [.62, .82, .92])
  for (let i = 0; i < 5; i++) cloud('hall', 40.5 + Math.sin(i * 2.5) * 1.6, 3.7, -25.2 + Math.cos(i * 2.5) * 1.6, 2, .1, .3)
  for (let i = 0; i < 6; i++) cloud('grotta', -40 + Math.sin(i * 2.4) * 3.6, .55, 11 + Math.cos(i * 2.4) * 3, 3, .06, .25, [1, .72, .48])
  for (const [x, z] of [[-43.4, -47.2], [-45, -27.4], [-41, -27.4], [-37, -27.4]]) cloud('hall', x, .5, z, 2.8, .16, .3)
  for (let i = 0; i < 6; i++) cloud('djungel', -108 + i * 1.3, .5 + (i % 2) * .35, -87.3 + (i % 2) * .5, 2.7, .15, .3, [.9, 1, .92])
  for (let i = 0; i < 9; i++) cloud('djungel', -103.5 + Math.cos(i * 2.4) * (4 + i * .7), .7 + (i % 3) * .5, -79 + Math.sin(i * 2.4) * (3.4 + i * .5), 5.6, .045, .08, [.85, 1, .86])
  const burst = {}
  for (const [id, x, z] of [['dBastu', -24.65, 8.4], ['hBastu', -31.85, 8.4]]) burst[id] = [0, 1, 2, 3].map(i => cloud(id, x + (i - 1.5) * .5, UP + 1.6 + i * .22, z + (i % 2 - .5) * .7, 2.4, 0, .5, [.95, .8, .66]))
  // the jet of a shower: a cone of strands from the head, set wherever one is running
  const jet = new THREE.Group()
  { const g = new THREE.CylinderGeometry(.1, .3, 2.05, 28, 1, true), n = g.attributes.position.count, U = g.attributes.uv; for (let i = 0; i < n; i++) U.setXY(i, U.getX(i) * 3.4, (1 - U.getY(i)) * 2.05); g.setAttribute('air', new THREE.Float32BufferAttribute(Array.from({ length: n * 2 }, (_, i) => i % 2 ? 1 : .5), 2)); g.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(n * 4).fill(2184), 4, true)); probeCoords(g, 'dDusch'); own.push(g); for (const s of [1, .62, .3]) { const m = new THREE.Mesh(g, fallMat); m.scale.set(s, 1, s); m.position.y = 1.13; m.rotation.y = s * 5; m.renderOrder = 7; jet.add(m) } }
  group.add(jet)
  return {
    group,
    shower(s, floor) { jet.position.set(s.hx, floor, s.hz); jet.updateMatrixWorld(true) },
    update(clock, dt, { showering, loyly, seen }) {
      for (const id in rooms) rooms[id].visible = seen.has(id)
      jet.visible = showering > 0
      for (const id in burst) for (const c of burst[id]) c.strength.value = Math.min(1, loyly * 3) * loyly * .75
    },
    dispose() { for (const o of own) o.dispose() },
  }
}
