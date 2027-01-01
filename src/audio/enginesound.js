// The same throttle and gear events drive the sound and the flames. Keep the
// listener independent of the gearbox so the camera can move into the cabin,
// and support distinct recorded banks and acoustics per drivable vehicle (M5, Supra, S1000RR).
// The Avant's V6 fires as often a turn as the Supra's six in line: it runs on that one's bank, a little lower and softer, with no turbo.
// The Passat's four cylinders fire two thirds as often as six: lower still, and quieter.
import m5Layout from './m5bank.json'
import supraLayout from './suprabank.json'
import s1000rrLayout from './s1000rrbank.json'
import { LOOP_RPM, motorBuffer } from './motorloop.js'
import { LEAD, gain, loopVoices, parseBank } from './enginebank.js'
import { drivetrain } from '../world/m5drive.js'
import { carSpec, KMH } from '../world/walk.js'

const BANKS = {
  m5: parseBank(m5Layout),
  supra: parseBank(supraLayout),
  s1000rr: parseBank(s1000rrLayout),
}
// Few revs: under this many the recordings are a hum too low for most speakers, and the engine is filled out with motorloop.js's
const FULL = 3400
// whose recordings each vehicle has, how much lower they are played and how far the top is taken off them
const VOICES = {
  m5: { bank: 'm5' },
  supra: { bank: 'supra' },
  avant: { bank: 'supra', pitch: .88, soft: .55, turbo: 0 },
  passat: { bank: 'supra', pitch: .72, soft: .3, turbo: .5 },
  s1000rr: { bank: 's1000rr', turbo: 0 },
}
const voiceOf = kind => VOICES[kind] ?? VOICES.m5

function build({ ctx, out, noise }, cabin, kind, buffer, boxAtEntry, rnd) {
  const { bank: from, pitch = 1, soft = 1, turbo: blown = 1 } = voiceOf(kind), bank = BANKS[from], D = drivetrain(kind), C = carSpec(kind)
  const isSupra = from === 'supra', isMoto = from === 's1000rr', noFill = isSupra || isMoto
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
  const road = air(cabin ? (isMoto ? 420 : isSupra ? 185 : 165) : (isMoto ? 560 : 530), .6)
  const turbo = air(isSupra ? 1700 : 1800, isSupra ? 1.8 : 2)
  // Narrow, moving resonances carry tyre squeal. Loose surfaces trade
  // that pitched sound for a wider gravel crunch or snow scrub.
  const scrub = air(900, 16), grit = air(2300, .8)
  // Hybrid electric motor whine for the M5 only; pure ICE Supra and S1000RR rely on their recorded banks.
  const motor = noFill ? null : ctx.createOscillator()
  const whine = noFill ? null : gain(ctx, master)
  if (motor) {
    motor.connect(whine)
    motor.start()
  }

  const intake = ctx.createBiquadFilter()
  intake.type = 'lowpass'
  intake.Q.value = -.5
  intake.connect(master)

  const { blend, stop: stopLoops } = loopVoices(ctx, intake, buffer, idle, D.idle * pitch)

  // (M5 only: below FULL revs its recorded bank lies almost wholly below what a small speaker plays;
  // the Supra, Avant and S1000RR banks already carry real low-rev harmonics)
  const few = noFill ? null : ctx.createBufferSource()
  const fewLevel = few ? gain(ctx, intake) : null
  if (few) {
    const over = ctx.createBiquadFilter()
    over.type = 'highpass'
    over.frequency.value = 170
    few.buffer = motorBuffer(ctx, { cylinders: 8, body: .8 })
    few.loop = true
    few.connect(over).connect(fewLevel)
    few.start()
  }

  // The Supra's pops were recorded close to its pipes, with far more treble than the M5's: as they are, they crackle
  const pipe = isSupra && !cabin ? ctx.createBiquadFilter() : master
  if (pipe !== master) {
    pipe.type = 'lowpass'
    pipe.frequency.value = 1400
    pipe.Q.value = -3
    pipe.connect(master)
  }

  let previous = -1
  function pop(box, t) {
    const source = ctx.createBufferSource(), level = gain(ctx, pipe)
    let index = Math.floor(rnd() * (layout.pops - (previous >= 0 ? 1 : 0)))
    if (previous >= 0 && index >= previous) index++
    previous = index
    source.buffer = buffer
    source.playbackRate.value = (isMoto ? .96 : isSupra ? .92 : .89) + .22 * rnd()
    level.gain.value = box.intensity * (isMoto ? .88 : isSupra ? .94 : 1.12)
    source.connect(level)
    source.start(t, popStart + index * layout.popSeconds, layout.popSeconds)
    if (box.thump) {
      // Short low-frequency pressure pulse under a loaded upshift.
      const thud = ctx.createBufferSource(), low = ctx.createBiquadFilter()
      thud.buffer = buffer
      low.type = 'lowpass'
      low.frequency.value = isMoto ? 240 : isSupra ? 195 : 165
      thud.playbackRate.value = isMoto ? .82 : isSupra ? .75 : .68
      thud.connect(low).connect(level)
      thud.start(t, popStart + index * layout.popSeconds, layout.popSeconds)
    }
  }

  function update(car, distance) {
    const { box } = car, t = ctx.currentTime + LEAD
    if (distance !== lastDistance) {
      lastDistance = distance
      const volumeScale = (cabin ? (isMoto ? .84 : isSupra ? .76 : .72) : 1) / (1 + distance * distance / 36)
      master.gain.setTargetAtTime(volumeScale, t, .055)
    }
    const speed = Math.min(1, Math.abs(car.v) / C.top)
    const revs = box.rpm / D.redline, rpm = box.rpm * pitch, load = box.load * (1 - box.cut)
    intake.frequency.setTargetAtTime(
      isMoto
        ? (cabin ? 1800 : 2200) + load * (cabin ? 4200 : 12000) + revs * 3200
        : (cabin ? (isSupra ? 700 : 640) : (isSupra ? 1050 : 950)) +
          load * soft * (cabin ? (isSupra ? 2500 : 2300) : (isSupra ? 10000 : 9600)) + revs * (isSupra ? 1050 : 900),
      t, .04,
    )
    const loose = car.surface !== 'asphalt', snow = car.winter
    const rolling = Math.sqrt(speed), slip = Math.max(car.skid * Math.min(1, speed * 12), car.spin || 0)
    // A brief chirp as launch control hooks up over the first 24 km/h.
    const kmh = car.v * KMH
    const chirp = box.launch && box.drive > 0 && kmh > 0 && kmh < 24
      ? .68 * Math.sin(Math.PI * kmh / 24) : 0
    const squeal = Math.max(slip, chirp, car.chirp * 4)
    road.filter.frequency.setTargetAtTime((cabin ? (isMoto ? 420 : isSupra ? 185 : 165) : (isMoto ? 560 : 530)) * (1 + car.wet - .42 * snow), t, .12)
    road.level.gain.setTargetAtTime(rolling ** 1.5 * 1.35 * ((isMoto ? .09 : isSupra ? .11 : .1) + (isMoto ? .34 : .26) * speed + .1 * car.wet), t, .15)
    scrub.filter.frequency.setTargetAtTime(740 + 380 * squeal + 180 * speed + 35 * Math.sin(37 * t), t, .025)
    scrub.level.gain.setTargetAtTime(squeal * (loose ? .22 : 1) * (1 - .8 * snow) * (cabin ? .78 : 1.65), t, .04)
    grit.filter.frequency.setTargetAtTime((car.surface === 'ground' ? 510 : 2100) * (cabin ? .48 : 1) * (1 - .62 * snow), t, .1)
    grit.level.gain.setTargetAtTime((rolling + slip) * (loose ? .24 : car.split ? .14 : .095 * (car.wet + snow)), t, .065)
    if (noFill) {
      turbo.filter.frequency.setTargetAtTime(1400 + 2600 * revs, t, .1)
      turbo.level.gain.setTargetAtTime(blown * box.boost * revs ** 2 * (cabin ? .022 : .065), t, .12)
    } else {
      turbo.filter.frequency.setTargetAtTime(1500 + 3000 * revs, t, .1)
      turbo.level.gain.setTargetAtTime(box.boost * revs ** 2 * (cabin ? .025 : .085), t, .12)
      motor.frequency.setTargetAtTime(190 + speed * 2100, t, .04)
      whine.gain.setTargetAtTime((box.motor * 3 + box.regen * .35) * Math.max(0, 1 - speed * 3) * (cabin ? .019 : .009), t, .05)
    }

    const lift = Math.min(1, Math.max(0, (rpm - (isMoto ? 1600 : 950)) / (isMoto ? 800 : 500))) * Math.max(0, 1 - load * 1.4)
    const volume = (.32 + .38 * revs + .45 * load) * (isMoto ? 1.15 : isSupra ? 1.12 : 1.2) * (1 - .45 * box.cut)
    blend(power, 0, rpm, lift > .995 ? 0 : volume * (1 - lift), t)
    blend(coast, 2, rpm, volume * lift, t)
    if (few) {
      few.playbackRate.setTargetAtTime(rpm / LOOP_RPM, t, .03)
      fewLevel.gain.setTargetAtTime(Math.min(1, Math.max(0, (FULL - rpm) / (FULL - 1300))) * (.55 + .75 * load) * (1 - .6 * box.cut), t, .05)
    }
    if (box.bangs > bangs) pop(box, t)
    bangs = box.bangs
  }
  function stop() {
    const t = ctx.currentTime + LEAD
    master.gain.setTargetAtTime(0, t, .025)
    stopLoops(t + .15)
    motor?.stop(t + .15)
    few?.stop(t + .15)
    turbo.source.stop(t + .15)
    road.source.stop(t + .15)
    grit.source.stop(t + .15)
    scrub.source.stop(t + .15)
  }
  return { update, stop, cabin, kind }
}

async function loadBank(ctx, cabin, kind = 'm5') {
  const prefix = voiceOf(kind).bank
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
      const kind = VOICES[car.kind] ? car.kind : 'm5', from = voiceOf(kind).bank
      const key = from + ':' + (+cabin)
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
