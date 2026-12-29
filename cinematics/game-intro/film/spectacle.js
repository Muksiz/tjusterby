// Hindhår International Airport dusk takeoff ("Första flyget till Tel Aviv") for reel.js.
// Reuses the game's Tinkercad airliner (airliner-main/gear/joints), runway markings (runway.js style)
// and builds a full wet-tarmac airport with terminal, jetway, ATC radar tower, hangar, PAPI lights & windsock.
import { T, PI, node, form, slab, drum, rod, finish, lit, mist, motes, instances, light, shot, type, bitmap, range, mix, sin, cos } from '../../trailer/art/workshop.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { filmGeometry } from '../../trailer/art/convoy.js'
import { spruceGeometry, conifer } from '../../trailer/art/trees.js'
import { contact } from './shadow.js'
import { setupCinema, concreteMat, asphaltMat, corrugatedMat, weedTufts } from './setkit.js'
import * as planeMain from '../../../src/assets/vehicles/airliner-main.js'
import * as planeGear from '../../../src/assets/vehicles/airliner-gear.js'
import { JOINTS as PLANE_JOINTS } from '../../../src/assets/vehicles/airliner-joints.js'

const ease = x => {
  const c = Math.max(0, Math.min(1, x))
  return c * c * (3 - 2 * c)
}
const vcolMat = (rough = .32, metal = .28) => finish(0xffffff, rough, metal, { vertexColors: true })

// High-res 2048x256 airport runway texture inspired by src/assets/buildings/runway.js:
// aggregate grain, heavy rubber touchdown skid marks, piano keys, "08" designation & centrelines.
function buildRunwayMap(random) {
  const tex = bitmap(2048, 256, (g, W, H) => {
    g.fillStyle = '#2c313b'; g.fillRect(0, 0, W, H)
    for (let i = 0; i < 8000; i++) {
      g.fillStyle = `rgba(${random() < .5 ? '255,255,255' : '0,0,0'},${(.02 + random() * .05).toFixed(3)})`
      g.fillRect(random() * W, random() * H, 3, 3)
    }
    // Dark rubber tyre touchdown smears near both thresholds
    g.fillStyle = 'rgba(10,12,16,0.34)'
    for (let i = 0; i < 55; i++) {
      g.fillRect(180 + random() * 480, H / 2 - 42 + random() * 84, 35 + random() * 110, 5)
    }
    // Solid white runway side edges
    g.fillStyle = '#eaece8'
    g.fillRect(0, 12, W, 6); g.fillRect(0, H - 18, W, 6)
    // Dashed runway centreline
    for (let x = 260; x < W - 260; x += 96) g.fillRect(x, H / 2 - 4, 54, 8)
    // Threshold piano keys
    for (const x0 of [36, W - 108]) for (let k = 0; k < 8; k++) g.fillRect(x0, 28 + k * 25, 72, 13)
    // Runway designation numbers "08" / "26"
    g.font = '800 76px Rubik'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.save(); g.translate(168, H / 2); g.rotate(PI / 2); g.fillText('08', 0, 0); g.restore()
    g.save(); g.translate(W - 168, H / 2); g.rotate(-PI / 2); g.fillText('26', 0, 0); g.restore()
    // Aiming point blocks
    for (const x0 of [320, W - 390]) { g.fillRect(x0, 62, 68, 22); g.fillRect(x0, H - 84, 68, 22) }
  })
  return tex
}

// Hindhår International Airport: First Flight to Tel Aviv
export function airliner(scene, ctx) {
  const { random, onDrop } = ctx
  const cinema = setupCinema(scene, ctx, {
    sunAlt: -3.4,
    sunDir: [.85, .07, -.52],
    clouds: .56,
    crisp: .16,
    fogColor: 0x352c48,
    fogDensity: .0042,
    exposure: 1.08,
    envIntensity: .58,
    envGround: 0x1a1e2a,
    shadowSpan: 85,
    far: 950,
    stars: .38,
    keyColor: 0xffa46a,
    keyIntensity: 2.1,
    skyIntensity: .78,
    skyGround: 0x242838,
    rimColor: 0x82b8ff,
    rimIntensity: 1.15,
  })

  const concrete = concreteMat({ color: 0x76787e, rx: 6, ry: 4, seed: 91 })
  const darkSteel = finish(0x232834, .46, .7)
  const steel = finish(0x88929e, .32, .8)
  const hangarRoof = corrugatedMat({ color: 0x3a4350, rx: 8, ry: 3 })
  const apronMat = asphaltMat({ rx: 18, ry: 8, wet: .24, seed: 93 })

  // ---------- 1. Damp Reflective Runway, Taxiways, Apron, PAPI & Runway Lights ----------
  const airfield = form(scene, new T.PlaneGeometry(760, 420), finish(0x1b2420, .95), 20, -.12, -20)
  airfield.rotation.x = -PI / 2; airfield.castShadow = false

  // Planar Reflector under semi-transparent textured runway so landing lights, strobes & dusk sky shimmer in damp tarmac!
  const runwayMirror = new Reflector(new T.PlaneGeometry(420, 32), {
    color: 0x5c6478,
    textureWidth: 512,
    textureHeight: 256,
  })
  runwayMirror.rotation.x = -PI / 2
  runwayMirror.position.set(10, -.006, 0)
  scene.add(runwayMirror)
  onDrop?.(() => { runwayMirror.getRenderTarget().dispose(); runwayMirror.dispose?.() })

  const rwyTex = buildRunwayMap(random)
  const rwyMat = finish(0xffffff, .36, .14, { map: rwyTex, transparent: true, opacity: .78 })
  const runway = form(scene, new T.PlaneGeometry(420, 28), rwyMat, 10, .004, 0)
  runway.rotation.x = -PI / 2; runway.castShadow = false
  onDrop?.(() => rwyTex.dispose())

  // Parallel taxiway, apron concrete pad & connector taxiways leading to the terminal (-Z)
  const apron = form(scene, new T.PlaneGeometry(165, 42), apronMat, -8, -.03, -44)
  apron.rotation.x = -PI / 2; apron.castShadow = false
  for (const cx of [-42, 44]) {
    const conn = form(scene, new T.PlaneGeometry(14, 24), apronMat, cx, -.02, -22)
    conn.rotation.x = -PI / 2; conn.castShadow = false
    const yl = form(scene, new T.PlaneGeometry(.24, 24), finish(0xe8b824, .6), cx, -.008, -22)
    yl.rotation.x = -PI / 2; yl.castShadow = false
  }
  // Yellow taxiway edge stripe along the apron
  const apronLine = form(scene, new T.PlaneGeometry(160, .28), finish(0xe8b824, .6), -8, -.01, -24.5)
  apronLine.rotation.x = -PI / 2; apronLine.castShadow = false

  // Detailed runway edge light fixtures (yellow frangible stems + glowing white/amber bulbs + soft halos)
  const stemGeo = new T.CylinderGeometry(.06, .08, .42, 8)
  const bulbGeo = new T.SphereGeometry(.14, 10, 8)
  for (const s of [-1, 1]) {
    instances(scene, stemGeo, finish(0xd8a620, .5), 42, (o, i) => o.position.set(i * 10 - 140, .2, s * 14.4))
    instances(scene, bulbGeo, lit(0xe8f4ff, 3.2), 42, (o, i) => o.position.set(i * 10 - 140, .46, s * 14.4))
    // Add glow sprites on the closest 16 edge lights along the hero stretch
    for (let i = 0; i < 16; i++) {
      const lx = -60 + i * 10
      const gl = mist(scene, lx > 50 ? 0xffbb58 : 0xd8f0ff, lx, .5, s * 14.4, 2.2, 1.8, .55)
      gl.material.blending = T.AdditiveBlending
    }
  }
  // Foreground close-up runway edge light & illuminated taxiway sign ("08-26 | A1") near the camera for 3-layer depth!
  const fgLight = node(scene, 14.8, 0, 13.8)
  drum(fgLight, concrete, 0, .06, 0, .28, .12)
  drum(fgLight, finish(0xe2a820, .45), 0, .28, 0, .06, .42)
  form(fgLight, new T.SphereGeometry(.13, 12, 8), lit(0xf4fbff, 3.8), 0, .54, 0)
  const fgGlow = mist(fgLight, 0xcce8ff, 0, .56, 0, 1.8, 1.8, .62)
  fgGlow.material.blending = T.AdditiveBlending
  const signTex = bitmap(256, 96, (g, w, h) => {
    g.fillStyle = '#c8241e'; g.fillRect(0, 0, w * .62, h)
    g.fillStyle = '#f0bc1e'; g.fillRect(w * .62, 0, w * .38, h)
    g.strokeStyle = '#181a20'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6)
    g.fillStyle = '#fff'; g.font = '800 44px Rubik'; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText('08-26', w * .31, h / 2 + 2)
    g.fillStyle = '#16181e'; g.fillText('A1', w * .81, h / 2 + 2)
  })
  const holdSign = node(scene, 20.5, .42, 16.2); holdSign.rotation.y = -.35
  slab(holdSign, darkSteel, 0, 0, -.06, 2.2, .76, .16)
  form(holdSign, new T.PlaneGeometry(2.12, .68), finish(0xffffff, .35, 0, { map: signTex, emissiveMap: signTex, emissive: new T.Color(0xfff0d0), emissiveIntensity: .9 }), 0, 0, .03)
  weedTufts(scene, [[12.5, -.08, 15.2, 14, 1.4], [17.5, -.08, 15.8, 14, 1.5], [7.5, -.08, 15.5, 12, 1.3]], { color: 0x3b482e, height: .45, seed: 97 })

  // 4-lamp PAPI (Precision Approach Path Indicator: 2 red, 2 white) beside the runway left edge
  for (let i = 0; i < 4; i++) {
    const pz = -17.5 - i * 1.6, col = i < 2 ? 0xff3624 : 0xfff6dc
    slab(scene, darkSteel, -24, .36, pz, .6, .42, .85)
    const pm = mist(scene, col, -23.6, .4, pz, 2.2, 2.2, .88)
    pm.material.blending = T.AdditiveBlending
  }
  // Pulsing sequential approach strobes ("rabbit lights") ahead of the threshold
  const strobes = range(7, i => {
    const m = mist(scene, 0xffe49c, -74 - i * 12, .85, 0, 3.8, 2.6, .75)
    m.material.blending = T.AdditiveBlending
    return m
  })

  // ---------- 2. Hindhår International Terminal, Jetway, ATC Radar Tower, Hangar & Windsock ----------
  const airport = node(scene, -2, 0, -42)
  // ATC Control Tower: fluted concrete shaft, angled steel support struts, flared panoramic glowing control cab & rotating radar!
  drum(airport, concrete, 0, 7.5, 0, 2.4, 15)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2
    rod(airport, darkSteel, .16, [cos(a) * 2.5, 10.5, sin(a) * 2.5], [cos(a) * 4.3, 15.4, sin(a) * 4.3])
  }
  // Observation gallery deck + safety rails
  drum(airport, concrete, 0, 15.2, 0, 4.9, .45)
  drum(airport, finish(0x283244, .5, .4), 0, 15.9, 0, 3.9, 1.0)
  // Glowing cyan/warm ATC cab glass with dark steel mullions
  drum(airport, lit(0x96e4ff, 1.85), 0, 17.2, 0, 4.2, 1.75)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2
    rod(airport, darkSteel, .08, [cos(a) * 4.05, 16.3, sin(a) * 4.05], [cos(a) * 4.45, 18.2, sin(a) * 4.45])
  }
  drum(airport, darkSteel, 0, 18.4, 0, 4.9, .55)
  // Rotating primary surveillance radar dish + red aviation beacon atop tower!
  const radar = node(airport, 0, 19.6, 0)
  drum(radar, steel, 0, -.5, 0, .28, 1.1)
  slab(radar, finish(0xe8ecee, .45, .25), 0, .25, 0, 3.8, .95, .24)
  slab(radar, finish(0xc82820, .45), 1.5, .25, 0, .8, .96, .26)
  slab(radar, finish(0xc82820, .45), -1.5, .25, 0, .8, .96, .26)
  rod(airport, steel, .05, [2.8, 18.5, 0], [2.8, 21.8, 0])
  const beacon = mist(airport, 0xff3620, 2.8, 22.0, 0, 4.2, 4.2, .95)
  beacon.material.blending = T.AdditiveBlending

  // Modern Nordic Terminal Building with cantilevered awning, warm lit departures hall, mullions & boarding jetway!
  const term = node(airport, -30, 0, -4)
  slab(term, concrete, 0, 4.0, 0, 44, 8.0, 15)
  slab(term, hangarRoof, 0, 8.4, 1.2, 47, .75, 18.5) // cantilevered steel roof awning
  // Floor-to-ceiling illuminated terminal windows with vertical steel mullions
  slab(term, lit(0xffd696, 1.65), 0, 3.8, 7.56, 39, 5.4, .1)
  for (let mx = -19; mx <= 19; mx += 3.8) slab(term, darkSteel, mx, 3.8, 7.64, .18, 5.8, .22)
  slab(term, darkSteel, 0, 3.8, 7.64, 39.5, .18, .22)
  light(term, 0xffd28e, 32, 0, 4.5, 11)
  const board = type(term, 'HINDHÅR INTL  ·  TEL AVIV', 26, 2.6, 0, 9.9, 8.8, '#fff7dc', '#103260')
  board.material.emissiveMap = board.material.map; board.material.emissive.setHex(0x8ec8ff); board.material.emissiveIntensity = .85
  // Boarding jetway extending out onto the apron
  const jetway = node(term, 14, 0, 11.5); jetway.rotation.y = .32
  slab(jetway, finish(0xd8dde4, .45, .35), 0, 3.4, 3.5, 2.6, 2.4, 11)
  slab(jetway, finish(0x283244, .5), 0, 3.5, 3.5, 2.7, .85, 8.5)
  drum(jetway, darkSteel, 0, 1.6, 7.5, .28, 3.2)

  // Corrugated steel aircraft hangar on the right (+X) side of the tower + tall apron sodium floodlight masts
  const hangar = node(airport, 28, 0, -6)
  slab(hangar, hangarRoof, 0, 5.2, 0, 26, 10.4, 18)
  slab(hangar, finish(0x222834, .55, .4), 0, 4.2, 9.06, 20, 8.2, .14)
  for (const fx of [-58, -26, 14, 46]) {
    drum(airport, steel, fx, 9, 14, .2, 18)
    slab(airport, darkSteel, fx, 18.2, 14, 2.8, .55, .6)
    slab(airport, lit(0xffe0a4, 3.4), fx, 18.0, 14.3, 2.5, .32, .12)
    const fm = mist(airport, 0xffcc78, fx, 17.8, 14.6, 6.2, 4.6, .52)
    fm.material.blending = T.AdditiveBlending
  }
  // Illuminated orange-and-white striped airport windsock billowing in the jet wash!
  const sockPole = node(scene, -16, 0, -21)
  drum(sockPole, steel, 0, 3.2, 0, .07, 6.4)
  const sock = node(sockPole, 0, 6.2, 0)
  for (let i = 0; i < 5; i++) {
    drum(sock, finish(i % 2 ? 0xf2f2ec : 0xf05c18, .75), .45 + i * .5, 0, 0, .36 - i * .045, .5, 'x')
  }

  // Dense Nordic spruce forest framing the entire airport clearing to the horizon
  const fir = spruceGeometry(4)
  instances(scene, fir, conifer, 340, o => {
    const side = random() < .72 ? -1 : 1
    const x = random() * 440 - 150
    const z = side < 0 ? -(72 + random() * 75) : (26 + random() * 55)
    o.position.set(x, -.4, z)
    o.scale.setScalar(8 + random() * 14)
    o.rotation.y = random() * 6.28
    return new T.Color(.52 + random() * .26, .58 + random() * .26, .56 + random() * .24)
  })

  // ---------- 3. The Game's Tinkercad Airliner + Foldable Landing Gear, Blazing Lights & Jet Exhaust ----------
  const jet = node(scene)
  const body = vcolMat(.3, .3)
  form(jet, filmGeometry(planeMain.rest)[0].g, body)
  const pin = PLANE_JOINTS['gear|main'] ?? [4.5, 1.2, 0]
  const gearPivot = node(jet, pin[0], pin[1], pin[2])
  const gearGeo = filmGeometry(planeGear.rest)[0].g
  gearGeo.translate(-pin[0], -pin[1], -pin[2])
  form(gearPivot, gearGeo, body)

  const landingL = mist(jet, 0xeef8ff, 5.2, 1.55, -2.1, 4.4, 3.2, .92)
  const landingR = mist(jet, 0xeef8ff, 5.2, 1.55, 2.1, 4.4, 3.2, .92)
  const navPort = mist(jet, 0xff2820, -.4, 2.3, -10.8, 2.5, 2.5, .95)
  const navStbd = mist(jet, 0x28ff64, -.4, 2.3, 10.8, 2.5, 2.5, .95)
  const antiCol = mist(jet, 0xff2a1c, 2.2, 3.9, 0, 2.6, 2.6, .9)
  const exhaust = [-2.6, 2.6].map(z => {
    const e = mist(jet, 0xff9442, 1.0, 1.35, z, 5.2, 1.8, .78)
    e.material.blending = T.AdditiveBlending
    return e
  })
  for (const m of [landingL, landingR, navPort, navStbd, antiCol]) m.material.blending = T.AdditiveBlending
  const jetLight = light(jet, 0xffe4be, 36, 8, 1.8, 0)
  const shadow = contact(scene, 0, .025, 0, 22, 19)

  const airDust = motes(scene, 0xbad6ff, .06, 420, (i, t) => [
    ((i * 11.7 + 200 - t * 38) % 90) - 45, (i * 2.3) % 18, ((i * 7.1) % 36) - 18,
  ])

  return (cam, _id, u, t) => {
    cinema.update(cam, t)
    airDust(t)
    radar.rotation.y = t * 1.4
    sock.rotation.y = .25 + .15 * sin(t * 4.2)
    sock.rotation.z = -.18 + .08 * sin(t * 7.1)
    beacon.material.opacity = .2 + .8 * Math.max(0, sin(t * 7)) ** 4
    antiCol.material.opacity = .1 + .9 * Math.max(0, sin(t * 11)) ** 6
    strobes.forEach((m, i) => { m.material.opacity = .15 + .85 * Math.max(0, sin(t * 14 - i * .9)) ** 6 })

    const x = mix(-46, 66, u ** 1.18)
    const lift = ease((u - .34) / .66)
    const y = 16.5 * lift ** 1.85
    const pitch = .27 * ease((u - .28) / .38)
    const bank = -.14 * ease((u - .58) / .42)
    jet.position.set(x, y, 0)
    jet.rotation.set(bank, 0, pitch, 'YXZ')
    const stow = ease((u - .54) / .36)
    gearPivot.rotation.z = stow * 1.45
    gearPivot.scale.setScalar(1 - stow * .45)
    jetLight.intensity = 36 * (1 - lift * .55)
    for (const e of exhaust) e.scale.set(4.8 + 1.5 * sin(t * 28), 1.6, 1)
    shadow.position.set(x, .025, 0)
    shadow.material.opacity = Math.max(0, .55 * (1 - y / 14))

    const camX = mix(10, 14, u), camY = mix(1.15, 2.4, u), camZ = mix(9.5, 11.5, u)
    shot(cam, [camX, camY, camZ], [x + 2, y + 2.2, 0], mix(44, 52, lift), mix(-.03, .06, lift))
  }
}
