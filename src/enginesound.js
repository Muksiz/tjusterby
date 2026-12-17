// The same throttle and gear events drive the sound and the flames. Keep the
// listener independent of the gearbox so the camera can move into the cabin,
// and support distinct recorded banks and acoustics per drivable car (M5, Supra).
import m5Layout from './m5bank.json'
import supraLayout from './suprabank.json'
import { drivetrain } from './world/m5drive.js'
import { carSpec, KMH } from './world/walk.js'

// The bake scripts consume the same durations. Offsets are in seconds
// because decodeAudioData resamples the WAV to the device rate.
function parseBank(layout) {
  let popStart = 0
  function region([rpm, length]) {
    const start = popStart
    popStart += length
    return { rpm, start, end: popStart }
  }
  const idle = region(layout.idle)
  const power = [idle, ...layout.power.map(region)]
  const coast = layout.coast.map(region)
  return { layout, idle, power, coast, popStart }
}

const BANKS = {
  m5: parseBank(m5Layout),
  supra: parseBank(supraLayout),
}
const bankFor = kind => BANKS[kind] ?? BANKS.m5

function gain(ctx, to) {
  const g = ctx.createGain()
  g.gain.value = 0
  g.connect(to)
  return g
}

function build({ ctx, out, noise }, cabin, kind, buffer, boxAtEntry, rnd) {
  const bank = bankFor(kind), D = drivetrain(kind), C = carSpec(kind), isSupra = kind === 'supra'
  const { layout, idle, power, coast, popStart } = bank
  let bangs = boxAtEntry.bangs, lastDistance = -1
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
  const road = air(cabin ? (isSupra ? 195 : 165) : 530, .6)
  const turbo = air(isSupra ? 2600 : 1800, isSupra ? 3.2 : 2)
  // Narrow, moving resonances carry tyre squeal. Loose surfaces trade
  // that pitched sound for a wider gravel crunch or snow scrub.
  const scrub = air(900, 16), grit = air(2300, .8)
  // Hybrid electric whine for the M5; turbo blow-off / flutter voice for the Supra.
  const motor = ctx.createOscillator(), whine = gain(ctx, master)
  motor.connect(whine)
  motor.start()
  const bov = isSupra ? air(2500, 5.5) : null

  const intake = ctx.createBiquadFilter()
  intake.type = 'lowpass'
  intake.Q.value = isSupra ? -.1 : -.5
  intake.connect(master)

  // Only the two neighbours on each side of the load crossfade play.
  // Reuse a voice while it stays in range, fading it out on departure.
  function voice() { return { clip: null, level: null, source: null } }
  const voices = [voice(), voice(), voice(), voice()]
  function tune(v, clip, rpm, volume, t) {
    if (v.clip !== clip) {
      if (v.source) {
        v.level.gain.setTargetAtTime(0, t, .015)
        v.source.stop(t + .09)
      }
      v.clip = clip
      v.source = null
      if (!clip) return
      v.level = gain(ctx, intake)
      const source = v.source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.loopStart = clip.start
      source.loopEnd = clip.end
      source.playbackRate.value = rpm / clip.rpm
      source.connect(v.level)
      source.start(t, clip.start)
    }
    if (!clip) return
    v.source.playbackRate.setTargetAtTime(rpm / clip.rpm, t, .019)
    v.level.gain.setTargetAtTime(volume, t, .02)
  }
  function blend(layers, offset, rpm, volume, t) {
    let i = 0
    while (i + 1 < layers.length && rpm >= layers[i + 1].rpm) i++
    const a = layers[i], b = layers[i + 1]
    const start = a === idle ? D.idle : a.rpm
    const angle = b ? Math.max(0, (rpm - start) / (b.rpm - start)) * Math.PI / 2 : 0
    // Index parity keeps a shared loop running across the boundary.
    tune(voices[offset + i % 2], volume ? a : null, rpm, volume * Math.cos(angle), t)
    tune(voices[offset + 1 - i % 2], volume && b ? b : null, rpm, volume * Math.sin(angle), t)
  }

  let previous = -1
  function pop(box, t) {
    const source = ctx.createBufferSource(), level = gain(ctx, master)
    let index = Math.floor(rnd() * (layout.pops - (previous >= 0 ? 1 : 0)))
    if (previous >= 0 && index >= previous) index++
    previous = index
    source.buffer = buffer
    source.playbackRate.value = (isSupra ? 1.02 : .89) + .22 * rnd()
    const modeVol = isSupra ? (.38 + .56 * box.mode) : (.56 + .28 * box.mode)
    level.gain.value = box.intensity * modeVol
    source.connect(level)
    source.start(t, popStart + index * layout.popSeconds, layout.popSeconds)
    if (box.thump) {
      // Short low-frequency pressure pulse under a loaded upshift (sharper crack on the Supra).
      const thud = ctx.createBufferSource(), low = ctx.createBiquadFilter()
      thud.buffer = buffer
      low.type = 'lowpass'
      low.frequency.value = isSupra ? 245 : 165
      thud.playbackRate.value = isSupra ? .84 : .68
      thud.connect(low).connect(level)
      thud.start(t, popStart + index * layout.popSeconds, layout.popSeconds)
    }
  }

  function update(car, distance) {
    const { box } = car, t = ctx.currentTime
    if (distance !== lastDistance) {
      lastDistance = distance
      const volumeScale = (cabin ? (isSupra ? .76 : .72) : 1) / (1 + distance * distance / 36)
      master.gain.setTargetAtTime(volumeScale, t, .055)
    }
    const speed = Math.min(1, Math.abs(car.v) / C.top)
    const rpm = box.rpm, revs = rpm / D.redline, load = box.load * (1 - box.cut)
    // Open the Supra's intake filter much wider so the high-revving inline-6 howl cuts clearly above the bassy M5 V8.
    intake.frequency.setTargetAtTime(
      (cabin ? (isSupra ? 1250 : 640) : (isSupra ? 1800 : 950)) +
      load * (cabin ? (isSupra ? 4600 : 2300) : (isSupra ? 13000 : 9600)) + revs * (isSupra ? 2400 : 900),
      t, .04,
    )
    const loose = car.surface !== 'asphalt', snow = car.winter
    const rolling = Math.sqrt(speed), slip = Math.max(car.skid * Math.min(1, speed * 12), car.spin || 0)
    // A brief chirp as launch control hooks up over the first 24 km/h.
    const kmh = car.v * KMH
    const chirp = box.launch && box.drive > 0 && kmh > 0 && kmh < 24
      ? .68 * Math.sin(Math.PI * kmh / 24) : 0
    const squeal = Math.max(slip, chirp, car.chirp * 4)
    road.filter.frequency.setTargetAtTime((cabin ? (isSupra ? 195 : 165) : 530) * (1 + car.wet - .42 * snow), t, .12)
    road.level.gain.setTargetAtTime(rolling * ((isSupra ? .115 : .1) + .26 * speed + .1 * car.wet), t, .15)
    scrub.filter.frequency.setTargetAtTime(740 + 380 * squeal + 180 * speed + 35 * Math.sin(37 * t), t, .025)
    scrub.level.gain.setTargetAtTime(squeal * (loose ? .22 : 1) * (1 - .8 * snow) * (cabin ? .78 : 1.65), t, .04)
    grit.filter.frequency.setTargetAtTime((car.surface === 'ground' ? 510 : 2100) * (cabin ? .48 : 1) * (1 - .62 * snow), t, .1)
    grit.level.gain.setTargetAtTime((rolling + slip) * (loose ? .24 : car.split ? .14 : .095 * (car.wet + snow)), t, .065)
    if (isSupra) {
      turbo.filter.frequency.setTargetAtTime(2400 + 5000 * revs, t, .08)
      turbo.level.gain.setTargetAtTime(box.boost * (.28 + .72 * revs) * revs * (cabin ? .075 : .17), t, .09)
      const flutter = (box.bov || 0) * (.55 + .45 * Math.sin(92 * t))
      bov.filter.frequency.setTargetAtTime(2400 + 1100 * (box.bov || 0), t, .028)
      bov.level.gain.setTargetAtTime(flutter * (cabin ? .068 : .155), t, .022)
      whine.gain.setTargetAtTime(0, t, .05)
    } else {
      turbo.filter.frequency.setTargetAtTime(1500 + 3000 * revs, t, .1)
      turbo.level.gain.setTargetAtTime((box.electric ? 0 : box.boost) * revs ** 2 * (cabin ? .025 : .085), t, .12)
      motor.frequency.setTargetAtTime(190 + speed * 2100, t, .04)
      whine.gain.setTargetAtTime((box.motor * 3 + box.regen * .35) * Math.max(0, 1 - speed * 3) * (cabin ? .019 : .009), t, .05)
    }

    const lift = Math.min(1, Math.max(0, (rpm - 950) / 500)) * Math.max(0, 1 - load * 1.4)
    const modeScale = isSupra ? (.84 + .28 * box.mode) : (.8 + .2 * box.mode)
    const volume = box.electric ? 0 : (.32 + .38 * revs + .45 * load) * modeScale * (1 - .45 * box.cut)
    blend(power, 0, rpm, lift > .995 ? 0 : volume * (1 - lift), t)
    blend(coast, 2, rpm, volume * lift, t)
    if (box.bangs > bangs) pop(box, t)
    bangs = box.bangs
  }
  function stop() {
    const t = ctx.currentTime
    master.gain.setTargetAtTime(0, t, .025)
    for (const v of voices) v.source?.stop(t + .15)
    motor.stop(t + .15)
    turbo.source.stop(t + .15)
    bov?.source.stop(t + .15)
    road.source.stop(t + .15)
    grit.source.stop(t + .15)
    scrub.source.stop(t + .15)
  }
  return { update, stop, cabin, kind }
}

async function loadBank(ctx, cabin, kind = 'm5') {
  const prefix = kind === 'supra' ? 'supra' : 'm5'
  const response = await fetch(`./audio/${prefix}-${cabin ? 'cabin' : 'exterior'}.wav`)
  if (!response.ok) throw new Error(`${prefix} audio: ` + response.status)
  return ctx.decodeAudioData(await response.arrayBuffer())
}

// Decode only on demand. A late response can populate the cache but cannot
// start playback after the player has left street level or changed cameras.
export function createEngineSound(audio, load = loadBank, rnd = Math.random) {
  const banks = new Map()
  let active = null
  function request(ctx, key, cabin, kind) {
    const bank = { buffer: null, retry: Infinity }
    banks.set(key, bank)
    load(ctx, cabin, kind).then(buffer => { bank.buffer = buffer }).catch(err => {
      console.warn(err)
      bank.retry = ctx.currentTime + 10
    })
  }
  return {
    update(car, cabin = false, distance = 0) {
      const bus = car && distance < 45 && audio()
      if (!bus) {
        active?.stop()
        active = null
        return
      }
      const kind = car.kind === 'supra' ? 'supra' : 'm5'
      const key = kind + ':' + (+cabin)
      const bank = banks.get(key)
      if (!bank || bus.ctx.currentTime >= bank.retry) request(bus.ctx, key, cabin, kind)
      if (bank?.buffer && (active?.cabin !== cabin || active?.kind !== kind)) {
        active?.stop()
        active = build(bus, cabin, kind, bank.buffer, car.box, rnd)
      }
      active?.update(car, distance)
    },
  }
}
