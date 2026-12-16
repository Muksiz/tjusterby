// The same throttle and gear events drive the sound and the flames. Keep the
// listener independent of the gearbox so the camera can move into the cabin.
import { M5 } from './world/m5drive.js'
import { CAR } from './world/walk.js'

function gain(ctx, to) {
  const g = ctx.createGain()
  g.gain.value = 0
  g.connect(to)
  return g
}

function build({ ctx, out, noise }, cabin, buffer, boxAtEntry) {
  let bangs = boxAtEntry.bangs
  const master = gain(ctx, out)
  function air(freq, q) {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), level = gain(ctx, master)
    filter.type = 'bandpass'
    filter.frequency.value = freq
    filter.Q.value = q
    source.buffer = noise
    source.loop = true
    source.connect(filter).connect(level)
    source.start()
    return { source, filter, level }
  }
  const road = air(cabin ? 165 : 530, .6), turbo = air(1800, 2)
  // Narrow, moving resonances carry tyre squeal. Loose surfaces trade
  // that pitched sound for a wider gravel crunch or snow scrub.
  const scrub = air(900, 16), grit = air(2300, .8)
  const motor = ctx.createOscillator(), whine = gain(ctx, master)
  motor.connect(whine)
  motor.start()

  // Both banks have the same layout in seconds. The loops are resampled
  // in crank angle so their pitch follows the gearbox even during a shift.
  function layer(start, end, rpm) {
    const source = ctx.createBufferSource(), level = gain(ctx, master)
    source.buffer = buffer
    source.loop = true
    source.playbackRate.value = pitch(boxAtEntry.rpm, rpm)
    source.loopStart = start
    source.loopEnd = end
    source.connect(level)
    source.start(0, start)
    return { source, level, rpm }
  }
  const layers = [layer(0, 1.5, 720), layer(1.5, 2, 1920), layer(2, 2.5, 3360),
    layer(2.5, 3, 4800), layer(3, 3.5, 6240)]
  const coast = layer(3.5, 4, 3600)

  function pitch(rpm, base) { return Math.max(.45, Math.min(2, rpm / base)) }
  function tune(l, rpm, volume, t) {
    l.source.playbackRate.setTargetAtTime(pitch(rpm, l.rpm), t, .035)
    l.level.gain.setTargetAtTime(volume, t, .025)
  }

  function pop(box, t) {
    const source = ctx.createBufferSource(), level = gain(ctx, master)
    source.buffer = buffer
    source.playbackRate.value = .94 + .12 * Math.random()
    level.gain.value = box.age < .05 ? .8 : .25 + .25 * box.overrun / M5.overrun
    source.connect(level)
    source.start(t, 4 + (box.bangs % 3) * .25, .25)
  }

  function update(car) {
    const { box, throttle } = car, t = ctx.currentTime
    const speed = Math.min(1, Math.abs(car.v) / CAR.top)
    const gas = box.gear < 0 ? throttle < 0 : throttle > 0
    const rpm = box.rpm, revs = rpm / M5.redline
    // Brief torque cut under load. Audio-time smoothing works at any frame rate.
    const load = gas ? Math.min(1, .2 + 8 * box.age) : 0
    const loose = car.surface !== 'asphalt', snow = car.winter
    const rolling = Math.sqrt(speed), slip = car.skid * Math.min(1, speed * 12)
    road.filter.frequency.setTargetAtTime((cabin ? 165 : 530) * (1 + car.wet - .42 * snow), t, .12)
    road.level.gain.setTargetAtTime(rolling * (.1 + .26 * speed + .1 * car.wet), t, .15)
    scrub.filter.frequency.setTargetAtTime(740 + 380 * slip + 180 * speed + 35 * Math.sin(37 * t), t, .025)
    scrub.level.gain.setTargetAtTime(slip * (loose ? .22 : 1) * (1 - .8 * snow) * (cabin ? .78 : 1.65), t, .04)
    grit.filter.frequency.setTargetAtTime((car.surface === 'ground' ? 510 : 2100) * (cabin ? .48 : 1) * (1 - .62 * snow), t, .1)
    grit.level.gain.setTargetAtTime((rolling + slip) * (loose ? .24 : .095 * (car.wet + snow)), t, .065)
    turbo.filter.frequency.setTargetAtTime(1500 + 3000 * revs, t, .1)
    turbo.level.gain.setTargetAtTime(load * revs ** 2 * (cabin ? .025 : .085), t, .12)
    motor.frequency.setTargetAtTime(190 + speed * 2100, t, .04)
    whine.gain.setTargetAtTime(load * Math.max(0, 1 - speed * 3) * (cabin ? .019 : .009), t, .05)

    const lift = gas ? 0 : Math.min(1, Math.max(0, (rpm - 1800) / 1200))
    const volume = .32 + .38 * revs + .45 * load
    for (let i = 0; i < layers.length; i++) {
      const current = layers[i]
      const neighbour = layers[rpm < current.rpm ? i - 1 : i + 1]
      const distance = neighbour ? (rpm - current.rpm) / (neighbour.rpm - current.rpm) : 0
      const share = distance >= 1 ? 0 : Math.cos(distance * Math.PI / 2)
      tune(current, rpm, volume * share * (1 - .75 * lift), t)
    }
    tune(coast, rpm, volume * lift, t)
    if (box.bangs !== bangs) { bangs = box.bangs; pop(box, t) }
  }
  master.gain.setTargetAtTime(cabin ? .72 : 1, ctx.currentTime, .04)
  function stop() {
    const t = ctx.currentTime
    master.gain.setTargetAtTime(0, t, .025)
    for (const l of layers) l.source.stop(t + .15)
    coast.source.stop(t + .15)
    motor.stop(t + .15)
    turbo.source.stop(t + .15)
    road.source.stop(t + .15)
    grit.source.stop(t + .15)
    scrub.source.stop(t + .15)
  }
  return { update, stop, cabin }
}

async function loadBank(ctx, cabin) {
  const response = await fetch(cabin ? './audio/m5-cabin.wav' : './audio/m5-exterior.wav')
  if (!response.ok) throw new Error('M5 audio: ' + response.status)
  return ctx.decodeAudioData(await response.arrayBuffer())
}

// Decode only on demand. A late response can populate the cache but cannot
// start playback after the player has left the car or changed cameras.
export function createEngineSound(audio, load = loadBank) {
  const banks = [null, null]
  let active = null
  function request(ctx, cabin) {
    const bank = { buffer: null, retry: Infinity }
    banks[+cabin] = bank
    load(ctx, cabin).then(buffer => { bank.buffer = buffer }).catch(err => {
      console.warn(err)
      bank.retry = ctx.currentTime + 10
    })
  }
  return {
    update(car, cabin = false) {
      const bus = car && audio()
      if (!bus) {
        active?.stop()
        active = null
        return
      }
      const bank = banks[+cabin]
      if (!bank || bus.ctx.currentTime >= bank.retry) request(bus.ctx, cabin)
      if (bank?.buffer && active?.cabin !== cabin) {
        active?.stop()
        active = build(bus, cabin, bank.buffer, car.box)
      }
      active?.update(car)
    },
  }
}
