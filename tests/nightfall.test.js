// The film of nightfall on the screen (src/story/nightfall.js): the refinery is loaded behind it, and it gives way to it however
// it ends. When it plays is drive.js's (tests/story.test.js)
import { describe, expect, test } from 'bun:test'
import { FILE, createNightfall } from '../src/story/nightfall.js'
import { playIntro } from '../src/story/intro.js'

const tick = () => new Promise(r => setTimeout(r, 0))
class El extends EventTarget {
  constructor() { super(); this.kids = []; this.currentTime = 0 }
  append(...k) { this.kids.push(...k) } setAttribute() {} animate() {} play() { return Promise.resolve() } pause() {}
}
function rig() {
  const made = [], log = [], page = new EventTarget(), body = new El(), doc = { createElement: t => { const e = new El(); if (t === 'video') made.push(e); return e }, body, activeElement: null }
  const N = createNightfall({ volume: () => .4, leave: () => log.push('in'), over: esc => log.push(esc ? 'over esc' : 'over'), doc, base: '/', off: async box => { body.kids = body.kids.filter(k => k !== box); log.push('lifted') }, show: (box, _file, volume) => playIntro(box.kids[0], { page, volume, after: () => 0, stop() {} }) })
  return { N, made, log, page, body }
}

describe('the film of nightfall', () => {
  test('the refinery is loaded from its first picture, and it is over before it is lifted off', async () => {
    for (const [end, last] of [[r => r.made[0].dispatchEvent(new Event('ended')), 'over'], [r => r.made[0].dispatchEvent(new Event('error')), 'over'], [r => r.page.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' })), 'over esc']]) {
      const r = rig(); r.N.ready(); expect(r.made[0].src).toBe('/' + FILE); expect(r.N.on).toBe(false)
      r.N.fade(); expect([r.N.on, r.body.kids.length, r.log]).toEqual([true, 1, []])
      const over = r.N.play(); expect(r.log).toEqual(['in']); await tick()
      // (the map is left meanwhile: the film stays)
      r.N.drop(); expect([r.N.on, r.log]).toEqual([true, ['in']])
      end(r); await over; expect([r.N.on, r.log, r.body.kids.length, r.made.length]).toEqual([false, ['in', last, 'lifted'], 0, 1])
    }
  })
  test('nothing plays that was not faded to', async () => { const { N, log } = rig(); await N.play(); expect(log).toEqual([]) })
})
