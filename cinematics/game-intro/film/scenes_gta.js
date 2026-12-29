// Five atmospheric & aerial scenes inspired by gtavi.webm, adapted to Borgå & Sköldvik:
// - `hidePolice`: Ducking inside the dark 745 cabin as blue Finnish POLIS strobes sweep across the glass
// - `redRefinery`: Colossal blood-red sun sinking behind Sköldvik towers & glowing E18 overpasses
// - `nightDrone`: High night drone over glowing Borgå å bridges & highway interchange traffic rivers
// - `cockpitHarbour`: Over-the-shoulder prop-plane cockpit banked low over Valkom's harbour cranes
// - `lighthouse`: Sunlit archipelago drone past a striped Finnish lighthouse & coastal sailboats
import { T, PI, node, form, slab, drum, oval, rod, finish, lit, mist, motes, instances, light, shot, range, mix, sin, cos } from '../../trailer/art/workshop.js'
import { filmGeometry } from '../../trailer/art/convoy.js'
import { spruceGeometry, conifer } from '../../trailer/art/trees.js'
import { skoldvik } from '../../trailer/art/skoldvik.js'
import { oldCar } from '../../trailer/art/oldcars.js'
import * as craneBase from '../../../src/assets/vehicles/hamnkran-base.js'
import * as craneTop from '../../../src/assets/vehicles/hamnkran-top.js'

const ease = x => {
  const c = Math.max(0, Math.min(1, x))
  return c * c * (3 - 2 * c)
}
const vcol = (r = .36, m = .22) => finish(0xffffff, r, m, { vertexColors: true })

// ---------- 1. Hiding in the Car as Police Strobes Sweep Past ----------
export function hidePolice(scene, { key, sky, rim }) {
  scene.background = new T.Color(0x050812)
  scene.fog = new T.FogExp2(0x080f20, .026)
  key.color.setHex(0x3a64b8)
  key.intensity = .25
  rim.color.setHex(0xff5248)
  rim.intensity = .65
  sky.intensity = .18

  // Dark wet Borgå brick alley & distant neon MOTELL sign reflected in the windscreen.
  slab(scene, finish(0x141822, .18, .48), 0, -.05, 0, 50, .1, 30)
  slab(scene, finish(0x2d1d22, .85), -5.5, 4, -5.5, 22, 9, 1.2)
  slab(scene, finish(0x25202a, .85), 8, 4, -6.5, 14, 9, 1.2)
  slab(scene, lit(0xff4258, 2.2), 3.6, 3.6, -5.8, .3, 2.2, .12) // Warm red alley neon accent

  // Dark maroon 745 cabin shell open on the front (+X) so camera peers straight through the windscreen!
  const cab = node(scene)
  const carPaint = finish(0x6e1828, .28, .35)
  const darkTrim = finish(0x12141c, .75)
  slab(cab, carPaint, 1.4, .76, 0, 1.6, .16, 1.62) // Hood
  slab(cab, carPaint, -.3, 1.46, 0, 1.8, .1, 1.54) // Roof
  for (const s of [-1, 1]) {
    rod(cab, carPaint, .05, [.68, .82, s * .72], [.22, 1.42, s * .68]) // A-pillars
    slab(cab, darkTrim, -.3, .62, s * .76, 1.8, .68, .08) // Doors
  }
  slab(cab, darkTrim, .38, .78, 0, .5, .24, 1.48) // Dashboard
  // Steering wheel on driver's left side (-Z).
  form(cab, new T.TorusGeometry(.16, .018, 10, 32).rotateY(PI / 2), darkTrim, .18, .92, -.38)
  // Two silhouetted characters ducking down inside the front seats (cap on left, ponytail on right)!
  const person = (z, cap) => {
    const p = node(cab, -.16, .88, z)
    const skin = finish(0xb07c64, .68)
    oval(p, finish(0x1e222e, .8), 0, -.12, 0, .24, .28, .36) // Shoulders
    oval(p, skin, 0, .14, 0, .13, .16, .13) // Head
    if (cap) {
      oval(p, finish(0x9a2026, .7), 0, .23, 0, .14, .06, .14)
      slab(p, finish(0x9a2026, .7), .11, .21, 0, .12, .025, .14)
    } else {
      oval(p, finish(0x281c18, .75), -.05, .18, 0, .14, .14, .15)
      oval(p, finish(0x281c18, .75), -.14, .12, 0, .08, .12, .08)
    }
    return p
  }
  const driver = person(-.36, true), pass = person(.36, false)

  // Passing Finnish police Maija light sweep visible through the rear glass & washing the cabin!
  const blueSweep = light(scene, 0x2a88ff, 120, 3.2, 2.2, -3)
  const redSweep = light(scene, 0xff2838, 42, 3.0, 1.8, 3)
  const patrol = node(scene, -4.6, 0, -4.5)
  slab(patrol, finish(0x16243d, .5), 0, 1.0, 0, 1.9, 1.5, 4.4, .12)
  slab(patrol, finish(0xf0f2f6, .4), 0, 1.05, 0, 1.94, .42, 4.44)
  const barL = slab(patrol, lit(0x288eff, 6), -.42, 1.85, .3, .45, .16, .24)
  const barR = slab(patrol, lit(0x288eff, 6), .42, 1.85, .3, .45, .16, .24)
  const strobeGlow = mist(patrol, 0x2c8cff, 0, 2.0, .3, 6.2, 3.6, .9)
  strobeGlow.material.blending = T.AdditiveBlending
  const cabinFlash = mist(scene, 0x3896ff, -.8, 1.35, -.8, 4.2, 2.6, .55)
  cabinFlash.material.blending = T.AdditiveBlending

  return (cam, _id, u, t) => {
    const duck = ease(u * 1.9)
    driver.position.y = 1.04 - .22 * duck
    pass.position.y = 1.02 - .20 * duck
    driver.rotation.y = .25 * sin(t * 2.2)
    pass.rotation.y = -.28 * sin(t * 2.2 + .5)
    // Passing patrol van sweeps from left (-Z) to right (+Z) outside the rear window!
    const sweepZ = mix(-4.8, 4.8, u)
    patrol.position.z = sweepZ
    const pulse = .35 + .65 * Math.max(0, sin(t * 17)) ** 2
    const alt = .35 + .65 * Math.max(0, cos(t * 17)) ** 2
    blueSweep.position.set(2.4, 2.0, sweepZ * .7)
    blueSweep.intensity = 45 + 140 * pulse
    redSweep.position.set(2.2, 1.7, sweepZ * .7 - 1.2)
    redSweep.intensity = 15 + 55 * alt
    barL.material.emissiveIntensity = 2 + 8 * pulse
    barR.material.emissiveIntensity = 2 + 8 * alt
    strobeGlow.material.opacity = .35 + .6 * pulse
    cabinFlash.position.z = sweepZ * .35
    cabinFlash.material.opacity = .18 + .42 * pulse
    shot(cam, [1.85 - .22 * u, 1.24 - .08 * duck, .06 - .1 * u], [-.3, 1.08 - .12 * duck, 0], 38)
  }
}

// ---------- 2. Blood-Red Industrial Sunset Over Sköldvik & E18 Overpass ----------
export function redRefinery(scene, { random, key, sky, rim }) {
  scene.background = new T.Color(0x281116)
  scene.fog = new T.FogExp2(0x4a1e1a, .0062)
  key.color.setHex(0xff6b3a)
  key.intensity = 1.9
  key.position.set(0, 12, -80)
  rim.color.setHex(0xff381e)
  rim.intensity = 2.4
  sky.intensity = .55

  // Colossal crimson sun disc hanging high enough to clear the dark foreground overpass!
  const sun = form(scene, new T.SphereGeometry(16, 36, 24), new T.MeshBasicMaterial({ color: 0xff4c28, fog: false }), 0, 24, -145)
  const halo = mist(scene, 0xff5a28, sun.position.x, 24, -135, 118, 82, .68)
  halo.material.fog = false
  slab(scene, finish(0x161214, .88), 0, -.3, 0, 400, .6, 400)

  // Real Sköldvik refinery silhouette in the middle-background!
  const plant = node(scene, 6, 0, -56)
  plant.scale.setScalar(.42)
  const burn = skoldvik(plant)

  // Sweeping elevated E18 motorway overpass bridges arcing across the lower foreground silhouette!
  const overpass = node(scene)
  const pillarMat = finish(0x1a1518, .85)
  const bridgePts = range(28, i => {
    const k = i / 27, x = mix(-82, 82, k)
    return new T.Vector3(x, 4.4 + 2.1 * sin(k * PI), 14 + 12 * sin(k * PI))
  })
  const curve = new T.CatmullRomCurve3(bridgePts)
  for (let i = 0; i < 42; i++) {
    const a = curve.getPointAt(i / 42), b = curve.getPointAt((i + 1) / 42)
    const deck = slab(overpass, pillarMat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, a.distanceTo(b) + .4, .65, 5.2)
    deck.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x)
    if (i % 6 === 3) slab(overpass, pillarMat, a.x, a.y / 2, a.z, 1.1, a.y, 1.1)
  }
  // Streaming headlights & ruby taillights flowing across the dark silhouetted overpass!
  const streaks = range(24, i => {
    const dir = i % 2 ? 1 : -1
    const c = dir > 0 ? 0xffdf9e : 0xff2c1a
    const m = mist(overpass, c, 0, 0, 0, 2.8, 1.3, .9)
    m.material.blending = T.AdditiveBlending
    return { m, dir, offset: i / 24 }
  })
  // Ambient sunset haze motes.
  const haze = motes(scene, 0xff8a58, .35, 160, (i, t) => [
    ((i * 11.3 + t * 4) % 120) - 60, 4 + ((i * 3.1) % 24), ((i * 7.7) % 60) - 35,
  ])
  void random

  return (cam, _id, u, t) => {
    burn(t)
    haze(t)
    streaks.forEach(({ m, dir, offset }) => {
      const k = ((offset + dir * u * .45) % 1 + 1) % 1
      const p = curve.getPointAt(k)
      m.position.set(p.x, p.y + .7, p.z + dir * 1.1)
    })
    shot(cam, [mix(-26, 22, u), mix(5.5, 9.2, u), mix(48, 42, u)], [0, 12.5, -45], 34)
  }
}

// ---------- 3. Aerial Night Drone Over Borgå & Highway Interchange ----------
export function nightDrone(scene, { random, key, sky, rim }) {
  scene.background = new T.Color(0x091124)
  scene.fog = new T.FogExp2(0x111a34, .0058)
  key.color.setHex(0x88b4ff)
  key.intensity = .55
  rim.color.setHex(0xffa466)
  rim.intensity = .9
  sky.intensity = .35

  // Dark night terrain + Borgå å river winding through the town with glowing reflections.
  slab(scene, finish(0x0d1420, .92), 0, -.3, 0, 420, .5, 420)
  slab(scene, finish(0x0b2238, .12, .55), -18, -.02, 0, 26, .08, 420)

  // Glowing Borgå apartment blocks kept strictly clear of the highway & interchange loops!
  const blocks = []
  for (let tries = 0; blocks.length < 115 && tries < 600; tries++) {
    const side = random() < .5 ? 1 : -1
    const x = side > 0 ? 12 + random() * 88 : -44 - random() * 68
    const z = random() * 200 - 110
    if (Math.abs(z - 6) < 15) continue
    if (Math.hypot(x - 24, z - 6) < 35) continue
    blocks.push([x, 4 + random() ** 1.6 * 18, z, 5 + random() * 7, 5 + random() * 7])
  }
  instances(scene, new T.BoxGeometry(), finish(0x121828, .8), blocks.length, (o, i) => {
    const [x, h, z, w, d] = blocks[i]
    o.position.set(x, h / 2, z); o.scale.set(w, h, d)
  })
  instances(scene, new T.BoxGeometry(.85, .55, .15), lit(0xffca7a, 2.2), 1400, (o, i) => {
    const [x, h, z, w, d] = blocks[i % blocks.length]
    o.position.set(x + (random() - .5) * w * .75, 1.2 + random() * (h - 2), z + d / 2 + .08)
  })

  // Distant glowing Sköldvik refinery flare horizon accent!
  const horizonGlow = mist(scene, 0xff6b38, -68, 12, -130, 62, 32, .52)
  horizonGlow.material.blending = T.AdditiveBlending

  // Sweeping E18 highway & river bridge + flat ribbon cloverleaf ramps lit by golden sodium lamps!
  slab(scene, finish(0x1c2230, .5), 0, 1.2, 6, 320, .24, 12)
  for (let x = -110; x <= 110; x += 14) {
    const lamp = mist(scene, 0xffae56, x, 4.4, 6, 5.5, 4.0, .68)
    lamp.material.blending = T.AdditiveBlending
  }
  // Flat road-deck highway interchange cloverleaf loops!
  const loops = [-1, 1].map(s => {
    const pts = range(28, i => {
      const a = (i / 27) * PI * 1.4
      return new T.Vector3(24 + s * 22 * cos(a), 1.3 + 2.2 * sin((i / 27) * PI), 6 + s * 22 * sin(a))
    })
    const c = new T.CatmullRomCurve3(pts)
    for (let i = 0; i < 36; i++) {
      const a = c.getPointAt(i / 36), b = c.getPointAt((i + 1) / 36)
      const seg = slab(scene, finish(0x1f2636, .55), (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, a.distanceTo(b) + .35, .28, 4.6)
      seg.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x)
      if (i % 6 === 3) {
        const l = mist(scene, 0xffa852, a.x, a.y + 2.2, a.z, 3.6, 2.8, .55)
        l.material.blending = T.AdditiveBlending
      }
    }
    return c
  })

  // Rivers of glowing headlights & red taillights streaming across the bridge and ramps!
  const cars = range(48, i => {
    const onMain = i < 32
    const dir = i % 2 ? 1 : -1
    const m = mist(scene, dir > 0 ? 0xffe7b8 : 0xff3022, 0, 0, 0, 2.2, 1.1, .95)
    m.material.blending = T.AdditiveBlending
    return { m, onMain, dir, loop: loops[i % 2], off: i / 48 }
  })

  return (cam, _id, u) => {
    cars.forEach(({ m, onMain, dir, loop, off }) => {
      const k = ((off + dir * u * .6) % 1 + 1) % 1
      if (onMain) {
        m.position.set(mix(-120, 120, k), 1.75, 6 + dir * 2.8)
      } else {
        const p = loop.getPointAt(k)
        m.position.set(p.x, p.y + 1.5, p.z)
      }
    })
    shot(cam, [mix(-34, 28, u), mix(46, 26, u), mix(72, 46, u)], [mix(6, 12, u), 4, -14], 46, -.03 + .05 * u)
  }
}

// ---------- 4. Over-the-Shoulder Cockpit Flyover Above Valkom / Sköldvik Harbour ----------
export function cockpitHarbour(scene, { random, key, sky, rim }) {
  scene.background = new T.Color(0x52749e)
  scene.fog = new T.FogExp2(0xd8a888, .0038)
  key.color.setHex(0xffcca0)
  key.intensity = 2.5
  key.position.set(-40, 32, -60)
  rim.color.setHex(0xff9c66)
  rim.intensity = 1.4
  sky.intensity = 1.15

  // Sparkling golden Baltic sea + Valkom harbour concrete quay below!
  slab(scene, finish(0x16425c, .22, .38), 0, -24, -40, 480, .5, 480)
  slab(scene, finish(0x6d6c6a, .85), 10, -22.5, -52, 160, 3, 28)
  // Real Tinkercad Valkom harbour cranes (`hamnkran-base` + `hamnkran-top`) standing along the quay!
  const bGeo = filmGeometry(craneBase.rest)[0].g, bPaint = filmGeometry(craneBase.paint)[0].g
  const tGeo = filmGeometry(craneTop.rest)[0].g, tPaint = filmGeometry(craneTop.paint)[0].g
  const craneColours = [0xc9302a, 0xd49b24, 0x246b9e, 0xc9302a]
  for (let i = 0; i < 4; i++) {
    const cr = node(scene, -24 + i * 24, -21, -46)
    cr.scale.setScalar(.88)
    cr.rotation.y = .4 + i * .22
    const pMat = finish(craneColours[i], .38, .22)
    form(cr, bGeo, vcol(.4, .2))
    form(cr, bPaint, pMat)
    form(cr, tGeo, vcol(.4, .2))
    form(cr, tPaint, pMat)
  }
  // Stacked shipping containers & shore pine forest behind the harbour.
  for (let i = 0; i < 22; i++) {
    slab(scene, finish([0xb43228, 0x24568a, 0xd29c2a, 0x2c6e49][i % 4], .6), -36 + i * 5.2, -19.5, -60 + (i % 2) * 3.2, 4.4, 2.2, 2.2)
  }
  const fir = spruceGeometry(4)
  instances(scene, fir, conifer, 90, o => {
    o.position.set(random() * 200 - 90, -21, -74 - random() * 34)
    o.scale.setScalar(8 + random() * 12)
  })
  const sun = mist(scene, 0xffd288, -55, 8, -140, 95, 95, .62)
  sun.material.fog = false

  // Small bush-plane cockpit frame around camera at [0, 0, 0] banking gently over the harbour!
  const plane = node(scene)
  const hull = finish(0x282c34, .6, .25)
  // Wing strut, roof frame, right side window frame & top dashboard edge.
  slab(plane, hull, 0, 1.05, 0, 2.2, .12, 1.8) // Roof
  slab(plane, hull, 1.15, -.55, -.1, .8, .55, 1.9) // Instrument dash
  for (const s of [-1, 1]) rod(plane, hull, .048, [1.05, -.3, s * .85], [.55, 1.02, s * .78])
  rod(plane, finish(0xd8d6ce, .45), .04, [.4, -.45, .86], [.5, 1.35, 3.6]) // External wing strut!
  // Spinning translucent propeller blur disc ahead of the nose!
  const prop = drum(plane, new T.MeshBasicMaterial({ color: 0xdce4ee, transparent: true, opacity: .16, side: T.DoubleSide }), 2.35, -.22, 0, .92, .03, 'x')
  // Pilot silhouette tucked cleanly in the lower-right foreground wearing aviation headset!
  const pilot = node(plane, .34, -.36, -.52)
  pilot.scale.setScalar(.72)
  oval(pilot, finish(0x3a4858, .85), 0, -.22, 0, .26, .34, .38) // Flight jacket shoulders
  oval(pilot, finish(0xb88062, .65), 0, .16, 0, .14, .17, .14) // Head
  oval(pilot, finish(0x261d18, .8), -.02, .24, 0, .15, .09, .15) // Hair
  form(pilot, new T.TorusGeometry(.16, .016, 8, 20, PI), hull, 0, .19, 0).rotation.y = PI / 2 // Headset band
  for (const s of [-1, 1]) drum(pilot, finish(0x16181f, .5), 0, .15, s * .15, .055, .04, 'z') // Ear cups
  slab(pilot, finish(0x12161e, .2, .7), .12, .17, 0, .03, .05, .15) // Aviators

  return (cam, _id, u, t) => {
    const bank = -.16 - .1 * sin(u * PI)
    plane.position.set(mix(-18, 22, u), 0, mix(4, -6, u))
    plane.rotation.set(bank, -.12, .02 * sin(t * 6))
    prop.rotation.x = t * 48
    pilot.rotation.y = -.45 - .18 * u // Pilot glances out toward the harbour cranes!
    plane.updateMatrixWorld(true)
    const eye = new T.Vector3(-.42, .22, .14).applyMatrix4(plane.matrixWorld)
    const look = new T.Vector3(3.4, -1.25, -4.6).applyMatrix4(plane.matrixWorld)
    shot(cam, [eye.x, eye.y, eye.z], [look.x, look.y, look.z], 48, bank * .55)
  }
}

// ---------- 5. Archipelago Lighthouse & Pellinki Coast Drone ----------
export function lighthouse(scene, { random, key, sky, rim }) {
  scene.background = new T.Color(0x5da4de)
  scene.fog = new T.FogExp2(0x9bcce8, .0036)
  key.color.setHex(0xfff1d4)
  key.intensity = 2.6
  key.position.set(42, 48, 36)
  rim.color.setHex(0x88d4ff)
  rim.intensity = 1.1
  sky.intensity = 1.25

  // Sparkling Baltic sea with sunlit ripples.
  const sea = new T.PlaneGeometry(460, 460, 96, 96)
  sea.rotateX(-PI / 2)
  form(scene, sea, finish(0x145e82, .18, .28, { flatShading: true }))
  const pos = sea.attributes.position

  // Rocky Finnish granite skerry & breakwater jetty.
  const skerry = node(scene, 0, 0, 0)
  for (const [x, z, rx, ry, rz] of [[0, 0, 14, 3.2, 11], [-12, 3, 10, 2.2, 7], [14, -4, 9, 2.0, 6], [-24, 9, 12, 1.3, 3.8]]) {
    const r = form(skerry, new T.IcosahedronGeometry(1, 2), finish(0x6e6a64, .92, 0, { flatShading: true }), x, 0, z)
    r.scale.set(rx, ry, rz)
  }
  // Striped red-and-white Nordic archipelago lighthouse!
  const tower = node(skerry, 2, 2.4, -1)
  const bands = [[0, 4.5, 0xf2f2ee], [4.5, 4.2, 0xc82b24], [8.7, 4.2, 0xf2f2ee], [12.9, 3.8, 0xc82b24], [16.7, 3.2, 0xf2f2ee]]
  for (const [y0, h, col] of bands) {
    const rBot = 2.6 - y0 * .05, rTop = 2.6 - (y0 + h) * .05
    form(tower, new T.CylinderGeometry(rTop, rBot, h, 24), finish(col, .65), 0, y0 + h / 2, 0)
  }
  drum(tower, finish(0x22262e, .6), 0, 20.4, 0, 2.1, .7) // Gallery deck
  drum(tower, lit(0xfff5cc, 3.2), 0, 21.8, 0, 1.25, 2.1) // Lantern room
  form(tower, new T.ConeGeometry(1.7, 2.4, 20), finish(0x22262e, .55), 0, 24.0, 0)
  const beacon = mist(tower, 0xfff3ba, 0, 21.8, 0, 7.5, 4.2, .75)
  beacon.material.blending = T.AdditiveBlending

  // Pines on the skerry & white sailboats cruising out on the sparkling blue bay!
  const fir = spruceGeometry(4)
  instances(skerry, fir, conifer, 26, o => {
    o.position.set(-14 + random() * 24, 1.4, -4 + random() * 10)
    o.scale.setScalar(3.5 + random() * 4.5)
  })
  const boats = range(5, i => {
    const b = node(scene, -24 + i * 15, .2, 13 + (i % 3) * 8)
    b.rotation.y = .25 - i * .12
    slab(b, finish(0xf5f5f2, .4), 0, .35, 0, 5.2, .75, 1.6, .18)
    drum(b, finish(0x3a3e44, .5), 0, 3.6, 0, .06, 6.2)
    const sail = new T.Shape([new T.Vector2(0, 0), new T.Vector2(2.6, .2), new T.Vector2(0, 5.4)])
    form(b, new T.ShapeGeometry(sail), finish(0xffffff, .7, 0, { side: T.DoubleSide }), .08, 1.1, 0)
    return b
  })
  // Red cottage nestled beside the lighthouse.
  slab(skerry, finish(0x9e2d24, .82), -6.5, 3.2, 2.2, 5.4, 3.2, 4.2)
  form(skerry, new T.ConeGeometry(4.2, 2.2, 4).rotateY(PI / 4), finish(0x28262c, .8), -6.5, 5.9, 2.2)

  // Bonus easter egg: tiny red car parked on the breakwater road!
  const car = oldCar(skerry, 'volvo', 0x962138, false)
  car.position.set(-22, 1.25, 8.6)
  car.scale.setScalar(.7)

  return (cam, _id, u, t) => {
    for (let i = 0; i < pos.count; i++) pos.setY(i, .16 * sin(pos.getX(i) * .18 + t * 2) * cos(pos.getZ(i) * .16 - t * 1.7))
    pos.needsUpdate = true
    boats.forEach((b, i) => { b.position.x = -28 + i * 22 + u * 10; b.rotation.z = .05 * sin(t * 2 + i) })
    beacon.scale.set(6.5 + 3 * sin(t * 5), 4.0, 1)
    shot(cam, [mix(-42, 34, u), mix(18, 28, u), mix(46, 36, u)], [2, 11, -2], 46, -.02 + .03 * u)
  }
}
