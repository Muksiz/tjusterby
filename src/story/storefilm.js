// The newsreel about Enskeri (side.js REELS.enskeri, cinematics/enskeri-newsreel/): it plays when the player has walked into warehouse 5 and
// its doors have slammed shut behind them, and then the lamps come on in there, a row at a time. A film that is missing, or
// doesn't come, is passed without a word: the player just stands there, shut in. nasteworld.js says when. No DOM, no
// three.js (tests/films.test.js).
import { PATIENCE } from './side.js'

// NEAR: how near the doors it is fetched (m); LAMPS: when each row of lamps comes on after the film (s)
export const NEAR = 60, LAMPS = [.5, .95, 1.35, 1.7]
// films: films.js's; on: { black(k): how dark it is, 0..1; lamp(): a row comes on }
export function createStoreFilm(films, on) {
  let asked = false, waits = -1, playing = false, lit = -1, t = 0
  return {
    get playing() { return playing },
    // d: how far from the doors the player is, while they still stand open or could be opened
    near(d) { if (!asked && d < NEAR) { asked = true; films.state('enskeri') } },
    slam() { if (waits < 0 && !playing) waits = 0 },
    step(dt) {
      if (lit >= 0) {
        t += dt
        while (lit < LAMPS.length && t >= LAMPS[lit]) { lit++; on.lamp(); on.black(1 - lit / LAMPS.length) }
        if (lit === LAMPS.length) lit = -1
        return
      }
      if (waits < 0 || playing) return
      const state = films.state('enskeri')
      if (state === 'hamtas' && (waits += dt) < PATIENCE) return
      waits = -1
      if (state !== 'finns') return films.drop()
      playing = true
      // (dark behind the film, so that nothing of the hall is seen as it goes)
      const dark = () => { playing = false; t = lit = 0; on.black(1) }
      Promise.resolve().then(() => films.play('enskeri')).catch(() => {}).then(dark)
    },
  }
}
