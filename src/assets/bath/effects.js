// Light and water in the simhall's air (issue #427): shafts of sun from the skylights, rays that wander down through the
// pools round a diver, dust and plankton, flames, a rainbow in the falls' mist, and the drops left before the eye by a
// dive. All of it moves in its shaders; a frame costs the processor a few numbers. Nothing here is in a mirror or a room's
// picture (layer WATERS).
import * as THREE from 'three/webgpu'
import { attribute, cameraPosition, cameraWorldMatrix, exp, float, floor, fract, max, mix, positionGeometry, positionView, positionWorld, screenUV, sin, smoothstep, texture, uniform, uv, varying, vec2, vec3, vec4, viewportTexture } from 'three/tsl'
import { ROOMS, ROOM_IDS, ROTUNDA } from '../../world/bath/bathplan.js'
import { LAMPS } from '../../world/bath/bathlight.js'
import { HALL_ROOF } from './shell.js'
import { WATERS } from './surfaces.js'

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
// where the sun falls in: each opening's rectangle [x0, x1, z0, z1], its height, and the floor under it
export function openings() {
  const out = []
  for (const id of ROOM_IDS) { const r = ROOMS[id]; for (const [x0, x1, z0, z1] of r.sky) out.push({ room: id, x0, x1, z0, z1, y: r.y + r.h, floor: r.y - .4, k: 1 }) }
  { const r = ROOMS.hall, [, , z0, z1] = r.box, mid = (z0 + z1) / 2, A = HALL_ROOF.arches
    for (let i = 0; i + 1 < A.length; i++) for (const s of [-1, 1]) { const e = s < 0 ? z0 : z1, a = e + (mid - e) * .34, b = e + (mid - e) * .6; out.push({ room: 'hall', x0: A[i] + 2, x1: A[i + 1] - 2, z0: Math.min(a, b), z1: Math.max(a, b), y: r.h + (r.crown - r.h) * .47, floor: -.4, k: .5 }) } }
  { const D = ROTUNDA, e = D.eye * .8; out.push({ room: 'dom', x0: D.x - e, x1: D.x + e, z0: D.z - e, z1: D.z + e, y: D.crown, floor: -.4, k: 1.7 }) }
  { const b = ROOMS.djungel.box; for (let i = 0; i < 6; i++) { const x = b[0] + 4 + i * 5.3; for (const z of [-86, -78, -70.5]) out.push({ room: 'djungel', x0: x - .7 - (i % 3) * .35, x1: x + .7, z0: z - 1 + (i % 2) * 1.4, z1: z + .6 + (i % 2) * 1.4, y: 11.6, floor: -.2, k: .95 }) } }
  { const b = ROOMS.vinter.box; for (let i = 0; i < 7; i++) out.push({ room: 'vinter', x0: b[0] + 3 + i * 5.7, x1: b[0] + 4.6 + i * 5.7, z0: -80, z1: -75, y: 9, floor: -.2, k: .6 }) }
  return out
}

export function buildEffects(S) {
  const group = new THREE.Group(), rooms = {}, own = [], low = S.quality === 'low', u = S.uniforms, { time } = u, dim = uniform(1)
  const keep = o => { own.push(o); return o }
  const room = id => rooms[id] ??= (() => { const g = new THREE.Group(); group.add(g); return g })() // (seen until the first frame, so that its shaders are made behind the veil and not at the first turn of the head)
  const put = (g, geo, m, name, order) => { const o = new THREE.Mesh(geo, m); o.name = name; o.renderOrder = order; o.frustumCulled = false; o.layers.set(WATERS); o.matrixAutoUpdate = false; g.add(o); return o }
  const haze = (o = {}) => { const m = keep(new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, ...o })); m.forceSinglePass = true; return m }

  // ---------- shafts: each opening's light as a few thin sheets, both ways across it, laid along the sun's way ----------
  {
    const lists = {}, n = low ? 2 : 4
    for (const o of openings()) {
      const L = lists[o.room] ??= { pos: [], end: [], uv: [], idx: [] }
      const sheet = (ax, az, bx, bz) => { const b = L.pos.length / 3; for (const [x, z, a] of [[ax, az, 0], [bx, bz, 1]]) for (const t of [0, 1]) { L.pos.push(x, o.y, z); L.end.push(t * (o.y - o.floor), o.k, Math.hypot(bx - ax, bz - az)); L.uv.push(a, t) } L.idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3) }
      for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = o.x0 + (o.x1 - o.x0) * t, z = o.z0 + (o.z1 - o.z0) * t; sheet(o.x0, z, o.x1, z); sheet(x, o.z0, x, o.z1) }
    }
    const m = haze(), e = attribute('end', 'vec3'), k = varying(e.y), wide = varying(e.z), p = uv(), way = u.sunWay
    m.positionNode = positionGeometry.sub(way.mul(e.x.div(way.y.max(.3))))
    // (seen along itself a sheet is a line: there it fades, as it does close to the eye)
    const nor = positionWorld.dFdx().cross(positionWorld.dFdy()).normalize(), slant = nor.dot(positionWorld.sub(cameraPosition).normalize()).abs()
    const across = p.x.mul(p.x.oneMinus()).mul(4).clamp(0, 1), dust = texture(S.waveTex, vec2(p.x.mul(wide).mul(.13).add(time.mul(.006)), p.y.mul(.32).sub(time.mul(.008)))).r.mul(.6).add(texture(S.waveTex, vec2(p.x.mul(wide).mul(.05).sub(time.mul(.004)), p.y.mul(.1))).g.mul(.55))
    m.colorNode = vec4(u.sunLight.mul(k).mul(across.pow(1.4)).mul(p.y.oneMinus().pow(.7)).mul(dust).mul(smoothstep(.05, .45, slant)).mul(smoothstep(.6, 4, positionView.z.negate())).mul(smoothstep(.12, .35, way.y)).mul(low ? .034 : .017).mul(u.under.oneMinus()), 1)
    for (const [id, L] of Object.entries(lists)) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.pos, 3)); g.setAttribute('end', new THREE.Float32BufferAttribute(L.end, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(L.uv, 2)); g.setIndex(L.idx); put(room(id), g, m, 'shafts', 9) }
  }

  // ---------- under the water: curtains of light, a sheet a step farther off, each lit where the net over it lets sun in ----------
  const eye = new THREE.Group(); group.add(eye); eye.matrixAutoUpdate = false
  let rays
  {
    const n = low ? 6 : 16, pos = [], idx = []
    for (let i = 0; i < n; i++) { const d = .9 * 1.22 ** i, w = d * 2.4, b = pos.length / 3; pos.push(-w, -w, -d, w, -w, -d, w, w, -d, -w, w, -d); idx.push(b, b + 1, b + 2, b, b + 2, b + 3) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
    const m = haze(), deep = u.eyeLevel.sub(positionWorld.y), at = positionWorld.xz.add(u.sunWay.xz.mul(.55).mul(deep)), far = positionView.z.negate()
    // (soft and wide: what the swells gather, not the fine net on the floor)
    const W = (k, a, b) => texture(S.waveTex, at.mul(k).add(vec2(time.mul(a), time.mul(b)))).r, beam = smoothstep(.5, .86, W(.055, .006, -.004).mul(.55).add(W(.13, -.011, .009).mul(.45))).pow(1.3)
    const light = u.sunLight.mul(.016).add(u.skyLight.mul(.011)).add(u.murk.xyz.mul(u.glow).mul(.22))
    m.colorNode = vec4(light.mul(mix(vec3(1), u.murk.xyz.add(.35), .6)).mul(beam).mul(exp(deep.mul(-.42))).mul(exp(far.mul(-.09))).mul(smoothstep(0, .12, deep)).mul(low ? 3.4 : 1.5), 1)
    rays = put(eye, g, m, 'rays', 9)
  }

  // ---------- what floats: dust in the sun, motes and bubbles in the water, fireflies in the forest at night ----------
  let motes
  const airy = uniform(1), glint = uniform(new THREE.Color(1, 1, 1)), flies = uniform(0)
  {
    const n = low ? 160 : 520, pos = [], seed = [], idx = []
    let s = 7; const rnd = () => { s = Math.imul(s, 1664525) + 1013904223 >>> 0; return s / 4294967296 }
    for (let i = 0; i < n; i++) { const a = [rnd(), rnd(), rnd(), rnd()], b = pos.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x, y, 0); seed.push(...a) } idx.push(b, b + 1, b + 2, b, b + 2, b + 3) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 4)); g.setIndex(idx)
    const m = haze(), q = attribute('seed', 'vec4'), box = mix(vec3(9, 5, 9), vec3(5, 4, 5), u.under), P = positionGeometry
    const bubble = q.w.greaterThan(.72).select(1, 0).mul(u.under), rise = mix(float(.012), float(.34), bubble)
    const drift = vec3(sin(time.mul(.21).add(q.x.mul(40))).mul(.05), time.mul(rise.mul(q.w.add(.4))), sin(time.mul(.17).add(q.z.mul(40))).mul(.05)).add(vec3(sin(time.mul(3).add(q.x.mul(9))).mul(.004).mul(bubble), 0, 0))
    // (a box of them that follows the eye: what leaves on one side comes in on the other)
    const at = cameraPosition.add(fract(q.xyz.add(drift.div(1).sub(cameraPosition.div(box)))).sub(.5).mul(box)), size = mix(mix(float(.0022), float(.0034), u.under), float(.009), bubble).mul(q.w.mul(1.3).add(.5)).add(flies.mul(.012).mul(q.x.lessThan(.09).select(1, 0)))
    m.positionNode = at.add(cameraWorldMatrix.mul(vec4(P.x, P.y, 0, 0)).xyz.mul(size))
    const c = varying(P.xy).length(), own4 = varying(q), wet = varying(bubble), dot = smoothstep(1, .1, c), ring = smoothstep(.55, .85, c).mul(smoothstep(1, .9, c)).add(smoothstep(.35, 0, varying(P.xy).sub(vec2(-.35, .4)).length()).mul(.9))
    const off = positionView.z.negate(), blink = smoothstep(.2, .9, sin(time.mul(own4.y.mul(1.4).add(.7)).add(own4.z.mul(50)))), fly = own4.x.lessThan(.09).select(1, 0).mul(flies)
    m.colorNode = vec4(mix(glint.mul(dot).mul(sin(time.mul(.6).add(own4.x.mul(60))).mul(.4).add(.6)).mul(airy), glint.mul(ring).mul(1.6), wet).add(vec3(1.4, 1.7, .4).mul(dot.pow(2)).mul(blink).mul(fly).mul(2.4)).mul(smoothstep(.15, .7, off)).mul(smoothstep(4.4, 2.6, off)), 1)
    motes = put(group, g, m, 'motes', 10)
  }

  // ---------- flames: in the lanterns, and behind the great stoves' glass ----------
  {
    const spots = LAMPS.filter(l => l.kind === 'flame').map(l => [l.room, l.x, l.y - .06, l.z, .3, l.c]), by = {}
    for (const [id, x, y, z, s, c] of spots) { const L = by[id] ??= { pos: [], home: [], idx: [], tint: [] }, b = L.pos.length / 3; for (const [a, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { L.pos.push(a, t, 0); L.home.push(x, y, z, s); L.tint.push(...c) } L.idx.push(b, b + 1, b + 2, b, b + 2, b + 3) }
    const m = haze(), h = attribute('home', 'vec4'), P = positionGeometry, p = varying(P.xy), luck = varying(h.x.mul(3.7).add(h.z)), tint = varying(attribute('tint', 'vec3')), side = vec3(cameraWorldMatrix.mul(vec4(1, 0, 0, 0)).xyz)
    m.positionNode = h.xyz.add(side.mul(P.x.mul(h.w).mul(.42))).add(vec3(0, P.y.mul(h.w), 0))
    const lick = texture(S.waveTex, vec2(p.x.mul(.16).add(luck), p.y.mul(.28).sub(time.mul(.55)))).r.sub(.5), x = p.x.add(lick.mul(p.y).mul(1.6)), body = smoothstep(1, .2, x.abs().div(p.y.oneMinus().mul(.75).mul(smoothstep(-.12, .3, p.y)).add(.02))).mul(smoothstep(1, .55, p.y.add(lick.mul(.3))))
    m.colorNode = vec4(mix(tint.mul(vec3(1.3, .7, .5)), tint.add(vec3(.5, .5, .35)), body.pow(2)).mul(body).mul(2.2), 1)
    for (const [id, L] of Object.entries(by)) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.pos, 3)); g.setAttribute('home', new THREE.Float32BufferAttribute(L.home, 4)); g.setAttribute('tint', new THREE.Float32BufferAttribute(L.tint, 3)); g.setIndex(L.idx); put(room(id), g, m, 'flames', 9) }
  }

  // ---------- a rainbow, where the falls' mist hangs in the sun ----------
  {
    const m = haze(), p = uv().sub(vec2(.5, 0)), r = p.length().mul(2), t = r.sub(.72).div(.16), arc = smoothstep(0, .25, t).mul(smoothstep(1, .75, t)), veil = texture(S.waveTex, uv().mul(.7).add(vec2(time.mul(.01), time.mul(-.05)))).r
    const hue = vec3(smoothstep(.45, .95, t).add(smoothstep(.22, 0, t).mul(.35)), smoothstep(.15, .5, t).mul(smoothstep(.95, .55, t)), smoothstep(.55, .1, t))
    m.colorNode = vec4(hue.mul(arc).mul(veil.mul(.8).add(.35)).mul(u.sunK).mul(smoothstep(0, .12, p.y)).mul(smoothstep(1.5, 5, positionView.z.negate())).mul(u.under.oneMinus()).mul(.13), 1)
    for (const [id, x, y, z, ry, w] of [['hall', -41, -.1, -28.6, 0, 9], ['djungel', -104.6, -.1, -86.6, 0, 6.4]]) { const o = put(room(id), new THREE.PlaneGeometry(w, w / 2).translate(0, w / 4, 0), m, 'rainbow', 9); o.position.set(x, y, z); o.rotation.y = ry; o.updateMatrix() }
  }

  // ---------- drops before the eye, that run and dry ----------
  const wetness = uniform(0)
  let lens
  {
    const m = keep(new THREE.MeshBasicNodeMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false })), p = positionGeometry.xy.mul(vec2(1.75, 1))
    m.vertexNode = vec4(positionGeometry.xy, 0, 1)
    const rnd = (c, k) => fract(sin(c.x.mul(127.1).add(c.y.mul(311.7)).add(k)).mul(43758.5453))
    let bend = vec2(0), cover = float(0)
    for (const [size, run, keepIn] of [[2.6, .16, .42], [5.2, .035, .5], [9, 0, .6]]) {
      const q0 = p.mul(size).add(vec2(size * 3.1, 0)), lane = floor(q0.x), q = vec2(q0.x, q0.y.add(time.mul(run * size).mul(rnd(vec2(lane, 3), 1).add(.35)))), c = floor(q), f = fract(q).sub(.5), at = vec2(rnd(c, 1), rnd(c, 2)).sub(.5).mul(.5), R = rnd(c, 5).mul(.17).add(.07)
      const d = f.sub(at).mul(vec2(1, .78)), on = rnd(c, 9).lessThan(wetness.mul(keepIn)).select(1, 0), k = smoothstep(R, R.mul(.62), d.length()).mul(on)
      bend = bend.add(d.div(R).mul(k).mul(.05)); cover = max(cover, k)
    }
    const seen = viewportTexture(screenUV.sub(bend.mul(vec2(1, -1))).clamp(.002, .998)).rgb, rim = bend.y.mul(5)
    m.colorNode = vec4(seen.mul(rim.add(1.06)).add(rim.max(0).mul(.14).mul(dim)), 1); m.opacityNode = cover.mul(.92)
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
    lens = put(group, g, m, 'lens', 60);
  }

  let was = false, drops = 0
  return {
    group, openings, dry() { drops = 0; was = false },
    // bright: how much light the eye's own room holds, 0..; room: where it is
    update(dt, camera, { seen, under, bright, night, here, showering, sun }) {
      for (const id in rooms) rooms[id].visible = seen.has(id)
      rays.visible = under
      if (under) { eye.matrix.copy(camera.matrixWorld); eye.matrixWorldNeedsUpdate = true }
      if (was && !under) drops = 1
      was = under
      if (showering > 0) drops = Math.max(drops, .55)
      drops = under ? 0 : Math.max(0, drops - dt / 3.4)
      wetness.value = drops; lens.visible = drops > .02; dim.value = bright
      // (dust shows where the sun comes in; pollen and moths where it is green)
      const green = here === 'djungel' || here === 'vinter'
      airy.value = under ? .8 : clamp(sun * .9 + .12, 0, 1) * (green ? 1.5 : .8)
      glint.value.setRGB(1, .97, .88).multiplyScalar(clamp(bright, .15, 2) * (under ? .32 : .4))
      flies.value = here === 'djungel' && !under ? clamp(night * 1.4 - .3, 0, 1) : 0
      motes.visible = under || sun > .05 || green
    },
    dispose() { for (const o of own) o.dispose() },
  }
}
