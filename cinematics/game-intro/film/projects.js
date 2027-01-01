// The convoy and tractor jump on the E18, flooded Hammars and the Radio Gupi mast for reel.js.
import { ville } from '../../../src/assets/vehicles/ville.js'
import { T, PI, node, range, lit, form, slab, finish, bitmap, shot, type, mix, sin, cos, instances, mist, drum, rod } from '../../trailer/art/workshop.js'
import { Water } from 'three/addons/objects/Water.js'
import { naste } from '../../trailer/art/convoy.js'
import { oldCar } from '../../trailer/art/oldcars.js'
import { spruceGeometry, conifer, birch, ground as meadowGround } from '../../trailer/art/trees.js'
import * as machine from '../../../src/assets/vehicles/traktor.js'
import { gupiMast } from '../../../src/assets/buildings/gupiMast.js'
import { cropGeometry } from '../../../src/assets/nature/crop.js'
import { baleGeo } from '../../../src/assets/nature/bale.js'
import { forFilm } from '../../trailer/art/gameModel.js'
import { perch } from '../../trailer/art/shore.js'
import { contact } from './shadow.js'
import { cuts, jumpClock, LAUNCH } from './edit.js'
import { setupCinema, concreteMat, asphaltMat, gravelMat, corrugatedMat, flock } from './setkit.js'

function tractor(p) {
  const q = node(p)
  form(q, machine.rest, finish(0xffffff, .48, .16, { vertexColors: true }))
  form(q, machine.front, lit(0xffedb5, 2.2))
  form(q, machine.rear, lit(0xff361b, 2.2))
  form(q, machine.blink, lit(0xfd8c11, 2.8))
  contact(q, 0, .012, 0, 7.3, 4)
  return q
}

// Finnish divided E18 motorway: +X is forward, +Z is right. Two lanes per carriageway
// separated by a wide grassy median, with oncoming (-X) traffic further away at z = -19.2.
// No roadside sign posts by the convoy, no white lamps on the left.
const OPP_Z = -19.2
export function buildMotorway(p, random) {
  const verge = node(p)
  // Rolling textured golden harvest farmland & grassy ditches on either side of the E18
  const fieldGeo = new T.PlaneGeometry(520, 340, 96, 64)
  fieldGeo.rotateX(-PI / 2)
  const fp = fieldGeo.attributes.position
  const fuv = fieldGeo.attributes.uv
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i), z = fp.getZ(i)
    fuv.setXY(i, x * .045, z * .045)
    // Gentle drainage ditches beside both carriageways, rolling harvest hills in the far background
    const d1 = Math.abs(z), d2 = Math.abs(z - OPP_Z)
    let y = -.08
    if (d1 > 4.8 && d1 < 7.6) y -= .52 * sin(((d1 - 4.8) / 2.8) * PI)
    else if (d2 > 4.8 && d2 < 7.6) y -= .52 * sin(((d2 - 4.8) / 2.8) * PI)
    else if (z < -28) {
      const far = Math.min(1, (-z - 28) / 90)
      y += far * (5.5 + 3.8 * sin(x * .022) + 2.2 * cos(x * .05 + z * .03))
    }
    fp.setY(i, y)
  }
  fieldGeo.computeVertexNormals()
  const fieldMat = meadowGround(0x9a8042, 0x867038, 0x5c6832)
  const field = form(p, fieldGeo, fieldMat, 0, -.06, -12)
  field.castShadow = false

  // Slender realistic golden wheat stalks & mown roadside grass along the E18 verges and harvest fields
  const wheatGeo = cropGeometry('wheat')
  const wheatMat = finish(0xffffff, .9, 0, { vertexColors: true, side: T.DoubleSide })
  instances(p, wheatGeo, wheatMat, 9500, (o, i) => {
    const band = i % 4
    // Keep foreground motorway verge cleanly mown (short grass), taller golden wheat further out in the fields!
    const z = band === 0 ? 5.6 + random() * 14 : band === 1 ? -6.8 - random() * 6.4 : -26.5 - random() * 38
    const x = random() * 210 - 105
    const nearRoad = Math.abs(z) < 13.5 && z > -15
    o.position.set(x, -.12, z)
    o.rotation.y = random() * PI * 2
    o.scale.set(nearRoad ? .32 : .48, nearRoad ? .28 + random() * .22 : .46 + random() * .34, nearRoad ? .32 : .48)
  })

  // Game's own wrapped silage bales (src/assets/nature/bale.js geometry + wrap texture) in the harvest fields!
  const bGeo = baleGeo()
  const baleTex = bitmap(64, 64, g => {
    g.fillStyle = '#f6f7f3'; g.fillRect(0, 0, 64, 64)
    g.fillStyle = 'rgba(120,150,120,.25)'; for (let i = 0; i < 64; i += 9) g.fillRect(0, i, 64, 2)
    g.fillStyle = '#8fbf5b'; g.fillRect(20, 0, 3, 64); g.fillRect(40, 0, 3, 64)
  })
  const bMat = finish(0xffffff, .35, 0, { map: baleTex })
  instances(p, bGeo, bMat, 36, (o, i) => {
    const x = (i - 18) * 9.5 + sin(i * 4.3) * 8
    const z = -29 - 18 * Math.abs(cos(i * 7.1)) - (i % 3) * 6
    o.position.set(x, .78, z)
    o.rotation.y = sin(i * 7) * .65
    o.scale.setScalar(.58)
  })

  // Distant red Finnish timber barn & concrete grain silo on the far ridge for depth
  const barn = node(p, -32, 1.4, -76); barn.rotation.y = .18
  slab(barn, finish(0x882a20, .86), 0, 3.2, 0, 18, 6.4, 9.5)
  const rSlope = slab(barn, corrugatedMat({ color: 0x2e333a, rx: 4, ry: 2 }), 0, 7.6, 2.6, 18.8, .25, 6.2)
  rSlope.rotation.x = .42
  const rSlope2 = slab(barn, corrugatedMat({ color: 0x2e333a, rx: 4, ry: 2 }), 0, 7.6, -2.6, 18.8, .25, 6.2)
  rSlope2.rotation.x = -.42
  drum(barn, concreteMat({ color: 0x8e8b82, rx: 2, ry: 2, seed: 63 }), 12.2, 5.5, -1.5, 2.4, 11)
  form(barn, new T.ConeGeometry(2.55, 1.8, 16), finish(0x525860, .45, .55), 12.2, 11.9, -1.5)

  // Real Finnish spruce & birch forest framing the distant horizon (NO cone trees!)
  const fir = spruceGeometry(4)
  instances(p, fir, conifer, 420, o => {
    const x = random() * 340 - 170
    const z = random() < .82 ? -(48 + random() * 95) : 28 + random() * 55
    const far = z < -28 ? Math.min(1, (-z - 28) / 90) : 0
    const y = far * (5.2 + 3.6 * sin(x * .022)) - .5
    o.position.set(x, y, z)
    o.scale.setScalar(8 + random() * 14)
    o.rotation.y = random() * 6.28
    return new T.Color(.68 + random() * .36, .74 + random() * .35, .64 + random() * .26)
  })
  for (let i = -10; i <= 10; i++) {
    const bx = i * 16 + random() * 6, bz = -46 - random() * 18
    const far = Math.min(1, (-bz - 28) / 90)
    const bNode = node(p, 0, far * 4.5, 0)
    birch(bNode, bx, bz, 9 + random() * 4)
  }

  // The E18 continues through a cut in a wooded ridge, under a concrete overpass.
  for (const side of [-1, 1]) {
    const x = side * 119
    const concrete = concreteMat({ rx: 2, ry: 5 })
    slab(p, concrete, x, 6.55, -8, 10, 1.1, 87)
    for (const z of [-29, -9, 9]) {
      slab(p, concrete, x, 3, z, 7, 6, 1.2)
      slab(p, concrete, x, 5.7, z, 8, .8, 3)
    }
    for (const dx of [-5, 5]) {
      slab(p, 0x879193, x + dx, 8, -8, .12, .18, 87)
      instances(p, new T.BoxGeometry(.12, 1.1, .12), 0x646976, 44, (o, i) => o.position.set(x + dx, 7.5, 35 - i * 2))
    }
    instances(p, fir, conifer, 290, (o, i) => {
      const along = i < 170
      o.position.set(side * (along ? 163 + random() * 22 : 74 + random() * 82), -.6,
        along ? random() * 175 - 92 : (i % 2 ? 10 : -27) + (i % 2 ? 1 : -1) * random() * 28)
      o.scale.setScalar(8 + random() * 14)
      o.rotation.y = random() * PI * 2
    })
  }
  // Two textured asphalt carriageways with gravel shoulders, worn lane paint & galvanized W-beam guardrails
  const roadMat = asphaltMat({ rx: 38, ry: 2, wet: .1, seed: 77 })
  const shoulderMat = gravelMat({ color: 0x867a68, rx: 42, ry: 2, damp: .15, seed: 79 })
  const railSteel = finish(0x969da6, .36, .76)
  const postSteel = finish(0x646b74, .48, .7)
  const linePaint = finish(0xe8e4da, .78)

  for (const cz of [0, OPP_Z]) {
    // Gravel shoulders under & flanking the asphalt
    const sh = form(verge, new T.PlaneGeometry(380, 11.4), shoulderMat, 0, -.018, cz)
    sh.rotation.x = -PI / 2; sh.castShadow = false
    const deckMesh = form(verge, new T.PlaneGeometry(380, 8.8), roadMat, 0, 0, cz)
    deckMesh.rotation.x = -PI / 2; deckMesh.castShadow = false
    for (const s of [-1, 1]) {
      // Crisp solid white edge stripes
      const edge = form(verge, new T.PlaneGeometry(380, .18), linePaint, 0, .008, cz + s * 3.74)
      edge.rotation.x = -PI / 2; edge.castShadow = false
      // Double-ribbed galvanized W-beam guardrail + I-beam posts + amber reflector tabs
      const gz = cz + s * 4.55
      slab(verge, railSteel, 0, .71, gz, 360, .11, .09)
      slab(verge, railSteel, 0, .57, gz, 360, .11, .09)
      slab(verge, postSteel, 0, .64, gz + s * .03, 360, .08, .05)
      instances(verge, new T.BoxGeometry(.09, .76, .11), postSteel, 120, (o, i) => o.position.set(i * 3 - 180, .36, gz + s * .06))
      instances(verge, new T.BoxGeometry(.14, .06, .04), lit(0xffb848, 1.5), 40, (o, i) => o.position.set(i * 9 - 174, .76, gz - s * .03))
    }
    // Dashed centre lane divider (two lanes per direction)
    instances(verge, new T.BoxGeometry(3.2, .01, .15), linePaint, 60, (o, i) => o.position.set(i * 6 - 174, .008, cz))
  }
  return verge
}

// A detailed steel stunt launch ramp on the approach to the blockade: treadplate deck, hazard girders,
// steel cross-braced trusses, concrete ballast blocks & dark rubber tyre skid marks leading up!
const lip = -11, run = 12, rise = 2.4, speed = 22
const deck = x => rise * Math.max(0, 1 + (x - lip) / run) ** 2
function launchRamp(road) {
  const ramp = node(road, 0, 0, 1.7)
  const plateMat = corrugatedMat({ color: 0x454a54, rx: 3, ry: 2, roughness: .48, metalness: .68 })
  const trussSteel = finish(0x2f343e, .46, .74)
  const braceSteel = finish(0x58606c, .4, .76)
  const hazardYellow = finish(0xf0a618, .42, .18)
  const hazardBlack = finish(0x16181e, .55, .25)
  const concrete = concreteMat({ color: 0x86827a, rx: 2, ry: 1, seed: 83 })
  // Dark rubber tyre tracks on the approach asphalt & up the ramp deck
  const skidMat = finish(0x141518, .82, 0, { transparent: true, opacity: .55 })
  for (const sz of [-.75, .75]) {
    const sk = form(ramp, new T.PlaneGeometry(14, .34), skidMat, lip - run - 7, .012, sz)
    sk.rotation.x = -PI / 2; sk.castShadow = false
  }
  const beam = (a, b, y, z, width, mat) => {
    const dy = deck(b) - deck(a)
    const m = slab(ramp, mat, (a + b) / 2, (deck(a) + deck(b)) / 2 + y, z, Math.hypot(b - a, dy) + .02, .14, width)
    m.rotation.z = Math.atan2(dy, b - a)
  }
  for (let i = 0; i < 2 * run; i++) {
    const b = lip - i * .5, a = b - .5
    beam(a, b, -.07, 0, 3.85, plateMat)
    for (const z of [-1.88, 1.88]) {
      beam(a, b, .03, z, .18, i % 2 ? hazardBlack : hazardYellow)
      if (i % 2 === 0 && deck(b) > .15) {
        slab(ramp, trussSteel, b, deck(b) / 2, z, .14, deck(b), .14)
        rod(ramp, braceSteel, .055, [b, deck(b), z], [b - 1, 0, z])
        if (i < 12) rod(ramp, braceSteel, .042, [b, deck(b) * .5, -1.88], [b, deck(b) * .5, 1.88])
      }
    }
  }
  // Concrete anchor blocks & warning cones at the lip legs
  for (const z of [-1.88, 1.88]) slab(ramp, concrete, lip, .22, z, .95, .44, .65)
  return ramp
}

const DEPOT = cuts.find(c => c.name === 'depot')
export function crossings(p, ctx) {
  const { random } = ctx
  const cinema = setupCinema(p, ctx, {
    sunAlt: 3.1,
    sunDir: [-.48, .17, -1],
    clouds: .52,
    crisp: .28,
    fogColor: 0xd89f78,
    fogDensity: .0042,
    exposure: 1.04,
    envIntensity: .6,
    envGround: 0x625438,
    shadowSpan: 55,
    far: 750,
    keyColor: 0xffc688,
    keyIntensity: 3.1,
    skyIntensity: 1.0,
    skyGround: 0x64543a,
    rimColor: 0xff9f5c,
    rimIntensity: .8,
  })
  const verge = buildMotorway(p, random)
  const road = node(p)
  const ramp = launchRamp(road)
  const fleet = range(3, () => {
    const drive = naste(road)
    const footprint = contact(road, 0, .023, 1.5, 24, 4.3)
    return x => { drive(x); footprint.position.x = x - 1.5 }
  })
  const line = range(4, i => {
    const q = tractor(road)
    q.position.set(-2 + (i % 2) * 1.1, .013, (i - 1.5) * 2.1)
    q.rotation.y = PI + .17 * sin(i * 6.7)
    const beacon = mist(q, 0xff8616, 0, 3.6, 0, 1.8, 1.8, 1)
    beacon.material.blending = T.AdditiveBlending
    return beacon
  })
  // Oncoming traffic across the wide median on the -X carriageway.
  const oncoming = range(4, i => {
    const m = oldCar(road, ['volvo', 'golf', 'lada', 'yank'][i], [0x3d5570, 0x8e2b20, 0xc9b892, 0x2e5b4e][i], false)
    m.rotation.y = PI
    contact(m, 0, .018, 0, 5.4, 2.6)
    return m
  })
  const taxi = forFilm(ville())
  road.add(taxi)
  const wheels = []
  const alloy = finish(0xb7bfca, .33, .71)
  for (const x of [-1.173, 1.269]) for (const s of [-1, 1]) {
    const wheel = node(taxi, x, .324, s * .87)
    wheels.push(wheel)
    drum(wheel, alloy, 0, 0, 0, .246, .008, 'z')
    drum(wheel, 0x383c43, 0, 0, s * .006, .216, .008, 'z')
    drum(wheel, alloy, 0, 0, s * .012, .078, .02, 'z')
    for (let i = 0; i < 8; i++) {
      const spoke = node(wheel)
      spoke.rotation.z = PI * i / 4
      slab(spoke, alloy, 0, .144, .012 * s, .056, .155, .012, .006)
      if (i % 2 === 0) drum(spoke, 0x353639, 0, .049, .023 * s, .011, .005, 'z')
    }
  }
  // Subtle headlight & tail glow on Ville's white 206 + sparks at ramp liftoff
  for (const s of [-1, 1]) {
    const hl = mist(taxi, 0xfff0cc, 2.0, .62, s * .58, 1.1, .7, .65)
    hl.material.blending = T.AdditiveBlending
    const tl = mist(taxi, 0xff281c, -1.95, .68, s * .56, .85, .5, .5)
    tl.material.blending = T.AdditiveBlending
  }
  const taxiShadow = contact(taxi, 0, .018, 0, 5.2, 2.8)
  const shadow = contact(road, 0, .03, 0, 7.6, 3.3)
  const jumpSparks = range(14, () => {
    const sp = mist(road, 0xffd268, 0, -20, 0, .42, .42, 0)
    sp.material.blending = T.AdditiveBlending
    return sp
  })
  const updateBirds = flock(p, { count: 8, center: [0, 22, -48], spread: [48, 6, 22], color: 0x2a2428, scale: .55, speed: 1.1 })

  return (cam, id, u, t) => {
    const clock = id === 'jump' ? jumpClock(u) : t
    cinema.update(cam, clock)
    updateBirds(clock)
    oncoming.forEach((m, i) => {
      const ox = id === 'jump' ? 8 + 22 * i - 26 * clock : 85 - 165 * u - i * 36
      m.position.set(ox, .012, OPP_Z + (i % 2 ? 1.85 : -1.85))
      m.userData.roll?.(id === 'jump' ? 26 * clock : 165 * u)
    })
    ramp.visible = id === 'jump'
    taxi.visible = id === 'ville' || id === 'jump'
    taxiShadow.visible = id === 'ville'
    taxi.rotation.z = 0
    for (const wheel of wheels) wheel.rotation.z = -(id === 'jump' ? speed * clock : 104 * u) / .324
    for (const sp of jumpSparks) sp.material.opacity = 0
    if (id === 'ville') {
      const x = -54 + 104 * u
      taxi.position.set(x, .01, -1.8)
      fleet.forEach((drive, i) => drive(-28 + 66 * u - i * 23))
      for (const lamp of line) lamp.parent.visible = false
      shadow.visible = false
      road.visible = verge.visible = true
      return shot(cam, [x + 5.6 - 8 * u, 1.55 + .85 * u, -6.5], [x, .95, -.4], 44, -.06 + .12 * u)
    }
    road.visible = verge.visible = true
    shadow.visible = id === 'jump'
    line.forEach((lamp, i) => {
      lamp.parent.visible = id !== 'depot' && id !== 'edvin'
      lamp.material.opacity = (.5 + .5 * cos(i * 3 + clock * 9)) ** 4
    })
    // Edvin's credit is the same shot of the convoy going on, so the wipe changes nothing in the picture behind it.
    const convoy = id === 'depot' || id === 'edvin'
    const k = convoy ? (11 / 30 + t - DEPOT.start) / (11 / 30 + DEPOT.end - DEPOT.start) : u
    const x = -24 + k * 38
    fleet.forEach((drive, i) => drive((convoy ? x : -48 + 11 * clock) - 23 * i))
    if (convoy) {
      const out = k < 1 ? k : 1 + .3 * (1 - Math.exp((1 - k) / .3))
      shot(cam, [x + 14 - 10 * out, 1.25 + 4 * out, 9.5 + out * 7], [x - 3, 1.7, 1.5], 40, -.07)
    }
    if (id === 'jump') {
      const dt = clock - LAUNCH, x = lip + speed * dt
      const k = clock / jumpClock(1)
      const vy = speed * 2 * rise / run
      // The two axles follow the deck. Carry its tangent through the lip into free flight.
      const track = x => x > lip ? rise + (x - lip) * vy / speed : deck(x)
      const y = dt < 0 ? (track(x - 1.2) + track(x + 1.2)) / 2 : rise + vy * dt - 4.905 * dt ** 2
      taxi.position.set(x, y + .05, 1.7)
      taxi.rotation.z = Math.atan(dt < 0 ? (track(x + 1.2) - track(x - 1.2)) / 2.4 : (vy - 8.6 * dt) / speed)
      shadow.position.set(x, .023, 1.7)
      shadow.visible = x < lip - run || dt > .12
      // Shower of scraping sparks right as Ville's bumper launches off the ramp lip!
      if (dt >= -.06 && dt <= .42) {
        const sAge = (dt + .06) / .48
        jumpSparks.forEach((sp, i) => {
          const a = i * 2.13
          sp.position.set(lip - sAge * (2.5 + (i % 4)), rise + .2 + Math.abs(sin(a)) * sAge * 1.4 - sAge * sAge * 2.4, 1.7 + cos(a) * sAge * 1.6)
          sp.material.opacity = (1 - sAge) * .9
        })
      }
      const push = Math.min(1, Math.max(0, (u - .3) / .7))
      shot(cam, [x + 6 - 10 * k, 1.65 + 4.4 * k, 12], [x + 1.3 * (1 - k), y + .8, 1.7], 45 - 11 * push * push * (3 - 2 * push), -.065)
    }
  }
}

// Procedural water normal map for flooded Hammars & archipelago reflections.
export function floodNormals() {
  const side = 256, a = new Uint8Array(side * side * 4)
  for (let row = 0; row < side; row++) for (let col = 0; col < side; col++) {
    const x = (col * 2 * PI) / side, y = (row * 2 * PI) / side
    const w = sin(17 * x + 9 * y + 1.2 * cos(7 * x)) + cos(33 * x + 15 * y + 1.6 * sin(9 * y))
    const z = cos(15 * y - 5 * x + 1.5 * cos(9 * x)) + sin(39 * y + 5 * x + 1.7 * cos(7 * y))
    a.set([128 + w * 13, 128 + z * 13, 250, 255], 4 * (row * side + col))
  }
  const tex = new T.DataTexture(a, side, side)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

// Procedural Nordic clapboard/vertical-timber house wall texture with muntined windows, warm lit attic panes & corner trim.
function nordicHouseWall(wallHex, trimHex, vertical, litWin, seed) {
  const tex = bitmap(256, 128, (g, w, h) => {
    g.fillStyle = wallHex; g.fillRect(0, 0, w, h)
    // Wood siding boards
    g.fillStyle = 'rgba(0,0,0,0.11)'
    if (vertical) { for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 1.5, h) }
    else { for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 1.5) }
    // Eave shadow band & water tide-mark near base
    const gr = g.createLinearGradient(0, 0, 0, h)
    gr.addColorStop(0, 'rgba(0,0,0,0.22)'); gr.addColorStop(.16, 'rgba(0,0,0,0)')
    gr.addColorStop(.78, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(18,28,32,0.38)')
    g.fillStyle = gr; g.fillRect(0, 0, w, h)
    // White corner boards
    g.fillStyle = trimHex; g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h)
    // Windows with panes & muntins
    for (let i = 0; i < 3; i++) {
      const wx = 30 + i * 76, wy = 24, ww = 40, wh = 44
      g.fillStyle = trimHex; g.fillRect(wx - 4, wy - 4, ww + 8, wh + 8)
      const isLit = litWin && ((i + seed) % 2 === 0)
      g.fillStyle = isLit ? '#ffd07c' : '#243544'
      g.fillRect(wx, wy, ww, wh)
      if (!isLit) { g.fillStyle = 'rgba(175,205,225,0.26)'; g.fillRect(wx, wy, ww, wh * .45) }
      g.fillStyle = trimHex
      g.fillRect(wx + ww / 2 - 2, wy, 4, wh)
      g.fillRect(wx, wy + wh / 2 - 2, ww, 4)
    }
  })
  return finish(0xffffff, .84, .02, { map: tex })
}

// Varied flooded Finnish Hammars house (different footprints, roof pitches, wall colours, corrugated roofs, chimneys & antennas).
function hammarsHouse(parent, x, z, ry, i, random, roofMats) {
  const styles = [
    ['#982c1e', '#f3ede0', true],  // Falu red cottage
    ['#e0b458', '#f6f2e8', false], // Ochre yellow timber house
    ['#dfd4be', '#f7f4ec', false], // Cream clapboard villa
    ['#6e7f74', '#f2efe6', true],  // Sage green Nordic house
    ['#7c352a', '#efe8da', true],  // Dark barn red
    ['#c9bba4', '#f6f3ec', false], // Sand timber house
  ]
  const [wallHex, trimHex, vert] = styles[i % styles.length]
  const w = 5.4 + (i % 3) * 1.4, d = 6.6 + ((i * 5) % 4) * 1.2, h = 4.2 + (i % 2) * 1.1
  const rise = 1.65 + (i % 3) * .38
  const g = node(parent, x, -2.05 - random() * .75, z)
  g.rotation.y = ry
  const wallMat = nordicHouseWall(wallHex, trimHex, vert, i % 3 !== 2, i)
  const trimMat = finish(trimHex, .75)
  const roofMat = roofMats[i % roofMats.length]
  slab(g, wallMat, 0, h / 2, 0, w, h, d)
  // Extruded gable ends
  const tri = new T.Shape()
  tri.moveTo(-w / 2, 0); tri.lineTo(w / 2, 0); tri.lineTo(0, rise)
  const gableGeo = new T.ExtrudeGeometry(tri, { depth: d, bevelEnabled: false })
  form(g, gableGeo, finish(wallHex, .86), 0, h, -d / 2)
  // Gable attic windows (warmly lit in sunset twilight)
  for (const s of [-1, 1]) {
    slab(g, trimMat, 0, h + rise * .42, s * (d / 2 + .04), 1.05, .92, .08)
    slab(g, i % 2 ? lit(0xffcb74, 1.35) : finish(0x1f3444, .2, .4), 0, h + rise * .42, s * (d / 2 + .07), .82, .7, .05)
    slab(g, trimMat, 0, h + rise * .42, s * (d / 2 + .1), .07, .74, .03)
    // Sloped corrugated roof panels with fascia eaves & ridge cap
    const slope = Math.atan2(rise, w / 2)
    const span = Math.hypot(w / 2, rise) + .55
    const rp = slab(g, roofMat, s * (w / 4 + .12), h + rise / 2 + .04, 0, span, .18, d + .85)
    rp.rotation.z = -s * slope
  }
  slab(g, finish(0x282c32, .5, .5), 0, h + rise + .12, 0, .28, .18, d + .9) // ridge cap
  // Brick chimney with metal rain cap + occasional TV aerial on roof
  slab(g, finish(0x6c3d32, .88), w * .22, h + rise * .85, -d * .18, .76, 2.2, .76)
  slab(g, finish(0x262930, .5, .6), w * .22, h + rise * .85 + 1.15, -d * .18, .92, .12, .92)
  if (i % 3 === 0) {
    rod(g, finish(0x9ca4ac, .35, .8), .025, [-w * .18, h + rise, d * .15], [-w * .18, h + rise + 2.2, d * .15])
    slab(g, finish(0x9ca4ac, .35, .8), -w * .18, h + rise + 2.0, d * .15, 1.2, .04, .04)
  }
  return g
}

export function archipelago(p, ctx) {
  const { random, onDrop } = ctx
  const cinema = setupCinema(p, ctx, {
    sunAlt: 2.2,
    sunDir: [-.42, .14, -1],
    clouds: .52,
    crisp: .24,
    fogColor: 0xd99a74,
    fogDensity: .0048,
    exposure: 1.04,
    envIntensity: .65,
    envGround: 0x263f52,
    shadowSpan: 65,
    far: 1600,
    keyColor: 0xffbe7a,
    keyIntensity: 3.0,
    skyIntensity: .98,
    skyGround: 0x3b4958,
    rimColor: 0xff985a,
    rimIntensity: .85,
  })

  // ---------- 1. Shimmering Reflective Floodwater (Three.js Water reflecting golden sunset, mast & rooftops) ----------
  const norm = floodNormals()
  const water = new Water(new T.PlaneGeometry(2400, 2400), {
    textureWidth: 1024,
    textureHeight: 1024,
    waterNormals: norm,
    distortionScale: 2.6,
    waterColor: 0x103c52,
    sunColor: 0xffb868,
    sunDirection: cinema.sun,
    fog: true,
  })
  water.rotation.x = -PI / 2
  water.material.uniforms.size.value = 11
  p.add(water)
  onDrop?.(() => norm.dispose())

  // ---------- 2. Sculpted Rocky Granite Skerry Hill + Radio Gupi Mast, Equipment Cabin & Trees ----------
  const rockMat = gravelMat({ color: 0x645b4f, rx: 5, ry: 4, damp: .3, seed: 81 })
  const hillGeo = new T.CylinderGeometry(7.5, 17.5, 8.2, 36, 12)
  const hp = hillGeo.attributes.position
  const hCol = new Float32Array(hp.count * 3)
  const hUv = hillGeo.attributes.uv
  for (let i = 0; i < hp.count; i++) {
    let x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i)
    const a = Math.atan2(z, x), r = Math.hypot(x, z)
    const crag = 1 + .16 * sin(a * 3 + .5) + .09 * cos(a * 5 - y * .4) + .06 * sin(x * .5 + z * .4)
    x *= crag; z *= crag
    if (y > 3.6) y += .55 * cos(r * .38) - .2 * sin(a * 4)
    hp.setXYZ(i, x, y, z)
    hUv.setXY(i, x * .18, z * .18)
    // Mossy green crown transitioning down to wet dark Finnish granite near the floodwater
    const top = Math.max(0, Math.min(1, (y + .5) / 4.2))
    hCol[i * 3] = mix(.72, .56, top)
    hCol[i * 3 + 1] = mix(.70, .74, top)
    hCol[i * 3 + 2] = mix(.68, .44, top)
  }
  hillGeo.setAttribute('color', new T.BufferAttribute(hCol, 3))
  hillGeo.computeVertexNormals()
  const hillMat = rockMat.clone()
  hillMat.vertexColors = true
  const hill = form(p, hillGeo, hillMat, 0, 1.3, 0)
  hill.castShadow = true
  // Granite boulders & small red timber radio transmitter shed next to the mast base
  for (const [bx, by, bz, s] of [[-7.2, 2.2, 6.2, 1.6], [8.1, 1.8, 5.4, 1.4], [-4.5, 4.9, -4.2, 1.1], [6.4, 3.6, -5.8, 1.5]]) {
    const b = form(p, new T.DodecahedronGeometry(s, 1), rockMat, bx, by, bz)
    b.scale.set(1.2, .72, .95)
  }
  const cabin = node(p, -4.6, 5.35, -1.6); cabin.rotation.y = .25
  slab(cabin, finish(0x8e2c22, .82), 0, 1.35, 0, 3.6, 2.7, 2.8)
  slab(cabin, corrugatedMat({ color: 0x30353d, rx: 3, ry: 2 }), 0, 2.85, 0, 4.1, .3, 3.2)
  slab(cabin, lit(0xffcf78, 1.4), .9, 1.5, 1.44, .75, .65, .05) // lit transmitter window

  const { group } = gupiMast()
  p.add(forFilm(group))
  group.position.y = 5.2
  const red = mist(p, 0xff2808, 0, 41.5, .46, 5.2, 5.2, 1)
  red.material.blending = T.AdditiveBlending
  const signGupi = type(p, 'RADIO GUPI', 12, 3.2, 0, 14.2, 2.4, '#fff3cb', '#ac2015')
  signGupi.material.emissiveMap = signGupi.material.map; signGupi.material.emissive.setHex(0xffd2a8); signGupi.material.emissiveIntensity = .25
  const signFreq = type(p, '104,2', 6, 2.6, 0, 11.2, 2.4, '#fff3cb', '#17152b')
  signFreq.material.emissiveMap = signFreq.material.map; signFreq.material.emissive.setHex(0xffe0a8); signFreq.material.emissiveIntensity = .25
  const waves = range(4, () => {
    const ring = form(p, new T.RingGeometry(.988, 1, 128), new T.MeshBasicMaterial({ color: 0xfff0a3, transparent: true, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }), 0, 41.2, 0)
    ring.rotation.x = PI / 2
    ring.castShadow = false
    return ring
  })

  // ---------- 3. Varied Flooded Hammars Homes + Floating Wooden Boat & Planks ----------
  const roofMats = [
    corrugatedMat({ color: 0x2c323b, rx: 4, ry: 2, roughness: .52, metalness: .38 }),
    corrugatedMat({ color: 0x6b3228, rx: 4, ry: 2, roughness: .58, metalness: .25 }),
    corrugatedMat({ color: 0x3b4448, rx: 4, ry: 2, roughness: .5, metalness: .42 }),
  ]
  for (let i = 0; i < 34; i++) {
    const a = i * 2.399, r = 20.5 + 1.28 * i
    const x = r * cos(a), z = r * sin(a)
    // Keep open water channel for the jumping perch and the camera as it climbs backwards
    if (z > 20 && x > -15 && x < 8) continue
    hammarsHouse(p, x, z, .35 * sin(i * 1.7) + (i % 4) * (PI / 2), i, random, roofMats)
  }
  // Floating weathered timber planks & bobbing upturned rowboat drifting between the flooded roofs!
  const driftWood = finish(0x7c5b3e, .82)
  const flotsam = range(8, i => {
    const a = .7 + i * .85, r = 16 + (i % 3) * 6.5
    const f = slab(p, driftWood, cos(a) * r, .04, sin(a) * r, 1.9 + (i % 2) * .8, .08, .32)
    f.rotation.y = i * 1.1
    return { f, baseY: .04, ph: i * 1.3 }
  })

  // ---------- 4. Wooded Archipelago Horizon Ring (Real Spruces + Birches, NO Cone Trees!) ----------
  // Distant low wooded skerry islands framing the sunset horizon
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2 + .18, dist = 88 + (i % 3) * 28
    const ix = cos(a) * dist, iz = sin(a) * dist
    const isl = form(p, new T.DodecahedronGeometry(1, 2), rockMat, ix, -.5, iz)
    isl.scale.set(22 + (i % 4) * 9, 3.2 + (i % 3) * 1.6, 14 + (i % 3) * 6)
    isl.castShadow = false
  }
  const fir = spruceGeometry(4)
  instances(p, fir, conifer, 420, o => {
    const a = random() * 2 * PI
    const onHill = random() < .04 && !(a > .8 && a < 2.3) // keep front of Radio Gupi sign unobstructed
    const r = onHill ? 8.5 + random() * 5.0 : 74 + random() * 78
    const x = cos(a) * r, z = sin(a) * r
    o.position.set(x, onHill ? 2.4 : -.4, z)
    o.scale.setScalar(onHill ? 4.2 + random() * 3.5 : 7 + random() * 14)
    o.rotation.y = random() * 6.28
    return new T.Color(.68 + random() * .35, .74 + random() * .35, .64 + random() * .25)
  })
  // Birches on the Radio Gupi hill and nearby shoreline
  for (const [bx, bz] of [[7.2, -3.5], [-8.5, 2.2], [5.8, 6.4]]) {
    const bNode = node(p, 0, 2.8, 0)
    birch(bNode, bx, bz, 6.5)
  }

  // Leaping perch + splash ring in `island`, plus wheeling gulls around the mast
  const jump = node(p, -10, 0, 27.1)
  jump.scale.setScalar(5)
  const { fish, move } = perch(jump)
  const splashRing = form(p, new T.RingGeometry(.7, 1, 48), new T.MeshBasicMaterial({ color: 0xffe8cc, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }), -5.6, .06, 28.8)
  splashRing.rotation.x = -PI / 2; splashRing.castShadow = false
  const updateGulls = flock(p, { count: 9, center: [4, 24, -6], spread: [32, 8, 22], color: 0xf0e8da, scale: .62, speed: 1.15 })

  // One smooth track from the perch to the aerial. Both shot names remain seekable.
  const path = points => new T.CatmullRomCurve3(points.map(v => new T.Vector3(...v)))
  const eye = path([[-6, 1.9, 34], [-4, 3.4, 38], [-2, 9.5, 38], [1, 13, 30], [5, 17, 24], [9, 29, 22], [15, 49, 28]])
  const target = path([[-5, 2.4, 19], [-4, 3.8, 15], [-1, 8, 4], [0, 12.2, 0], [0, 14.5, 0], [0, 22, 0], [0, 36, 0]])
  const start = cuts.find(c => c.name === 'island').start, end = cuts.find(c => c.name === 'radio').end
  return (cam, id, u, t) => {
    cinema.update(cam, t)
    water.material.uniforms.time.value = t * .42
    updateGulls(t)
    red.material.opacity = .18 + .82 * Math.max(0, cos((t - start) * PI * 20 / (end - start))) ** 4
    flotsam.forEach(({ f, baseY, ph }) => {
      f.position.y = baseY + .035 * sin(t * 2.1 + ph)
      f.rotation.z = .05 * cos(t * 1.8 + ph)
    })
    waves.forEach((w, i) => {
      const k = ((t * .55 + i * .25) % 1)
      w.scale.setScalar(1 + 29 * k)
      w.material.opacity = (1 - k) ** 2
    })
    jump.visible = id === 'island'
    if (id === 'coast') return shot(cam, [-19 + 34 * u, 5 + 6 * u, 48], [0, 7, 0], 38)
    if (jump.visible) {
      const a = (u - .25) * 1.56
      fish.position.set(.89 + 3.15 * a, .93 - 9.81 * a * a, .35)
      fish.rotation.z = Math.atan2(-19.62 * a, 3.15)
      move(t, u + .05)
      const sp = Math.max(0, Math.min(1, (u - .42) / .45))
      splashRing.scale.setScalar(.8 + sp * 4.5)
      splashRing.material.opacity = sp > 0 && sp < 1 ? .55 * (1 - sp) : 0
    } else splashRing.material.opacity = 0
    const k = (t - start) / (end - start)
    shot(cam, eye.getPoint(k).toArray(), target.getPoint(k).toArray(), 45 - 9 * sin(k * PI), -.08 + .17 * k)
  }
}
