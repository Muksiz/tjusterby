// The refinery's films on the screen (src/story/films.js): fetched one at a time, found missing before anything is seen of
// them, and the world put right again however one ends. What decides which and when is tested with each (tipster, bensa, controlkeys)
import { describe, expect, test } from 'bun:test'
import { PATIENCE, REELS, freshSide, restoreSide } from '../src/story/side.js'
import { LAMPS, NEAR, createStoreFilm } from '../src/story/storefilm.js'
import { STAY, createUnitFilm } from '../src/story/unitfilm.js'
import { FILM_AT, PRODUCTS } from '../src/world/oil/oilcrude.js'
import { createFilms } from '../src/story/films.js'
import { playIntro } from '../src/story/intro.js'

const tick = () => new Promise(r => setTimeout(r, 0))
class El extends EventTarget {
  constructor(tag) { super(); this.tag = tag; this.kids = []; this.currentTime = 0; this.loads = 0 }
  append(...k) { for (const e of k) { this.kids.push(e); e.parent = this } } remove() { if (this.parent) this.parent.kids = this.parent.kids.filter(k => k !== this); this.parent = null }
  setAttribute(k, v) { this[k] = v } removeAttribute(k) { delete this[k] } load() { this.loads++ } play() { this.paused = false; return Promise.resolve() } pause() { this.paused = true }
}
function rig() {
  const made = [], log = [], page = new EventTarget(), body = new El('body'), doc = { createElement: t => { const e = new El(t); if (t === 'video') made.push(e); return e }, body, activeElement: null }
  const F = createFilms({ volume: () => .4, stop: () => log.push('still'), go: esc => log.push(esc ? 'vidare esc' : 'vidare'), doc, base: '/', off: () => Promise.resolve(), show: (box, file, volume) => { log.push(file); return playIntro(box.kids[0], { page, volume, after: () => 0, stop() {} }) } })
  return { F, made, log, page, body, says: (what, i = made.length - 1) => made[i].dispatchEvent(new Event(what)) }
}

describe('the films', () => {
  test('a missing one is known without anything on the screen or the world stopped', () => {
    const { F, made, log, body, says } = rig()
    expect(F.state('sakerhet')).toBe('hamtas'); expect(made[0].src).toBe('/' + REELS.sakerhet.file); says('error'); expect(F.state('sakerhet')).toBe('saknas')
    expect([made.length, log, body.kids, F.on]).toEqual([1, [], [], false])
  })
  test('never more than one is fetched, and the one let go of stops coming', () => {
    const { F, made } = rig(); F.state('sakerhet'); F.state('sakerhet'); F.state('bensa'); expect(made.length).toBe(2); expect([made[0].src, made[0].loads]).toEqual([undefined, 1]); expect(made[1].src).toContain(REELS.bensa.file)
    F.drop(); expect(made[1].src).toBeUndefined()
  })
  test('the world stands still while it plays, and goes on after its end, Esc or a video that breaks half way', async () => {
    for (const [how, end, last] of [['ended', r => r.says('ended'), 'vidare'], ['error', r => r.says('error'), 'vidare'], ['esc', r => r.page.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' })), 'vidare esc']]) {
      const r = rig(); r.F.state('under'); r.says('canplay'); expect(r.F.state('under')).toBe('finns')
      const over = r.F.play('under'); await tick(); expect([how, r.F.on, r.body.kids.length, r.log]).toEqual([how, true, 1, ['still', REELS.under.file]])
      r.F.drop(); expect(r.made[0].src).toBeDefined() // (not while it is seen)
      end(r); await over; await tick(); expect([how, r.F.on, r.body.kids.length, r.log.at(-1), r.made[0].src]).toEqual([how, false, 0, last, undefined])
    }
  })
  test('the book asks and is told: there, missing, or not known in time', async () => {
    const r = rig(), a = r.F.known('sakerhet', 1e3); r.says('error'); expect(await a).toBe('saknas')
    const b = r.F.known('bensa', 1e3); r.says('canplay'); expect(await b).toBe('finns'); expect(await r.F.known('under', 1)).toBe('hamtas')
  })
})

// as the doors of warehouse 5 slam (src/story/storefilm.js)
describe('the newsreel in warehouse 5', () => {
  function rig(there) {
    const log = [], dark = []; let end = null
    const F = createStoreFilm({ state(n) { if (log.at(-1) !== n) log.push(n); return there() }, play(n) { log.push(`visa ${n}`); return new Promise((yes, no) => { end = { yes, no } }) }, drop() { log.push('slapp') } }, { black: k => dark.push(k), lamp: () => log.push('lampa') })
    return { F, log, dark, go(secs) { for (let t = 0; t < secs - 1e-6; t += .05) F.step(.05) }, async over(how) { end[how](new Error('mitt i')); await tick() } }
  }
  test('is a film the game can show by its name, with a page in the book', () => { expect(REELS.enskeri.file).toBe('films/enskeri-newsreel.mp4'); expect(REELS.enskeri.leaf.text.length).toBeGreaterThan(0) })
  test('is fetched as the player comes near the doors, and not shown before they slam', () => {
    const r = rig(() => 'finns'); r.F.near(NEAR + 1); r.go(1); expect(r.log).toEqual([]); r.F.near(NEAR - 1); r.F.near(3); r.go(9); expect(r.log).toEqual(['enskeri']); expect(r.F.playing).toBe(false)
  })
  test('however it ends, it is dark after it, and the lamps come on a row at a time', async () => {
    for (const how of ['yes', 'no']) {
      const r = rig(() => 'finns'); r.F.slam(); r.go(1); await tick(); expect(r.F.playing).toBe(true); r.F.slam(); r.go(1); expect(r.log.filter(l => l === 'visa enskeri').length).toBe(1); expect(r.dark).toEqual([])
      await r.over(how); expect([r.F.playing, r.dark]).toEqual([false, [1]]); r.go(LAMPS.at(-1) + .1)
      expect(r.log.filter(l => l === 'lampa').length).toBe(LAMPS.length); expect(r.dark).toEqual([...r.dark].sort((a, b) => b - a)); expect(r.dark.at(-1)).toBe(0); r.go(9); expect(r.dark.length).toBe(LAMPS.length + 1)
    }
  })
  test('missing, or never here: nothing is seen or heard of it', () => {
    let r = rig(() => 'saknas'); r.F.slam(); r.go(1); expect([r.log, r.dark, r.F.playing]).toEqual([['enskeri', 'slapp'], [], false])
    r = rig(() => 'hamtas'); r.F.slam(); r.go(PATIENCE - .3); expect(r.log).not.toContain('slapp'); r.go(5); expect([r.log, r.dark, r.F.playing]).toEqual([['enskeri', 'slapp'], [], false])
  })
})

// by the distillation unit, over the skybridge (src/story/unitfilm.js)
describe('the film about how a refinery works', () => {
  const here = { x: FILM_AT.x, z: FILM_AT.z, y: FILM_AT.y }
  function rig(there = () => 'finns', K = freshSide()) {
    const log = []; let end = null, seen = 0
    const F = createUnitFilm(K, { state() { if (log.at(-1) !== 'hamta') log.push('hamta'); return there() }, play(n) { log.push(`visa ${n}`); return new Promise((yes, no) => { end = { yes, no } }) }, drop() { log.push('slapp') } }, () => seen++)
    return { F, K, log, get seen() { return seen }, stay(me, secs, how) { for (let t = 0; t < secs - 1e-6; t += .05) F.step(.05, me, how) }, async over(how) { end[how](new Error('mitt i')); await tick() } }
  }
  test('plays on the landing with the furnace below, once, however it ends', async () => {
    for (const how of ['yes', 'no']) {
      const r = rig(); r.stay({ ...here, x: here.x - 20 }, 2); expect(r.log).toEqual(['hamta']); r.stay(here, STAY + .1); await tick(); expect([r.F.playing, r.log.at(-1), r.seen]).toEqual([true, 'visa raffinering', 0])
      await r.over(how); expect([r.F.playing, r.seen, r.K.reels.raffinering]).toEqual([false, 1, true]); r.stay(here, 5); await tick(); expect(r.log.filter(l => l === 'visa raffinering').length).toBe(1)
      expect(restoreSide(JSON.parse(JSON.stringify(r.K))).reels).toEqual({ raffinering: true })
    }
  })
  test('not before the bridge, nor from the galleries above and below or the ground, at the wheel or in the air', async () => {
    for (const [me, how] of [[here, { may: false }], ...[0, ...PRODUCTS.filter(p => p.y !== FILM_AT.y).map(p => p.y)].map(y => [{ ...here, y }, {}]), [here, { free: false }], [here, { air: true }]]) { const r = rig(); r.stay(me, 3, how); await tick(); expect([r.F.playing, r.seen]).toEqual([false, 0]) }
  })
  test('missing, or never here: passed without a word, and counted as seen', () => {
    let r = rig(() => 'saknas'); r.stay(here, 1); expect([r.F.playing, r.seen, r.K.reels.raffinering]).toEqual([false, 1, true])
    r = rig(() => 'hamtas'); r.stay(here, PATIENCE - .3); expect(r.seen).toBe(0); r.stay(here, 1); expect([r.F.playing, r.seen]).toEqual([false, 1])
  })
  test('has a page in the red book, and a save from before it is whole', () => { expect(REELS.raffinering.leaf.text.length).toBeGreaterThan(0); const old = freshSide(); delete old.reels; expect(restoreSide(old).reels).toEqual({}) })
})
