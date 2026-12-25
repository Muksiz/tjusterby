// The light breeze every flag in the game hangs in: the pennant in the player's garden (assets/buildings/vimpel.js), the flags
// before Näste's gate (assets/buildings/flag.js) and the refinery's wind socks (assets/oil/sock.js). It hardly blows: cloth
// hangs down, and a breath now and then stirs it. No DOM, no three.js.

// how much of a breath there is at t (seconds): 0 to 1, slow, and never quite the same again
export const breath = t => .5 + .32 * Math.sin(t * .31 + .7) + .18 * Math.sin(t * .53 + 2)
// how often cloth is given its new shape (seconds): slow as it moves, more would not be seen
export const CLOTH_STEP = 1 / 24
