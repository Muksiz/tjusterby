// Road and vehicle scenes for the opening montage.
// - `snowplough`: winter plough & salter blasting snow off the E18 in a blizzard
// - `hax`: Golf bouncing past the HAX sign until a wheel snaps off and rolls past camera
// - `snigel`: Autumn morning refuel at Snigel gas station with the 745 pulling away
import { T, PI, node, form, slab, drum, hoop, rod, tube, finish, lit, mist, motes, instances, light, shot, type, bitmap, surfaceMat, range, mix, sin, cos } from '../../trailer/art/workshop.js'
import { HAX_SNAP } from './edit.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { filmGeometry } from '../../trailer/art/convoy.js'
import { oldCar } from '../../trailer/art/oldcars.js'
import { spruceGeometry, conifer, birch, ground as meadowGround } from '../../trailer/art/trees.js'
import { contact } from './shadow.js'
import { setupCinema, concreteMat, asphaltMat, corrugatedMat, flagPole, flock, weedTufts } from './setkit.js'
import { gravelTile } from '../../../src/world/gravel.js'
import * as golf from '../../../src/assets/vehicles/golf.js'
import golfShapes from '../../../src/assets/vehicles/golf.shapes.js'
import bedShapes from '../../../src/assets/vehicles/dumper-ifk-bed.shapes.js'
import * as src from '../../../src/assets/vehicles/dumper-ifk.js'
import * as bed from '../../../src/assets/vehicles/dumper-ifk-bed.js'
import * as dumperPlough from '../../../src/assets/vehicles/dumper-ifk-plough.js'
import * as dumperSalter from '../../../src/assets/vehicles/dumper-ifk-salter.js'

const ease = x => {
  const c = Math.max(0, Math.min(1, x))
  return c * c * (3 - 2 * c)
}
const vcol = (r = .36, m = .22) => finish(0xffffff, r, m, { vertexColors: true })

// The first five parts are the bed decals. Keep the two bare steel sides for the film.
export function buildDumper(parent, { winter = false } = {}) {
  const g = node(parent)
  const bodyMat = vcol(.35, .2)
  form(g, filmGeometry(src.rest)[0].g, bodyMat)
  if (src.paint) form(g, filmGeometry(src.paint)[0].g, finish(0x1f52a8, .3, .28))
  const start = [1, 2, 3, 4, 5].reduce((n, k) => n + bedShapes['body' + k].f.length, 0)
  form(g, filmGeometry(bed.rest, i => i < start ? null : 0)[0].g, bodyMat)
  if (src.front) form(g, filmGeometry(src.front)[0].g, lit(0xffefc2, 2.8))
  if (src.rear) form(g, filmGeometry(src.rear)[0].g, lit(0xff2a1e, 2.2))
  if (src.blink) form(g, filmGeometry(src.blink)[0].g, lit(0xff9820, 2.2))
  if (winter) {
    form(g, filmGeometry(dumperPlough.rest)[0].g, vcol(.38, .35))
    form(g, filmGeometry(dumperSalter.rest)[0].g, vcol(.42, .28))
    if (dumperPlough.blink) form(g, filmGeometry(dumperPlough.blink)[0].g, lit(0xffa424, 2.6))
    if (dumperSalter.blink) form(g, filmGeometry(dumperSalter.blink)[0].g, lit(0xffa424, 2.6))
  }
  contact(g, 0, .02, 0, 10.6, 3.6)
  return g
}

// Snowplough Convoy — Dump Truck Clearing the E18 in a Winter Night Blizzard
// Sculpted snowbanks, salted slushy asphalt, Finnish aurauskeppi snow poles, warm sodium verge lamps,
// snow-dusted spruces & crisp snow spray arcing cleanly off the angled plough blade.
export function snowplough(scene, ctx) {
  const { random } = ctx
  const cinema = setupCinema(scene, ctx, {
    sunAlt: -9.5,
    sunDir: [-.35, .24, -1],
    clouds: .82,
    crisp: .06,
    fogColor: 0x1e2a44,
    fogDensity: .0125,
    exposure: 1.06,
    envIntensity: .46,
    envGround: 0x6f84a4,
    shadowSpan: 34,
    stars: .15,
    keyColor: 0x8eb0e8,
    keyIntensity: .62,
    skyIntensity: .52,
    skyGround: 0x3b4d68,
    rimColor: 0xffa842,
    rimIntensity: .95,
  })

  const road = node(scene)
  const snowMat = surfaceMat(0xcde0f8, 'powder', 22, .88, .035)
  const bankMat = surfaceMat(0xbfd4f0, 'powder', 16, .84, .04)
  const wetRoad = asphaltMat({ rx: 32, ry: 2, wet: .38, seed: 85 })
  const railSteel = finish(0x7c8694, .4, .74)
  const postSteel = finish(0x5a6472, .48, .7)

  // Sculpted snowy winter terrain with continuous ploughed snowbanks flanking both shoulders of the E18
  const groundGeo = new T.PlaneGeometry(360, 180, 140, 48)
  groundGeo.rotateX(-PI / 2)
  const gp = groundGeo.attributes.position
  const guv = groundGeo.attributes.uv
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i), az = Math.abs(z)
    guv.setXY(i, x * .08, z * .08)
    let y = -.18
    if (az > 4.6 && az < 9.5) {
      // Wind-sculpted ploughed snowbank ridge right behind the guardrail
      const k = sin(((az - 4.6) / 4.9) * PI)
      y = -.1 + k * (.95 + .26 * sin(x * .16 + z * .4) + .14 * cos(x * .38))
    } else if (az >= 9.5) {
      y = -.05 + .55 * sin(x * .05 + z * .09) + .25 * cos(x * .14 - z * .11)
    }
    gp.setY(i, y)
  }
  groundGeo.computeVertexNormals()
  const groundMesh = form(road, groundGeo, snowMat)
  groundMesh.castShadow = false

  // Damp salted E18 carriageway with worn lane markings & slushy snow drift on the right (+Z) lane
  const deckMesh = form(road, new T.PlaneGeometry(360, 9.6), wetRoad, 0, 0, 0)
  deckMesh.rotation.x = -PI / 2; deckMesh.castShadow = false
  // Unploughed snow crust strip along the right shoulder/lane edge with world-proportional UVs (no stretching!)
  const driftGeo = new T.PlaneGeometry(360, 4.0, 120, 10)
  driftGeo.rotateX(-PI / 2)
  const dp = driftGeo.attributes.position
  const duv = driftGeo.attributes.uv
  for (let i = 0; i < dp.count; i++) {
    const x = dp.getX(i), z = dp.getZ(i)
    duv.setXY(i, x * .08, z * .08)
    const edge = 1 - Math.abs(z / 2.0) ** 2
    dp.setY(i, Math.max(0, edge * (.07 + .03 * sin(x * .25 + z * 1.4))))
  }
  driftGeo.computeVertexNormals()
  // The cut edge travels with the truck. +X is forward and +Z is the right shoulder.
  for (let i = 0; i < dp.count; i++) {
    const z = dp.getZ(i)
    dp.setX(i, 6.42 - .33 * z + (dp.getX(i) + 180) * .45)
  }
  const drift = form(scene, driftGeo, bankMat, 0, .006, 1.8)
  const crust = form(road, new T.PlaneGeometry(360, 1.1), bankMat, 0, .045, 4.3)
  crust.rotation.x = -PI / 2
  drift.castShadow = false

  // Worn winter lane markings peeking through the slush
  const lineMat = finish(0xd8dfe8, .65, 0, { transparent: true, opacity: .68 })
  for (const s of [-1, 1]) {
    const edge = form(road, new T.PlaneGeometry(360, .16), lineMat, 0, .01, s * 3.85)
    edge.rotation.x = -PI / 2; edge.castShadow = false
    // Galvanized W-beam guardrail topped with a windblown crust of snow + steel posts
    const gz = s * 4.85
    slab(road, railSteel, 0, .54, gz, 340, .24, .12)
    slab(road, snowMat, 0, .68, gz, 340, .06, .16)
    instances(road, new T.BoxGeometry(.1, .58, .1), postSteel, 110, (o, i) => o.position.set(i * 3 - 165, .28, gz + s * .06))
  }
  instances(road, new T.BoxGeometry(3.2, .01, .14), lineMat, 56, (o, i) => o.position.set(i * 6 - 165, .01, 0))

  // Classic Finnish orange roadside snow-marker poles (aurauskeppi) with white reflective tape collars!
  const poleMat = finish(0xe85a18, .55)
  const collarMat = lit(0xf4f8ff, 2.4)
  for (const s of [-1, 1]) {
    instances(road, new T.CylinderGeometry(.024, .024, 1.85, 6), poleMat, 26, (o, i) => o.position.set(i * 12 - 150, .92, s * 5.25))
    instances(road, new T.CylinderGeometry(.028, .028, .22, 6), collarMat, 26, (o, i) => o.position.set(i * 12 - 150, 1.52, s * 5.25))
  }

  // Warm sodium highway lamps ONLY on the right verge (+Z, never white lamps on the left of E18!)
  for (let lx = -120; lx <= 120; lx += 36) {
    drum(road, postSteel, lx, 4.4, 5.6, .09, 8.8)
    slab(road, postSteel, lx, 8.75, 4.1, .12, .12, 3.1)
    slab(road, lit(0xffb45c, 3.2), lx, 8.65, 2.7, 1.0, .12, .45)
    const lh = mist(road, 0xffa852, lx, 8.5, 2.7, 5.6, 3.8, .55)
    lh.material.blending = T.AdditiveBlending
  }

  // Frost-dusted Finnish spruce forest lining both sides of the snowy motorway
  const fir = spruceGeometry(4)
  const fc = fir.attributes.color
  for (let i = 0; i < fc.count; i++) {
    const b = fc.getY(i) * 4.5
    fc.setXYZ(i, b * .74, b * .86, b)
  }
  instances(road, fir, conifer, 220, o => {
    const s = random() < .5 ? 1 : -1
    o.position.set(random() * 280 - 140, -.2, s * (9.5 + random() * 34))
    o.scale.setScalar(6.5 + random() * 12)
    o.rotation.y = random() * 6.28
  })

  // Hero dump truck equipped with Tinkercad front winter plough & rear salt spreader!
  const truck = buildDumper(scene, { winter: true })
  const beacon = mist(truck, 0xff9a1f, 2.97, 3.88, 0, 3.4, 3.4, .92)
  beacon.material.blending = T.AdditiveBlending
  const amberLight = light(truck, 0xff9a20, 48, 3.0, 4.3, 0)
  // Real directional headlight beam illuminating the snowy lane ahead of the plough blade!
  const headSpot = new T.SpotLight(0xfff0cc, 140, 42, .65, .6)
  headSpot.position.set(4.5, 1.5, 0)
  headSpot.target.position.set(18, .1, 1.2)
  truck.add(headSpot, headSpot.target)
  for (const s of [-1, 1]) {
    const h = mist(truck, 0xfff1cc, 4.55, 1.25, s * .85, 1.6, 1.1, .82)
    h.material.blending = T.AdditiveBlending
    const topH = mist(truck, 0xfff4d8, 4.2, 3.2, s * .65, 1.3, .9, .75)
    topH.material.blending = T.AdditiveBlending
  }

  // Roll a bank across the curved face and let it break into clumps at the trailing wing.
  const hRand = (i, k) => { const s = sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s) }
  const clumps = instances(truck, new T.IcosahedronGeometry(1, 0), finish(0x9cadc1, 1, 0, { emissive: 0x363b4b }), 4900, () => {})
  clumps.frustumCulled = clumps.castShadow = false
  const bit = new T.Object3D()
  function spray(t) {
    for (let i = 0; i < clumps.count; i++) {
      const r = hRand(i, 2), q = hRand(i, 3), k = (hRand(i, 1) + t * (1.1 + .3 * q)) % 1
      const z = -1.32 + k * 8.3, a = Math.max(0, z - 2.36)
      const size = (.018 + .032 * r ** 3) * Math.max(.08, 1 - a * .22)
      const depth = Math.min(1, (z + 1.4) / 3.4)
      bit.position.set(6.76 - z * .33 + r * .38 - a * (.32 + r),
        .09 + q * depth * .82 + .05 * sin(i + t * 19) + a * (.5 + .52 * q - .21 * a), z)
      bit.rotation.set(i, q * 9, t * 6 + i)
      bit.scale.set(size * 1.7, size, size * 1.3)
      bit.updateMatrix()
      clumps.setMatrixAt(i, bit.matrix)
    }
    clumps.instanceMatrix.needsUpdate = true
  }
  const powder = range(40, i => mist(truck, 0xe9f2ff, 6.7, .3, 0, 1, 1, .32 + .16 * sin(i)))
  light(truck, 0xcadfff, 2, 8, 2.6, 1.3)
  const plume = range(22, i => {
    const m = mist(truck, 0xdcebff, 4.6, .8, 2.2, 1.5, 1.2, .34)
    return { m, seed: i * 1.618, r: hRand(i, 7) }
  })
  const blizzard = motes(scene, 0xdcebff, .052, 1900, (i, t) => [
    ((hRand(i, 11) * 46 + 4600 - t * 38) % 46) - 22, ((hRand(i, 13) * 9.5 + 950 - t * 3.8) % 9.5), hRand(i, 17) * 24 - 12,
  ])

  return (cam, _id, u, t) => {
    cinema.update(cam, t)
    const d = 24 * u
    road.position.x = -d
    blizzard(t)
    spray(t)
    powder.forEach((m, i) => {
      const k = (t * .92 + i / powder.length) % 1, z = -1.32 + k * 4.12
      m.position.set(7.32 - .33 * z, .09 + .42 * k, z)
      m.scale.setScalar(.59 + k * 1.24)
      m.material.opacity = .42 * sin(k * PI)
    })
    truck.position.set(0, .012 + .016 * sin(t * 19), 1.25)
    const flash = .3 + .7 * Math.max(0, cos(u * 10 * PI)) ** 3
    beacon.material.opacity = flash
    amberLight.intensity = 24 + 38 * flash
    plume.forEach(({ m, seed, r }, i) => {
      const f = ((i / 22) + t * 1.9) % 1
      m.position.set(6.2 - f * (3.8 + r * 2.1), .55 + (3.4 + r * .9) * f - 3.55 * f * f, 2.36 + f * (3.8 + r * 1.4) + .4 * sin(seed * 9))
      m.scale.setScalar(.8 + 2.2 * f)
      m.material.opacity = .38 * sin(f * PI)
    })
    shot(cam, [15.2 - 4.4 * u, 2.2 + 1.3 * u, 4.2 + 4.7 * u], [3.5, 1.38, 1.85], 42, -.04 + .05 * u)
  }
}

// Hax Gravel Road Axle Snap — Real game gravelTile road with sculpted ditches, reflective rut puddles,
// Finnish forest, weathered HAX village sign, detailed detached wheel, mud splash & flying sparks.
export function hax(scene, ctx) {
  const { random, onDrop } = ctx
  const cinema = setupCinema(scene, ctx, {
    sunAlt: 15,
    sunDir: [.45, .36, .65],
    clouds: .54,
    crisp: .48,
    fogColor: 0xaec2d2,
    fogDensity: .0065,
    exposure: 1.04,
    envIntensity: .58,
    envGround: 0x4b5638,
    shadowSpan: 34,
    keyColor: 0xffe8c6,
    keyIntensity: 2.9,
    skyIntensity: 1.05,
    skyGround: 0x4e5a3b,
    rimColor: 0x9ec4f2,
    rimIntensity: .55,
  })

  // ---------- 1. Game's Own Gravel Texture (src/world/gravel.js) + Sculpted Road, Ruts, Ditches & Forest Floor ----------
  const tile = gravelTile()
  const gColor = new T.DataTexture(tile.color, tile.width, tile.height, T.RGBAFormat)
  gColor.colorSpace = T.SRGBColorSpace
  gColor.wrapS = gColor.wrapT = T.RepeatWrapping
  gColor.repeat.set(3, 18)
  gColor.needsUpdate = true
  const gNormal = new T.DataTexture(tile.normal, tile.width, tile.height, T.RGBAFormat)
  gNormal.wrapS = gNormal.wrapT = T.RepeatWrapping
  gNormal.repeat.set(3, 18)
  gNormal.needsUpdate = true
  onDrop?.(() => { gColor.dispose(); gNormal.dispose() })

  // Puddle hollows pressed gently into the sculpted wheel ruts (water level at y = -0.016)
  const puddles = [[-2.4, 1.25, 2.5, .82], [1.8, -1.18, 2.2, .75], [-8.5, 1.22, 2.6, .8], [9.2, 1.25, 2.4, .75]]
  const roadHeight = (x, z) => {
    const az = Math.abs(z)
    if (az < 3.4) {
      // Crowned gravel road with gentle pressed wheel ruts at |z| ≈ 1.25
      let y = .085 * (1 - (az / 3.4) ** 2)
      const rut = Math.exp(-(((az - 1.25) / .62) ** 2))
      y -= .048 * rut + .015 * sin(x * .42) * rut
      for (const [px, pz, rx, rz] of puddles) {
        const d2 = ((x - px) / rx) ** 2 + ((z - pz) / rz) ** 2
        if (d2 < 1.3) y -= .055 * Math.max(0, 1 - d2 / 1.3) ** 1.6
      }
      return y
    }
    // Real drainage ditches at |z| = 3.4..6.0 dipping down to y = -0.58, then rising into mossy forest floor
    if (az < 6.4) {
      const k = (az - 3.4) / 3.0
      return -.58 * sin(k * PI) + .12 * k
    }
    const forest = (az - 6.4) * .045
    return .12 + forest + .32 * sin(x * .08 + z * .12) + .18 * cos(x * .19 - z * .15)
  }

  // Gravel road ribbon mesh (UVs along X/Z using game's gravelTile)
  const roadGeo = new T.PlaneGeometry(200, 7.2, 160, 32)
  roadGeo.rotateX(-PI / 2)
  const rPos = roadGeo.attributes.position
  const rCol = new Float32Array(rPos.count * 3)
  const rUv = roadGeo.attributes.uv
  for (let i = 0; i < rPos.count; i++) {
    const x = rPos.getX(i), z = rPos.getZ(i)
    const y = roadHeight(x, z)
    rPos.setY(i, y)
    rUv.setXY(i, (z + 3.6) / 7.2, (x + 100) / 14)
    const az = Math.abs(z)
    const rut = Math.exp(-(((az - 1.25) / .65) ** 2))
    const wet = y < .002 ? Math.min(1, (.002 - y) * 18) : 0
    const edge = az > 2.8 ? (az - 2.8) / .8 : 0
    const shade = (1 - .18 * rut) * (1 - .36 * wet)
    rCol[i * 3] = mix(.92 * shade, .44, edge)
    rCol[i * 3 + 1] = mix(.88 * shade, .54, edge)
    rCol[i * 3 + 2] = mix(.82 * shade, .32, edge)
  }
  roadGeo.setAttribute('color', new T.BufferAttribute(rCol, 3))
  roadGeo.computeVertexNormals()
  const roadMat = finish(0xffffff, .9, .02, {
    map: gColor, normalMap: gNormal, normalScale: new T.Vector2(.85, .85), vertexColors: true,
  })
  const roadMesh = form(scene, roadGeo, roadMat)
  roadMesh.castShadow = false

  // Sculpted textured Nordic meadow, ditches & forest floor on both sides of the road
  const landGeo = new T.PlaneGeometry(240, 140, 120, 64)
  landGeo.rotateX(-PI / 2)
  const lPos = landGeo.attributes.position
  const lUv = landGeo.attributes.uv
  for (let i = 0; i < lPos.count; i++) {
    const x = lPos.getX(i), z = lPos.getZ(i)
    const az = Math.abs(z)
    lPos.setY(i, az < 3.4 ? roadHeight(x, z) - .14 : roadHeight(x, z))
    lUv.setXY(i, x * .12, z * .12)
  }
  landGeo.computeVertexNormals()
  const landMat = meadowGround(0x465928, 0x627036, 0x7a6d45)
  const landMesh = form(scene, landGeo, landMat)
  landMesh.castShadow = false

  // Sky-catching rainwater sitting naturally inside the shallow rut puddles
  const puddleMirror = new Reflector(new T.PlaneGeometry(46, 5.2), {
    color: 0x8ea0b2,
    textureWidth: 512,
    textureHeight: 256,
  })
  puddleMirror.rotation.x = -PI / 2
  puddleMirror.position.set(0, -.016, 0)
  scene.add(puddleMirror)
  onDrop?.(() => { puddleMirror.getRenderTarget().dispose(); puddleMirror.dispose?.() })

  // ---------- 2. Lush Forest, Granite Boulders, Dense Roadside Grass, Utility Poles, Fence & Weathered HAX Sign ----------
  const rockMat = concreteMat({ color: 0x6c6860, rx: 2, ry: 2, seed: 73 })
  for (const [bx, bz, sx, sy, sz] of [
    [-6.2, -5.8, 1.3, .75, 1.1], [2.4, -6.5, 1.8, 1.1, 1.4], [11.5, -5.2, 1.4, .85, 1.1],
    [-11.0, 6.2, 1.6, .95, 1.3], [7.8, 6.6, 1.1, .65, .95], [15.5, 4.8, .9, .55, .8],
  ]) {
    const b = form(scene, new T.DodecahedronGeometry(1, 1), rockMat, bx, roadHeight(bx, bz) + sy * .35, bz)
    b.scale.set(sx, sy, sz); b.rotation.set(bx, bz, .4)
  }

  // Dense spruce & birch forest on both sides stretching to the horizon (keep camera corridor clear on +Z)
  const fir = spruceGeometry(4)
  instances(scene, fir, conifer, 290, o => {
    const s = random() < .58 ? -1 : 1
    const x = random() * 190 - 95
    let z = s * (6.8 + random() * 44)
    if (s > 0 && x > 1 && x < 18 && z < 11) z += 6.5
    o.position.set(x, roadHeight(x, z) - .35, z)
    o.scale.setScalar(7 + random() * 12)
    o.rotation.y = random() * 6.28
    return new T.Color(.68 + random() * .38, .76 + random() * .36, .62 + random() * .26)
  })
  for (let i = -9; i <= 9; i++) {
    const bx = i * 9.5 + (random() - .5) * 3, bz = -(6.6 + random() * 6.5)
    birch(scene, bx, bz, 8 + random() * 4)
  }

  // Lush instanced Nordic roadside meadow grass & tall ditch weeds (4800 curved blades along both shoulders & ditches!)
  const blade = new T.PlaneGeometry(.055, 1, 1, 3)
  const bp = blade.attributes.position
  for (let i = 0; i < bp.count; i++) {
    const y = bp.getY(i) + .5
    bp.setXYZ(i, bp.getX(i) * (1 - y * .9), y, .26 * y * y)
  }
  blade.computeVertexNormals()
  instances(scene, blade, finish(0x8c984e, .9, 0, { side: T.DoubleSide }), 5200, (o, i) => {
    const side = i % 2 ? 1 : -1
    const x = random() * 54 - 24
    const z = side * (3.15 + random() * 5.2)
    o.position.set(x, roadHeight(x, z) - .02, z)
    o.rotation.set((random() - .5) * .25, random() * PI * 2, 0)
    o.scale.set(.6 + random() * 1.1, .16 + random() * .42 + (Math.abs(z) > 3.8 ? .16 : 0), 1)
    return new T.Color().setHSL(.22 + (random() - .5) * .06, .34 + random() * .16, .24 + random() * .2)
  })

  // Wooden utility poles + sagging overhead power lines + old Nordic split-rail fence & red rural mailbox along the far ditch!
  const poleWood = finish(0x524132, .88)
  const wireMat = finish(0x1e2024, .5, .4)
  const poles = [-36, -16, 4, 24, 44]
  for (let p = 0; p < poles.length; p++) {
    const px = poles[p], pz = -6.2, py = roadHeight(px, pz)
    drum(scene, poleWood, px, py + 4.4, pz, .12, 8.8)
    slab(scene, poleWood, px, py + 8.1, pz, .16, .14, 1.55)
    if (p < poles.length - 1) {
      const nx = poles[p + 1], ny = roadHeight(nx, pz)
      for (const dz of [-.6, .6]) {
        tube(scene, wireMat, .016, [px, py + 8.15, pz + dz], [(px + nx) / 2, (py + ny) / 2 + 7.55, pz + dz], [nx, ny + 8.15, pz + dz])
      }
    }
  }
  instances(scene, fir, conifer, 110, o => {
    o.position.set(-65 - random() * 33, -1.8, (random() - .5) * 55)
    o.scale.setScalar(8 + 11 * random())
  })
  // Old weathered wooden fence posts & rails + red POSTI mailbox near the HAX sign
  for (let fx = -14; fx <= 16; fx += 3.2) {
    const fz = -5.6, fy = roadHeight(fx, fz)
    drum(scene, poleWood, fx, fy + .55, fz, .065, 1.2)
    if (fx < 15) {
      rod(scene, poleWood, .042, [fx, fy + .92, fz], [fx + 3.2, roadHeight(fx + 3.2, fz) + .92, fz])
      rod(scene, poleWood, .042, [fx, fy + .48, fz], [fx + 3.2, roadHeight(fx + 3.2, fz) + .48, fz])
    }
  }
  // Red Finnish mailbox on a post beside the ditch
  const mbX = -2.2, mbZ = -4.2, mbY = roadHeight(mbX, mbZ)
  drum(scene, poleWood, mbX, mbY + .62, mbZ, .05, 1.25)
  slab(scene, finish(0xb8241c, .45, .2), mbX, mbY + 1.28, mbZ, .32, .38, .24, .02)
  slab(scene, finish(0x981c16, .45, .2), mbX, mbY + 1.49, mbZ, .36, .05, .28)

  // Roadside grass & wildflower tufts lining both ditches and foreground camera shoulder
  const tuftSpots = []
  for (let tx = -22; tx <= 24; tx += 2.2) {
    tuftSpots.push([tx, roadHeight(tx, -3.55), -3.55, 10, .85])
    tuftSpots.push([tx, roadHeight(tx, 3.55), 3.55, 10, .85])
    tuftSpots.push([tx, roadHeight(tx, -5.2), -5.2, 8, 1.1])
  }
  weedTufts(scene, tuftSpots, { color: 0x6c7c3e, height: .48, seed: 89 })

  // Classic weathered yellow-and-black Finnish village sign: "HAX" on galvanized post with mounting bolts!
  const signPost = node(scene, -.3, roadHeight(-.3, -3.85), -3.85)
  drum(signPost, finish(0x8a9096, .38, .76), 0, 1.55, 0, .055, 3.1)
  slab(signPost, finish(0x464a50, .5, .6), 0, 2.55, .06, 2.48, .98, .05)
  const haxTex = bitmap(512, 200, (c, w, h) => {
    c.fillStyle = '#f2c324'; c.fillRect(0, 0, w, h)
    c.strokeStyle = '#18181c'; c.lineWidth = 14; c.strokeRect(10, 10, w - 20, h - 20)
    c.fillStyle = '#18181c'; c.font = '800 124px Rubik'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText('HAX', w / 2, h / 2 + 5)
    // Subtle mud splatters on bottom of sign
    c.fillStyle = 'rgba(72,56,42,0.28)'
    for (let i = 0; i < 18; i++) {
      c.beginPath(); c.arc((i * 37) % w, h - 18 - (i * 19) % 45, 3 + (i % 5), 0, PI * 2); c.fill()
    }
  })
  const haxSign = form(signPost, new T.PlaneGeometry(2.4, .92), finish(0xffffff, .48, .12, { map: haxTex }), 0, 2.55, .09)
  signPost.rotation.y = .65
  void haxSign

  // The Golf's near front tyre and rim are parts 4 and 5 in the export.
  const car = node(scene), wheel = node(scene)
  // Keep the tyres and trim on the same rotating pivots. Only the near front wheel detaches.
  const rear = node(car, -1.201, .318, 0), front = node(car, 1.202, .318, 0)
  const body = vcol(.4, .26)
  // Split the detachable pair separately since the two front wheels share an axle.
  function golfParts(loose) {
    let part = 1, end = golfShapes.body1.f.length
    return filmGeometry(golf.rest, i => {
      while (i >= end) end += golfShapes['body' + ++part].f.length
      if (loose !== (part === 4 || part === 5)) return null
      if (part >= 12 && part <= 15) return rear.position.x
      if (part >= 2 && part <= 5) return front.position.x
      return 0
    }, .318)
  }
  for (const { x, g } of golfParts(false)) form(x === rear.position.x ? rear : x ? front : car, g, body)
  form(wheel, golfParts(true)[0].g.translate(0, 0, -.718), body)
  form(car, filmGeometry(golf.paint)[0].g, finish(0x9e2415, .25, .48))
  form(car, filmGeometry(golf.front)[0].g, lit(0xffecc4, 1.9))
  form(car, filmGeometry(golf.rear)[0].g, lit(0xcf2013))
  contact(car, 0, .015, 0, 4.6, 2.2)
  type(car, 'BOR-18', .46, .11, 1.95, .4, 0).rotation.y = PI / 2
  for (const z of [-.86, .86]) {
    const cap = node(rear, 0, 0, z)
    drum(cap, 0x343338, .116, .161, 0, .012, .038, 'z')
    for (let i = 0; i < 5; i++) drum(cap, 0xb7b6ac, .065 * cos(i * PI * .4), .065 * sin(i * PI * .4), 0, .014, .022, 'z')
    hoop(cap, 0x575958, 0, 0, 0, .185, .015)
    for (let i = 0; i < 8; i++) drum(cap, 0x19191c, .136 * cos(i * PI / 4), .136 * sin(i * PI / 4), 0, .026, .016, 'z')
  }
  drum(car, finish(0x626568, .42, .75), 1.202, .318, .68, .14, .14, 'z')
  for (const side of [-1, 1]) {
    const steel = finish(0xc8cacb, .32, .72)
    hoop(wheel, steel, 0, 0, .142 * side, .175, .012)
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4
      drum(wheel, 0x19191c, cos(a) * .136, sin(a) * .136, .145 * side, .025, .02, 'z')
    }
  }

  // Dust clouds, mud puddle splash droplets, metallic snap sparks & wheeling crows overhead
  const dust = range(22, () => mist(scene, 0xb89f82, 0, .4, 0, 1.5, 1.5, .52))
  const sparks = range(14, () => {
    const sp = mist(scene, 0xffd268, 0, -20, 0, .35, .35, 0)
    sp.material.blending = T.AdditiveBlending
    return sp
  })
  const updateBirds = flock(scene, { count: 6, center: [-4, 16, -24], spread: [28, 4, 16], color: 0x24262c, scale: .48, speed: 1.1 })

  return (cam, _id, u, t) => {
    cinema.update(cam, t)
    updateBirds(t)
    const snapU = HAX_SNAP
    const age = Math.max(0, u - snapU)
    const tx = -11 + 25 * u - 31 * age * age
    const bounce = .035 * Math.abs(sin(t * 19)) * (1 - ease(age * 5))
    const sag = ease(age / .13)
    car.position.set(tx, .055 + bounce - .065 * sag, 0)
    car.rotation.z = -.04 * sag + .009 * sin(t * 17)
    car.rotation.x = .085 * sag
    rear.rotation.z = front.rotation.z = -tx / .318
    const hubX = tx + 1.202, hubZ = .718
    const wx = hubX + 31 * age * age
    wheel.position.set(wx, .346 + bounce + Math.abs(sin(age * 23)) * .2 * (1 - 2 * age), hubZ + age * 5.2)
    wheel.rotation.set(.13 * sin(age * 26), -.2 * sag, -wx / .318)
    // Brief burst of hot orange-white sparks right when the axle snaps!
    const sparkAge = u - snapU
    sparks.forEach((sp, i) => {
      if (sparkAge > 0 && sparkAge < .28) {
        const k = sparkAge / .28, a = i * 2.39
        sp.position.set(hubX + cos(a) * k * 2.8, .35 + Math.abs(sin(a * 2)) * k * 1.9 - k * k * 1.8, hubZ + sin(a) * k * 2.4)
        sp.material.opacity = (1 - k) * .95
      } else sp.material.opacity = 0
    })
    dust.forEach((d, i) => {
      const f = ((i / 22) + u * 2.4) % 1
      d.position.set(tx - 1.4 + (i % 3) * .42 - f * 3.2, .38 + f * 1.5, (i % 2 ? 1.25 : -1.25) + sin(i * 4) * .55)
      d.scale.setScalar(.85 + f * 2.4)
      d.material.opacity = .44 * sin(f * PI)
    })
    shot(cam, [mix(2.4, 9.6, ease(u)), mix(.98, .52, ease(u)), mix(4.2, 3.1, ease(u))],
      [mix(tx + 1, wheel.position.x, ease((u - snapU) * 2.5)), mix(.88, .46, ease((u - snapU) * 2)), mix(0, wheel.position.z, ease((u - snapU) * 2))],
      42, .028 * sin(t * 9))
  }
}

// Draw the official Snigel snail logo (matches src/assets/buildings/snigelLogo.js).
function drawSnail(c, w, h, word = true) {
  c.fillStyle = '#ffd21f'; c.fillRect(0, 0, w, h)
  const s = Math.min(w, word ? h * .64 : h) / 256
  const cx = w / 2 + 6 * s, cy = (word ? h * .37 : h / 2) + 4 * s
  c.fillStyle = '#e1251b'
  c.beginPath(); c.ellipse(cx - 10 * s, cy + 62 * s, 96 * s, 16 * s, 0, 0, PI * 2); c.fill()
  c.lineWidth = 7 * s; c.strokeStyle = '#e1251b'; c.lineCap = 'round'
  for (const dx of [-8, 8]) {
    c.beginPath(); c.moveTo(cx - 88 * s, cy + 52 * s); c.lineTo(cx - 108 * s + dx * s, cy - 6 * s); c.stroke()
    c.beginPath(); c.arc(cx - 108 * s + dx * s, cy - 8 * s, 6 * s, 0, PI * 2); c.fill()
  }
  c.fillStyle = '#ffe680'; c.beginPath(); c.arc(cx + 10 * s, cy, 64 * s, 0, PI * 2); c.fill()
  c.lineWidth = 9 * s; c.stroke()
  c.beginPath()
  for (let a = 0; a < PI * 5.2; a += .05) {
    const q = 58 * s * (1 - a / (PI * 5.6))
    c.lineTo(cx + 10 * s + cos(a) * q, cy + sin(a) * q)
  }
  c.stroke()
  if (word) {
    c.fillStyle = '#e1251b'; c.font = `900 ${Math.round(h * .19)}px Rubik`; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText('SNIGEL', w / 2, h * .85)
  }
}

// Detailed fuel dispenser with stainless base, red/yellow housing, backlit digital LCD, grade stickers & hanging rubber hoses.
function fuelPump(parent, x, z, steel, redPaint, yellowPaint, darkRubber) {
  const g = node(parent, x, .18, z)
  // Stainless lower cabinet + kick plinth
  slab(g, finish(0x282c32, .55, .4), 0, .06, 0, 1.02, .12, .62)
  slab(g, steel, 0, .54, 0, .94, .84, .56, .02)
  // Red upper frame + yellow Snigel valance cap
  slab(g, redPaint, 0, 1.38, 0, .98, .92, .58, .02)
  slab(g, yellowPaint, 0, 1.94, 0, 1.04, .26, .64, .02)
  // Glowing LCD litre/price display on both faces
  const lcdTex = bitmap(256, 160, (c, w, h) => {
    c.fillStyle = '#10151c'; c.fillRect(0, 0, w, h)
    c.strokeStyle = '#38424e'; c.lineWidth = 5; c.strokeRect(4, 4, w - 8, h - 8)
    c.fillStyle = '#142620'; c.fillRect(16, 16, w - 32, 46)
    c.fillStyle = '#68ffb2'; c.font = '700 32px Inter'; c.textAlign = 'right'
    c.fillText('76.61 €', w - 24, 51)
    c.fillStyle = '#142620'; c.fillRect(16, 72, w - 32, 38)
    c.fillStyle = '#ffe168'; c.font = '700 26px Inter'
    c.fillText('42.80 L', w - 24, 100)
    // Grade badges (95 E10 green, DIESEL black/yellow)
    c.fillStyle = '#1e8a48'; c.fillRect(16, 118, 106, 30)
    c.fillStyle = '#1c1e22'; c.fillRect(134, 118, 106, 30)
    c.fillStyle = '#fff'; c.font = '800 18px Inter'; c.textAlign = 'center'
    c.fillText('95 E10', 69, 139)
    c.fillStyle = '#ffd21f'; c.fillText('DIESEL', 187, 139)
  })
  const lcdMat = finish(0xffffff, .25, .1, { map: lcdTex, emissiveMap: lcdTex, emissive: new T.Color(0xd8ffee), emissiveIntensity: 1.1 })
  for (const s of [-1, 1]) {
    const face = form(g, new T.PlaneGeometry(.76, .48), lcdMat, 0, 1.38, s * .295)
    if (s < 0) face.rotation.y = PI
  }
  // Curved black rubber fuel hoses hanging on both sides with steel nozzle holsters
  for (const s of [-1, 1]) {
    slab(g, finish(0x1a1e24, .5, .4), s * .51, 1.25, .04, .08, .28, .18)
    tube(g, darkRubber, .024, [s * .52, 1.82, 0], [s * .68, 1.15, .08], [s * .62, .48, .06], [s * .52, 1.16, .04])
  }
  return g
}

// Snigel Gas Station Autumn morning Refuel — Real hollow lit shop, detailed pumps, wet reflective tarmac, 1.99/1.79 prices & 745 coal.
export function snigel(scene, ctx) {
  const { random, onDrop } = ctx
  const cinema = setupCinema(scene, ctx, {
    sunAlt: 4.8, sunDir: [.46, .24, -1], clouds: .38, crisp: .22,
    fogColor: 0xe7bd91, fogDensity: .018, exposure: 1.02,
    envIntensity: .65, envGround: 0x5c4940, shadowSpan: 34,
    keyColor: 0xffc079, keyIntensity: 3.5, skyIntensity: .86,
    skyGround: 0x563832, rimColor: 0xffda8b, rimIntensity: 1.15,
  })

  const concrete = concreteMat({ color: 0x8e8c84, rx: 4, ry: 2, seed: 47 })
  const darkConcrete = concreteMat({ color: 0x4c5058, rx: 3, ry: 2, seed: 51 })
  const wallPlaster = concreteMat({ color: 0xe6e1d5, rx: 3, ry: 1, roughness: .84, bump: .02, seed: 53 })
  const roofCorrug = corrugatedMat({ color: 0x383e48, rx: 6, ry: 2 })
  const redPaint = finish(0xd8241a, .36, .18)
  const yellowPaint = finish(0xffce1c, .32, .12)
  const steel = finish(0xa8b0b8, .28, .82)
  const darkSteel = finish(0x242830, .46, .68)
  const darkRubber = finish(0x16181c, .85, .05)

  // ---------- 1. Rain-Slicked Reflective Autumn morning Forecourt (Planar Reflector + Semi-Transparent Wet Asphalt) ----------
  const mirror = new Reflector(new T.PlaneGeometry(90, 62), {
    color: 0x5c6476,
    textureWidth: 512,
    textureHeight: 512,
  })
  mirror.rotation.x = -PI / 2
  mirror.position.set(2, -.005, 4)
  scene.add(mirror)
  onDrop?.(() => { mirror.getRenderTarget().dispose(); mirror.dispose?.() })

  const wetMat = asphaltMat({ rx: 14, ry: 10, wet: .45, seed: 61 })
  wetMat.transparent = true
  wetMat.opacity = .74
  const tarmac = form(scene, new T.PlaneGeometry(150, 96), wetMat, 0, .004, 0)
  tarmac.rotation.x = -PI / 2; tarmac.castShadow = false

  // Grass verge islands & kerbs bordering the forecourt (matching src/world/sites.js layout)
  const grass = finish(0x1c2b1e, .94)
  for (const [gx, gz, gw, gd] of [[-18, -11, 16, 18], [16, -11, 18, 18], [12.5, 4.5, 6.2, 6.5]]) {
    slab(scene, concrete, gx, .08, gz, gw, .18, gd)
    slab(scene, grass, gx, .12, gz, gw - .45, .14, gd - .45)
  }
  // White parking bay lines & yellow tank-fill box on the wet forecourt
  const paintLine = finish(0xd8dce2, .65, 0, { transparent: true, opacity: .78 })
  for (let i = 0; i < 4; i++) {
    const l = form(scene, new T.PlaneGeometry(.12, 4.6), paintLine, -10.5 + i * 2.8, .012, 8.8)
    l.rotation.x = -PI / 2; l.castShadow = false
  }
  // Underground fuel tank filler lids inside yellow hazard box & twin steel vent pipes (from sites.js!)
  for (const sx of [-1.05, 1.05]) slab(scene, yellowPaint, -10.2 + sx, .014, -1.8, .12, .01, 3.2)
  for (const sz of [-2.6, -1.0]) drum(scene, darkSteel, -10.2, .03, sz, .42, .06)
  for (const dz of [-.45, .45]) {
    drum(scene, steel, -10.6, 2.2, -9.8 + dz, .08, 4.4)
    drum(scene, darkSteel, -10.6, 4.45, -9.8 + dz, .13, .22)
  }

  // ---------- 2. Hollow Lit Snigel Shop (Real Glazed Storefront + Stocked Shelves, Chiller & Korvgrill Inside!) ----------
  const st = node(scene, 0, 0, -2)
  const shop = node(st, -.8, 0, -9.6)
  // Concrete plinth & raised sidewalk apron with kerb
  slab(shop, concrete, 0, .09, 4.6, 17.6, .18, 2.4)
  slab(shop, darkConcrete, 0, .22, 0, 16.4, .44, 7.4)
  // Hollow walls (back, left, right, upper fascia & lower front wall under windows)
  slab(shop, wallPlaster, 0, 2.35, -3.45, 16, 4.1, .28) // back
  for (const s of [-1, 1]) slab(shop, wallPlaster, s * 7.88, 2.35, 0, .28, 4.1, 7.2) // sides
  slab(shop, wallPlaster, 0, 3.85, 3.48, 16, 1.1, .26) // above window
  slab(shop, wallPlaster, -3.8, .55, 3.48, 8.2, .75, .26) // below left windows
  slab(shop, wallPlaster, 5.8, .55, 3.48, 4.2, .75, .26) // below right window
  slab(shop, wallPlaster, 7.1, 2.1, 3.48, 1.6, 3.8, .26) // far-right pier
  // Red fascia parapet, metal coping & rooftop HVAC unit
  slab(shop, redPaint, 0, 4.62, 0, 16.6, .58, 7.6)
  slab(shop, yellowPaint, 0, 4.3, 0, 16.65, .14, 7.65)
  slab(shop, roofCorrug, 0, 4.96, 0, 16.1, .16, 7.1)
  slab(shop, darkSteel, -4.5, 5.5, -1.2, 2.6, 1.0, 2.0)
  // Interior tiled floor, back stocked shelves, central gondola, glowing drink chiller & checkout counter with korvgrill!
  slab(shop, finish(0xbab4a4, .55), 0, .18, 0, 15.6, .08, 6.8)
  const goodsCols = [0xe1251b, 0xffd21f, 0x2f7fc8, 0x3aa655, 0xf08a24, 0xf4f1ea, 0x8e4fb0]
  // Back wall shelving + colourful stocked goods
  for (let tier = 0; tier < 4; tier++) {
    const sy = .65 + tier * .58
    slab(shop, finish(0x8c9298, .5), -2.2, sy, -2.95, 10.4, .06, .62)
    for (let gx = -7.0; gx < 2.6; gx += .48) {
      if ((Math.round(gx * 5) + tier) % 7 === 0) continue
      const gh = .26 + ((tier * 3 + Math.abs(Math.round(gx * 3))) % 3) * .08
      slab(shop, finish(goodsCols[(Math.abs(Math.round(gx * 2)) + tier * 2) % goodsCols.length], .55), gx, sy + gh / 2 + .03, -2.92, .36, gh, .34)
    }
  }
  // Glowing refrigerated beverage chiller on the right back wall
  slab(shop, finish(0xd8e0e6, .3, .2), 5.2, 1.4, -2.85, 3.6, 2.4, .8)
  slab(shop, lit(0x9ce2ff, 1.6), 5.2, 1.5, -2.42, 3.3, 1.75, .06)
  // Checkout counter with glowing till, coffee machine & korvgrill (sausage roller) near the door
  slab(shop, finish(0x323b46, .55), 4.6, .65, 1.2, 3.2, 1.0, 1.1)
  slab(shop, finish(0xd8d2c4, .45), 4.6, 1.18, 1.2, 3.35, .08, 1.2)
  slab(shop, lit(0x9ee8ff, 1.3), 5.3, 1.45, 1.15, .42, .32, .12) // till display
  slab(shop, steel, 3.6, 1.34, 1.2, .72, .26, .55) // korvgrill
  for (let s = 0; s < 4; s++) drum(shop, finish(0xb24a24, .5), 3.6, 1.5, 1.02 + s * .12, .035, .48, 'x') // sausages!
  // Warm interior ceiling strip lights illuminating the stocked shop & spilling out through the glass
  for (const lz of [-1.2, 1.4]) {
    slab(shop, lit(0xfff0c8, 3.2), 0, 4.05, lz, 13.6, .08, .28)
  }
  light(shop, 0xffe4ad, 28, -.5, 3.3, .8)
  light(shop, 0xffe8ba, 22, 4.2, 3.1, 1.6)
  // Aluminum window mullions, open glass entry door & reflective glass storefront panes
  const glassMat = finish(0xa8d4ee, .06, .3, { transparent: true, opacity: .18, depthWrite: false })
  form(shop, new T.PlaneGeometry(14.8, 2.55), glassMat, -.3, 2.15, 3.52)
  for (const mx of [-7.6, -5.2, -2.8, -.4, 1.4, 3.6, 6.2]) slab(shop, darkSteel, mx, 2.15, 3.54, .09, 2.68, .12)
  slab(shop, darkSteel, 0, .92, 3.54, 15.2, .09, .12)
  slab(shop, darkSteel, 0, 3.35, 3.54, 15.2, .09, .12)
  // Snigel snail emblem on the shop right pier + A-frame "KORV 3,50 €" sandwich board + trash bin & bollards
  const smallSnail = bitmap(256, 256, (c, w, h) => drawSnail(c, w, h, false))
  form(shop, new T.PlaneGeometry(1.3, 1.3), finish(0xffffff, .4, .1, { map: smallSnail, emissiveMap: smallSnail, emissive: new T.Color(0xffd24a), emissiveIntensity: .5 }), 7.1, 2.75, 3.64)
  const posterTex = bitmap(192, 256, (c, w, h) => {
    c.fillStyle = '#ffd21f'; c.fillRect(0, 0, w, h)
    c.strokeStyle = '#e1251b'; c.lineWidth = 10; c.strokeRect(8, 8, w - 16, h - 16)
    c.fillStyle = '#e1251b'; c.font = '900 44px Rubik'; c.textAlign = 'center'
    c.fillText('KORV', w / 2, 92)
    c.fillStyle = '#181a20'; c.font = '800 40px Inter'
    c.fillText('3,50 €', w / 2, 165)
    c.font = '700 24px Rubik'; c.fillText('+ KAFFE', w / 2, 218)
  })
  const board = node(shop, .75, .62, 4.35); board.rotation.y = .22
  slab(board, darkSteel, 0, 0, -.03, .72, 1.02, .06)
  form(board, new T.PlaneGeometry(.64, .92), finish(0xffffff, .5, 0, { map: posterTex }), 0, 0, .01)
  drum(shop, darkSteel, 4.1, .52, 4.4, .26, .9) // waste bin
  for (const bx of [-5.8, -1.6, 2.6, 6.2]) {
    drum(shop, steel, bx, .48, 5.4, .09, .92)
    drum(shop, yellowPaint, bx, .78, 5.4, .095, .14)
  }

  // ---------- 3. Snigel Canopy, Structural Columns, LED Soffit Panels & Detailed Pump Islands ----------
  // Four structural columns with yellow/black hazard base wraps
  for (const x of [-6.2, 6.2]) for (const z of [-2.4, 2.4]) {
    slab(st, finish(0xe8e6de, .42, .18), x, 2.55, z, .48, 5.1, .48, .03)
    slab(st, yellowPaint, x, .55, z, .52, .95, .52, .02)
    slab(st, darkSteel, x, .55, z, .53, .22, .53)
  }
  // White underside soffit + seamless backlit yellow Snigel fascia + red top trim + glowing SNIGEL lettering
  slab(st, finish(0xeaeae6, .48, .12), 0, 4.96, 0, 17.0, .32, 8.2)
  const canopyYellow = finish(0xffce1c, .32, .12, { emissive: new T.Color(0xffc424), emissiveIntensity: .38 })
  slab(st, canopyYellow, 0, 5.44, 0, 17.4, .78, 8.6)
  slab(st, redPaint, 0, 5.9, 0, 17.6, .22, 8.8)
  const fascia = type(st, 'SNIGEL', 7.4, .76, 0, 5.45, 4.32, '#e1251b', '#ffd21f')
  fascia.material.emissiveMap = fascia.material.map
  fascia.material.emissive.setHex(0xffc424)
  fascia.material.emissiveIntensity = .38
  // Recessed LED canopy floodlight panels casting rich warm-white pools onto the wet forecourt and Volvo
  for (const x of [-4.2, 0, 4.2]) {
    for (const z of [-1.7, 1.7]) {
      slab(st, darkSteel, x, 4.78, z, 1.65, .07, 1.05)
      slab(st, lit(0xfff4d8, 3.8), x, 4.74, z, 1.48, .04, .9)
    }
    const pool = mist(st, 0xfff0cc, x, 4.5, 0, 5.4, 3.2, .36)
    pool.material.blending = T.AdditiveBlending
    light(st, 0xffecc0, 26, x, 4.45, .4)
  }
  // Raised concrete pump island with rounded kerbs, yellow crash hoops, 3 detailed pumps & squeegee/towel stands
  slab(st, concrete, 0, .09, 0, 11.4, .18, 1.55, .08)
  for (const s of [-1, 1]) {
    hoop(st, yellowPaint, s * 5.45, .48, 0, .42, .055, 'z')
    drum(st, yellowPaint, s * 5.45, .28, .42, .055, .48)
    drum(st, yellowPaint, s * 5.45, .28, -.42, .055, .48)
  }
  for (const px of [-3.6, 0, 3.6]) {
    fuelPump(st, px, 0, steel, redPaint, yellowPaint, darkRubber)
  }
  for (const tx of [-1.8, 1.8]) {
    slab(st, finish(0x2e3540, .55, .3), tx, .52, 0, .38, .72, .38) // towel & bin dispenser
    drum(st, finish(0x1f5c9e, .45), tx, .94, 0, .12, .22) // blue squeegee bucket
  }

  // ---------- 4. Iconic Glowing Snigel Price Pylon (95 E10 = 1.99, DIESEL = 1.79 — preserved!) ----------
  const pylon = node(scene, 11.4, 0, 3.2)
  // Concrete plinth + twin steel pylon legs
  slab(pylon, concrete, 0, .2, 0, 3.9, .4, 1.1)
  for (const sx of [-1.52, 1.52]) slab(pylon, darkSteel, sx, 4.7, 0, .28, 9.4, .48)
  slab(pylon, finish(0x1d222c, .55, .35), 0, 5.2, 0, 3.35, 7.6, .52)
  const snailTex = bitmap(512, 512, (c, w, h) => drawSnail(c, w, h, true))
  const snailMat = finish(0xffffff, .32, .1, { map: snailTex, emissiveMap: snailTex, emissive: new T.Color(0xffd95c), emissiveIntensity: .95 })
  form(pylon, new T.PlaneGeometry(3.15, 3.15), snailMat, 0, 7.25, .28)
  const priceTex = bitmap(256, 320, (pg, w, h) => {
    pg.fillStyle = '#090c12'; pg.fillRect(0, 0, w, h)
    pg.strokeStyle = '#e1251b'; pg.lineWidth = 8; pg.strokeRect(8, 8, w - 16, h - 16)
    for (const [idx, label, col, price] of [[0, '95 E10', '#4cff88', '1.99'], [1, 'DIESEL', '#ffcf4a', '1.79']]) {
      const y = 96 + idx * 136
      pg.fillStyle = '#9aa8bc'; pg.font = '800 26px Inter'; pg.textAlign = 'left'
      pg.fillText(label, 24, y - 34)
      pg.fillStyle = '#141a24'; pg.fillRect(20, y - 22, w - 40, 74)
      pg.fillStyle = col; pg.font = '800 72px Inter'; pg.textAlign = 'center'
      pg.fillText(price, w / 2, y + 36)
    }
  })
  form(pylon, new T.PlaneGeometry(2.92, 3.62), new T.MeshBasicMaterial({ map: priceTex }), 0, 3.55, .28)
  light(pylon, 0xffc83c, 18, 0, 6.2, 2.4)
  const pylonHalo = mist(pylon, 0xffcc48, 0, 6.6, .9, 7.5, 6.5, .26)
  pylonHalo.material.blending = T.AdditiveBlending

  // ---------- 5. Maroon Volvo 745 + Parked Car + Background Traffic & Forest ----------
  const car = oldCar(scene, 'volvo', 0x962138, true)
  contact(car, 0, .02, 0, 6.8, 3.0)
  // Real glowing headlamps & taillights + headlight ground spill cone
  for (const s of [-1, 1]) {
    const hl = mist(car, 0xffecc0, 2.4, .65, s * .68, 1.4, .9, .78)
    hl.material.blending = T.AdditiveBlending
    const tl = mist(car, 0xff281c, -2.35, .7, s * .66, 1.1, .6, .68)
    tl.material.blending = T.AdditiveBlending
  }
  const carBeam = light(car, 0xffeac2, 16, 4.5, .9, 0)
  void carBeam

  // Parked side car in the meet bay + distant passing car on the E18 behind the station
  const parked = oldCar(scene, 'golf', 0x2c4a6b, true)
  parked.position.set(-9.1, .012, 8.6)
  parked.rotation.y = -PI / 2 + .1
  const passer = oldCar(scene, 'lada', 0xc2b89c, true)
  passer.position.set(-20, .012, -22)
  for (const s of [-1, 1]) {
    const ph = mist(passer, 0xffe4b0, 2.2, .65, s * .6, 1.8, 1.0, .85)
    ph.material.blending = T.AdditiveBlending
  }

  // Foreground depth elements near the lens (kerb bollard & grass verge corner)
  drum(scene, darkSteel, 14.5, .5, 11.2, .12, 1.0)
  drum(scene, yellowPaint, 14.5, .85, 11.2, .126, .16)

  // Fluttering Snigel pennant flag & dark Nordic spruce forest behind the station
  const waveFlag = flagPole(scene, {
    x: 13.8, y: 0, z: -2.5, h: 8.6, w: 1.8, fh: 1.05,
    draw: (c, w, h) => drawSnail(c, w, h, false),
  })
  weedTufts(scene, [[12.5, .15, 2.2, 12, 1.2], [11.8, .15, 6.2, 10, 1.0], [-11.5, .15, -4.5, 12, 1.2]])

  const fir = spruceGeometry(4)
  instances(scene, fir, conifer, 140, o => {
    o.position.set(random() * 140 - 70, -.2, -22 - random() * 38)
    o.scale.setScalar(7 + random() * 12)
    o.rotation.y = random() * 6.28
    return new T.Color(.45 + random() * .25, .52 + random() * .25, .58 + random() * .25)
  })
  // Sunlit birches in front of the spruce line. Fallen leaves collect along the kerb.
  for (let i = 0; i < 19; i++) birch(scene, -28 + i * 3.3, -17 - random() * 5, 9 + random() * 8,
    { color: i % 3 ? [.74, .36, .032] : [.55, .13, .015], vary: .21, count: 410 })
  instances(scene, new T.CircleGeometry(1, 6), finish(0xffffff, .7, 0, { side: T.DoubleSide }), 850, o => {
    o.position.set(random() * 32 - 13, .018 + random() * .008, -.3 + 11 * random() ** 3)
    o.rotation.set(-PI / 2 + .12 * random(), 0, random() * PI)
    o.scale.set(.026 + random() * .033, .075, .02)
    return new T.Color().setHSL(.04 + .085 * random(), .72, .24 + random() * .24)
  })
  const soot = range(8, () => mist(scene, 0x99a3b2, -3, .4, 2.5, 1.8, 1.8, .075))
  return (cam, _id, u, t) => {
    cinema.update(cam, t)
    waveFlag(t)
    const cx = mix(-5.5, 6.8, u)
    car.position.set(cx, .015 + .008 * sin(t * 28), 2.3)
    car.userData.roll(cx)
    passer.position.x = mix(-32, 34, u)
    passer.userData.roll?.(passer.position.x)
    soot.forEach((m, i) => {
      const f = ((i / soot.length) + u * 2.1) % 1
      m.position.set(cx - 2.35 - f * 2.2, .26 + f * .56, 2.92 + .45 * sin(i * 5 + t * 3))
      m.scale.setScalar(.25 + f * 1.1)
      m.material.opacity = .075 * sin(f * PI)
    })
    shot(cam, [mix(6.8, 8.8, u), mix(2.35, 3.45, u), mix(15.0, 16.4, u)], [mix(4.0, 5.6, u), mix(3.2, 4.2, u), mix(.8, 1.6, u)], 45, -.015 + .025 * u)
  }
}
