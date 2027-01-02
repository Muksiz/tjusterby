// Borgåbladet as it is read at home (src/tycoon/bladet.js): the numbers in the Tycoon save, and a number as a page
import { describe, expect, test } from 'bun:test'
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
  test('a page has all of the number, and buttons only when it is given them', () => {
    const S = Object.assign(fresh(), { paper: freshPaper() })
    note(S.paper, 'proj', 'p_press'); note(S.paper, 'proj', 'p_turbo')
    const ed = saved(publish(S, S.paper, true)), html = paperPage(ed)
    for (const part of ['Extranummer', ed.head, ed.text, ed.items[0].h, ed.items[0].t, ed.letters[0].t, ed.letters[0].s]) expect(html).toContain(part)
    expect(html).not.toContain('undefined')
    expect(html).not.toContain('<button')
    const over = paperPage(ed, { close: '<button>Stäng</button>', nav: '<button>Nr 1</button>' })
    expect(over).toContain('<button>Stäng</button></div>'); expect(over).toEndWith('<button>Nr 1</button>')
    expect(paperPage({ ...ed, extra: false })).not.toContain('Extranummer')
  })
  test('a number without short news has no empty column', () => {
    const S = Object.assign(fresh(), { paper: freshPaper() })
    expect(paperPage({ ...publish(S, S.paper), items: [] })).not.toContain('<ul')
  })
  test('numbers saved before the paper lost its quote, ad and weather can still be read', () => {
    const old = { no: 3, extra: false, head: 'Ny höpress', text: 'Den väser.', items: [], poll: null, quote: { who: 'Pirjo', mood: 'sur', text: 'Nej.' }, ad: { h: 'Säljes', t: 'Ko.' }, letters: [{ t: 'Hej.', s: 'Bo' }, { t: 'Hå.', s: 'Li' }], weather: 'Blåsigt.' }
    const [ed] = editions({ paper: { list: [old] } })
    expect(paperPage(ed)).toContain('Ny höpress'); expect(paperPage(ed)).not.toContain('Blåsigt')
  })
})
