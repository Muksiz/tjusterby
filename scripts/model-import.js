#!/usr/bin/env bun
// Turn a model drawn in Tinkercad (its OBJ export: tinker.obj and obj.mtl) into a vehicle model in the game's own code,
// one part(…) call a Tinkercad shape, so the asset editor (editor.html) can move, size and recolour each part, the
// lights included:
//
//   bun scripts/model-import.js <tinker.obj> [obj.mtl] --name yank --length 5.4 [--tint 61676A] [--tint2 F4F4F2]
//
// writes src/assets/vehicles/<name>.js (the parts, sorted by what they are) and <name>.shapes.js (each shape's
// triangles, centred on itself). Re-importing overwrites both, and with them any edits made in the asset editor.
//
// Each shape's colour says what it is: pure white #FFFFFF the headlights, #FAFAFA daytime running lights (lit dimmer),
// yellow #FFDD00 fog lights (lit dimly, at night only), pure red #FF0000 the tail lights, pure orange #FF8000
// indicators or flashers, magenta #FF00FF (or the --tint colour) the paint, tinted per car, cyan #00FFFF (or --tint2)
// the second paint; #FEFEFE (exactly) reverse lights: body (the game draws them apart and lights them while it reverses: parts.js); #FBFBFB (exactly) a sign board, such
// as a bus's route number display (sign); pure green #00FF00 the hinge of a truck and its trailer (two files, --trailer:
// a cylinder in each, where they couple; not drawn); pure blue #0000FF the pivots of a dump truck's tipping cylinder
// (--bed, --cylinder: one on the frame, one on the bed, two on the cylinder; not drawn); spring green #00FF80 the mount
// points of a dump truck's winter gear (--attach: a cylinder on the truck and one on the plough or the spreader, the
// same size as each other; not drawn); anything else is the body in its own colour. Within 12 of each of red, green and blue still counts (the nearest of them, so #FAFAFA is not a headlight;
// the running lights only within 4). The model is taken as z up (Tinkercad's), turned to run along x with its white headlights at the front,
// scaled to --length (in the game's units) and stood on the ground (y = 0), centred on x and z.
import { readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROLE_COLORS = { hinge: 0x00ff00, pivot: 0x0000ff, mount: 0x00ff80, head: 0xffffff, drl: 0xfafafa, fog: 0xffdd00, tail: 0xff0000, blink: 0xff8000, paint: 0xff00ff, paint2: 0x00ffff }
const TOL = 12
// reverse lights: white glass that is never lit, so body (exactly this, being one off the headlights' white)
export const REVERSE = 0xfefefe
// other white glass that never lights (the bus's fog lights): exactly this, near the running lights' white
export const UNLIT_WHITE = 0xf9f9f9
// a sign board (a bus's route number display): exactly this, being close to the headlights' and running lights' whites
export const SIGN = 0xfbfbfb
// an aircraft's lamps (--aircraft), by their exact colours: white the landing lights, red the anti-collision beacons
// (top and bottom), and the navigation lights, off-red the left (port) wing's, off-green the right (starboard) wing's,
// off-white the strobes on the wingtips and the white light on the tail. Blue the pins its parts join at (its landing
// gear), not drawn; anything else (running-light white too) the body
export const AIRCRAFT = { 0xffffff: 'land', 0xff0000: 'beacon', 0xff0008: 'navRed', 0x00ff08: 'navGreen', 0xfffff8: 'navWhite', 0x0000ff: 'pivot' }
const gap = (a, b) => Math.max(...[16, 8, 0].map(sh => Math.abs(((a >> sh) & 255) - ((b >> sh) & 255))))
const near = (a, b) => gap(a, b) <= TOL
// what a shape in colour c is (tint, tint2: colours of the model that are its paint)
export function roleOf(c, tint = null, tint2 = null) {
  if (c === REVERSE || c === UNLIT_WHITE) return 'body'
  if (c === SIGN) return 'sign'
  if (tint != null && near(c, tint)) return 'paint'
  if (tint2 != null && near(c, tint2)) return 'paint2'
  // the nearest role colour within the tolerance (white and the running lights' near-white are close)
  // (the running lights only within 4 of #FAFAFA, so an off-white such as #F0F0EE stays body)
  const fit = Object.entries(ROLE_COLORS).map(([k, v]) => [k, gap(c, v)]).filter(([k, d]) => d <= (k === 'drl' ? 4 : TOL))
  return fit.sort((a, b) => a[1] - b[1])[0]?.[0] ?? 'body'
}

// an OBJ's shapes: [{ name, color, v: [[x, y, z]…], f: [[a, b, c]…] }], one per object (o) and material (usemtl);
// a material's colour from the .mtl's Kd, else from Tinkercad's name for it (color_16711680 is #FF0000)
export function parseObj(text, mtl = '') {
  const kd = {}
  let cur = null
  for (const line of mtl.split(/\r?\n/)) {
    const w = line.trim().split(/\s+/)
    if (w[0] === 'newmtl') cur = w[1]
    else if (w[0] === 'Kd' && cur) kd[cur] = w.slice(1, 4).reduce((n, t) => n * 256 + Math.round(Math.min(1, Math.max(0, +t)) * 255), 0)
  }
  const colorOf = n => kd[n] ?? (/^color_(\d+)$/.test(n ?? '') ? +n.slice(6) : 0x888888)
  const V = [], shapes = [], hasO = /^o\s/m.test(text)
  let obj = 'shape', mat = null, sh = null
  const open = () => { sh = { name: `${obj}${mat && shapes.some(s => s.name === obj) ? '_' + shapes.length : ''}`, color: colorOf(mat), v: [], f: [], map: new Map() }; shapes.push(sh) }
  for (const line of text.split(/\r?\n/)) {
    const w = line.trim().split(/\s+/)
    if (w[0] === 'v') V.push([+w[1], +w[2], +w[3]])
    // (Tinkercad writes both an object, o, and a group, g: the object's name is the shorter)
    else if (w[0] === 'o' || (w[0] === 'g' && !hasO)) { obj = w[1] ?? 'shape'; sh = null }
    else if (w[0] === 'usemtl') { mat = w[1]; sh = null }
    else if (w[0] === 'f') {
      if (!sh) open()
      // (a face's corners, in the shape's own list; a polygon is a fan of triangles)
      const ix = w.slice(1).map(t => { let i = parseInt(t.split('/')[0], 10); i = i < 0 ? V.length + i : i - 1; if (!sh.map.has(i)) { sh.map.set(i, sh.v.length); sh.v.push(V[i]) } return sh.map.get(i) })
      for (let k = 1; k + 1 < ix.length; k++) sh.f.push([ix[0], ix[k], ix[k + 1]])
    }
  }
  return shapes.filter(s => s.f.length).map(({ map, ...s }) => s)
}

const box3 = pts => { const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (const p of pts) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]) } return { lo, hi } }
const mid = ({ lo, hi }) => lo.map((v, k) => (v + hi[k]) / 2)
const r3 = v => Math.round(v * 1000) / 1000

// a shape split into its connected pieces (triangles sharing corners): a light group into one part a lamp
export function pieces(s) {
  const up = s.v.map((_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }
  for (const [a, b, c] of s.f) { up[find(b)] = find(a); up[find(c)] = find(a) }
  const by = new Map()
  for (const t of s.f) { const k = find(t[0]); if (!by.has(k)) by.set(k, []); by.get(k).push(t) }
  if (by.size < 2) return [s]
  return [...by.values()].map((F, n) => {
    const map = new Map(), v = []
    const f = F.map(t => t.map(i => { if (!map.has(i)) { map.set(i, v.length); v.push(s.v[i]) } return map.get(i) }))
    return { ...s, name: `${s.name}_${n + 1}`, v, f }
  })
}

// The shapes turned, sized and placed for the game, each with its role and its centre: [{ name, color, role, at: [x, y,
// z], v (around at), f }]. opts: length, tint, tint2, up ('z', Tinkercad's, or 'y')
export function placeShapes(shapes, { length, scale = null, tint = null, tint2 = null, up = 'z', unlit = null, loose = null, work = false, workLow = false, noDrl = false, aircraft = false, led = false } = {}) {
  // z up to y up: (x, y, z) -> (x, z, -y)
  // (the lights a part a lamp, so each can be placed on its own)
  // (noDrl: running-light white is the body's own white, a train's: plain, never lit)
  // (aircraft: its lamps by their exact colours, AIRCRAFT)
  // (led: running-light white is the headlights themselves, LED lamps with no white of their own)
  const role = s => {
    if (aircraft) return AIRCRAFT[s.color] ?? 'body'
    const r = roleOf(s.color, tint, tint2)
    if (r === 'drl' && led) return 'head'
    return noDrl && r === 'drl' ? 'body' : unlitRole(r, s.group, unlit)
  }
  let S = shapes.map(s => ({ ...s, src: s.name, role: role(s), v: s.v.map(([x, y, z]) => up === 'z' ? [x, z, -y] : [x, y, z]) }))
    .flatMap(s => ['head', 'drl', 'fog', 'tail', 'blink', ...AIR_LAMPS].includes(s.role) ? pieces(s) : [s])
  // (the vehicle's own size: not counting loose groups, gear hung on it that sticks out (opts.loose), nor the mount markers)
  const all = () => box3(S.filter(s => !loose?.includes(s.group) && s.role !== 'mount').flatMap(s => s.v))
  const turn = f => { S = S.map(s => ({ ...s, v: s.v.map(f) })) }
  // its long side along x
  { const { lo, hi } = all(); if (hi[2] - lo[2] > hi[0] - lo[0]) turn(([x, y, z]) => [z, y, -x]) }
  // its white headlights at the front (+x), its red tail lights at the back
  const at = role => { const p = S.filter(s => s.role === role).flatMap(s => s.v); return p.length ? mid(box3(p)) : null }
  // (an aircraft's landing lights: in its wing roots and its nose gear, ahead of its middle)
  const h = at('head') ?? at('land'), t = at('tail')
  if (h && t ? h[0] < t[0] : h ? h[0] < mid(all())[0] : false) turn(([x, y, z]) => [-x, y, -z])
  // its length, on the ground, centred
  // (scale: game units a Tinkercad unit, in place of length: a model sized to match another, a trailer to its truck's)
  const b = all(), k = scale ?? (length ? length / (b.hi[0] - b.lo[0]) : 1), c = mid(b)
  turn(([x, y, z]) => [(x - c[0]) * k, (y - b.lo[1]) * k, (z - c[2]) * k])
  // lamps only at the ends: a white or red piece away from them (a hubcap, a white trim) is the body's; running lights in
  // the front quarter; running and tail lights up high anywhere
  // (each group's own ends: a truck's and its trailer's)
  const ends = {}
  // (not counting the markers: a mount point can stick out past the body)
  for (const g of new Set(S.map(s => s.group))) { const v = S.filter(s => s.group === g && !MARKS.has(s.role)).flatMap(s => s.v); ends[g] = box3(v.length ? v : S.filter(s => s.group === g).flatMap(s => s.v)) }
  { S = S.map(s => { const { lo, hi } = ends[s.group], end = (hi[0] - lo[0]) * .1, [x, y] = mid(box3(s.v))
      // (running lights in the front quarter: a trailer's front marker lamps, on its tank behind the neck over the cab;
      // and up high, in the top fifth, running lights and tail lights anywhere along it: the marker lamps at the front and
      // the back of a body's roof, a rubbish truck's container)
      const high = y > lo[1] + (hi[1] - lo[1]) * .8
      // (opts.work: a machine's work lamps, headlight (or running-light, or reverse-light) white anywhere above .4 of its height, front or
      // back, lit as headlights; lower down, running-light white is lettering and headlight white headlights as ever)
      const up = y > lo[1] + (hi[1] - lo[1]) * .4
      // (reverse-light white up there too: a machine's work lamps facing back)
      if (work && (s.role === 'drl' || s.role === 'head' || (s.role === 'body' && s.color === REVERSE)) && up) return { ...s, role: 'head' }
      // (opts.workLow: running-light white lower down is a work lamp too, not lettering: a rubbish truck's lamps at its
      // corners, lighting where the bins are lifted)
      if (work && workLow && s.role === 'drl') return { ...s, role: 'head' }
      if (work && s.role === 'drl') return { ...s, role: 'body' }
      // (and its tail lights anywhere in its back half: a tractor's sit on its fenders, ahead of its linkage)
      if (work && s.role === 'tail') return x < (lo[0] + hi[0]) / 2 ? s : { ...s, role: 'body' }
      const off = s.role === 'drl' ? x < hi[0] - end * 2.5 && !high : ['head', 'fog'].includes(s.role) ? x < hi[0] - end : s.role === 'tail' ? x > lo[0] + end && !high : false
      return off ? { ...s, role: 'body' } : s }) }
  // the orange lamps' groups: one with a lamp at an end of the vehicle is its indicators (each side's turn signals, the
  // side repeaters with them: ind), one without is its side markers
  const indSrc = new Set(S.filter(s => s.role === 'blink').filter(s => {
    const { lo, hi } = ends[s.group], end = (hi[0] - lo[0]) * .1, x = mid(box3(s.v))[0]
    return x > hi[0] - end || x < lo[0] + end
  }).map(s => s.src))
  S = S.map(s => s.role === 'blink' ? { ...s, ind: indSrc.has(s.src) } : s)
  // (named by what they are, front to back within each, short so the asset editor's list shows them: head1, tail2, body3)
  const PRE = { hinge: 'hinge', pivot: 'pivot', mount: 'mount', paint: 'paint', paint2: 'roof', body: 'body', head: 'head', drl: 'drl', fog: 'fog', sign: 'sign', tail: 'tail', blink: 'blink', land: 'land', beacon: 'beacon', navRed: 'navRed', navGreen: 'navGreen', navWhite: 'navWhite' }, n = {}
  return S.map(s => { const m = mid(box3(s.v)); return { from: s.name, group: s.group, color: s.color, role: s.role, ...(s.role === 'blink' ? { ind: s.ind } : {}), at: m.map(r3), v: s.v.map(p => p.map((v, q) => r3(v - m[q]))), f: s.f } })
    .sort((a, b) => b.at[0] - a.at[0] || a.at[2] - b.at[2])
    .map(p => { const k = `${p.group}:${p.role}`; return { ...p, name: `${PRE[p.role]}${n[k] = (n[k] ?? 0) + 1}` } })
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
}

const hex = c => '0x' + c.toString(16).padStart(6, '0')
const num = v => { const t = String(r3(v)); return t.replace(/^(-?)0\./, '$1.') }
const LABEL = { head: 'the headlights', drl: 'the daytime running lights (dimmer than the headlights)', fog: 'the fog lights (lit dimly at night)', sign: 'the sign boards (a bus\'s route number display)', tail: 'the tail lights', blink: 'the indicators', paint: 'the paint (white, tinted per car)', paint2: 'the second paint (white, tinted per car)', body: 'the body, in its own colours' }
// the model's source: a part(…) a shape, in a list per role (paint, paint2, rest, head, drl, fog, sign, tail, blink), merged
export function modelSource(parts, { name, from = 'Tinkercad', extra = '' } = {}) {
  const list = role => parts.filter(p => p.role === role)
  const line = p => `  part(shape(S.${p.name}), ${p.role === 'paint' || p.role === 'paint2' ? '0xffffff' : hex(p.color)}, { x: ${num(p.at[0])}, y: ${num(p.at[1])}, z: ${num(p.at[2])} }), // ${p.from}${p.role === 'paint' || p.role === 'paint2' ? `, ${hex(p.color)} in ${from}` : ''}`
  const sub = (pick, v, label) => { const L = parts.filter(pick); return L.length ? `// ${label}\nexport const ${v} = merge([\n${L.map(line).join('\n')}\n])\n` : `// ${label}: none\nexport const ${v} = null\n` }
  const block = (role, v) => { const L = list(role); return L.length ? `// ${LABEL[role]}\nexport const ${v} = merge([\n${L.map(line).join('\n')}\n])\n` : `// ${LABEL[role]}: none\nexport const ${v} = null\n` }
  return `// ${name}: imported from ${from} (scripts/model-import.js), a part a shape, sorted by colour (the script says how).
// Move, size and recolour the parts in the asset editor (editor.html); importing again overwrites this file.
import { part, merge } from '../../world/kit.js'
import { shape } from './shape.js'
import S from './${name}.shapes.js'

${block('paint', 'paint')}
${block('paint2', 'paint2')}
${block('body', 'rest')}
${block('head', 'front')}
${block('drl', 'drl')}
${block('fog', 'fog')}
${block('sign', 'sign')}
${block('tail', 'rear')}
${sub(p => p.role === 'blink' && p.ind, 'indicators', 'the indicators: orange groups with a lamp at an end (each side\'s turn signals, the side repeaters with them)')}
${sub(p => p.role === 'blink' && !p.ind, 'markers', 'the side markers: orange groups with no lamp at an end')}${parts.some(p => AIR_LAMPS.includes(p.role)) ? `
${sub(p => p.role === 'land', 'landing', "an aircraft's landing lights")}
${sub(p => p.role === 'beacon', 'beacons', "an aircraft's anti-collision beacons (red, top and bottom)")}
${sub(p => p.role === 'navRed', 'navRed', "an aircraft's left (port) navigation light")}
${sub(p => p.role === 'navGreen', 'navGreen', "an aircraft's right (starboard) navigation light")}
${sub(p => p.role === 'navWhite', 'navWhite', "an aircraft's white lights: the strobes on its wingtips, the navigation light on its tail")}` : ''}
// ${LABEL.blink}: the two together
export const blink = indicators || markers ? merge([indicators, markers]) : null
${extra}`
}
// the shapes' triangles: { name: { v: [x, y, z, …], f: [a, b, c, …] } }
export function shapesSource(parts, { name } = {}) {
  const one = p => `  ${p.name}: { v: [${p.v.flat().map(num).join(',')}], f: [${p.f.flat().join(',')}] },`
  return `// ${name}'s shapes (scripts/model-import.js): each one's corners around its own centre (v) and its triangles (f)
export default {
${parts.map(one).join('\n')}
}
`
}

// a light in a group that has none (a dump truck's bed and cylinder: opts.unlit) is body: its white stickers are not
// running lights
const LIGHTS = new Set(['head', 'drl', 'fog', 'sign', 'tail', 'blink'])
// the markers: where parts meet, not drawn
const MARKS = new Set(['hinge', 'pivot', 'mount'])
const AIR_LAMPS = ['land', 'beacon', 'navRed', 'navGreen', 'navWhite']
// a dump truck's hinge and pivot pins, drawn (placeRig)
export const PIN = 0x8c9196
const unlitRole = (role, group, unlit) => unlit?.includes(group) && LIGHTS.has(role) ? 'body' : role

// A dump truck, its tipping bed and the hydraulic cylinder that lifts it, drawn as three files: the bed with a green
// (#00FF00) cylinder at its hinge, as the truck has (where they meet), and blue (#0000FF) markers at the tipping
// cylinder's pivots: one on the truck's frame, one under the bed, and one at each end of the cylinder. They are placed
// as one vehicle (one scale and one direction, --length the truck with its bed): the bed moved so its hinge meets the
// truck's, the cylinder so its ends meet the frame's and the bed's markers (whichever way round fits). The bed and the
// cylinder have no lights. { truck, bed, barrel, rod } parts (without the markers; barrel: the cylinder's part nearer the
// frame's pivot, rod: the rest), hinge: the green cylinders' centre, frame and bedPivot: the blue markers' centres
// (bedPivot with the bed down). The hinge and the pivots are drawn as grey pins (PIN). attach: { name: shapes } gear hung on the truck (its winter plough and spreader), each
// with a spring green (#00FF80) cylinder at its mount, on the truck's own of the same size (each mount its own size); its
// lights kept, not counted in the length: { attach: { name: parts }, mounts: { name: the mount's centre } }
export function placeRig(truck, bed, cylinder, opts, attach = {}) {
  const ctr = (S, role) => S.filter(s => roleOf(s.color) === role).map(s => mid(box3(s.v)))
  const [ht] = ctr(truck, 'hinge'), [hb] = ctr(bed, 'hinge'), [ft] = ctr(truck, 'pivot'), [pb] = ctr(bed, 'pivot'), pc = ctr(cylinder, 'pivot')
  if (!ht || !hb) throw new Error('the truck and the bed each need their green (#00FF00) hinge cylinder')
  if (!ft || !pb || pc.length !== 2) throw new Error('blue (#0000FF) pivot markers needed: one on the truck, one on the bed, two on the cylinder')
  const add = (a, b) => a.map((v, k) => v + b[k]), sub = (a, b) => a.map((v, k) => v - b[k]), dist = (a, b) => Math.hypot(...sub(a, b))
  const db = sub(ht, hb), bedPivot = add(pb, db)
  // the cylinder: its end that, put on the frame's marker, brings the other nearer the bed's
  const [c0, c1] = dist(add(pc[1], sub(ft, pc[0])), bedPivot) <= dist(add(pc[0], sub(ft, pc[1])), bedPivot) ? pc : [pc[1], pc[0]]
  const dc = sub(ft, c0), miss = dist(add(c1, dc), bedPivot)
  if (miss > 1) console.warn(`the cylinder's far end misses the bed's pivot by ${miss.toFixed(2)} (Tinkercad units)`)
  const moved = (S, d, group) => S.map(s => ({ ...s, group, v: s.v.map(p => add(p, d)) }))
  // the cylinder's parts: the barrel (on the frame's pivot) and the rod (on the bed's)
  const cyl = moved(cylinder, dc, 'cylinder').map(s => ({ ...s, group: dist(mid(box3(s.v)), ft) <= dist(mid(box3(s.v)), bedPivot) ? 'barrel' : 'rod' }))
  // the gear: each on the truck's mount the size of its own (the nearest that size, if two are)
  const boxes = S => S.filter(s => roleOf(s.color) === 'mount').map(s => box3(s.v)), dims = b => sub(b.hi, b.lo)
  const tm = boxes(truck), gear = Object.entries(attach).flatMap(([n, S]) => {
    const [m] = boxes(S)
    if (!m || !tm.length) throw new Error(`${n}: a spring green (#00FF80) mount cylinder needed on it and on the truck`)
    const best = tm.map(t => [t, dist(dims(t), dims(m)) * 100 + dist(mid(t), mid(m))]).sort((x, y) => x[1] - y[1])[0][0]
    return moved(S, sub(mid(best), mid(m)), n)
  })
  const P = placeShapes([...moved(truck, [0, 0, 0], 'truck'), ...moved(bed, db, 'bed'), ...cyl, ...gear], { ...opts, unlit: ['bed', 'barrel', 'rod', 'cylinder'], loose: Object.keys(attach) })
  const at = (role, group) => { const v = P.filter(p => p.role === role && (!group || p.group === group)).flatMap(p => p.v.map(q => add(q, p.at))); return mid(box3(v)).map(r3) }
  // (the hinge's and the pivots' cylinders drawn, as the pins they are, in grey: the frame's and the bed's, each with its
  // part, and the hinge once, on the truck; the cylinder's own markers sit on those, so are not drawn, nor the mount points)
  const pin = p => (p.role === 'hinge' && p.group === 'truck') || (p.role === 'pivot' && (p.group === 'truck' || p.group === 'bed'))
  const rest = P.filter(p => !MARKS.has(p.role) || pin(p)).map(p => pin(p) ? { ...p, role: 'body', color: PIN } : p), of = g => rest.filter(p => p.group === g)
  return { truck: of('truck'), bed: of('bed'), barrel: of('barrel'), rod: of('rod'), hinge: at('hinge', 'truck'), frame: at('pivot', 'truck'), bedPivot: at('pivot', 'bed'),
    attach: Object.fromEntries(Object.keys(attach).map(n => [n, of(n)])), mounts: Object.fromEntries(Object.keys(attach).map(n => [n, at('mount', n)])), axles: groundAxles(of('truck')) }
}

// A truck and its trailer, drawn as two files that couple where their green cylinders (#00FF00) meet: placed as one
// vehicle (one scale, one direction; length the two coupled), the trailer moved so its cylinder is on the truck's.
// { truck, trailer } parts (without the cylinders), hinge: the cylinders' centre, axle: x of the middle of the trailer's
// wheels (where it runs on the road: the middle of its parts that stand on the ground, behind the hinge)
// ramp: the trailer's loading ramps, a file of their own with a blue (#0000FF) cylinder where they pivot, as the trailer
// has: placed so the two meet, the trailer's drawn as a grey pin (PIN), the ramps' not: { ramp: parts, rampPivot }
export function placePair(truck, trailer, opts, ramp = null) {
  const ctr = S => { const p = S.filter(s => roleOf(s.color) === 'hinge').flatMap(s => s.v); return p.length ? mid(box3(p)) : null }
  const a = ctr(truck), b = ctr(trailer)
  if (!a || !b) throw new Error('each file needs its green (#00FF00) cylinder where they couple')
  const d = a.map((v, k) => v - b[k])
  const all = [...truck.map(s => ({ ...s, group: 'truck' })), ...trailer.map(s => ({ ...s, group: 'trailer', v: s.v.map(p => p.map((v, k) => v + d[k])) }))]
  if (ramp) {
    const piv = S => { const p = S.filter(s => roleOf(s.color) === 'pivot').flatMap(s => s.v); return p.length ? mid(box3(p)) : null }
    const tp = piv(trailer), rp = piv(ramp)
    if (!tp || !rp) throw new Error('the trailer and its ramps each need a blue (#0000FF) cylinder where the ramps pivot')
    const dr = tp.map((v, k) => v - rp[k] + d[k])
    all.push(...ramp.map(s => ({ ...s, group: 'ramp', v: s.v.map(p => p.map((v, k) => v + dr[k])) })))
  }
  const P = placeShapes(all, { ...opts, unlit: ['ramp'] }), hp = P.filter(p => p.role === 'hinge' && p.group === 'truck'), hv = hp.flatMap(p => p.v.map(v => v.map((w, k) => w + p.at[k])))
  const hinge = mid(box3(hv)).map(r3)
  const pv = P.filter(p => p.role === 'pivot' && p.group === 'trailer').flatMap(p => p.v.map(v => v.map((w, k) => w + p.at[k])))
  const rest = P.filter(p => p.role !== 'hinge' && !(p.role === 'pivot' && p.group === 'ramp')).map(p => p.role === 'pivot' ? { ...p, role: 'body', color: PIN } : p), lo = q => Math.min(...q.v.map(v => v[1] + q.at[1]))
  const ground = rest.filter(p => p.group === 'trailer' && lo(p) < .02 && p.at[0] < hinge[0])
  const gb = box3(ground.flatMap(p => p.v.map(v => v.map((w, k) => w + p.at[k]))))
  return { truck: rest.filter(p => p.group === 'truck'), trailer: rest.filter(p => p.group === 'trailer'), hinge, axle: r3((gb.lo[0] + gb.hi[0]) / 2),
    axles: groundAxles(rest.filter(p => p.group === 'truck')), ramp: rest.filter(p => p.group === 'ramp'), rampPivot: pv.length ? mid(box3(pv)).map(r3) : null }
}
// A machine of several parts that turn on pins (an excavator: its tracks, the upper house, boom, stick, bucket, the
// bucket's links and the hydraulic cylinders), drawn as a file a part, all in one frame (as they stand together, in
// whatever pose they were drawn), with a blue (#0000FF) cylinder (or a green block) at every joint in each of the two parts it joins.
// groups: [{ name, shapes, kind }]: kind 'part' (the default), 'cyl' a hydraulic cylinder (split into its barrel, the
// pieces nearer its first joint, and its rod; name.barrel, name.rod) or 'links' (separate links in one file, each piece
// with the pair of the file's joints whose middle it is nearest: name.a-b, a and b the groups at its two ends). Placed
// as one (one scale, one direction). { parts: { name: parts }, joints: { 'a|b': [x, y, z] } }: each joint the middle of
// its pins (two cylinders side by side on one line: the middle of them), keyed by the two groups' names (sorted; a
// cylinder's or links' own name, not its pieces'). The pins are drawn grey (PIN), once a joint, in the first of the
// groups (in the order given)
export function placeJointed(groups, opts) {
  const tagged = groups.flatMap(({ name, shapes }) => shapes.map(s => ({ ...s, group: name })))
  const P = placeShapes(tagged, opts)
  const abs = p => p.v.map(v => v.map((w, k) => w + p.at[k])), dist = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]))
  // the pins: each blue piece, its group, centre and length (its longest side)
  // (a green (#00FF00) block a joint just as well: a tower crane's slewing ring)
  const pins = P.filter(p => p.role === 'pivot' || p.role === 'hinge').flatMap(p => pieces({ v: abs(p), f: p.f }).map(q => { const b = box3(q.v); return { group: p.group, at: mid(b), q, len: Math.max(...b.hi.map((v, k) => v - b.lo[k])) } }))
  // (pins of two groups in one place: a joint; .02 game units apart at most)
  const order = groups.map(g => g.name), J = []
  for (const pin of pins) { const j = J.find(j => dist(j.at, pin.at) < .02 && !j.pins.some(q => q.group === pin.group)); if (j) j.pins.push(pin); else J.push({ at: pin.at, pins: [pin] }) }
  const lone = J.filter(j => j.pins.length < 2)
  if (lone.length) console.warn(`${lone.length} blue pin(s) with nothing on the other side: ${lone.map(j => `${j.pins[0].group} at ${j.at.map(r3)}`).join(', ')}`)
  const joints = {}, byKey = {}
  for (const j of J.filter(j => j.pins.length >= 2)) {
    const key = [...new Set(j.pins.map(p => p.group))].sort().join('|'); (byKey[key] ??= []).push(j.at)
    j.key = key
  }
  for (const [k, L] of Object.entries(byKey)) joints[k] = L.reduce((a, b) => a.map((v, i) => v + b[i] / L.length), [0, 0, 0]).map(r3)
  // (each joint's longest pin drawn, in the first group of the joint (in the order given), grey)
  // (opts.hidePins: none drawn, the pins only line the parts up: an aircraft's landing gear)
  const drawn = opts.hidePins ? [] : J.filter(j => j.pins.length >= 2).map(j => {
    const first = j.pins.slice().sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group))[0].group
    const best = j.pins.slice().sort((a, b) => b.len - a.len)[0], m = mid(box3(best.q.v))
    return { group: first, name: 'pin', from: 'pin', color: PIN, role: 'body', at: m.map(r3), v: best.q.v.map(p => p.map((v, k) => r3(v - m[k]))), f: best.q.f }
  })
  const out = {}, rest = [...P.filter(p => !MARKS.has(p.role)), ...drawn]
    for (const { name, kind = 'part' } of groups) {
    const mine = rest.filter(p => p.group === name)
    if (kind === 'part') { out[name] = mine; continue }
    const split = mine.flatMap(p => p.name === 'pin' ? [{ p, c: p.at }] : pieces({ v: abs(p), f: p.f }).map(q => { const m = mid(box3(q.v)); return { p: { ...p, at: m.map(r3), v: q.v.map(v => v.map((w, k) => r3(w - m[k]))), f: q.f }, c: m } }))
    if (kind === 'cyl') {
      // (the barrel: nearer the cylinder's first joint (its foot: the joint with the group given first), the rod the other)
      // (two cylinders side by side: each piece goes by its nearest joint)
      const mj = J.filter(j => j.key?.split('|').includes(name)), rank = j => Math.min(...j.key.split('|').map(g => order.indexOf(g)))
      const foot = mj.slice().sort((a, b) => rank(a) - rank(b))[0].key
      for (const { p, c } of split) { const near = mj.slice().sort((a, b) => dist(c, a.at) - dist(c, b.at))[0]; (out[`${name}.${near.key === foot ? 'barrel' : 'rod'}`] ??= []).push(p) }
    } else {
      const mj = J.filter(j => j.key?.split('|').includes(name)), pairs = mj.flatMap((a, i) => mj.slice(i + 1).map(b => [a, b]))
      const label = ([a, b]) => [a, b].map(j => j.key.split('|').find(g => g !== name)).sort().join('-')
      for (const { p, c } of split) {
        const i = pairs.map(([a, b]) => dist(c, a.at.map((v, k) => (v + b.at[k]) / 2))).reduce((m, d, k, A) => d < A[m] ? k : m, 0);
        (out[`${name}.${label(pairs[i])}`] ??= []).push(p)
      }
    }
  }
  // (named again within each part)
  for (const k of Object.keys(out)) { const n = {}; out[k] = out[k].map(p => ({ ...p, name: `${p.role === 'body' ? 'body' : p.name.replace(/\d+$/, '')}${n[p.role] = (n[p.role] ?? 0) + 1}` })) }
  // (and every pin of each part, joined or not: where a train's bogies and couplings go)
  const pinsOf = {}
  for (const p of pins) (pinsOf[p.group] ??= []).push(p.at.map(r3))
  return { parts: out, joints, pins: pinsOf }
}

// a truck's axles (x): the middles of its frontmost and rearmost wheels on the ground (the pieces of its parts that stand
// on it: one part may hold several wheels; a lifted axle's wheels, clear of the ground, are not counted), or null
function groundAxles(parts) {
  const lo = q => Math.min(...q.v.map(v => v[1] + q.at[1]))
  const wheels = parts.filter(p => lo(p) < .02)
    .flatMap(p => pieces({ v: p.v.map(v => v.map((w, k) => w + p.at[k])), f: p.f }))
    .filter(q => Math.min(...q.v.map(v => v[1])) < .02).map(q => mid(box3(q.v))[0])
  return wheels.length ? [r3(Math.max(...wheels)), r3(Math.min(...wheels))] : null
}

// the command line
if (import.meta.main) {
  const a = process.argv.slice(2), opt = k => { const i = a.indexOf(`--${k}`); return i >= 0 ? a[i + 1] : null }
  const files = a.filter((t, i) => !t.startsWith('--') && !a[i - 1]?.startsWith('--'))
  const name = opt('name'), length = +opt('length') || null
  if (!files[0] || !name) { console.error('usage: bun scripts/model-import.js <tinker.obj> [obj.mtl] --name <name> --length <game units> [--tint RRGGBB] [--tint2 RRGGBB] [--scale <units a Tinkercad mm>] [--trailer <trailer.obj> [trailer.mtl] [--ramp <ramp.obj> [ramp.mtl]] [--only-trailer]] [--bed <bed.obj> [bed.mtl] --cylinder <cyl.obj> [cyl.mtl] [--attach <name> <gear.obj> [gear.mtl]]...]'); process.exit(1) }
  const hexOpt = k => opt(k) ? parseInt(opt(k).replace(/^#|^0x/, ''), 16) : null
  const read = (o, m) => parseObj(readFileSync(o, 'utf8'), m ? readFileSync(m, 'utf8') : '')
  const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'vehicles')
  const out = (parts, name, extra) => {
    writeFileSync(join(dir, `${name}.js`), modelSource(parts, { name, extra }))
    writeFileSync(join(dir, `${name}.shapes.js`), shapesSource(parts, { name }))
    report(parts, name)
  }
  const opts = { length, scale: +opt('scale') || null, tint: hexOpt('tint'), tint2: hexOpt('tint2'), work: a.includes('--work') || a.includes('--work-low'), workLow: a.includes('--work-low'), noDrl: a.includes('--no-drl'), aircraft: a.includes('--aircraft'), led: a.includes('--led'), hidePins: a.includes('--hide-pins') || a.includes('--aircraft') }
  // --trailer <obj> [mtl]: a truck and its trailer, coupled at their green cylinders: <name>.js and <name>-trailer.js
  const ti = a.indexOf('--trailer')
  if (ti >= 0) {
    // (--ramp <obj> [mtl]: the trailer's loading ramps, <name>-trailer-ramp.js (or <name>-ramp.js); --only-trailer: the
    // truck is another's, already imported (sized with it by --scale): only the trailer written, as <name>.js, with
    // where it is hinged and its axle)
    const filesAfter = k => { const i = a.indexOf(k); return i < 0 ? [] : a.slice(i + 1).filter((t, j, A) => /\.(obj|mtl)$/i.test(t) && A.slice(0, j).every(u => /\.(obj|mtl)$/i.test(u))).slice(0, 2) }
    const tf = filesAfter('--trailer'), rf = filesAfter('--ramp')
    const truckFiles = files.filter(f => !tf.includes(f) && !rf.includes(f))
    const R = placePair(read(...truckFiles), read(...tf), opts, rf.length ? read(...rf) : null)
    const tn = a.includes('--only-trailer') ? name : `${name}-trailer`
    if (rf.length) out(R.ramp, `${tn}-ramp`, `\n// (drawn in the truck's frame, standing up: it turns about RAMP_PIVOT, across the trailer)\nexport const RAMP_PIVOT = [${R.rampPivot.map(num).join(', ')}]\n`)
    if (a.includes('--only-trailer')) {
      out(R.trailer, tn, `\n// (drawn in its truck's frame:) where it is hinged (the green cylinders' centre) and where its wheels run (x)\nexport const HINGE = [${R.hinge.map(num).join(', ')}]\nexport const TRAILER_AXLE = ${num(R.axle)}\n`)
    } else {
      out(R.truck, name, `\n// where the trailer is hinged (the green cylinders' centre), and where its wheels run (x; the middle of them)\nexport const HINGE = [${R.hinge.map(num).join(', ')}]\nexport const TRAILER_AXLE = ${num(R.axle)}\n// the truck's own axles (x): front, rear\nexport const AXLES = [${(R.axles ?? [0, 0]).map(num).join(', ')}]\n`)
      out(R.trailer, `${name}-trailer`, `\n// (drawn in the truck's frame: ${name}.js's HINGE is where it turns)\n`)
    }
  } else if (a.includes('--part')) {
    // --part <name> <obj> [mtl] (and --cyl, --links the same), as many as there are: a jointed machine, a file a part
    // (placeJointed), <name>-<part>.js each (a cylinder's barrel and rod, the links one each), and <name>-joints.js
    const fl = i => a.slice(i + 2).filter((u, j, A) => /\.(obj|mtl)$/i.test(u) && A.slice(0, j).every(w => /\.(obj|mtl)$/i.test(w))).slice(0, 2)
    const G = a.flatMap((t, i) => ({ '--part': 'part', '--cyl': 'cyl', '--links': 'links' })[t] ? [{ name: a[i + 1], kind: ({ '--part': 'part', '--cyl': 'cyl', '--links': 'links' })[t], shapes: read(...fl(i)) }] : [])
    const R = placeJointed(G, opts)
    for (const [k, parts] of Object.entries(R.parts)) out(parts, `${name}-${k.replace('.', '-')}`, `\n// (drawn in the machine's frame, as it was drawn: ${name}-joints.js says where it turns)\n`)
    writeFileSync(join(dir, `${name}-joints.js`), `// ${name}'s joints (scripts/model-import.js --part): where its parts turn on their pins, in the machine's frame, as\n// drawn; keyed by the two parts' names\nexport const JOINTS = {\n${Object.entries(R.joints).map(([k, v]) => `  '${k}': [${v.map(num).join(', ')}],`).join('\n')}\n}\n// every pin of each part, joined or not (its middle)\nexport const PINS = {\n${Object.entries(R.pins).map(([k, L]) => `  ${k}: [${L.map(v => `[${v.map(num).join(', ')}]`).join(', ')}],`).join('\n')}\n}\n`)
    console.log(`${name}-joints.js: ${Object.keys(R.joints).join(', ')}`)
  } else if (a.includes('--bed')) {
    // --bed <obj> [mtl] --cylinder <obj> [mtl]: a dump truck, its bed and its tipping cylinder: <name>.js, <name>-bed.js,
    // <name>-barrel.js and <name>-rod.js
    const after = k => { const i = a.indexOf(k); return a.slice(i + 1).filter((t, j, A) => /\.(obj|mtl)$/i.test(t) && A.slice(0, j).every(u => /\.(obj|mtl)$/i.test(u))).slice(0, 2) }
    // (--attach <name> <obj> [mtl], as many as there are: the winter gear, <name>-<gear name>.js)
    const bf = after('--bed'), cf = after('--cylinder')
    const af = a.flatMap((t, i) => t === '--attach' ? [[a[i + 1], a.slice(i + 2).filter((u, j, A) => /\.(obj|mtl)$/i.test(u) && A.slice(0, j).every(w => /\.(obj|mtl)$/i.test(w))).slice(0, 2)]] : [])
    const truckFiles = files.filter(f => !bf.includes(f) && !cf.includes(f) && !af.some(([n, F]) => n === f || F.includes(f)))
    const R = placeRig(read(...truckFiles), read(...bf), read(...cf), opts, Object.fromEntries(af.map(([n, F]) => [n, read(...F)])))
    const P = v => `[${v.map(num).join(', ')}]`
    out(R.truck, name, `\n// where the bed is hinged (the green cylinders' centre), and the tipping cylinder's pivots (the blue markers): on the frame,\n// and under the bed with the bed down\nexport const HINGE = ${P(R.hinge)}\nexport const FRAME_PIVOT = ${P(R.frame)}\nexport const BED_PIVOT = ${P(R.bedPivot)}\n// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted), the axis its rear wheels turn\n// about\nexport const AXLES = ${P(R.axles ?? [0, 0])}\n`)
    out(R.bed, `${name}-bed`, `\n// (drawn in the truck's frame, down: ${name}.js's HINGE is where it tips)\n`)
    out(R.barrel, `${name}-barrel`, `\n// the tipping cylinder's barrel (in the truck's frame, the bed down: it turns about ${name}.js's FRAME_PIVOT)\n`)
    out(R.rod, `${name}-rod`, `\n// the tipping cylinder's rod (in the truck's frame, the bed down: it slides out to stay on ${name}.js's BED_PIVOT)\n`)
    for (const [n, parts] of Object.entries(R.attach)) out(parts, `${name}-${n}`, `\n// winter gear hung on the truck (in its frame): where it mounts (the spring green cylinders' centre)\nexport const MOUNT = ${P(R.mounts[n])}\n`)
  } else {
    // (a vehicle on its own: its axles, the front one and the rearmost on the ground, for steering by them)
    const parts = placeShapes(read(...files), opts), ax = groundAxles(parts)
    out(parts, name, ax ? `\n// its axles (x): the front one, and the rearmost on the ground (a lifted axle not counted)\nexport const AXLES = [${ax.map(num).join(', ')}]\n` : '')
  }
}
function report(parts, name) {
  const count = r => parts.filter(p => p.role === r).length
  console.log(`${name}: ${parts.length} shapes (paint ${count('paint')}, second paint ${count('paint2')}, body ${count('body')}, headlights ${count('head')}, running lights ${count('drl')}, fog lights ${count('fog')}, signs ${count('sign')}, tail lights ${count('tail')}, indicators ${count('blink')}) -> src/assets/vehicles/${name}.js, ${name}.shapes.js`)
}
