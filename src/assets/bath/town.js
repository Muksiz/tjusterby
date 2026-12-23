// Draws Borgå round the simhall (world/bathtown.js says where it all is): the map's own models of its houses, the cathedral,
// the square and the bridges, made into one mesh a sixth of the horizon and one of their joinery, which only shows near by;
// the refinery's far houses and woods behind them; the river; the streets painted from above into one picture that lies over
// the land. The shadows are one picture too, drawn from above when the sun has moved. Everything stands in the hall's metres.
import * as THREE from 'three/webgpu'
import { Discard, Fn, If, attribute, cameraPosition, exp, float, floor, fract, max, mix, normalize, positionGeometry, positionWorld, pow, sin, smoothstep, step, texture, uniform, varying, vec2, vec3, vec4 } from 'three/tsl'
import { HALL_TURN } from '../../world/bathentry.js'
import { H0, MID, PARK, PER, RIVER, ROOM_BOXES, TORG, TRIM, bankShade, createTown, greenery, hOf, lotD, occupied, streetLamps, streets, toHere, toMap, townGrid, townHouses, yOf } from '../../world/bathtown.js'
import { ROOMS, ROOM_IDS } from '../../world/bathplan.js'
import { rng } from '../../world/geo.js'
import { MAT, NIGHT_MATS } from '../../world/kit.js'
import { KINDS as LANES } from '../../world/lanes.js'
import { marketFloor, marketGround } from '../../world/props.js'
import { alexanderBridge, bridgeSpanSamples, mannerheimBridge } from '../buildings/porvoobridges.js'
import { buildBlockGroup } from '../buildings/block.js'
import { cathedral } from '../buildings/cathedral.js'
import { garageGeos, homeGeos } from '../buildings/homes.js'
import { HOME_STYLES } from '../buildings/homeStyles.js'
import { marketSquare } from '../buildings/market.js'
import { buildOldPorvooGroup } from '../buildings/oldporvoo.js'
import { sight } from '../buildings/sights.js'
import { OUT } from './surfaces.js'
import { buildSea, createDaylight } from '../cabin/vista.js'
import { many } from '../oil/geometry.js'
import { buildGlows, buildPoints } from '../oil/glows.js'
import { farHouses, farWoods } from '../oil/land.js'
import { buildPlants } from '../oil/plants.js'
import { CARS } from '../vehicles/car.js'

const SECTORS = 6, SHADE = 340, srgb = v => 255 * Math.sqrt(Math.max(0, Math.min(1, v)))
const PLAIN = 0, PANE = 1, WINDOW = 2, LAMP = 3
const sectorOf = (x, z) => Math.floor((Math.atan2(z - MID[1], x - MID[0]) / 6.28319 + 1) * SECTORS) % SECTORS

// ---------- a mesh that takes in models ----------
// col: colour (its root) and how high over the foot, for the dark by the ground; aux: what it is (above), whose it is
class Bag {
  constructor() { this.n = 0; this.size = 1 << 14; this.pos = new Float32Array(this.size * 3); this.nrm = new Int8Array(this.size * 4); this.col = new Uint8Array(this.size * 4); this.aux = new Uint8Array(this.size * 4) }
  room(k) { if (this.n + k <= this.size) return; while (this.n + k > this.size) this.size *= 2; for (const [q, T, s] of [['pos', Float32Array, 3], ['nrm', Int8Array, 4], ['col', Uint8Array, 4], ['aux', Uint8Array, 4]]) { const a = new T(this.size * s); a.set(this[q]); this[q] = a } }
  // g: a geometry; M: from its own space to the hall's; tint: a colour over its own; what: PLAIN..LAMP; seed: whose; foot: y of its ground
  take(g, M, { tint = null, what = PLAIN, seed = 0, foot = 0 } = {}) {
    const P = g.attributes.position, Q = g.attributes.normal, K = g.attributes.color, I = g.index, k = I ? I.count : P.count, e = M.elements, { pos, nrm, col, aux } = (this.room(k), this)
    // (normals by the matrix alone: what is stretched here is stretched little)
    for (let i = 0; i < k; i++) {
      const v = I ? I.getX(i) : i, o = this.n++, x = P.getX(v), y = P.getY(v), z = P.getZ(v), X = Q ? Q.getX(v) : 0, Y = Q ? Q.getY(v) : 1, Z = Q ? Q.getZ(v) : 0
      const Wy = e[1] * x + e[5] * y + e[9] * z + e[13]
      pos[o * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[o * 3 + 1] = Wy; pos[o * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]
      const a = e[0] * X + e[4] * Y + e[8] * Z, b = e[1] * X + e[5] * Y + e[9] * Z, c = e[2] * X + e[6] * Y + e[10] * Z, l = 127 / (Math.hypot(a, b, c) || 1)
      nrm[o * 4] = a * l; nrm[o * 4 + 1] = b * l; nrm[o * 4 + 2] = c * l
      col[o * 4] = srgb((K ? K.getX(v) : 1) * (tint ? tint.r : 1)); col[o * 4 + 1] = srgb((K ? K.getY(v) : 1) * (tint ? tint.g : 1)); col[o * 4 + 2] = srgb((K ? K.getZ(v) : 1) * (tint ? tint.b : 1)); col[o * 4 + 3] = Math.max(0, Math.min(255, (Wy - foot) * 64))
      aux[o * 4] = what * 80; aux[o * 4 + 1] = seed
    }
  }
  // a whole model: every mesh in it that is shown, once an instance
  model(root, M, more = {}) {
    root.updateMatrixWorld(true)
    const inv = root.matrixWorld.clone().invert(), W = new THREE.Matrix4(), one = new THREE.Matrix4(), paint = new THREE.Color()
    const walk = o => {
      if (!o.visible) return
      const m = Array.isArray(o.material) ? o.material[0] : o.material
      if (o.isMesh && m && m.visible !== false && !m.map && !(m.transparent && m.opacity < .5) && o.geometry.attributes.position) {
        const night = NIGHT_MATS.some(q => q[0] === m), what = m === MAT.lamp || m === MAT.ledLamp ? LAMP : night ? WINDOW : m.metalness >= .3 && m.roughness < .3 ? PANE : PLAIN
        for (let i = 0, n = o.isInstancedMesh ? o.count : 1; i < n; i++) {
          W.multiplyMatrices(inv, o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(i, one); W.multiply(one) }
          W.premultiply(M); paint.copy(m.color ?? WHITE); if (o.instanceColor) paint.multiply(one1.fromArray(o.instanceColor.array, i * 3))
          this.take(o.geometry, W, { ...more, tint: paint, what })
        }
      }
      for (const c of o.children) walk(c)
    }
    walk(root)
  }
  geometry() {
    const g = new THREE.BufferGeometry(), { n } = this
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, n * 3), 3)); g.setAttribute('nrm', new THREE.BufferAttribute(this.nrm.slice(0, n * 4), 4, true)); g.setAttribute('col', new THREE.BufferAttribute(this.col.slice(0, n * 4), 4, true)); g.setAttribute('aux', new THREE.BufferAttribute(this.aux.slice(0, n * 4), 4, true))
    g.computeBoundingSphere()
    return g
  }
}
const WHITE = new THREE.Color(1, 1, 1), one1 = new THREE.Color()

// from the map's units (its heights too) to the hall's metres, and a thing's own place on the map in it
const TOWN = (() => { const [x, z] = toHere(0, 0); return new THREE.Matrix4().compose(new THREE.Vector3(x, -H0 * PER, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -HALL_TURN), new THREE.Vector3(PER, PER, PER)) })()
const spot = (x, y, z, a, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a), new THREE.Vector3(sx, sy, sz)).premultiply(TOWN)

// ---------- the ground's picture ----------
// The map's own painted ground with the streets, lanes, kerbs and lines on it: a square of the map `half` units each way
// round the hall, n pixels wide
function paintGround(town, ways, houses, half, n, fine) {
  const { map } = town, [cx, cz] = toMap(...MID), cv = document.createElement('canvas'), g = cv.getContext('2d'), k = n / half / 2
  cv.width = cv.height = n
  g.fillStyle = '#8fa65f'; g.fillRect(0, 0, n, n)
  g.setTransform(k, 0, 0, k, -(cx - half) * k, -(cz - half) * k); g.imageSmoothingQuality = 'high'
  if (map.cv) g.drawImage(map.cv, map.G.x0, map.G.z0, map.G.w, map.G.h)
  g.lineJoin = g.lineCap = 'round'
  const trace = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])) }, stroke = (c, w, dash = []) => { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash); g.stroke() }
  const near = l => l.some(p => Math.abs(p[0] - cx) < half * 1.1 && Math.abs(p[1] - cz) < half * 1.1)
  // (gardens: a hedge's shade and a mown lawn round each house)
  if (fine) for (const h of [...houses.near, ...houses.old]) {
    g.save(); g.translate(h.x, h.z); g.rotate(-h.a)
    const w = h.w / 2 + 2.6, d = h.d / 2 + 3.4
    if (h.kind !== 'block' && !houses.old.includes(h)) { g.fillStyle = 'rgba(62,92,38,.55)'; g.fillRect(-w, -d, w * 2, d * 2); g.fillStyle = 'rgba(134,170,80,.8)'; g.fillRect(-w + .5, -d + .5, w * 2 - 1, d * 2 - 1) }
    g.fillStyle = 'rgba(150,140,122,.85)'; g.fillRect(-h.w / 2 - .7, -h.d / 2 - .7, h.w + 1.4, h.d + 1.4); if (h.kind !== 'block') g.fillRect(-.8, h.d / 2, 1.6, 3.4)
    g.restore()
  }
  const lanes = (map.lanes ?? []).filter(l => near(l.pts)), roads = map.roads.filter(r => near(r.line))
  for (const l of lanes) { trace(l.pts); stroke(['#8a867c', '#a08f70', '#6f675d'][LANES[l.kind].tex], l.w + .7) }
  for (const l of lanes) { trace(l.pts); stroke(['#5d5e60', '#b7a684', '#8d8378'][LANES[l.kind].tex], l.w) }
  // (the pavements, the kerb, the asphalt with its worn tracks, the lines)
  for (const r of roads) { trace(r.line); stroke('#aaa598', r.w + (r.w < 8 ? 2.6 : 1)) }
  for (const r of roads) { trace(r.line); stroke('#d2cec2', r.w + .35) }
  for (const r of roads) { trace(r.line); stroke('#55565a', r.w) }
  if (fine) for (const r of roads) for (const o of [-1, 1]) { trace(r.line.map((p, i) => { const a = r.line[Math.max(0, i - 1)], b = r.line[Math.min(r.line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * o * r.w * .24, p[1] + (b[0] - a[0]) / l * o * r.w * .24] })); stroke('rgba(38,38,41,.15)', 1.3) }
  g.lineCap = 'butt'
  for (const r of roads) { trace(r.line); stroke('#e9e6da', fine ? .22 : .4, [2.2, 3.4]) }
  if (fine) for (const r of roads) for (const p of [r.line[3], r.line.at(-4)]) { // (a zebra near each end)
    if (!p) continue
    const i = r.line.indexOf(p), q = r.line[i + 1] ?? r.line[i - 1], a = Math.atan2(q[1] - p[1], q[0] - p[0])
    g.save(); g.translate(p[0], p[1]); g.rotate(a); g.fillStyle = '#efece2'; for (let v = -r.w / 2 + .5; v < r.w / 2 - .4; v += 1) g.fillRect(-1.3, v, 2.6, .5); g.restore()
  }
  g.setLineDash([])
  // the hall's own park over whatever ran there, and the drive from its doors to the nearest street
  const [ox, oz] = toMap(0, 0); g.save(); g.translate(ox, oz); g.rotate(HALL_TURN * -1); g.scale(1 / PER, 1 / PER)
  g.fillStyle = g.strokeStyle = '#86a052'; g.lineWidth = 17; g.lineJoin = 'round'
  for (const [a, b, c, d] of [...ROOM_BOXES, [-52, 46, 28, 54]]) { g.fillRect(a, c, b - a, d - c); g.strokeRect(a, c, b - a, d - c) }
  let best = null
  for (const s of ways) for (const p of s.line) { const d = Math.hypot(p[0] - 17, p[1] - 50); if (p[1] > 30 && (!best || d < best[2])) best = [p[0], p[1], d] }
  if (best) for (const [c, w] of [['#d2cec2', 8.4], ['#5d5e62', 7.4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(17, 46); g.quadraticCurveTo(17, best[1] * .5 + 25, best[0], best[1]); g.stroke() }
  g.lineCap = 'butt'
  { const { x0, x1, z0, z1, bay } = PARK; g.fillStyle = '#c4beb0'; g.fillRect(x0 - .3, z0 - .3, x1 - x0 + 9, z1 - z0 + .6); g.fillStyle = '#5a5b5f'; g.fillRect(x0, z0, x1 - x0 + 10, z1 - z0); g.fillStyle = '#e4e1d6'; for (let x = x0; x <= x1 + .1; x += bay) g.fillRect(x - .06, z0, .13, 4.9) }
  g.restore()
  const t = new THREE.CanvasTexture(cv); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping
  return t
}
// how much lamplight falls where: 0..1 over the same square metres as the shadows
function lampPools(lamps, n = 512) {
  const a = new Uint8Array(n * n), k = n / SHADE / 2, R = 11 * k
  for (const l of lamps) { const u = (l.x + l.ux * 2 - MID[0] + SHADE) * k, v = (l.z + l.uz * 2 - MID[1] + SHADE) * k; for (let j = Math.max(0, Math.ceil(v - R)); j <= Math.min(n - 1, v + R); j++) for (let i = Math.max(0, Math.ceil(u - R)); i <= Math.min(n - 1, u + R); i++) { const d = Math.hypot(i - u, j - v) / R; if (d < 1) a[j * n + i] = Math.min(255, a[j * n + i] + 255 * (1 - d) ** 2) } }
  const t = new THREE.DataTexture(a, n, n, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true
  return t
}

// ---------- the shadows ----------
// What stands, laid flat along the sun's rays and seen from above: white where it shades the ground. draw(renderer, sun)
// when the sun has moved. blocks: [{ x, z, w, d, h, a }], crowns: [{ x, z, r, h }]
function groundShadows(n) {
  const rt = new THREE.RenderTarget(n, n, { depthBuffer: false, format: THREE.RedFormat, generateMipmaps: false }), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), way = uniform(new THREE.Vector2())
  scene.background = new THREE.Color(0)
  const flat = (x, y, z) => vec4(x.sub(way.x.mul(y)).sub(MID[0]).div(SHADE), z.sub(way.y.mul(y)).sub(MID[1]).div(SHADE).negate(), .5, 1)
  const add = (shape, at, big, build) => { if (!at.length) return; const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false }); m.colorNode = vec4(1); m.vertexNode = build(attribute('iAt', 'vec4'), attribute('iBig', 'vec4'), positionGeometry); const q = new THREE.Mesh(many(shape, at.length / 4, { iAt: [new Float32Array(at), 4], iBig: [new Float32Array(big), 4] }), m); q.frustumCulled = false; scene.add(q) }
  const fill = (blocks, crowns, whole) => {
    // (the square's stalls, parasols and people as they are, its paving left out)
    if (whole) { const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false }), P = positionGeometry, up = attribute('up', 'float'); m.vertexNode = flat(P.x, up.max(0), P.z); m.colorNode = Fn(() => { If(varying(up).lessThan(1.5), () => { Discard() }); return vec4(1) })(); const q = new THREE.Mesh(whole, m); q.frustumCulled = false; scene.add(q) }
    add(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), blocks.flatMap(b => [b.x, b.z, Math.cos(b.a), Math.sin(b.a)]), blocks.flatMap(b => [b.w, b.h, b.d, 0]), (at, big, P) => { const u = P.x.mul(big.x), v = P.z.mul(big.z); return flat(at.x.add(u.mul(at.z)).add(v.mul(at.w)), P.y.mul(big.y), at.y.sub(u.mul(at.w)).add(v.mul(at.z))) })
    add(new THREE.IcosahedronGeometry(1, 1), crowns.flatMap(c => [c.x, c.z, 0, 0]), crowns.flatMap(c => [c.r, c.h, 0, 0]), (at, big, P) => flat(at.x.add(P.x.mul(big.x)), big.y.mul(P.y.mul(.42).add(.58)), at.y.add(P.z.mul(big.x))))
  }
  // how much of the ground at p (x and z) lies in the shade, its edge softened
  const at = p => { const q = p.sub(vec2(...MID)).div(SHADE * 2).add(.5), e = 1.1 / SHADE / 2, tap = (x, y) => texture(rt.texture, q.add(vec2(x * e, y * e))).x; return tap(0, 0).mul(.32).add(tap(1, .4).add(tap(-.4, 1)).add(tap(-1, -.4)).add(tap(.4, -1)).mul(.17)).mul(smoothstep(.5, .47, max(q.x.sub(.5).abs(), q.y.sub(.5).abs()))) }
  return {
    fill, at,
    draw(renderer, sun) { const k = Math.min(1, 4.5 * sun.y / (Math.hypot(sun.x, sun.z) || 1)) / Math.max(sun.y, .05); way.value.set(sun.x * k, sun.z * k); const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(was) },
    dispose() { rt.dispose(); scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.() }) },
  }
}

// ---------- all of it ----------
// S: the hall's materials (its light); map: index.js's surroundings. A generator: one step a turn, so that the loading
// screen goes on moving
export function* townSteps(S, map, { low = false, autumn = false } = {}) {
  const group = new THREE.Group(), town = createTown(map), { skyLight, skyBelow, haze, time } = S.uniforms, r = rng(1602); group.name = 'town'
  const thick = uniform(1 / 2600), tint = uniform(new THREE.Color(.6, .7, .8))
  const air = createDaylight({ above: skyLight.mul(OUT), below: skyBelow.mul(OUT), haze: tint, time, clear: p => exp(p.distance(cameraPosition).mul(thick).negate()) }), { u, noise } = air, made = air.material
  // (the rain forest's damp and the water's murk lie over it as over the rest: the scene's own fog)
  air.material = side => { const m = made(side); m.fog = true; return m }
  air.paint = .8; air.crown = autumn ? vec3(.34, .2, .03) : vec3(.1, .16, .035); air.needles = vec3(.03, .062, .028)
  void haze
  const houses = townHouses(town, { low }), ways = streets(town), taken = occupied(town, houses, ways), lamps = streetLamps(town, ways), green = greenery(town, houses, ways, taken, { low })
  yield
  const land = townGrid(town, { low }), blocks = [], crowns = [], lights = []

  // ----- the houses, a sixth of the horizon at a time -----
  const whole = Array.from({ length: SECTORS }, () => new Bag()), fine = Array.from({ length: SECTORS }, () => new Bag()), yAt = (mx, mz) => hOf(town.y(...toHere(mx, mz)))
  const block = (h, tall = h.h + Math.max(0, h.rh ?? 0) * .55) => blocks.push({ x: h.at[0], z: h.at[1], w: h.w * PER, d: h.d * PER, h: tall * PER, a: h.a - HALL_TURN })
  const kits = new Map(), geosOf = style => { if (!kits.has(style)) kits.set(style, homeGeos(style)); return kits.get(style) }, paint = new THREE.Color(), own = []
  let n = 0, square = null
  for (const h of houses.near) {
    const s = sectorOf(...h.at), seed = r.int(1, 255), y = yAt(h.x, h.z), foot = yOf(y)
    block(h)
    if (h.kind === 'block' && !h.style) { h.y = y; continue }
    const style = HOME_STYLES[h.style] ? h.style : 'torp', spec = HOME_STYLES[style], geos = geosOf(style), M = spot(h.x, y, h.z, h.a, h.w / spec.w, h.h / spec.h, h.d / spec.d)
    for (const part of ['wall', 'roof', 'fixed', 'lit', 'trim']) if (geos[part] && (part !== 'trim' || h.away < TRIM)) (part === 'trim' ? fine : whole)[s].take(geos[part], M, { tint: part === 'wall' || part === 'roof' ? paint.setHex(Math.max(0, h[part] ?? 0x8a8a86)) : null, what: part === 'lit' ? WINDOW : PLAIN, seed, foot })
    if (++n % 40 === 0) yield
  }
  for (const h of houses.garages) { block(h); const geos = garageGeos(h, false); own.push(...Object.values(geos)); for (const [part, g] of Object.entries(geos)) whole[sectorOf(...h.at)].take(g, spot(h.x, yAt(h.x, h.z), h.z, h.a), { tint: h[part] === undefined ? null : paint.setHex(h[part]), what: part === 'lit' ? PANE : PLAIN, foot: town.y(...h.at) }) }
  yield
  const gone = root => root.traverse(o => o.geometry?.dispose())
  for (let s = 0; s < SECTORS; s++) {
    const here = list => list.filter(h => sectorOf(...h.at) === s)
    for (const [list, build] of [[here(houses.near).filter(h => h.kind === 'block' && !h.style), l => buildBlockGroup(l)], [here(houses.old), l => buildOldPorvooGroup(l.map(({ y: _, ...h }) => h), yAt)]]) if (list.length) { const g = build(list); whole[s].model(g, TOWN, { seed: s * 37 + 11, foot: town.y(...list[0].at) - 6 }); gone(g) }
    yield
  }
  for (const h of houses.old) block(h, h.h + (h.rh ?? 2) * .55)
  for (const q of houses.sights) { const g = sight(q.id), box = new THREE.Box3().setFromObject(g); whole[sectorOf(...q.at)].model(g, spot(q.x, yAt(q.x, q.z), q.z, q.a), { foot: town.y(...q.at), seed: 90 }); block(q, box.max.y * .8); gone(g) }
  if (houses.church) {
    const [x, z, a] = houses.church, g = cathedral(), tower = g.getObjectByName('bellTower'), y = yAt(x, z), at = toHere(x, z)
    if (tower) { const c = Math.cos(a), s = Math.sin(a), tx = x + tower.position.x * c + tower.position.z * s, tz = z - tower.position.x * s + tower.position.z * c, p = toHere(tx, tz); tower.position.y = yAt(tx, tz) - y; blocks.push({ x: p[0], z: p[1], w: 14, d: 14, h: 50, a: a - HALL_TURN }) }
    whole[sectorOf(...at)].model(g, spot(x, y, z, a), { foot: town.y(...at), seed: 40 }); blocks.push({ x: at[0], z: at[1], w: 43 * PER, d: 20 * PER, h: 28 * PER, a: a - HALL_TURN }); gone(g)
  }
  yield
  if (map) {
    const [x, z, a] = TORG.site, g = marketSquare(TORG.w, TORG.d, marketGround(yAt), { season: map.season ?? 'summer' }), at = toHere(x, z)
    // (the fountain's jets move in a shader of their own: left out)
    g.traverse(o => { if (o.name === 'flow' || o.name === 'pool') o.visible = false })
    const b = new Bag(); b.model(g, spot(x, marketFloor(yAt), z, a), { foot: town.y(...at) - .5, seed: 7 }); gone(g)
    // (it slopes: how high each part stands is over the ground right there)
    const q = b.geometry(), P = q.attributes.position.array, up = new Float32Array(b.n), K = q.attributes.col.array
    for (let i = 0; i < b.n; i++) { up[i] = P[i * 3 + 1] - town.y(P[i * 3], P[i * 3 + 2]); K[i * 4 + 3] = Math.max(0, Math.min(255, up[i] * 64 + 20)) }
    q.setAttribute('up', new THREE.BufferAttribute(up, 1)); square = q
    // the two bridges over the river, on the streets' own lines
    const wet = (mx, mz) => town.y(...toHere(mx, mz)) < RIVER, line = (...names) => map.roads.filter(q => names.includes(q.name) && q.line.some(p => wet(p[0], p[1])))
    for (const [names, build] of [[['Mannerheimgatan', 'Västra Mannerheimleden'], mannerheimBridge], [['Alexandersgatan', 'Västra Alexandersgatan'], alexanderBridge]]) {
      const spans = line(...names).map(q => bridgeSpanSamples(q.line.map(p => [p[0], p[1], p[2] ?? 2.5]), wet, { pad: 2.5 })).filter(Boolean).sort((p, q) => q.at(-1).s - p.at(-1).s)
      if (!spans[0]) continue
      const b = build(spans[0], 3.5), m = spans[0][spans[0].length >> 1], p = toHere(m.x, m.z)
      whole[sectorOf(...p)].model(b, TOWN, { foot: RIVER - 4, seed: 3 }); gone(b)
    }
  }
  yield
  // lamp posts, with an arm out over the street
  const post = new THREE.CylinderGeometry(.06, .1, 7.6, 5).translate(0, 3.8, 0), arm = new THREE.BoxGeometry(1.7, .09, .16).translate(.8, 7.6, 0), head = new THREE.BoxGeometry(.7, .07, .24).translate(1.4, 7.54, 0), iron = new THREE.Color(0x4d5356); own.push(post, arm, head)
  for (const l of lamps) {
    if (l.near) { const M = spotHere(l.x, l.y, l.z, Math.atan2(-l.uz, l.ux)), b = fine[sectorOf(l.x, l.z)]; b.take(post, M, { tint: iron, foot: l.y }); b.take(arm, M, { tint: iron, foot: l.y }); b.take(head, M, { tint: WHITE, what: LAMP, foot: l.y }) }
    lights.push({ x: l.x + l.ux * 1.4, y: l.y + 7.4, z: l.z + l.uz * 1.4, c: [1, .74, .42], s: .9, k: .8 })
  }
  const shadows = groundShadows(low ? 1024 : 2048), skin = air.material()
  skin.colorNode = Fn(() => {
    const p = positionWorld, col = varying(attribute('col', 'vec4')), aux = varying(attribute('aux', 'vec4')), n = normalize(varying(attribute('nrm', 'vec4')).xyz), what = aux.x.mul(255 / 80)
    const pane = step(.5, what).mul(step(what, 2.5)), window1 = step(1.5, what).mul(step(what, 2.5)), lamp = step(2.5, what)
    // (paint, tile and brick are never quite even)
    const grain = texture(noise, vec2(p.x.add(p.z).mul(.31), p.y.mul(.42))).x.mul(.22).add(texture(noise, p.xz.mul(.043)).y.mul(.2)).add(.79)
    const dark = smoothstep(0, .55, col.a).mul(.42).add(.58), snow = u.winter.mul(smoothstep(.35, .7, n.y)).mul(pane.oneMinus())
    const albedo = mix(col.rgb.mul(col.rgb).mul(grain).mul(.92), vec3(.78, .82, .88), snow), own1 = albedo.mul(mix(dark, 1, snow)).mul(pane.mul(.65).oneMinus()), sun1 = air.shade({ p, n, albedo: own1, gloss: float(.12), wrap: .04 })
    // (paving, steps and what stands on them lie in the shade of the rest: the picture is of the ground, so nothing higher)
    const low1 = smoothstep(.95, .6, col.a).mul(smoothstep(.6, .9, n.y)), lit = mix(sun1, air.shade({ p, n, albedo: own1, wrap: -.999 }), shadows.at(p.xz).mul(low1))
    // the panes mirror the sky, and at dusk some of them light up
    const V = normalize(cameraPosition.sub(p)), F = pow(float(1).sub(max(n.dot(V), 0)), 4).mul(.75).add(.14), R = V.negate().reflect(n), sky = mix(air.air(R), u.zenith, smoothstep(.05, .6, R.y))
    const cell = floor(vec3(p.x.div(2.6), p.y.div(4.4), p.z.div(2.6))), home = fract(sin(cell.x.mul(12.9).add(cell.y.mul(78.2)).add(cell.z.mul(37.7)).add(aux.y.mul(631))).mul(43758.5))
    const glow = mix(vec3(1.5, .82, .34), vec3(1.15, 1.05, .82), step(.86, home)).mul(step(.42, home)).mul(window1).mul(u.lamps).mul(.62).add(vec3(1.6, 1.25, .8).mul(lamp).mul(u.lamps.mul(.8)))
    return vec4(air.veil(lit.add(sky.mul(F).mul(pane)).add(glow), p), 1)
  })()
  const joinery = []
  if (square) { const q = new THREE.Mesh(square, skin); q.name = 'town-square'; q.matrixAutoUpdate = false; group.add(q) }
  for (let s = 0; s < SECTORS; s++) for (const [b, name] of [[whole[s], 'houses'], [fine[s], 'joinery']]) {
    if (!b.n) continue
    const q = new THREE.Mesh(b.geometry(), skin); q.name = `town-${name}`; q.matrixAutoUpdate = false; group.add(q)
    if (name === 'joinery') joinery.push(q)
    yield
  }
  for (const kit of kits.values()) for (const g of Object.values(kit)) g.dispose()
  for (const g of own) g.dispose()
  farHouses(air, houses.far.map(h => ({ x: h.at[0], z: h.at[1], y: town.y(...h.at), a: h.a - HALL_TURN, w: (h.w ?? 4) * PER, d: (h.d ?? 5) * PER, h: (h.h ?? 2.4) * PER, r: (h.rh > 0 ? h.rh : h.roof >= 0 ? (h.d ?? 5) * .4 : .15) * PER, walls: Math.max(0, h.wall ?? 0xb5a58c), roof: h.roof >= 0 ? h.roof : 0x77797a })), lights, r, group)
  yield

  // ----- what grows -----
  for (let s = 0; s < SECTORS; s++) {
    const T = green.far.filter(t => sectorOf(t.x, t.z) === s)
    if (!T.length) continue
    farWoods(air, T, town.y, r, group)
    const q = group.children.at(-1), box = new THREE.Box3()
    for (const t of T) box.expandByPoint(new THREE.Vector3(t.x, town.y(t.x, t.z) + 8, t.z))
    q.geometry.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); q.geometry.boundingSphere.radius += 14; q.frustumCulled = true; q.name = 'town-woods'
  }
  const plants = buildPlants(air, green.near, { low, autumn }); plants.group.name = 'greenery'; group.add(plants.group)
  const WIDE = { linden: [3.6, 9], birch: [2.6, 13], scots: [2.6, 14], spruce: [2.4, 14], bush: [1.1, 1.8] }
  for (const t of green.near) if (WIDE[t.kind]) crowns.push({ x: t.x, z: t.z, r: WIDE[t.kind][0] * t.s, h: WIDE[t.kind][1] * t.s })
  for (const t of green.far) if (t.d < SHADE * 1.3) crowns.push({ x: t.x, z: t.z, r: 3 * t.s, h: 13 * t.s })
  for (const id of ROOM_IDS) { const { box: [a, b, c, d], y, h, crown } = ROOMS[id]; blocks.push({ x: (a + b) / 2, z: (c + d) / 2, w: b - a, d: d - c, h: y + (crown ? (h + crown) / 2 : h), a: 0 }) }
  shadows.fill(blocks, crowns, square)
  const pools = lampPools(lamps)
  yield

  // ----- the ground -----
  const { xs, zs, ys, nx, nz } = land, pos = new Float32Array(nx * nz * 3), nrm = new Int8Array(nx * nz * 4), flat = new Float32Array(nx * nz * 2), idx = [], [cx, cz] = toMap(...MID)
  for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++, i++) {
    const x = xs[k], z = zs[j], a = Math.max(0, k - 1), b = Math.min(nx - 1, k + 1), c = Math.max(0, j - 1), d = Math.min(nz - 1, j + 1), gx = -(ys[j * nx + b] - ys[j * nx + a]) / (xs[b] - xs[a]), gz = -(ys[d * nx + k] - ys[c * nx + k]) / (zs[d] - zs[c]), l = 127 / Math.hypot(gx, 1, gz), m = toMap(x, z)
    pos.set([x, ys[i], z], i * 3); nrm.set([gx * l, l, gz * l, 0], i * 4); flat.set([m[0] - cx, m[1] - cz], i * 2)
    if (!k || !j || [i, i - 1, i - nx, i - nx - 1].every(v => ys[v] < RIVER - 5)) continue
    const mx = (x + xs[k - 1]) / 2, mz = (z + zs[j - 1]) / 2
    if (ROOM_BOXES.some(q => mx > q[0] && mx < q[1] && mz > q[2] && mz < q[3])) continue
    idx.push(i - nx - 1, i - 1, i, i - nx - 1, i, i - nx)
  }
  const sheet = new THREE.BufferGeometry(); sheet.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sheet.setAttribute('nrm', new THREE.BufferAttribute(nrm, 4, true)); sheet.setAttribute('onMap', new THREE.BufferAttribute(flat, 2)); sheet.setIndex(idx)
  const paints = map && typeof document !== 'undefined' ? [[190, low ? 1024 : 2048, true], [1000, low ? 1024 : 2048, false]].map(([half, px, f]) => ({ half, t: paintGround(town, ways, houses, half, px, f) })) : [], turf = air.material()
  turf.colorNode = Fn(() => {
    const p = positionWorld, m = varying(attribute('onMap', 'vec2')), n0 = normalize(varying(attribute('nrm', 'vec4')).xyz), l = p.distance(cameraPosition), look = q => texture(q.t, m.div(q.half * 2).add(.5)).rgb
    const seen = paints.length ? mix(look(paints[0]), look(paints[1]), smoothstep(.86, .98, max(m.x.abs(), m.y.abs()).div(paints[0].half))) : vec3(.21, .32, .1)
    // (grass is what is greener than red or blue: it is uneven, asphalt only a little)
    const grass = smoothstep(.0, .06, seen.y.sub(max(seen.x.mul(.98), seen.z))), a = texture(noise, p.xz.mul(.037)), b = texture(noise, p.xz.mul(.29)), c = texture(noise, p.xz.mul(1.7)), near = smoothstep(130, 20, l)
    const bumps = a.x.sub(.5).mul(.7).add(b.x.sub(.5).mul(.55)).add(c.x.sub(.5).mul(.8).mul(near)), base = seen.mul(bumps.mul(grass.mul(.75).add(.25)).add(1)).mul(mix(vec3(1), vec3(.78, .84, .7), grass))
    const snow = u.winter.mul(grass.mul(.55).add(.4)).mul(smoothstep(.2, .5, a.y.add(.2))), albedo = mix(base, vec3(.76, .81, .88), snow)
    const at = p.xz.sub(vec2(...MID)).div(SHADE * 2).add(.5), inside = smoothstep(.5, .47, max(at.x.sub(.5).abs(), at.y.sub(.5).abs())), dark = shadows.at(p.xz)
    const sunny = air.shade({ p, n: n0, albedo, wrap: .02 }), shady = air.shade({ p, n: vec3(0, 1, 0), albedo: albedo.mul(.9), wrap: -.999 }), pool = texture(pools, at).x.mul(inside).mul(u.lamps)
    return vec4(air.veil(mix(sunny, shady, dark).add(albedo.mul(vec3(1.5, .95, .45)).mul(pool).mul(.75)), p), 1)
  })()
  const ground = new THREE.Mesh(sheet, turf); ground.name = 'town-ground'; ground.frustumCulled = false; ground.matrixAutoUpdate = false; group.add(ground)
  yield
  if (map) group.add(buildSea(air, land, { level: RIVER, mirrored: bankShade(town) }))
  if (lights.length) group.add(buildGlows(air, [], lights, RIVER))
  const traffic = map ? buildTraffic(air, town, ways, houses, { low }) : null
  if (traffic) group.add(...traffic.meshes)

  return {
    group, air, shadows,
    // eye: the camera's place; state: { winter, lamps, cloud, mist }, light: { sun, way, sky, zenith }
    update(dt, eye, { winter = 0, lamps: on = 0, thick: k = 1 / 2600, reduce = false } = {}) {
      u.winter.value = winter; u.lamps.value = on; thick.value = k
      plants.update(eye, winter); traffic?.update(reduce ? 0 : dt, on)
      for (const q of joinery) q.visible = q.geometry.boundingSphere.center.distanceTo(eye) - q.geometry.boundingSphere.radius < TRIM
    },
    tint,
    // the pools mirror it without its joinery and its cars: nobody makes them out among the waves
    lean(on) { for (const q of joinery) { if (on) { q.userData.was = q.visible; q.visible = false } else q.visible = q.userData.was } if (traffic) traffic.meshes[0].visible = !on },
    dispose() { plants.dispose(); air.dispose(); shadows.dispose(); pools.dispose(); for (const q of paints) q.t.dispose() },
  }
}
const spotHere = (x, y, z, a) => new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z)

// Cars on the streets, and some that stand by the houses: one mesh, moved a few numbers a car a frame
function buildTraffic(air, town, ways, houses, { low = false }) {
  const r = rng(745), roads = ways.map(s => { let l = 0; return { ...s, d: s.line.map((p, i) => i ? l += Math.hypot(p[0] - s.line[i - 1][0], p[1] - s.line[i - 1][1]) : 0), get l() { return this.d.at(-1) } } }).filter(s => s.l > 60)
  if (!roads.length) return null
  const total = roads.reduce((a, s) => a + s.l, 0), N = low ? 12 : 28, cars = [], still = []
  for (let i = 0; i < N; i++) { let q = (i + r()) / N * total, k = 0; while (k < roads.length - 1 && q > roads[k].l) q -= roads[k++].l; cars.push({ way: roads[k], s: Math.min(q, roads[k].l), k: 0, v: r.range(8, 12.5) * (i % 2 ? 1 : -1) }) }
  for (const h of houses.near) if (still.length < (low ? 4 : 14) && h.away < 240 && r() < .4) { const t = h.a - HALL_TURN, o = (h.d / 2 + 2.4) * PER, u = (r() - .5) * h.w * PER * .5, x = h.at[0] + Math.sin(t) * o + Math.cos(t) * u, z = h.at[1] + Math.cos(t) * o - Math.sin(t) * u; if (lotD(x, z) > 4 && town.y(x, z) > RIVER + 1) still.push([x, town.y(x, z), z, t]) }
  for (let x = PARK.x0 + PARK.bay / 2; x < PARK.x1; x += PARK.bay) if (r() < .62) still.push([x, town.y(x, 46.6), 46.6 + r.range(-.2, .2), Math.PI / 2 * (r() < .7 ? 1 : -1)])
  const M = N + still.length, at = new Float32Array(M * 4), look = new Float32Array(M * 4), PAINTS = [0xd8d9d6, 0x2b2d31, 0x8d9297, 0x9c2a22, 0x2d4a72, 0x3c5844, 0xc9b27a, 0xeceae2], c = new THREE.Color(), points = buildPoints(air, N * 2)
  for (let i = 0; i < M; i++) { c.setHex(r.pick(PAINTS)); look.set([c.r, c.g, c.b, 1.32], i * 4) }
  still.forEach((q, i) => at.set(q, (N + i) * 4))
  const bag = new Bag(), I = new THREE.Matrix4(); bag.take(CARS.oktania.paint, I, { what: PANE }); bag.take(CARS.oktania.parked, I)
  const g = bag.geometry(), inst = many(g, M, { iAt: [at, 4], iLook: [look, 4] }), m = air.material(), A = attribute('iAt', 'vec4'), L = attribute('iLook', 'vec4'), cs = A.w.cos(), sn = A.w.sin(), turn = v => vec3(v.x.mul(cs).add(v.z.mul(sn)), v.y, v.z.mul(cs).sub(v.x.mul(sn)))
  const w = turn(positionGeometry.mul(L.w)).add(A.xyz); m.positionNode = w
  m.colorNode = Fn(() => { const p = varying(w), n = normalize(varying(turn(attribute('nrm', 'vec4').xyz))), q = varying(attribute('col', 'vec4')).rgb, body = varying(attribute('aux', 'vec4')).x.greaterThan(.2).select(1, 0); return vec4(air.veil(air.shade({ p, n, albedo: mix(q.mul(q), varying(L).rgb, body).mul(.85), gloss: float(.8) }).add(u0(air).mul(smoothstep(.2, 1, n.y)).mul(.08)), p), 1) })()
  const mesh = new THREE.Mesh(inst, m); mesh.name = 'cars'; mesh.frustumCulled = false; points.mesh.name = 'car lamps'
  return {
    meshes: [mesh, points.mesh],
    update(dt, lamps) {
      for (let i = 0; i < N; i++) {
        const q = cars[i], { line, d, l, w: wide } = q.way
        q.s += q.v * dt; if (q.s < 0) { q.s += l; q.k = d.length - 2 } else if (q.s >= l) { q.s -= l; q.k = 0 }
        while (q.k > 0 && d[q.k] > q.s) q.k--
        while (q.k < d.length - 2 && d[q.k + 1] < q.s) q.k++
        const a = line[q.k], b = line[q.k + 1], e = d[q.k + 1] - d[q.k] || 1, t = (q.s - d[q.k]) / e, way = Math.sign(q.v), dx = (b[0] - a[0]) / e * way, dz = (b[1] - a[1]) / e * way, x = a[0] + (b[0] - a[0]) * t - dz * wide * .23, z = a[1] + (b[1] - a[1]) * t + dx * wide * .23, o = i * 4
        // (the ground under it, asked for now and then: a bridge keeps the height of its banks)
        if (q.y === undefined || (i + (q.n = (q.n ?? 0) + 1)) % 4 === 0) { const y = town.y(x, z); q.to = y < RIVER + 1.5 ? Math.max(q.to ?? 0, RIVER + 3) : y; q.y ??= q.to }
        q.y += (q.to - q.y) * Math.min(1, dt * 6)
        const size = Math.min(1, q.s / 7, (l - q.s) / 7)
        at[o] = x; at[o + 1] = q.y + .06; at[o + 2] = z; at[o + 3] = Math.atan2(-dz, dx); look[o + 3] = 1.32 * Math.max(0, size)
        const k = lamps * size
        points.set(i * 2, x + dx * 2.9, q.y + .95, z + dz * 2.9, 1.1 * (k > .05), 1.3 * k, 1.15 * k, .85 * k); points.set(i * 2 + 1, x - dx * 2.9, q.y + 1, z - dz * 2.9, .8 * (k > .05), .9 * k, .05 * k, .03 * k)
      }
      inst.attributes.iAt.needsUpdate = inst.attributes.iLook.needsUpdate = true; points.send()
    },
  }
}
const u0 = air => air.u.zenith
