// What shines and drifts at the refinery: each lamp a point of light that never gets smaller than a pixel or so (that is
// what makes a far plant glitter), its long streak in the sea, the steam, the fires and the cars on the roads beyond.
// Every kind is one instanced quad mesh, worked out in the shader.
import * as THREE from 'three/webgpu'
import { Fn, attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, clamp, cos, exp, float, fract, max, mix, normalize, positionGeometry, pow, select, sin, smoothstep, texture, uv, varying, vec2, vec3, vec4 } from 'three/tsl'
import { LAMPS } from '../../world/oil/oillight.js'
import { SEA } from '../../world/oil/oilplan.js'
import { many } from './geometry.js'

const quad = () => new THREE.PlaneGeometry(1, 1)
const TINT = Object.fromEntries(Object.entries(LAMPS).map(([k, l]) => [k, l.c]))
const SIZE = { sodium: 1.9, green: 1.8, warm: 1.2, ember: .7, red: 2 }

// lamps: the site's ({ x, y, z, kind, k, unseen: it only lights, way: out from the wall it is on }); lights: the far ones ({ x, y, z, c, s, k, blink })
// sea: the level they are mirrored in (null: they aren't)
export function buildGlows(air, lamps, lights, sea = SEA) {
  const group = new THREE.Group(), { u } = air
  const all = [...lamps.filter(l => l.kind !== 'ember' && !l.unseen).map(l => ({ x: l.x, y: l.y, z: l.z, c: TINT[l.kind], s: SIZE[l.kind] * (.75 + .25 * l.k), k: l.kind === 'red' ? 1.7 : .8 + .2 * l.k, blink: l.kind === 'red' ? .35 + (l.x * 7 + l.z * 3) % 5 * .02 : 0, wet: l.x > 40 || l.y > 25, way: l.way })), ...lights.map(l => ({ blink: 0, wet: Math.hypot(l.x, l.z) < 1900, ...l }))]
  const pack = L => { const at = new Float32Array(L.length * 4), c = new Float32Array(L.length * 4), way = new Float32Array(L.length * 2); L.forEach((l, i) => { if (l.way) way.set(l.way, i * 2); at.set([l.x, l.y, l.z, l.s], i * 4); c.set([l.c[0] * l.k, l.c[1] * l.k, l.c[2] * l.k, l.blink], i * 4) }); return { iAt: [at, 4], iCol: [c, 4], iWay: [way, 2] } }
  const material = mirrored => {
    const m = air.material(); m.transparent = true; m.depthWrite = false; m.blending = THREE.AdditiveBlending
    const at = attribute('iAt', 'vec4'), P = positionGeometry, y = mirrored ? float(sea * 2).sub(at.y) : at.y, v0 = cameraViewMatrix.mul(vec4(at.x, y, at.z, 1)).xyz, d = v0.length()
    // (at least so many pixels wide, and then so much the fainter)
    const least = d.mul(u.px).mul(mirrored ? 2.6 : 3.4), size = max(at.w, least), faint = pow(at.w.div(size), .8)
    const pull = v0.sub(normalize(v0).mul(mirrored ? 0 : .35))
    m.vertexNode = cameraProjectionMatrix.mul(vec4(pull.add(vec3(P.x.mul(size), P.y.mul(size).mul(mirrored ? 9 : 1), 0)), 1))
    const c = varying(attribute('iCol', 'vec4')), seen = select(cameraPosition.xz.sub(at.xz).dot(attribute('iWay', 'vec2')).lessThan(-.25), 0, 1), dim = varying(faint.mul(exp(d.mul(-1 / 3400))).mul(seen)), x = varying(at.x.add(at.z))
    m.colorNode = Fn(() => {
      const q = uv().sub(.5).mul(2), r = q.length(), blink = select(c.a.greaterThan(.01), smoothstep(.15, .6, sin(u.time.mul(c.a.mul(6.28)))), 1)
      if (mirrored) {
        const t = texture(air.noise, vec2(x.mul(.013), q.y.mul(.8).add(u.time.mul(.05)))).x, broken = smoothstep(.38, .62, t)
        return vec4(c.rgb.mul(exp(q.x.mul(q.x).mul(-7))).mul(exp(q.y.mul(q.y).mul(-3.5))).mul(broken).mul(dim).mul(blink).mul(.34).mul(u.lamps).mul(smoothstep(1, .8, q.y.abs())).mul(float(1).sub(u.winter.mul(.8))), 1)
      }
      const core = smoothstep(.15, .04, r).mul(2.4), halo = max(exp(r.mul(-4.2)).sub(.015), 0).mul(.75)
      return vec4(c.rgb.mul(core.add(halo)).mul(dim).mul(blink).mul(u.lamps), 1)
    })()
    return m
  }
  const g = many(quad(), all.length, pack(all)), spots = new THREE.Mesh(g, material(false)); spots.name = 'lamps'; spots.renderOrder = 6; spots.frustumCulled = false; group.add(spots)
  const L = sea === null ? [] : all.filter(l => l.wet); if (!L.length) return group
  const shine = new THREE.Mesh(many(quad(), L.length, pack(L)), material(true)); shine.renderOrder = 2; shine.frustumCulled = false; group.add(shine)
  return group
}

// the steam: each vent a few puffs that rise, drift with the wind and thin out, lit by whatever lamps they pass
export function buildSteam(air, steams, { low = false } = {}) {
  const at = [], how = [], { u } = air
  steams.forEach((s, i) => { const n = Math.round((low ? 3 : 5) + Math.min(6, s.size * 1.6)); for (let k = 0; k < n; k++) { at.push(s.x, s.y, s.z, k / n + (i * .37) % 1); how.push(s.size * (.8 + s.k * .25), s.rise, s.k, (i * 7 + k * 13) % 17 / 17) } })
  const m = air.material(); m.transparent = true; m.depthWrite = false
  const a = attribute('iAt', 'vec4'), h = attribute('iHow', 'vec4'), P = positionGeometry
  const life = h.x.mul(1.1).add(2.4), t = fract(u.time.div(life).add(a.w)), up = t.mul(life).mul(h.y).mul(float(1).sub(t.mul(.35))), size = h.x.mul(t.mul(2.6).add(.35))
  const c = vec3(a.x, a.y, a.z).add(vec3(t.mul(t).mul(life).mul(.85).add(sin(h.w.mul(40).add(t.mul(5))).mul(size).mul(.14)), up, t.mul(t).mul(life).mul(-.5)))
  const v0 = cameraViewMatrix.mul(vec4(c, 1)).xyz, turn = h.w.mul(6.28).add(t.mul(1.4)), q = vec2(P.x.mul(cos(turn)).sub(P.y.mul(sin(turn))), P.x.mul(sin(turn)).add(P.y.mul(cos(turn))))
  m.vertexNode = cameraProjectionMatrix.mul(vec4(v0.add(vec3(q.mul(size).mul(1.5), 0)), 1))
  let lit = air.day ? air.day.skyOn(vec3(0, .6, 0)).add(air.day.SUNLIGHT.mul(u.direct).mul(.22)) : air.lampsAtV(c).mul(.36).add(vec3(.012, .02, .032))
  if (!air.day) air.fires.forEach((f, i) => { const r2 = f.sub(c).dot(f.sub(c)); lit = lit.add(air.FLARE.mul(u.fire[i].mul(3000)).div(r2.add(1500))) })
  const L = varying(lit), fade = varying(smoothstep(0, .12, t).mul(pow(float(1).sub(t), 1.4)).mul(smoothstep(.6, 3.5, v0.length())).mul(clamp(h.z.mul(.35).add(.42), 0, .85))), s1 = varying(h.w.mul(5).add(t.mul(.12)))
  m.colorNode = Fn(() => {
    const p = uv(), r = p.sub(.5).length().mul(2), n = texture(air.noise, p.mul(.33).add(s1)).x
    return vec4(L, smoothstep(1, .15, r.add(n.sub(.5).mul(1.1))).mul(fade))
  })()
  const mesh = new THREE.Mesh(many(quad(), at.length / 4, { iAt: [new Float32Array(at), 4], iHow: [new Float32Array(how), 4] }), m)
  mesh.renderOrder = 5; mesh.frustumCulled = false
  return mesh
}

// the smoke from the flares by day, when they don't burn: a tall grey plume from each, that swells, leans with the wind and
// thins out. How much comes is what the fire would be (air.js u.fire)
export function buildSmoke(air, flares, { low = false } = {}) {
  const N = low ? 16 : 30, at = [], how = [], { u } = air
  flares.forEach((f, i) => { for (let k = 0; k < N; k++) { at.push(f.x, f.y - .4, f.z, k / N); how.push(i, (k * 7 + i * 3) % 13 / 13) } })
  const m = air.material(); m.transparent = true; m.depthWrite = false
  const a = attribute('iAt', 'vec4'), h = attribute('iHow', 'vec2'), P = positionGeometry, force = select(h.x.lessThan(.5), u.fire[0], u.fire[1])
  const LIFE = 30, t = fract(u.time.div(LIFE).add(a.w)), s = t.mul(LIFE), wide = pow(t, .75).mul(31).add(2.2).mul(h.y.mul(.35).add(.85)).mul(mix(float(.75), float(1), force.min(5)))
  const sway = sin(s.mul(.5).add(h.y.mul(20))).mul(wide).mul(.13), c = vec3(a.x, a.y, a.z).add(vec3(s.mul(s).mul(.05).add(s.mul(.5)).add(sway), s.mul(4.6).mul(float(1).sub(t.mul(.4))), s.mul(s).mul(-.03).sub(s.mul(.3)).add(sway.mul(.6))))
  const v0 = cameraViewMatrix.mul(vec4(c, 1)).xyz, turn = h.y.mul(6.28).add(t.mul(h.y.sub(.5)).mul(4)), q = vec2(P.x.mul(cos(turn)).sub(P.y.mul(sin(turn))), P.x.mul(sin(turn)).add(P.y.mul(cos(turn))))
  m.vertexNode = cameraProjectionMatrix.mul(vec4(v0.add(vec3(q.mul(wide), 0)), 1))
  const fade = varying(smoothstep(0, .04, t).mul(pow(float(1).sub(t), 1.1)).mul(smoothstep(2, 9, v0.length())).mul(force.min(1.3)).mul(.8)), seed = varying(h.y.mul(5).add(t.mul(.35))), age = varying(t), turned1 = varying(turn), far = varying(v0.length()), look = varying(c.sub(cameraPosition)), top = varying(cameraViewMatrix.mul(vec4(air.day.SUN, 0)).xy)
  m.colorNode = Fn(() => {
    const p = uv(), o = p.sub(.5).mul(2), r = o.length(), n = texture(air.noise, p.mul(.42).add(seed)).x, n2 = texture(air.noise, p.mul(1.1).sub(seed)).w
    // (its side towards the sun is the lighter)
    const cs = cos(turned1), sn = sin(turned1), side = vec2(o.x.mul(cs).sub(o.y.mul(sn)), o.x.mul(sn).add(o.y.mul(cs))).dot(top).mul(.5).add(n2.sub(.5).mul(1.1)).add(.5).clamp(0, 1)
    const soot = mix(vec3(.17, .165, .16), vec3(.32, .32, .33), smoothstep(0, .55, age)), lit = soot.mul(air.day.skyOn(vec3(0, .3, 0)).add(air.day.SUNLIGHT.mul(u.direct).mul(side).mul(.6)))
    const body = smoothstep(1, .1, r.add(n.sub(.5).mul(1.5)).add(n2.sub(.5).mul(.5))), a1 = body.mul(fade)
    return vec4(mix(air.haze(normalize(look)), lit, exp(far.mul(-1 / 2600))), a1)
  })()
  const mesh = new THREE.Mesh(many(quad(), at.length / 4, { iAt: [new Float32Array(at), 4], iHow: [new Float32Array(how), 2] }), m)
  mesh.name = 'flare smoke'; mesh.renderOrder = 5; mesh.frustumCulled = false
  return mesh
}

// the fires: in the furnaces' burners, and the two great ones on the flares, torn by the wind
export function buildFires(air, flames, flares) {
  const at = [], how = [], { u } = air
  for (const f of flames) for (let k = 0; k < 2; k++) { at.push(f.x, f.y, f.z, .75 * f.s); how.push(2 * f.s, k * .5 + (f.x * .3) % 1, 0, 0) }
  flares.forEach((f, i) => { for (let k = 0; k < 6; k++) { at.push(f.x + Math.cos(k * 2.1) * .7, f.y - .6, f.z + Math.sin(k * 2.1) * .7, 8 + k % 3 * 2.6); how.push(17 + (k * 5) % 7, k * .173 + i * .4, 1, i) } })
  const m = air.material(THREE.DoubleSide); m.transparent = true; m.depthWrite = false; m.blending = THREE.AdditiveBlending
  const a = attribute('iAt', 'vec4'), h = attribute('iHow', 'vec4'), P = positionGeometry, big = h.z, up = P.y.add(.5), force = select(big.lessThan(.5), float(1), select(h.w.lessThan(.5), u.fire[0], u.fire[1])), tall = h.x.mul(mix(float(1), force, .55))
  const toEye = cameraPosition.sub(a.xyz), side = normalize(vec3(toEye.z, 0, toEye.x.negate()))
  const bend = up.mul(up).mul(tall).mul(big).mul(sin(u.time.mul(1.7).add(h.y.mul(9))).mul(.12).add(.42))
  const p1 = a.xyz.add(side.mul(P.x.mul(a.w).mul(mix(float(1), force, .3)))).add(vec3(bend, up.mul(tall), bend.mul(-.6)))
  m.vertexNode = cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(p1, 1)))
  const seed = varying(h.y), B = varying(big), F = varying(force)
  m.colorNode = Fn(() => {
    const p = uv(), x = p.x.sub(.5).mul(2), y = p.y, speed = mix(float(1.5), float(.85), B)
    const n = texture(air.noise, vec2(p.x.mul(.3).add(seed.mul(3.1)), y.mul(.42).sub(u.time.mul(speed).mul(.42)).add(seed))).x, n2 = texture(air.noise, vec2(p.x.mul(.8).add(seed), y.mul(1.1).sub(u.time.mul(speed).mul(1.1)))).w
    const body = float(1).sub(x.abs().div(mix(float(.34), float(.95), sin(y.mul(3.14).pow(.8).min(3.14))).mul(float(1.08).sub(y.mul(.75))))), v = body.add(n.sub(.5).mul(y.mul(2.6).add(.5))).add(n2.sub(.5).mul(y.mul(1.2).add(.15))).sub(y.mul(y).mul(.75))
    const hot = smoothstep(.02, .75, v), c = mix(vec3(1.5, .2, .015), vec3(3.2, 1.75, .55), hot).mul(smoothstep(0, .22, v)).mul(smoothstep(0, .05, y)).mul(smoothstep(1, .86, y)).toVar()
    // (driven hard, the great ones burn hotter: white at the heart)
    c.addAssign(vec3(.5, 1.5, 2.1).mul(hot.mul(hot)).mul(smoothstep(2, 5.5, F)).mul(B).mul(smoothstep(0, .05, y)).mul(smoothstep(1, .7, y)))
    // (the burners' fires are gas: blue at the root)
    return vec4(mix(c.mul(mix(vec3(1), vec3(.35, .5, 2.4), smoothstep(.4, .02, y))).mul(1.2), c.mul(.62).mul(F.min(1.5)), B), 1)
  })()
  const mesh = new THREE.Mesh(many(new THREE.PlaneGeometry(1, 1, 1, 8), at.length / 4, { iAt: [new Float32Array(at), 4], iHow: [new Float32Array(how), 4] }), m)
  mesh.renderOrder = 7; mesh.frustumCulled = false
  return mesh
}
// the flares' halo in the damp air: two big soft balls of light
export function buildHalos(air, flares) {
  const m = air.material(); m.transparent = true; m.depthWrite = false; m.blending = THREE.AdditiveBlending
  const a = attribute('iAt', 'vec4'), v0 = cameraViewMatrix.mul(vec4(a.xyz, 1)).xyz, size = max(a.w, v0.length().mul(.2))
  m.vertexNode = cameraProjectionMatrix.mul(vec4(v0.add(positionGeometry.mul(size)), 1))
  const k = varying(select(attribute('iWho', 'float').lessThan(.5), air.u.fire[0], air.u.fire[1]))
  m.colorNode = Fn(() => { const r = uv().sub(.5).length().mul(2); return vec4(air.FLARE.mul(pow(max(float(1).sub(r), 0), 2.6)).mul(k).mul(.2), 1) })()
  const mesh = new THREE.Mesh(many(quad(), flares.length, { iAt: [Float32Array.from(flares.flatMap(f => [f.x + 2, f.y + 8, f.z - 1, 95])), 4], iWho: [Float32Array.from(flares, (_, i) => i), 1] }), m)
  mesh.renderOrder = 4; mesh.frustumCulled = false
  return mesh
}

// cars on the roads out there: a white pair of lamps one way, red the other
export function buildCars(air, streets, { low = false } = {}) {
  const N = streets.length ? low ? 40 : 90 : 0, at = new Float32Array(N * 4), col = new Float32Array(N * 4), cars = []
  const ways = streets.map(s => { let l = 0; const d = s.line.map((p, i) => i ? l += Math.hypot(p[0] - s.line[i - 1][0], p[1] - s.line[i - 1][1]) : 0); return { ...s, d, l } }), total = ways.reduce((a, w) => a + w.l, 0)
  for (let i = 0; i < N; i++) { let q = (i + .5) / N * total, w = 0; while (w < ways.length - 1 && q > ways[w].l) q -= ways[w++].l; cars.push({ w: ways[w], s: q, k: 0, v: (13 + i * 7 % 9) * (i % 2 ? 1 : -1) }) }
  const m = air.material(); m.transparent = true; m.depthWrite = false; m.blending = THREE.AdditiveBlending
  const a = attribute('iAt', 'vec4'), v0 = cameraViewMatrix.mul(vec4(a.xyz, 1)).xyz, size = max(float(1.5), v0.length().mul(air.u.px).mul(3.6))
  m.vertexNode = cameraProjectionMatrix.mul(vec4(v0.add(positionGeometry.mul(size)), 1))
  const c = varying(attribute('iCol', 'vec4')), dim = varying(exp(v0.length().mul(-1 / 2600)))
  m.colorNode = Fn(() => { const r = uv().sub(.5).length().mul(2); return vec4(c.rgb.mul(smoothstep(.3, .05, r).add(exp(r.mul(-4)).mul(.5))).mul(dim).mul(smoothstep(1, .8, r)), 1) })()
  const g = many(quad(), N, { iAt: [at, 4], iCol: [col, 4] }), mesh = new THREE.Mesh(g, m)
  mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.visible = N > 0
  return { mesh, update(dt, eye, yAt) {
    cars.forEach((c1, i) => {
      const { line, d, l, w } = c1.w
      c1.s += c1.v * dt; if (c1.s < 0) { c1.s += l; c1.k = 0 } if (c1.s >= l) { c1.s -= l; c1.k = 0 }
      while (c1.k > 0 && d[c1.k] > c1.s) c1.k--; while (c1.k < d.length - 2 && d[c1.k + 1] < c1.s) c1.k++
      const p = line[c1.k], q = line[c1.k + 1], t = (c1.s - d[c1.k]) / (d[c1.k + 1] - d[c1.k] || 1), dx = q[0] - p[0], dz = q[1] - p[1], e = Math.hypot(dx, dz) || 1, sg = Math.sign(c1.v), x = p[0] + dx * t - dz / e * w * .45 * sg, z = p[1] + dz * t + dx / e * w * .45 * sg, o = i * 4
      const facing = ((eye.x - x) * dx + (eye.z - z) * dz) * sg > 0
      if (!c1.y || (i + (c1.n = (c1.n ?? 0) + 1)) % 6 === 0) c1.y = yAt(x, z) + 1.2
      at[o] = x; at[o + 1] = c1.y; at[o + 2] = z
      col[o] = facing ? 1.5 : 1; col[o + 1] = facing ? 1.4 : .05; col[o + 2] = facing ? 1.15 : .03
    })
    g.attributes.iAt.needsUpdate = g.attributes.iCol.needsUpdate = true
  } }
}
// a few points of light that move (the trucks' lamps): set(i, x, y, z, size, r, g, b), then send()
export function buildPoints(air, n) {
  const at = new Float32Array(n * 4), col = new Float32Array(n * 4), m = air.material(); m.transparent = true; m.depthWrite = false; m.blending = THREE.AdditiveBlending
  const a = attribute('iAt', 'vec4'), v0 = cameraViewMatrix.mul(vec4(a.xyz, 1)).xyz, size = select(a.w.greaterThan(0), max(a.w, v0.length().mul(air.u.px).mul(4)), 0)
  m.vertexNode = cameraProjectionMatrix.mul(vec4(v0.sub(normalize(v0).mul(.4)).add(positionGeometry.mul(size)), 1))
  const c = varying(attribute('iCol', 'vec4'))
  m.colorNode = Fn(() => { const r = uv().sub(.5).length().mul(2); return vec4(c.rgb.mul(smoothstep(.25, .04, r).mul(1.6).add(max(exp(r.mul(-4)).sub(.018), 0).mul(.7))), 1) })()
  const g = many(quad(), n, { iAt: [at, 4], iCol: [col, 4] }), mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6
  return { mesh, set(i, x, y, z, s, r, gr, b) { const o = i * 4; at[o] = x; at[o + 1] = y; at[o + 2] = z; at[o + 3] = s; col[o] = r; col[o + 1] = gr; col[o + 2] = b }, send() { g.attributes.iAt.needsUpdate = g.attributes.iCol.needsUpdate = true } }
}
