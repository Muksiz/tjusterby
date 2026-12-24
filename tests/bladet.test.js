// Borgåbladet as it is read at home (src/tycoon/bladet.js): the numbers in the Tycoon save, and a number as a page
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { editions, issueName, paperPage } from '../src/tycoon/bladet.js'
import { fresh } from '../src/tycoon/game.js'
import { freshPaper, note, publish } from '../src/tycoon/paper.js'

const saved = S => JSON.parse(JSON.stringify(S)) // what the storage gives back

describe('Borgåbladet on the computer at home', () => {
  test('reads the numbers out of the Tycoon save, the newest first', () => {
    const S = Object.assign(fresh(), { paper: freshPaper() })
    publish(S, S.paper); note(S.paper, 'proj', 'p_press'); publish(S, S.paper, true); publish(S, S.paper)
    const list = editions(saved(S))
    expect(list.map(ed => ed.no)).toEqual(S.paper.list.map(ed => ed.no).reverse())
    expect(new Set(list.map(ed => ed.no)).size).toBe(3)
    expect(issueName(list[0])).toBe(`Nr ${list[0].no}`)
    expect(issueName(list[1])).toBe(`Extranummer, nr ${list[1].no}`)
  })
  test('has nothing before the first number, or in a save that is missing or broken', () => {
    for (const save of [null, {}, { paper: null }, { paper: { list: 'x' } }, { paper: { list: [null, {}] } }, saved({ paper: freshPaper() })]) expect(editions(save)).toEqual([])
  })
  test('a page has all of the number, and a button only when it is given one', () => {
    const S = Object.assign(fresh(), { paper: freshPaper() })
    note(S.paper, 'proj', 'p_press')
    const ed = saved(publish(S, S.paper, true)), html = paperPage(ed)
    for (const part of ['Extranummer', ed.head, ed.text, ed.poll, ed.letters[0].t, ed.quote.text, ed.quote.who, ed.ad.t, ed.weather]) expect(html).toContain(part)
    expect(html).not.toContain('undefined')
    expect(html).not.toContain('<button')
    expect(paperPage(ed, '<button>Stäng</button>')).toEndWith('<button>Stäng</button>')
    expect(paperPage({ ...ed, extra: false })).not.toContain('Extranummer')
  })
  test('is read at home only, and road building is not in the Tycoon panel', () => {
    const page = f => readFileSync(join(import.meta.dir, '..', f), 'utf8')
    expect(page('map.html')).not.toMatch(/id="v(paper|roads)"/)
    expect(page('map.html')).toContain('id="roadbox"')
    expect(page('index.html')).toContain('data-tab="bladet"')
    expect(page('src/tycoon/main.js')).toContain('openRoads()')
  })
})
