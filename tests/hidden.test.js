// Headless test for the `hidden` attribute in map.html and src/tycoon/style.css: run with `bun test`.
// A class rule that sets display (flex, grid…) beats the browser's own [hidden]{display:none}, so an element hidden in
// the markup would show anyway (the debug panel did, in normal play). Every element hidden there must stay hidden.
import { expect, test } from 'bun:test'
import { readFileSync } from 'fs'

const css = readFileSync(new URL('../src/tycoon/style.css', import.meta.url), 'utf8').replace(/\/\*[^]*?\*\//g, '')
const html = readFileSync(new URL('../map.html', import.meta.url), 'utf8')

// the display set by a top-level rule whose selector list holds exactly sel
const displays = sel => [...css.matchAll(/(?<=^|[}\n])\s*([^{}@]+)\{([^}]*)\}/g)]
  .filter(m => m[1].split(',').map(s => s.trim()).includes(sel)).map(m => m[2].match(/(^|;)\s*display\s*:\s*([^;!]+)/)?.[2].trim()).filter(Boolean)
const global = /(^|})\s*\[hidden\]\s*\{\s*display\s*:\s*none\s*!important/.test(css)

test('every element hidden in the markup stays hidden whatever its class sets', () => {
  const tags = [...html.matchAll(/<[a-z][^>]*\shidden(?=[\s>/])[^>]*>/g)].map(m => m[0])
  expect(tags.length).toBeGreaterThan(5)
  for (const t of tags) {
    const id = t.match(/\sid="([^"]+)"/)?.[1], cls = t.match(/\sclass="([^"]+)"/)?.[1]?.split(/\s+/) ?? []
    for (const sel of [...cls.map(c => '.' + c), ...(id ? ['#' + id] : [])]) {
      const shown = displays(sel).some(d => d !== 'none')
      if (shown) expect({ sel, hidden: global || displays(sel + '[hidden]').includes('none') }).toEqual({ sel, hidden: true })
    }
  }
})
