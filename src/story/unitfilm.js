// The film about how a refinery works (side.js REELS.raffinering, cinematics/raffinering/): it plays once in a game, as the player
// has come over the skybridge and down among the distillation unit's furnace and column. A film that is missing, or doesn't come, is
// passed without a word and counts as seen. nasteworld.js says when. No DOM, no three.js (tests/films.test.js).
import { hill, lift } from '../world/oil/oilground.js'
import { NEAR, PATIENCE, STAY, atFilm } from './side.js'

// where it plays, in the refinery's metres: before the furnace, where the last flight round the column ends (y: over the ground there)
export const UNIT_AT = { x: 263.5, z: -36.5, y: 0, r: 3.5 }

// K: kept.side; films: films.js's; seen(): it is over, or passed
export function createUnitFilm(K, films, seen = () => {}, at = UNIT_AT) {
  const spot = { ...at, y: at.y + lift(at.x, at.z) + hill(at.x, at.z) }
  let asked = false, there = 0, waited = 0, playing = false
  function over() { playing = false; K.reels.raffinering = true; seen() }
  return {
    get playing() { return playing },
    // me: the feet. may: the player has been over the bridge; free: on foot, and nothing else has their hands or ears; air: in the middle of a jump
    step(dt, me, { may = true, free = true, air = false } = {}) {
      if (playing || K.reels.raffinering || !may) return
      if (!asked && Math.hypot(me.x - spot.x, me.z - spot.z) < NEAR) { asked = true; films.state('raffinering') }
      if (!free || !atFilm(spot, me)) { there = waited = 0; return }
      if ((there += dt) < STAY || air) return
      const state = films.state('raffinering')
      if (state === 'hamtas' && (waited += dt) < PATIENCE) return
      if (state !== 'finns') { films.drop(); return over() }
      playing = true
      Promise.resolve().then(() => films.play('raffinering')).catch(() => {}).then(over)
    },
  }
}
