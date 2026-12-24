// The film the game starts with (src/story/intro.js, story.html): on every start, nothing on the screen but the film,
// over by itself or by Esc, its sound on as soon as the browser lets it, and never in the way of the game.
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import film from '../cinematics/drive745/film.js'
import { ONCE, STUCK, playIntro, skipOnce, wantsIntro } from '../src/story/intro.js'

const root = f => join(import.meta.dir, '..', f), read = f => readFileSync(root(f), 'utf8')
const tick = () => new Promise(r => setTimeout(r, 0))

// a page and a video that starts as the browser allows: 'sound', 'silent' (only without sound) or 'never'
function rig(allows = 'sound') {
  const page = new EventTarget(), video = new EventTarget(), clock = { t: 0, run: null, stopped: false }
  page.document = { hidden: false }
  Object.assign(video, { currentTime: 0, plays: 0, paused: true, play() { this.plays++; if (allows === 'never' || allows === 'silent' && !this.muted) return Promise.reject(new Error('NotAllowedError')); this.paused = false; return Promise.resolve() }, pause() { this.paused = true } })
  const film = playIntro(video, { page, volume: .4, now: () => clock.t, after: f => { clock.run = f; return 1 }, stop: () => { clock.stopped = true } })
  const key = k => { const e = Object.assign(new Event('keydown', { cancelable: true }), { key: k }); page.dispatchEvent(e); return e }
  const pass = (ms, plays = 0) => { for (let i = 0; i < ms; i += 500) { clock.t += 500; video.currentTime += plays; clock.run() } }
  return { page, video, film, clock, key, pass }
}

describe('the film at the start', () => {
  test('plays with sound where the browser lets it, at the volume set, to its end', async () => {
    const { video, film, clock } = rig()
    await tick()
    expect([video.muted, video.paused, video.volume, film.on]).toEqual([false, false, .4, true])
    video.dispatchEvent(new Event('ended'))
    expect(await film.over).toBe('end')
    expect([film.on, film.escAt, clock.stopped]).toEqual([false, 0, true])
  })
  test('silent where it must be, with sound from the first click or key, which does not end it', async () => {
    for (const wake of [r => r.key('a'), r => r.page.dispatchEvent(new Event('pointerdown'))]) {
      const r = rig('silent')
      await tick(); await tick()
      expect([r.video.muted, r.video.paused, r.film.on]).toEqual([true, false, true])
      wake(r)
      expect([r.video.muted, r.film.on]).toEqual([false, true])
    }
  })
  test('Esc ends it, and the game hears neither that nor any other key until it is over', async () => {
    const r = rig(), heard = []
    r.page.addEventListener('keydown', e => heard.push(e.key))
    r.key('e'); expect(heard).toEqual([])
    r.key('Escape')
    expect(await r.film.over).toBe('esc')
    expect(r.video.paused).toBe(true); expect(r.film.escAt).toBeGreaterThan(0); expect(heard).toEqual([])
    r.key('e'); expect(heard).toEqual(['e'])
  })
  test('the game goes on without it when it fails, may not play at all, or stands still', async () => {
    const broken = rig(); broken.video.dispatchEvent(new Event('error')); expect(await broken.film.over).toBe('failed')
    expect(await rig('never').film.over).toBe('failed')
    const slow = rig(); await tick()
    slow.pass(30e3, .5); expect(slow.film.on).toBe(true)
    slow.page.document.hidden = true; slow.pass(STUCK * 2); expect(slow.film.on).toBe(true)
    slow.page.document.hidden = false; slow.pass(STUCK + 1000); expect(await slow.film.over).toBe('failed')
  })
})

describe('when it plays', () => {
  const store = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) } }
  test('every start, but not as the page loads itself again for a setting, and only that once', () => {
    const s = store(), q = new URLSearchParams()
    for (let i = 0; i < 3; i++) expect(wantsIntro(q, false, s)).toBe(true)
    skipOnce(s); expect(s.getItem(ONCE)).toBe('1')
    expect(wantsIntro(q, false, s)).toBe(false); expect(wantsIntro(q, false, s)).toBe(true)
  })
  test('in developer mode too, but not on the way straight to a place (scripts/look.js)', () => {
    expect(wantsIntro(new URLSearchParams('dev'), true, store())).toBe(true)
    expect(wantsIntro(new URLSearchParams('dev&place=emsalo'), true, store())).toBe(false)
    expect(wantsIntro(new URLSearchParams('place=emsalo'), false, store())).toBe(true)
  })
  test('without storage it plays', () => { expect(wantsIntro(new URLSearchParams(), false, { getItem() { throw new Error('no') } })).toBe(true) })
})

describe('the pages', () => {
  test('the game\'s page has the film alone in front, with no button or word on it', () => {
    const box = read('story.html').match(/<div id="intro">(.*?)<\/div>/s)[1]
    expect(box).toMatch(/^<video [^>]*><\/video>$/); expect(box).not.toMatch(/controls|title=/)
    // (the film is rendered for production, not kept in git: named in the page it would stop the build)
    expect(box).not.toMatch(/src=/)
    expect(read('src/story/intro.js')).toContain(`'${film.ship.replace('public/', '')}'`)
    for (const f of ['story.html', 'intro.html']) expect(read(f)).not.toMatch(/Hoppa över|för ljud/)
  })
  test('the start page leads to it whatever it is asked, but not the map in its frame, nor to the tools', () => {
    const js = read('index.html').match(/<script>(if \(self === top[^<]*)<\/script>/)[1]
    const goes = (search, framed = false) => { let to = null; const w = {}; new Function('self', 'top', 'location', js)(w, framed ? {} : w, { search, hash: '', replace: u => { to = u } }); return to }
    // (there is one game: the old addresses of Tycoon by itself lead to it too)
    for (const q of ['', '?tycoon', '?story', '?story=ute', '?webgl', '?tycoon=dev']) expect(goes(q)).toBe('story.html' + q)
    for (const q of ['?dev', '?bench', '?nobudget', '?bench&webgl', '?webgl&dev']) expect(goes(q)).toBe(null)
    expect(goes('?story=ute&tod=.3', true)).toBe(null)
  })
})
