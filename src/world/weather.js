// Weather runs on simulation seconds even with the sky pinned at midday. Roll once
// per front and per sunrise, never per frame. The same object feeds drawing and sound.
import { clamp, smooth, rng } from './geo.js'

export function createWeather(random = Math.random) {
  const state = { cloud: 0, rain: 0, wet: 0, flash: 0, thunder: 0, mist: 0, morning: 0, update }
  let t = -100 - random() * 145, duration = 0, strike = Infinity, dawn = false, foggy = false
  function update(dt, tod, summer, reduce = false) {
    const early = tod < .18
    if (early && !dawn) {
      foggy = random() < .46
      state.morning++
    }
    dawn = early
    if (!summer) {
      if (t >= -18) t = -100 - random() * 145
      state.rain = state.wet = state.cloud = state.flash = state.mist = 0
      return
    }
    const last = t
    t += dt
    if (last < 0 && t >= 0) {
      duration = 45 + 40 * random()
      strike = random() < .25 ? duration * (.28 + .43 * random()) : Infinity
    }
    const age = t - strike
    if (last < strike && age >= 0) state.thunder++
    state.flash = reduce || age < 0 ? 0 : Math.exp(-age * 7) * smooth(0, .04, age)
    state.cloud = smooth(-18, 3, t) * (1 - smooth(duration - 3, duration + 22, t))
    state.rain = smooth(0, 7, t) * (1 - smooth(duration - 9, duration, t))
    state.wet = smooth(0, 14, t) * (1 - smooth(duration, duration + 48, t))
    state.mist = foggy && early ? smooth(0, .026, tod) * (1 - smooth(.065, .18, tod)) * (1 - state.cloud) : 0
    if (t > duration + 48) t = -90 - random() * 160
  }
  return state
}

// Low pockets of mist. Each bank starts in a hollow, off high, steep ground.
// Seeded separately, so a change of board or quality can't change the forecast.
export function mistBanks(rect, height, morning) {
  const rand = rng(95531 + morning * 1777), banks = []
  for (let i = 0; i < 360; i++) {
    const x = rand.range(rect.x0 + 80, rect.x1 - 80), z = rand.range(rect.z0 + 80, rect.z1 - 80)
    const y = height(x, z)
    if (y < .02 || y > 6 || Math.abs(height(x - 35, z) - height(x + 35, z)) > 4) continue
    const width = rand.range(85, 235)
    for (let j = 0; j < 5; j++) {
      const px = x + rand.range(-.4, .4) * width, pz = z + rand.range(-39, 39)
      banks.push({ x: px, z: pz, y: clamp(height(px, pz), 0, y + 1.5) + rand.range(.8, 3),
        width: width * rand.range(.65, 1.3), height: rand.range(9, 18) })
    }
  }
  return banks
}
