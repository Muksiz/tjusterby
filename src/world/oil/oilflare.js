// The red button in Sköldvik's control room (oilcontrolrooms.js) and what it does to the flares: every press lets more gas out,
// so that they burn higher and hotter, the less the nearer they are to the most they can take. Left alone they settle down
// again. oilworld.js makes the light, the flames (assets/oil/glows.js) and the sound of it. No DOM, no three.js.

// how far above a usual fire they can be driven: 1 is about what a single press gives, and MOST is never passed
export const MOST = 3
const SHARE = .3, HOLD = 3.5 // (the part of what is left that a press adds; seconds before the gas is turned down again)

export function createFlare() {
  let aim = 0, hold = 0, k = 0
  return {
    // how hard they burn now, 0 (as usual) to MOST, and the same as a factor on the fire
    get k() { return k }, get force() { return 1 + k * 1.5 },
    press() { aim += (MOST - aim) * SHARE; hold = HOLD },
    step(dt) {
      hold -= dt; if (hold < 0) aim = Math.max(0, aim - dt * (.12 + aim * .22))
      // (up quickly, down slowly: the fire lags behind the gas)
      k += (aim - k) * Math.min(1, dt * (aim > k ? 2.5 : .8))
    },
  }
}
