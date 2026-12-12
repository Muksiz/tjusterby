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
// the second paint; #FEFEFE (exactly) reverse lights, which never light: body; #FBFBFB (exactly) a sign board, such
// as a bus's route number display (sign); pure green #00FF00 the hinge of a truck and its trailer (two files, --trailer:
// a cylinder in each, where they couple; not drawn); anything else is the body in its own colour. Within 12 of each of red, green and blue still counts (the nearest of them, so #FAFAFA is not a headlight;
// the running lights only within 4). The model is taken as z up (Tinkercad's), turned to run along x with its white headlights at the front,
// scaled to --length (in the game's units) and stood on the ground (y = 0), centred on x and z.
import { readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROLE_COLORS = { hinge: 0x00ff00, head: 0xffffff, drl: 0xfafafa, fog: 0xffdd00, tail: 0xff0000, blink: 0xff8000, paint: 0xff00ff, paint2: 0x00ffff }
const TOL = 12
// reverse lights: white glass that is never lit, so body (exactly this, being one off the headlights' white)
export const REVERSE = 0xfefefe
// other white glass that never lights (the bus's fog lights): exactly this, near the running lights' white
export const UNLIT_WHITE = 0xf9f9f9
// a sign board (a bus's route number display): exactly this, being close to the headlights' and running lights' whites
export const SIGN = 0xfbfbfb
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
export function placeShapes(shapes, { length, tint = null, tint2 = null, up = 'z' } = {}) {
  // z up to y up: (x, y, z) -> (x, z, -y)
  // (the lights a part a lamp, so each can be placed on its own)
  let S = shapes.map(s => ({ ...s, src: s.name, role: roleOf(s.color, tint, tint2), v: s.v.map(([x, y, z]) => up === 'z' ? [x, z, -y] : [x, y, z]) }))
    .flatMap(s => ['head', 'drl', 'fog', 'tail', 'blink'].includes(s.role) ? pieces(s) : [s])
  const all = () => box3(S.flatMap(s => s.v))
  const turn = f => { S = S.map(s => ({ ...s, v: s.v.map(f) })) }
  // its long side along x
  { const { lo, hi } = all(); if (hi[2] - lo[2] > hi[0] - lo[0]) turn(([x, y, z]) => [z, y, -x]) }
  // its white headlights at the front (+x), its red tail lights at the back
  const at = role => { const p = S.filter(s => s.role === role).flatMap(s => s.v); return p.length ? mid(box3(p)) : null }
  const h = at('head'), t = at('tail')
  if (h && t ? h[0] < t[0] : h ? h[0] < mid(all())[0] : false) turn(([x, y, z]) => [-x, y, -z])
  // its length, on the ground, centred
  const b = all(), k = length ? length / (b.hi[0] - b.lo[0]) : 1, c = mid(b)
  turn(([x, y, z]) => [(x - c[0]) * k, (y - b.lo[1]) * k, (z - c[2]) * k])
  // lamps only at the ends: a white or red piece away from them (a hubcap, a white trim) is the body's
  // (each group's own ends: a truck's and its trailer's)
  const ends = {}
  for (const g of new Set(S.map(s => s.group))) ends[g] = box3(S.filter(s => s.group === g).flatMap(s => s.v))
  { S = S.map(s => { const { lo, hi } = ends[s.group], end = (hi[0] - lo[0]) * .1, x = mid(box3(s.v))[0]
      const off = ['head', 'drl', 'fog'].includes(s.role) ? x < hi[0] - end : s.role === 'tail' ? x > lo[0] + end : false
      return off ? { ...s, role: 'body' } : s }) }
  // the orange lamps' groups: one with a lamp at an end of the vehicle is its indicators (each side's turn signals, the
  // side repeaters with them: ind), one without is its side markers
  const indSrc = new Set(S.filter(s => s.role === 'blink').filter(s => {
    const { lo, hi } = ends[s.group], end = (hi[0] - lo[0]) * .1, x = mid(box3(s.v))[0]
    return x > hi[0] - end || x < lo[0] + end
  }).map(s => s.src))
  S = S.map(s => s.role === 'blink' ? { ...s, ind: indSrc.has(s.src) } : s)
  // (named by what they are, front to back within each, short so the asset editor's list shows them: head1, tail2, body3)
  const PRE = { hinge: 'hinge', paint: 'paint', paint2: 'roof', body: 'body', head: 'head', drl: 'drl', fog: 'fog', sign: 'sign', tail: 'tail', blink: 'blink' }, n = {}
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
${sub(p => p.role === 'blink' && !p.ind, 'markers', 'the side markers: orange groups with no lamp at an end')}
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

// A truck and its trailer, drawn as two files that couple where their green cylinders (#00FF00) meet: placed as one
// vehicle (one scale, one direction; length the two coupled), the trailer moved so its cylinder is on the truck's.
// { truck, trailer } parts (without the cylinders), hinge: the cylinders' centre, axle: x of the middle of the trailer's
// wheels (where it runs on the road: the middle of its parts that stand on the ground, behind the hinge)
export function placePair(truck, trailer, opts) {
  const ctr = S => { const p = S.filter(s => roleOf(s.color) === 'hinge').flatMap(s => s.v); return p.length ? mid(box3(p)) : null }
  const a = ctr(truck), b = ctr(trailer)
  if (!a || !b) throw new Error('each file needs its green (#00FF00) cylinder where they couple')
  const d = a.map((v, k) => v - b[k])
  const all = [...truck.map(s => ({ ...s, group: 'truck' })), ...trailer.map(s => ({ ...s, group: 'trailer', v: s.v.map(p => p.map((v, k) => v + d[k])) }))]
  const P = placeShapes(all, opts), hp = P.filter(p => p.role === 'hinge'), hv = hp.flatMap(p => p.v.map(v => v.map((w, k) => w + p.at[k])))
  const hinge = mid(box3(hv)).map(r3)
  const rest = P.filter(p => p.role !== 'hinge'), lo = q => Math.min(...q.v.map(v => v[1] + q.at[1]))
  const ground = rest.filter(p => p.group === 'trailer' && lo(p) < .02 && p.at[0] < hinge[0])
  const gb = box3(ground.flatMap(p => p.v.map(v => v.map((w, k) => w + p.at[k]))))
  // the truck's axles: the middles of its frontmost and rearmost wheels (the pieces of its parts that stand on the ground:
  // one part may hold several wheels)
  const wheels = rest.filter(p => p.group === 'truck' && lo(p) < .02)
    .flatMap(p => pieces({ v: p.v.map(v => v.map((w, k) => w + p.at[k])), f: p.f }))
    .filter(q => Math.min(...q.v.map(v => v[1])) < .02).map(q => mid(box3(q.v))[0])
  return { truck: rest.filter(p => p.group === 'truck'), trailer: rest.filter(p => p.group === 'trailer'), hinge, axle: r3((gb.lo[0] + gb.hi[0]) / 2),
    axles: wheels.length ? [r3(Math.max(...wheels)), r3(Math.min(...wheels))] : null }
}

// the command line
if (import.meta.main) {
  const a = process.argv.slice(2), opt = k => { const i = a.indexOf(`--${k}`); return i >= 0 ? a[i + 1] : null }
  const files = a.filter((t, i) => !t.startsWith('--') && !a[i - 1]?.startsWith('--'))
  const name = opt('name'), length = +opt('length') || null
  if (!files[0] || !name) { console.error('usage: bun scripts/model-import.js <tinker.obj> [obj.mtl] --name <name> --length <game units> [--tint RRGGBB] [--tint2 RRGGBB] [--trailer <trailer.obj> [trailer.mtl]]'); process.exit(1) }
  const hexOpt = k => opt(k) ? parseInt(opt(k).replace(/^#|^0x/, ''), 16) : null
  const read = (o, m) => parseObj(readFileSync(o, 'utf8'), m ? readFileSync(m, 'utf8') : '')
  const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'vehicles')
  const out = (parts, name, extra) => {
    writeFileSync(join(dir, `${name}.js`), modelSource(parts, { name, extra }))
    writeFileSync(join(dir, `${name}.shapes.js`), shapesSource(parts, { name }))
    report(parts, name)
  }
  const opts = { length, tint: hexOpt('tint'), tint2: hexOpt('tint2') }
  // --trailer <obj> [mtl]: a truck and its trailer, coupled at their green cylinders: <name>.js and <name>-trailer.js
  const ti = a.indexOf('--trailer')
  if (ti >= 0) {
    const tf = a.slice(ti + 1).filter(t => !t.startsWith('--')).slice(0, 2).filter(t => /\.(obj|mtl)$/i.test(t))
    const truckFiles = files.filter(f => !tf.includes(f))
    const R = placePair(read(...truckFiles), read(...tf), opts)
    out(R.truck, name, `\n// where the trailer is hinged (the green cylinders' centre), and where its wheels run (x; the middle of them)\nexport const HINGE = [${R.hinge.map(num).join(', ')}]\nexport const TRAILER_AXLE = ${num(R.axle)}\n// the truck's own axles (x): front, rear\nexport const AXLES = [${(R.axles ?? [0, 0]).map(num).join(', ')}]\n`)
    out(R.trailer, `${name}-trailer`, `\n// (drawn in the truck's frame: ${name}.js's HINGE is where it turns)\n`)
  } else out(placeShapes(read(...files), opts), name)
}
function report(parts, name) {
  const count = r => parts.filter(p => p.role === r).length
  console.log(`${name}: ${parts.length} shapes (paint ${count('paint')}, second paint ${count('paint2')}, body ${count('body')}, headlights ${count('head')}, running lights ${count('drl')}, fog lights ${count('fog')}, signs ${count('sign')}, tail lights ${count('tail')}, indicators ${count('blink')}) -> src/assets/vehicles/${name}.js, ${name}.shapes.js`)
}
