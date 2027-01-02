// The pictures in the Tycoon menu, drawn in the page that scripts/menuart.js opens: what each building and project is, out of
// the game's own models, standing where it belongs (a field, a road, the rails, the quay) in the sun of a summer evening.
// SCENES: a picture each, by the id in src/tycoon/game.js. draw(id) gives it as webps in base64: for a building's tile the
// scenery (bg) and the thing with its shadow (fg) apart, as the menu moves them apart when pointed at; for a project one picture (bg).
import * as THREE from 'three/webgpu'
import '@fontsource/rubik/latin-600.css'
import '@fontsource/rubik/latin-700.css'
import '@fontsource/rubik/latin-800.css'
import '@fontsource/rubik/latin-900.css'
import { MODELS } from '../../src/assets/vehicles/models.js'
import { sopbil } from '../../src/assets/vehicles/rubbishTruck.js'
import { airliner } from '../../src/assets/vehicles/airliner.js'
import { crownGeos, trunkGeo, LEAVES, BARK, TRUNK_H } from '../../src/assets/nature/tree.js'
import { gable } from '../../src/world/kit.js'
import { rng } from '../../src/world/geo.js'
import { cropGeometry } from '../../src/assets/nature/crop.js'
import { rockGeo } from '../../src/assets/nature/rock.js'
import { upgrade, UPGRADES } from '../../src/assets/buildings/upgrades.js'
import { dataCentre } from '../../src/assets/buildings/dataCentre.js'
import { garage, siteOffice, gupiStudio, dam, pipeStack } from '../../src/assets/buildings/works.js'
import { busStop } from '../../src/assets/buildings/busStop.js'
import { iceHall, biltemaShed } from '../../src/assets/buildings/bigsheds.js'
import { gupiMast } from '../../src/assets/buildings/gupiMast.js'
import { benkku } from '../../src/assets/buildings/benkku.js'
import { towerModel } from '../../src/assets/buildings/tower.js'
import { stationHouse } from '../../src/assets/buildings/railstation.js'
import { strom } from '../../src/assets/buildings/strom.js'
import { swimHall } from '../../src/assets/buildings/swimHall.js'
import { terminal, tower } from '../../src/assets/buildings/airport.js'
import { runwayTexture } from '../../src/assets/buildings/runway.js'
import { manor } from '../../src/assets/buildings/manor.js'
import { cathedral } from '../../src/assets/buildings/cathedral.js'
import { processUnits, chimney, tankFarm, sphereSet } from '../../src/assets/buildings/refinery.js'
import { plant } from '../../src/assets/lovisa/plant.js'
import { ship } from '../../src/assets/lovisa/ship.js'
import { church } from '../../src/assets/lovisa/church.js'

const GRASS = 0x6f9a3c, STUBBLE = 0xcfa544, EARTH = 0x9a7048, GRAVEL = 0xa58a62, PAVING = 0x8b8c88, FOREST = 0x5f7f3a
// how large the pictures are, and how much more than the tile shows there is of them, for the scenery to move in (style.css .pic img)
const SIZE = { tile: [560, 272], thumb: [320, 228] }, OVER = { tile: 1.14, thumb: 1.1 }

// ---------- what the pictures are of ----------
// things side by side: [what, x, z, turn, scale]
const group = (...list) => { const g = new THREE.Group(); for (const [o, x = 0, z = 0, ry = 0, s = 1] of list) { o.position.x += x; o.position.z += z; o.rotation.y += ry; o.scale.multiplyScalar(s); g.add(o) } return g }
const digger = (boom = .35, stick = .9, bucket = .7) => { const g = MODELS.digger(); g.userData.pose(boom, stick, bucket); return g }
// the cars of a train, its first one ahead (towards +x) and the rest behind it
const PITCH = 23.5
const train = (...kinds) => group(...kinds.map((k, i) => [MODELS.tagCar(k, !i), -i * PITCH]))
const matt = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: .95, flatShading: true, ...more })
const box = (w, h, d, color) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), matt(color))

// make: the thing itself, which the picture is framed round (keep: only what is ahead of this x counts). on: what it stands on,
// under: 'road', 'rails' or 'water' through the picture, along it; turn and up: where the camera is, round it (radians from
// its nose, +x) and over it; fill: how much of the picture it takes; round: heaps, bales, houses ([kind, x, z, size], in the
// thing's own lengths from its middle); crop: what grows beyond the field's cut part
const SCENES = {
  traktor: { make: MODELS.traktor, on: STUBBLE, rows: true, crop: 'wheat', round: [['bale', -1.25, -1.5, .22], ['bale', 1.7, -2.5, .22], ['bale', -3.3, -3.6, .22], ['bale', .2, -4.4, .22], ['barn', -13, -9.5, 1.3], ['manor', -8, -14, 1]] },
  lastbil: { make: () => MODELS.lastbil(0), under: 'road', round: [['units', -3, -5.6, 1], ['tanks', -5.6, -3.3, 1]] },
  grav: { make: digger, on: EARTH, round: [['heap', .95, -.85, .42, 0x6f4c30], ['heap', -1.35, -1.9, .5, 0x7d5836], ['pipes', -2.6, -1.3, 1], ['office', -1.9, -4.2, 1]] },
  dumper: { make: () => MODELS.dumper(0), on: GRAVEL, round: [['heap', -1.2, -1.2, .46, 0x77787a], ['heap', 1.3, -1.25, .36, 0x707274], ['heap', -2.9, -1.9, .7, 0x87857f], ['cross', -1.1, -3.2, 1.5]] },
  buss: { make: MODELS.buss, under: 'road', round: [['cathedral', -4.6, -8.6, 1], ['barn', -4.3, -3.2, 1], ['house', -5.4, -3, 1, 0xd8d3c0], ['house', -2.1, -4.6, 1]] },
  tag: { make: () => train('lok', 'vagn'), keep: -12, under: 'rails', round: [['barn', -3, -3.4, 1], ['house', -4.2, -2.7, 1]] },
  sopbil: { make: sopbil, under: 'road', round: [['ship', -6, -8, .9], ['barn', -4.6, -3.2, 1]] },
  dc: { make: () => dataCentre(), on: GRASS, turn: 1.1, up: .15, fill: .84 },

  naste: { make: () => group([processUnits()], [chimney(), 24, -8]), on: PAVING, turn: 1.15, up: .2 },
  p_lastbil: { make: garage, on: PAVING },
  p_schakt: { make: () => group([siteOffice()], [digger(), 9, 5, -.5]), on: GRAVEL },
  p_buss: { make: () => group([busStop()], [MODELS.buss(), -3, 5, 0]), on: GRASS, turn: 1 },
  p_hockey: { make: iceHall, on: PAVING, up: .2 },
  p_biltema: { make: biltemaShed, on: PAVING, up: .2 },
  p_haxvag: { make: () => MODELS.dumper(1), under: 'road', turn: 2.4, up: .3 },
  p_gupi: { make: () => group([gupiStudio()], [gupiMast().group, -9, -7]), on: FOREST, up: .16 },
  p_benkku: { make: () => benkku().group, on: PAVING, up: .12 },
  p_krep1: { make: () => towerModel(0), on: PAVING, up: .12, turn: 1, round: [['city', -1, -1.5, 1]] },
  p_krep2: { make: () => towerModel(1), on: PAVING, up: .12, turn: 1, round: [['city', -1, -1.5, 1]] },
  p_krep3: { make: () => towerModel(2), on: PAVING, up: .12, turn: 1, round: [['city', -1, -1.5, 1]] },
  p_krep4: { make: () => towerModel(3), on: PAVING, up: .12, turn: 1, round: [['city', -1, -1.5, 1]] },
  p_krepst: { make: () => stationHouse(0xd9a441), on: PAVING, up: .18 },
  p_strom: { make: () => { const s = strom(); s.set(true); return s.group }, on: GRASS, up: .3 },
  p_pendel: { make: () => train('lok', 'vagnp'), keep: -3, under: 'rails', turn: .5 },
  p_station: { make: () => stationHouse(0xa8322a), on: PAVING, up: .18 },
  p_godstag: { make: () => { const g = train('godsvagn', 'godsvagn'); return g }, keep: -12, under: 'rails', turn: .95, up: .18 },
  p_dubbel: { make: () => group([train('lok', 'vagn')], [train('lok', 'vagn'), -14, -5.5]), keep: -14, under: 'rails', tracks: 2, turn: .62, up: .3 },
  p_snabb: { make: () => train('lok', 'vagnp', 'vagn'), keep: -4, under: 'rails', turn: .34, up: .1 },
  p_lovisa: { make: () => train('lok', 'vagn'), keep: -12, under: 'rails', round: [['church', -2.4, -4.6, 1]] },
  p_karn: { make: plant, on: GRASS, up: .18 },
  p_sophamn: { make: ship, under: 'water', up: .18 },
  p_sopsort: { make: sopbil, on: PAVING, turn: 2.3, up: .3, round: [['heap', -1, -1, .4, 0x5f7f4a], ['heap', .2, -1.3, .4, 0x8a7a9a], ['heap', 1.1, -1, .36, 0xb98a3a]] },
  p_air0: { make: () => group([MODELS.dumper(0), 0, 0, 0]), on: FOREST, round: [['logs', -.9, -.9, .3], ['logs', .5, -1, .3]], stumps: true },
  p_air1: { make: () => group([digger(.5, .7, .9), 0, 0, 0], [MODELS.dumper(0), 8, 7, .3]), on: EARTH, round: [['heap', -.5, -.9, .4, 0x6f4c30]] },
  p_air2: { make: () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(190, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: runwayTexture(), roughness: .9 })); m.position.y = .05; return m }, on: GRASS, keep: 50, turn: 0, up: .14, fill: .9 },
  p_air3: { make: terminal, on: PAVING, up: .2, turn: .8 },
  p_air4: { make: tower, on: PAVING, up: .14 },
  p_flyg: { make: () => airliner(), on: 0x55585c, turn: .7, up: .14 },
  p_varme: { make: swimHall, on: PAVING, up: .2 },
  p_damm: { make: dam, under: 'water', up: .22 },
  p_kylning: { make: pipeStack, on: GRAVEL, up: .2 },
  ...Object.fromEntries(UPGRADES.map(id => [id, { make: () => upgrade(id), on: GRASS, up: .2, turn: 1.1 }])),
}
export const THUMBS = Object.keys(SCENES).filter(id => id.startsWith('p_') || id === 'naste'), TILES = Object.keys(SCENES).filter(id => !THUMBS.includes(id))

// ---------- drawing them ----------
let renderer = null
async function ready() {
  if (renderer) return
  renderer = new THREE.WebGPURenderer({ alpha: true, antialias: true, forceWebGL: true })
  // (the signs are written as they are made)
  await Promise.all([600, 700, 800, 900].map(n => document.fonts.load(`${n} 40px Rubik`)))
  await renderer.init()
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.04; renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setClearColor(0, 0)
}
const shows = o => o.isMesh && o.visible && o.geometry.attributes.position && !o.material.transparent && o.material.visible !== false
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })

// a ground's picture: its colour in soft patches, with grain and small stones (or straw) in it
const grounds = new Map()
function ground(color, { grain = .1, patch = .12, size = 48, specks = 9000, long = 1 } = {}) {
  const key = `${color} ${size}`
  if (!grounds.has(key)) {
    const n = 2048, c = canvas(n, n), g = c.getContext('2d'), r = rng(color & 1023)
    g.fillStyle = '#' + new THREE.Color(color).getHexString(); g.fillRect(0, 0, n, n)
    for (let i = 0; i < 420; i++) {
      const x = r() * n, y = r() * n, s = r.range(60, 330), q = g.createRadialGradient(x, y, 0, x, y, s), c0 = r() < .5 ? '255,236,150' : '30,40,10'
      q.addColorStop(0, `rgba(${c0},${r() * patch})`); q.addColorStop(1, `rgba(${c0},0)`)
      g.fillStyle = q
      for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) if (x + dx > -s && x + dx < n + s && y + dy > -s && y + dy < n + s) { g.setTransform(1, 0, 0, 1, dx, dy); g.fillRect(x - s, y - s, s * 2, s * 2) }
      g.setTransform(1, 0, 0, 1, 0, 0)
    }
    for (let i = 0; i < specks * 4; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,250,225' : '20,18,10'},${r() * grain * 2})`; const s = r.range(1, 5); g.fillRect(r() * n, r() * n, s * long, s) }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16
    grounds.set(key, [t, size])
  }
  return grounds.get(key)
}
function laid(w, d, color, look) {
  const [map, size] = ground(color, look), g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / size, p.getZ(i) / size)
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: .95 }))
}

const KIND = {
  heap(s, color, r) {
    const g = new THREE.ConeGeometry(s, s * .62, 22, 7).translate(0, s * .31, 0), p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .09 * Math.sin(a * 3 + color) + .05 * Math.sin(a * 7 + p.getY(i) * 5); p.setXYZ(i, p.getX(i) * k, p.getY(i) * (1 - .1 * (1 - k)), p.getZ(i) * k) }
    const m = group([new THREE.Mesh(g, matt(color))]), stones = rocks(60, color, r, () => { const a = r() * 6.3, d = s * r.range(.5, 1.25); return [Math.cos(a) * d, Math.max(0, (s - d) * .6), Math.sin(a) * d, s * r.range(.02, .07)] })
    m.add(stones); m.rotation.y = r() * 6
    return m
  },
  bale: (s, _, r) => { const m = group([new THREE.Mesh(new THREE.CylinderGeometry(s, s, s * 1.5, 26).rotateX(Math.PI / 2).translate(0, s, 0), [matt(0xdcb850), matt(0xc9a03c), matt(0xc9a03c)])]); for (const k of [.3, .55, .8]) for (const z of [-1, 1]) { const o = new THREE.Mesh(new THREE.TorusGeometry(s * k, s * .025, 5, 26), matt(0xefd27a)); o.position.set(0, s, z * s * .755); m.add(o) } m.rotation.y = r.range(.2, 1.3); return m },
  logs: s => group(...[[0, 0], [1, 0], [2, 0], [.5, 1], [1.5, 1], [1, 2]].map(([i, k]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(s * .15, s * .15, s * 2, 12).rotateZ(Math.PI / 2), [matt(k % 2 ? 0x8a5a3a : 0x6d4a30), matt(0xd9b380), matt(0xd9b380)]); m.position.set(0, s * (.15 + k * .26), i * s * .3); return [m] })),
  house: (s, color, r) => house(s, color ?? 0xe2b64c, r), barn: (s, _, r) => house(s, 0xa8322a, r),
  church: () => church(), manor: () => turned(manor(), .5), cathedral: () => turned(cathedral(), .9), ship: s => { const g = ship(); g.scale.setScalar(s); return turned(g, .2) },
  units: () => turned(processUnits(), .5), office: () => turned(siteOffice(), .35), pipes: () => turned(pipeStack(), .6), cross: s => { const g = upgrade('p_kross'); g.scale.setScalar(s); return turned(g, .5) },
  tanks: () => tankFarm([[0, 0], [17, 4], [-16, 7], [3, -16]].map(([x, z]) => ({ x, y: 0, z, r: 7, h: 9, roof: 'cone' }))), spheres: () => sphereSet([[0, 0], [13, 3], [26, 6]].map(([x, z]) => ({ x, y: 0, z, r: 5 }))),
  city: (_, __, r) => group(...Array.from({ length: 16 }, (_, i) => { const h = r.range(12, 34); return [box(r.range(9, 15), h, 10, [0xb9c0c4, 0xa9b2b8, 0xcfc8b8, 0x9fb0bc][i % 4]), -110 + i * 13, r.range(-26, 8)] })),
}
const turned = (g, a) => { g.rotation.y += a; return g }
function house(s, color, r) {
  const roof = new THREE.Mesh(gable(9, 6, 2.6, .4), matt(0x45403f)), g = group([box(9.1, .5, 6.1, 0x8d8b84)], [box(9, 4, 6, color)], [roof], [box(.8, 2.4, .8, 0x8b4a3a), 2, -.8])
  roof.position.y = 4; g.children[3].position.y = 5
  for (const x of [-4.5, 4.5]) for (const z of [-3, 3]) { const m = box(.28, 4, .28, 0xf2ede0); m.position.set(x, 0, z); g.add(m) }
  const pane = (x, y, z, w, h, turn) => { const f = group([box(w, h, .1, 0xf2ede0)], [box(w - .28, h - .28, .14, 0x2f4450)], [box(.08, h - .2, .18, 0xf2ede0)]); f.children[1].position.y = .14; f.children[2].position.y = .1; f.position.set(x, y, z); f.rotation.y = turn; g.add(f) }
  for (const x of [-3.1, -1.55, 1.55, 3.1]) pane(x, 1.5, 3.02, 1, 1.4, 0)
  for (const z of [-1.4, 1.4]) pane(4.52, 1.5, z, 1, 1.4, Math.PI / 2)
  const door = box(1.05, 2.3, .14, 0x3f5a4a); door.position.set(0, .4, 3.02); const step = box(1.7, .35, 1, 0x8d8b84); step.position.z = 3.5; g.add(door, step)
  g.rotation.y = r.range(.3, .5); g.scale.setScalar(s)
  return g
}
// n of one model at once: at(i) gives [x, y, z, size, turn], or null for none there
const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), COL = new THREE.Color()
function strewn(geo, mat, n, at, tint) {
  const m = new THREE.InstancedMesh(geo, mat, n)
  let k = 0
  for (let i = 0; i < n; i++) { const p = at(i); if (!p) continue; const [x, y, z, s, a = i * 2.4, tall = 1] = p; m.setMatrixAt(k, M4.compose(P3.set(x, y, z), QT.setFromAxisAngle(UP, a), S3.set(s, s * tall, s))); if (tint) m.setColorAt(k, tint(i)); k++ }
  m.count = k
  return m
}
const rocks = (n, color, r, at) => strewn(rockGeo(), matt(0xffffff), n, () => { const [x, y, z, s] = at(); return [x, y, z, s, r() * 6, .7] }, () => COL.setHex(color).multiplyScalar(r.range(.7, 1.3)))

// the trees: a mesh of crowns and one of stems for each kind
const CROWNS = crownGeos(), TRUNK = trunkGeo()
function forest(list, r) {
  return [0, 1, 2].flatMap(kind => {
    const at = list.filter(t => t[0] === kind)
    if (!at.length) return []
    const turns = at.map(() => r() * 6), crown = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, flatShading: true })
    return [strewn(CROWNS[kind], crown, at.length, i => [at[i][1], 0, at[i][2], at[i][3], turns[i], r.range(.92, 1.15)], () => COL.setHex(LEAVES[kind][Math.floor(r() * 4)]).multiplyScalar(r.range(1.15, 1.6))),
      ...at.map(([, x, z, s]) => { const m = new THREE.Mesh(TRUNK, matt(BARK[kind])); m.position.set(x, 0, z); m.scale.set(.2 * s, TRUNK_H[kind] * s, .2 * s); return m })]
  })
}

const FAR = 700
// the sky over a horizon at y0: clear above, golden low down where the sun is, with clouds lit from there and blue ridges of forest far off
function sky(w, h, y0, r) {
  const c = canvas(w, h), g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, Math.max(y0, h * .2))
  q.addColorStop(0, '#3f8fd0'); q.addColorStop(.45, '#86c0e2'); q.addColorStop(.8, '#dfe3cf'); q.addColorStop(1, '#ffdf9f')
  g.fillStyle = q; g.fillRect(0, 0, w, h)
  const puff = canvas(w, h), p = puff.getContext('2d')
  for (let i = 0; i < 7; i++) {
    const x = (i + r.range(.1, .9)) / 7 * w, y = y0 - Math.max(y0, h * .2) * r.range(.28, .95), s = w * r.range(.035, .075)
    for (let k = 0; k < 22; k++) { const a = r.range(-1, 1), px = x + a * s * 2.2, py = y - r() * s * .75 * (1 - a * a), rad = s * r.range(.25, .6) * (1.15 - Math.abs(a) * .7), b = p.createRadialGradient(px + rad * .25, py - rad * .3, rad * .1, px, py, rad); b.addColorStop(0, 'rgba(255,253,246,.85)'); b.addColorStop(.6, 'rgba(250,240,226,.5)'); b.addColorStop(1, 'rgba(226,216,222,0)'); p.fillStyle = b; p.fillRect(px - rad, py - rad, rad * 2, rad * 2) }
  }
  g.drawImage(puff, 0, 0)
  const sun = g.createRadialGradient(w * .86, y0 - h * .12, 0, w * .86, y0 - h * .12, w * .5)
  sun.addColorStop(0, 'rgba(255,240,196,.9)'); sun.addColorStop(.25, 'rgba(255,222,150,.45)'); sun.addColorStop(1, 'rgba(255,214,140,0)')
  g.fillStyle = sun; g.fillRect(0, 0, w, h)
  for (const [k, color] of [[.085, '#9fb9c4'], [.055, '#8fae9f'], [.03, '#a0b183']]) {
    const f = [r.range(2, 4), r.range(7, 11), r() * 6]
    g.fillStyle = color; g.beginPath(); g.moveTo(0, h)
    for (let x = 0; x <= w; x += 3) g.lineTo(x, y0 - h * k * (1 + .45 * Math.sin(x / w * f[0] * 3 + f[2]) + .16 * Math.sin(x / w * f[1] * 6)) - (x % 9 ? 0 : h * .008))
    g.lineTo(w, h); g.fill()
  }
  return c
}

export async function draw(id) {
  await ready()
  const q = SCENES[id], thumb = THUMBS.includes(id), [w, h] = thumb ? SIZE.thumb : SIZE.tile, over = thumb ? OVER.thumb : OVER.tile, r = rng(7), scene = new THREE.Scene(), at = new THREE.Vector3()
  renderer.setSize(w * 2, h * 2, false)
  const land = new THREE.Group(); scene.add(land)
  const add = (o, x = 0, y = 0, z = 0) => { o.position.x += x; o.position.y += y; o.position.z += z; land.add(o); return o }

  // the thing, in the middle with its foot on the ground
  const it = q.make()
  it.traverse(o => { for (const l of [...o.userData.beam ?? [], ...o.userData.flare ?? []]) l.visible = false })
  it.updateMatrixWorld(true)
  const pts = []
  it.traverse(o => {
    if (!shows(o)) return
    const p = o.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 4000)), m = new THREE.Matrix4(), k = new THREE.Matrix4()
    for (let n = 0; n < (o.isInstancedMesh ? o.count : 1); n++) {
      m.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(n, k); m.multiply(k) }
      for (let i = 0; i < p.count; i += step) { at.fromBufferAttribute(p, i).applyMatrix4(m); if (at.x > (q.keep ?? -Infinity)) pts.push(at.clone()) }
    }
  })
  const all = new THREE.Box3().setFromPoints(pts), size = all.getSize(new THREE.Vector3()), mid = all.getCenter(new THREE.Vector3())
  // (a house's own foot goes down into the ground)
  const foot = q.under === 'water' ? 0 : Math.max(all.min.y, thumb ? 0 : -Infinity), rails = q.under === 'rails' ? .3 : 0, road = q.under === 'road', water = q.under === 'water'
  const shift = new THREE.Vector3(-mid.x, rails - foot, -mid.z)
  for (const p of pts) { p.add(shift); p.y = Math.max(p.y, 0) }
  it.position.add(shift); scene.add(it)
  const L = Math.max(size.x, size.z), D = size.z, big = Math.max(1, Math.max(L, size.y) / 17)

  // what it stands on. wild: the ground is grass, with clumps of it everywhere but on clear(x, z)
  const on = q.on ?? GRASS, paved = on === PAVING || on === 0x55585c, wild = !water && (on === GRASS || on === FOREST || paved), PX = size.x * .72 + 4 * big, PZ = size.z * .75 + 5 * big
  const roadZ = [-(D * 1.5 + 2.4), D / 2 + 1], ties = 1 + (q.tracks ?? 1) * 5.5
  const clear = (x, z) => road ? z > roadZ[0] - .5 && z < roadZ[1] + .4 : rails ? z > shift.z - ties + 2.4 && z < shift.z + 3 : paved ? Math.abs(x) < PX + .3 && Math.abs(z) < PZ + .3 : Math.abs(x) < size.x / 2 + .2 && Math.abs(z) < size.z / 2 + .2
  if (water) {
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(FAR, FAR, 260, 260).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2f7f9f, roughness: .18, metalness: .1, flatShading: true })), p = sea.geometry.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, r.range(-.22, .22) * big)
    add(sea, 0, -.1)
    add(laid(FAR, 300, GRASS), 0, .4, -150 - 46 * big)
  } else add(laid(FAR * 2, FAR * 2, paved ? GRASS : on, { long: on === STUBBLE ? 4 : 1 }), 0, -.04)
  if (paved) { add(laid(PX * 2, PZ * 2, on, { patch: .05, grain: .07, size: 20 }), 0, .01); for (const s of [-1, 1]) { add(box(PX * 2 + .5, .14, .3, 0xb9b6ab), 0, 0, s * PZ); add(box(.3, .14, PZ * 2, 0xb9b6ab), s * PX) } }
  if (road) {
    add(laid(FAR, roadZ[1] - roadZ[0], 0x55575c, { patch: .05, grain: .09, size: 16 }), 0, .02, (roadZ[0] + roadZ[1]) / 2)
    for (const z of [roadZ[0] + .35, roadZ[1] - .35]) add(box(FAR, .02, .16, 0xf3f1e8), 0, .025, z)
    for (let x = -120; x < 60; x += 5) add(box(2.6, .02, .15, 0xf1c84a), x + 1, .025, -(D / 2 + .85))
    for (let x = -120; x < 60; x += 4) add(box(.14, .8, .14, 0x8d9294), x, 0, roadZ[0] - .8)
    add(box(FAR, .32, .08, 0xc6cbcd), 0, .5, roadZ[0] - .7)
  }
  if (rails) for (let t = 0; t < (q.tracks ?? 1); t++) {
    const z = shift.z - t * 5.5
    add(laid(FAR, 4.8, 0x8c8479, { grain: .28, patch: .08, size: 9, specks: 30000 }), 0, .14, z)
    add(strewn(new THREE.BoxGeometry(.34, .12, 2.9), matt(0x66503e), 180, i => [-130 + i * 1.1, .18, z, 1, 0]))
    for (const s of [-.8, .8]) { add(box(FAR, .14, .12, 0x7c5a48), 0, .22, z + s); add(box(FAR, .03, .09, 0xdfe3e4), 0, .36, z + s) }
  }
  if (rails) for (let x = -110; x < 30; x += 22) { const z = shift.z - ties + 2; add(box(.3, 8, .3, 0x8f979b), x, 0, z); add(box(.14, .14, 4.4, 0x8f979b), x, 7.2, z + 2) }
  const FREE = ['house', 'barn', 'church', 'manor', 'cathedral', 'ship', 'units', 'office', 'pipes', 'cross', 'tanks', 'spheres', 'city'], WIDE = { units: 24, cathedral: 26, manor: 16, ship: 34, church: 14, tanks: 22, spheres: 20 }, taken = [], marks = []
  for (const [kind, x, z, s, color] of q.round ?? []) { add(KIND[kind](FREE.includes(kind) ? s : s * L, color, r), x * L, 0, z * L); if (WIDE[kind]) marks.push([x * L, z * L, WIDE[kind]]); taken.push([x * L, z * L, FREE.includes(kind) ? 11 : s * L * 1.2]) }
  const free = (x, z, pad = 0) => !taken.some(([a, b, d]) => Math.hypot(a - x, b - z) < d + pad)
  if (q.stumps) for (let i = 0; i < 26; i++) add(new THREE.Mesh(new THREE.CylinderGeometry(.3, .38, .5, 12).translate(0, .25, 0), [matt(0x6d4a30), matt(0xe0bd88), matt(0x6d4a30)]), r.range(-16, 16), 0, r.range(-16, 9))

  // what grows and lies there
  const plants = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide }), near = () => { const d = r() ** 1.6; return [(r() * 2 - 1) * (14 + 52 * d) * big - 12 * d * big, (11 - 58 * d) * big] }
  const grow = (kind, n, [lo, hi], tint, where = near) => { const m = add(strewn(cropGeometry(kind), plants, n, () => { const [x, z] = where(); return !clear(x, z) && free(x, z) ? [x, 0, z, r.range(lo, hi) * big, r() * 6] : null }, tint)); m.userData.low = true }
  const shade = (a, b) => () => COL.setScalar(r.range(a, b))
  if (wild || road || rails) { grow('hay', 7000, [.28, .6], shade(.75, 1.15)); grow('rape', 260, [.25, .4], shade(.9, 1.1)); grow('barley', 300, [.3, .5], shade(1, 1.25)) }
  if (q.rows) {
    add(strewn(new THREE.BoxGeometry(.05, .22, .05).translate(0, .1, 0), matt(0xffffff), 9000, () => { const x = r.range(-30, 18), z = Math.round(r.range(-40, 24)) * .5 + r.range(-.07, .07); return clear(x, z) ? null : [x, 0, z, r.range(.7, 1.3), r() * 6] }, () => COL.setHex(0xe6c25c).multiplyScalar(r.range(.75, 1.2)))).userData.low = true
    grow(q.crop, 9000, [.9, 1.25], shade(.85, 1.15), () => [r.range(-90, 40), r.range(-75, -4.6 * L)])
  }
  if (on === EARTH || on === GRAVEL) { add(rocks(900, on === EARTH ? 0x86603d : 0x9a8f7c, r, () => { const [x, z] = near(); return [x, 0, z, clear(x, z) ? .01 : r.range(.04, .2)] })); grow('hay', 1600, [.4, .7], shade(.8, 1.1), () => [r.range(-80, 40), r.range(-60, -2.6 * L)]) }
  // the forest: thick behind, thinning into the haze, and a few birches nearer
  // (none in front of a landmark, from where the camera is)
  const hides = (x, z) => marks.some(([a, b, wide]) => { const d = Math.hypot(a, b), k = (x * a + z * b) / d; return k > 0 && k < d && Math.abs(x * b - z * a) / d < wide * (.3 + .7 * k / d) })
  const trees = [], back = q.rows ? 30 : thumb ? 34 : 58
  for (let i = 0; i < 330; i++) { const a = -.2 - r() * 1.9, d = back * big * (1 + r() ** 1.5 * 2.6), x = Math.sin(a) * d * 1.5 - 8 * big, z = -Math.abs(Math.cos(a)) * d - (q.rows ? 46 : 12) * big; if (free(x, z, 5) && !clear(x, z) && !hides(x, z)) trees.push([[0, 0, 0, 2, 2][Math.floor(r() * 5)], x, z, r.range(.85, 1.5) * Math.sqrt(big)]) }
  for (let i = 0; i < 90; i++) { const x = (-38 - r() * 60) * big, z = (10 - r() * 50) * big; if (free(x, z, 5) && !clear(x, z) && !(road || rails || q.rows) || z < -24 && !hides(x, z)) trees.push([[0, 2][Math.floor(r() * 2)], x, z, r.range(.85, 1.4) * Math.sqrt(big)]) }
  if (!water) land.add(...forest(trees, r)); else land.add(...forest(trees.map(([k, x, z, s]) => [k, x, z - 46 * big, s]), r))
  scene.fog = new THREE.Fog(0xf0dcae, (thumb ? 50 : 34) * big, (thumb ? 480 : 250) * big)

  // the evening sun from the right, and the camera as near as all of it is seen from
  const R = Math.max(L, size.y, 9), sun = new THREE.DirectionalLight(0xffd79a, 4.5), side = new THREE.DirectionalLight(0xbfdcff, 1)
  sun.position.set(R * 1.35, R * .95, R * .85); side.position.set(6, 3, 8); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096)
  Object.assign(sun.shadow.camera, { left: -R * 2.4, right: R * 2.4, top: R * 2.4, bottom: -R * 2.4, near: .1, far: R * 8 }); sun.shadow.normalBias = .03 * big; sun.shadow.bias = -.0004; sun.shadow.radius = 3
  scene.add(sun, side, new THREE.HemisphereLight(0xcfe6ff, 0x8f8a58, 1.75))
  scene.traverse(o => { if (o.isMesh) { o.castShadow = !o.material.transparent && !o.userData.low; o.receiveShadow = !o.material.transparent; o.frustumCulled = false } })
  const a = q.turn ?? (thumb ? 1.1 : .74), eye = new THREE.Vector3(Math.cos(a), q.up ?? .1, Math.sin(a)).normalize(), camera = new THREE.PerspectiveCamera(24, w / h, .1, 4000), look = new THREE.Vector3(0, size.y / 2, 0)
  const half = Math.tan(12 * Math.PI / 180), to = new THREE.Vector3()
  let d = R * 3
  for (let n = 0; n < 14; n++) {
    camera.position.copy(look).addScaledVector(eye, d); camera.lookAt(look); camera.updateMatrixWorld()
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9
    for (const p of pts) { at.copy(p).project(camera); x0 = Math.min(x0, at.x); x1 = Math.max(x1, at.x); y0 = Math.min(y0, at.y); y1 = Math.max(y1, at.y) }
    look.addScaledVector(to.set(1, 0, 0).applyQuaternion(camera.quaternion), (x0 + x1) / 2 * half * d * w / h).addScaledVector(to.set(0, 1, 0).applyQuaternion(camera.quaternion), ((y0 + y1) / 2 + (thumb ? .05 : .09)) * half * d)
    d *= Math.max(x1 - x0, y1 - y0) / 2 / (q.fill ?? (thumb ? .95 : .86)) * over
  }
  camera.position.y = Math.max(camera.position.y, .5)

  const shot = async () => {
    // (what is loaded or made as it is first drawn is there the second time)
    for (let n = 0; n < 2; n++) { await renderer.renderAsync(scene, camera); await new Promise(done => setTimeout(done, 40)) }
    renderer.render(scene, camera)
    const c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(renderer.domElement, 0, 0, w, h)
    return c
  }
  const level = h / 2 * (1 - at.set(-Math.cos(a) * 3000, 0, -Math.sin(a) * 3000).project(camera).y)
  // the scenery: what is far off a little out of focus, as a lens has it, and darker towards the corners
  const finish = scenery => {
    const c = canvas(w, h), g = c.getContext('2d'), sharp = canvas(w, h), s = sharp.getContext('2d'), down = h / 2 * (1 - at.set(0, 0, -D / 2 - 3 * big).project(camera).y)
    const blue = sky(w, h, level, rng(11 + id.length * 7 + id.charCodeAt(id.length - 1)))
    g.drawImage(blue, 0, 0); g.filter = `blur(${w / 420}px)`; g.drawImage(scenery, 0, 0); g.filter = 'none'
    s.drawImage(blue, 0, 0); s.drawImage(scenery, 0, 0)
    const m = s.createLinearGradient(0, level, 0, Math.max(down, level + 4)); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, '#000')
    s.globalCompositeOperation = 'destination-in'; s.fillStyle = m; s.fillRect(0, 0, w, h)
    g.drawImage(sharp, 0, 0)
    const glow = g.createRadialGradient(w * .88, level * .6, 0, w * .88, level * .6, w * .62); glow.addColorStop(0, 'rgba(255,214,130,.3)'); glow.addColorStop(1, 'rgba(255,214,130,0)')
    g.globalCompositeOperation = 'screen'; g.fillStyle = glow; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'
    const v = g.createRadialGradient(w / 2, h * .48, h * .45, w / 2, h * .5, w * .62); v.addColorStop(0, 'rgba(14,20,10,0)'); v.addColorStop(1, 'rgba(14,20,10,.42)')
    g.fillStyle = v; g.fillRect(0, 0, w, h)
    return graded(c)
  }
  const graded = c => { const o = canvas(w, h), g = o.getContext('2d'); g.filter = 'saturate(1.16) contrast(1.06)'; g.drawImage(c, 0, 0); return o }
  const out = c => c.toDataURL('image/webp', .86).split(',')[1]

  const full = await shot()
  it.visible = false
  const bare = await shot()
  // (what is under the ground stays hidden)
  const hide = new THREE.Mesh(new THREE.PlaneGeometry(FAR, FAR).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ colorWrite: false })); hide.position.y = -.03; hide.renderOrder = -1; scene.add(hide)
  it.visible = true; land.visible = false
  const alone = await shot()
  // the thing's own layer: itself, over its shadow: how much darker the land is with it there than without
  const A = bare.getContext('2d').getImageData(0, 0, w, h), F = full.getContext('2d').getImageData(0, 0, w, h), fg = canvas(w, h), f = fg.getContext('2d'), S = f.createImageData(w, h)
  for (let i = 0; i < A.data.length; i += 4) { const was = A.data[i] + A.data[i + 1] + A.data[i + 2], now = F.data[i] + F.data[i + 1] + F.data[i + 2], k = was ? 1 - now / was : 0; S.data[i] = 20; S.data[i + 1] = 18; S.data[i + 2] = 24; S.data[i + 3] = k > .06 ? Math.min(.78, k * 1.05) * 255 : 0 }
  f.putImageData(S, 0, 0); f.drawImage(alone, 0, 0)
  const bg = finish(bare), top = graded(fg)
  if (!thumb) return { bg: out(bg), fg: out(top) }
  bg.getContext('2d').drawImage(top, 0, 0)
  return { bg: out(bg) }
}
