// One film (side.js REELS) that plays by itself in the middle of a level, the one about the cult: fetched in good time, shown when its moment comes,
// and passed without a word where it is missing or doesn't come. When its moment is, is said by whoever has it
// (cult.js by way of nasteworld.js). No DOM, no three.js (tests/films.test.js).
import { PATIENCE } from './side.js'

// films: films.js's, or null; n: its name; over(shown): when it is over, or passed
export function createReel(films, n, over = () => {}) {
  let asked = false, waits = -1, playing = false
  const end = shown => { waits = -1; playing = asked = false; over(shown) }
  return {
    // its moment has come, and it isn't over yet; and it is on the screen
    get busy() { return waits >= 0 || playing }, get playing() { return playing },
    // d: how far off its place the player is, soon: how near it is fetched. Let go of when they have gone far off again
    near(d, soon) { if (!films || playing) return; if (!asked && d < soon) { asked = true; films.state(n) } else if (asked && d > soon * 2.5) { asked = false; films.drop() } },
    start() { if (waits < 0 && !playing) waits = 0 },
    step(dt) {
      if (waits < 0 || playing) return
      const state = films ? films.state(n) : 'saknas'
      if (state === 'hamtas' && (waits += dt) < PATIENCE) return
      if (state !== 'finns') { films?.drop(); return end(false) }
      playing = true
      Promise.resolve().then(() => films.play(n)).then(() => end(true), () => end(false))
    },
  }
}
