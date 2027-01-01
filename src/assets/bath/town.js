// Draws Borgå round the simhall (world/bath/bathtown.js says where it all is): the map's own models of its houses, the cathedral,
// the square and the bridges, made into one mesh a sixth of the horizon and one of their joinery, which only shows near by;
// the refinery's far houses and woods behind them; the river; the streets painted from above into one picture that lies over
// the land. The shadows are one picture too, drawn from above when the sun has moved. Everything stands in the hall's metres.
import * as THREE from 'three/webgpu'
import { Fn, attribute, cameraPosition, exp, max, min, mix, normalize, positionWorld, pow, smoothstep, texture, uniform, varying, vec2, vec3, vec4 } from 'three/tsl'
import { HALL_TURN } from '../../world/bathentry.js'
import { H0, MID, PARK, PER, RIVER, ROOM_BOXES, TORG, TRIM, bankShade, createTown, greenery, hOf, lawnGrass, lotD, lotY, occupied, streetLamps, streets, toHere, toMap, townGrid, townHouses, treetops, yOf } from '../../world/bath/bathtown.js'
import { ROOMS, ROOM_IDS, faceOf, portalsOf, sideOf } from '../../world/bath/bathplan.js'
import { rng } from '../../world/geo.js'
import { KINDS as LANES } from '../../world/lanes.js'
import { PLANTERS } from '../../world/marketplan.js'
import { marketFloor, marketGround } from '../../world/props.js'
import { alexanderBridge, bridgeSpanSamples, mannerheimBridge } from '../buildings/porvoobridges.js'
import { buildBlockGroup } from '../buildings/block.js'
import { cathedral } from '../buildings/cathedral.js'
import { garageGeos, homeGeos } from '../buildings/homes.js'
import { HOME_STYLES } from '../buildings/homeStyles.js'
import { marketSquare } from '../buildings/market.js'
import { buildOldPorvooGroup } from '../buildings/oldporvoo.js'
import { sight } from '../buildings/sights.js'
import { skinOut } from './outside.js'
import { OUT } from './surfaces.js'
import { buildSea, createDaylight } from '../cabin/vista.js'
import { buildGlows } from '../oil/glows.js'
import { farHouses } from '../oil/land.js'
import { buildPlants } from '../oil/plants.js'
import { Bag, LAMP, PANE, PLAIN, WHITE, WINDOW, houseSkin } from '../vista/houses.js'
import { groundShadows } from '../vista/shadows.js'
import { buildTraffic } from '../vista/traffic.js'
import { buildTufts } from '../vista/tufts.js'
import { buildWoods } from '../vista/woods.js'

const SECTORS = 6, SHADE = 340
const sectorOf = (x, z) => Math.floor((Math.atan2(z - MID[1], x - MID[0]) / 6.28319 + 1) * SECTORS) % SECTORS

// from the map's units (its heights too) to the hall's metres, and a thing's own place on the map in it
const TOWN = (() => { const [x, z] = toHere(0, 0); return new THREE.Matrix4().compose(new THREE.Vector3(x, -H0 * PER, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -HALL_TURN), new THREE.Vector3(PER, PER, PER)) })()
const spot = (x, y, z, a, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a), new THREE.Vector3(sx, sy, sz)).premultiply(TOWN)

// ---------- the ground's picture ----------
// The map's own painted ground with the streets, lanes, kerbs and lines on it: a square of the map `half` units each way
// round the hall, n pixels wide
function paintGround(town, ways, houses, half, n, fine, course) {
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
  for (const [a, b, c, d] of [...ROOM_BOXES, [-52, 46, 28, 54], [-10, 54, -84, -60]]) { g.fillRect(a, c, b - a, d - c); g.strokeRect(a, c, b - a, d - c) }
  if (course) {
    // Gravel walks across the gardens where the other wings used to stand.
    for (const [color, width] of [['#75814e', 3.2], ['#c5b99b', 2.6]]) {
      g.strokeStyle = color; g.lineWidth = width; g.beginPath()
      g.moveTo(-92, -83); g.bezierCurveTo(-60, -26, 4, -93, 38, -71)
      g.bezierCurveTo(84, -45, 28, -24, 17, 44); g.stroke()
    }
  }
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

// ---------- all of it ----------
// S: the hall's materials (its light); map: index.js's surroundings. A generator: one step a turn, so that the loading
// screen goes on moving
export function* townSteps(S, map, { low = false, autumn = false, course = null } = {}) {
  const group = course?.town ?? new THREE.Group(), town = createTown(map), { skyLight, skyBelow, haze, time } = S.uniforms, r = rng(1602); group.name = 'town'
  const thick = uniform(1 / 2600), tint = uniform(new THREE.Color(.6, .7, .8))
  const through = p => exp(p.distance(cameraPosition).mul(thick).negate())
  const air = createDaylight({ above: skyLight.mul(OUT), below: skyBelow.mul(OUT), haze: tint, time, clear: p => pow(vec3(through(p)), vec3(.72, 1, 1.5)) }), { u, noise } = air, made = air.material
  // (blue light is scattered most and red least: what is far turns blue before it turns pale)
  air.hazeV = p => vec4(air.air(normalize(p.sub(cameraPosition))), through(p))
  // (the rain forest's damp and the water's murk lie over it as over the rest: the scene's own fog)
  air.material = side => { const m = made(side); m.fog = true; return m }
  u.autumn = uniform(autumn ? 1 : 0)
  air.paint = .8; air.crown = mix(vec3(.1, .16, .035), vec3(.34, .2, .03), u.autumn); air.turn = u.autumn; air.needles = vec3(.03, .062, .028)
  void haze
  const houses = townHouses(town, { low }), ways = streets(town), taken = occupied(town, houses, ways), lamps = streetLamps(town, ways), green = greenery(town, houses, ways, taken, { low })
  // (lindens in the square's planters; winter's bare trees with their fairy lights are the square's own)
  if (map && map.season !== 'winter') for (const p of PLANTERS) { const [mx, mz, a] = TORG.site, c = Math.cos(a), q = Math.sin(a), [x, z] = toHere(mx + p.x * c + p.z * q, mz - p.x * q + p.z * c); green.near.push({ kind: 'linden', x, y: town.y(x, z) + .75, z, s: .62 * p.s, a: p.x, sun: 1 }) }
  if (course) {
    // Freestanding trees instead of ivy attached to the original floor plan.
    const garden = rng(134)
    for (const [x, z] of [[-74,-48], [-61,-56], [-34,-53], [-26,-71], [-9,-70], [3,-63], [16,-58], [25,-62], [44,-59], [53,-27], [28,-12], [20,10], [-65,-5], [-87,-14]]) {
      green.near.push({ kind: garden() < .5 ? 'birch' : 'linden', x, y: town.y(x, z), z, s: garden.range(.64, 1), a: garden()*6.28, sun: 1 })
    }
  } else climbers(green.near)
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
  for (const q of houses.sights) { const g = sight(q.id), box = new THREE.Box3().setFromObject(g); q.cars = g.userData.cars; whole[sectorOf(...q.at)].model(g, spot(q.x, yAt(q.x, q.z), q.z, q.a), { foot: town.y(...q.at), seed: 90 }); block(q, box.max.y * .8); gone(g) }
  if (houses.church) {
    const [x, z, a] = houses.church, g = cathedral(), tower = g.getObjectByName('bellTower'), y = yAt(x, z), at = toHere(x, z)
    if (tower) { const c = Math.cos(a), s = Math.sin(a), tx = x + tower.position.x * c + tower.position.z * s, tz = z - tower.position.x * s + tower.position.z * c, p = toHere(tx, tz); tower.position.y = yAt(tx, tz) - y; blocks.push({ x: p[0], z: p[1], w: 14, d: 14, h: 50, a: a - HALL_TURN }) }
    whole[sectorOf(...at)].model(g, spot(x, y, z, a), { foot: town.y(...at), seed: 40 }); blocks.push({ x: at[0], z: at[1], w: 43 * PER, d: 20 * PER, h: 28 * PER, a: a - HALL_TURN }); gone(g)
  }
  yield
  if (map) {
    const [x, z, a] = TORG.site, g = marketSquare(TORG.w, TORG.d, marketGround(yAt), { season: map.season ?? 'summer', crowns: false }), at = toHere(x, z)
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
  const shadows = groundShadows(low ? 1024 : 2048, { mid: MID, half: SHADE }), skin = houseSkin(air, shadows)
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
  buildWoods(air, green.far, town.y, r, group, { mid: MID, name: 'town-woods' })
  const plants = buildPlants(air, green.near, { low }); plants.group.name = 'greenery'; group.add(plants.group)
  const WIDE = { linden: [3.6, 9], birch: [2.6, 13], scots: [2.6, 14], spruce: [2.4, 14], bush: [1.1, 1.8] }
  for (const t of green.near) if (WIDE[t.kind]) crowns.push({ x: t.x, z: t.z, r: WIDE[t.kind][0] * t.s, h: WIDE[t.kind][1] * t.s })
  for (const t of green.far) if (t.d < SHADE * 1.3) crowns.push({ x: t.x, z: t.z, r: 3 * t.s, h: 13 * t.s })
  if (!course) for (const id of ROOM_IDS) { const { box: [a, b, c, d], y, h, crown } = ROOMS[id]; blocks.push({ x: (a + b) / 2, z: (c + d) / 2, w: b - a, d: d - c, h: y + (crown ? (h + crown) / 2 : h), a: 0 }) }
  shadows.fill(blocks, crowns, square)
  const pools = lampPools(lamps)
  yield

  const lawn = buildTufts(air, lawnGrass(town, taken, { low }), { blades: low ? 6 : 9, height: .15, width: .015, spread: .2, lean: .5 }, { shadows, name: 'lawn', reach: 60 }); group.add(lawn.group)
  yield

  // ----- the ground -----
  const { xs, zs, ys, nx, nz } = land, pos = new Float32Array(nx * nz * 3), nrm = new Int8Array(nx * nz * 4), flat = new Float32Array(nx * nz * 3), idx = [], [cx, cz] = toMap(...MID)
  for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++, i++) {
    const x = xs[k], z = zs[j], a = Math.max(0, k - 1), b = Math.min(nx - 1, k + 1), c = Math.max(0, j - 1), d = Math.min(nz - 1, j + 1), gx = -(ys[j * nx + b] - ys[j * nx + a]) / (xs[b] - xs[a]), gz = -(ys[d * nx + k] - ys[c * nx + k]) / (zs[d] - zs[c]), l = 127 / Math.hypot(gx, 1, gz), m = toMap(x, z)
    const top = treetops(town, x, z)
    pos.set([x, ys[i] + top, z], i * 3); nrm.set([gx * l, l, gz * l, 0], i * 4); flat.set([m[0] - cx, m[1] - cz, Math.min(1, top / 5)], i * 3)
    if (!k || !j || [i, i - 1, i - nx, i - nx - 1].every(v => ys[v] < RIVER - 5)) continue
    const mx = (x + xs[k - 1]) / 2, mz = (z + zs[j - 1]) / 2
    if (!course && ROOM_BOXES.some(q => mx > q[0] && mx < q[1] && mz > q[2] && mz < q[3])) continue
    idx.push(i - nx - 1, i - 1, i, i - nx - 1, i, i - nx)
  }
  const sheet = new THREE.BufferGeometry(); sheet.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sheet.setAttribute('nrm', new THREE.BufferAttribute(nrm, 4, true)); sheet.setAttribute('onMap', new THREE.BufferAttribute(flat, 3)); sheet.setIndex(idx)
  const paints = map && typeof document !== 'undefined' ? [[190, low ? 1024 : 2048, true], [1000, low ? 1024 : 2048, false]].map(([half, px, f]) => ({ half, t: paintGround(town, ways, houses, half, px, f, course) })) : [], turf = air.material()
  // A single rectangle around all three rooms would leave sky down both
  // sides of a narrow room. Reuse the terrain and cut only at the live walls.
  const edge = course && course.footprints.map(box => {
    const rect = uniform(box), d = positionWorld.xz.sub(rect.xy).abs().sub(rect.zw)
    return max(d.x, d.y)
  }).reduce((a, b) => min(a, b))
  if (edge) turf.maskNode = edge.greaterThanEqual(0)
  turf.colorNode = Fn(() => {
    const p = positionWorld, on = varying(attribute('onMap', 'vec3')), m = on.xy, n0 = normalize(varying(attribute('nrm', 'vec4')).xyz), l = p.distance(cameraPosition), look = q => texture(q.t, m.div(q.half * 2).add(.5)).rgb
    const seen = paints.length ? mix(look(paints[0]), look(paints[1]), smoothstep(.86, .98, max(m.x.abs(), m.y.abs()).div(paints[0].half))) : vec3(.21, .32, .1)
    // (grass is what is greener than red or blue: it is uneven, asphalt only a little)
    const grass = smoothstep(.0, .06, seen.y.sub(max(seen.x.mul(.98), seen.z))), a = texture(noise, p.xz.mul(.037)), b = texture(noise, p.xz.mul(.29)), c = texture(noise, p.xz.mul(1.7)), d = texture(noise, p.xz.mul(6.3)), near = smoothstep(130, 20, l), close = smoothstep(26, 4, l)
    const bumps = a.x.sub(.5).mul(.7).add(b.x.sub(.5).mul(.55)).add(c.x.sub(.5).mul(.8).mul(near)).add(d.x.sub(.5).mul(1.1).mul(close)), base1 = seen.mul(bumps.mul(grass.mul(.75).add(.25)).add(1)).mul(mix(vec3(1), vec3(.78, .84, .7), grass))
    // the woods' tops on the hills: dark between the crowns, a birch wood here and there
    const tuft = texture(noise, p.xz.mul(.026)).x.mul(.55).add(texture(noise, p.xz.mul(.093)).z.mul(.45)), tops = mix(air.needles, air.crown.mul(.62), smoothstep(.5, .66, a.w.mul(.5).add(b.x.mul(.5))).mul(.7)).mul(tuft.mul(2.1).sub(.12).max(.12)), base = mix(base1, tops, on.z)
    const verge = edge ? mix(vec3(.32, .30, .25).mul(bumps.mul(.14).add(1)), base, smoothstep(1.35, 1.48, edge)).mul(smoothstep(0, 1.1, edge).mul(.55).add(.45)) : base
    const snow = u.winter.mul(grass.mul(.55).add(.4)).mul(smoothstep(.2, .5, a.y.add(.2))), albedo = mix(verge, vec3(.76, .81, .88), snow)
    const at = p.xz.sub(vec2(...MID)).div(SHADE * 2).add(.5), inside = smoothstep(.5, .47, max(at.x.sub(.5).abs(), at.y.sub(.5).abs())), dark = shadows.at(p.xz)
    const sunny = air.shade({ p, n: n0, albedo, wrap: .02 }), shady = air.shade({ p, n: vec3(0, 1, 0), albedo: albedo.mul(.9), wrap: -.999 }), pool = texture(pools, at).x.mul(inside).mul(u.lamps)
    return vec4(air.veil(mix(sunny, shady, dark).add(albedo.mul(vec3(1.5, .95, .45)).mul(pool).mul(.75)), p), 1)
  })()
  const ground = new THREE.Mesh(sheet, turf); ground.name = 'town-ground'; ground.frustumCulled = false; ground.matrixAutoUpdate = false
  const root = course ? new THREE.Group().add(group) : group
  root.add(ground)
  yield
  if (map) group.add(buildSea(air, land, { level: RIVER, mirrored: bankShade(town) }))
  if (lights.length) group.add(buildGlows(air, [], lights, RIVER))
  const traffic = map ? buildTraffic(air, ways, parkedCars(town, houses, low), low ? 12 : 28, (x, z, was = 0) => { const y = town.y(x, z); return y < RIVER + 1.5 ? Math.max(was, RIVER + 3) : y }) : null // (a bridge keeps the height of its banks)
  if (traffic) group.add(...traffic.meshes)

  return {
    group: root, air, shadows,
    // eye: the camera's place; state: { winter, lamps, cloud, mist }, light: { sun, way, sky, zenith }
    update(dt, eye, { winter = 0, autumn: turned = 0, lamps: on = 0, thick: k = 1 / 2600, reduce = false } = {}) {
      u.winter.value = winter; u.autumn.value = turned; u.lamps.value = on; thick.value = k
      plants.update(eye, winter); traffic?.update(reduce ? 0 : dt, on)
      lawn.group.visible = winter < .5; if (lawn.group.visible) lawn.sight(eye)
      for (const q of joinery) q.visible = q.geometry.boundingSphere.center.distanceTo(eye) - q.geometry.boundingSphere.radius < TRIM
    },
    tint,
    // the pools mirror it without its joinery and its cars: nobody makes them out among the waves
    lean(on) { for (const q of joinery) { if (on) { q.userData.was = q.visible; q.visible = false } else q.visible = q.userData.was } lawn.group.visible = !on && u.winter.value < .5; if (traffic) traffic.meshes[0].visible = !on },
    dispose() { plants.dispose(); air.dispose(); shadows.dispose(); pools.dispose(); for (const q of paints) q.t.dispose() },
  }
}
const spotHere = (x, y, z, a) => new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z)

// What climbs the hall's own blank walls and grows at their feet, so that the rooms don't look out on bare plaster
function climbers(out) {
  const r = rng(77), TURN = { n: Math.PI, s: 0, e: Math.PI / 2, w: -Math.PI / 2 }, inside = (x, z) => ROOM_BOXES.some(([a, b, c, d]) => x > a - .2 && x < b + .2 && z > c - .2 && z < d + .2)
  // (the hedge along the great window)
  for (let x = -2; x < 48; x += .8) out.push({ kind: 'bush', x: x + r.range(-.1, .1), y: lotY(x, -68) - .1, z: -68 + r.range(-.12, .12), s: r.range(.36, .46), a: r() * 6.28, sun: 1 })
  for (const id of ROOM_IDS) {
    const R = ROOMS[id]
    if (R.y > .5 || id === 'rosa') continue
    for (const side of 'nsew') {
      if (R.windows.some(w => w.side === side)) continue
      const f = faceOf(R, side), off = skinOut(id, side) + .03, doors = portalsOf(id).filter(p => sideOf(p, id) === side), at = (u, d) => f.at === 'x' ? [f.c + f.out * d, u] : [u, f.c + f.out * d]
      for (let u = f.a + 1; u < f.b - 1; u += .62) {
        // (it covers a stretch, thins out, and starts again)
        const thick = Math.sin(u * .55 + f.c) + Math.sin(u * .21 + f.c * 2) * .7, top = Math.min(R.h - .6, 1.2 + thick * 2.6)
        if (doors.some(p => Math.abs(p.c - u) < p.w / 2 + .9)) continue
        const [x, z] = at(u, off), [ox, oz] = at(u, 1.5)
        if (inside(ox, oz) || lotY(ox, oz) > .5) continue
        for (let y = .4; y < top; y += .62) out.push({ kind: 'ivy', x: x + (f.at === 'x' ? 0 : r.range(-.2, .2)), y: lotY(ox, oz) + y, z: z + (f.at === 'x' ? r.range(-.2, .2) : 0), s: r.range(.75, 1.15), a: TURN[side], sun: 1 })
        if (r() < .3) { const [bx, bz] = at(u, r.range(.9, 1.6)); out.push({ kind: r() < .75 ? 'bush' : 'fern', x: bx, y: lotY(bx, bz) - .05, z: bz, s: r.range(.45, .95), a: r() * 6.28, sun: 1 }) }
      }
    }
  }
}

// the cars that stand by the houses and in the hall's own car park
function parkedCars(town, houses, low) {
  const r = rng(746), still = []
  for (const h of houses.near) if (still.length < (low ? 4 : 14) && h.away < 240 && r() < .4) { const t = h.a - HALL_TURN, o = (h.d / 2 + 2.4) * PER, u = (r() - .5) * h.w * PER * .5, x = h.at[0] + Math.sin(t) * o + Math.cos(t) * u, z = h.at[1] + Math.cos(t) * o - Math.sin(t) * u; if (lotD(x, z) > 4 && town.y(x, z) > RIVER + 1) still.push([x, town.y(x, z), z, t]) }
  for (let x = PARK.x0 + PARK.bay / 2; x < PARK.x1; x += PARK.bay) if (r() < .62) still.push([x, town.y(x, 46.6), 46.6 + r.range(-.2, .2), Math.PI / 2 * (r() < .7 ? 1 : -1)])
  // (and on the lots of the shops near it)
  for (const q of houses.sights) if (q.cars && !low) for (const c of q.cars) { const n = Math.sin(q.a), k = Math.cos(q.a), p = toHere(q.x + c.x * k + c.z * n, q.z - c.x * n + c.z * k); if (Math.hypot(...p) < 240) still.push([p[0], town.y(...p), p[1], c.ry + q.a - HALL_TURN]) }
  return still
}
