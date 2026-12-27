// Director, camera choreography, lighting, and model inspection hooks for Arkivet 1975, Film 7 (Bensas dag).
// Goes with film.js, plan.js, bensa.js, animals.js, sets.js, and sound.js.
import { ease, mix, shoot } from '../arkivet-lib/reel.js'
import { clamp } from '../arkivet-lib/print.js'
import { createBensa } from './bensa.js'
import { createFox, createPike, createFrog } from './animals.js'
import {
  buildBasket,
  buildGate,
  buildRack,
  buildValve,
  buildConsole,
  buildLunch,
  buildFence,
  buildWagon,
  buildColumn,
  buildPond,
  buildPumphus,
  buildTank,
  buildStairs,
  buildBook,
} from './sets.js'
import { audio } from './sound.js'
import * as plan from './plan.js'
import config from './film.js'

const { sin, cos, PI } = Math
const TAU = PI * 2

// Inspectable hero and supporting models for `bun run inspect-model <name> --film arkivet-7-bensas-dag`
const models = {
  bensa(t) {
    const cat = createBensa()
    if (t >= 62 && t < 66) cat.pose({ mode: 'yawn', yawn: 0.85, breath: t })
    else if (t >= 54 && t < 56.5) cat.pose({ mode: 'pawPush', amount: 0.78, headYaw: 0.4, breath: t })
    else if (t >= 2.5 && t < 4.3) cat.pose({ mode: 'stretchFront', amount: 0.9, breath: t })
    else if (t >= 1.3 && t < 2.5) cat.pose({ mode: 'oneEye', amount: 0.7, leftEye: 1, rightEye: 0, breath: t })
    else cat.pose({ mode: 'sit', headYaw: 0.25, tailUp: 0.6, breath: t })
    return cat.root
  },
  fox(t) {
    const f = createFox()
    f.pose({ phase: t, walkAmp: 0.5, nod: 0.2, headYaw: 0.15 })
    return f.root
  },
  pike() {
    return createPike()
  },
  frog(t) {
    const fr = createFrog()
    fr.pose(t)
    return fr.root
  },
}

export const init = size => shoot(size, config, plan, build, { shadows: true, env: true, audio, models })

function build(stage) {
  const sBasket = buildBasket(stage)
  const sGate = buildGate(stage)
  const sRack = buildRack(stage)
  const sValve = buildValve(stage)
  const sConsole = buildConsole(stage)
  const sLunch = buildLunch(stage)
  const sFence = buildFence(stage)
  const sWagon = buildWagon(stage)
  const sColumn = buildColumn(stage)
  const sPond = buildPond(stage)
  const sPumphus = buildPumphus(stage)
  const sTank = buildTank(stage)
  const sStairs = buildStairs(stage)
  const sBook = buildBook(stage)

  // One hero Bensa instance moved cleanly into whichever set is active on each frame
  const bensa = createBensa()
  const placeBensa = (set, x, y, z, ry = 0) => {
    if (bensa.root.parent !== set) set.add(bensa.root)
    bensa.root.visible = true
    bensa.root.position.set(x, y, z)
    bensa.root.rotation.set(0, ry, 0)
  }

  return ({ view, name, t, p, u }) => {
    switch (name) {
      case 'basket': {
        placeBensa(sBasket.g, 0, 0.12, 0.02, -0.42)
        if (u < 1.35) {
          bensa.pose({ mode: 'sleep', leftEye: 0, rightEye: 0, breath: t })
        } else if (u < 2.55) {
          const lOpen = ease((u - 1.35) / 0.55)
          const rOpen = ease((u - 1.95) / 0.52)
          bensa.pose({ mode: 'oneEye', amount: lOpen, leftEye: lOpen, rightEye: rOpen, headYaw: 0.18 * lOpen, breath: t })
        } else if (u < 4.25) {
          const st = sin(clamp((u - 2.55) / 1.7) * PI)
          bensa.pose({ mode: 'stretchFront', amount: st, leftEye: 0.75, rightEye: 0.75, breath: t })
        } else {
          const st = sin(clamp((u - 4.25) / 1.55) * PI)
          bensa.pose({ mode: 'stretchBack', amount: st, leftEye: 1, rightEye: 1, breath: t })
        }
        return view(sBasket.g, mix([0.84, 0.34, 1.12], [0.76, 0.36, 1.18], ease(p)), [-0.08, 0.26, -0.02], 42, {
          sunDir: [0.65, 0.52, 0.55],
          shadowCenter: [0, 0.2, 0],
          shadowRange: 4.5,
          warmth: 0.45,
          focus: 1 / 1.35,
          iris: 1.4,
          haze: 0.0018,
        })
      }

      case 'gate': {
        sGate.barrier.rotation.x = -ease(p * 1.8) * 1.32
        const z = -1.45 + p * 3.1
        placeBensa(sGate.g, -0.15, 0, z, -PI / 2)
        bensa.pose({ mode: 'walk', phase: t * 0.9, tailUp: 0.8, tailWag: t, headYaw: 0.15, breath: t })
        return view(sGate.g, mix([2.5, 0.27, 1.82], [2.25, 0.28, 2.05], ease(p)), [-0.85, 0.68, -0.4], 46, {
          sunDir: [0.55, 0.68, 0.48],
          shadowCenter: [-1, 0.5, 0],
          shadowRange: 14,
          warmth: 0.32,
          haze: 0.0022,
        })
      }

      case 'rack': {
        // Puffing steam trap every 1.4 s (*pff*)
        const puffCycle = (u + 0.3) % 1.4
        const puffLife = clamp(puffCycle / 0.55)
        sRack.puffs.forEach((m, i) => {
          const a = clamp((puffCycle - i * 0.04) / 0.48)
          m.visible = a > 0 && a < 1
          m.position.set(sin(i * 1.7) * 0.06 * a, a * 0.45 + i * 0.02, cos(i * 2.1) * 0.06 * a)
          m.scale.setScalar(0.5 + a * 1.45)
        })
        sRack.worker.g.position.x = -2.8 + p * 5.8
        sRack.worker.walk(t * 4.5)
        // Bensa walks along top of warm insulated pipe, pausing to stalk the puffing steam trap
        const walkP = ease(clamp(p / 0.62)) * 0.72 + ease(clamp((p - 0.78) / 0.22)) * 0.28
        const bx = -1.75 + walkP * 2.35
        placeBensa(sRack.g, bx, 0.27, 0, 0)
        const stalking = p > 0.52 && p < 0.84
        bensa.pose({
          mode: stalking ? 'sit' : 'walk',
          phase: t * 0.95,
          tailUp: stalking ? 0.35 : 0.78,
          tailWag: t * (stalking ? 1.8 : 0.9),
          headYaw: stalking ? -0.58 : -0.18 * puffLife,
          headPitch: stalking ? 0.14 : 0,
          breath: t,
        })
        return view(sRack.g, mix([1.95, 0.54, 1.38], [1.72, 0.48, 1.24], ease(p)), [0.22, 0.52, -0.02], 46, {
          sunDir: [0.48, 0.74, 0.48],
          shadowCenter: [0, 0.5, 0],
          shadowRange: 10,
          warmth: 0.28,
          haze: 0.0024,
        })
      }

      case 'valve': {
        sValve.passer.g.position.x = -2.4 + p * 4.8
        sValve.passer.walk(t * 4.2)
        placeBensa(sValve.g, -0.34, 0, 0.04, 0.12)
        const rub = sin(u * 2.6)
        bensa.pose({
          mode: 'walk',
          phase: 0,
          leftEye: 0.45,
          rightEye: 0.45,
          headYaw: 0.18 + rub * 0.24,
          headPitch: 0.08 + rub * 0.12,
          headRoll: 0.25 + rub * 0.16,
          tailUp: 0.92,
          tailWag: t,
          breath: t,
        })
        return view(sValve.g, mix([-0.92, 0.29, 0.94], [-0.82, 0.3, 0.86], ease(p)), [-0.1, 0.31, 0.0], 40, {
          sunDir: [0.5, 0.72, 0.48],
          shadowCenter: [0, 0.3, 0],
          shadowRange: 6,
          warmth: 0.34,
          focus: 1 / 1.22,
          iris: 1.5,
        })
      }

      case 'console': {
        const lifted = ease((u - 3.0) / 1.35)
        // Gentle 2 Hz alarm beacon while Bensa lies on the switches; stops cleanly when lifted!
        const alarmOn = u < 3.15
        const pulse = alarmOn ? (sin(t * 2.0 * TAU) > 0 ? 1 : 0.15) : 0
        sConsole.beaconMat.emissiveIntensity = pulse * 3.8
        sConsole.alarmLight.intensity = pulse * 2.2
        sConsole.op.g.position.set(-0.32 + lifted * 0.22, 0, 0.92 - ease(clamp((u - 2.3) / 0.8)) * 0.22)
        sConsole.op.arms[0].rotation.x = -0.35 - ease(clamp((u - 2.4) / 0.7)) * 0.95
        sConsole.op.arms[1].rotation.x = -0.35 - ease(clamp((u - 2.4) / 0.7)) * 0.95

        placeBensa(sConsole.g, 0.04, 0.85 + lifted * 0.42, 0.02 + lifted * 0.24, -0.35)
        bensa.pose({
          mode: 'loaf',
          leftEye: lifted > 0.2 ? 0.95 : 0.42,
          rightEye: lifted > 0.2 ? 0.95 : 0.42,
          headYaw: 0.2,
          breath: t,
        })
        return view(sConsole.g, mix([1.15, 1.18, 1.26], [1.05, 1.24, 1.34], ease(p)), [0.12, 1.04, -0.14], 44, {
          sunDir: [0.35, 0.65, 0.65],
          shadowCenter: [0, 0.9, 0],
          shadowRange: 5,
          warmth: 0.25,
          haze: 0.0012,
        })
      }

      case 'lunch': {
        const showPike = u >= 5.6
        sLunch.kibbleBowl.visible = !showPike
        sLunch.pikeTray.visible = showPike
        const cookStep = u < 4.5 ? 0 : u < 5.5 ? ease((u - 4.5) / 0.9) : 1 - ease((u - 5.5) / 0.8)
        sLunch.cook.position.z = -0.22 - cookStep * 0.55
        sLunch.cookArm.rotation.x =
          -0.25 - (u < 1.2 ? (1 - ease(u / 1.2)) * 0.8 : u > 5.5 && u < 6.6 ? sin(((u - 5.5) / 1.1) * PI) * 0.85 : 0)

        placeBensa(sLunch.g, 0.48, 0, 0.45, PI - 0.35)
        // Deadpan triple-take: look at dry kibble -> look up at cook -> look back at kibble -> perk up for pike!
        let pitch = -0.34
        let yaw = 0.25
        if (u >= 2.2 && u < 3.6) {
          const up = ease((u - 2.2) / 0.5) * (1 - ease((u - 3.1) / 0.5))
          pitch = -0.34 + up * 0.78
          yaw = 0.25 - 0.35 * up
        } else if (showPike) {
          pitch = -0.14
          yaw = 0.28
        }
        bensa.pose({
          mode: 'sit',
          headPitch: pitch,
          headYaw: yaw,
          tailUp: showPike ? 0.65 : 0.1,
          tailWag: showPike ? t * 1.8 : t * 0.4,
          breath: t,
        })
        return view(sLunch.g, mix([-0.42, 0.28, 1.52], [-0.36, 0.3, 1.44], ease(p)), [0.16, 0.3, 0.32], 42, {
          sunDir: [0.52, 0.74, 0.42],
          shadowCenter: [0, 0.3, 0.3],
          shadowRange: 5.5,
          warmth: 0.4,
          focus: 1 / 1.42,
          iris: 1.2,
        })
      }

      case 'fence': {
        const bz = -0.58 + ease(p) * 1.42
        placeBensa(sFence.g, 0, 0, bz, -PI / 2)
        const tight = sin(clamp(p) * PI)
        bensa.pose({
          mode: 'squeeze',
          phase: t * 1.1,
          amount: tight,
          tailUp: 0.12,
          breath: t,
        })
        // Look from the gravel yard through the fence into the lush green ferns & red-ribbon spruce!
        return view(sFence.g, mix([0.92, 0.27, -1.58], [0.86, 0.29, -1.42], ease(p)), [0.22, 0.42, 1.85], 46, {
          sunDir: [0.35, 0.78, -0.5],
          shadowCenter: [0, 0.3, 0.5],
          shadowRange: 8,
          warmth: 0.28,
          fillSky: 0x9cd4a4,
          fillGround: 0x3b582e,
          haze: 0.0028,
        })
      }

      case 'wagon': {
        placeBensa(sWagon.g, -1.04, 0.05, 0.14, 0)
        bensa.pose({
          mode: 'scratch',
          phase: t * 1.1,
          headPitch: 0.22,
          tailUp: 0.6,
          tailWag: t,
          breath: t,
        })
        return view(sWagon.g, mix([-2.38, 0.27, 1.42], [-2.18, 0.3, 1.32], ease(p)), [-0.32, 0.56, 0.08], 44, {
          sunDir: [-0.45, 0.75, 0.48],
          shadowCenter: [-0.5, 0.5, 0],
          shadowRange: 9,
          warmth: 0.32,
          fillSky: 0xb2dca8,
          fillGround: 0x456336,
          exposure: 1.12,
          haze: 0.0028,
        })
      }

      case 'column': {
        const bz = -4.2 + p * 3.8
        placeBensa(sColumn.g, 0, 0.04, bz, -PI / 2)
        bensa.pose({
          mode: 'walk',
          phase: t * 1.05,
          tailUp: 1.0, // straight up like a flagpole!
          tailWag: t * 0.6,
          breath: t,
        })
        return view(sColumn.g, [0.0, 0.27, 1.48 - p * 0.2], [0.0, 0.38, -5.8], 46, {
          sunDir: [0.15, 0.55, -0.82],
          shadowCenter: [0, 0.4, -3],
          shadowRange: 10,
          warmth: 0.38,
          exposure: 1.18,
          haze: 0.0036,
        })
      }

      case 'pond': {
        sPond.waterClock.value = t
        sPond.frogs.forEach((fr, i) => fr.pose(t, i * 1.9))
        const stopP = ease(clamp(p / 0.58))
        const nodWave = sin(clamp((p - 0.62) / 0.3) * PI)
        const bx = -1.65 + stopP * 1.15
        placeBensa(sPond.g, bx, 0.25, 0.05, 0)
        bensa.pose({
          mode: stopP < 0.96 ? 'walk' : 'sit',
          phase: t * 0.85,
          headPitch: -0.34 * nodWave,
          tailUp: 0.75,
          tailWag: t,
          breath: t,
        })
        sPond.fox.root.position.set(1.75 - stopP * 1.18, 0.25, 0.05)
        sPond.fox.pose({ phase: t * 0.85, walkAmp: stopP < 0.96 ? 1 : 0, nod: nodWave })
        return view(sPond.g, mix([0.04, 0.54, 1.88], [0.04, 0.52, 1.72], ease(p)), [0.04, 0.48, -0.35], 44, {
          sunDir: [-0.35, 0.76, 0.55],
          shadowCenter: [0, 0.4, -0.5],
          shadowRange: 8,
          warmth: 0.3,
          fillSky: 0xa4d8b4,
          fillGround: 0x385832,
          haze: 0.0028,
        })
      }

      case 'pumphus': {
        // Film 5 continuity: shelf at (2.5, 1.29, 4.84), cup at (2.5, 1.335, 4.84)
        const jumpIn = ease(clamp(u / 1.75))
        if (u < 1.75) {
          const arc = sin(jumpIn * PI) * 0.28
          placeBensa(sPumphus.g, 2.08 + jumpIn * 0.06, 1.335 + arc, 5.45 - jumpIn * 0.61, 0)
          bensa.pose({ mode: 'walk', phase: t * 1.4, tailUp: 0.65, breath: t })
        } else {
          placeBensa(sPumphus.g, 2.14, 1.335, 4.84, 0)
          if (u < 4.4) {
            // Sit beside cup -> look at cup -> turn head to look right at us!
            const lookUs = ease(clamp((u - 2.95) / 0.7))
            bensa.pose({ mode: 'sit', headYaw: lookUs * 1.15, headPitch: -0.05, tailUp: 0.2, breath: t })
          } else if (u < 6.0) {
            const push = ease(clamp((u - 4.4) / 1.45))
            bensa.pose({ mode: 'pawPush', amount: push, headYaw: 1.15 * (1 - push * 0.75), headPitch: -0.1, breath: t })
          } else {
            // Peer down over the shelf edge at the shattered cup!
            bensa.pose({ mode: 'sit', headYaw: 0.45, headPitch: -0.52, tailUp: 0.4, breath: t })
          }
        }
        // Cup physics: pushed off at u = 5.35, falls to concrete floor & shatters at u = 6.02!
        const pushStart = 5.35
        const fallStart = 5.62
        const shatterAt = 6.02
        if (u < pushStart) {
          sPumphus.mug.visible = true
          sPumphus.shards.visible = false
          sPumphus.mug.position.set(2.5, 1.335, 4.84)
          sPumphus.mug.rotation.set(0, 0, 0)
        } else if (u < fallStart) {
          const slide = ease((u - pushStart) / (fallStart - pushStart))
          sPumphus.mug.visible = true
          sPumphus.shards.visible = false
          sPumphus.mug.position.set(2.5 + slide * 0.04, 1.335, 4.84 - slide * 0.28)
          sPumphus.mug.rotation.set(-slide * 0.35, 0, -slide * 0.15)
        } else if (u < shatterAt) {
          const dt = u - fallStart
          sPumphus.mug.visible = true
          sPumphus.shards.visible = false
          sPumphus.mug.position.set(2.54, Math.max(0.04, 1.335 - 0.5 * 9.8 * dt * dt), 4.56 - dt * 0.45)
          sPumphus.mug.rotation.set(-0.35 - dt * 6.5, dt * 2.2, -0.15 - dt * 4.0)
        } else {
          sPumphus.mug.visible = false
          sPumphus.shards.visible = true
        }
        const tiltDown = ease(clamp((u - 5.65) / 0.8))
        return view(
          sPumphus.g,
          mix([1.88, 1.66, 2.72], [2.04, 1.62 - tiltDown * 0.05, 2.92], ease(p)),
          [2.48, 1.68 - tiltDown * 0.28, 4.95 - tiltDown * 0.12],
          54,
          {
            sunDir: [0.42, 0.58, 0.7],
            shadowCenter: [2.5, 1.2, 4.8],
            shadowRange: 6,
            warmth: 0.38,
            focus: 1 / 2.2,
            iris: 0.9,
            haze: 0.0018,
          },
        )
      }

      case 'tank': {
        sTank.wave(t)
        // Passing tanker glides from right to center-right past red-and-white buoy 8!
        sTank.ship.position.set(28 - p * 26, 0, -48)
        // Deeper dusk-to-night time-lapse in the second half so the flare truly reads as "a very big stove"!
        const dusk = ease(clamp((u - 4.0) / 2.6))
        const night = ease(clamp((u - 5.8) / 3.2))
        const light = 1.0 - night * 0.9
        const gold = dusk * (1 - night * 0.52)
        sTank.nightLamps.visible = u > 5.8
        sTank.flareGlow.intensity = night * 4.5 + dusk * 1.4
        sTank.flare(t, 0.75 + dusk * 0.95 + night * 1.15)

        // Shadows visibly sweep across the aluminum roof as the sun arcs low!
        const sunAz = 0.5 + u * 0.18
        const sunEl = Math.max(0.05, 0.62 - dusk * 0.48 - night * 0.09)
        const sunDir = [cos(sunAz), sunEl, sin(sunAz)]

        const bz = -7.8
        if (u < 2.5) {
          placeBensa(sTank.g, 0, 20.01, bz, 0.42)
          bensa.pose({ mode: 'sit', earTrack: sin(u * 1.5) * 0.85, headYaw: -0.25, tailUp: 0.35, breath: t })
        } else if (u < 4.7) {
          const cp = (u - 2.5) / 2.2
          const ang = 0.42 + cp * TAU * 3
          placeBensa(sTank.g, cos(ang) * 0.12, 20.01, bz + sin(ang) * 0.12, -ang)
          bensa.pose({ mode: 'circle', phase: t * 1.15, tailUp: 0.45, breath: t })
        } else if (u < 8.3) {
          // Settle down & HUGE luxurious yawn matching Lovely Day's long note!
          placeBensa(sTank.g, 0, 20.01, bz, 0.18)
          const yawnAmt = sin(clamp((u - 5.05) / 2.65) * PI) ** 0.72
          bensa.pose({ mode: 'yawn', yawn: yawnAmt, leftEye: 0.6, rightEye: 0.6, headYaw: -0.22, breath: t })
        } else {
          placeBensa(sTank.g, 0, 20.01, bz, 0.18)
          bensa.pose({ mode: 'loaf', leftEye: 0.15, rightEye: 0.15, breath: t })
        }
        return view(sTank.g, mix([0.95, 20.52, bz + 1.48], [1.12, 20.48, bz + 1.38], ease(p)), [-0.15, 20.12, bz - 3.6], 54, {
          light,
          gold,
          sunDir,
          shadowCenter: [0, 20, bz],
          shadowRange: 10,
          warmth: 0.35 + gold * 0.45 + night * 0.2,
          mist: gold * 0.6 + night * 0.25,
          haze: 0.0012,
          exposure: 1.0 + night * 0.15,
        })
      }

      case 'stairs': {
        // Candle flicker
        const fl = 1 + 0.08 * sin(t * 9.5) + 0.05 * sin(t * 15.2)
        sStairs.warm1.intensity = 6.5 * fl
        sStairs.warm2.intensity = 7.5 * fl
        sStairs.warm3.intensity = 7.0 * fl
        const step = 1.5 + p * 6.0
        placeBensa(sStairs.g, 0, -step * 0.22 + 0.12, -step * 0.44, PI / 2)
        bensa.pose({ mode: 'walk', phase: t * 1.25, tailUp: 0.85, tailWag: t, breath: t })
        // Keep camera cleanly above the descending stone steps!
        return view(
          sStairs.g,
          [0.18, 0.64 - p * 1.15, 0.72 - p * 2.25],
          [0.0, -0.58 - p * 1.2, -2.4 - p * 2.25],
          48,
          {
            light: 0.06,
            sky: false,
            sunIntensity: 0.18,
            fillIntensity: 0.42,
            fillSky: 0x3b3026,
            fillGround: 0x241a12,
            fogColor: 0x18120c,
            haze: 0.014,
            warmth: 0.82,
            exposure: 1.2,
          },
        )
      }

      case 'book': {
        const fl = 1 + 0.07 * sin(t * 11.2)
        sBook.candleLight.intensity = 2.2 * fl
        // Single dark sleeve reaches in from left edge to place the sliced pike, then retracts
        const reach = sin(clamp(u / 1.45) * PI)
        sBook.sleeve.position.x = -0.95 + reach * 0.42
        sBook.pikePlate.position.x = -0.82 + ease(clamp(u / 0.75)) * 0.34
        // Bensa lies across the open book briefly, then steps off to reveal §7. + brown paw print + Justerat.
        const stepOff = ease(clamp((u - 1.15) / 0.95))
        sBook.entry.visible = u > 1.25
        placeBensa(sBook.g, 0.16 - stepOff * 0.48, 0.075, 0.02 + stepOff * 0.08, PI)
        bensa.pose({
          mode: stepOff > 0.08 && stepOff < 0.92 ? 'walk' : 'loaf',
          phase: t * 1.1,
          leftEye: 0.65,
          rightEye: 0.65,
          breath: t,
        })
        const push = ease(clamp((u - 1.35) / 1.6))
        return view(
          sBook.g,
          mix([0.24, 0.56, 0.62], [0.175, 0.44, 0.16], push),
          mix([0.04, 0.12, 0.0], [0.175, 0.075, 0.0], push),
          40,
          {
            light: 0.04,
            sky: false,
            sunIntensity: 0.18,
            fillIntensity: 0.32,
            fillSky: 0x3b2c1e,
            fillGround: 0x1c140c,
            fogColor: 0x140e0a,
            haze: 0.02,
            warmth: 0.85,
            exposure: 0.94,
          },
        )
      }
    }
  }
}
