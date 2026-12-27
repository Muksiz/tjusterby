// The first mission's films at their camcorders (docs/story-mode.md): E at one shows its film, in any order and as often as one
// likes, by night and by day; nothing in the mission waits for it. Where they stand is world/oil/oilcams.js. The one near by is fetched
// in good time, and one whose film is missing asks for nothing. Nightfall (nightfall.js) and the film about the cult (reel.js)
// have none: those two begin by themselves. No DOM, no three.js (tests/camcorders.test.js).
import { cams } from '../world/oil/oilcams.js'
import { PATIENCE } from './side.js'

const { hypot } = Math
// how near one its film is fetched, and how far off it is let go of again (m)
export const SOON = 25, GONE = 60

// films: films.js's, or null
export function createCamcorders(films) {
  let near = null, waits = -1, playing = false
  return {
    // the film on its way to the screen, or on it
    get busy() { return playing || waits >= 0 },
    // nothing to press E at: another's film, one that isn't there, or it has begun
    off: film => !films || playing || waits >= 0 || near !== film || films.state(film) === 'saknas',
    watch(film) { if (this.off(film)) return false; waits = 0; return true },
    // me: the player's feet; free: no other film is wanted just now
    step(dt, me, free = true) {
      if (!films || playing) return
      if (waits < 0) {
        if (!free) { near = null; return }
        let best = null, bd = Infinity
        for (const c of cams()) { const d = hypot(me.x - c.x, me.z - c.z); if (d < bd) { bd = d; best = c.film } }
        // (asking for one lets the last one go)
        if (bd < SOON) { near = best; films.state(near) } else if (near && bd > GONE) { near = null; films.drop() }
        return
      }
      const state = films.state(near)
      if (state === 'hamtas' && (waits += dt) < PATIENCE) return
      waits = -1
      if (state !== 'finns') return
      playing = true
      const over = () => { playing = false }
      Promise.resolve().then(() => films.play(near)).then(over, over)
    },
  }
}
