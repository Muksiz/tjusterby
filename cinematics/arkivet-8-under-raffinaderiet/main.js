// Main scene assembly and shot choreography for Arkivet 1975, Film 8: Under raffinaderiet.
// Coordinates cult.js, hall.js, abyss.js, sets.js, sound.js, plan.js, and film.js through arkivet-lib/reel.js.
import * as T from 'three'
import { ease, mix, shoot } from '../arkivet-lib/reel.js'
import { robeMesh, sleeveWithPen, playerHand, bensaTail } from './cult.js'
import { buildHall, redBook } from './hall.js'
import { buildAbyss } from './abyss.js'
import { buildCorridor, buildButtons, buildShaft, buildGallery, buildLaunch, buildBoard, buildEagles } from './sets.js'
import { audio } from './sound.js'
import * as plan from './plan.js'
import config from './film.js'

const { sin, PI, min, max } = Math

// Standalone inspectable models for `bun run inspect-model <name> --film arkivet-8-under-raffinaderiet`
const models = {
  robe: () => {
    const g = new T.Group()
    const follower = robeMesh({ leader: false, hiVis: false, buckle: true })
    follower.position.x = -0.55
    const hivis = robeMesh({ leader: false, hiVis: true, buckle: false })
    hivis.position.x = 0.55
    g.add(follower, hivis)
    return g
  },
  leader: () => robeMesh({ leader: true, hiVis: false, buckle: true }),
  book: t => {
    const b = redBook()
    const open = t < 91.2 ? 1 : 0
    b.userData.setState({ open, flip: 0, page: 2, writeProgress: 1 })
    return b
  },
}

export const init = size =>
  shoot(size, config, plan, build, {
    shadows: false,
    env: true,
    envMode: 'dark',
    audio,
    models,
  })

function build(stage) {
  const corridorSet = buildCorridor(stage)
  const buttonsSet = buildButtons(stage)
  const shaftSet = buildShaft(stage)
  const gallerySet = buildGallery(stage)
  const launchSet = buildLaunch(stage)
  const boardSet = buildBoard(stage)
  const eaglesSet = buildEagles(stage)

  // Main underground sanctuary set: round stone hall + endless abyss + cult cast + POV props
  const sanctum = stage()
  const hall = buildHall(sanctum)
  const abyss = buildAbyss(sanctum)

  // Cult circle around the altar & leader on the dais (Beats 3, 5, 6)
  const circleGroup = new T.Group()
  const leader = robeMesh({ leader: true, buckle: true })
  leader.position.set(0, 0.36, 6.4)
  leader.rotation.y = PI
  circleGroup.add(leader)

  const followers = []
  const circleAngles = [-112, -76, -40, 40, 76, 112]
  circleAngles.forEach(deg => {
    const a = (deg / 180) * PI
    const x = sin(a) * 4.7,
      z = Math.cos(a) * 4.7
    const r = robeMesh({ leader: false, buckle: true })
    r.position.set(x, 0, z)
    r.rotation.y = Math.atan2(-x, -z)
    circleGroup.add(r)
    followers.push(r)
  })
  // Handover pair beside the meeting table
  const elder = robeMesh({ leader: false, buckle: true })
  elder.position.set(-0.65, 0, -3.62)
  elder.rotation.y = 0.25
  const initiate = robeMesh({ leader: false, buckle: true })
  initiate.position.set(0.62, 0, -3.62)
  initiate.rotation.y = -0.25
  circleGroup.add(elder, initiate)
  sanctum.add(circleGroup)

  // Beat 7: retiring last member + robe hung on brass wall hook
  const retireeGroup = new T.Group()
  const retiree = robeMesh({ leader: false, buckle: true })
  retiree.position.set(-1.35, 0, -8.5)
  retiree.rotation.y = PI * 0.72
  const hungRobe = robeMesh({ leader: false, buckle: true })
  hungRobe.position.set(-2.2, 0.14, -10.16)
  hungRobe.rotation.y = 0
  hungRobe.scale.set(0.74, 0.96, 0.45)
  retireeGroup.add(retiree, hungRobe)
  sanctum.add(retireeGroup)

  // Beat 7 & 8: eight empty robes seated/standing round the meeting table with nobody in them
  const emptyGroup = new T.Group()
  const emptyRobes = []
  const seatPos = [
    [-1.08, -3.72, 0.12],
    [-0.36, -3.76, 0.04],
    [0.36, -3.76, -0.04],
    [1.08, -3.72, -0.12],
    [-1.68, -2.95, PI / 2 - 0.15],
    [-1.68, -2.35, PI / 2 + 0.15],
    [1.68, -2.95, -PI / 2 + 0.15],
    [1.68, -2.35, -PI / 2 - 0.15],
  ]
  seatPos.forEach(([x, z, yaw]) => {
    const r = robeMesh({ leader: false, buckle: true, sitting: true, empty: true })
    r.position.set(x, -0.28, z)
    r.rotation.y = yaw
    emptyGroup.add(r)
    emptyRobes.push({ r, x, z, baseYaw: yaw })
  })
  sanctum.add(emptyGroup)

  // Animated Red Book on the meeting table (Beats 7 & 8)
  const book = redBook()
  book.position.set(0.0, hall.tableTopY + 0.002, -2.62)
  sanctum.add(book)

  // Beat 7: dark robe sleeve extending from right holding out the pen
  const penSleeve = sleeveWithPen()
  sanctum.add(penSleeve)

  // Beat 8: first-person POV right hand writing in the book + Bensa's ginger tail passing through frame
  const hand = playerHand()
  sanctum.add(hand)
  const tail = bensaTail()
  sanctum.add(tail)

  // Base atmospheric options for dark, golden interior & abyss shots
  const darkBase = {
    sky: false,
    light: 0.06,
    sunIntensity: 0.12,
    fillIntensity: 0.22,
    fillSky: 0x3b4860,
    fillGround: 0x241a12,
    fogColor: 0x090b12,
    haze: 0.004,
    hazeGain: 0.15,
    warmth: 0.72,
    envIntensity: 0.26,
  }

  return ({ view, name, t, p }) => {
    // Beat 1
    if (name === 'corridor') {
      corridorSet.update(p, t)
      const zNow = -1.8 - p * 6.5
      return view(
        corridorSet.group,
        [0.92 - p * 0.18, 1.44, zNow + 2.25],
        [-0.02, 1.02, zNow - 0.35],
        46,
        {
          ...darkBase,
          fillIntensity: 0.42,
          fillSky: 0xd0e4f5,
          fillGround: 0x454d48,
          fogColor: 0x1e2428,
          haze: 0.012,
          warmth: 0.12,
          exposure: 1.08,
        },
      )
    }

    if (name === 'buttons') {
      buttonsSet.update(p)
      const pan = ease(min(1, p * 1.35))
      return view(
        buttonsSet.group,
        [0.06, 0.36 - pan * 0.84, 0.66 - pan * 0.14],
        [0.0, 0.3 - pan * 0.8, 0.0],
        38,
        {
          ...darkBase,
          fillIntensity: 0.48,
          fillSky: 0xd6e6f4,
          fillGround: 0x383c40,
          haze: 0.002,
          warmth: 0.22,
          focus: 1 / 0.58,
          iris: 0.22,
          exposure: 1.12,
        },
      )
    }

    if (name === 'shaft') {
      const y = shaftSet.update(p)
      return view(
        shaftSet.group,
        [0.44, y + 0.55, 0.88],
        [0.08, y - 2.65, -1.25],
        52,
        {
          ...darkBase,
          fillIntensity: 0.16,
          fogColor: 0x0b0a09,
          haze: 0.024,
          warmth: 0.55,
          exposure: 1.15,
        },
      )
    }

    // Beat 2
    if (name === 'gallery') {
      const tug = p > 0.36 && p < 0.94 ? Math.max(0, sin(((p - 0.36) / 0.58) * 3 * PI * 2)) : 0
      gallerySet.update({ pull: tug, doorOpen: 0, look: 0 })
      return view(
        gallerySet.group,
        mix([0.55, 1.56, -0.75], [0.22, 1.28, -3.25], ease(p)),
        [0.14, 1.18, -7.45],
        44,
        {
          ...darkBase,
          fillIntensity: 0.28,
          fillSky: 0xaabcc8,
          fillGround: 0x2c2e2c,
          fogColor: 0x121619,
          haze: 0.018,
          warmth: 0.3,
          exposure: 1.14,
        },
      )
    }

    if (name === 'launch') {
      launchSet.update(p, t)
      return view(
        launchSet.group,
        mix([1.95, -5.6, 4.7], [1.45, -5.1, 4.1], ease(p)),
        [0.55, -1.65, 1.1],
        50,
        {
          ...darkBase,
          fillIntensity: 0.55,
          fillSky: 0x6ac6cc,
          fillGround: 0x0b2a34,
          fogColor: 0x09313a,
          haze: 0.042,
          warmth: 0.0,
          exposure: 1.15,
        },
      )
    }

    if (name === 'doorway') {
      const open = ease(min(1, p * 2.1))
      const look = ease(max(0, (p - 0.56) / 0.3))
      gallerySet.update({ pull: 0, doorOpen: open, look })
      return view(
        gallerySet.group,
        mix([0.36, 1.5, -1.7], [0.02, 1.52, -3.65], ease(p)),
        [0.0, 1.24, -8.5],
        44,
        {
          ...darkBase,
          fillIntensity: 0.24,
          fillSky: 0xc2a882,
          fillGround: 0x352514,
          fogColor: 0x16120c,
          haze: 0.016,
          warmth: 0.78,
          exposure: 1.12,
        },
      )
    }

    // Beat 4
    if (name === 'board') {
      boardSet.update(p)
      return view(
        boardSet.group,
        mix([0.2, 1.56, 2.55], [0.03, 1.52, 2.02], ease(p)),
        [0.02, 1.53, 0.0],
        40,
        {
          ...darkBase,
          fillIntensity: 0.26,
          warmth: 0.75,
          focus: 1 / 2.2,
          iris: 0.18,
          exposure: 1.15,
        },
      )
    }

    if (name === 'eagles') {
      eaglesSet.update(t)
      return view(
        eaglesSet.group,
        mix([112, 18.5, -44], [80, 13.5, -34], ease(p)),
        [62, 10.5, 2],
        42,
        {
          sky: true,
          light: 0.14,
          gold: 0.18,
          haze: 0.0042,
          hazeGain: 0.45,
          warmth: 0.32,
          sunIntensity: 0.35,
          fillIntensity: 0.55,
          exposure: 1.18,
        },
      )
    }

    // ---------- Sanctum Shots (Beats 3, 5, 6, 7, 8) ----------
    // Reset default visibility for sanctum sub-groups
    circleGroup.visible = ['hall', 'handover', 'flames', 'curtain', 'breathe'].includes(name)
    retireeGroup.visible = name === 'retire'
    emptyGroup.visible = ['empty', 'offer', 'sign', 'close'].includes(name)
    book.visible = ['offer', 'sign', 'close'].includes(name)
    penSleeve.visible = name === 'offer'
    hand.visible = name === 'sign'
    tail.visible = name === 'sign'
    abyss.group.visible = ['curtain', 'abyss', 'upsidedown', 'breathe'].includes(name)
    hall.tableGroup.visible = ['hall', 'handover', 'flames', 'empty', 'offer', 'sign', 'close'].includes(name)

    // Gentle chanting sway for standing robes
    const sway = sin(t * 1.1) * 0.022
    followers.forEach((f, i) => {
      f.rotation.z = sway * (i % 2 ? 1 : -1)
      f.scale.y = 1
    })
    leader.scale.y = 1

    if (name === 'hall') {
      hall.update({ t, lean: 0, power: 1, curtain: 0, breath: 1 })
      return view(
        sanctum,
        mix([0.0, 2.75, -8.8], [4.5, 2.25, -5.8], ease(p)),
        [0.0, 1.4, 1.8],
        50,
        { ...darkBase, exposure: 1.18 },
      )
    }

    if (name === 'handover') {
      hall.update({ t, lean: 0, power: 1, curtain: 0, breath: 1 })
      // Subtle handover bow
      elder.rotation.x = 0.08 * sin(p * PI)
      initiate.rotation.x = 0.12 * sin(p * PI)
      return view(
        sanctum,
        mix([-0.82, 1.48, -1.25], [0.42, 1.38, -1.45], ease(p)),
        [-0.08, 0.94, -2.82],
        40,
        { ...darkBase, focus: 1 / 1.7, iris: 0.22, exposure: 0.96 },
      )
    }

    if (name === 'flames') {
      const lean = ease(min(1, p * 1.35))
      hall.update({ t, lean, power: 1, curtain: 0, breath: 1 })
      return view(
        sanctum,
        mix([-3.4, 1.52, -5.1], [-1.75, 1.36, -4.2], ease(p)),
        [0.0, 1.05, 0.1],
        46,
        { ...darkBase, warmth: 0.85, exposure: 1.22 },
      )
    }

    if (name === 'curtain') {
      const open = ease(min(1, p * 1.25))
      hall.update({ t, lean: 0, power: 1, curtain: open, breath: 1 })
      abyss.update({ t, breath: 1 })
      return view(
        sanctum,
        mix([0.0, 2.15, -2.6], [0.0, 2.55, 2.4], ease(p)),
        [0.0, 4.2, 24.0],
        52,
        { ...darkBase, haze: 0.0022, warmth: 0.65, exposure: 1.18 },
      )
    }

    if (name === 'abyss') {
      hall.update({ t, lean: 0, power: 1, curtain: 1, breath: 1 })
      abyss.update({ t, breath: 1 })
      return view(
        sanctum,
        mix([0.0, 3.2, 11.4], [-6.2, 11.8, 27.5], ease(p)),
        [0.0, 19.5, 56.0],
        54,
        { ...darkBase, haze: 0.0018, warmth: 0.48, exposure: 1.22 },
      )
    }

    if (name === 'upsidedown') {
      hall.update({ t, lean: 0, power: 1, curtain: 1, breath: 1 })
      abyss.update({ t, breath: 1 })
      // Fly past the inverted blue settling basin, rails & wagons, standing column, and upside-down Pumphus 3 + NYA DELEN sign!
      return view(
        sanctum,
        mix([14.5, 16.8, 28.0], [-1.2, 20.2, 32.5], ease(p)),
        mix([2.0, 22.8, 50.0], [-2.5, 23.4, 48.5], ease(p)),
        48,
        { ...darkBase, haze: 0.0016, warmth: 0.42, exposure: 1.25 },
      )
    }

    if (name === 'breathe') {
      // Single slow dim and brighten together across every lamp down there
      const dip = sin(ease(p) * PI) ** 1.5
      const breath = 1 - dip * 0.82
      hall.update({ t, lean: 0, power: 0.85, curtain: 1, breath })
      abyss.update({ t, breath })
      // Robes breathe in unison
      const swell = 1 + dip * 0.042
      leader.scale.y = swell
      followers.forEach(f => (f.scale.y = swell))
      return view(
        sanctum,
        mix([0.0, 1.85, -4.9], [0.0, 1.92, -3.9], ease(p)),
        [0.0, 3.3, 22.0],
        50,
        { ...darkBase, haze: 0.002, warmth: 0.6, exposure: 1.15 },
      )
    }

    if (name === 'retire') {
      // Blow out candles (p=0.38..0.60), hang robe on hook, brief intentional darkness (p=0.60..0.95)
      const blow = ease(max(0, (p - 0.38) / 0.22))
      const power = max(0.0, 1 - blow)
      retiree.visible = p < 0.56
      retiree.rotation.x = p < 0.42 ? ease(p / 0.42) * 0.25 : 0.25
      hungRobe.visible = p >= 0.48
      hall.update({ t, lean: blow * 0.5, power, curtain: 0, breath: 0.2 })
      return view(
        sanctum,
        mix([-0.35, 1.62, -6.2], [-1.05, 1.58, -7.8], ease(p)),
        [-1.8, 1.38, -9.8],
        46,
        {
          ...darkBase,
          fillIntensity: 0.22 * (0.1 + 0.9 * power),
          envIntensity: 0.26 * (0.1 + 0.9 * power),
          exposure: 0.18 + 0.98 * power,
        },
      )
    }

    if (name === 'empty') {
      const power = ease(min(1, p * 3.4))
      hall.update({ t, lean: 0, power, curtain: 0, breath: 1 })
      // Reset empty hoods facing the table
      emptyRobes.forEach(({ r }) => (r.userData.hood.rotation.y = 0))
      return view(
        sanctum,
        mix([-2.65, 1.72, -0.35], [2.45, 1.68, -0.5], ease(p)),
        [0.0, 1.12, -2.85],
        48,
        { ...darkBase, exposure: 1.2 },
      )
    }

    if (name === 'offer') {
      hall.update({ t, lean: 0, power: 1, curtain: 0, breath: 1 })
      book.position.set(0.0, hall.tableTopY + 0.002, -2.62)
      // Flip pages: 0 (behövs inte) -> 1 (BEHÖVS) -> 2 (clean page)
      let page = 0,
        flip = 0
      if (p < 0.24) {
        page = 0
        flip = max(0, (p - 0.14) / 0.1)
      } else if (p < 0.52) {
        page = 1
        flip = max(0, (p - 0.4) / 0.12)
      } else {
        page = 2
        flip = 0
      }
      book.userData.setState({ open: 1, flip, page, writeProgress: 0 })

      // Slowly turn all 8 empty hoods toward the camera at [0, 1.38, -1.65]
      const turn = ease(max(0, (p - 0.5) / 0.38))
      emptyRobes.forEach(({ r, x, z, baseYaw }) => {
        const toCam = Math.atan2(0 - x, -1.65 - z)
        let diff = toCam - baseYaw
        while (diff > PI) diff -= PI * 2
        while (diff < -PI) diff += PI * 2
        r.userData.hood.rotation.y = diff * turn
      })

      // Extend dark robe sleeve with fountain pen prominently into the right foreground
      const offerIn = ease(max(0, (p - 0.58) / 0.3))
      penSleeve.position.set(0.46 - offerIn * 0.26, 1.18, -2.18)
      penSleeve.rotation.set(0.06, 0.22, 0.04)

      const tiltUp = ease(max(0, (p - 0.48) / 0.36))
      return view(
        sanctum,
        [0.0, 1.32 + tiltUp * 0.08, -1.78 + tiltUp * 0.14],
        [0.0, 0.84 + tiltUp * 0.42, -2.65 - tiltUp * 1.1],
        42,
        { ...darkBase, focus: 1 / (1.05 + tiltUp * 0.9), iris: 0.2, exposure: 0.95 + tiltUp * 0.18 },
      )
    }

    if (name === 'sign') {
      hall.update({ t, lean: 0, power: 1, curtain: 0, breath: 1 })
      book.position.set(0.0, hall.tableTopY + 0.002, -2.62)
      const writeProg = ease(max(0, min(1, (p - 0.14) / 0.6)))
      book.userData.setState({ open: 1, flip: 0, page: 2, writeProgress: writeProg })

      // Keep empty hoods watching from across the table
      emptyRobes.forEach(({ r, x, z, baseYaw }) => {
        const toCam = Math.atan2(0 - x, -2.14 - z)
        let diff = toCam - baseYaw
        while (diff > PI) diff -= PI * 2
        while (diff < -PI) diff += PI * 2
        r.userData.hood.rotation.y = diff
      })

      // Player's POV right hand reaches in and tracks the handwriting stroke across the right page
      const reachIn = ease(min(1, p / 0.16))
      const line2 = writeProg > 0.62
      const strokeX = line2
        ? 0.07 + ((writeProg - 0.62) / 0.38) * 0.07
        : 0.055 + (writeProg / 0.62) * 0.14
      const strokeZ = line2 ? -2.61 : -2.655
      const wiggle = writeProg > 0.02 && writeProg < 0.98 ? sin(t * 28) * 0.004 : 0
      hand.position.set(
        strokeX + (1 - reachIn) * 0.28 + 0.05,
        hall.tableTopY + 0.042 + (1 - reachIn) * 0.08,
        strokeZ + 0.03 + wiggle,
      )
      hand.rotation.set(0.05, -0.18, 0.06)

      // Bensa's curved furry ginger tabby tail glides gracefully across the lower half of the pages, below the written §8 line
      const tailP = max(0, min(1, (p - 0.64) / 0.36))
      tail.visible = tailP > 0.01 && tailP < 0.99
      tail.scale.setScalar(0.68)
      tail.position.set(-0.46 + tailP * 0.96, hall.tableTopY + 0.068, -2.41)
      tail.rotation.set(0.22, 0.08 * sin(t * 4), 0.08 * sin(t * 3.5))

      return view(
        sanctum,
        [0.04, 1.24, -2.14],
        [0.06, 0.79, -2.62],
        38,
        { ...darkBase, focus: 1 / 0.66, iris: 0.14, exposure: 0.96 },
      )
    }

    // Beat 8b: close — book shuts cleanly and slides across the table to us!
    hall.update({ t, lean: 0, power: 1, curtain: 0, breath: 1 })
    const shut = ease(min(1, p / 0.36))
    const slide = ease(max(0, (p - 0.36) / 0.56))
    book.userData.setState({ open: 1 - shut, flip: 0, page: 2, writeProgress: 1 })
    book.position.set(-0.08 * shut, hall.tableTopY + 0.002, -2.62 + slide * 0.32)
    return view(
      sanctum,
      [0.02, 1.22, -2.06],
      [0.02, 0.8, -2.56 + slide * 0.24],
      38,
      { ...darkBase, focus: 1 / 0.62, iris: 0.14, exposure: 1.02 },
    )
  }
}
