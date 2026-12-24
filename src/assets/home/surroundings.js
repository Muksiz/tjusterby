// What is seen from the player's house and garden (world/homevista.js says where it all is): Tjusterby's river valley with its
// fields, farms, roads and woods, out to the hills on the horizon. Near by the trees are whole and the houses the map's own
// models; farther off cones and boxes; past that the woods are one sheet raised to their tops, with trees only where they
// are seen against something. The air between turns it all pale and blue. Everything stands in the house's metres.
import * as THREE from 'three/webgpu'
import { Fn, attribute, cameraPosition, float, max, mix, normalize, positionGeometry, positionWorld, pow, sin, smoothstep, texture, uniform, varying, vec2, vec3, vec4 } from 'three/tsl'
import { PER, bales, WHOLE, canopy, createHomeVista, farTrees, grain, homeGreenery, homeGrid, homeHouses, homeRoads, poles, roadway, skylineOf, toMap } from '../../world/homevista.js'
import { rng } from '../../world/geo.js'
import { HOME_LAYOUT } from '../../world/homeplan.js'
import { KINDS as LANES } from '../../world/lanes.js'
import { KINDS as NAMES } from '../../world/paint.js'
import { clumpGeometry } from '../../world/plants.js'
import { PLAYER_HOME } from '../../world/playerhome.js'
import { garageGeos, hallGeos, homeGeos } from '../buildings/homes.js'
import { HOME_STYLES } from '../buildings/homeStyles.js'
import { buildSea, createDaylight } from '../cabin/vista.js'
import { turned } from '../oil/air.js'
import { many } from '../oil/geometry.js'
import { buildGlows } from '../oil/glows.js'
import { farHouses } from '../oil/land.js'
import { buildPlants } from '../oil/plants.js'
import { Bag, PLAIN, WINDOW, houseSkin } from '../vista/houses.js'
import { groundShadows } from '../vista/shadows.js'
import { buildTraffic } from '../vista/traffic.js'
import { buildWoods } from '../vista/woods.js'

const home = PLAYER_HOME.house, MID = [0, -6], SHADE = 160, FIELDS = 200
// the ground's pictures: how far each reaches (the map's units)
const PICTURES = [60, 230, 1200]
// the crops as they stand (paint.js PAL.crops, ripe), linear
const CROPS = [[.36, .42, .11], [.55, .37, .12], [.52, .42, .18], [.42, .44, .14], [.42, .31, .17], [.3, .4, .1], [.62, .5, .06]]

// ---------- the ground's picture ----------
// The map's painted ground with the roads and lanes on it: a square of it `half` units each way round the house, n pixels
// wide
function paintGround(map, houses, half, n) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), k = n / half / 2, far = map.far ?? map
  cv.width = cv.height = n
  g.fillStyle = '#8fa65f'; g.fillRect(0, 0, n, n)
  g.setTransform(k, 0, 0, k, -(home.x - half) * k, -(home.z - half) * k); g.imageSmoothingQuality = 'high'
  for (const m of far === map ? [map] : [far, map]) if (m.cv) g.drawImage(m.cv, m.G.x0, m.G.z0, m.G.w, m.G.h)
  g.lineJoin = g.lineCap = 'round'
  const near = l => l.some(p => Math.abs(p[0] - home.x) < half * 1.3 && Math.abs(p[1] - home.z) < half * 1.3), fine = half < 300
  const trace = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])) }, stroke = (c, w, dash = []) => { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash); g.stroke() }
  const beside = (line, o) => line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * o, p[1] + (b[0] - a[0]) / l * o] })
  // (a farm's yard: gravel round the house, trodden out into the grass)
  if (fine) for (const h of [...houses.near, ...houses.garages]) { g.save(); g.translate(h.x, h.z); g.rotate(-(h.a ?? 0)); for (const [e, c] of [[4.4, 'rgba(120,132,78,.5)'], [2.6, 'rgba(158,146,116,.6)'], [1, 'rgba(150,138,112,.9)']]) { g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, h.w * .62 + e, h.d * .62 + e, 0, 0, 7); g.fill() } g.restore() }
  for (const l of map.lanes) if (near(l.pts)) { const gravel = LANES[l.kind].tex === 1; trace(l.pts); stroke('#8b8960', l.w + 1); stroke(gravel ? '#a8987a' : '#66676a', l.w); if (gravel && fine) { trace(l.pts); stroke('rgba(120,126,72,.55)', l.w * .22) } }
  const roads = far.roads.filter(r => near(r.line))
  // (a verge, a gravelled shoulder, the asphalt with its worn tracks)
  for (const r of roads) { trace(r.line); stroke('#8c945c', r.w + 2.6); stroke('#a09880', r.w + .8) }
  for (const r of roads) { trace(r.line); stroke(r.w === 4.8 ? '#a99a7d' : '#5c5d61', r.w) }
  if (fine) for (const r of roads) for (const o of [-1, 1]) for (const t of [.13, .37]) { trace(beside(r.line, o * r.w * t)); stroke('rgba(36,36,40,.2)', r.w * .09) }
  g.lineCap = 'butt'
  for (const r of roads) if (r.w >= 6) { trace(r.line); stroke('#e8d9a0', fine ? .14 : .3, [2.2, 4.4]); if (fine) for (const o of [-1, 1]) { trace(beside(r.line, o * (r.w / 2 - .32))); stroke('#e4e1d6', .11) } }
  const t = new THREE.CanvasTexture(cv); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping
  return t
}
// What the ground is, a unit a pixel within FIELDS: red water, green a tilled field, blue which crop (its rows' bearing)
function groundKinds(map) {
  const n = FIELDS * 2, a = new Uint8Array(n * n * 4), { G, idx } = map.far ?? map, near = map, kindOf = (m, x, z) => { const i = Math.floor(x - m.G.x0), j = Math.floor(z - m.G.z0); return i < 0 || j < 0 || i >= m.G.w || j >= m.G.h ? null : m.idx[j * m.G.w + i] }
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o += 4) {
    const x = home.x - FIELDS + i + .5, z = home.z - FIELDS + j + .5, k = kindOf(near, x, z) ?? kindOf({ G, idx }, x, z) ?? 0, name = NAMES[k] ?? 'meadow'
    if (name === 'water') a[o] = 255; else if (name.startsWith('farm')) { a[o + 1] = 255; a[o + 2] = +name.slice(4) * 32 + 16 }
  }
  const t = new THREE.DataTexture(a, n, n); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true
  return t
}

// ---------- the fields' grain ----------
function buildGrain(air, rows, group) {
  const { u } = air, A = attribute('iAt', 'vec4'), H = attribute('iHow', 'vec4'), P = positionGeometry, m = air.material(THREE.DoubleSide), r = rng(5)
  const blow = sin(u.time.mul(1.1).add(A.x.mul(.17)).add(A.z.mul(.11))).mul(.6).add(sin(u.time.mul(2.7).add(A.x)).mul(.2)).mul(P.y.mul(P.y)).mul(.12), w = turned(P.mul(A.w), H.w).add(A.xyz).add(vec3(blow, 0, blow.mul(-.6)))
  m.positionNode = w
  // (lit at the corners. Dark down among the stems, and the ears a little lighter than the straw)
  const E = varying(air.shade({ p: w, n: vec3(0, 1, 0), albedo: vec3(1), wrap: .3 })), tone = varying(attribute('color', 'vec3')), up = varying(P.y), crop = mix(varying(H.xyz), vec3(.16, .26, .06), u.fresh)
  m.colorNode = Fn(() => vec4(air.veil(crop.mul(tone).mul(smoothstep(-.1, .8, up).mul(.85).add(.22)).mul(E), positionWorld), 1))()
  for (const fine of [true, false]) {
    const list = rows.filter(q => q.fine === fine), at = new Float32Array(list.length * 4), how = new Float32Array(list.length * 4)
    if (!list.length) continue
    list.forEach((q, i) => { at.set([q.x, q.y, q.z, q.s], i * 4); const c = CROPS[q.crop] ?? CROPS[1], k = r.range(.72, 1.15); how.set([c[0] * k, c[1] * k, c[2] * k, q.a], i * 4) })
    const shape = clumpGeometry(fine ? { blades: 8, height: .84, width: .015, spread: .4, lean: .18, ear: .15 } : { blades: 5, height: .84, width: .045, spread: .5, lean: .14, ear: .14 })
    const mesh = new THREE.Mesh(many(shape, list.length, { iAt: [at, 4], iHow: [how, 4] }), m); mesh.name = 'grain'; mesh.frustumCulled = false; group.add(mesh)
  }
}

// ---------- the wires along the road ----------
function buildWires(air, runs) {
  const pos = [], up = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), o = new THREE.Vector3(), N = 9
  for (const run of runs) for (let i = 1; i < run.length; i++) for (const e of [-.85, 0, .85]) {
    const [p, q] = [run[i - 1], run[i]]; o.set(e, 0, 0).applyAxisAngle(up, p.a); a.set(p.x + o.x, p.y + 8.15, p.z + o.z); o.set(e, 0, 0).applyAxisAngle(up, q.a); b.set(q.x + o.x, q.y + 8.15, q.z + o.z)
    const at = t => [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - 4 * .75 * t * (1 - t), a.z + (b.z - a.z) * t]
    for (let k = 0; k < N; k++) pos.push(...at(k / N), ...at((k + 1) / N))
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  const m = new THREE.LineBasicNodeMaterial({ transparent: true, depthWrite: false }); m.fog = false
  // (a wire is thinner than a pixel from here: the thinner, the fainter)
  m.colorNode = Fn(() => { const p = positionWorld; return vec4(air.veil(air.shade({ p, n: vec3(0, 1, 0), albedo: vec3(.05) }), p), float(34).div(p.distance(cameraPosition)).clamp(.08, .85)) })()
  const q = new THREE.LineSegments(g, m); q.name = 'wires'; q.renderOrder = 1
  return q
}

// ---------- all of it ----------
// above, below, haze: the light's uniforms (createDaylight's); clear(p): how much comes through the air from p. A
// generator: one step a turn, so that the loading screen goes on moving
export function* surroundingsSteps(map, { above, below, haze, clear, low = false }) {
  const group = new THREE.Group(), U = v => uniform(v), time = U(0), r = rng(1965); group.name = 'Tjusterby'
  // (blue light is scattered most and red least: dark woods turn blue before they turn pale)
  const air = createDaylight({ above, below, haze, time, clear: p => pow(vec3(clear(p)), vec3(.72, 1, 1.5)) }), { u, noise } = air
  air.hazeV = p => vec4(air.air(normalize(p.sub(cameraPosition))), clear(p))
  // (the seasons go on while one is here: autumn's colours, and spring's)
  u.autumn = U(0); u.fresh = U(0); u.wet = U(0)
  air.paint = .8; air.crown = mix(mix(vec3(.1, .16, .035), vec3(.36, .2, .03), u.autumn), vec3(.17, .25, .06), u.fresh); air.needles = vec3(.027, .055, .027); air.turn = u.autumn; air.laden = .55
  const vista = createHomeVista(map), clears = skylineOf(vista, { ways: low ? 300 : 540 }), houses = homeHouses(vista, clears, { low }), roadD = roadway(vista), lights = [], blocks = [], crowns = []
  yield
  const green = homeGreenery(vista, houses, roadD, { low }), trees = farTrees(vista, clears, roadD, houses, { low }), rows = grain(vista, houses, roadD, { low }), wires = poles(vista)
  yield

  // ----- houses and what else is built -----
  const bag = new Bag(), fine = new Bag(), up = new THREE.Vector3(0, 1, 0), spot = (x, y, z, a, s = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, a), new THREE.Vector3(...s)), paint = new THREE.Color(), own = []
  const still = []
  for (const h of [...houses.near, ...houses.garages]) {
    const garage = houses.garages.includes(h), spec = garage ? null : HOME_STYLES[h.style] ?? HOME_STYLES.torp, geos = garage ? h.hall ? hallGeos(h) : garageGeos(h, h.open) : homeGeos(HOME_STYLES[h.style] ? h.style : 'torp'), y = vista.y(...h.at), a = h.a - home.a, seed = r.int(1, 255)
    const M = spot(h.at[0], y, h.at[1], a, garage ? [PER, PER, PER] : [h.w / spec.w * PER, h.h / spec.h * PER, h.d / spec.d * PER])
    for (const [part, g] of Object.entries(geos)) { (part === 'trim' ? fine : bag).take(g, M, { tint: h[part] >= 0 ? paint.setHex(h[part]) : null, what: part === 'lit' ? WINDOW : PLAIN, seed, foot: y }); own.push(g) }
    blocks.push({ x: h.at[0], z: h.at[1], w: h.w * PER, d: h.d * PER, h: ((h.h ?? 2.5) + Math.max(0, h.rh ?? 1) * .55) * PER, a })
    if (!garage) { lights.push({ x: h.at[0] + Math.sin(a) * h.d * PER * .56, y: y + 2.6, z: h.at[1] + Math.cos(a) * h.d * PER * .56, c: [1, .76, .44], s: .7, k: .8 }); const o = (h.d / 2 + 2.6) * PER, e = h.w * PER * .3, x = h.at[0] + Math.sin(a) * o + Math.cos(a) * e, z = h.at[1] + Math.cos(a) * o - Math.sin(a) * e; if (r() < .7 && roadD(x, z) > .5) still.push([x, vista.y(x, z), z, a + r.range(-.3, .3)]) }
  }
  const { garage } = HOME_LAYOUT
  blocks.push({ x: 0, z: 0, w: 9.6, d: 12.6, h: 4.6, a: 0 }, { x: (garage.x0 + garage.x1) / 2, z: (garage.z0 + garage.z1) / 2, w: garage.x1 - garage.x0, d: garage.z1 - garage.z0, h: garage.h + .6, a: 0 })
  const wood = new THREE.Color(0x6d5c49), dark = new THREE.Color(0x3a3c3e), pole = new THREE.CylinderGeometry(.1, .15, 9, 7).translate(0, 4.1, 0), arm = new THREE.BoxGeometry(2, .12, .1).translate(0, 8, 0), cup = new THREE.CylinderGeometry(.05, .06, .16, 6), bale = new THREE.CylinderGeometry(.72, .72, 1.2, 16).rotateZ(Math.PI / 2).translate(0, .66, 0)
  own.push(pole, arm, cup, bale)
  for (const run of wires) for (const p of run) {
    const M = spot(p.x, p.y, p.z, p.a)
    bag.take(pole, M, { tint: wood, foot: p.y }); bag.take(arm, M, { tint: wood, foot: p.y }); blocks.push({ x: p.x, z: p.z, w: .3, d: .3, h: 8.4, a: 0 })
    for (const e of [-.85, 0, .85]) fine.take(cup, new THREE.Matrix4().makeTranslation(e, 8.12, 0).premultiply(M), { tint: dark, foot: p.y })
  }
  const straw = new THREE.Color(0xc9ac6c), film = new THREE.Color(0xe6e7e2)
  bales(vista, roadD).forEach((b, i) => { bag.take(bale, spot(b.x, b.y, b.z, b.a), { tint: i % 4 ? straw : film, foot: b.y }); if (Math.hypot(b.x, b.z) < SHADE) blocks.push({ x: b.x, z: b.z, w: 1.2, d: 1.4, h: 1.3, a: b.a }) })
  // (two masts with their red lamps, as every horizon here has)
  const mast = new THREE.CylinderGeometry(.7, 1.1, 1, 5).translate(0, .5, 0), pale = new THREE.Color(0xb9bcbc); own.push(mast)
  for (const [x, z, h] of [[1050, -820, 150], [-760, 1150, 130]]) { const y = vista.y(x, z); bag.take(mast, spot(x, y, z, 0, [1, h, 1]), { tint: pale, foot: y }); for (let k = 1; k < 4; k++) lights.push({ x, y: y + h * k / 3, z, c: [1, .05, .02], s: 1.6, k: 1.6, blink: k === 3 ? .4 : 0 }) }
  const shadows = groundShadows(low ? 1024 : 2048, { mid: MID, half: SHADE }), skin = houseSkin(air, shadows), solid = (b, name) => { const q = new THREE.Mesh(b.geometry(), skin); q.name = name; q.matrixAutoUpdate = false; group.add(q); return q }
  if (bag.n) solid(bag, 'houses')
  if (fine.n) solid(fine, 'joinery')
  for (const g of own) g.dispose()
  if (wires.length) group.add(buildWires(air, wires))
  farHouses(air, houses.far.map(h => ({ x: h.at[0], z: h.at[1], y: vista.y(...h.at), a: (h.a ?? 0) - home.a, w: (h.w ?? 4) * PER, d: (h.d ?? 5) * PER, h: (h.h ?? 2.4) * PER, r: (h.rh > 0 ? h.rh : (h.d ?? 5) * .4) * PER, walls: Math.max(0, h.wall ?? 0xb5a58c), roof: h.roof > 0 ? h.roof : 0x5a4a44 })), lights, r, group)
  yield

  // ----- what grows -----
  const whole = low ? WHOLE.low : WHOLE.high
  buildWoods(air, trees.filter(t => t.d >= whole), vista.y, r, group)
  for (const t of trees) if (t.d < whole) green.push({ kind: ['spruce', 'scots', 'birch'][t.kind], x: t.x, y: vista.y(t.x, t.z) - .15, z: t.z, s: t.s * .95, a: t.a, sun: 1, far: true })
  const plants = buildPlants(air, green, { low }); plants.group.name = 'greenery'; group.add(plants.group)
  const field = new THREE.Group(); buildGrain(air, rows, field); group.add(field)
  const WIDE = { linden: [3.4, 9], birch: [2.5, 12], scots: [2.4, 13], spruce: [2.3, 14], bush: [1, 1.6] }
  for (const t of green) if (WIDE[t.kind] && !t.far) crowns.push({ x: t.x, z: t.z, r: WIDE[t.kind][0] * t.s, h: WIDE[t.kind][1] * t.s })
  for (const t of trees) if (t.d < SHADE * 1.25) crowns.push({ x: t.x, z: t.z, r: 2.8 * t.s, h: 13 * t.s })
  shadows.fill(blocks, crowns, null)
  yield

  // ----- the land -----
  const steps = homeGrid(vista, low)
  let made = steps.next()
  for (; !made.done; made = steps.next()) yield
  const land = made.value, { xs, zs, ys, nx, nz } = land, pos = new Float32Array(nx * nz * 3), flat = new Float32Array(nx * nz * 3), idx = []
  let bay = false
  for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++, i++) {
    const x = xs[k], z = zs[j], top = canopy(vista, x, z), m = toMap(x, z)
    pos.set([x, ys[i] + top, z], i * 3); flat.set([m[0] - home.x, m[1] - home.z, Math.min(1, top / 5)], i * 3)
    if (!bay && ys[i] < vista.sea - .3 && clears(x, z, vista.sea + 1)) bay = true
    if (k && j) idx.push(i - nx - 1, i - 1, i, i - nx - 1, i, i - nx)
  }
  const sheet = new THREE.BufferGeometry(); sheet.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sheet.setAttribute('onMap', new THREE.BufferAttribute(flat, 3)); sheet.setIndex(idx); sheet.computeVertexNormals()
  yield
  const paints = [], kinds = groundKinds(map)
  if (typeof document !== 'undefined') for (const half of PICTURES) { paints.push({ half, t: paintGround(map, houses, half, low ? 1024 : 2048) }); yield }
  const turf = air.material()
  turf.colorNode = Fn(() => {
    const p = positionWorld, on = varying(attribute('onMap', 'vec3')), m = on.xy, n0 = normalize(varying(attribute('normal', 'vec3'))), v = p.sub(cameraPosition), l = v.length(), look = q => texture(q.t, m.div(q.half * 2).add(.5)).rgb, reach = max(m.x.abs(), m.y.abs())
    let seen = paints.length ? look(paints.at(-1)) : vec3(.21, .32, .1)
    for (const q of paints.slice(0, -1).reverse()) seen = mix(look(q), seen, smoothstep(.84, .98, reach.div(q.half)))
    // (the map's colours are a board game's: here a little greyer and darker)
    seen = mix(vec3(seen.dot(vec3(.3, .6, .1))), seen, .8).mul(vec3(.74, .74, .66))
    const inside = smoothstep(FIELDS, FIELDS - 12, reach), what = texture(kinds, m.div(FIELDS * 2).add(.5)), yard = smoothstep(9, 26, p.xz.length().sub(8)), ditch = smoothstep(.15, .5, what.x).mul(inside), wet = smoothstep(.42, .7, what.x).mul(inside).mul(yard), tilled = smoothstep(.4, .6, what.y).mul(inside)
    // (its banks, and the ditch it has shrunk to by the garden, are grown over)
    seen = mix(seen, vec3(.13, .17, .045), ditch)
    const a = texture(noise, p.xz.mul(.0113)), b = texture(noise, p.xz.mul(.071)), c = texture(noise, p.xz.mul(.47)), d = texture(noise, p.xz.mul(2.3)), near = smoothstep(75, 12, l), mid = smoothstep(420, 90, l)
    const grass = smoothstep(.0, .05, seen.y.sub(max(seen.x.mul(.98), seen.z))), living = max(grass, tilled)
    // the fields: rows near by, and the wheel tracks between them that are seen from afar
    const turn = what.z.mul(9).floor().mul(.7), way = m.x.mul(turn.cos()).add(m.y.mul(turn.sin())), row = sin(way.mul(8.6)).mul(.16).mul(near), track = smoothstep(.965, .99, sin(way.mul(.72)).abs()).mul(.3).mul(smoothstep(300, 60, l))
    const bumps = a.x.sub(.5).mul(.6).add(b.x.sub(.5).mul(.6)).add(c.x.sub(.5).mul(.55).mul(mid)).add(d.x.sub(.5).mul(.7).mul(near)).mul(living.mul(.75).add(.25)).add(row.sub(track).mul(tilled)).add(1)
    // (dry patches and lush ones)
    const dry = smoothstep(.42, .66, a.y.mul(.6).add(b.y.mul(.4))).mul(grass)
    let col = mix(seen, seen.mul(vec3(1.28, 1.02, .8)), dry).mul(bumps)
    // (between the straws one looks down on the soil: the nearer, the more of it)
    col = mix(col, mix(col.mul(vec3(.66, .62, .5)), vec3(.1, .085, .035).mul(bumps), smoothstep(90, 14, l).mul(.8)), tilled)
    const lum = col.y, late = vec3(lum.mul(1.0), lum.mul(.72), lum.mul(.3)), early = vec3(lum.mul(.62), lum.mul(1.02), lum.mul(.3))
    col = mix(mix(col, late, u.autumn.mul(living).mul(.75)), early, u.fresh.mul(living).mul(.7))
    // the woods' tops from afar: spruce and pine, a birch wood here and there, dark between the crowns
    const tuft = texture(noise, p.xz.mul(.026)).x.mul(.55).add(texture(noise, p.xz.mul(.093)).z.mul(.45)), leafy = smoothstep(.5, .66, a.w.mul(.5).add(b.x.mul(.5))), tops = mix(air.needles.mul(.95), air.crown.mul(.62), leafy.mul(.75)).mul(tuft.mul(2.1).sub(.12).max(.12))
    col = mix(col, tops, on.z)
    const white = u.winter.mul(mix(living.mul(.35).add(.6), smoothstep(.35, .75, tuft).mul(.55), on.z)).mul(smoothstep(.12, .4, b.y.add(.25))), albedo = mix(col.mul(u.wet.mul(-.3).add(1)), vec3(.76, .81, .88), white)
    const bump = vec3(c.y.sub(.5), 0, c.x.sub(.5)).mul(mid.mul(.5)).add(vec3(tuft.sub(.5), 0, b.y.sub(.5)).mul(on.z).mul(1.1)), n = normalize(n0.add(bump)), dark = shadows.at(p.xz)
    const ground = mix(air.shade({ p, n, albedo, wrap: .04 }), air.shade({ p, n: vec3(0, 1, 0), albedo: albedo.mul(.88), wrap: -.999 }), dark)
    // the river: the sky in it, broken by the current; brown where one looks down into it
    const V = v.div(l).negate(), r1 = texture(noise, p.xz.mul(vec2(.09, .14)).add(vec2(u.time.mul(.012), u.time.mul(-.007)))), wave = normalize(vec3(r1.x.sub(.5).mul(.12), 1, r1.y.sub(.5).mul(.12))), F = pow(float(1).sub(max(wave.dot(V), .02)), 5).mul(.96).add(.04), R = V.negate().reflect(wave), sky = mix(air.air(R), u.zenith, smoothstep(.03, .6, R.y.abs()))
    const water = mix(vec3(.03, .035, .025).mul(air.shade({ p, n: vec3(0, 1, 0), albedo: vec3(1) })), sky.mul(.62), F).add(u.sun.mul(pow(max(R.dot(u.sunAt), 0), 160)).mul(1.4)), river = mix(water, air.shade({ p, n: vec3(0, 1, 0), albedo: vec3(.68, .73, .8) }), u.winter)
    return vec4(air.veil(mix(ground, river, wet), p), 1)
  })()
  const ground = new THREE.Mesh(sheet, turf); ground.name = 'land'; ground.frustumCulled = false; ground.matrixAutoUpdate = false; group.add(ground)
  yield
  if (bay) group.add(buildSea(air, land, { level: vista.sea, mirrored: () => 0 }))
  for (const l of lights) l.wet = false
  group.add(buildGlows(air, [], lights, vista.sea))
  const traffic = buildTraffic(air, homeRoads(vista).filter(q => q.w > 5), still, low ? 3 : 7, vista.y)
  if (traffic) group.add(...traffic.meshes)

  return {
    group, vista, air, shadows,
    // eye: the camera's place; climate: homeclimate.js's; light: { sun: colour by strength, at: the way to it, zenith, px: a pixel's
    // width a metre off }
    update(renderer, clock, dt, eye, climate, light) {
      time.value = clock
      u.winter.value = climate.winter; u.autumn.value = climate.autumn; u.fresh.value = climate.spring; u.wet.value = climate.wet * (1 - climate.winter); u.lamps.value = climate.lamps * .5 + climate.night * .8
      u.sun.value.copy(light.sun); u.sunAt.value.copy(light.at); u.zenith.value.copy(light.zenith); u.px.value = light.px
      plants.update(eye, climate.winter); traffic?.update(dt, u.lamps.value)
      field.visible = rows.length > 0 && climate.winter < .5 && climate.autumn < .5
      if (renderer && (!this.at || this.at.distanceToSquared(light.at) > 2e-5)) { this.at = (this.at ?? new THREE.Vector3()).copy(light.at); shadows.draw(renderer, light.at) }
    },
    dispose() { plants.dispose(); air.dispose(); shadows.dispose(); kinds.dispose(); for (const q of paints) q.t.dispose() },
  }
}
