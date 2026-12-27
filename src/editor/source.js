// The asset editor's edits to the models' source (editor.html; the dev server writes them, vite.config.js): a part is a
// call part(geometry, colour, { x, y, z, rx, ry, rz, sx, sy, sz }) in src (world/kit.js), found by where the call
// starts (line and column, 1-based, as a stack trace gives them). No DOM here, so it can be tested.

// the offset in src of (line, col), 1-based
export function indexOf(src, line, col) {
  let i = 0
  for (let l = 1; l < line; l++) {
    i = src.indexOf('\n', i)
    if (i < 0) throw new Error(`no line ${line}`)
    i++
  }
  return i + col - 1
}

// from just after an opening bracket at open, the offset of its closing one, skipping strings and comments
function closeOf(src, open) {
  const pairs = { '(': ')', '[': ']', '{': '}' }, stack = [pairs[src[open]]]
  for (let i = open + 1; i < src.length; i++) {
    const c = src[i]
    if (c === '"' || c === "'" || c === '`') { i = skipString(src, i); continue }
    if (c === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); if (i < 0) break; continue }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2) + 1; if (!i) break; continue }
    if (pairs[c]) stack.push(pairs[c])
    else if (c === ')' || c === ']' || c === '}') {
      if (stack.pop() !== c) throw new Error('unbalanced brackets')
      if (!stack.length) return i
    }
  }
  throw new Error('no closing bracket')
}
function skipString(src, i) {
  const q = src[i]
  for (i++; i < src.length; i++) {
    if (src[i] === '\\') { i++; continue }
    if (src[i] === q) return i
  }
  return i
}
// the pieces of a bracketed list from open to close (exclusive), split at its top-level commas: [{ s, e }] (trimmed)
function split(src, open, close) {
  const out = []
  let s = open + 1
  for (let i = open + 1; i <= close; i++) {
    const c = src[i]
    if (c === '"' || c === "'" || c === '`') { i = skipString(src, i); continue }
    if (c === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); continue }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2) + 1; continue }
    if (c === '(' || c === '[' || c === '{') { i = closeOf(src, i); continue }
    if (c === ',' || i === close) {
      let a = s, b = i
      while (a < b && /\s/.test(src[a])) a++
      while (b > a && /\s/.test(src[b - 1])) b--
      if (b > a) out.push({ s: a, e: b })
      s = i + 1
    }
  }
  return out
}

// the call at offset at (its name first: part, or another): { name, open, close, args: [{ s, e }] }
export function findCall(src, at) {
  const m = /^[A-Za-z_$][\w$]*/.exec(src.slice(at))
  if (!m) throw new Error('no call here')
  let open = at + m[0].length
  while (/\s/.test(src[open])) open++
  if (src[open] !== '(') throw new Error(`${m[0]} is not called here`)
  const close = closeOf(src, open)
  return { name: m[0], open, close, args: split(src, open, close) }
}

// an object literal's entries: [{ key, s, e (the whole entry), vs, ve (its value; shorthand: the key) }], or null when
// the text from s to e is not a plain object literal
export function entries(src, s, e) {
  if (src[s] !== '{' || src[e - 1] !== '}') return null
  const out = []
  for (const p of split(src, s, e - 1)) {
    const m = /^([A-Za-z_$][\w$]*)\s*(:\s*)?/.exec(src.slice(p.s, p.e))
    if (!m) return null
    out.push({ key: m[1], s: p.s, e: p.e, vs: m[2] ? p.s + m[0].length : p.s, ve: p.e, short: !m[2] })
  }
  return out
}

// a number as the source writes them: at most 3 decimals, no leading zero (.5, -.25)
export const fmt = v => {
  const t = String(Number((+v).toFixed(3)))
  return t.replace(/^(-?)0\./, '$1.')
}
const NUM = /^-?(\d+\.?\d*|\.\d+)$/
const HEX = /^0x[0-9a-f]+$/i
// a value moved by d (key + d, a literal added up), or scaled by k
// (a plain name needs no brackets round it: x + 1, but (sd * 1.325) + .2)
const NAME = /^[A-Za-z_$][\w$.]*$/
const wrap = t => NAME.test(t) ? t : `(${t})`
const shift = (text, d) => {
  if (NUM.test(text)) return fmt(+text + d)
  const m = /^\((.*)\) ([+-]) (\d*\.?\d+)$/.exec(text) ?? /^([A-Za-z_$][\w$.]*) ([+-]) (\d*\.?\d+)$/.exec(text)
  if (m) { const t = (m[2] === '+' ? +m[3] : -m[3]) + d; return Math.abs(t) < 1e-9 ? m[1] : `${wrap(m[1])} ${t < 0 ? '-' : '+'} ${fmt(Math.abs(t))}` }
  return `${wrap(text)} ${d < 0 ? '-' : '+'} ${fmt(Math.abs(d))}`
}
const scale = (text, k) => {
  if (NUM.test(text)) return fmt(+text * k)
  const m = /^\((.*)\) \* (\d*\.?\d+)$/.exec(text) ?? /^([A-Za-z_$][\w$.]*) \* (\d*\.?\d+)$/.exec(text)
  if (m) { const t = +m[2] * k; return Math.abs(t - 1) < 1e-9 ? m[1] : `${wrap(m[1])} * ${fmt(t)}` }
  return `${wrap(text)} * ${fmt(k)}`
}

// A part's short name for the editor's lists: its geometry and that geometry's first sizes, as written
// ('box 6×2.6×2.7', 'cylinder 1.2×1.2×6.6', 'cone 1.6×1.1×7'), or the name it is made from (a shared geometry: 'hoseGeo')
const GEO_NAME = t => t.replace(/^new\s+/, '').replace(/^THREE\./, '').replace(/Geometry$/, '').replace(/^[A-Z]/, c => c.toLowerCase())
export function shortGeo(text) {
  const t = text.trim(), m = /^(?:new\s+)?([A-Za-z_$][\w$.]*)\s*\(/.exec(t)
  if (!m) return t.length > 24 ? t.slice(0, 23) + '…' : t
  const name = GEO_NAME(m[1])
  let args = []
  try { const last = m[1].split('.').at(-1), call = findCall(t, t.indexOf(last + '(') >= 0 ? t.indexOf(last + '(') : t.indexOf(last)); args = call.args.map(a => t.slice(a.s, a.e)) } catch { /* not a plain call */ }
  const nums = args.slice(0, 3).map(a => NUM.test(a) ? fmt(+a) : a.length > 8 ? '…' : a)
  return nums.length ? `${name} ${nums.join('×')}` : name
}
// 'dumpTruck:29 · box 6×2.6×2.7': the file's name, the line and the geometry (text: the part call as written)
export function partLabel(file, line, text) {
  const f = file.split('/').at(-1).replace(/\.js$/, '')
  let geo = ''
  try { const call = findCall(text, 0); geo = call.args[0] ? shortGeo(text.slice(call.args[0].s, call.args[0].e)) : '' } catch { geo = '' }
  return `${f}:${line}${geo ? ` · ${geo}` : ''}`
}

// what can be edited on the part at (line, col): { name, color: its colour if it is written as a number (else null),
// opts: whether its placing is an object literal (or missing), text: the call as written, label: its short name,
// values: its placing as written, { x, y, z, sx, sy, sz }: a number, or the text where it is worked out (sd * 1.325),
// the default where it is not written }
export function partInfo(src, line, col, file = '') {
  const at = indexOf(src, line, col), call = findCall(src, at)
  const c = call.args[1], o = call.args[2]
  const ct = c ? src.slice(c.s, c.e) : ''
  const text = src.slice(at, call.close + 1), es = o ? entries(src, o.s, o.e) : []
  const values = { x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1 }
  for (const en of es ?? []) if (en.key in values) { const v = en.short ? en.key : src.slice(en.vs, en.ve); values[en.key] = NUM.test(v) ? +v : v }
  return { name: call.name, color: HEX.test(ct) || /^\d+$/.test(ct) ? Number(ct) : null, opts: !o || !!es, text, label: partLabel(file, line, text), values: es ? values : null }
}

// the source with the part at (line, col) edited: move [dx, dy, dz] (added to x, y, z), scale [kx, ky, kz] (sx, sy, sz
// multiplied), color (a number: written as 0x…). Throws if what it would change is not written as it can edit
export function editPart(src, line, col, { move = [0, 0, 0], scale: sc = [1, 1, 1], color = null } = {}) {
  const call = findCall(src, indexOf(src, line, col))
  if (call.args.length < 2) throw new Error(`${call.name}(…) has no colour: not a part`)
  const edits = [] // [s, e, text], applied from the end
  if (color != null) {
    const c = call.args[1], ct = src.slice(c.s, c.e)
    if (!HEX.test(ct) && !/^\d+$/.test(ct)) throw new Error(`its colour is ${ct}, not a number: change it where that is set`)
    edits.push([c.s, c.e, '0x' + (color >>> 0).toString(16).padStart(6, '0')])
  }
  const want = {}
  ;['x', 'y', 'z'].forEach((k, i) => { if (move[i]) want[k] = t => shift(t, move[i]) })
  ;['sx', 'sy', 'sz'].forEach((k, i) => { if (sc[i] !== 1) want[k] = t => scale(t, sc[i]) })
  const base = { x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1 }
  if (Object.keys(want).length) {
    const o = call.args[2]
    if (!o) {
      const text = Object.entries(want).map(([k, f]) => `${k}: ${f(fmt(base[k]))}`).join(', ')
      edits.push([call.args[1].e, call.args[1].e, `, { ${text} }`])
    } else {
      const es = entries(src, o.s, o.e)
      if (!es) throw new Error(`its placing is ${src.slice(o.s, o.e)}, not { x, y, z, … }: change it where that is set`)
      const added = []
      for (const [k, f] of Object.entries(want)) {
        const en = es.find(q => q.key === k)
        if (!en) added.push(`${k}: ${f(fmt(base[k]))}`)
        else if (en.short) edits.push([en.s, en.e, `${k}: ${f(k)}`])
        else edits.push([en.vs, en.ve, f(src.slice(en.vs, en.ve))])
      }
      if (added.length) {
        // (after the last entry, or into an empty {})
        const last = es.at(-1)
        edits.push(last ? [last.e, last.e, `, ${added.join(', ')}`] : [o.s, o.e, `{ ${added.join(', ')} }`])
      }
    }
  }
  edits.sort((a, b) => b[0] - a[0])
  let out = src
  for (const [s, e, t] of edits) out = out.slice(0, s) + t + out.slice(e)
  return out
}
