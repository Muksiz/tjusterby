// What scripts/look.js is asked for, worked out with no browser (tests/look.test.js): the command line, the names of
// places, and the camera's moves from one picture to the next.
import { TIME_MODES, SEASONS } from '../../src/world/daytime.js'
import { WEATHER_MODES } from '../../src/world/weather.js'

// the player's eyes over the ground, in the map's units (walk.js WALKER.eye)
const EYE = 1.35
const NUMBERS = ['heading', 'pitch', 'dist', 'up', 'fov', 'turn', 'tilt', 'forward', 'right', 'rise', 'around', 'wait']
const CHOICES = { season: SEASONS, weather: WEATHER_MODES, board: ['main', 'lovisa'], in: ['map', 'home', 'raffinaderi', 'simhall', 'simmaren', 'emsalo', 'datacenter'], quality: ['high', 'low'], renderer: ['webgl', 'webgpu'], rare: ['none', 'bloodmoon', 'aurora', 'meteors'] }
// what --in means on the game's page (index.html, src/story/places.js); null: the map, a page of its own
export const placeId = name => name === 'map' ? null : name === 'simhall' ? 'simmaren' : name
const FLAGS = ['stand', 'built', 'software', 'fps', 'help', 'outside']
const TEXTS = ['time', 'size', 'out', 'name', 'ride']

// argv → { command: 'shot', 'find', 'eval' or 'stop', target, opts }; throws on what it doesn't know
export function parseArgs(argv) {
  const opts = {}, rest = []
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith('--')) { rest.push(a); continue }
    const eq = a.indexOf('='), k = a.slice(2, eq < 0 ? undefined : eq)
    if (FLAGS.includes(k)) { opts[k] = true; continue }
    if (!NUMBERS.includes(k) && !CHOICES[k] && !TEXTS.includes(k)) throw new Error(`unknown option --${k}`)
    const v = eq < 0 ? argv[++i] : a.slice(eq + 1)
    if (v === undefined) throw new Error(`--${k} needs a value`)
    if (NUMBERS.includes(k)) { if (v.trim() === '' || !Number.isFinite(+v)) throw new Error(`--${k} needs a number, not '${v}'`); opts[k] = +v } else if (CHOICES[k] && !CHOICES[k].includes(v)) throw new Error(`--${k}: one of ${CHOICES[k].join(', ')}`)
    else opts[k] = v
  }
  if (opts.time !== undefined && !TIME_MODES.includes(opts.time) && !(opts.time.trim() !== '' && +opts.time >= 0 && +opts.time < 1)) throw new Error(`--time: one of ${TIME_MODES.join(', ')}, or 0 to 1 (.34 midday, .85 midnight)`)
  if (opts.size !== undefined && !/^\d{2,4}x\d{2,4}$/.test(opts.size)) throw new Error('--size: such as 1280x800')
  if (opts.around !== undefined && !(Number.isInteger(opts.around) && opts.around >= 2 && opts.around <= 12)) throw new Error('--around: 2 to 12 pictures')
  if (opts.name !== undefined && !/^[\w.-]+$/.test(opts.name)) throw new Error('--name: letters, digits, - and _')
  if (opts.fov !== undefined && !(opts.fov >= 5 && opts.fov <= 120)) throw new Error('--fov: 5 to 120')
  if (opts.dist < 0) throw new Error('--dist: 0 or more')
  const command = ['find', 'eval', 'stop'].includes(rest[0]) ? rest.shift() : 'shot'
  return { command, target: rest.join(' ') || null, opts }
}

const fold = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')

// Every place with a name in a board's files (places.json, roads.json): [{ name, x, z, what }]; a street once, at the
// middle of its longest piece
export function namedPlaces(places, roads) {
  const out = (places.labels ?? []).map(([name, x, z]) => ({ name, x, z, what: 'label' }))
  for (const [name, p] of Object.entries(places.sites ?? {})) if (Array.isArray(p)) out.push({ name, x: p[0], z: p[1], what: 'site' })
  const best = new Map()
  for (const s of Object.values(roads.segs ?? {})) {
    if (!s.street || !(s.pts?.length > 1)) continue
    if (s.pts.length > (best.get(s.street)?.length ?? 0)) best.set(s.street, s.pts)
  }
  for (const [name, pts] of best) { const p = pts[pts.length >> 1]; out.push({ name, x: p[0], z: p[1], what: 'street' }) }
  return out
}

// those whose name has text in it (å as a, any case), the whole name first, then those starting with it
export function findPlaces(list, text) {
  const t = fold(text), rank = n => n === t ? 0 : n.startsWith(t) ? 1 : 2
  return list.map(p => ({ p, n: fold(p.name) })).filter(e => e.n.includes(t)).sort((a, b) => rank(a.n) - rank(b.n) || a.n.length - b.n.length).map(e => e.p)
}

// 'x,z' or 'x,y,z' (y only in a first-person place) → numbers, or null
export function coords(text) {
  const p = text.split(',').map(s => s.trim() === '' ? NaN : Number(s))
  return (p.length === 2 || p.length === 3) && p.every(Number.isFinite) ? p.length === 2 ? { x: p[0], z: p[1] } : { x: p[0], y: p[1], z: p[2] } : null
}

const wrap = d => ((d % 360) + 360) % 360
const tilt = p => Math.max(-89, Math.min(89, p))
const rad = Math.PI / 180

// The next pose from the last one: { x, z, up, dist, heading, pitch, fov } (heading: compass degrees, 0 north, 90 east;
// pitch: degrees, up positive; dist 0: standing at (x, z)). at: the new place, or null to stay. A new place starts from
// the usual view; otherwise what isn't asked for is kept, and the moves go from there.
export function nextPose(last, at, o = {}) {
  const fresh = o.stand || o.dist === 0 ? { up: EYE, dist: 0, heading: 0, pitch: 0, fov: 60 } : { up: 0, dist: 60, heading: 0, pitch: -30, fov: 45 }
  let p
  if (at) p = { ...fresh, x: at.x, z: at.z }
  else if (!last) return null
  else p = o.stand ? { ...last, up: EYE, dist: 0, pitch: 0, fov: 60 } : { ...last }
  for (const k of ['up', 'dist', 'heading', 'pitch', 'fov']) if (o[k] !== undefined) p[k] = o[k]
  p.heading = wrap(p.heading + (o.turn ?? 0)); p.pitch = tilt(p.pitch + (o.tilt ?? 0)); p.up += o.rise ?? 0
  const h = p.heading * rad, f = o.forward ?? 0, r = o.right ?? 0
  p.x += Math.sin(h) * f + Math.cos(h) * r
  p.z += -Math.cos(h) * f + Math.sin(h) * r
  return p
}

// the same, n ways round
export const roundPoses = (p, n) => Array.from({ length: n }, (_, i) => ({ ...p, heading: wrap(p.heading + i * 360 / n) }))

// a pose as the world takes it (index.js lookFrom)
export const worldPose = p => ({ ...p, yaw: -p.heading * rad, pitch: p.pitch * rad })
