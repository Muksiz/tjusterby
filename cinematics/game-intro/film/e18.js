// The Supra on the E18. +X is down the road, +Z is right (Finnish right-hand traffic).
// Two lanes per carriageway separated by a wide snowy median, with the oncoming
// carriageway further away on -Z. The E18 Borgå/Lovisa gantry faces -X (oncoming drivers).
import { T, PI, node, lit, slab, mist, shot, instances, range, type, light, bitmap, form, motes, finish, surfaceMat, sin, cos } from '../../trailer/art/workshop.js'
import { spruceGeometry, conifer } from '../../trailer/art/trees.js'
import { oldCar } from '../../trailer/art/oldcars.js'
import { forFilm } from '../../trailer/art/gameModel.js'
import { supraCar } from '../../../src/assets/vehicles/supra.js'
import { contact } from './shadow.js'
import { cameraRun, titleSign, SUPRA_SPEED } from './finale.js'
import { cuts } from './edit.js'
import { asphaltMat, concreteMat } from './setkit.js'

const OPP_Z = -19.2 // Centre of the oncoming (-X) two-lane carriageway across the median.
const TITLES = cuts.find(c => c.name === 'titles').start

export function e18(scene, { random, key, sky, rim, renderer, onDrop }) {
  // Enable ACESFilmic tone mapping & a lightweight night-sky PMREM env map for crisp car paint & wet asphalt reflections.
  if (renderer) {
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12
    const pmrem = new T.PMREMGenerator(renderer)
    const envScene = new T.Scene()
    envScene.background = new T.Color(0x16223d)
    const glowBand = new T.Mesh(new T.SphereGeometry(40, 16, 12), new T.MeshBasicMaterial({ color: 0x3b588c, side: T.BackSide }))
    envScene.add(glowBand)
    const rt = pmrem.fromScene(envScene, .04)
    glowBand.geometry.dispose(); glowBand.material.dispose(); pmrem.dispose()
    scene.environment = rt.texture
    scene.environmentIntensity = .65
    onDrop?.(() => { scene.environment = null; rt.dispose() })
  }
  scene.background.setHex(0x16203b)
  scene.fog = new T.FogExp2(0x283554, .0092)
  key.color.setHex(0xffc7aa)
  key.intensity = .35
  sky.intensity = .65
  rim.color.setHex(0x64b0ff)
  rim.intensity = 1.45
  const road = node(scene)
  const wetAsphalt = asphaltMat({ rx: 72, ry: 2, wet: .34, seed: 101 })
  const snowMat = surfaceMat(0xc3d7f2, 'powder', 28, .86, .035)
  const rockMat = concreteMat({ color: 0x424b5e, rx: 3, ry: 2, seed: 103 })
  const railSteel = finish(0x707e92, .42, .72)
  const postSteel = finish(0x526078, .48, .68)

  // Continuous wind-sculpted winter snow terrain with ploughed median & shoulder snowbanks (kept cleanly behind guardrails!)
  const terrainGeo = new T.PlaneGeometry(620, 220, 160, 128)
  terrainGeo.rotateX(-PI / 2)
  const tp = terrainGeo.attributes.position
  const tuv = terrainGeo.attributes.uv
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), z = tp.getZ(i)
    tuv.setXY(i, x * .045, z * .045)
    const d1 = Math.abs(z), d2 = Math.abs(z - OPP_Z)
    let y = -.42
    if (d1 < 5.0 || d2 < 5.0) {
      y = -.42
    } else if (z < -5.0 && z > OPP_Z + 5.0) {
      const m = Math.min(d1 - 5.0, d2 - 5.0)
      const ramp = Math.min(1, m / 1.4)
      const bank = Math.exp(-(((m - 1.6) / 1.5) ** 2))
      y = -.35 + ramp * (.3 + bank * (.72 + .22 * sin(x * .11 + z * .5) + .12 * cos(x * .27)))
    } else if (z > 5.0) {
      const s = z - 5.0
      const ramp = Math.min(1, s / 1.5)
      const bank = Math.exp(-(((s - 1.8) / 1.8) ** 2))
      y = -.35 + ramp * (.35 + bank * (.92 + .26 * sin(x * .13) + .14 * cos(x * .31)) + Math.max(0, s - 5) * .04 + .72 * sin(x * .035 + z * .06))
    } else if (z < OPP_Z - 5.0) {
      const s = (OPP_Z - 5.0) - z
      const ramp = Math.min(1, s / 1.5)
      const bank = Math.exp(-(((s - 1.8) / 1.8) ** 2))
      y = -.35 + ramp * (.35 + bank * (.92 + .24 * sin(x * .12) + .14 * cos(x * .29)) + Math.max(0, s - 5) * .04 + .72 * sin(x * .032 - z * .055))
    }
    tp.setY(i, y)
  }
  terrainGeo.computeVertexNormals()
  const terrain = form(road, terrainGeo, snowMat, 60, 0, 0)
  terrain.castShadow = false

  // Two separate 2-lane carriageways: ours (+X) centred at z = 0, oncoming (-X) at z = OPP_Z.
  const slushLine = finish(0xd4dde8, .72, 0, { transparent: true, opacity: .62 })
  for (const cz of [0, OPP_Z]) {
    const deck = form(road, new T.PlaneGeometry(580, 8.8), wetAsphalt, 60, 0, cz)
    deck.rotation.x = -PI / 2; deck.castShadow = false
    // Subtle snowy slush ribbons accumulated along the outer road edges & centreline
    for (const s of [-1, 1]) {
      const edgeSnow = form(road, new T.PlaneGeometry(580, .85), snowMat, 60, .009, cz + s * 4.05)
      edgeSnow.rotation.x = -PI / 2; edgeSnow.castShadow = false
      const gz = cz + s * 4.55
      slab(road, railSteel, 60, .48, gz, 580, .26, .14)
      slab(road, snowMat, 60, .63, gz, 580, .06, .18)
      instances(road, new T.BoxGeometry(.11, .54, .11), postSteel, 145, (o, i) => o.position.set(i * 4 - 230, .26, gz))
      slab(road, slushLine, 60, .01, cz + s * 3.68, 580, .012, .14)
    }
    instances(road, new T.BoxGeometry(3.2, .01, .14), slushLine, 64, (o, i) => o.position.set(i * 9 - 228, .012, cz))
  }
  instances(road, new T.BoxGeometry(.23, .08, .045), lit(0xffc97e, 1.8), 140, (o, i) => {
    o.position.set(Math.floor(i / 2) * 8 - 220, .57, i % 2 ? -4.35 : 4.35)
  })
  // Classic Finnish orange winter snow-marker poles (aurauskeppi) with reflective collars along outer shoulders!
  const markerOrange = finish(0xe8581a, .55)
  const markerWhite = lit(0xf4f8ff, 2.2)
  for (const [side, mz] of [[1, 5.1], [-1, OPP_Z - 5.1]]) {
    void side
    instances(road, new T.CylinderGeometry(.024, .024, 1.8, 6), markerOrange, 36, (o, i) => o.position.set(i * 15 - 210, .88, mz))
    instances(road, new T.CylinderGeometry(.028, .028, .22, 6), markerWhite, 36, (o, i) => o.position.set(i * 15 - 210, 1.48, mz))
  }

  // Craggy granite roadside rock cuts & snow-dusted Finnish spruce forest lining both sides
  for (const [side, edge] of [[1, 6.2], [-1, 25.4]]) {
    for (let i = 0; i < 18; i++) {
      const x = i * 26 - 160, h = 2.2 + 4.8 * sin(i * .58) ** 2
      const z = side * (edge + 13 + random() * 14)
      const rock = form(road, new T.DodecahedronGeometry(1, 1), rockMat, x, -.6, z)
      rock.scale.set(14, h, 8.5); rock.rotation.y = i * .7
      const cap = form(road, new T.DodecahedronGeometry(1, 1), snowMat, x, -.25, z)
      cap.scale.set(13.6, h * .98, 8.2); cap.rotation.y = i * .7
    }
    const fir = spruceGeometry(4)
    const { color } = fir.attributes
    for (let i = 0; i < color.count; i++) {
      const b = color.getY(i) * 5
      color.setXYZ(i, b * .7, b * .84, b)
    }
    instances(road, fir, conifer, 360, o => {
      o.position.set(random() * 500 - 170, -.35, side * (edge + 8 + random() * 48))
      o.scale.setScalar(6.5 + random() * 15)
      o.rotation.y = random() * 6.28
    })
  }
  const away = [0, -60, 0]
  const flakes = motes(scene, 0xbcd6ff, .043, 1700, (i, t) => t === null ? away : [
    (i * 3.173 + 300 - t * 52) % 46 - 30, (i * .71 + 12 - t) % 8, i * 5.812 % 26 - 15,
  ])
  // Warm lamps every 56 m on the right verge.
  const color = 0xffae65, z = 4.8, arm = 1.8, row = node(road), roadside = node(road)
  for (let i = -7; i <= 11; i++) {
    const x = 28 * i
    if (i % 2 === 0) {
      slab(row, 0x838690, x, 4.2, z, .13, 8.4, .13)
      slab(row, 0x838690, x, 8.4, (z + arm) / 2, .15, .12, z - arm)
      slab(row, lit(color, 3), x, 8.33, arm, 1.2, .14, .46)
      mist(row, color, x, 8.22, arm, 6, 4, .76)
    }
    // Distant lamp row along the oncoming carriageway so the far highway reads at night.
    const oz = OPP_Z + 4.8
    slab(row, 0x737782, x + 14, 4.2, oz, .12, 8.4, .12)
    slab(row, lit(0xffb46e, 2.5), x + 14, 8.33, OPP_Z + 1.8, 1.1, .14, .44)
    mist(row, 0xffb46e, x + 14, 8.22, OPP_Z + 1.8, 5.5, 3.6, .62)
  }
  // Only the closest lamp needs to illuminate the paint.
  const lamp = light(scene, color, 88, 0, 6.2, arm)
  // Roadside green E18 sign on the right verge (+Z), facing -X toward approaching +X traffic.
  {
    const x = 186, sz = 6.2
    for (const dz of [-.95, .95]) slab(roadside, 0x9197a2, x, 1.9, sz + dz, .14, 3.8, .14)
    const sign = node(roadside, x, 3.35, sz)
    sign.rotation.y = -Math.PI / 2 // Front (+Z local) faces -X (toward approaching +X traffic).
    const board = type(sign, 'E18', 2.8, 1.65, 0, 0, .1, '#fff', '#00694d')
    board.material.emissiveMap = board.material.map
    board.material.emissive.setHex(0xabffef)
  }
  const traffic = range(8, i => {
    const c = oldCar(scene, i % 2 ? 'golf' : 'volvo', i % 3 ? 0x526074 : 0xb92314, true)
    if (i % 2) {
      // Extra headlight glow so oncoming traffic reads clearly across the wide median.
      for (const s of [-1, 1]) {
        const g = mist(c, 0xffe4b8, 2.35, .62, s * .65, 1.5, .95, .7)
        g.material.blending = T.AdditiveBlending
      }
    }
    return c
  })
  const car = supraCar()
  const { exterior, wheels, flare, damageMeshes, wheelRadius } = car.userData
  for (const sprite of flare) sprite.removeFromParent()
  scene.add(forFilm(exterior))
  const headlamp = damageMeshes[4].material = lit(0xe4fbff, 3)
  const dipped = headlamp.color.clone()
  const paint = damageMeshes[0].material
  paint.roughness = .24
  paint.metalness = .47
  contact(exterior, 0, .025, 0, 6.3, 2.9)
  for (const s of [-1, 1]) {
    const halo = mist(exterior, 0x69daff, 2.16, .6, s * .68, 1.04, .56, .42)
    halo.material.blending = T.AdditiveBlending
    light(exterior, 0x84daff, 1.65, 4.6, .76, s * .68)
    // Warm tail-lamp glow so the Supra's rear reads vividly as it blasts under the gantry.
    const tail = mist(exterior, 0xff2b20, -2.18, .72, s * .64, .92, .48, .55)
    tail.material.blending = T.AdditiveBlending
  }
  // High beams: bloom at each lamp, a pool on the asphalt and a spot that catches the car ahead.
  const blooms = [-1, 1].map(s => {
    const bloom = mist(exterior, 0xdff6ff, 2.25, .62, s * .68, 2.1, 1.2, 0)
    bloom.material.blending = T.AdditiveBlending
    return bloom
  })
  const spill = bitmap(256, 128, (g, w, h) => {
    const px = g.createImageData(w, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = x / w, across = (y / h - .5) / (.12 + .34 * k)
      px.data.set([255, 255, 255, 255 * Math.min(1, k * 4) * (1 - k) ** 1.4 * Math.exp(-across * across * 2.2) * (1 - (2 * y / h - 1) ** 4)], 4 * (y * w + x))
    }
    g.putImageData(px, 0, 0)
  })
  const pool = form(exterior, new T.PlaneGeometry(24, 9), new T.MeshBasicMaterial({
    map: spill, color: 0xcfeaff, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  }), 14, .03, .5)
  pool.rotation.x = -Math.PI / 2
  const beam = new T.SpotLight(0xe6f6ff, 0, 60, .62, .7)
  beam.position.set(2.3, .7, 0)
  beam.target.position.set(18, .9, 3.4)
  exterior.add(beam, beam.target)
  // Fine winter road spray kicking up behind the Supra's rear tyres!
  const spray = motes(exterior, 0xd8e8ff, .12, 220, (i, t) => {
    const f = ((i * .037 + t * 4.5) % 1), side = i % 2 ? .72 : -.72
    return [-1.8 - f * 5.2, .12 + f * (.68 + .25 * sin(i * 5)), side + (sin(i * 11) * .32 * f)]
  })
  // Two quick flashes while closing on the red Volvo, before drawing level with it at t = 2.47.
  const flash = t => Math.max(...[1.95, 2.24].map(at => Math.min(1, Math.max(0, (.065 - Math.abs(t - at)) / .025))))
  // The end: the Supra pulls away towards the dark sign, drives beneath it as it lights up, and the camera falls back.
  const FROM = 16, SIGN = FROM + 92 // (where the snowbanks are low)
  let title
  const lerp = T.MathUtils.lerp, smooth = k => T.MathUtils.smoothstep(k, 0, 1)
  const storm = motes(scene, 0xcfe0ff, .1, 2600, (i, [s, run] = []) => s === undefined ? away : [
    ((i * 7.133 - run) % 74 + 74) % 74 - 8, ((i * 1.317 - s * 1.7) % 19 + 19) % 19, (i * 3.77 + 1.2 * Math.sin(s + i)) % 56 - 28,
  ])
  storm()
  function finale(cam, s) {
    title ??= titleSign(scene, road, SIGN)
    const run = cameraRun(s), d = FROM + run, sign = SIGN - d
    scene.background.setHex(0x0a1029)
    scene.fog.color.setHex(0x111a38)
    scene.fog.density = .0105
    key.intensity = .1
    rim.intensity = .55
    sky.intensity = .34
    lamp.intensity = 0
    row.visible = roadside.visible = false
    road.position.x = -d
    flakes(null)
    storm([s, run])
    beam.intensity = 0
    pool.visible = false
    title.update(s)
    const x = SUPRA_SPEED * s - run
    spray(s)
    for (const wheel of wheels) wheel.userData.spin.rotation.z = -SUPRA_SPEED * s / wheelRadius
    exterior.position.set(x, .012, -1.85 + .16 * Math.sin(s * 2.4))
    exterior.rotation.y = -.01 * Math.cos(s * 2.4)
    traffic.forEach((other, i) => {
      const n = Math.floor(i / 2), opposite = i % 2
      other.position.set(opposite ? 90 + 62 * n - 30 * s - run : 58 + 40 * n + 25 * s - run, .012, opposite ? (i % 4 === 1 ? OPP_Z + 1.85 : OPP_Z - 1.85) : 1.85)
      other.rotation.y = opposite ? Math.PI : 0
      other.userData.roll?.(25 * s)
    })
    const back = smooth(s / 2.3), shake = (1 - back) * (.012 * Math.sin(17 * s) + .006 * Math.cos(37 * s))
    shot(cam, [-7.4, lerp(1.25, 3.1, back) + shake, lerp(.5, -1.1, back)], [sign, lerp(3.2, 7.4, back), lerp(-1.4, -1.6, back)], lerp(46, 42, back), .02 * (1 - back))
  }
  return (cam, id, u, now) => {
    if (id === 'titles') return finale(cam, now - TITLES)
    const side = id === 'running'
    const t = (side ? 0 : 1.84) + 1.82 * u
    const d = 43 * t + 2.5 * t * t
    road.position.x = -d
    flakes(t)
    lamp.position.x = 56 * Math.round(d / 56) - d
    const high = flash(t)
    headlamp.color.copy(dipped).multiplyScalar(1 + high)
    for (const bloom of blooms) bloom.material.opacity = .6 * high
    pool.material.opacity = .2 * high
    pool.visible = high > 0
    beam.intensity = 520 * high
    for (const wheel of wheels) wheel.userData.spin.rotation.z = -d / wheelRadius
    spray(t)
    // Supra overtakes in the left (+X passing) lane at z = -1.85.
    const sz = -1.85 + .18 * Math.sin(t * 2)
    exterior.position.set(0, .009 + .004 * Math.sin(d * .48), sz)
    exterior.rotation.y = -.01 * Math.cos(t * 2)
    traffic.forEach((other, i) => {
      const opposite = i % 2
      const x = opposite
        ? 115 - d - 34 * t + Math.floor(i / 2) * 74
        : 62 - d + 24 * t + Math.floor(i / 2) * 48
      // Right-hand traffic: same-direction slower cars in right lane (+1.85), oncoming across median (-17.35 / -21.05).
      const z = opposite ? (i % 4 === 1 ? OPP_Z + 1.85 : OPP_Z - 1.85) : 1.85
      other.position.set(x, .012, z)
      other.rotation.y = opposite ? Math.PI : 0
      other.userData.roll?.(25 * t)
    })
    const bump = .014 * Math.sin(17 * t) + .007 * Math.cos(37 * t)
    if (side) {
      // Front-right tracking angle looking across the Supra toward the snowy median & oncoming carriageway on -Z.
      shot(cam, [7.9 - 3.6 * u, .68 + bump, 1.85 - .35 * u], [.1, .72, sz], 38, .035 - .045 * u)
    } else {
      // Past the tracking car: low chase from right-rear looking forward (+X) as the Supra blasts under the E18 gantry.
      shot(cam, [-2.4 - 7.4 * u, .95 + .48 * u + bump, 1.4 - .9 * u], [18 - 4 * u, 2.35 + 1.25 * u, -1.65], 36 + 4 * u, -.018 * Math.sin(4 * u))
    }
  }
}
