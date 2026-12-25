// Näste's van from its driver's seat (world/oil/oilworld.js): a real diesel, played as the player's own cars are
// (enginesound.js, enginebank.js) from loops cut at known revs out of recordings of a Volvo D24, the straight six that
// Volkswagen's LT van had too. scripts/vanaudio.py bakes them as they are heard through a bulkhead. With it the turbo, the
// tyres and the wind, and the drone and rattle of an empty van.
import layout from './vanbank.json'
import { gain, loopVoices, parseBank } from './enginebank.js'

const IDLE = 830, TOP = 4060
const { idle, power, coast } = parseBank(layout)
const clamp = v => Math.max(0, Math.min(1, v))

function build({ ctx, out, noise }, buffer) {
  const master = gain(ctx, out)
  function filter(type, freq, q, to) {
    const f = ctx.createBiquadFilter()
    f.type = type; f.frequency.value = freq; f.Q.value = q
    f.connect(to)
    return f
  }
  function air(freq, q, type = 'bandpass') {
    const source = ctx.createBufferSource(), level = gain(ctx, master), f = filter(type, freq, q, level)
    source.buffer = noise
    source.loop = true
    source.connect(f)
    source.start()
    return { source, filter: f, level }
  }
  const tyres = air(210, .5), wind = air(620, .4), turbo = air(2300, 9)
  // (the empty load space hums along at its own pitch; the engine opens up with the throttle)
  const intake = filter('lowpass', 900, -.5, master), drone = gain(ctx, master), hum = filter('bandpass', 118, 2.2, drone), bus = ctx.createGain()
  bus.gain.value = 1
  bus.connect(intake); bus.connect(hum)
  const loops = loopVoices(ctx, bus, buffer, idle, IDLE)
  return {
    // m: { rpm, load 0..1, speed 0..1, slack: 0..1 the clutch down for a change of gear }
    update(m) {
      const t = ctx.currentTime, revs = clamp((m.rpm - IDLE) / (TOP - IDLE)), load = m.load * (1 - m.slack), speed = clamp(m.speed)
      master.gain.setTargetAtTime(.58, t, .09)
      intake.frequency.setTargetAtTime(1150 + 1900 * load + 1300 * revs, t, .06)
      drone.gain.setTargetAtTime(.3 + .35 * load, t, .1)
      tyres.filter.frequency.setTargetAtTime(170 + 150 * speed, t, .15)
      tyres.level.gain.setTargetAtTime(Math.sqrt(speed) * (.1 + .3 * speed), t, .15)
      wind.level.gain.setTargetAtTime(.09 * speed * speed, t, .2)
      // (the turbo is late: it comes with the revs, under load)
      turbo.filter.frequency.setTargetAtTime(1900 + 2700 * revs, t, .25)
      turbo.level.gain.setTargetAtTime(.1 * load * revs, t, .3)
      // (the coasting loops begin at 2,640 revs: under that it stays on the others, quieter)
      const lift = Math.max(0, 1 - load * 1.4) * clamp((m.rpm - coast[0].rpm + 150) / 300), volume = .42 + .22 * revs + .42 * load
      loops.blend(power, 0, m.rpm, lift > .995 ? 0 : volume * (1 - lift), t)
      loops.blend(coast, 2, m.rpm, volume * lift, t)
    },
    stop() {
      const t = ctx.currentTime
      master.gain.setTargetAtTime(0, t, .04)
      loops.stop(t + .25)
      for (const a of [tyres, wind, turbo]) a.source.stop(t + .25)
    },
  }
}

async function loadVan(ctx) {
  const response = await fetch(import.meta.env.BASE_URL + 'audio/van-cabin.wav')
  if (!response.ok) throw new Error('van audio: ' + response.status)
  return ctx.decodeAudioData(await response.arrayBuffer())
}

// audio: sound.js engineAudio. The recording is fetched the first time a van is driven. update(motor), every frame; null:
// not in a van (or no sound now)
export function createVanSound(audio, load = loadVan) {
  let buffer = null, retry = 0, active = null
  return {
    update(m) {
      const bus = m && audio()
      if (!bus) {
        active?.stop()
        active = null
        return
      }
      if (!buffer && bus.ctx.currentTime >= retry) {
        retry = Infinity
        load(bus.ctx).then(b => { buffer = b }).catch(err => {
          console.warn(err)
          retry = bus.ctx.currentTime + 10
        })
      }
      if (buffer) {
        active ??= build(bus, buffer)
        active.update(m)
      }
    },
  }
}
