// The asset editor's static build (vite.editor.config.js): each part(…) call tagged with where it is written
// (src/editor/sites.js tagPartCalls), so the editor finds and edits the call there as it does from the dev server's stack.
import { describe, expect, test } from 'bun:test'
import { readFileSync, readdirSync } from 'node:fs'
import { tagPartCalls, importsPart } from '../src/editor/sites.js'
import { partInfo, editPart } from '../src/editor/source.js'

const tags = out => [...out.matchAll(/\.at\("([^"]+):(\d+):(\d+)"\)/g)].map(m => ({ file: m[1], line: +m[2], col: +m[3] }))

describe('tagging part calls', () => {
  const code = [
    "import { part, box } from '../../world/kit.js'",
    '// part(box(1, 1, 1), 0xff0000) in a comment',
    "const s = 'part(no)'",
    'export const a = () => merge([part(box(1, 2, 3), 0x112233, { x: 1 }),',
    '  part (box(2, 2, 2), 0x445566)])',
    'const o = { part: 1 }, b = o.part, c = thing.part(1)',
  ].join('\n')
  test('each call of part, where it is written; not in comments or strings, nor a method or property of that name', () => {
    const out = tagPartCalls(code, 'src/x.js')
    expect(tags(out)).toEqual([{ file: 'src/x.js', line: 4, col: 31 }, { file: 'src/x.js', line: 5, col: 3 }])
    // (the rest as it was)
    expect(out.replace(/\.at\("[^"]+"\)/g, '')).toBe(code)
  })
  test('a module that does not import part from kit.js is left alone', () => {
    expect(importsPart('const part = 1')).toBe(false)
    expect(tagPartCalls('function part(a) { return a }\npart(1)', 'src/y.js')).toBeNull()
  })
  test("every vehicle file's tags name a part call there, which the editor reads and edits", () => {
    const dir = 'src/assets/vehicles/'
    let n = 0
    for (const f of readdirSync(dir).filter(f => f.endsWith('.js') && !f.endsWith('.shapes.js'))) {
      const src = readFileSync(dir + f, 'utf8'), out = tagPartCalls(src, dir + f)
      if (!out) continue
      for (const t of tags(out)) {
        const info = partInfo(src, t.line, t.col, t.file)
        expect(info.name).toBe('part')
        n++
      }
    }
    expect(n).toBeGreaterThan(100)
  })
  test('an edit made from a tag changes that call only', () => {
    const src = "import { part, box } from './kit.js'\nconst a = part(box(1, 1, 1), 0x112233, { x: 1 })\nconst b = part(box(1, 1, 1), 0x445566)\n"
    const [t] = tags(tagPartCalls(src, 'src/z.js'))
    const out = editPart(src, t.line, t.col, { move: [.5, 0, 0], color: 0xff0000 })
    expect(out).toBe("import { part, box } from './kit.js'\nconst a = part(box(1, 1, 1), 0xff0000, { x: 1.5 })\nconst b = part(box(1, 1, 1), 0x445566)\n")
  })
})
