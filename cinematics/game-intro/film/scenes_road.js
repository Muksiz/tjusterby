// Four road and vehicle parody scenes for the opening montage:
// - `snowplough`: IFK winter plough & salter blasting snow off the E18 in a blizzard
// - `biltema`: Box Schakt dump trucks parked at Kungsporten Biltema with steaming coffee at dawn
// - `hax`: Dump truck bouncing past the HAX sign until a wheel snaps off and rolls past camera
// - `snigel`: Midnight refuel at Snigel gas station with absurdly ticking fuel prices & 745 coal
import { T, PI, node, form, slab, drum, finish, lit, mist, motes, instances, light, shot, type, bitmap, range, mix, sin, cos } from '../../trailer/art/workshop.js'
import { filmGeometry } from '../../trailer/art/convoy.js'
import { oldCar } from '../../trailer/art/oldcars.js'
import { spruceGeometry, conifer, birch } from '../../trailer/art/trees.js'
import { contact } from './shadow.js'
import * as dumperIfk from '../../../src/assets/vehicles/dumper-ifk.js'
import * as dumperBed from '../../../src/assets/vehicles/dumper-ifk-bed.js'
import * as dumperPlough from '../../../src/assets/vehicles/dumper-ifk-plough.js'
import * as dumperSalter from '../../../src/assets/vehicles/dumper-ifk-salter.js'
import * as dumperJok from '../../../src/assets/vehicles/dumper-jokerit.js'
import * as dumperJokBed from '../../../src/assets/vehicles/dumper-jokerit-bed.js'

const ease = x => {
  const c = Math.max(0, Math.min(1, x))
  return c * c * (3 - 2 * c)
}
const vcol = (r = .36, m = .22) => finish(0xffffff, r, m, { vertexColors: true })

// Shared Box Schakt dump truck builder (IFK blue or Jokerit dark red, optional plough/salter).
function buildDumper(parent, { jokerit = false, winter = false, omitFrontRightWheel = false } = {}) {
  const g = node(parent)
  const src = jokerit ? dumperJok : dumperIfk
  const bed = jokerit ? dumperJokBed : dumperBed
  const bodyMat = vcol(.35, .2)
  if (omitFrontRightWheel) {
    // Exclude front-right wheel triangles (x > 2.4, y < 1.05, z > 0.4) so it can pop off independently!
    const kept = filmGeometry(src.rest, (_k, x) => (x > 2.4 ? null : 0))
    const frontLeftOnly = filmGeometry(src.rest, (k, x) => {
      if (x <= 2.4) return null
      const z = src.rest.attributes.position.getZ(k), y = src.rest.attributes.position.getY(k)
      return y < 1.05 && z > .4 ? null : 0
    })
    for (const part of [...kept, ...frontLeftOnly]) form(g, part.g, bodyMat)
  } else {
    form(g, filmGeometry(src.rest)[0].g, bodyMat)
  }
  if (src.paint) form(g, filmGeometry(src.paint)[0].g, finish(jokerit ? 0x8f1c24 : 0x1f52a8, .3, .28))
  form(g, filmGeometry(bed.rest)[0].g, bodyMat)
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

// ---------- 1. Snowplough Convoy — IFK Dump Truck Clearing the E18 in a Blizzard ----------
export function snowplough(scene, { random, key, sky, rim }) {
  scene.background = new T.Color(0x162038)
  scene.fog = new T.FogExp2(0x283654, .016)
  key.color.setHex(0xb8d4ff)
  key.intensity = .48
  rim.color.setHex(0xffad42)
  rim.intensity = 1.9
  sky.intensity = .5

  const road = node(scene)
  slab(road, finish(0x2d384c, .72), 0, -.06, 0, 320, .12, 9.6)
  slab(road, 0xc7daf5, 0, -.14, 0, 320, .14, 140)
  // Unploughed snow ribbon in front of the truck (z > -1), cleared darker strip behind.
  slab(road, 0xdbe8fa, 0, .02, 2.2, 320, .06, 4.4)
  for (const s of [-1, 1]) slab(road, 0x627086, 0, .48, s * 4.9, 320, .25, .15)
  const fir = spruceGeometry(4)
  instances(road, fir, conifer, 140, o => {
    const s = random() < .5 ? 1 : -1
    o.position.set(random() * 240 - 120, -.4, s * (8.5 + random() * 26))
    o.scale.setScalar(6 + random() * 11)
    o.rotation.y = random() * 6
  })

  // Hero IFK dump truck equipped with Tinkercad front winter plough & rear salt spreader!
  const truck = buildDumper(scene, { jokerit: false, winter: true })
  const beacon = mist(truck, 0xff9a1f, 2.97, 3.85, 0, 4.2, 4.2, .92)
  beacon.material.blending = T.AdditiveBlending
  const amberLight = light(truck, 0xff9a20, 42, 3.0, 4.3, 0)
  light(truck, 0xfff0cc, 34, 6.8, 1.3, 0)
  for (const s of [-1, 1]) {
    const h = mist(truck, 0xfff1cc, 4.6, 3.1, s * .8, 2.0, 1.4, .8)
    h.material.blending = T.AdditiveBlending
  }

  // Towering wave of snow thrown sideways (+Z) off the angled plough blade!
  const plume = range(42, i => {
    const m = mist(truck, 0xe8f3ff, 5.8, .9, 1.6, 2.4, 2.0, .62)
    return { m, seed: i * 1.618 }
  })
  const blizzard = motes(scene, 0xdcebff, .062, 1800, (i, t) => [
    ((i * 4.17 + 200 - t * 44) % 44) - 22, ((i * .83 + 12 - t * 4) % 9), ((i * 5.71) % 24) - 12,
  ])

  return (cam, _id, u, t) => {
    const d = 24 * u
    road.position.x = -d
    blizzard(t)
    truck.position.set(0, .012 + .018 * sin(t * 19), 1.4)
    const flash = .3 + .7 * Math.max(0, sin(t * 14)) ** 3
    beacon.material.opacity = flash
    amberLight.intensity = 22 + 34 * flash
    plume.forEach(({ m, seed }, i) => {
      const f = ((i / 42) + t * 2.2) % 1
      m.position.set(6.2 - f * 4.2, .35 + 3.4 * f - 1.6 * f * f, 1.4 + f * 5.2 + .5 * sin(seed * 9))
      m.scale.setScalar(1.2 + 3.4 * f)
      m.material.opacity = .68 * Math.sin(f * PI)
    })
    shot(cam, [12.5 - 3.6 * u, 1.15 + .65 * u, 6.2 - 1.4 * u], [1.4, 1.55, 1.6], 40, -.04 + .05 * u)
  }
}

// ---------- 3. Kungsporten Biltema Coffee Pit Stop at Dawn ----------
export function biltema(scene, { random, key, sky, rim }) {
  scene.background = new T.Color(0x2d3556)
  scene.fog = new T.FogExp2(0x746b82, .012)
  key.color.setHex(0xffc99e)
  key.intensity = 2.1
  key.position.set(28, 18, 22)
  rim.color.setHex(0x88b4ff)
  rim.intensity = 1.1
  sky.intensity = 1.05

  // Soft dawn sky glow behind Biltema.
  const dawn = mist(scene, 0xffad86, 18, 14, -65, 160, 58, .55)
  dawn.material.fog = false

  // Asphalt car park with painted bay lines and Biltema store facade.
  slab(scene, finish(0x2f343f, .62), 0, -.05, 4, 140, .1, 68)
  for (let i = -5; i <= 5; i++) slab(scene, 0xd8dce0, i * 4.6, .01, 4, .12, .01, 10)
  // Blue-and-white BILTEMA building along z = -15.
  slab(scene, finish(0xe6ebf0, .75), 0, 4.4, -19, 44, 8.8, 10)
  slab(scene, finish(0x0c55a6, .45), 0, 7.9, -13.9, 44.4, 1.9, .35)
  const logo = type(scene, 'BILTEMA', 16.5, 2.3, 0, 7.85, -13.68, '#ffffff', '#0c55a6')
  logo.material.emissiveMap = logo.material.map
  logo.material.emissive.setHex(0x6fb8ff)
  for (const x of [-12, 0, 12]) slab(scene, lit(0xffe7bd, 1.2), x, 2.2, -13.92, 7.5, 3.6, .1)
  // Lamp posts & birch fringe.
  for (let i = -8; i <= 8; i++) birch(scene, i * 8, -28 - random() * 6, 8 + random() * 3)

  // Four massive Box Schakt dump trucks lined up side-by-side in the car park!
  const trucks = [-9.2, -4.6, 0, 4.6].map((x, i) => {
    const tr = buildDumper(scene, { jokerit: i === 2 })
    tr.position.set(x, 0, -2.2)
    tr.rotation.y = -PI / 2 // Noses pointing toward +Z (camera)!
    return tr
  })

  return (cam, _id, u, t) => {
    trucks.forEach((tr, i) => { tr.position.y = .008 * sin(t * 28 + i * 2) })
    // Smooth wide sweep pulling back across all four lined-up trucks under the glowing BILTEMA dawn sign!
    shot(cam, [mix(-2.4, 7.6, ease(u)), mix(2.1, 3.6, ease(u)), mix(6.2, 11.4, ease(u))], [mix(-1.8, -1.5, ease(u)), mix(2.2, 3.4, ease(u)), mix(-1.8, -4.5, ease(u))], mix(38, 44, u))
  }
}

// ---------- 4. Hax Gravel Road Axle Snap — Wheel Pops Off & Rolls Past Camera ----------
export function hax(scene, { random, key, sky, rim }) {
  scene.background = new T.Color(0x526b88)
  scene.fog = new T.FogExp2(0x9fb2c2, .012)
  key.color.setHex(0xffe7c4)
  key.intensity = 2.4
  key.position.set(22, 28, 18)
  rim.color.setHex(0xa8ceff)
  rim.intensity = .9
  sky.intensity = 1.15

  // Muddy potholed Finnish forest gravel track.
  slab(scene, finish(0x546842, .94), 0, -.22, 0, 240, .4, 180)
  slab(scene, finish(0x7c654d, .95), 0, -.02, 0, 240, .06, 6.2)
  // Dark muddy ruts & deep potholes right at x = -2.
  for (const z of [-1.25, 1.25]) slab(scene, finish(0x4b3b2d, .88), 0, .015, z, 240, .02, .95)
  for (const [px, pz] of [[-2.5, 1.2], [1.5, -.9], [-7, 1.1]]) {
    drum(scene, finish(0x3a2e25, .28, .25), px, .025, pz, 1.15, .02)
  }
  const fir = spruceGeometry(4)
  instances(scene, fir, conifer, 120, o => {
    const s = random() < .5 ? 1 : -1
    o.position.set(random() * 140 - 70, -.2, s * (6.2 + random() * 24))
    o.scale.setScalar(6 + random() * 9)
    o.rotation.y = random() * 6
  })
  for (let i = -8; i <= 8; i++) birch(scene, i * 9, -(5.5 + random() * 4), 7 + random() * 3)

  // Classic yellow-and-black Finnish village sign: "HAX" right beside the pothole!
  const signPost = node(scene, 4.5, 0, -4.0)
  slab(signPost, 0x5c534a, 0, 1.5, 0, .14, 3.0, .14)
  const haxSign = type(signPost, 'HAX', 2.4, .92, 0, 2.55, .1, '#18181c', '#f4c72a')
  haxSign.rotation.y = .22

  // IFK dump truck missing its front-right wheel so we animate the wheel snapping free!
  const truck = buildDumper(scene, { jokerit: false, omitFrontRightWheel: true })
  // Independent front-right wheel (tyre + rim + hub).
  const wheel = node(scene)
  drum(wheel, finish(0x1f2226, .88), 0, 0, 0, .52, .34, 'z')
  drum(wheel, finish(0xc4ccd2, .35, .55), 0, 0, .12, .29, .14, 'z')
  drum(wheel, finish(0x383c42, .5), 0, 0, .19, .11, .05, 'z')
  const dust = range(16, () => mist(scene, 0xbaa080, 0, .4, 0, 1.4, 1.4, .55))

  return (cam, _id, u, t) => {
    const snapU = .34
    const tx = mix(-14, 4.5, u < snapU ? u / .8 : snapU / .8 + (u - snapU) * .45)
    const bounce = u < snapU ? .16 * Math.abs(sin(t * 22)) : .06 * Math.exp(-(u - snapU) * 6) * sin(t * 36)
    const sag = u >= snapU ? ease((u - snapU) / .24) : 0
    truck.position.set(tx, .03 + bounce - .24 * sag, 0)
    truck.rotation.z = -.045 * sag + .03 * sin(t * 17)
    truck.rotation.x = .09 * sag

    // Before snap: wheel sits on front-right hub wobbling violently; after snap: pops out & rolls straight past camera!
    const hubX = tx + 3.41, hubZ = 1.15
    if (u < snapU) {
      wheel.position.set(hubX, .52 + bounce, hubZ)
      wheel.rotation.set(.18 * sin(t * 38), .22 * cos(t * 38), -tx / .52)
    } else {
      const k = (u - snapU) / (1 - snapU)
      wheel.position.set(hubX + k * 14.5, .52 + Math.abs(sin(k * 9)) * .22 * (1 - k), hubZ + k * 3.6)
      wheel.rotation.set(.12 * sin(k * 16), -.24, -(tx + k * 14.5) / .52)
    }
    dust.forEach((d, i) => {
      const f = ((i / 16) + u * 2.4) % 1
      d.position.set(tx - 2 + (i % 5) * 1.4 - f * 3, .4 + f * 1.4, (i % 2 ? 1.2 : -1.2) + sin(i * 4) * .5)
      d.scale.setScalar(.8 + f * 2.2)
      d.material.opacity = .42 * sin(f * PI)
    })
    shot(cam, [mix(6.2, 13.2, ease(u)), mix(1.35, .85, ease(u)), mix(5.8, 4.9, ease(u))], [mix(tx + 2, wheel.position.x, ease((u - snapU) * 2.5)), mix(1.2, .75, ease((u - snapU) * 2)), mix(0, wheel.position.z, ease((u - snapU) * 2))], 42, .03 * sin(t * 9))
  }
}

// ---------- 5. Snigel Gas Station Midnight Refuel — Ticking Fuel Prices & 745 Coal ----------
export function snigel(scene, { random, key, sky, rim }) {
  scene.background = new T.Color(0x0a1122)
  scene.fog = new T.FogExp2(0x10182b, .016)
  key.color.setHex(0xffd896)
  key.intensity = .55
  rim.color.setHex(0x66aaff)
  rim.intensity = .9
  sky.intensity = .35

  // Rain-slicked midnight forecourt.
  slab(scene, finish(0x1a1f2b, .16, .52), 0, -.05, 0, 140, .1, 90)
  // Snigel yellow-and-red canopy, glowing under-lights, pumps and shop.
  const st = node(scene, 0, 0, -2)
  slab(st, finish(0xe2ded4, .8), 0, 2.2, -9.5, 16, 4.4, 7)
  slab(st, lit(0xffe7b8, 1.8), 0, 2.0, -5.94, 12, 2.6, .08)
  slab(st, finish(0xe1251b, .5), 0, 4.5, -9.3, 16.6, .55, 7.6)
  for (const x of [-6.2, 6.2]) drum(st, finish(0xeceae4, .5), x, 2.6, 0, .28, 5.2)
  slab(st, finish(0xffd21f, .35), 0, 5.3, 0, 16.5, .95, 7.5)
  slab(st, finish(0xe1251b, .4), 0, 4.82, 0, 16.7, .24, 7.7)
  const fascia = type(st, 'SNIGEL', 7.4, .92, 0, 5.36, 3.82, '#e1251b', '#ffd21f')
  fascia.material.emissiveMap = fascia.material.map
  fascia.material.emissive.setHex(0xffd24a)
  for (const x of [-3.6, 0, 3.6]) {
    slab(st, lit(0xfff4d6, 3.5), x, 4.72, 0, 1.8, .08, 1.2)
    light(st, 0xffe8b4, 24, x, 4.3, .5)
    // Fuel pumps on island.
    slab(st, finish(0xe1251b, .45), x, 1.0, 0, .95, 2.0, .65)
    slab(st, lit(0xd6ffea, 1.4), x, 1.38, .35, .62, .42, .04)
  }

  // Iconic giant glowing Snigel snail pylon + dynamic ticking LED fuel price totem!
  const pylon = node(scene, 11.4, 0, 3.2)
  slab(pylon, finish(0x232934, .6), 0, 4.5, 0, 3.4, 9.0, .55)
  const snailTex = bitmap(512, 512, c => {
    c.fillStyle = '#ffd21f'; c.fillRect(0, 0, 512, 512)
    c.fillStyle = c.strokeStyle = '#e1251b'; c.lineCap = 'round'
    c.beginPath(); c.ellipse(245, 318, 175, 29, 0, 0, PI * 2); c.fill()
    c.lineWidth = 13
    for (const dx of [-15, 15]) {
      c.beginPath(); c.moveTo(104, 300); c.lineTo(68 + dx, 194); c.stroke()
      c.beginPath(); c.arc(68 + dx, 190, 12, 0, PI * 2); c.fill()
    }
    c.fillStyle = '#ffe680'; c.beginPath(); c.arc(282, 205, 117, 0, PI * 2); c.fill(); c.lineWidth = 17; c.stroke()
    c.beginPath()
    for (let a = 0; a < PI * 5.2; a += .05) { const q = 106 * (1 - a / (PI * 5.6)); c.lineTo(282 + cos(a) * q, 205 + sin(a) * q) }
    c.stroke()
    c.fillStyle = '#e1251b'; c.font = '800 84px Rubik'; c.textAlign = 'center'; c.fillText('SNIGEL', 256, 464)
  })
  const snailMat = new T.MeshStandardMaterial({ map: snailTex, emissiveMap: snailTex, emissive: 0xffd95c, emissiveIntensity: .9, roughness: .35 })
  form(pylon, new T.PlaneGeometry(3.1, 3.1), snailMat, 0, 7.2, .31)

  // Dynamic ticking price board canvas!
  const priceCanvas = document.createElement('canvas')
  priceCanvas.width = 256; priceCanvas.height = 320
  const pg = priceCanvas.getContext('2d')
  const priceTex = new T.CanvasTexture(priceCanvas)
  priceTex.colorSpace = T.SRGBColorSpace
  form(pylon, new T.PlaneGeometry(2.9, 3.6), new T.MeshBasicMaterial({ map: priceTex }), 0, 3.5, .31)
  light(pylon, 0xffc83c, 16, 0, 6.2, 2.2)

  // Maroon Volvo 745 pulling out of the forecourt rolling thick coal!
  const car = oldCar(scene, 'volvo', 0x962138, true)
  contact(car, 0, .02, 0, 6.8, 3.0)
  const soot = range(28, () => mist(scene, 0x161418, -3, .4, 2.5, 1.8, 1.8, .75))
  const rain = motes(scene, 0xaecbff, .042, 1100, (i, t) => [
    ((i * 4.3) % 36) - 18, ((i * 1.1 + 14 - t * 15) % 10), ((i * 3.7) % 24) - 10,
  ])

  const fir = spruceGeometry(4)
  instances(scene, fir, conifer, 70, o => {
    o.position.set(random() * 90 - 45, -.4, -18 - random() * 24)
    o.scale.setScalar(6 + random() * 10)
    o.rotation.y = random() * 6
  })

  function drawPrices(u) {
    const prices = u < .25 ? ['1.99', '1.89'] : u < .52 ? ['2.49', '2.39'] : u < .76 ? ['4.99', '4.79'] : ['9.99', '9.89']
    pg.fillStyle = '#0d1018'; pg.fillRect(0, 0, 256, 320)
    pg.strokeStyle = '#e1251b'; pg.lineWidth = 8; pg.strokeRect(8, 8, 240, 304)
    for (const [idx, label, col] of [[0, '95 E10', '#4cff88'], [1, 'DIESEL', '#ffcf4a']]) {
      const y = 96 + idx * 136
      pg.fillStyle = '#9aa8bc'; pg.font = '800 26px Inter'; pg.textAlign = 'left'
      pg.fillText(label, 24, y - 34)
      pg.fillStyle = col; pg.font = '800 72px Inter'; pg.textAlign = 'center'
      pg.fillText(prices[idx], 128, y + 32)
    }
    priceTex.needsUpdate = true
  }

  return (cam, _id, u, t) => {
    rain(t)
    drawPrices(u)
    const cx = mix(-5.5, 4.8, ease(u))
    car.position.set(cx, .015 + .01 * sin(t * 28), 2.3)
    car.userData.roll?.(cx)
    soot.forEach((m, i) => {
      const f = ((i / 28) + u * 2.1) % 1
      m.position.set(cx - 2.35 - f * 5.5, .28 + f * 1.45, 2.95 + .4 * sin(i * 5 + t * 3))
      m.scale.setScalar(.55 + f * 2.8)
      m.material.opacity = .76 * sin(f * PI)
    })
    shot(cam, [mix(6.8, 8.8, u), mix(2.4, 3.6, u), mix(15.2, 16.6, u)], [mix(4.2, 5.8, u), mix(3.4, 4.4, u), mix(1.0, 1.8, u)], 45, -.015 + .025 * u)
  }
}
