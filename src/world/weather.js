// Weather runs on simulation seconds even with the sky pinned at midday. Roll once
// per front and per sunrise, never per frame. The same object feeds drawing and sound.
import { clamp, smooth, rng } from './geo.js'

export const WEATHER_MODES = ['clear', 'partly', 'overcast', 'mist', 'rain', 'storm', 'snow', 'auto']

// How slowly the weather changes: how many seconds one second of the forecast takes, in rain (t, duration and strike below)
// and in the winter's snow showers (speeds.js snowFall). A higher number makes showers, dry spells and the change between
// them longer, and leaves how much of the time it rains or snows as it is. Lightning and the morning's mist don't go by it
export const WEATHER_PACE = 2.5

const flashAt = age => age < 0 || age > 1 ? 0 : Math.exp(-age * 7) * smooth(0, .04, age)

// The forecast as it can be handed on (climate.js): the house and the map each have a weather of their own, and the one the
// player comes to goes on from the other's. What of it is to be used of a kept one (a save can hold anything), or null
export function readFront(f) {
  if (!f || typeof f !== 'object' || ![f.time, f.t, f.duration].every(Number.isFinite) || f.duration < 0) return null
  return { season: typeof f.season === 'string' ? f.season : null, time: f.time, t: f.t, duration: f.duration, strike: Number.isFinite(f.strike) ? f.strike : null, flurry: !!f.flurry, dawn: !!f.dawn, foggy: !!f.foggy }
}

export function createWeather(random = Math.random) {
  // (time: seconds it has run, which the winter's snow showers go by: speeds.js snowFall)
  const state = { mode: 'auto', time: 0, cloud: 0, rain: 0, wet: 0, flash: 0, thunder: 0, mist: 0, morning: 0, snow: null, update, setMode, keep, restore }
  let previousSeason, flurry = false, t = 0, duration = 0, strike = Infinity, dawn = false, foggy = false
  // Manual weather pauses the forecast. Null lets the season control snowfall.
  let boltAge = -1, interval = 0
  function setMode(mode) {
    if (!WEATHER_MODES.includes(mode) || state.mode === mode) return
    state.mode = mode
    state.flash = 0
    if (mode === 'storm') boltAge = -1
    if (mode === 'mist') state.morning++
  }
  // the forecast, written into out; and on from one kept (readFront's), if there is one
  function keep(out = {}) {
    out.season = previousSeason ?? null; out.time = state.time
    out.t = t; out.duration = duration; out.strike = strike === Infinity ? null : strike
    out.flurry = flurry; out.dawn = dawn; out.foggy = foggy
    return out
  }
  function restore(front) {
    if (!front) return
    previousSeason = front.season ?? undefined; state.time = front.time
    t = front.t; duration = front.duration; strike = front.strike ?? Infinity
    flurry = front.flurry; dawn = front.dawn; foggy = front.foggy
  }
  function manual(dt, reduce) {
    const mode = state.mode, storm = mode === 'storm', rain = storm || mode === 'rain'
    state.rain = state.wet = +rain
    state.cloud = rain || mode === 'overcast' ? 1 : mode === 'snow' ? .74 : 0
    state.mist = +(mode === 'mist')
    if (storm) {
      const previous = boltAge
      boltAge += dt
      if (previous < 0 && boltAge >= 0) {
        state.thunder++
        interval = 14 + random() * 16
      }
      state.flash = reduce ? 0 : flashAt(boltAge)
      if (boltAge >= interval) boltAge -= interval + 1
    }
  }
  function update(dt, tod, season, reduce = false) {
    state.time += dt
    state.snow = state.mode === 'auto' ? null : +(state.mode === 'snow')
    if (state.mode !== 'auto') return manual(dt, reduce)
    const spring = season === 'spring', autumn = season === 'autumn'
    if (season !== previousSeason) {
      previousSeason = season
      t = autumn ? -25 - random() * 45 : -100 - random() * 145
      dawn = flurry = false
      strike = Infinity
    }
    const early = tod < .18
    if (early && !dawn) {
      foggy = random() < (spring ? .82 : season === 'summer' ? .46 : 0)
      state.morning++
    }
    dawn = early
    if (season === 'winter') {
      state.rain = state.wet = state.cloud = state.flash = state.mist = 0
      return
    }
    const last = t
    t += dt / WEATHER_PACE
    if (last < 0 && t >= 0) {
      flurry = autumn && random() < .08
      duration = flurry ? 18 + 17 * random() : autumn ? 65 + 45 * random() : spring ? 30 + 28 * random() : 45 + 40 * random()
      strike = season === 'summer' && random() < .25 ? duration * (.28 + .43 * random()) : Infinity
    }
    const age = (t - strike) * WEATHER_PACE
    if (last < strike && age >= 0) state.thunder++
    state.flash = reduce ? 0 : flashAt(age)
    // (before the rain duration is still the last front's, or 0: only once it has begun can the clouds clear)
    state.cloud = smooth(-18, 3, t) * (t < 0 ? 1 : 1 - smooth(duration - 3, duration + 22, t))
    const intensity = smooth(0, 7, t) * (1 - smooth(duration - 9, duration, t))
    state.rain = flurry ? 0 : intensity
    if (flurry) state.snow = intensity * .32
    state.wet = flurry ? 0 : smooth(0, 14, t) * (1 - smooth(duration, duration + 48, t))
    state.mist = foggy && early ? smooth(0, .026, tod) * (1 - smooth(.065, .18, tod)) * (1 - state.cloud) : 0
    if (t > duration + 48) {
      flurry = false
      t = autumn ? -25 - random() * 45 : -90 - random() * 160
    }
  }
  return state
}

// Low pockets of mist. Each bank starts in a hollow, off high, steep ground.
// Seeded separately, so a change of board or quality can't change the forecast.
// clear: circles { x, z, r } no wisp reaches into (the game's places: their big flat walls and roofs would cut a hard
// edge through it)
export const MIST_DRIFT = [6, 1.7] // (how far the breeze carries a wisp, along x and z)
export function mistBanks(rect, height, morning, clear = []) {
  const rand = rng(95531 + morning * 1777), banks = []
  for (let i = 0; i < 360; i++) {
    const x = rand.range(rect.x0 + 80, rect.x1 - 80), z = rand.range(rect.z0 + 80, rect.z1 - 80)
    const y = height(x, z)
    if (y < .02 || y > 6 || Math.abs(height(x - 35, z) - height(x + 35, z)) > 4) continue
    const width = rand.range(85, 235)
    for (let j = 0; j < 5; j++) {
      const px = x + rand.range(-.4, .4) * width, pz = z + rand.range(-39, 39)
      const b = { x: px, z: pz, y: clamp(height(px, pz), 0, y + 1.5) + rand.range(.8, 3),
        width: width * rand.range(.65, 1.3), height: rand.range(9, 18) }
      // (its footprint, as precipitation.js draws it: width / 2 along x, height * 2 along z)
      const rx = b.width / 2 + MIST_DRIFT[0], rz = b.height * 2 + MIST_DRIFT[1]
      if (!clear.some(c => ((px - c.x) / (rx + c.r)) ** 2 + ((pz - c.z) / (rz + c.r)) ** 2 < 1)) banks.push(b)
    }
  }
  return banks
}
