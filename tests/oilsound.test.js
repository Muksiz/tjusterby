// Level 1 (Välkommen till familjen) audio redesign tests: pure spatial acoustics (world/oil/oillisten.js),
// true 1/f pink-noise synthesis, smooth PeriodicWave harmonics, synthetic reverb impulse responses,
// continuous soundscape beds, exterior occlusion, cult choir phrasing, silent player movement (no
// footsteps or jumps, only the hands on a ladder), natural SFX library (audio/oilfx.js), and complete node disposal.
import { describe, expect, test } from 'bun:test'
import { buildImpulse, buildPinkNoise, createOilAudio } from '../src/audio/oilsound.js'
import { createOilFx } from '../src/audio/oilfx.js'
import { HORNS, createRideSound } from '../src/audio/ridesound.js'
import { HALL } from '../src/world/oil/oilcult.js'
import { CONTROL, lift, storyGround } from '../src/world/oil/oilground.js'
import { OFFICE } from '../src/world/oil/oilkeys.js'
import { bikeSurfaceAt, createOilListener, panTo, spatialOf } from '../src/world/oil/oillisten.js'
import { FLARE_AT, GATE_AT, SPAWN } from '../src/world/oil/oilplan.js'
import { LIFT } from '../src/world/oil/oilside.js'
import { STORE } from '../src/world/oil/oilstory.js'

// Lightweight deterministic Web Audio API mock that records every source, param change, and disconnect.
function fakeAudio() {
  const sources = [], nodes = [], params = []
  const param = (v = 0) => {
    const p = {
      value: v,
      target: v,
      setValueAtTime(x) { expect(Number.isFinite(x)).toBe(true); p.value = p.target = x },
      linearRampToValueAtTime(x) { expect(Number.isFinite(x)).toBe(true); p.value = p.target = x },
      exponentialRampToValueAtTime(x) { expect(Number.isFinite(x) && x > 0).toBe(true); p.value = p.target = x },
      setTargetAtTime(x) { expect(Number.isFinite(x)).toBe(true); p.value = p.target = x },
    }
    params.push(p)
    return p
  }
  const node = (kind, extra = {}) => {
    const n = {
      kind, connected: [], disconnected: false,
      connect(to) { n.connected.push(to); return to },
      disconnect() { n.disconnected = true },
      ...extra,
    }
    nodes.push(n)
    return n
  }
  const ctx = {
    sampleRate: 22050,
    currentTime: 0,
    createBuffer(ch, len) {
      const data = Array.from({ length: ch }, () => new Float32Array(len))
      return { numberOfChannels: ch, length: len, getChannelData: i => data[i] }
    },
    createPeriodicWave(real, imag) {
      return { real, imag, periodic: true }
    },
    createGain: () => node('gain', { gain: param(1) }),
    createBiquadFilter: () => node('filter', { type: 'lowpass', frequency: param(1000), Q: param(1), gain: param(0) }),
    createStereoPanner: () => node('panner', { pan: param(0) }),
    createConvolver: () => node('convolver', { buffer: null }),
    createOscillator() {
      const o = node('osc', {
        type: 'sine', wave: null, frequency: param(440), detune: param(0), started: false, stopped: null,
        setPeriodicWave(w) { o.type = 'custom'; o.wave = w },
        start() { o.started = true },
        stop(t = 0) { o.stopped = t },
      })
      sources.push(o)
      return o
    },
    createBufferSource() {
      const s = node('buf', {
        buffer: null, loop: false, started: false, stopped: null,
        start() { s.started = true },
        stop(t = 0) { s.stopped = t },
      })
      sources.push(s)
      return s
    },
  }
  const sfx = ctx.createGain(), amb = ctx.createGain()
  const noise = ctx.createBuffer(1, 22050), brown = ctx.createBuffer(1, 22050)
  return { ctx, bus: { ctx, sfx, amb, noise, brown }, sources, nodes, params }
}

describe('oillisten spatial acoustics & environment classification', () => {
  test('panTo follows right-handed yaw signs on both left and right sides', () => {
    // Facing north (yaw = 0): right is (+1, 0) = +x
    expect(panTo(0, 0, 1, 0, 20, 0)).toBeCloseTo(1, 3)
    expect(panTo(0, 0, 1, 0, -20, 0)).toBeCloseTo(-1, 3)
    expect(panTo(0, 0, 1, 0, 0, -20)).toBeCloseTo(0, 3)
    // Facing south (yaw = PI): right is (-1, 0) = -x
    expect(panTo(0, 0, -1, 0, 20, 0)).toBeCloseTo(-1, 3)
    expect(panTo(0, 0, -1, 0, -20, 0)).toBeCloseTo(1, 3)
    // Core radius softens panning right over the listener
    expect(Math.abs(panTo(0, 0, 1, 0, 1, 0, 4))).toBeLessThan(.3)
  })

  test('spatialOf attenuates monotonically with distance and cuts off at maxDist', () => {
    const near = spatialOf(0, 0, 0, 1, 0, 8, 0, 0, 10, 100)
    const mid = spatialOf(0, 0, 0, 1, 0, 30, 0, 0, 10, 100)
    const far = spatialOf(0, 0, 0, 1, 0, 120, 0, 0, 10, 100)
    expect(near.gain).toBeGreaterThan(mid.gain)
    expect(mid.gain).toBeGreaterThan(0)
    expect(far.gain).toBe(0)
    expect(near.pan).toBeGreaterThan(.8)
  })

  test('classifies every major acoustic space, occlusion, room tone, and bike tyre surface', () => {
    storyGround(true)
    const L = createOilListener({ steams: [{ x: 10, y: 2, z: 10 }], hasBurner: true, day: false })

    // 1. Outdoor refinery road vs verge (bicycle tyre surface)
    const s1 = L.sample({ eye: { x: SPAWN.x, y: 1.7, z: SPAWN.z }, yaw: 0 })
    expect(s1.space).toBe('outdoor')
    expect(s1.reverb).toBe('yard')
    expect(s1.occlusion).toBe(0)
    expect(s1.plant.level).toBeGreaterThan(.15)
    expect(bikeSurfaceAt(GATE_AT.x + 9, GATE_AT.z)).toBe('asphalt')
    expect(bikeSurfaceAt(SPAWN.x, SPAWN.z)).toBe('grass')

    // Zero-allocation reuse of scape object
    const s1b = L.sample({ eye: { x: SPAWN.x + 1, y: 1.7, z: SPAWN.z }, yaw: 0 })
    expect(s1b).toBe(s1)

    // 2. High altitude on the flare tower
    const fl = FLARE_AT[0]
    const sHigh = L.sample({ eye: { x: fl.x, y: fl.y, z: fl.z }, yaw: 0 })
    expect(sHigh.space).toBe('high')
    expect(sHigh.wind.high).toBeGreaterThan(.8)
    expect(sHigh.flare.level).toBeGreaterThan(.7)

    // 3. Inside Warehouse 5 (Lager 5): cavernous metal hall & roof rain
    const wx = (STORE.x0 + STORE.x1) / 2, wz = (STORE.z0 + STORE.z1) / 2
    const sWh = L.sample({ eye: { x: wx, y: 1.7, z: wz }, yaw: 0, weather: { rain: 1, thunder: 0 } })
    expect(sWh.space).toBe('warehouse')
    expect(sWh.reverb).toBe('metal')
    expect(sWh.room.kind).toBe('warehouse')
    expect(sWh.occlusion).toBeGreaterThan(.6)
    expect(sWh.rain.roof).toBeGreaterThan(.8)

    // 4. Inside Control Building
    const sCtrl = L.sample({ eye: { x: CONTROL.x, y: lift(CONTROL.x, CONTROL.z) + 1.8, z: CONTROL.z }, yaw: 0 })
    expect(sCtrl.space).toBe('indoor')
    expect(sCtrl.room.kind).toBe('control')
    expect(sCtrl.occlusion).toBeGreaterThan(.7)

    // 5. Inside 1987 Old Office (dry room)
    const oy = lift(OFFICE.x, OFFICE.z) + OFFICE.floor
    const sOld = L.sample({ eye: { x: OFFICE.x, y: oy + 1.7, z: OFFICE.z }, yaw: 0 })
    expect(sOld.space).toBe('oldoffice')
    expect(sOld.reverb).toBe('dry')
    expect(sOld.room.kind).toBe('oldoffice')

    // 6. Van & driveable tanker cab interior vs chase camera exterior
    const van = { kind: 'van', x: SPAWN.x, y: 0, z: SPAWN.z, v: 10 }
    const sCab = L.sample({ eye: { x: SPAWN.x, y: 1.7, z: SPAWN.z }, yaw: 0, ride: van, outside: false })
    expect(sCab.space).toBe('cab')
    expect(sCab.occlusion).toBeGreaterThan(.5)
    const truck = { kind: 'truck', x: SPAWN.x, y: 0, z: SPAWN.z, v: 8 }
    const sTruckCab = L.sample({ eye: { x: SPAWN.x, y: 2.5, z: SPAWN.z }, yaw: 0, ride: truck, outside: false })
    expect(sTruckCab.space).toBe('cab')
    expect(sTruckCab.occlusion).toBeGreaterThan(.5)
    const sChase = L.sample({ eye: { x: SPAWN.x, y: 2.8, z: SPAWN.z + 5 }, yaw: 0, ride: van, outside: true })
    expect(sChase.space).toBe('outdoor')
    expect(sChase.occlusion).toBe(0)

    // 7. Subterranean Cult Hall (stone vault, refinery completely silenced, abyss + choir active)
    const mission = {
      under: true,
      cult: { open: true, dark: false, kneeling: false, knelt: 0, bow: 0, power: 1 },
      tub: { active: false, v: 0, a: 0, air: false },
      liftState: { moving: false, dir: 0, y: 0 },
    }
    const sCult = L.sample({ eye: { x: HALL.x, y: HALL.y + 1.7, z: HALL.z + 3 }, yaw: 0, mission })
    expect(sCult.space).toBe('cult')
    expect(sCult.reverb).toBe('stone')
    expect(sCult.occlusion).toBe(1)
    expect(sCult.plant.level).toBe(0)
    expect(sCult.flare.level).toBe(0)
    expect(sCult.cult.level).toBeGreaterThan(.6)
    expect(sCult.cult.abyss).toBeGreaterThan(.4)

    // 8. Candles blown out in the cult hall -> choir cuts to 0 while dark flag stays true
    mission.cult.dark = true
    const sDark = L.sample({ eye: { x: HALL.x, y: HALL.y + 1.7, z: HALL.z }, yaw: 0, mission })
    expect(sDark.cult.level).toBe(0)
    expect(sDark.cult.dark).toBe(true)
  })

  test('no continuous sound plays on the ground away from its source, and the wind only high up', () => {
    storyGround(true)
    const L = createOilListener(), beds = s => [s.flare.level, s.steam.level, s.cooler.level, s.sea.level, s.sea.ship, s.forest.level, s.wind.level, s.truck.level]
    for (const p of [SPAWN, GATE_AT]) expect(beds(L.sample({ eye: { x: p.x, y: 1.7, z: p.z } }))).toEqual(Array(8).fill(0))
    // the button at the flares is still heard from there
    expect(L.sample({ eye: { x: SPAWN.x, y: 1.7, z: SPAWN.z }, surge: 1 }).flare.level).toBeGreaterThan(.5)
    const fl = FLARE_AT[0]
    expect(L.sample({ eye: { x: fl.x, y: 1.7, z: fl.z } }).flare.level).toBeGreaterThan(.2)
    expect(L.sample({ eye: { x: SPAWN.x, y: 40, z: SPAWN.z } }).wind.level).toBeGreaterThan(.7)
  })

  test('tracks live moving tankers, bicycle, oil-drum shortcut, tower lift, and day/night flares', () => {
    const L = createOilListener({ day: false })
    const Lday = createOilListener({ day: true })
    const fl = FLARE_AT[0]
    const nFlare = L.sample({ eye: { x: fl.x + 25, y: 2, z: fl.z }, yaw: 0 }).flare.level
    const dFlare = Lday.sample({ eye: { x: fl.x + 25, y: 2, z: fl.z }, yaw: 0 }).flare.level
    expect(nFlare).toBeGreaterThan(dFlare * 2)

    // Moving tanker passing on the right side and braking
    const trucks = [
      { out: true, x: SPAWN.x + 2, z: SPAWN.z, v: 8, brake: false },
      { out: false, x: SPAWN.x + 12, z: SPAWN.z, v: 6, brake: true },
    ]
    const sTr = L.sample({ eye: { x: SPAWN.x, y: 1.7, z: SPAWN.z }, yaw: 0, trucks })
    expect(sTr.truck.level).toBeGreaterThan(.5)
    expect(sTr.truck.pan).toBeGreaterThan(.8)
    expect(sTr.truck.speed).toBeCloseTo(.6, 2)
    expect(sTr.truck.braking).toBe(true)

    // Bicycle, tub, and tower lift states
    const bike = { kind: 'bike', x: SPAWN.x, y: 0, z: SPAWN.z, v: 7 }
    const mission = {
      under: false, cult: null,
      tub: { active: true, v: 22, a: .5, air: false },
      liftState: { moving: true, dir: 1, y: 12 },
    }
    const sMix = L.sample({ eye: { x: LIFT.x - 6, y: 12, z: LIFT.z }, yaw: 0, ride: bike, pedaling: true, mission })
    expect(sMix.bike.speed).toBeGreaterThan(.6)
    expect(sMix.bike.pedaling).toBe(true)
    expect(sMix.tub.active).toBe(true)
    expect(sMix.tub.speed).toBeGreaterThan(.7)
    expect(sMix.lift.moving).toBe(true)
    expect(sMix.lift.pan).toBeGreaterThan(.6)
  })
})

describe('oilsound natural engine, pink noise, reverb bank, SFX library, and clean disposal', () => {
  test('buildPinkNoise produces finite, warm 1/f-tilted noise without harsh white fizz', () => {
    const { ctx } = fakeAudio()
    const buf = buildPinkNoise(ctx, 1)
    expect(buf.numberOfChannels).toBe(1)
    expect(buf.length).toBe(ctx.sampleRate)
    const d = buf.getChannelData(0)
    let lowE = 0, highE = 0, lp = 0
    for (let i = 1; i < d.length; i++) {
      expect(Number.isFinite(d[i])).toBe(true)
      lp = lp * .92 + d[i] * .08
      const hp = d[i] - d[i - 1]
      lowE += lp * lp
      highE += hp * hp
    }
    expect(lowE).toBeGreaterThan(.5)
    // True pink noise carries significantly more warm low-frequency energy than sample-to-sample hiss
    expect(lowE).toBeGreaterThan(highE * .25)
  })

  test('buildImpulse creates finite stereo non-zero impulse responses for all three spaces', () => {
    const { ctx } = fakeAudio()
    for (const kind of ['yard', 'metal', 'stone']) {
      const buf = buildImpulse(ctx, kind)
      expect(buf.numberOfChannels).toBe(2)
      expect(buf.length).toBeGreaterThan(ctx.sampleRate * .5)
      const L = buf.getChannelData(0), R = buf.getChannelData(1)
      let eL = 0, eR = 0, diff = 0
      for (let i = 0; i < L.length; i++) {
        expect(Number.isFinite(L[i])).toBe(true)
        expect(Number.isFinite(R[i])).toBe(true)
        eL += L[i] * L[i]; eR += R[i] * R[i]; diff += Math.abs(L[i] - R[i])
      }
      expect(eL).toBeGreaterThan(.01)
      expect(eR).toBeGreaterThan(.01)
      expect(diff).toBeGreaterThan(.01) // stereo decorrelated
    }
  })

  test('nothing that loops gets out at the start of the level, past its fader through the reverb either', () => {
    storyGround(true)
    const { bus, sources } = fakeAudio(), engine = createOilAudio(() => bus), L = createOilListener()
    // the looping sources that reach a bus without passing a gain at zero
    const heard = () => sources.filter(s => {
      const seen = new Set(), next = [s]
      for (const n of next) {
        if (n === bus.sfx || n === bus.amb) return true
        if (seen.has(n) || !n.connected || n.kind === 'gain' && n.gain.value === 0) continue
        seen.add(n); next.push(...n.connected)
      }
      return false
    }).length
    engine.update(L.sample({ eye: { x: SPAWN.x, y: 1.7, z: SPAWN.z } }))
    expect(heard()).toBe(0)
    const mission = { under: true, cult: { open: true, dark: false, power: 1 } }
    engine.update(L.sample({ eye: { x: HALL.x, y: HALL.y + 1.7, z: HALL.z + 3 }, mission }))
    expect(heard()).toBeGreaterThan(5)
    engine.dispose()
  })

  test('stays idle when muted, builds lazily with soft waveforms, stays silent on player movement, and disposes cleanly', () => {
    let unlocked = false
    const fake = fakeAudio()
    const engine = createOilAudio(() => unlocked ? fake.bus : null)
    const L = createOilListener({ steams: [{ x: SPAWN.x + 2, y: 2, z: SPAWN.z }] })

    // Before unlock: no nodes created, safe no-ops
    engine.update(L.sample({ eye: { x: SPAWN.x, y: 1.7, z: SPAWN.z }, yaw: 0 }), .016)
    engine.play('shutter')
    expect(engine.active).toBe(false)
    expect(fake.sources.length).toBe(0)

    // Unlock audio -> lazily constructs graph
    unlocked = true
    storyGround(true)
    engine.update(L.sample({ eye: { x: SPAWN.x, y: 1.7, z: SPAWN.z }, yaw: 0 }), .016)
    expect(engine.active).toBe(true)
    const loopingCount = fake.sources.length
    expect(loopingCount).toBeGreaterThan(20)
    engine.update(L.sample({ eye: { x: FLARE_AT[0].x, y: 1.7, z: FLARE_AT[0].z }, yaw: 0 }), .016)
    expect(engine.levels().flare).toBeGreaterThan(0)

    // Step into Warehouse 5 -> reverb shifts to metal, occlusion tightens
    const wx = (STORE.x0 + STORE.x1) / 2, wz = (STORE.z0 + STORE.z1) / 2
    engine.update(L.sample({ eye: { x: wx, y: 1.7, z: wz }, yaw: 0 }), .016)
    expect(engine.levels().space).toBe('warehouse')

    // Descend to Cult Hall -> choir & abyss come alive, the flares outside drop to 0, phrasing advances over time
    const mission = { under: true, cult: { open: true, dark: false, kneeling: false, knelt: 0, bow: 0, power: 1 } }
    for (let i = 0; i < 40; i++) {
      fake.ctx.currentTime += .2
      engine.update(L.sample({ eye: { x: HALL.x, y: HALL.y + 1.7, z: HALL.z + 3 }, yaw: 0, mission }), .2)
    }
    expect(engine.levels().cult).toBeGreaterThan(.1)
    expect(engine.levels().abyss).toBeGreaterThan(.06)
    expect(engine.levels().flare).toBe(0)

    // Kneel + bow, then candles blown out -> dread sub-pulse turns on, choir drops to 0
    mission.cult.kneeling = true; mission.cult.kneelT = 16; mission.cult.bow = .9
    engine.update(L.sample({ eye: { x: HALL.x, y: HALL.y + 1.7, z: HALL.z + 3 }, yaw: 0, mission }), .1)
    mission.cult.kneeling = false; mission.cult.bow = 0; mission.cult.dark = true
    engine.update(L.sample({ eye: { x: HALL.x, y: HALL.y + 1.7, z: HALL.z + 3 }, yaw: 0, mission }), .1)
    expect(engine.levels().cult).toBe(0)
    expect(engine.levels().dread).toBeGreaterThan(.08)

    // Braking tanker triggers one-shot airBrake on rising edge
    const beforeBrake = fake.sources.length
    const trucks = [{ out: false, x: SPAWN.x + 10, z: SPAWN.z, v: 5, brake: true }]
    engine.update(L.sample({ eye: { x: SPAWN.x, y: 1.7, z: SPAWN.z }, yaw: 0, trucks }), .05)
    expect(fake.sources.length).toBeGreaterThan(beforeBrake)

    // Out-of-range 3D sound (> 400 m away) is silently culled
    const beforeCulled = fake.sources.length
    engine.play('doorMotor', { x: STORE.x0, y: 3, z: STORE.door.z })
    expect(fake.sources.length).toBe(beforeCulled)

    // Walking, jumping, kneeling and wading make no sound (no-ops)
    const beforeBody = fake.sources.length
    for (const name of ['step', 'land', 'grating', 'grass', 'wade', 'splash', 'oilWade', 'oilSplash', 'kneel']) {
      engine.play(name)
    }
    expect(fake.sources.length).toBe(beforeBody)

    // Exercise every natural environment, story, cat, vehicle, minigame, and prop SFX
    const calls = [
      ['doorMotor', { x: SPAWN.x + 12, y: 3, z: SPAWN.z }],
      ['slam', { x: SPAWN.x + 12, y: 3, z: SPAWN.z }],
      ['stoneGrind'], ['blowOut'], ['nearer', 1], ['nearer', 5], ['relight'],
      ['shutter'], ['photoKeep'], ['cultSworn'], ['chime'], ['zip'], ['keys'], ['unlock'], ['page'], ['flareUp'],
      ['meow', .9, 'curious'], ['meow', .9, 'steal'], ['meow', .9, 'hungry'],
      ['meow', .9, 'scold'], ['meow', 1, 'startled'], ['meow', .8, 'happy', { x: SPAWN.x + 8, y: 1, z: SPAWN.z }],
      ['purr', .9], ['hiss', .9], ['barrelTip', 150, .9], ['catJump', .6],
      ['rung'], ['carDoor'], ['vanStart'], ['vanHorn'], ['truckHorn', { x: SPAWN.x + 15, y: 2, z: SPAWN.z }],
      ['airBrake', { pan: .4, gain: .8 }], ['bell'], ['freewheel'], ['lightSwitch'], ['tick'], ['bikeMount'], ['bump', .8],
      ['liftStart'], ['liftArrive'], ['raceStart'], ['raceGate'], ['win'],
      ['tubLaunch'], ['tubValveHit', 175], ['tubWhoosh', .9], ['tubSeam', .3], ['tubOffPipe'], ['sulphurLand'],
      ['rollBarrel', 9], ['pins', .8], ['gutter'], ['backWall'],
      ['poolHit', .8], ['poolClack', .7], ['poolPocket'], ['forkLift', true], ['forkLift', false],
      ['tank', 130, 1, { x: SPAWN.x + 12, y: 4, z: SPAWN.z }],
      ['speaker', 262, { x: SPAWN.x - 10, y: 4, z: SPAWN.z }],
      ['tankWrong'],
      ['coffee'], ['piano'], ['forge'], ['forklift'], ['switchgear'], ['campfire'],
      ['lathe'], ['bubble'], ['pumphouse'], ['peephole'], ['crudepumps'], ['water'],
      ['steelCreak', -.5, .6], ['distantGull', .3, .5],
      ['vaultDrip', 0, .5], ['controlRelay', .2], ['distantThunder', -.4],
    ]
    for (const [name, ...args] of calls) {
      const before = fake.sources.length
      engine.play(name, ...args)
      expect(fake.sources.length, name).toBeGreaterThan(before)
    }

    // Zero raw buzzing digital sawtooth or square oscillators anywhere in the level audio graph
    const harshOscs = fake.sources.filter(s => s.kind === 'osc' && (s.type === 'sawtooth' || s.type === 'square'))
    expect(harshOscs.length).toBe(0)

    // Dispose: every single looping & one-shot source has a stop time, root buses disconnected, inactive
    engine.dispose()
    expect(engine.active).toBe(false)
    expect(engine.levels()).toBeNull()
    for (const s of fake.sources) {
      expect(s.stopped).not.toBeNull()
    }
    const disconnectedCount = fake.nodes.filter(n => n.disconnected).length
    expect(disconnectedCount).toBeGreaterThanOrEqual(2)
  })
})

describe("Näste's vehicles out on the map (audio/ridesound.js)", () => {
  // how many notes and noises a moment in the vehicle starts
  const ride = (kind, more) => {
    const a = fakeAudio(), bus = { ctx: a.ctx, out: a.ctx.createGain(), noise: a.bus.noise, brown: a.bus.brown }
    let on = true
    const rides = createRideSound(() => on ? bus : null), car = { kind, v: 0, x: 0, z: 0, throttle: 0, braking: false, box: { honks: 3 }, ...more }
    rides.update(car)
    return { car, mute() { on = false }, step(change) { const was = a.sources.length; Object.assign(car, change); rides.update(car); return a.sources.length - was }, gone() { rides.update(null) } }
  }
  test('each has its horn or bell, once a press, and none sounds as one gets in', () => {
    for (const kind of Object.keys(HORNS)) {
      const r = ride(kind)
      expect(r.step({}), kind).toBe(0)
      expect(r.step({ box: { honks: 4 } }), kind).toBeGreaterThan(0); expect(r.step({}), kind).toBe(0)
      r.gone(); r.mute(); expect(r.step({ box: { honks: 5 } }), kind).toBe(0)
    }
  })
  test("the van's and the truck's horns are heard over the diesel one sits by: far louder than the bell, or another truck's in the yard", () => {
    const loudest = (name, opts) => {
      const { ctx, bus } = fakeAudio(), gain = ctx.createGain; let top = 0
      ctx.createGain = () => { const n = gain(), ramp = n.gain.exponentialRampToValueAtTime; n.gain.exponentialRampToValueAtTime = (v, t) => { top = Math.max(top, v); ramp(v, t) }; return n }
      createOilFx({ ctx, sfxOut: gain(), noiseBuf: bus.noise, pinkBuf: bus.noise, brownBuf: bus.brown }).play(name, opts)
      return top
    }
    for (const name of [HORNS.van, HORNS.truck]) expect(loudest(name), name).toBeGreaterThan(loudest(HORNS.bike) * 4)
    expect(loudest('truckHorn')).toBeGreaterThan(loudest('truckHorn', { pan: 0 }) * 3)
  })
  test("the truck's brakes let their air out as they are let go of when it has nearly stopped, the van's don't", () => {
    for (const [kind, v, heard] of [['truck', .5, true], ['truck', 9, false], ['van', .5, false]]) {
      const r = ride(kind, { v }); expect(r.step({ braking: true })).toBe(0); expect(r.step({ braking: false }) > 0, `${kind} ${v}`).toBe(heard)
    }
  })
  test('the bicycle ticks as it rolls, not as it is pedalled', () => {
    const r = ride('bike', { v: 2 })
    expect(r.step({ x: .3 })).toBeGreaterThan(0); expect(r.step({ x: .35 })).toBe(0); expect(r.step({ x: .9, throttle: 1 })).toBe(0)
  })
})
