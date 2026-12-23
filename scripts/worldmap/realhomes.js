// What the real homes round a street are like (homefacts.json, made by scripts/homefacts.js), and which of the game's
// designs and paints come nearest to them. districts.js dresses the streets by it. No IO.

// the register's facade materials ("julkisivumateriaali") as the facts' walls: 1 wood, 2 brick, 3 concrete, stone or plaster
export const MATERIAL = { '01': 3, '02': 2, '04': 3, '05': 1 }

// ---------- roofs ----------
// The kinds of roof told apart from the air
export const ROOFS = ['red', 'brown', 'green', 'dark', 'grey']
// a roof's colour from its pixels ([r, g, b]) in the aerial photo: the middle of its sunlit half, or -1 when too few
export function roofColour(px) {
  if (px.length < 12) return -1
  const lit = px.map(p => ({ p, l: p[0] + p[1] + p[2] })).sort((a, b) => a.l - b.l).slice(Math.floor(px.length * .45), Math.ceil(px.length * .9))
  const mid = i => lit.map(o => o.p[i]).sort((a, b) => a - b)[lit.length >> 1]
  return mid(0) << 16 | mid(1) << 8 | mid(2)
}
const rgb = c => [c >> 16 & 255, c >> 8 & 255, c & 255]
// which of ROOFS a colour in the photo is
export function roofKind(c) {
  const [r, g, b] = rgb(c), l = (r + g + b) / 3, warm = (r - b) / l
  // (verdigris, not a dark roof in a tree's shade)
  if (g > r * 1.1 && g > b * 1.02 && l > 85) return 'green'
  if (warm > .45) return 'red'
  if (warm > .22) return 'brown'
  return l < 125 ? 'dark' : 'grey'
}
// which of ROOFS one of the game's roof paints is (homeStyles.js; darker than in the photos' sun)
export function paintKind(c) {
  const [r, g, b] = rgb(c), l = (r + g + b) / 3
  if (g > r * 1.15 && g > b) return 'green'
  if (r > b * 2.2 && r > 0x70) return 'red'
  if (r > b * 1.35) return 'brown'
  return l < 75 ? 'dark' : 'grey'
}

// ---------- a street's real homes ----------
// The time a home was built as an era of districts.js
export const eraOf = year => !year ? null : year < 1940 ? 'wood' : year < 1960 ? 'postwar' : year < 1990 ? 'brick' : 'modern'
// how near a plot a home is to count for its street, then further off when fewer than ENOUGH are (units)
const NEAR = [10, 20, 40], ENOUGH = 8

// rows: homefacts.json's → { round(plots) }: what the homes round the plots are like, in shares of those it is known
// of: { n, eras: { wood, … }, storeys: [one, two or more] (one-family homes), brick, roofs: { red, … } }, or null
// where there are too few to say
export function realHomes(rows) {
  const C = 20, cells = new Map(), key = (i, j) => i * 100003 + j
  for (const h of rows) {
    const k = key(Math.floor(h[0] / C), Math.floor(h[1] / C))
    if (!cells.has(k)) cells.set(k, [])
    cells.get(k).push(h)
  }
  const within = (plots, r) => {
    const out = new Set()
    for (const p of plots) for (let i = Math.floor((p.x - r) / C); i <= Math.floor((p.x + r) / C); i++) for (let j = Math.floor((p.z - r) / C); j <= Math.floor((p.z + r) / C); j++) {
      for (const h of cells.get(key(i, j)) ?? []) if (Math.hypot(h[0] - p.x, h[1] - p.z) < r) out.add(h)
    }
    return [...out]
  }
  const shares = (list, of) => {
    const known = list.map(of).filter(v => v != null), out = {}
    for (const v of known) out[v] = (out[v] ?? 0) + 1 / known.length
    return out
  }
  return {
    round(plots) {
      const list = NEAR.reduce((got, r) => got.length < ENOUGH ? within(plots, r) : got, [])
      if (list.length < ENOUGH) return null
      const storeys = shares(list.filter(h => !h[5]), h => h[3] ? +(h[3] > 1) : null)
      return {
        n: list.length,
        eras: shares(list, h => eraOf(h[2])),
        storeys: [storeys[0] ?? 0, storeys[1] ?? 0],
        brick: shares(list, h => h[4] ? +(h[4] === 2) : null)[1] ?? 0,
        roofs: shares(list, h => h[6] < 0 ? null : roofKind(h[6])),
      }
    },
  }
}

// ---------- the game's designs beside them ----------
// a one-family design's storeys by its eaves: 1, 1.5 (either will do) or 2
export const storeysOf = s => s.h < 3.15 ? 1 : s.h < 4.3 ? 1.5 : 2
// a wall paint that is brick: well red or tan, not a painted board's (homeStyles.js BRICK, TAN_BRICK, DARK_BRICK)
export const BRICKS = new Set([0xa4503a, 0xc79a67, 0x74443a])

// how much likelier a design is to lead a street of such homes (real: realHomes round's; s: the design's spec)
export function likeness(real, s) {
  let k = 1
  const [one, two] = real.storeys, t = storeysOf(s)
  if (s.kind !== 'block' && one + two) k *= t === 1.5 ? .55 : .1 + (t === 1 ? one : two)
  const bricks = s.walls.filter(c => BRICKS.has(c)).length / s.walls.length
  return k * (.25 + bricks * real.brick + (1 - bricks) * (1 - real.brick))
}
// how much likelier a paint is
export const wallLikeness = (real, c) => .03 + (BRICKS.has(c) ? real.brick : 1 - real.brick)
export const roofLikeness = (real, c) => .03 + (real.roofs[paintKind(c)] ?? 0)

// how much a district's own era still counts beside its real homes: the centre's and the coast's looks, and the
// country's landscapes, are the game's own
const OWN = { centre: .5, coast: .5, shore: .7, fields: .7, woods: .7, country: .5 }
// a street's designs and their weights: its era's, mixed with those of the years its real homes were built
export function mixOf(ERAS, era, real) {
  if (!real) return ERAS[era]
  const own = OWN[era] ?? .2, out = {}
  const add = (e, share) => { const sum = Object.values(ERAS[e]).reduce((t, k) => t + k, 0); for (const [name, k] of Object.entries(ERAS[e])) out[name] = (out[name] ?? 0) + share * k / sum }
  add(era, own)
  for (const [e, share] of Object.entries(real.eras)) add(e, share * (1 - own))
  return out
}
