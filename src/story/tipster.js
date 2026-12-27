// The whistleblower and the workwear they send the player for (docs/story-mode.md): they stand at the top of the south-west
// tower all night, tell what is loaded where and what one has to wear to get in there, and never leave it. The clothes hang in the
// changing room, for whoever takes them. In them the night guard opens warehouse 5; without them he only shakes his head. The rules,
// kept in the mission's own state (naste.js: tip, open); tipworld.js draws them, world/oil/oilsafety.js is the place. No
// DOM, no three.js (tests/tipster.test.js).
import { WAITS } from '../world/oil/oilsafety.js'

const { hypot } = Math

// torn: they haven't met; sagt: the player has been sent for the workwear; klader: has it on, for good
export const TIP = ['torn', 'sagt', 'klader']
const WHO = 'Visselblåsaren'
export const TIP_LINES = {
  hej: [WHO, 'Du kom. Bra. Eagle S lastas från lager 5. Dit kommer ingen in utan arbetskläder.'],
  hamta: [WHO, 'Det hänger ett ombyte i omklädningen, det lilla huset strax norr om tornet. Ta på dig det. Jag stannar här uppe.'],
  lager: [WHO, 'Du har redan bytt om. Bra. Gå till lager 5, så öppnar vakten för dig.'],
  loggbok: [WHO, 'Allt står i loggboken i kontrollrummet. Men dit kommer du inte in utan nyckel.'],
}
// what to do now, as Dagbok says it
export const TIP_GOALS = { torn: 'Träffa visselblåsaren högst upp i tornet i sydväst', sagt: 'Ta arbetskläderna i omklädningen norr om tornet' }
export const met = M => M.tip === 'klader'

// HELLO: how near they speak to the player; SAYS: how long each thing they say stands (s); AWAY: how far off the player has to have
// been for them to say it again (m)
export const HELLO = 4.5, SAYS = 6.5, AWAY = 25
// M: the mission's kept state. on(what): told as it happens: a key of TIP_LINES
export function createTipster(M, on = () => {}) {
  let left = [], t = 0, greeted = false
  const words = () => M.open || M.photos.skepp ? ['loggbok'] : met(M) ? ['lager', 'loggbok'] : M.tip === 'torn' ? ['hej', 'hamta', 'loggbok'] : ['hamta', 'loggbok']
  return {
    get talking() { return left.length > 0 || t > 0 },
    // free: nothing else has the player's hands or ears
    step(dt, me, { free = true } = {}) {
      const d = hypot(me.x - WAITS.x, me.y - WAITS.y, me.z - WAITS.z)
      if (d > AWAY) { greeted = false; left = []; t = 0; return }
      if (!greeted && free && d < HELLO) { greeted = true; left = words(); if (M.tip === 'torn') M.tip = 'sagt'; t = 0 }
      t = Math.max(0, t - dt)
      if (left.length && !t) { t = SAYS; on(left.shift()) }
    },
    // the clothes taken: true if they were there to take
    dress() { if (met(M)) return false; M.tip = 'klader'; return true },
  }
}

// ---------- the night guard ----------
// how long each thing he does takes (s): shakes his head; looks one up and down, yawns, presses the button
export const DOES = { nej: 1.9, ser: 1.5, gaspar: 1.7, trycker: .9 }, SEES = 6.5, FORGETS = 10
// on('oppnar'): the doors open
export function createGuard(M, on = () => {}) {
  const G = {
    // what he does, and how far he has come with it, 0..1
    does: null, k: 0,
    // d: how near the player is to him or the doors
    step(dt, d) {
      if (d > FORGETS) said = false
      if (G.does) {
        G.k += dt / DOES[G.does]
        if (G.k < 1) return
        G.k = 0
        if (G.does === 'trycker') { M.open = true; on('oppnar') }
        G.does = { ser: 'gaspar', gaspar: 'trycker' }[G.does] ?? null
        return
      }
      if (M.open || d > SEES || said) return
      said = true; G.does = met(M) ? 'ser' : 'nej'; G.k = 0
    },
  }
  let said = false
  return G
}
