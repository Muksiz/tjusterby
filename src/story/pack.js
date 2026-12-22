// The files scripts/storyview.js bakes for the story's page (public/story/*.bin): numbers in typed arrays and the rest as
// JSON, deflated together. No DOM, no three.js (tests/story.test.js).
//
// The bytes: the header's length (uint32), the header { meta, arrays: [[name, type, length, delta]] } as JSON, padding to 8,
// then each array, padded to 8. delta: each number is kept as its difference from the one before (heights deflate better so).
const TYPES = { u8: Uint8Array, i16: Int16Array, i32: Int32Array, f32: Float32Array }
const typeOf = a => Object.keys(TYPES).find(k => a instanceof TYPES[k])
const pad = n => (n + 7) & ~7

export function pack(meta, arrays) {
  const list = Object.entries(arrays).map(([name, a]) => {
    const type = typeOf(a), delta = type === 'i16'
    if (!type) throw new Error(`${name}: no typed array`)
    if (!delta) return [name, type, a, 0]
    const d = new Int16Array(a.length)
    for (let i = 0, was = 0; i < a.length; was = a[i++]) d[i] = a[i] - was
    return [name, type, d, 1]
  })
  const head = new TextEncoder().encode(JSON.stringify({ meta, arrays: list.map(([n, t, a, d]) => [n, t, a.length, d]) }))
  const at0 = pad(4 + head.length), out = new Uint8Array(at0 + list.reduce((s, [, , a]) => s + pad(a.byteLength), 0))
  new DataView(out.buffer).setUint32(0, head.length, true)
  out.set(head, 4)
  let at = at0
  for (const [, , a] of list) { out.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), at); at += pad(a.byteLength) }
  return out
}

// bytes (inflated) → { meta, arrays }
export function unpack(bytes) {
  const n = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true)
  const { meta, arrays: list } = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + n))), arrays = {}
  let at = pad(4 + n)
  for (const [name, type, length, delta] of list) {
    const T = TYPES[type], size = length * T.BYTES_PER_ELEMENT, a = new T(bytes.buffer.slice(bytes.byteOffset + at, bytes.byteOffset + at + size))
    if (delta) for (let i = 1; i < length; i++) a[i] += a[i - 1]
    arrays[name] = a
    at += pad(size)
  }
  return { meta, arrays }
}

export async function loadPack(url) {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${url}: ${r.status}`)
  return unpack(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()))
}

// a grid of numbers read between its points: { x0, z0, step, w, h }, k: what one step of a number is worth
export function gridAt({ x0, z0, step, w, h }, a, k = 1) {
  return (x, z) => {
    const u = Math.min(w - 1.001, Math.max(0, (x - x0) / step)), v = Math.min(h - 1.001, Math.max(0, (z - z0) / step))
    const i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, o = j * w + i
    return ((a[o] * (1 - p) + a[o + 1] * p) * (1 - q) + (a[o + w] * (1 - p) + a[o + w + 1] * p) * q) * k
  }
}
