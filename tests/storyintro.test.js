// The film the game starts with (src/story/intro.js, index.html): on every start, nothing on the screen but the film,
// over by itself or by Esc, its sound on as soon as the browser lets it, and never in the way of the game.
import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import film from '../cinematics/game-intro/film.js'
import nightfall from '../cinematics/nightfall/film.js'
import { FILE } from '../src/story/nightfall.js'
import { ONCE, STUCK, playIntro, skipOnce, wantsIntro } from '../src/story/intro.js'

const root = f => join(import.meta.dir, '..', f), read = f => readFileSync(root(f), 'utf8')
const tick = () => new Promise(r => setTimeout(r, 0))

// a page and a video that starts as the browser allows: 'sound', 'silent' (only without sound) or 'never'
function rig(allows = 'sound', away = false, volume = .4) {
  const page = new EventTarget(), video = new EventTarget(), clock = { t: 0, run: null, stopped: false }
  const focus = { away, told: [], on(f) { this.told.push(f) }, go(to) { this.away = to; for (const f of this.told) f(to) } }
  Object.assign(video, { currentTime: 0, plays: 0, paused: true, play() { this.plays++; if (allows === 'never' || allows === 'silent' && !this.muted) return Promise.reject(new Error('NotAllowedError')); this.paused = false; return Promise.resolve() }, pause() { if (this.paused) return; this.paused = true; this.dispatchEvent(new Event('pause')) } })
  const said = []
  const film = playIntro(video, { page, volume, silent: on => { if (on !== (said.at(-1) ?? false)) said.push(on) }, focus, now: () => clock.t, after: f => { clock.run = f; return 1 }, stop: () => { clock.stopped = true } })
  const key = k => { const e = Object.assign(new Event('keydown', { cancelable: true }), { key: k }); page.dispatchEvent(e); return e }
  const pass = (ms, plays = 0) => { for (let i = 0; i < ms; i += 500) { clock.t += 500; video.currentTime += plays; clock.run() } }
  return { page, said, video, film, clock, focus, key, pass }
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
  test('it says that a click gives sound only while the browser keeps it silent', async () => {
    const loud = rig(); await tick(); await tick(); expect(loud.said).toEqual([])
    const r = rig('silent'); await tick(); await tick(); expect(r.said).toEqual([true])
    r.page.dispatchEvent(new Event('pointerdown')); expect(r.said).toEqual([true, false])
    // (a key that wasn't enough for the browser: silent again)
    r.video.pause(); await tick(); await tick(); expect(r.said).toEqual([true, false, true])
    r.key('Escape'); expect(r.said.at(-1)).toBe(false)
    // (the volume at nothing: a click would give none)
    const off = rig('silent', false, 0); await tick(); await tick(); expect(off.video.muted).toBe(true); expect(off.said).toEqual([])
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
    slow.focus.go(true); slow.pass(STUCK * 2); expect(slow.film.on).toBe(true)
    slow.focus.go(false); slow.pass(STUCK + 1000); expect(await slow.film.over).toBe('failed')
  })
  test('it waits while the player is in another window or tab, and goes on when they are back', async () => {
    const r = rig(); await tick()
    r.focus.go(true); expect([r.video.paused, r.film.on]).toEqual([true, true])
    r.pass(STUCK * 3); await tick(); expect([r.video.paused, r.film.on]).toEqual([true, true])
    r.focus.go(false); await tick(); expect([r.video.paused, r.video.muted, r.film.on]).toEqual([false, false, true])
    // (over, it is never started again)
    r.key('Escape'); const n = r.video.plays; r.focus.go(true); r.focus.go(false); expect(r.video.plays).toBe(n)
  })
  test('opened in the background it starts when the player comes', async () => {
    const r = rig('sound', true); await tick(); expect(r.video.plays).toBe(0)
    r.focus.go(false); await tick(); expect(r.video.paused).toBe(false)
  })
  test('the browser pausing it does not leave it standing: on again, silent if it must be', async () => {
    const r = rig('silent'); await tick(); await tick()
    // (the sound asked for by a key that isn't enough, Alt on the way to another window: Chrome pauses the film)
    r.key('Alt'); r.video.pause(); await tick(); await tick()
    expect([r.video.paused, r.video.muted, r.film.on]).toEqual([false, true, true])
  })
  test('left before it got going, it is not taken for a film that may not play', async () => {
    const r = rig(), play = r.video.play
    r.focus.go(true)
    r.video.play = () => Promise.reject(Object.assign(new Error('interrupted'), { name: 'AbortError' }))
    r.focus.go(false); await tick(); expect([r.film.on, r.video.muted]).toEqual([true, false])
    r.video.play = play; r.focus.go(true); r.focus.go(false); await tick(); expect(r.video.paused).toBe(false)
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
  test('the game\'s page has the film alone in front, with no button, and only the line about its sound, hidden until it is needed', () => {
    const box = read('index.html').match(/<div id="intro" class="cinema">(.*?)<\/div>/s)[1]
    expect(box).toMatch(/^<video [^>]*><\/video><p id="introsound" hidden>Klicka på videon för ljud<\/p>$/); expect(box).not.toMatch(/controls|title=/)
    // (the film is rendered for production, not kept in git: named in the page it would stop the build)
    expect(box).not.toMatch(/src=/)
    expect(read('src/story/intro.js')).toContain(`'${film.ship.replace('public/', '')}'`)
    expect(read('index.html')).not.toMatch(/Hoppa över/)
  })
  test('the film in which night falls is the one that is rendered for it, in the intro\'s format, by the same command', () => {
    expect(nightfall.ship).toBe('public/' + FILE); expect([nightfall.size, nightfall.fps]).toEqual([film.size, film.fps])
    for (const name of ['game-intro', 'nightfall']) expect(JSON.parse(read('package.json')).scripts.films).toContain(`--film ${name}`)
  })
  // (the scripts in the pages' heads that send one on: where they go for an address, or null)
  const goes = (page, start, search, framed = false) => {
    const js = read(page).match(new RegExp(`<script>(${start}[^<]*)</script>`))[1], w = {}
    let to = null; new Function('self', 'top', 'location', js)(w, framed ? {} : w, { search, replace: u => { to = u } }); return to
  }
  test('the map by itself leads to the game, but not in its frame, nor for the tools', () => {
    const map = (q, framed) => goes('map.html', 'if \\(self === top', q, framed)
    for (const q of ['', '?tycoon', '?story', '?story=ute', '?webgl', '?tycoon=dev']) expect(map(q)).toBe('./')
    for (const q of ['?dev', '?bench', '?nobudget', '?bench&webgl', '?webgl&dev']) expect(map(q)).toBe(null)
    expect(map('?story=ute&tod=.3', true)).toBe(null)
  })
  test('the game sends only developer mode\'s map tools on to the map\'s page', () => {
    const game = q => goes('index.html', 'if \\(/\\[\\?&\\]dev', q)
    for (const q of ['?dev&karta', '?dev&korsningar', '?dev&korsningar=K12']) expect(game(q)).toBe('map.html' + q)
    for (const q of ['', '?dev', '?dev&place=ute', '?karta', '?korsningar=K12', '?tycoon']) expect(game(q)).toBe(null)
  })
  test('there is no other way in: the game, its map and the asset editor are the only pages', () => {
    expect(readdirSync(new URL('..', import.meta.url)).filter(f => f.endsWith('.html')).sort()).toEqual(['editor.html', 'index.html', 'map.html'])
    expect(read('src/story/outing.js')).toContain('`map.html?')
  })
})
