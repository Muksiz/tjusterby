// What the houses look like, place by place: every district has an era, every street in it a main design and a few
// paints, and each house mostly follows its street. Only a plot's place, size and family (one-family house or apartment
// house) are read, never the design it has now, so dressing an already dressed board changes nothing. Given what the real
// homes there are like (realhomes.js), a street leans to the designs of the years they were built, to their storeys and
// to their walls and roofs. No IO.
import { rng } from '../../src/world/geo.js'
import { KIND, KINDS } from '../../src/world/lanes.js'
import { HOME_STYLES } from '../../src/assets/buildings/homeStyles.js'
import { OLD_PORVOO_ZONE } from '../../src/world/props.js'
import { dist, lenOf, lineGrid } from './geom.js'
import { likeness, mixOf, roofLikeness, wallLikeness } from './realhomes.js'

// The plain red cottage (house.js) is a design like the others here
const RED = { kind: 'red', w: 7.2, d: 4.9, h: 3.25, walls: [0xffffff], roofs: [0x2f2b2a, 0x3d2622, 0x4a4645] }
const spec = name => name === 'red' ? RED : HOME_STYLES[name]
export const styleOf = h => h.style ?? h.kind

// An era's designs, with how often a street has each as its main one. Each needs some for every size of plot: small,
// middling and wide one-family houses, rows and apartment houses.
export const ERAS = {
  // the town round the torg
  centre: { jugend: 3, empire: 3, mansard: 1, stuga: 1, radhus: 1, lamell: 4, arava: 2, walkup: 2, punkt: 1, terrass: 2 },
  // wooden suburbs from before the war
  wood: { jugend: 2, spetsvilla: 2, mansard: 2, veranda: 2, gambrel: 1, empire: 2, herrgard: 2, tradgard: 1, torp: 1, stuga: 1, radhus: 1, walkup: 3, trahus: 2 },
  // the veterans' houses of the 1940s and 50s
  postwar: { frontman: 5, egnahem: 4, gambrel: 1, mansard: .4, parhus: 3, tradgard: 1, stuga: 1, radhus: 1, arava: 3, walkup: 1, lamell: 1 },
  // brick and flat roofs, 1960s to 80s
  brick: { bungalow: 3, atrium: 2, sax: 2, lhouse: 2, pulpet: 2, egnahem: 1, stuga: 1, kedja: 2, radhus: 2, lamell: 3, punkt: 2, arava: 1 },
  // this century
  modern: { funkis: 3, nordic: 3, solhus: 2, pulpet: 2, rundhus: 1, atrium: 1, parhus: 1, torp: 1, kedja: 3, terrass: 3, trahus: 2, punkt: 2 },
  // villas and cabins by the sea
  coast: { skargard: 3, strandhus: 3, nordic: 1, spetsvilla: 1, aframe: 1, lhouse: 1, parstuga: 1, sax: 1, torp: 2, stuga: 1, kedja: 1, walkup: 1, trahus: 1 },
  // The country, by its landscape: villas and cabins on the shore, farmhouses by the fields, crofts in the woods, and
  // a little of each elsewhere
  shore: { skargard: 3, strandhus: 3, aframe: 1, nordic: 1, spetsvilla: 1, torp: 2, stuga: 1, parstuga: 1, sax: 1, lhouse: 1, kedja: 1, radhus: 1, walkup: 1 },
  fields: { red: 4, frontman: 2, gambrel: 1, allmoge: 5, parstuga: 3, herrgard: 1, mansard: .5, stuga: 3, torp: 1, radhus: 1, walkup: 1 },
  woods: { torp: 4, aframe: 3, red: 3, stuga: 3, nordic: 1, veranda: 1, parstuga: 1, allmoge: 1, mansard: .4, radhus: 1, walkup: 1 },
  country: { red: 5, mansard: .6, frontman: 2, gambrel: 2, veranda: 1, aframe: 1, allmoge: 4, parstuga: 3, herrgard: 1, stuga: 3, torp: 2, radhus: 1, walkup: 2, arava: 1 },
}

// The districts: a middle and a reach (units). A street belongs to the one it lies deepest in, outside all to the country.
export const DISTRICTS = [
  { name: 'Centrum', era: 'centre', x: 1770, z: 360, r: 125 },
  { name: 'Näse', era: 'wood', x: 1625, z: 330, r: 80 },
  { name: 'Östermalm', era: 'wood', x: 1850, z: 235, r: 75 },
  { name: 'Huktis', era: 'postwar', x: 1710, z: 115, r: 115 },
  { name: 'Majberget', era: 'modern', x: 2035, z: 590, r: 110 },
  { name: 'Skogsbacken', era: 'postwar', x: 1860, z: 95, r: 85 },
  { name: 'Västra åstranden', era: 'modern', x: 1545, z: 260, r: 75 },
  { name: 'Konstfabriken', era: 'modern', x: 1740, z: 470, r: 60 },
  { name: 'Fågelvägarna', era: 'postwar', x: 1935, z: 460, r: 75 },
  { name: 'Vårberga', era: 'brick', x: 2035, z: 390, r: 115 },
  { name: 'Estbacka', era: 'wood', x: 1440, z: 430, r: 70 },
  { name: 'Pepot', era: 'brick', x: 1610, z: 450, r: 70 },
  { name: 'Gammelbacka', era: 'brick', x: 1550, z: 570, r: 110 },
  { name: 'Ölstens', era: 'brick', x: 1290, z: 590, r: 120 },
  { name: 'Skördevägen', era: 'modern', x: 1440, z: 690, r: 90 },
  { name: 'Hammars', era: 'wood', x: 1600, z: 755, r: 90 },
  { name: 'Haikobranten', era: 'brick', x: 1390, z: 865, r: 100 },
  { name: 'Haiko', era: 'modern', x: 1450, z: 1010, r: 120 },
  { name: 'Tolkis', era: 'postwar', x: 1235, z: 1100, r: 130 },
  { name: 'Kråkö', era: 'coast', x: 1690, z: 1080, r: 130 },
  { name: 'Svinö', era: 'coast', x: 1821, z: 732, r: 90 },
  { name: 'Kroksnäs', era: 'coast', x: 1796, z: 1230, r: 110 },
  { name: 'Seitlax', era: 'coast', x: 2360, z: 1289, r: 140 },
  { name: 'Emsalö', era: 'coast', x: 1365, z: 1636, r: 260 },
]
const COUNTRY = { name: 'Landet', era: 'country' }
export function districtAt(x, z) {
  let best = COUNTRY, depth = 1
  for (const d of DISTRICTS) { const t = Math.hypot(x - d.x, z - d.z) / d.r; if (t < depth) { best = d; depth = t } }
  return best
}

// The landscape round (x, z) in the country: ground(x, z) is the ground picture's kind's name
const LANDSCAPES = Object.fromEntries(['shore', 'fields', 'woods', 'country'].map(era => [era, { name: era, era }]))
export function landscapeAt(x, z, ground) {
  let sea = 0, farm = 0, wood = 0
  for (const d of [12, 24, 36]) for (let k = 0; k < 8; k++) {
    const g = ground(x + Math.cos(k * Math.PI / 4) * d, z + Math.sin(k * Math.PI / 4) * d)
    if (g === 'sea' || g === 'beach' || g === 'shore') sea++
    else if (g.startsWith('farm')) farm++
    else if (g === 'forest' || g === 'rock' || g === 'wetland') wood++
  }
  return LANDSCAPES[sea >= 3 ? 'shore' : farm >= 5 && farm >= wood * .6 ? 'fields' : wood >= 10 ? 'woods' : 'country']
}

// The designs whose sizes a street's (or a neighbourhood's) plots are cut to: { main, second, several (a pair or row
// house, else the second) }. size: 'single' (a one-family house in town), 'country' (any
// there), 'small', 'wide', 'rows' or 'flats'
const SEVERAL = new Set(['parhus', 'tradgard', 'radhus', 'kedja'])
const SIZES = {
  single: (s, n) => FAMILY[s.kind] === 'home' && !SEVERAL.has(n) && s.w > 4.5,
  country: (s, n) => FAMILY[s.kind] === 'home' && !SEVERAL.has(n),
  small: (s, n) => FAMILY[s.kind] === 'home' && !SEVERAL.has(n) && s.w < 7.3,
  wide: (s, n) => FAMILY[s.kind] === 'home' && s.w > 7 && s.w < 12 && n !== 'red',
  rows: s => FAMILY[s.kind] === 'home' && s.w > 12,
  flats: s => FAMILY[s.kind] === 'flats',
}
export function leadsOf(era, r, size) {
  const ranked = Object.entries(ERAS[era]).map(([name, k]) => ({ name, key: -Math.log(r()) / k })).sort((a, b) => a.key - b.key).map(o => o.name)
  const list = ranked.filter(n => SIZES[size](spec(n), n)), any = { single: 'frontman', country: 'red', small: 'stuga', wide: 'allmoge', rows: 'radhus', flats: 'walkup' }[size]
  const main = list[0] ?? any, second = list[1] ?? main
  return { main, second, several: ranked.find(n => SEVERAL.has(n)) ?? second }
}

// How much a design may be stretched to fill a plot, and the shares of a street's houses in its main and second design
const STRETCH = 1.28, MAIN = .85, SECOND = .12
// a long road is several streets, each about this long
export const STREET = 200
const FAMILY = { house: 'home', red: 'home', block: 'flats' }
const fits = (s, h) => FAMILY[s.kind] === FAMILY[h.kind] && Math.max(h.w / s.w, s.w / h.w, h.d / s.d, s.d / h.d) <= STRETCH

// (evenly spaced plots must not draw alike: every bit is mixed in, murmur3's way)
const hash = (...n) => {
  let a = 2166136261
  for (const v of n) {
    a ^= Math.round(v * 100)
    a = Math.imul(a ^ (a >>> 16), 0x85ebca6b)
    a = Math.imul(a ^ (a >>> 13), 0xc2b2ae35)
    a ^= a >>> 16
  }
  return a >>> 0
}
export const draws = (...n) => rng(hash(...n))

// a street of fewer houses than FEW looks like the nearest one of its district, up to JOIN away
const FEW = 6, JOIN = 90

// which houses differ from their street (one that leaves no design unused: tests/homes.test.js)
const SEED = 3

// (built several alike: settle.js cluster)
const inGroup = h => h.w > 12.5 || FAMILY[h.kind] === 'flats'

// The streets: the plots by the road or lane in front of them, the short ones joined to their neighbours.
// lanes: lanes.js laneList, roads: [{ pts, half }], ground(x, z): the ground picture's kind's name.
// → [{ plots, x, z, district }], a landscape for a district in the country
export function streetsOf(plots, { lanes, roads, ground = () => 'meadow' }) {
  const grid = lineGrid()
  const lines = [...lanes.filter(l => l.kind !== KIND.infart && l.kind !== KIND.uppfart).map(l => ({ pts: l.pts, half: KINDS[l.kind].w / 2 })), ...roads]
  lines.forEach((l, i) => {
    const parts = Math.max(1, Math.round(lenOf(l.pts) / STREET)), each = lenOf(l.pts) / parts
    for (let k = 1, s = 0; k < l.pts.length; k++) {
      const a = l.pts[k - 1], b = l.pts[k], d = dist(a, b)
      grid.add([a, b], l.half, i + ',' + Math.min(parts - 1, Math.floor((s + d / 2) / each)))
      s += d
    }
  })
  const by = new Map(), groups = new Map()
  for (const h of plots) {
    // (from its middle: some stand with a gable to the street)
    const q = grid.near(h.x, h.z, 50)
    let key = q ? q.tag : `far ${Math.floor(h.x / STREET)},${Math.floor(h.z / STREET)}`
    // (a group of rows or flats, all of one size, is of one street, even where one of them is nearer another)
    if (inGroup(h)) {
      const size = h.w + 'x' + h.d, first = groups.get(size)
      if (first && Math.hypot(first.h.x - h.x, first.h.z - h.z) < 100) key = first.key
      else groups.set(size, { h, key })
    }
    if (!by.has(key)) by.set(key, { plots: [] })
    by.get(key).plots.push(h)
  }
  const middle = plots => {
    const x = plots.reduce((t, h) => t + h.x, 0) / plots.length, z = plots.reduce((t, h) => t + h.z, 0) / plots.length
    return { plots, x, z }
  }
  const placeOf = ({ plots, x, z }) => {
    const d = districtAt(x, z)
    if (d !== COUNTRY) return d
    const n = new Map()
    for (const h of plots) { const l = landscapeAt(h.x, h.z, ground); n.set(l, (n.get(l) ?? 0) + 1) }
    return [...n].sort((a, b) => b[1] - a[1])[0][0]
  }
  const all = [...by.values()].map(s => { const m = middle(s.plots); return { ...m, district: placeOf(m) } })
  for (const few of all.filter(s => s.plots.length < FEW).sort((a, b) => a.plots.length - b.plots.length || a.x - b.x || a.z - b.z)) {
    if (few.plots.length >= FEW) continue
    let to = null, bd = JOIN
    for (const s of all) {
      if (s === few || s.district !== few.district || !s.plots.length) continue
      const d = Math.hypot(s.x - few.x, s.z - few.z)
      if (d < bd) { bd = d; to = s }
    }
    if (!to) continue
    Object.assign(to, middle([...to.plots, ...few.plots]))
    few.plots = []
  }
  return all.filter(s => s.plots.length)
}

// A street's look: its era's designs in the street's own order of preference, and its few paints
// facts: realhomes.js realHomes, if known
export function streetLook(street, facts = null) {
  const real = facts?.round(street.plots) ?? null
  const r = draws(street.x, street.z)
  // (a design that fits more of its plots is likelier to lead)
  const share = name => street.plots.filter(h => fits(spec(name), h)).length / street.plots.length
  const order = Object.entries(mixOf(ERAS, street.district.era, real)).map(([name, k]) => ({ name, key: -Math.log(r()) / (k * (real ? likeness(real, spec(name)) : 1) * (.1 + share(name)) ** 2) })).sort((a, b) => a.key - b.key).map(o => o.name)
  const shuffled = (list, like) => [...new Set(list)].map(c => ({ c, key: real ? -Math.log(r()) / like(real, c) : r() })).sort((a, b) => a.key - b.key).map(o => o.c)
  // (the paints of the designs most of the street will have)
  const count = new Map()
  for (const h of street.plots) { const name = order.find(n => fits(spec(n), h)); if (name) count.set(name, (count.get(name) ?? 0) + 1) }
  const mains = [...count].sort((a, b) => b[1] - a[1]).map(([n]) => n)
  const paints = (of, most, like) => {
    const out = []
    for (const n of mains) {
      const mine = shuffled(spec(n)[of], like), want = n === mains[0] ? most - 1 : 1
      let have = mine.filter(c => out.includes(c)).length
      for (const c of mine) if (have < want && out.length < most && !out.includes(c)) { out.push(c); have++ }
    }
    return out
  }
  return { order, walls: paints('walls', 4, wallLikeness), roofs: paints('roofs', 2, roofLikeness) }
}

// One plot dressed as its street has it. Big plain blocks, barns and Old Porvoo (props.js dresses it) are left alone.
export const keepsOwn = h => h.kind === 'barn' || (h.kind === 'block' && !h.style) || Math.hypot(h.x - OLD_PORVOO_ZONE.x, h.z - OLD_PORVOO_ZONE.z) < OLD_PORVOO_ZONE.r
function dress(h, look) {
  let names = look.order.filter(n => fits(spec(n), h))
  // (an odd size: whatever fits it)
  if (!names.length) names = Object.keys(HOME_STYLES).filter(n => fits(spec(n), h))
  if (!names.length) return h
  // (rows and flats by their size: those built as a group, settle.js cluster, are all alike)
  const r = inGroup(h) ? draws(h.w, h.d) : draws(h.x, h.z, SEED), u = r()
  const name = u < MAIN || names.length < 2 ? names[0] : u < MAIN + SECOND || names.length < 3 ? names[1] : r.pick(names.slice(2))
  const s = spec(name)
  const paint = (own, street) => { const both = own.filter(c => street.includes(c)); return both.length ? r.pick(both) : own[hash(look.walls[0] ?? 0) % own.length] }
  const { style: _style, rh: _rh, ...plot } = h
  return { ...plot, kind: s.kind, ...(name === 'red' ? {} : { style: name }), h: s.h * r.range(.95, 1.06), wall: paint(s.walls, look.walls), roof: paint(s.roofs, look.roofs) }
}

// → the plots in the same order, dressed (lines: streetsOf's, and facts: realhomes.js realHomes)
export function dressAll(plots, lines) {
  const out = new Map()
  for (const street of streetsOf(plots.filter(h => !keepsOwn(h)), lines)) {
    const look = streetLook(street, lines.facts)
    for (const h of street.plots) out.set(h, dress(h, look))
  }
  return plots.map(h => out.get(h) ?? h)
}
