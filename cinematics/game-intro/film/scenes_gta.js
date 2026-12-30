// Over-the-shoulder bush-plane cockpit flyby banked low over the harbour cranes and cargo quay (reel.js).
// Reuses the game's Tinkercad harbour cranes (hamnkran-base/top), cargo coaster (src/assets/lovisa/ship.js),
// articulated pilot (trailer/art/players.js) and Water reflections.
import { T, PI, node, form, slab, drum, hoop, rod, finish, lit, mist, light, shot, bitmap, surfaceMat, instances, range, mix, sin, cos } from '../../trailer/art/workshop.js'
import { Water } from 'three/addons/objects/Water.js'
import { filmGeometry } from '../../trailer/art/convoy.js'
import { forFilm } from '../../trailer/art/gameModel.js'
import { player } from '../../trailer/art/players.js'
import { spruceGeometry, conifer, birch } from '../../trailer/art/trees.js'
import * as craneBase from '../../../src/assets/vehicles/hamnkran-base.js'
import * as craneTop from '../../../src/assets/vehicles/hamnkran-top.js'
import { JOINTS as CRANE_JOINTS } from '../../../src/assets/vehicles/hamnkran-joints.js'
import { ship as lovisaShip } from '../../../src/assets/lovisa/ship.js'
import { setupCinema, concreteMat, asphaltMat, corrugatedMat, flock } from './setkit.js'

const vcol = (r = .38, m = .24) => finish(0xffffff, r, m, { vertexColors: true })

// Water normal map for shimmering Baltic waves (matches trailer/art/weather.js style).
function seaNormals() {
  const side = 256, a = new Uint8Array(side * side * 4)
  for (let row = 0; row < side; row++) for (let col = 0; col < side; col++) {
    const x = (col * 2 * PI) / side, y = (row * 2 * PI) / side
    const w = sin(19 * x + 7 * y + 1.3 * cos(9 * x)) + cos(35 * x + 15 * y + 1.8 * sin(7 * y))
    const z = cos(15 * y - 5 * x + 1.6 * cos(7 * x)) + sin(41 * y + 3 * x + 1.8 * cos(5 * y))
    a.set([128 + w * 14, 128 + z * 14, 250, 255], 4 * (row * side + col))
  }
  const tex = new T.DataTexture(a, side, side)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

// Detailed backlit six-pack aviation instrument panel & radio stack.
function avionicsTexture() {
  return bitmap(1024, 384, (g, w, h) => {
    g.fillStyle = '#181c22'
    g.fillRect(0, 0, w, h)
    // Brushed aluminum panel seams & corner rivets
    g.strokeStyle = '#2d333d'; g.lineWidth = 4
    g.strokeRect(10, 10, w - 20, h - 20)
    g.fillStyle = '#58606d'
    for (const rx of [28, w / 2, w - 28]) for (const ry of [28, h - 28]) {
      g.beginPath(); g.arc(rx, ry, 5, 0, PI * 2); g.fill()
    }
    // Six-pack flight dials (Airspeed, Artificial Horizon, Altimeter, Turn Coordinator, Heading, VSI)
    const dials = [
      [115, 118, 'ASI'], [255, 118, 'ATT'], [395, 118, 'ALT'],
      [115, 262, 'TRN'], [255, 262, 'HDG'], [395, 262, 'VSI'],
    ]
    for (const [cx, cy, kind] of dials) {
      g.fillStyle = '#0c0f14'
      g.beginPath(); g.arc(cx, cy, 56, 0, PI * 2); g.fill()
      g.strokeStyle = '#48505c'; g.lineWidth = 6; g.stroke()
      if (kind === 'ATT') {
        g.save()
        g.beginPath(); g.arc(cx, cy, 50, 0, PI * 2); g.clip()
        g.translate(cx, cy); g.rotate(-.2)
        g.fillStyle = '#2c7ec8'; g.fillRect(-60, -60, 120, 60)
        g.fillStyle = '#7c4c26'; g.fillRect(-60, 0, 120, 60)
        g.strokeStyle = '#fff'; g.lineWidth = 2.5
        g.beginPath(); g.moveTo(-55, 0); g.lineTo(55, 0); g.stroke()
        g.restore()
        g.strokeStyle = '#ffaa28'; g.lineWidth = 4
        g.beginPath(); g.moveTo(cx - 24, cy); g.lineTo(cx - 6, cy); g.lineTo(cx, cy + 7); g.lineTo(cx + 6, cy); g.lineTo(cx + 24, cy); g.stroke()
      } else {
        g.strokeStyle = '#d4dde6'; g.lineWidth = 2
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * PI * 2
          g.beginPath(); g.moveTo(cx + cos(a) * 38, cy + sin(a) * 38); g.lineTo(cx + cos(a) * 48, cy + sin(a) * 48); g.stroke()
        }
        g.fillStyle = '#9aa8b8'; g.font = '700 13px Inter'; g.textAlign = 'center'
        g.fillText(kind, cx, cy + 28)
        g.strokeStyle = kind === 'ASI' ? '#5ae296' : '#f2f5f8'; g.lineWidth = 3.5
        const ang = kind === 'ASI' ? -.5 : kind === 'ALT' ? .8 : kind === 'HDG' ? -1.4 : .2
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + cos(ang) * 36, cy + sin(ang) * 36); g.stroke()
        g.fillStyle = '#e0e4e8'; g.beginPath(); g.arc(cx, cy, 5, 0, PI * 2); g.fill()
      }
    }
    // Engine gauges (RPM, Oil, Fuel) on right side
    for (let i = 0; i < 3; i++) {
      const cx = 805 + i * 74, cy = 262
      g.fillStyle = '#0c0f14'; g.beginPath(); g.arc(cx, cy, 30, 0, PI * 2); g.fill()
      g.strokeStyle = '#48505c'; g.lineWidth = 4; g.stroke()
      g.strokeStyle = '#50e08a'; g.lineWidth = 3
      g.beginPath(); g.arc(cx, cy, 22, -2.2, -.4); g.stroke()
      g.strokeStyle = '#fff'; g.lineWidth = 2.5
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + cos(-1.2 + i * .5) * 20, cy + sin(-1.2 + i * .5) * 20); g.stroke()
    }
    // Glowing digital radio / GPS stack in centre
    g.fillStyle = '#090c12'; g.fillRect(495, 58, 250, 260)
    g.strokeStyle = '#3a424e'; g.lineWidth = 4; g.strokeRect(495, 58, 250, 260)
    // Mini moving-map GPS screen
    g.fillStyle = '#0b2234'; g.fillRect(512, 74, 216, 118)
    g.strokeStyle = '#2c88b8'; g.lineWidth = 2; g.strokeRect(512, 74, 216, 118)
    g.fillStyle = '#204e38'; g.fillRect(514, 76, 212, 46)
    g.strokeStyle = '#ff6ae2'; g.lineWidth = 3
    g.beginPath(); g.moveTo(524, 175); g.lineTo(715, 98); g.stroke()
    g.fillStyle = '#fff2a0'; g.font = '700 15px Inter'; g.textAlign = 'left'
    g.fillText('EFHV  HDG 078  112 KT', 522, 184)
    // Orange LED COM/NAV frequencies
    g.fillStyle = '#120b08'; g.fillRect(512, 208, 216, 44)
    g.fillStyle = '#ff9c3a'; g.font = '700 24px Inter'
    g.fillText('118.45   122.80', 524, 238)
    g.fillStyle = '#120b08'; g.fillRect(512, 262, 216, 42)
    g.fillStyle = '#5cff96'; g.font = '700 22px Inter'
    g.fillText('XPDR 7000  ALT 004', 524, 290)
    // Warning annunciator bar at top right
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i === 1 ? '#ffb428' : '#262c34'
      g.fillRect(780 + i * 54, 72, 44, 22)
    }
  })
}

// Detailed corrugated shipping container with corner frame castings & door bars.
function container(parent, x, y, z, color, ry = 0) {
  const g = node(parent, x, y, z)
  g.rotation.y = ry
  const mat = corrugatedMat({ color, rx: 4, ry: 1, roughness: .52, metalness: .32 })
  const edge = finish(new T.Color(color).multiplyScalar(.68), .5, .45)
  slab(g, mat, 0, 1.25, 0, 6.0, 2.5, 2.42)
  // Corner posts & top/bottom frame rails
  for (const sx of [-2.96, 2.96]) for (const sz of [-1.18, 1.18]) slab(g, edge, sx, 1.25, sz, .14, 2.54, .14)
  for (const sy of [.06, 2.44]) for (const sz of [-1.18, 1.18]) slab(g, edge, 0, sy, sz, 6.04, .12, .12)
  return g
}

export function cockpitHarbour(scene, ctx) {
  const { random, onDrop } = ctx
  const cinema = setupCinema(scene, ctx, {
    sunAlt: 3.6,
    sunDir: [-.44, .19, -1],
    clouds: .5,
    crisp: .28,
    fogColor: 0xcf9a78,
    fogDensity: .0024,
    exposure: 1.06,
    envIntensity: .65,
    envGround: 0x263f54,
    shadowSpan: 85,
    far: 1100,
    keyColor: 0xffc68c,
    keyIntensity: 3.1,
    skyIntensity: 1.05,
    skyGround: 0x3b4858,
    rimColor: 0xff9e60,
    rimIntensity: .9,
  })

  const concrete = concreteMat({ color: 0x8d8b84, rx: 14, ry: 4, seed: 19 })
  const darkConcrete = concreteMat({ color: 0x585a5c, rx: 12, ry: 2, seed: 27 })
  const tarmac = asphaltMat({ rx: 16, ry: 5, wet: .16, seed: 39 })
  const darkIron = finish(0x282d34, .45, .72)
  const steel = finish(0x88929c, .32, .8)

  // ---------- 1. Shimmering Baltic Sea (Three.js Water reflecting sky, clouds, cranes & ship) ----------
  const seaY = -23.5
  const norm = seaNormals()
  const water = new Water(new T.PlaneGeometry(900, 900), {
    textureWidth: 512,
    textureHeight: 512,
    waterNormals: norm,
    distortionScale: 2.4,
    waterColor: 0x10364c,
    sunColor: 0xffbe74,
    sunDirection: cinema.sun,
    fog: true,
  })
  water.rotation.x = -PI / 2
  water.position.set(0, seaY, -60)
  water.material.uniforms.size.value = 3.2
  scene.add(water)
  onDrop?.(() => norm.dispose())

  // ---------- 2. Valkom / Sköldvik Concrete Harbour Quay, Rails, Bollards, Warehouse & Containers ----------
  const quayY = -20.5
  // Quay seawall & concrete apron + rear tarmac yard
  slab(scene, darkConcrete, 8, quayY - 2.1, -54, 185, 4.2, 34)
  const apron = form(scene, new T.PlaneGeometry(184, 15), concrete, 8, quayY + .02, -44.5)
  apron.rotation.x = -PI / 2; apron.castShadow = false
  const yard = form(scene, new T.PlaneGeometry(184, 24), tarmac, 8, quayY + .01, -63.5)
  yard.rotation.x = -PI / 2; yard.castShadow = false
  // Yellow safety edge stripe along quay coping + rubber dock fenders + cast-iron mooring bollards
  slab(scene, finish(0xd8a828, .6), 8, quayY + .035, -37.5, 182, .02, .42)
  for (let x = -76; x <= 92; x += 6) {
    slab(scene, finish(0x16181c, .75), x, quayY - 1.3, -36.8, .75, 2.2, .48) // rubber fender
    drum(scene, finish(0xe2a826, .45, .35), x + 1.5, quayY + .28, -37.7, .24, .56) // yellow bollard
    drum(scene, finish(0xe2a826, .45, .35), x + 1.5, quayY + .58, -37.7, .31, .12)
  }
  // Twin steel gantry rails embedded in the concrete quay for the harbour cranes
  for (const rz of [-42.2, -49.6]) {
    slab(scene, steel, 8, quayY + .08, rz, 170, .14, .22)
  }

  // Real Tinkercad Valkom harbour cranes properly pivoted on their slewing rings!
  const [sx, , sz] = CRANE_JOINTS['base|top']
  const shift = g => { const c = g.clone(); c.translate(-sx, 0, -sz); return c }
  const bGeo = shift(filmGeometry(craneBase.rest)[0].g)
  const bPaint = shift(filmGeometry(craneBase.paint)[0].g)
  const tGeo = shift(filmGeometry(craneTop.rest)[0].g)
  const tPaint = shift(filmGeometry(craneTop.paint)[0].g)
  const craneColours = [0xc9302a, 0xd49b24, 0x246b9e, 0xc9302a, 0x2b7a58]
  const cranes = craneColours.map((col, i) => {
    const cr = node(scene, -42 + i * 24, quayY + .05, -45.9)
    cr.scale.setScalar(.92)
    const pMat = finish(col, .36, .28)
    form(cr, bGeo, vcol(.4, .22))
    form(cr, bPaint, pMat)
    const jib = node(cr)
    form(jib, tGeo, vcol(.4, .22))
    form(jib, tPaint, pMat)
    jib.rotation.y = .55 + i * .35
    return { jib, base: .55 + i * .35, dir: i % 2 ? 1 : -1 }
  })

  // Real game cargo coaster ship moored right alongside the harbour quay!
  const coaster = forFilm(lovisaShip())
  coaster.position.set(16, seaY + .95, -31.5)
  coaster.rotation.y = PI
  scene.add(coaster)
  // Mooring lines from ship bow/stern to quay bollards
  for (const [bx, bz, qx] of [[37, -33.2, 40.5], [-3, -33.2, -6.5]]) {
    rod(scene, finish(0xc4b89c, .85), .055, [bx, seaY + 3.2, bz], [qx, quayY + .45, -37.7])
  }
  // White exhaust plume drifting lazily from the coaster's yellow/blue funnel
  const shipSmoke = range(14, () => mist(scene, 0xe8e4dc, 34, seaY + 11.5, -31.5, 2.4, 2.4, .28))

  // Stacked corrugated shipping containers (2-3 high) + port timber stacks + warehouse + floodlight towers
  const contColors = [0xb23228, 0x225486, 0xcf9624, 0x2b6b48, 0x3a4858, 0x9c4824]
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 16; i++) {
      const cx = -62 + i * 7.2 + (row ? 2.2 : 0), cz = -56.5 - row * 4.2
      const stack = 1 + ((i * 7 + row * 3) % 3)
      for (let h = 0; h < stack; h++) {
        container(scene, cx, quayY + h * 2.52, cz, contColors[(i + h * 2 + row) % contColors.length], (random() - .5) * .04)
      }
    }
  }
  // Port warehouse & tall galvanized floodlight towers along the back of the apron
  const shed = node(scene, -48, quayY, -69)
  slab(shed, corrugatedMat({ color: 0x4b5562, rx: 10, ry: 2 }), 0, 4.5, 0, 44, 9, 14)
  slab(shed, corrugatedMat({ color: 0x323944, rx: 10, ry: 3 }), 0, 9.3, 0, 45, .8, 15)
  for (let d = -14; d <= 14; d += 7) slab(shed, finish(0x22262e, .6), d, 2.4, 7.06, 4.2, 4.8, .12)
  for (let lx = -58; lx <= 74; lx += 33) {
    drum(scene, steel, lx, quayY + 9, -53, .22, 18)
    slab(scene, darkIron, lx, quayY + 18.2, -52.6, 2.6, .6, .6)
    slab(scene, lit(0xffe0a4, 3.2), lx, quayY + 18.0, -52.2, 2.3, .32, .12)
    const glow = mist(scene, 0xffd288, lx, quayY + 18.0, -52.0, 5.5, 4.2, .45)
    glow.material.blending = T.AdditiveBlending
  }

  // ---------- 3. Background Coastline: Sculpted Wooded Shore, Skerry Islands, Distant Refinery & Gulls ----------
  const shore = node(scene, 0, quayY - .4, 0)
  // Rolling wooded mainland coast curving organically behind the harbour all the way to the horizon
  const coastGeo = new T.PlaneGeometry(760, 260, 64, 24)
  coastGeo.rotateX(-PI / 2)
  const cPos = coastGeo.attributes.position
  for (let i = 0; i < cPos.count; i++) {
    const cx = cPos.getX(i), cz = cPos.getZ(i)
    const shoreZ = -130 + cz // cz in [-130..+130], front edge around z = -72
    const inland = Math.max(0, -(shoreZ + 70) / 140)
    const hill = Math.max(0, inland * 16 + sin(cx * .028) * 3.8 * inland + cos(cx * .065 + shoreZ * .04) * 2.2 * inland)
    const taper = cz > 92 ? -4.5 * ((cz - 92) / 38) : 0
    cPos.setY(i, hill + taper)
  }
  coastGeo.computeVertexNormals()
  const coast = form(shore, coastGeo, finish(0x2d3b28, .96), 0, 0, -200)
  coast.castShadow = false
  // Rocky granite skerry islands out in the bay on the right horizon
  const rockMat = concreteMat({ color: 0x625d56, rx: 3, ry: 2, seed: 55 })
  for (const [ix, iz, rx, ry, rz] of [[118, -58, 22, 3.8, 13], [168, -92, 34, 5.2, 18], [-115, -48, 26, 4.4, 15]]) {
    const sk = form(scene, new T.DodecahedronGeometry(1, 2), rockMat, ix, seaY + .2, iz)
    sk.scale.set(rx, ry, rz)
    sk.castShadow = false
  }
  const fir = spruceGeometry(4)
  instances(shore, fir, conifer, 620, o => {
    const x = random() * 640 - 220
    const z = -74 - random() * 165
    const inland = Math.max(0, -(z + 70) / 140)
    const y = Math.max(0, inland * 14 + sin(x * .028) * 3.2 * inland) - .5
    o.position.set(x, y, z)
    o.scale.setScalar(8 + random() * 15)
    o.rotation.y = random() * 6.28
    return new T.Color(.68 + random() * .38, .74 + random() * .36, .64 + random() * .26)
  })
  // Birches properly grounded on the shore node (not floating at y = 0!)
  for (let i = -12; i <= 14; i++) {
    birch(shore, i * 14 + random() * 6, -76 - random() * 24, 9 + random() * 5)
  }
  // Distant Sköldvik refinery stacks & orange flare on the far-left horizon for continuity with Eagle S & Nightfall!
  for (const [rx, rh] of [[-125, 34], [-116, 28], [-108, 38], [-98, 26]]) {
    drum(scene, finish(0x4b525c, .75), rx, quayY + rh / 2, -165, 1.3, rh)
  }
  const farFlare = mist(scene, 0xff8438, -118, quayY + 42, -165, 14, 14, .7)
  farFlare.material.blending = T.AdditiveBlending
  const updateGulls = flock(scene, { count: 10, center: [8, -8, -42], spread: [42, 6, 22], color: 0xeae6de, scale: .6, speed: 1.25 })

  // ---------- 4. Detailed Bush-Plane Cockpit & Real Articulated Pilot (Foreground Layer!) ----------
  const plane = node(scene)
  const cabMetal = finish(0x282d36, .45, .45)
  const cabTrim = finish(0x1a1e26, .78, .08)
  const leather = surfaceMat(0x2b2420, 'leather', 2, .74, .003)
  const wingPaint = finish(0xe2dfd4, .36, .18)
  const stripePaint = finish(0xb82b24, .35, .2)
  // Enclosed cabin floor, lower fuselage walls, seat shell, roof & riveted A/B pillars (no sea visible through floor!)
  slab(plane, cabTrim, .2, -.92, 0, 2.5, .08, 1.72) // Floor pan
  slab(plane, cabMetal, .1, 1.06, 0, 2.35, .1, 1.72)
  slab(plane, cabTrim, .1, .99, 0, 2.25, .04, 1.6)
  for (const s of [-1, 1]) {
    rod(plane, cabMetal, .042, [1.08, -.22, s * .82], [.58, 1.01, s * .76]) // A-pillar
    rod(plane, cabMetal, .036, [-.65, -.25, s * .84], [-.55, 1.01, s * .76]) // B-pillar
    slab(plane, cabTrim, .1, -.56, s * .84, 2.25, .74, .08) // full lower door panel down to floor
    slab(plane, leather, .1, -.22, s * .81, 1.9, .08, .12, .02) // armrest
  }
  // Pilot seat backrest & cushion so the pilot sits in a real aircraft seat
  slab(plane, leather, .08, -.52, -.44, .12, .62, .48, .03)
  slab(plane, leather, .28, -.78, -.44, .46, .12, .48, .03)
  // Centre windscreen post & magnetic whisky compass
  rod(plane, cabMetal, .022, [1.14, -.16, 0], [.62, 1.01, 0])
  drum(plane, cabTrim, .8, .72, 0, .062, .09)
  slab(plane, lit(0xffe4a8, 1.2), .75, .72, 0, .03, .04, .06)
  // Padded leather glareshield & full backlit aviation instrument panel!
  slab(plane, leather, 1.08, -.16, 0, .58, .09, 1.66, .03)
  slab(plane, cabMetal, 1.04, -.54, 0, .14, .74, 1.62)
  const panelTex = avionicsTexture()
  const panelFace = form(plane, new T.PlaneGeometry(1.52, .56), finish(0xffffff, .42, .12, {
    map: panelTex, emissiveMap: panelTex, emissive: new T.Color(0xfff0d6), emissiveIntensity: .65,
  }), .965, -.49, 0)
  panelFace.rotation.y = -PI / 2
  // Centre throttle/mixture/prop lever quadrant
  slab(plane, cabTrim, .88, -.78, 0, .28, .26, .22)
  for (const [lz, col] of [[-.05, 0x16181c], [0, 0x2654a8], [.05, 0xc82820]]) {
    rod(plane, steel, .01, [.92, -.72, lz], [.78, -.54, lz])
    form(plane, new T.SphereGeometry(.026, 12, 8), finish(col, .35), .78, -.54, lz)
  }
  // Pilot's control yoke shaft & dual-horn grip positioned cleanly ahead of the pilot's hand
  const yoke = node(plane, .73, -.44, -.44)
  rod(yoke, cabMetal, .022, [.26, 0, 0], [0, 0, 0])
  slab(yoke, leather, 0, 0, 0, .04, .06, .34, .015)
  for (const s of [-1, 1]) slab(yoke, leather, 0, .09, s * .15, .04, .2, .045, .015)
  // Nose cowling ahead of windscreen + high wing & external wing strut visible outside right window!
  slab(plane, wingPaint, 1.68, -.32, 0, 1.1, .28, 1.25, .08)
  slab(plane, stripePaint, 1.68, -.28, 0, 1.12, .06, 1.27)
  // Right high wing & strut outside the side window
  slab(plane, wingPaint, .25, 1.12, 3.6, 1.55, .14, 5.6, .04)
  slab(plane, stripePaint, .25, 1.05, 3.6, .28, .02, 5.4)
  rod(plane, wingPaint, .045, [.35, -.55, .86], [.42, 1.08, 3.2])
  // Translucent spinning propeller blur disc & spinner cone
  const prop = node(plane, 2.35, -.28, 0)
  form(prop, new T.ConeGeometry(.17, .36, 18).rotateZ(-PI / 2), steel, .14, 0, 0)
  const propTex = bitmap(256, 256, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 14, w / 2, h / 2, w / 2)
    r.addColorStop(0, 'rgba(30,34,40,0.45)')
    r.addColorStop(.5, 'rgba(180,190,205,0.22)')
    r.addColorStop(.86, 'rgba(245,220,120,0.38)')
    r.addColorStop(.94, 'rgba(245,220,120,0.08)')
    r.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = r; g.fillRect(0, 0, w, h)
  })
  const propDisc = form(prop, new T.CircleGeometry(.92, 32).rotateY(PI / 2), new T.MeshBasicMaterial({
    map: propTex, transparent: true, depthWrite: false, side: T.DoubleSide,
  }))
  propDisc.castShadow = false
  // Subtle warm interior cockpit fill light so gauges, leather & pilot's jacket read richly
  light(plane, 0xffd296, 2.0, .45, .45, .15)

  // Real articulated pilot from trailer/art/players.js (sculpted face, hands, matte leather jacket with folds!)
  const pilotSeat = node(plane, .24, -.86, -.44)
  pilotSeat.rotation.y = PI / 2
  const pilot = player(pilotSeat, 2, 'suit', { glasses: false })
  // Tint suit jacket to matte weathered brown leather flight jacket & cap to dark navy aviation cap
  const bomber = surfaceMat(0x402f24, 'leather', 2, .84, .003)
  const navCap = finish(0x1f2836, .75, .05)
  pilot.body.traverse(o => {
    if (!o.isMesh) return
    let cur = o
    while (cur) { if (cur === pilot.head) return; cur = cur.parent }
    if (o.material?.color && o.material.color.getHex() !== 0xd99a7c && o.material.color.getHex() !== 0xebe0cb && o.material.color.getHex() !== 0x77262a) {
      o.material = bomber
    }
  })
  pilot.head.traverse(o => {
    if (!o.isMesh || !o.material?.color) return
    if (o.material.color.getHex() === 0xdb8b21) o.material = navCap
  })
  // Detailed aviation headset (headband, padded earcups, boom microphone) & aviator sunglasses on the pilot's head!
  const hsBand = hoop(pilot.head, cabMetal, 0, .06, 0, .118, .012, 'z')
  hsBand.scale.set(1, 1.05, 1)
  for (const s of [-1, 1]) {
    drum(pilot.head, finish(0x1b2430, .42, .25), s * .115, .01, 0, .046, .036, 'x')
    drum(pilot.head, leather, s * .102, .01, 0, .042, .016, 'x')
  }
  rod(pilot.head, cabMetal, .006, [.115, -.01, .02], [.04, -.045, .135])
  form(pilot.head, new T.SphereGeometry(.014, 8, 6), finish(0x16181c, .9), .035, -.048, .14)
  // Aviators
  for (const s of [-1, 1]) slab(pilot.head, finish(0x101822, .12, .85), s * .036, .028, .098, .044, .034, .01)
  slab(pilot.head, finish(0xd4b458, .25, .85), 0, .036, .1, .095, .007, .007)

  return (cam, _id, u, t) => {
    cinema.update(cam, t)
    water.material.uniforms.time.value = t * .42
    updateGulls(t)
    cranes.forEach(c => { c.jib.rotation.y = c.base + c.dir * .18 * sin(t * .4 + c.base) })
    // Gentle funnel smoke from moored cargo ship
    shipSmoke.forEach((m, i) => {
      const f = ((i / 14) + t * .18) % 1
      m.position.set(34.5 + f * 7, seaY + 11.2 + f * 6.5, -31.5 - f * 2.5)
      m.scale.setScalar(1.3 + f * 3.8)
      m.material.opacity = .24 * sin(f * PI)
    })

    const bank = -.18 - .09 * sin(u * PI)
    plane.position.set(mix(-24, 24, u), 0, mix(4, -5, u))
    plane.rotation.set(bank, -.12, .018 * sin(t * 5.5))
    prop.rotation.x = t * 52
    yoke.rotation.x = bank * .75

    // Pose pilot gripping the yoke with left hand & throttle with right, glancing down at the harbour cranes & ship!
    pilot.pose(t, {
      at: [0, .24, 0],
      sit: true,
      lean: .06,
      yaw: -.46 - .22 * u,
      pitch: .16,
      hands: [
        [-.15, .26, .42], // left hand gripping yoke horn
        [.32, .16, .46],  // right hand on throttle quadrant
      ],
    })

    plane.updateMatrixWorld(true)
    const eye = new T.Vector3(-.36, .34, .18).applyMatrix4(plane.matrixWorld)
    const look = new T.Vector3(3.4, -1.25, -4.6).applyMatrix4(plane.matrixWorld)
    shot(cam, [eye.x, eye.y, eye.z], [look.x, look.y, look.z], 48, bank * .52)
  }
}
