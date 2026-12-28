// Space outside the cult's windows as it is seen (what stands in it: world/oil/oilabyss.js; the hall: cultworld.js). Far
// scenery: a handful of models, each drawn many times in one go with its lamps' light already on it, points of light that never get
// smaller than a pixel or so, and a haze in the colour of the gas behind. All of it sways, slowly and more the further off it is, by
// one and the same function (sway), so that pipes stay joined and lamps stay on their towers. A dozen draw calls.
import * as THREE from 'three/webgpu'
import { Fn, abs, attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, cos, cross, exp, float, fract, max, mix, mod, normalize, positionGeometry, pow, select, sin, smoothstep, texture, uniform, uv, varying, vec2, vec3, vec4 } from 'three/tsl'
import { bufGeometry, many } from '../assets/oil/geometry.js'
import { HALL, WINDOW } from '../world/oil/oilcult.js'
import { buildAbyss } from '../world/oil/oilabyss.js'
import { rng } from '../world/geo.js'

// the great drop of oil far behind it all, from the hall's middle; and how open the eye in it is after t seconds: shut at first,
// then a slow blink now and again
const DROP = { x: 0, y: 262, z: 1150, r: 300 }
export function lidAt(t, calm = false) {
  if (calm) return 1
  const s = t % 11.3, k = Math.min(1, Math.max(0, (t - 4) / 3.5)), shut = s > 9.6 ? 1 - Math.abs((s - 10.3) / .7) : 0
  return k * k * (3 - 2 * k) * (1 - Math.max(0, Math.min(1, shut * 1.4)))
}

export function buildAbyssWorld(air, { low = false, reduce = false } = {}) {
  const group = new THREE.Group(), throws = [], { u } = air, plan = buildAbyss({ low }), power = uniform(1), lid = uniform(0), gaze = uniform(new THREE.Vector2()), much = reduce ? .2 : 1
  group.name = 'abyss'; group.position.set(HALL.x, HALL.y, HALL.z)
  const O = vec3(HALL.x, HALL.y, HALL.z), add = (g, m, order = 0) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; group.add(o); throws.push(g, m); return o }
  // where a thing at p (from the hall's middle) has swayed to: not at all by the hall, metres far out
  const sway = p => { const t = u.time, k = smoothstep(16, 260, p.length()).mul(6.5 * much); return p.add(vec3(sin(p.y.mul(.021).add(t.mul(.23)).add(p.z.mul(.007))), sin(p.x.mul(.013).add(t.mul(.17)).add(p.z.mul(.011))).mul(.8), sin(p.y.mul(.017).add(t.mul(.19)).add(p.x.mul(.009))).mul(.6)).mul(k)) }
  // the colours of a film of oil, round and round with x
  const film = x => cos(x.add(vec3(0, .33, .67)).mul(6.2832)).mul(.5).add(.5)
  const TO = new THREE.Vector3(DROP.x, DROP.y, DROP.z).normalize(), to = vec3(TO.x, TO.y, TO.z)
  // space's own dim light in a direction: the poison's glow far down, violet at eye level, nothing at all above
  const haze = Fn(([d]) => {
    const up = max(d.y, 0), down = max(d.y.negate(), 0)
    return vec3(.0065, .0095, .026).mul(exp(up.mul(-2.6))).mul(exp(down.mul(-1.6))).add(vec3(.004, .05, .036).mul(smoothstep(.02, .9, down))).add(vec3(.02, .013, .042).mul(pow(max(d.dot(to), 0), 9))).add(vec3(.0012, .001, .003))
  })

  // ----- space itself: clouds of gas along a slanting river of stars, dark lanes through them, and a planet of oil with a ring -----
  const PLANET = new THREE.Vector3(.7, .33, .63).normalize(), PX = new THREE.Vector3(0, 1, 0).cross(PLANET).normalize(), PY = PLANET.clone().cross(PX), v3 = v => vec3(v.x, v.y, v.z), SIZE = .15
  const chance = c => fract(sin(c.dot(vec2(12.9898, 78.233))).mul(43758.5453))
  // (stars in cells n to a radian, one in so many of them; big: how much of its cell one takes)
  const stars = (p, n, few, big) => {
    const q = p.mul(n), c = q.floor(), k = chance(c), at = vec2(chance(c.add(17.3)), chance(c.add(41.7))).mul(.6).add(.2), r = fract(q).sub(at).length(), hue = chance(c.add(5.1))
    const on = smoothstep(few, 1, k), beat = reduce ? float(1) : sin(u.time.mul(hue.mul(1.6).add(.5)).add(k.mul(90))).mul(.22).add(.78)
    return mix(vec3(1, .72, .5), vec3(.6, .78, 1.25), hue).mul(exp(r.mul(r).mul(-1 / (big * big)))).mul(on.mul(on).mul(2.2).add(on.greaterThan(0).select(.12, 0))).mul(beat)
  }
  const sky = air.material(THREE.BackSide); sky.depthWrite = false
  sky.colorNode = Fn(() => {
    const d = normalize(varying(positionGeometry)), t = u.time.mul(.0012), p = vec2(d.x.atan(d.z), d.y.mul(1.25)).toVar()
    const a = texture(air.noise, p.mul(.13).add(vec2(t, .31))), b = texture(air.noise, p.mul(.27).add(a.xy.mul(.42)).sub(vec2(t.mul(1.7), 0))), c = texture(air.noise, p.mul(.83).add(b.xy.mul(.3)))
    const gas = a.x.mul(.45).add(b.x.mul(.37)).add(c.x.mul(.18)), lane = p.y.sub(p.x.mul(.42)).sub(.2).add(a.y.sub(.5).mul(1.1)), river = exp(lane.mul(lane).mul(-5.5)), dust = smoothstep(.47, .66, b.w.mul(.62).add(c.w.mul(.38)))
    const thick = smoothstep(.4, .7, gas), hue = smoothstep(.36, .64, b.y.mul(.6).add(a.w.mul(.4)))
    const col = haze(d).mul(.75).toVar()
    col.addAssign(mix(vec3(.012, .036, .115), vec3(.105, .014, .085), hue).mul(thick.mul(thick)).mul(river.mul(1.35).add(.2)))
    col.addAssign(vec3(.004, .1, .1).mul(smoothstep(.52, .72, a.w.mul(.5).add(c.y.mul(.5)))).mul(thick.mul(.8).add(.2)))
    // (the river's own light, warm where it is thickest)
    col.addAssign(vec3(.3, .165, .11).mul(river.mul(river)).mul(pow(gas, 3)).mul(1.9))
    col.mulAssign(dust.mul(river.mul(.55).add(.25)).oneMinus())
    // (a breath of the oil's colours over all of it)
    col.addAssign(film(b.x.mul(2.4).add(a.y).add(u.time.mul(.008))).mul(vec3(.8, .8, 1.25)).mul(smoothstep(.56, .74, b.x)).mul(.013))
    col.addAssign(stars(p, 58, .9, .075).mul(river.mul(1.1).add(.55)).mul(dust.mul(.7).oneMinus()).mul(.8))
    if (!low) col.addAssign(stars(p.add(3.7), 21, .93, .05).mul(1.7))
    // the planet: bands of oil in slow whirls, day on one side of it; its ring passes before it and behind
    const x = d.dot(v3(PX)).div(SIZE), y = d.dot(v3(PY)).div(SIZE), here = d.dot(v3(PLANET)).greaterThan(0).select(1, 0), r = vec2(x, y).length(), z = r.mul(r).oneMinus().max(0).sqrt(), n = vec3(x, y, z)
    const lat = y.mul(.93).add(x.mul(.36)), lon = x.mul(.93).sub(y.mul(.36)), swirl = texture(air.noise, vec2(lon.mul(.16).add(z.mul(.1)).add(t.mul(4)), lat.mul(.5))), belt = film(lat.mul(1.7).add(swirl.x.sub(.5).mul(1.9)).add(swirl.y.mul(.6)))
    const day = smoothstep(-.12, .85, n.dot(v3(new THREE.Vector3(-.62, .5, .4).normalize()))), rim = pow(z.oneMinus(), 3), ball = smoothstep(1, .985, r).mul(here)
    col.assign(mix(col, mix(vec3(.42, .2, .075), vec3(.035, .16, .2), smoothstep(.25, .8, belt.x)).mul(belt.y.mul(.6).add(.35)).add(belt.mul(belt).mul(.07)).mul(day.mul(1.25).add(.03)).add(vec3(.1, .22, .4).mul(rim).mul(day.add(.12))), ball))
    const across = lat.mul(4.6), ring = vec2(lon, across).length(), grain = texture(air.noise, vec2(ring.mul(1.9), .37)).z, band = smoothstep(1.28, 1.36, ring).mul(smoothstep(2.25, 2.1, ring)).mul(smoothstep(.035, .06, ring.sub(1.79).abs()).mul(.8).add(.2)).mul(here)
    col.addAssign(mix(vec3(.26, .19, .12), vec3(.12, .17, .27), smoothstep(1.4, 2.1, ring)).mul(grain.mul(1.3).add(.1)).mul(band).mul(ball.mul(lat.greaterThan(0).select(1, 0)).oneMinus()).mul(.75))
    return vec4(col.mul(power), 1)
  })()
  add(new THREE.SphereGeometry(4000, 32, 20), sky, 1)

  // ----- what stands and hangs there -----
  const stuff = air.material()
  {
    const at = attribute('iAt', 'vec4'), q = attribute('iTurn', 'vec4'), spin = attribute('iSpin', 'float').mul(u.time), turnBy = v => v.add(cross(q.xyz, cross(q.xyz, v).add(v.mul(q.w))).mul(2))
    const spun = v => vec3(v.x.mul(cos(spin)).add(v.z.mul(sin(spin))), v.y, v.z.mul(cos(spin)).sub(v.x.mul(sin(spin)))), eye = cameraPosition.sub(O)
    const p = sway(turnBy(spun(positionGeometry)).mul(at.w).add(at.xyz))
    stuff.positionNode = p
    const n = varying(turnBy(spun(attribute('nrm', 'vec4').xyz))), P = varying(p), lit = varying(attribute('lit', 'vec4').rgb), away = varying(p.sub(eye)), clear = varying(exp(p.sub(eye).length().mul(-1 / 640)))
    stuff.colorNode = Fn(() => {
      const N = normalize(n), D = normalize(away), k = air.paints(), wear = texture(air.noise, vec2(P.x.add(P.z.mul(.7)).mul(.031), P.y.mul(.019))).x
      const E = lit.mul(lit).mul(4).add(vec3(.006, .04, .032).mul(max(N.y.negate().mul(.6).add(.4), 0))).add(vec3(.02, .025, .055).mul(N.y.mul(.35).add(.65))).add(vec3(.07, .05, .13).mul(max(N.dot(to), 0)))
      // (what stands against the drop is edged in its colours)
      const edge = pow(float(1).sub(max(N.dot(D).negate(), 0)), 3).mul(k.gloss)
      const c = k.albedo.mul(wear.mul(1.1).add(.4)).mul(E).add(vec3(.03, .03, .075).mul(edge)).add(k.albedo.mul(k.albedo).mul(k.glow).mul(wear.mul(1.3).add(.1)).mul(1.7))
      return vec4(mix(haze(D), c, clear).mul(power), 1)
    })()
    for (const { buf, lit: l, at: where } of plan.kinds) {
      const g = bufGeometry(buf); g.setAttribute('lit', new THREE.BufferAttribute(l, 4, true))
      add(many(g, where.length, { iAt: [Float32Array.from(where.flatMap(w => [w.x, w.y, w.z, w.k])), 4], iTurn: [Float32Array.from(where.flatMap(w => w.q)), 4], iSpin: [Float32Array.from(where, w => (w.spin ?? 0) * much), 1] }), stuff)
    }
  }

  // ----- the drop: black, thin colours round its edge, and something in it that looks back -----
  const drop = air.material(); drop.transparent = true; drop.depthWrite = false
  drop.colorNode = Fn(() => {
    const p = uv().sub(.5).mul(2), t = u.time, slow = texture(air.noise, p.mul(.16).add(vec2(t.mul(.004), t.mul(-.007)))), y = p.y.add(slow.x.sub(.5).mul(.07)), h = y.add(.86).div(1.76).clamp(0, 1)
    const wide = pow(h, .5).mul(pow(h.oneMinus(), 1.15)).mul(1.62).max(.0001), f = p.x.add(slow.y.sub(.5).mul(.05)).div(wide), out = f.abs(), inside = smoothstep(1, .975, out).mul(smoothstep(0, .02, h))
    const rim = pow(out.min(1), 7).max(pow(h.oneMinus(), 9)), c = film(out.mul(1.3).add(slow.x.mul(1.6)).add(t.mul(.025))).mul(rim.mul(.27).add(slow.w.mul(slow.w).mul(.022))).toVar()
    // the eye: two lids, an iris in amber with a slit in it, turned to whoever is looking
    const e = vec2(p.x, p.y.add(.3)), gap = max(float(1).sub(pow(e.x.div(.46), 2)), 0).mul(.21).mul(lid), open = smoothstep(0, .025, gap.sub(e.y.abs())).mul(smoothstep(0, .02, gap)), g = e.sub(gaze), r = g.length(), a = texture(air.noise, vec2(g.y.div(r.add(.02)).mul(.35).add(g.x.sign().mul(.2)), r.mul(.5))).x
    const iris = mix(vec3(.62, .2, .012), vec3(.1, .2, .03), smoothstep(.05, .2, r)).mul(a.mul(1.5).add(.2)).mul(smoothstep(.2, .185, r)), slit = smoothstep(.014, .026, g.x.abs().add(pow(g.y.div(.19), 2).mul(.03)))
    c.assign(mix(c, iris.mul(slit).add(vec3(.05, .055, .035).mul(smoothstep(.185, .22, r))), open))
    c.addAssign(vec3(.4, .25, .08).mul(exp(abs(gap.sub(e.y.abs())).mul(-60))).mul(smoothstep(.005, .05, gap)))
    return vec4(c.mul(power), inside)
  })()
  add(new THREE.PlaneGeometry(DROP.r * 2, DROP.r * 2).rotateY(Math.PI).translate(DROP.x, DROP.y, DROP.z), drop, 2)
  const glint = air.material(); glint.transparent = true; glint.depthWrite = false; glint.blending = THREE.AdditiveBlending
  glint.colorNode = Fn(() => { const r = uv().sub(.5).length().mul(2); return vec4(vec3(.045, .03, .085).mul(pow(max(r.oneMinus(), 0), 2.2)).mul(power), 1) })()
  add(new THREE.PlaneGeometry(DROP.r * 5.4, DROP.r * 5.4).rotateY(Math.PI).translate(DROP.x, DROP.y - 40, DROP.z + 20), glint, 1)

  // ----- its lamps: some blink, and some light one after another along a pipe -----
  {
    const L = plan.lamps, m = air.material(); m.transparent = true; m.depthWrite = false; m.blending = THREE.AdditiveBlending
    const at = attribute('iAt', 'vec4'), how = attribute('iHow', 'vec3'), G = positionGeometry, v0 = cameraViewMatrix.mul(vec4(sway(at.xyz).add(O), 1)).xyz, d = v0.length(), size = max(at.w, d.mul(u.px).mul(5.2))
    m.vertexNode = cameraProjectionMatrix.mul(vec4(v0.sub(normalize(v0).mul(.35)).add(vec3(G.xy.mul(size), 0)), 1))
    const blink = select(how.x.greaterThan(.01), smoothstep(.15, .6, sin(u.time.mul(how.x.mul(6.28)))), 1), run = select(how.y.lessThan(0), 1, pow(fract(how.y.sub(u.time.mul(.16 * (reduce ? .3 : 1)))), 5).mul(2.4).add(.25))
    const c = varying(attribute('iCol', 'vec3').mul(blink).mul(run).mul(pow(at.w.div(size), .8)).mul(exp(d.mul(-1 / 1500)))), soft = varying(how.z)
    m.colorNode = Fn(() => { const r = uv().sub(.5).length().mul(2); return vec4(c.mul(smoothstep(.15, .04, r).mul(2.4).mul(soft.oneMinus()).add(max(exp(r.mul(-4.2)).sub(.015), 0).mul(.75).mul(soft.mul(-.6).add(1)))).mul(power), 1) })()
    add(many(new THREE.PlaneGeometry(1, 1), L.length, { iAt: [Float32Array.from(L.flatMap(l => [l.x, l.y, l.z, l.s])), 4], iCol: [Float32Array.from(L.flatMap(l => l.c.map(v => v * l.k))), 3], iHow: [Float32Array.from(L.flatMap(l => [l.blink ?? 0, l.run, l.soft ? 1 : 0])), 3] }), m, 6)
  }
  // ----- its fires: on the island they burn upwards, on the one over it down -----
  {
    const F = plan.fires, m = air.material(THREE.DoubleSide); m.transparent = true; m.depthWrite = false; m.blending = THREE.AdditiveBlending
    const at = attribute('iAt', 'vec4'), up = attribute('iUp', 'vec4'), G = positionGeometry, foot = sway(at.xyz), side = normalize(cross(up.xyz, cameraPosition.sub(O).sub(foot))), k = G.y.add(.5), bend = sin(u.time.mul(1.3).add(up.w)).mul(.1).add(.12).mul(k).mul(k)
    m.positionNode = foot.add(up.xyz.mul(k.mul(at.w))).add(side.mul(G.x.mul(.42).add(bend).mul(at.w)))
    const seed = varying(up.w), c = varying(attribute('iCol', 'vec3'))
    m.colorNode = Fn(() => {
      const p = uv(), x = p.x.sub(.5).mul(2), y = p.y, n = texture(air.noise, vec2(p.x.mul(.3).add(seed), y.mul(.42).sub(u.time.mul(.3)))).x, n2 = texture(air.noise, vec2(p.x.mul(.8).add(seed), y.mul(1.1).sub(u.time.mul(.8)))).w
      const body = float(1).sub(x.abs().div(pow(y.add(.02), .6).mul(y.mul(-.95).add(1.05)).mul(1.5).max(.04))), v = body.add(n.sub(.5).mul(y.mul(2.4).add(.5))).add(n2.sub(.5).mul(y.add(.15))).sub(y.mul(y).mul(.8)), hot = smoothstep(.05, .8, v)
      return vec4(mix(c.mul(c).mul(.7), c.mul(1.9).add(vec3(.35, .3, .12)), hot).mul(smoothstep(0, .25, v)).mul(smoothstep(0, .05, y)).mul(smoothstep(1, .85, y)).mul(power), 1)
    })()
    add(many(new THREE.PlaneGeometry(1, 1, 1, 6), F.length, { iAt: [Float32Array.from(F.flatMap(f => [f.x, f.y, f.z, f.h])), 4], iUp: [Float32Array.from(F.flatMap((f, i) => [...f.up, i * 1.7])), 4], iCol: [Float32Array.from(F.flatMap(f => f.c)), 3] }), m, 7)
  }
  // ----- drops of oil that fall upwards past the windows -----
  {
    const r = rng(33), N = low ? 40 : 90, TALL = 120, a = [], m = air.material()
    for (let i = 0; i < N; i++) { const d = HALL.r + 5 + 75 * r() ** 1.5, b = (r() - .5) * 3.2; a.push(Math.sin(b) * d, r() * TALL, Math.cos(b) * d, .07 + r() * r() * .34) }
    const at = attribute('iAt', 'vec4'), y = mod(at.y.add(u.time.mul(at.w.mul(3).add(.5)).mul(much)), TALL).sub(TALL * .55), G = positionGeometry, tail = max(G.y.negate(), 0), shape = vec3(G.x.mul(tail.mul(-.72).add(1)), G.y.sub(tail.mul(tail).mul(1.5)), G.z.mul(tail.mul(-.72).add(1))), p = vec3(at.x, y, at.z).add(shape.mul(at.w))
    m.positionNode = p
    const n = varying(G), D = varying(p.sub(cameraPosition.sub(O))), s = varying(at.x)
    m.colorNode = Fn(() => { const N1 = normalize(n), V = normalize(D), e = pow(float(1).sub(max(N1.dot(V).negate(), 0)), 2.2), R = V.reflect(N1); return vec4(film(e.mul(1.2).add(s).add(u.time.mul(.05))).mul(e).mul(.42).add(haze(R).mul(.7)).add(vec3(1.2, .75, .35).mul(pow(max(R.dot(vec3(0, .25, -.968)), 0), 60))).mul(power), 1) })()
    add(many(new THREE.SphereGeometry(1, 10, 8), N, { iAt: [new Float32Array(a), 4] }), m)
  }
  // ----- the panes: all but nothing, a breath of colour where one looks along them -----
  {
    const m = air.material(THREE.DoubleSide), P = [], I = []; m.transparent = true; m.depthWrite = false; m.blending = THREE.AdditiveBlending
    const N = 30, rows = [[HALL.r, 0], [HALL.r, HALL.eaves - HALL.y], ...WINDOW.roof.map(([r, y]) => [r, y - HALL.y])]
    rows.forEach(([r, y], j) => { for (let i = 0; i <= N; i++) { const a = (i / N * 2 - 1) * WINDOW.half; P.push(Math.sin(a) * r, y, Math.cos(a) * r); if (j && i < N) { const o = (j - 1) * (N + 1) + i; I.push(o, o + 1, o + N + 2, o, o + N + 2, o + N + 1) } } })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals()
    const n = varying(attribute('normal', 'vec3')), p = varying(positionGeometry)
    m.colorNode = Fn(() => { const V = normalize(p.sub(cameraPosition.sub(O))), e = pow(float(1).sub(normalize(n).dot(V).abs()), 3), w = texture(air.noise, vec2(p.x.add(p.z).mul(.05), p.y.mul(.03))).x; return vec4(film(w.mul(2).add(e)).mul(.05).add(vec3(.05, .03, .012)).mul(e).add(vec3(.0016, .002, .003)).mul(power), 1) })()
    add(g, m, 8)
  }

  let seen = 0
  return {
    group,
    // k: how much of its light is left (0: it is gone, as the candles are); eyes: where one looks from
    update(dt, k, eyes) {
      if (!group.visible) return
      seen += dt; power.value = k; lid.value = lidAt(seen, reduce)
      gaze.value.set(Math.max(-.12, Math.min(.12, (HALL.x - eyes.x) * .012)), Math.max(-.05, Math.min(.03, (eyes.y - HALL.y - 3) * .02)))
    },
    dispose() { for (const t of throws) t.dispose() },
  }
}
