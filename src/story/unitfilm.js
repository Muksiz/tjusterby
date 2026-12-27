// The film about how a refinery works (side.js REELS.raffinering, cinematics/raffinering/): it plays once in a game, as the player
// comes down from the skybridge, on the landing with the furnace and the rest of the distillation unit laid out below. A film that is missing, or doesn't come, is
// passed without a word and counts as seen. nasteworld.js says when. No DOM, no three.js (tests/films.test.js).
import { FILM_AT } from '../world/oil/oilcrude.js'
import { NEAR, PATIENCE, STAY, atFilm } from './side.js'

// K: kept.side; films: films.js's; seen(): it is over, or passed
export function createUnitFilm(K, films, seen = () => {}) {
  let asked = false, there = 0, waited = 0, playing = false
  function over() { playing = false; K.reels.raffinering = true; seen() }
  return {
    get playing() { return playing },
    // me: the feet. may: the player has been over the bridge; free: on foot, and nothing else has their hands or ears; air: in the middle of a jump
    step(dt, me, { may = true, free = true, air = false } = {}) {
      if (playing || K.reels.raffinering || !may) return
      if (!asked && Math.hypot(me.x - FILM_AT.x, me.z - FILM_AT.z) < NEAR) { asked = true; films.state('raffinering') }
      if (!free || !atFilm(FILM_AT, me)) { there = waited = 0; return }
      if ((there += dt) < STAY || air) return
      const state = films.state('raffinering')
      if (state === 'hamtas' && (waited += dt) < PATIENCE) return
      if (state !== 'finns') { films.drop(); return over() }
      playing = true
      Promise.resolve().then(() => films.play('raffinering')).catch(() => {}).then(over)
    },
  }
}
