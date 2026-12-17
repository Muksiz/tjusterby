// Pure, DOM- and three-free state machine, title card timing, interaction targeting,
// and car thief alarm waveform for the playable intro sequence.
import { MILESTONES, introAtmosphere } from './layout.js'
import { smooth, lerp } from '../world/geo.js'

// Exact title card sequence from cinematics/trailer/film.js and cinematics/trailer/main.js:
// 94 BPM, bar(n) = Math.round((1.06 + n * 4 * beat) * 24) / 24, 0.65 s smoothstep fades, gamma 2.2.
export const TRAILER_BEAT = 60 / 94
const FPS = 24
const bar = n => Math.round((1.06 + n * 4 * TRAILER_BEAT) * FPS) / FPS
export const TITLE_CARDS = ['Gupi Games Presents', 'Tjusterby Tycoon']
export const TITLE_ENDS = [bar(1), bar(3)] // [3.625, 8.7083...]
export const TITLE_BLACK_HOLD = .85 // brief beat of black after second card fades out before waking up
export const TITLE_TOTAL = TITLE_ENDS[1] + TITLE_BLACK_HOLD

export const WAKEUP_DUR = 2.6
export const START_ENGINE_DUR = 1.15
export const ENDING_DUR = 3.8

// Smoothstep matching cinematics/trailer/film.js ease()
const ease = (x, a = 0, b = 1) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

// Evaluate trailer title card state at time t (seconds from intro start):
// returns { active, index, text, opacity }
export function titleFrame(t) {
  if (t < 0) return { active: true, index: 0, text: TITLE_CARDS[0], opacity: 0 }
  if (t >= TITLE_ENDS[1]) {
    return { active: t < TITLE_TOTAL, index: 1, text: '', opacity: 0 }
  }
  const index = t < TITLE_ENDS[0] ? 0 : 1
  const start = index === 0 ? 0 : TITLE_ENDS[0]
  const end = TITLE_ENDS[index]
  const f = ease(Math.min(t - start, end - t), 0, .65)
  return { active: true, index, text: TITLE_CARDS[index], opacity: f ** 2.2 }
}

// Car thief alarm pulse (0..1) synchronized between spatial audio horn and amber hazard lights:
// European dual-chirp car alarm rhythm (~1.65 Hz, sharp on/off)
export function alarmPulse(t) {
  const cyc = (t * 1.65) % 1
  return cyc < .44 ? 1 : 0
}

// Wake-up camera animation curve (u in 0..1):
// rises from lying low in the snow (eyeOffset = -1.02, tilted roll) up to standing eye height, looking down toward bottle & keys
export function wakePose(u) {
  const k = smooth(0, 1, u)
  const rise = smooth(.12, .95, u)
  const fadeBlack = 1 - smooth(0, .58, u) // 1 = black, 0 = clear vision
  const eyeOffset = lerp(-1.02, 0, rise)
  const pitch = lerp(-.55, -.42, rise) // wakes looking down at the Whack Daniel's bottle & car keys!
  const roll = (1 - rise) * .26 * Math.cos(u * Math.PI * .65)
  return { k, fadeBlack, eyeOffset, pitch, roll }
}

// Ray/cone targeting on foot: checks whether the player is looking at the car keys, bottle, or BMW.
// Generous angular tolerance for small ground items so picking up the keys always feels effortless.
export function aimTarget(eye, dir, state, layout) {
  if (state.phase !== 'forest' && state.phase !== 'find_car') return null
  let best = null, bestScore = Infinity

  const check = (id, tx, ty, tz, maxDist, minDot) => {
    const dx = tx - eye.x, dy = ty - eye.y, dz = tz - eye.z
    const dist = Math.hypot(dx, dy, dz)
    if (dist > maxDist || dist < .05) return
    const dot = (dx * dir.x + dy * dir.y + dz * dir.z) / dist
    if (dot < minDot) return
    // Prefer closest aligned target
    const score = dist * (1.2 - dot)
    if (score < bestScore) { bestScore = score; best = id }
  }

  // Keys on the snow (only before picked up)
  if (!state.hasKeys) {
    check('keys', layout.keys.x, layout.keys.y + .06, layout.keys.z, 3.2, .86)
  }
  // Empty Whack Daniel's bottle (inspectable flavour label)
  check('bottle', layout.bottle.x, layout.bottle.y + .08, layout.bottle.z, 2.8, .90)

  // Parked BMW M5 (enterable once player has keys — or tell player to get keys if somehow found without them!)
  check('car', layout.car.x, layout.car.y + .85, layout.car.z, 5.2, .72)

  return best
}

// Create initial intro sequence state
export function createIntroState({ skipTitles = false } = {}) {
  return {
    phase: skipTitles ? 'wakeup' : 'titles',
    t: 0,
    phaseT: 0,
    hasKeys: false,
    alarmOn: false,
    alarmT: 0,
    inCar: false,
    engineRunning: false,
    roadS: MILESTONES.carS,
    atmo: introAtmosphere(MILESTONES.carS),
    fadeBlack: 1,
    target: null,
    prompt: '',
    hint: '',
  }
}

// Advance intro state machine by dt seconds.
// Returns an array of one-shot event strings emitted this tick (for audio & visual triggers):
// 'keys_picked' | 'alarm_started' | 'entered_car' | 'alarm_stopped' | 'engine_crank' | 'engine_started' | 'intro_ending' | 'intro_done'
export function stepIntroState(st, dt, { roadS = st.roadS } = {}) {
  const events = []
  st.t += dt
  st.phaseT += dt
  st.roadS = roadS
  st.atmo = introAtmosphere(st.inCar ? roadS : MILESTONES.carS)

  if (st.alarmOn) st.alarmT += dt

  switch (st.phase) {
    case 'titles': {
      st.fadeBlack = 1
      if (st.phaseT >= TITLE_TOTAL) {
        st.phase = 'wakeup'
        st.phaseT = 0
      }
      break
    }
    case 'wakeup': {
      const wp = wakePose(Math.min(1, st.phaseT / WAKEUP_DUR))
      st.fadeBlack = wp.fadeBlack
      if (st.phaseT >= WAKEUP_DUR) {
        st.phase = 'forest'
        st.phaseT = 0
        st.fadeBlack = 0
      }
      break
    }
    case 'forest': {
      st.fadeBlack = 0
      break
    }
    case 'find_car': {
      st.fadeBlack = 0
      // Start the faint car thief alarm right after picking up the keys
      if (!st.alarmOn && st.phaseT >= .35) {
        st.alarmOn = true
        st.alarmT = 0
        events.push('alarm_started')
      }
      break
    }
    case 'in_car_off': {
      st.fadeBlack = 0
      break
    }
    case 'starting': {
      st.fadeBlack = 0
      if (st.phaseT >= START_ENGINE_DUR) {
        st.engineRunning = true
        st.phase = 'driving'
        st.phaseT = 0
        events.push('engine_started')
      }
      break
    }
    case 'driving': {
      st.fadeBlack = 0
      if (roadS >= MILESTONES.endTriggerS) {
        st.phase = 'ending'
        st.phaseT = 0
        events.push('intro_ending')
      }
      break
    }
    case 'ending': {
      st.fadeBlack = smooth(0, ENDING_DUR, st.phaseT)
      if (st.phaseT >= ENDING_DUR) {
        st.phase = 'done'
        st.phaseT = 0
        st.fadeBlack = 1
        events.push('intro_done')
      }
      break
    }
    case 'done': {
      st.fadeBlack = 1
      break
    }
  }

  // Update player-facing Swedish prompt text based on phase & current look target
  st.prompt = promptFor(st)
  return events
}

// Handle pressing E (interact) in the current state; returns array of emitted events
export function interactIntro(st) {
  const events = []
  if (st.phase === 'forest' && st.target === 'keys' && !st.hasKeys) {
    st.hasKeys = true
    st.phase = 'find_car'
    st.phaseT = 0
    st.target = null
    events.push('keys_picked')
  } else if ((st.phase === 'find_car' || st.phase === 'forest') && st.target === 'car' && st.hasKeys) {
    st.inCar = true
    if (st.alarmOn) {
      st.alarmOn = false
      events.push('alarm_stopped')
    }
    st.phase = 'in_car_off'
    st.phaseT = 0
    st.target = null
    events.push('entered_car')
  } else if (st.phase === 'in_car_off') {
    st.phase = 'starting'
    st.phaseT = 0
    events.push('engine_crank')
  }
  st.prompt = promptFor(st)
  return events
}

export function promptFor(st) {
  if (st.phase === 'in_car_off') return '[E] Starta motorn'
  if (st.phase === 'starting') return 'Startar motorn…'
  if (st.phase === 'forest' || st.phase === 'find_car') {
    if (st.target === 'keys') return '[E] Plocka upp bilnycklarna'
    if (st.target === 'bottle') return 'Tom flaska Whack Daniel’s'
    if (st.target === 'car') return st.hasKeys ? '[E] Sätt dig i bilen' : 'Bilen är låst — hitta nycklarna'
  }
  return ''
}
