// Headless tests for the asset editor's source edits (src/editor/source.js): run with `bun test`.
import { describe, test, expect } from 'bun:test'
import { indexOf, findCall, entries, fmt, partInfo, editPart, shortGeo, partLabel } from '../src/editor/source.js'

const SRC = [
  "const a = merge([",
  "  part(box(2.6, 2.6, 2.6), 0x2a66b8, { x: 3.4, y: .9 }), part(box(.2, 1.1, 2.3), GLASS, { x: 4.72, y: 2.2 }),",
  "  ...[1, -1].map(sd => part(box(6.2, .3, .25), rim, { x: 3, y: 2.6, z: sd * 1.325 })),",
  "  part(box(9, .4, 1.8), 0x333333),",
  "  part(cone(1.6, 1.1, 7), 0x9a8566, { x, y: 3, sx: 1.6 }), // a heap, (with a comma) in a comment",
  "  part(box(1, 1, 1), 0xffffff, at),",
  "])",
].join('\n')
// (where each part( starts: line, column)
const at = (line, n = 0) => { const l = SRC.split('\n')[line - 1]; let c = -1; for (let i = 0; i <= n; i++) c = l.indexOf('part(', c + 1); return [line, c + 1] }

describe('asset editor: finding a part in the source', () => {
  test('a comment inside a call holds no arguments, and one never closed is an error', () => {
    const S = 'part(a, /* b, (c */ d, // e, f\n g)'
    expect(findCall(S, 0).args).toHaveLength(3); expect(() => findCall('part(a, /* b', 0)).toThrow()
  })
  test('a call and its arguments, brackets, strings and comments skipped', () => {
    const call = findCall(SRC, indexOf(SRC, ...at(2)))
    expect(call.name).toBe('part')
    expect(call.args.map(a => SRC.slice(a.s, a.e))).toEqual(['box(2.6, 2.6, 2.6)', '0x2a66b8', '{ x: 3.4, y: .9 }'])
    const o = call.args[2]
    expect(entries(SRC, o.s, o.e).map(e => [e.key, SRC.slice(e.vs, e.ve)])).toEqual([['x', '3.4'], ['y', '.9']])
  })
  test('what can be edited: a colour written as a number, placing written as { … }', () => {
    expect(partInfo(SRC, ...at(2))).toMatchObject({ name: 'part', color: 0x2a66b8, opts: true })
    expect(partInfo(SRC, ...at(2, 1))).toMatchObject({ color: null, opts: true })
    expect(partInfo(SRC, ...at(6))).toMatchObject({ color: 0xffffff, opts: false })
  })
  test('short names: the file, the line and the geometry with its sizes', () => {
    expect(shortGeo('box(6, 2.6, 2.7)')).toBe('box 6×2.6×2.7')
    expect(shortGeo('new THREE.CylinderGeometry(1.2, 1.2, 6.6, 16)')).toBe('cylinder 1.2×1.2×6.6')
    expect(shortGeo('cyl(.12, .12, 1.8, 6)')).toBe('cyl .12×.12×1.8')
    expect(shortGeo('hoseGeo')).toBe('hoseGeo')
    expect(shortGeo('box(w, h, .06)')).toBe('box w×h×.06')
    expect(partLabel('src/assets/vehicles/dumpTruck.js', 29, 'part(box(6, 2.6, 2.7), body, { x: 3 })')).toBe('dumpTruck:29 · box 6×2.6×2.7')
    expect(partInfo(SRC, ...at(2), 'src/a/b.js').label).toBe('b:2 · box 2.6×2.6×2.6')
  })
  test('its placing as written: numbers, worked-out values as text, defaults where missing', () => {
    expect(partInfo(SRC, ...at(2)).values).toEqual({ x: 3.4, y: .9, z: 0, sx: 1, sy: 1, sz: 1 })
    expect(partInfo(SRC, ...at(3)).values).toMatchObject({ x: 3, y: 2.6, z: 'sd * 1.325' })
    expect(partInfo(SRC, ...at(5)).values).toMatchObject({ x: 'x', y: 3, sx: 1.6 })
    expect(partInfo(SRC, ...at(6)).values).toBe(null)
  })
  test('numbers as the source writes them', () => {
    expect([fmt(.5), fmt(-.25), fmt(3.4000001), fmt(2), fmt(0)]).toEqual(['.5', '-.25', '3.4', '2', '0'])
  })
})

describe('asset editor: editing a part', () => {
  const line = (src, n) => src.split('\n')[n - 1]
  test('moving adds to the numbers there, and adds the ones missing', () => {
    const out = editPart(SRC, ...at(2), { move: [.5, 0, -1] })
    expect(line(out, 2)).toContain('part(box(2.6, 2.6, 2.6), 0x2a66b8, { x: 3.9, y: .9, z: -1 })')
    // (the rest of the file as it was)
    expect(out.split('\n').filter((l, i) => i !== 1)).toEqual(SRC.split('\n').filter((l, i) => i !== 1))
  })
  test('a worked-out value is moved as a whole, mirrored copies together', () => {
    const out = editPart(SRC, ...at(3), { move: [0, 0, .2] })
    expect(line(out, 3)).toContain('{ x: 3, y: 2.6, z: (sd * 1.325) + .2 }')
    // (moved again, the two additions become one; moved back, it is as it was)
    const again = editPart(out, ...at(3), { move: [0, 0, .3] })
    expect(line(again, 3)).toContain('z: (sd * 1.325) + .5')
    expect(line(editPart(again, ...at(3), { move: [0, 0, -.5] }), 3)).toBe(line(SRC, 3))
  })
  test('a part with no placing gets one; a shorthand key is spelled out', () => {
    expect(line(editPart(SRC, ...at(4), { move: [1, 0, 0], scale: [1, 2, 1] }), 4)).toBe('  part(box(9, .4, 1.8), 0x333333, { x: 1, sy: 2 }),')
    expect(line(editPart(SRC, ...at(5), { move: [1, 0, 0], scale: [1.5, 1, 1] }), 5)).toContain('{ x: x + 1, y: 3, sx: 2.4 }')
  })
  test('the colour, written as hex', () => {
    expect(line(editPart(SRC, ...at(2), { color: 0xff8000 }), 2)).toContain('0xff8000, { x: 3.4')
    expect(line(editPart(SRC, ...at(4), { color: 0x0000ff }), 4)).toContain('0x0000ff)')
  })
  test('what is not written as it can edit is refused, not guessed', () => {
    expect(() => editPart(SRC, ...at(2, 1), { color: 0xff0000 })).toThrow(/GLASS/)
    expect(() => editPart(SRC, ...at(6), { move: [1, 0, 0] })).toThrow(/at/)
    expect(() => editPart(SRC, 1, 1, { move: [1, 0, 0] })).toThrow()
  })
})
