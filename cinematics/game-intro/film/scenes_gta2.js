// Kervo Fängelse golden-hour prison yard for the opening montage (reel.js).
// Uses trailer's articulated people (players.js) and setkit.js PBR materials, sky, shadows and ambient life.
import { T, PI, node, form, slab, drum, hoop, rod, finish, lit, mist, light, shot, bitmap, surfaceMat, instances, mix, sin, cos, range } from '../../trailer/art/workshop.js'
import { player } from '../../trailer/art/players.js'
import { spruceGeometry, conifer, birch } from '../../trailer/art/trees.js'
import { setupCinema, brickMat, concreteMat, gravelMat, asphaltMat, chainLinkMat, corrugatedMat, flock, flagPole, weedTufts } from './setkit.js'

// Clone and tint a trailer player's shirt, cap & trouser materials without mutating trailer's shared palette.
function dressActor(actor, { shirt, pants, cap = null, badge = false }) {
  const seen = new Map()
  const swap = (mat, hex) => {
    if (!seen.has(mat)) {
      const m = mat.clone()
      m.color.setHex(hex)
      seen.set(mat, m)
    }
    return seen.get(mat)
  }
  const keepBody = new Set([0xd99a7c, 0x17181c, 0x303638, 0xe4b958, 0xbbc5c6, 0x29354a, 0xebe0cb, 0x77262a])
  actor.body.traverse(o => {
    if (!o.isMesh || !o.material?.color) return
    // Skip meshes inside head (handled separately below)
    let cur = o
    while (cur) { if (cur === actor.head) return; cur = cur.parent }
    const hex = o.material.color.getHex()
    if (!keepBody.has(hex)) o.material = swap(o.material, shirt)
  })
  // Re-tint portrait's built-in cap colours cleanly so guards wear navy caps and inmates wear dark knit caps.
  const capHexes = new Set([0xa02c28, 0x243849, 0xdb8b21, 0x395453, 0x386f72])
  actor.head.traverse(o => {
    if (!o.isMesh || !o.material?.color) return
    const hex = o.material.color.getHex()
    if (capHexes.has(hex) || (hex !== 0xd99a7c && hex !== 0xb87a62 && hex !== 0x764d32 && hex !== 0x433732 && hex !== 0x191719 && hex !== 0xf2efe8 && hex !== 0x2a4a6a && hex !== 0x8a3a34 && hex !== 0x50201a)) {
      if (cap != null) o.material = swap(o.material, cap)
    }
  })
  if (pants != null) {
    actor.root.traverse(o => {
      if (!o.isMesh || !o.material?.color) return
      if (o.material.color.getHex() === 0x29354a) o.material = swap(o.material, pants)
    })
  }
  if (badge) {
    slab(actor.head, finish(0xe2c468, .25, .85), 0, .125, .102, .03, .032, .01)
    slab(actor.body, finish(0xd8bc64, .25, .85), .095, .36, .122, .042, .048, .012)
    slab(actor.body, finish(0x1a1e24, .55, .2), -.12, .38, .105, .045, .09, .032) // shoulder radio
    rod(actor.body, finish(0x1a1e24, .5), .005, [-.12, .42, .105], [-.12, .56, .105])
  }
}

// Bolted timber picnic table with galvanized steel A-frame legs (not floating slabs).
function picnicTable(parent, x, z, ry, wood, steel) {
  const g = node(parent, x, 0, z)
  g.rotation.y = ry
  for (let i = -2; i <= 2; i++) slab(g, wood, 0, .77, i * .195, 2.55, .048, .175, .008)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 2; j++) slab(g, wood, 0, .45, s * (.76 + j * .17), 2.55, .045, .155, .008)
    for (const bx of [-.92, .92]) {
      rod(g, steel, .026, [bx, 0, s * .92], [bx, .75, s * .38])
      slab(g, steel, bx, .41, 0, .05, .05, 1.88)
      slab(g, steel, bx, .73, 0, .05, .05, .92)
    }
  }
  return g
}

// Detailed Finnish prison yard chain-link fence with concrete footings, steel posts, Y-arms, barbed wire & concertina coils.
function perimeterFence(parent, x0, x1, z, { meshMat, postMat, wireMat, concrete, gateX = null }) {
  const g = node(parent)
  const h = 4.1, span = 3.6
  for (let x = x0; x <= x1 + .01; x += span) {
    const inGate = gateX != null && x > gateX - 2.6 && x < gateX + 2.6
    if (inGate) continue
    // Concrete footing & vertical galvanized post
    drum(g, concrete, x, .12, z, .16, .24)
    drum(g, postMat, x, h / 2, z, .055, h)
    // Angled Y-brackets at top
    rod(g, postMat, .028, [x, h, z], [x, h + .56, z + .42])
    rod(g, postMat, .028, [x, h, z], [x, h + .56, z - .42])
    // Mesh panel to next post
    const nx = Math.min(x1, x + span)
    const nextInGate = gateX != null && nx > gateX - 2.6 && nx < gateX + 2.6
    if (nx > x + .2 && !nextInGate) {
      const w = nx - x
      const m = meshMat.clone()
      m.map = meshMat.map.clone()
      m.map.repeat.set(w * 1.45, h * 1.45)
      m.map.needsUpdate = true
      const panel = form(g, new T.PlaneGeometry(w, h), m, (x + nx) / 2, h / 2, z)
      panel.castShadow = false
      // Top, mid and bottom horizontal rails
      for (const y of [.12, h * .52, h - .06]) rod(g, postMat, .026, [x, y, z], [nx, y, z])
    }
  }
  // Barbed wire strands along both Y-arms
  for (const s of [-1, 1]) {
    for (const k of [.35, .68, 1]) {
      rod(g, wireMat, .009, [x0, h + .56 * k, z + .42 * s * k], [x1, h + .56 * k, z + .42 * s * k])
    }
  }
  // Coiled razor wire concertina loops along the top
  const coilGeo = new T.TorusGeometry(.36, .012, 6, 18)
  const coils = Math.floor((x1 - x0) / .46)
  instances(g, coilGeo, wireMat, coils, (o, i) => {
    o.position.set(x0 + .23 + i * .46, h + .36, z)
    o.rotation.set(.18 * sin(i * 1.3), PI / 2 + .35 * (i % 2 ? 1 : -1), .25)
  })
  return g
}

// Weathered metallic "KERVO FÄNGELSE" sign with mounting frame, bolts and subtle grime.
function prisonSign(parent, x, y, z) {
  const g = node(parent, x, y, z)
  const frame = finish(0x282b30, .48, .65)
  slab(g, frame, 0, 0, -.05, 8.35, 1.52, .08)
  for (const sx of [-3.6, 0, 3.6]) {
    slab(g, frame, sx, 0, -.12, .12, 1.65, .12)
  }
  const tex = bitmap(1024, 192, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h)
    gr.addColorStop(0, '#2a2b30')
    gr.addColorStop(.5, '#222328')
    gr.addColorStop(1, '#1a1b1f')
    c.fillStyle = gr
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#d8ccb2'
    c.lineWidth = 7
    c.strokeRect(12, 12, w - 24, h - 24)
    c.fillStyle = '#efe5cc'
    c.font = '700 96px Rubik'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('KERVO FÄNGELSE', w / 2, h / 2 + 4)
    // Subtle rainwater streaks & weathering
    for (let i = 0; i < 42; i++) {
      c.fillStyle = `rgba(18,16,14,${(.05 + (i % 5) * .025).toFixed(3)})`
      c.fillRect((i * 29) % w, 0, 4 + (i % 7), 45 + (i * 19) % 110)
    }
    // Corner bolts
    c.fillStyle = '#8b9096'
    for (const bx of [28, w - 28]) for (const by of [28, h - 28]) {
      c.beginPath(); c.arc(bx, by, 7, 0, PI * 2); c.fill()
    }
  })
  form(g, new T.PlaneGeometry(8.15, 1.38), finish(0xffffff, .52, .15, { map: tex }), 0, 0, .002)
  // Two gooseneck flood lamps illuminating the sign
  for (const sx of [-2.4, 2.4]) {
    rod(g, frame, .025, [sx, .74, -.04], [sx, .98, .55])
    slab(g, frame, sx, .94, .62, .36, .1, .24)
    slab(g, lit(0xffe0a4, 2.4), sx, .88, .62, .28, .03, .16)
  }
  return g
}

export function kervoPrison(scene, ctx) {
  const { random } = ctx
  const cinema = setupCinema(scene, ctx, {
    sunAlt: 2.6,
    sunDir: [.32, .18, -1],
    clouds: .54,
    crisp: .24,
    fogColor: 0xbf7e58,
    fogDensity: .0062,
    exposure: 1.04,
    envIntensity: .55,
    envGround: 0x4e4238,
    shadowSpan: 36,
    keyColor: 0xffba74,
    keyIntensity: 3.1,
    skyIntensity: .92,
    skyGround: 0x5c4636,
    rimColor: 0xff8d48,
    rimIntensity: .75,
  })

  const brick = brickMat({ base: [134, 86, 68], mortar: [152, 144, 132], rx: 7, ry: 3, seed: 23 })
  const concrete = concreteMat({ color: 0x949087, rx: 3, ry: 2, seed: 11 })
  const darkConcrete = concreteMat({ color: 0x62605d, rx: 4, ry: 2, seed: 15 })
  const gravel = gravelMat({ color: 0x8d7d69, rx: 22, ry: 22, damp: .28, seed: 43 })
  const asphalt = asphaltMat({ rx: 7, ry: 4, wet: .2, seed: 31 })
  const wood = surfaceMat(0x7c5a3c, 'oak', 2, .76, .015)
  const postSteel = finish(0x6c737c, .42, .72)
  const darkIron = finish(0x23262c, .52, .68)
  const wireMat = finish(0x8c939b, .35, .82)
  const chainMat = chainLinkMat({ rx: 1, ry: 1 })
  const roofSteel = corrugatedMat({ color: 0x3b4048, rx: 6, ry: 2, roughness: .52, metalness: .55 })

  // ---------- 1. Ground: gravel exercise yard, patched asphalt basketball court, kerbs & apron ----------
  const ground = form(scene, new T.PlaneGeometry(260, 260), gravel, 0, 0, -20)
  ground.rotation.x = -PI / 2
  ground.castShadow = false
  // Patched asphalt exercise strip & walkway along the fence with neat concrete kerb edging
  const court = form(scene, new T.PlaneGeometry(24, 13), asphalt, 5.5, .015, 2.5)
  court.rotation.x = -PI / 2
  court.castShadow = false
  for (let z = -3.8; z <= 8.8; z += 2) slab(scene, concrete, -6.58, .05, z, .22, .11, 1.94)
  for (let x = -5.6; x <= 17; x += 2) slab(scene, concrete, x, .05, -4.05, 1.94, .11, .22)
  // Faded painted basketball key lines on the court
  const lineMat = finish(0xd8d2c2, .85, 0, { transparent: true, opacity: .62 })
  for (const [lx, lz, lw, ld] of [[5.5, -3.5, 18, .12], [5.5, 8.5, 18, .12], [-3.5, 2.5, .12, 12], [14.5, 2.5, .12, 12], [11.5, 2.5, 5.8, .1], [8.6, 2.5, .1, 4.4]]) {
    const l = form(scene, new T.PlaneGeometry(lw, ld), lineMat, lx, .022, lz)
    l.rotation.x = -PI / 2; l.castShadow = false
  }
  // Concrete kerb separating the gravel yard from the paved walkway along the fence
  for (let x = -32; x <= 32; x += 2) {
    slab(scene, concrete, x, .07, -7.4, 1.96, .16, .24)
  }
  const walkway = form(scene, new T.PlaneGeometry(66, 2.6), darkConcrete, 0, .02, -8.6)
  walkway.rotation.x = -PI / 2; walkway.castShadow = false
  // Rainwater drain grate in the yard
  slab(scene, darkIron, -.6, .018, -3.2, .65, .02, .65)
  for (let i = -2; i <= 2; i++) slab(scene, finish(0x101216, .6), -.6 + i * .11, .03, -3.2, .04, .01, .55)

  // ---------- 2. Main Cellblock Building (textured brick + concrete plinth, recessed barred cells, pipes, roof HVAC) ----------
  const block = node(scene, -13, 0, -19.5)
  // Concrete foundation plinth
  slab(block, darkConcrete, 0, .75, 0, 39.4, 1.5, 13.4)
  // Brick main body
  slab(block, brick, 0, 6.2, 0, 39, 9.6, 13)
  // Concrete cornice & parapet coping
  slab(block, concrete, 0, 11.15, 0, 39.5, .45, 13.5)
  slab(block, roofSteel, 0, 11.5, 0, 38.6, .35, 12.6)
  // Concrete pilasters dividing bays cleanly BETWEEN the cell windows
  for (let i = -4; i <= 3; i++) {
    slab(block, concrete, (i + .5) * 4.5, 6.2, 6.56, .46, 9.8, .28)
  }
  // Rooftop HVAC ducts, vents & boiler chimney
  slab(block, roofSteel, -8, 12.4, -1.5, 5.2, 1.6, 3.2)
  slab(block, roofSteel, 7, 12.2, -2, 3.8, 1.2, 2.6)
  const chimney = drum(block, brick, -15.5, 14.2, -3.5, .65, 6.2)
  drum(block, darkIron, -15.5, 17.35, -3.5, .74, .22)
  // Recessed barred cell windows with concrete lintels, sills & warm lit cells
  for (let i = -3; i <= 3; i++) {
    const wx = i * 4.5
    for (const [row, wy] of [[0, 3.4], [1, 7.2]]) {
      // Concrete lintel and sill
      slab(block, concrete, wx, wy + .82, 6.58, 2.35, .24, .34)
      slab(block, concrete, wx, wy - .78, 6.62, 2.25, .16, .38)
      // Recessed window jambs & dark glass (a few cells warmly lit inside)
      slab(block, darkConcrete, wx, wy, 6.46, 1.98, 1.44, .18)
      const isLit = (i === -1 && row === 1) || (i === 2 && row === 0) || (i === -3 && row === 0)
      slab(block, isLit ? lit(0xffcb82, 1.5) : finish(0x161b22, .12, .55), wx, wy, 6.42, 1.72, 1.22, .08)
      // Steel security bars (vertical + horizontal transom)
      for (let b = -3; b <= 3; b++) {
        rod(block, darkIron, .022, [wx + b * .26, wy - .66, 6.56], [wx + b * .26, wy + .66, 6.56])
      }
      rod(block, darkIron, .024, [wx - .9, wy, 6.56], [wx + .9, wy, 6.56])
    }
  }
  // Galvanized rainwater downpipes & exterior wall-pack sodium security floodlights
  for (const dx of [-18.2, -2.25, 15.8]) {
    drum(block, postSteel, dx, 5.6, 6.68, .08, 11.2)
    for (let y = 1.5; y <= 10; y += 2.5) slab(block, darkIron, dx, y, 6.58, .22, .06, .18)
  }
  for (const lx of [-9, 0, 9]) {
    slab(block, darkIron, lx, 9.55, 6.68, .48, .26, .36)
    slab(block, lit(0xffbe68, 3.2), lx, 9.4, 6.72, .38, .07, .24)
    const halo = mist(block, 0xffa84c, lx, 9.3, 6.85, 3.2, 2.4, .52)
    halo.material.blending = T.AdditiveBlending
    light(block, 0xffae52, 16, lx, 8.8, 7.6)
  }

  // ---------- 3. Guard Watchtower (right horizon): lattice steel legs, stairs, catwalk, glass cabin, searchlight ----------
  const wt = node(scene, 14.5, 0, -23.5)
  // Concrete pier footings
  for (const x of [-2.4, 2.4]) for (const z of [-2.4, 2.4]) {
    slab(wt, darkConcrete, x, .35, z, .9, .7, .9)
  }
  // Four tapered steel legs + X-bracing bays
  const legPt = (x, z, k) => [x * mix(2.35, 1.65, k), 11.8 * k, z * mix(2.35, 1.65, k)]
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    rod(wt, darkIron, .14, legPt(x, z, 0), legPt(x, z, 1))
  }
  for (let b = 0; b < 4; b++) {
    const k0 = b / 4, k1 = (b + 1) / 4
    for (const s of [-1, 1]) {
      rod(wt, darkIron, .06, legPt(-1, s, k0), legPt(1, s, k1))
      rod(wt, darkIron, .06, legPt(1, s, k0), legPt(-1, s, k1))
      rod(wt, darkIron, .06, legPt(s, -1, k0), legPt(s, 1, k1))
      rod(wt, darkIron, .06, legPt(s, 1, k0), legPt(s, -1, k1))
      rod(wt, darkIron, .065, legPt(-1, s, k1), legPt(1, s, k1))
      rod(wt, darkIron, .065, legPt(s, -1, k1), legPt(s, 1, k1))
    }
  }
  // Interior zig-zag steel stairs climbing the tower
  for (let f = 0; f < 4; f++) {
    const y0 = f * 2.95, y1 = y0 + 2.95, dir = f % 2 ? 1 : -1
    rod(wt, postSteel, .055, [-dir * 1.1, y0, 0], [dir * 1.1, y1, 0])
    rod(wt, postSteel, .04, [-dir * 1.1, y0 + .9, 0], [dir * 1.1, y1 + .9, 0])
    slab(wt, darkIron, dir * 1.15, y1, 0, .9, .08, 1.4)
  }
  // Observation catwalk + safety railings
  slab(wt, darkConcrete, 0, 11.95, 0, 5.6, .28, 5.6)
  for (const s of [-1, 1]) {
    for (const y of [12.55, 13.05]) {
      rod(wt, postSteel, .035, [-2.75, y, s * 2.75], [2.75, y, s * 2.75])
      rod(wt, postSteel, .035, [s * 2.75, y, -2.75], [s * 2.75, y, 2.75])
    }
    for (let i = -2; i <= 2; i++) {
      rod(wt, postSteel, .035, [i * 1.35, 12.05, s * 2.75], [i * 1.35, 13.08, s * 2.75])
      rod(wt, postSteel, .035, [s * 2.75, 12.05, i * 1.35], [s * 2.75, 13.08, i * 1.35])
    }
  }
  // Guardhouse cabin with window mullions, warm interior glow & overhang roof
  slab(wt, concrete, 0, 12.6, 0, 3.8, 1.25, 3.8)
  slab(wt, lit(0xffcf84, 1.75), 0, 13.75, 0, 3.65, 1.15, 3.65)
  for (const s of [-1, 1]) for (const x of [-1.85, 0, 1.85]) {
    slab(wt, darkIron, x, 13.75, s * 1.86, .12, 1.28, .12)
    slab(wt, darkIron, s * 1.86, 13.75, x, .12, 1.28, .12)
  }
  slab(wt, darkIron, 0, 14.48, 0, 4.7, .24, 4.7)
  form(wt, new T.ConeGeometry(3.55, 1.45, 4).rotateY(PI / 4), roofSteel, 0, 15.32, 0)
  // Radio antenna & red obstruction beacon atop the watchtower
  rod(wt, postSteel, .035, [0, 16, 0], [0, 18.6, 0])
  const towerBeacon = mist(wt, 0xff3622, 0, 18.7, 0, 2.2, 2.2, .9)
  towerBeacon.material.blending = T.AdditiveBlending
  // Searchlight mounted on catwalk rail with soft atmospheric glow (no hard cone edge)
  const searchMount = node(wt, -1.7, 13.15, 2.75)
  drum(searchMount, darkIron, 0, 0, .1, .26, .42, 'z')
  const searchGlow = mist(searchMount, 0xffe8b0, 0, 0, .42, 3.2, 3.2, .85)
  searchGlow.material.blending = T.AdditiveBlending
  const searchBeam = range(4, i => {
    const m = mist(searchMount, 0xffdf9c, 0, 0, 2.2 + i * 2.4, 2.2 + i * 1.4, 2.2 + i * 1.4, .14 - i * .025)
    m.material.blending = T.AdditiveBlending
    return m
  })
  void searchBeam

  // ---------- 4. Perimeter Chain-Link Fence, Security Gatehouse, Razor Wire & Sign ----------
  perimeterFence(scene, -34, 34, -9.2, { meshMat: chainMat, postMat: postSteel, wireMat, concrete, gateX: 9.2 })
  // Secondary inner fence line behind the yard on the far right
  perimeterFence(scene, 14, 36, -18, { meshMat: chainMat, postMat: postSteel, wireMat, concrete })
  // Sliding steel security gate at x = 9.2
  const gate = node(scene, 9.2, 0, -9.2)
  for (const s of [-1, 1]) {
    slab(gate, darkConcrete, s * 2.55, .25, 0, .55, .5, .55)
    slab(gate, darkIron, s * 2.55, 2.25, 0, .24, 4.5, .24)
    // Yellow/black hazard bumper on gate posts
    for (let k = 0; k < 5; k++) slab(gate, k % 2 ? finish(0x181a1e, .6) : finish(0xe2a820, .5), s * 2.55, .7 + k * .22, .14, .26, .18, .04)
  }
  // Sliding mesh gate frame + vertical bars
  slab(gate, darkIron, 0, .22, 0, 4.85, .14, .12)
  slab(gate, darkIron, 0, 3.85, 0, 4.85, .14, .12)
  for (let gx = -2.2; gx <= 2.25; gx += .22) rod(gate, darkIron, .022, [gx, .25, 0], [gx, 3.85, 0])
  // Gatehouse intercom & amber warning strobe
  slab(gate, finish(0x3a404a, .5, .4), -2.95, 1.45, .38, .28, .48, .24)
  slab(gate, lit(0x4aff88, 1.4), -2.95, 1.54, .51, .12, .08, .02)
  const gateLamp = mist(gate, 0xff9428, -2.55, 4.65, 0, 1.6, 1.6, .85)
  gateLamp.material.blending = T.AdditiveBlending

  prisonSign(scene, -1.5, 3.35, -9.02)

  // ---------- 5. Yard Furniture, Basketball Hoop, Flagpole & Foreground Depth Layer ----------
  picnicTable(scene, -4.6, 1.4, .06, wood, postSteel)
  picnicTable(scene, 3.6, .3, -.1, wood, postSteel)
  // Coffee mugs & playing cards on the picnic tables + a basketball on the court
  for (const [mx, mz] of [[-4.85, 1.55], [-4.1, 1.28], [3.4, .48]]) {
    drum(scene, finish(0xe8e2d4, .45), mx, .845, mz, .042, .1)
  }
  for (let c = 0; c < 4; c++) {
    const card = slab(scene, finish(0xf4efe4, .6), -4.52 + (c - 1.5) * .09, .798, 1.38 + (c % 2) * .06, .065, .004, .09)
    card.rotation.y = .3 * c
  }
  const bball = form(scene, new T.SphereGeometry(.125, 16, 12), finish(0xc45622, .62), 6.4, .125, -1.8)
  bball.castShadow = true

  // Steel basketball hoop on the asphalt court
  const hoopNode = node(scene, 13.8, 0, -2.2)
  hoopNode.rotation.y = -PI / 2 - .25
  drum(hoopNode, darkConcrete, 0, .18, 0, .32, .36)
  drum(hoopNode, postSteel, 0, 1.85, 0, .09, 3.7)
  rod(hoopNode, postSteel, .07, [0, 3.55, 0], [0, 3.35, .85])
  slab(hoopNode, finish(0xd8d2c6, .55), 0, 3.45, .92, 1.55, 1.02, .06)
  slab(hoopNode, finish(0xb83226, .6), 0, 3.32, .96, .58, .44, .01)
  slab(hoopNode, finish(0xd8d2c6, .55), 0, 3.32, .968, .46, .34, .01)
  hoop(hoopNode, finish(0xc43c20, .4, .5), 0, 3.06, 1.24, .24, .018, 'y')
  // Chain net hanging from rim
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * PI * 2
    rod(hoopNode, wireMat, .006, [cos(a) * .23, 3.05, 1.24 + sin(a) * .23], [cos(a + .3) * .14, 2.62, 1.24 + sin(a + .3) * .14])
  }

  // Metal yard waste bin & concrete bollards
  drum(scene, finish(0x2f3b34, .62, .35), -.4, .48, -6.2, .28, .96)
  drum(scene, darkIron, -.4, .98, -6.2, .3, .07)
  for (const bx of [6.4, 12.1]) {
    drum(scene, concrete, bx, .48, -7.2, .16, .96)
    drum(scene, finish(0xe4a820, .5), bx, .76, -7.2, .168, .12)
  }

  // Foreground depth elements near the camera (left fence corner post + concrete kerb + weathered yard bench corner)
  const fgPost = node(scene, -11.4, 0, 7.6)
  drum(fgPost, darkConcrete, 0, .14, 0, .18, .28)
  drum(fgPost, postSteel, 0, 2.1, 0, .065, 4.2)
  rod(fgPost, postSteel, .035, [0, 2.1, 0], [-2.5, .2, 1.6])
  picnicTable(scene, -10.8, 6.2, .32, wood, postSteel)

  // Weed tufts along the fence base, kerbs & building edge
  weedTufts(scene, [
    [-16, 0, -9.1, 14, .9], [-11, 0, -9.1, 16, .8], [-6, 0, -9.1, 12, .7],
    [1, 0, -9.1, 14, .8], [5.5, 0, -9.1, 12, .7], [13.5, 0, -9.1, 15, .9],
    [-9.5, 0, 5.8, 12, .9], [14.2, 0, -2.2, 12, .6], [-1.2, 0, -7.4, 10, .6],
  ])

  // ---------- 6. People (real articulated figures with sculpted faces, hands, clothes with folds) ----------
  const inmates = [
    { id: 1, x: -5.1, z: 2.28, ry: PI + .08, sit: true, shirt: 0xd66424, cap: 0x26282e },
    { id: 2, x: -3.9, z: 2.22, ry: PI - .16, sit: true, shirt: 0xc9581e, cap: 0x2c3038 },
    { id: 0, x: -4.5, z: .54, ry: .12, sit: true, shirt: 0xdc6c28, cap: 0x363a42 },
    { id: 4, x: 3.1, z: 1.18, ry: PI + .12, sit: true, shirt: 0xd26022, cap: 0x282c34 },
    { id: 3, x: 4.3, z: -.54, ry: -.22, sit: true, shirt: 0xc4561c, cap: 0x32363e },
    // Standing inmate casually walking/chatting near the right side of the court
    { id: 5, x: 7.4, z: -1.6, ry: -1.1, sit: false, shirt: 0xd86624, cap: 0x2a2e36 },
  ].map(cfg => {
    const p = player(scene, cfg.id, 'summer', { glasses: cfg.id === 0 })
    dressActor(p, { shirt: cfg.shirt, pants: 0x353942, cap: cfg.cap })
    return { p, cfg }
  })

  // Two prison guards: one patrolling along the fence walkway, one standing watch near the security gate
  const feet = [[-.105, 0, 0], [.105, 0, 0]]
  const guardPatrol = player(scene, 0, 'suit', { glasses: false })
  dressActor(guardPatrol, { shirt: 0x1d283b, pants: 0x182030, cap: 0x1a2232, badge: true })
  const guardGate = player(scene, 3, 'suit', { glasses: false })
  dressActor(guardGate, { shirt: 0x1d283b, pants: 0x182030, cap: 0x1a2232, badge: true })

  // ---------- 7. Background Forest to Horizon + Living Motion (Flag, Birds, Boiler Steam) ----------
  const fir = spruceGeometry(4)
  instances(scene, fir, conifer, 220, o => {
    const x = random() * 210 - 105
    const z = -34 - random() * 75
    o.position.set(x, -.3, z)
    o.scale.setScalar(8 + random() * 14)
    o.rotation.y = random() * 6.28
    return new T.Color(.72 + random() * .35, .76 + random() * .35, .68 + random() * .25)
  })
  for (let i = -9; i <= 9; i++) {
    birch(scene, i * 11 + (random() - .5) * 4, -31 - random() * 14, 9 + random() * 4)
  }
  // Distant utility poles on the far ridge
  for (let px = -55; px <= 65; px += 22) {
    drum(scene, wood, px, 4.8, -32, .11, 9.6)
    slab(scene, wood, px, 9.1, -32, 1.8, .12, .12)
  }

  const waveFlag = flagPole(scene, { x: 12.2, y: 0, z: -13.5, h: 10.5, w: 2.34, fh: 1.43, gusts: true })
  const updateBirds = flock(scene, { count: 9, center: [4, 21, -42], spread: [34, 5, 18], color: 0x26242a, scale: .55, speed: 1.1 })
  // Boiler chimney steam rising in the golden evening air
  const steam = range(18, () => mist(scene, 0xffe4c4, -28.5, 17.6, -23, 2.2, 2.2, .32))

  // Keep chimney reference used cleanly
  void chimney

  return (cam, _id, u, t) => {
    cinema.update(cam, t)
    waveFlag(t)
    updateBirds(t)
    // Slowly sweeping watchtower searchlight & blinking aviation beacon
    searchMount.rotation.y = -.35 + .45 * sin(t * .7)
    searchMount.rotation.x = .32
    towerBeacon.material.opacity = .25 + .75 * Math.max(0, sin(t * 5.2)) ** 4
    gateLamp.material.opacity = .35 + .65 * Math.max(0, sin(t * 4.2 + 1)) ** 3

    // Steam drifting gently from cellblock boiler stack
    steam.forEach((m, i) => {
      const f = ((i / 18) + t * .22) % 1
      m.position.set(-28.5 + f * 6.5 + sin(t + i) * .4, 17.5 + f * 7.5, -23 - f * 2.2)
      m.scale.setScalar(1.2 + f * 4.2)
      m.material.opacity = .26 * sin(f * PI)
    })

    // Pose seated & standing inmates with natural conversation, breathing and arm rests
    inmates.forEach(({ p, cfg }, i) => {
      if (cfg.sit) {
        const gesture = .04 * sin(t * 1.9 + i * 2.1)
        p.pose(t, {
          at: [cfg.x, .56, cfg.z],
          turn: cfg.ry,
          sit: true,
          lean: .16 + .03 * sin(t * 1.2 + i),
          yaw: .22 * sin(t * 1.3 + i * 1.7),
          pitch: -.05 + .04 * cos(t * 1.1 + i),
          hands: [
            [-.2, .22 + gesture, .42],
            [.22, .22 - gesture * .6, .4],
          ],
          feet: [[-.15, -.52, .38], [.15, -.52, .38]],
        })
      } else {
        p.pose(t, {
          at: [cfg.x, .95, cfg.z],
          turn: cfg.ry,
          yaw: -.15 + .22 * sin(t * 1.1),
          hands: [[-.22, .05, .14], [.22, .05, .14]],
        })
      }
    })

    // Moonwalk left while facing right. The flat shoe slides back under
    // the body while the other pivots on its planted toe for one beat.
    const steps = 5 * u + .25, length = .56, hip = .957
    const ankle = .091, toe = .176 // Sole depth and toe reach in tailor.js.
    for (let i = 0; i < 2; i++) {
      const phase = (steps + i) % 2, support = phase < 1
      const lift = support ? .86 * sin(PI * phase) ** 2 : 0
      const foot = feet[i]
      foot[1] = .02 - hip + ankle * cos(lift) + toe * sin(lift)
      foot[2] = length * (.5 - Math.abs(phase - 1)) + ankle * sin(lift) + toe * (1 - cos(lift))
      guardPatrol.legs[i].end.rotation.x = lift
    }
    guardPatrol.pose(t, {
      at: [-.2 - length * steps, hip, -8.3],
      feet,
      turn: PI / 2,
      stride: .38 * cos(PI * steps),
      twist: .075 * cos(PI * steps),
      sway: .055 * sin(PI * steps),
      lean: .13,
      pitch: .12,
      yaw: .18 + .12 * sin(t * 1.5),
    })
    guardGate.pose(t, {
      at: [6.8, .96, -7.8],
      turn: .45,
      yaw: -.25 + .18 * sin(t * 1.2),
      hands: [[-.24, -.1, .08], [.16, .24, .22]],
    })

    // Keep original camera move idea: golden-hour dolly across the yard framing inmates, KERVO FÄNGELSE sign, cellblock & watchtower
    shot(cam, [mix(-8.4, 3.8, u), mix(2.15, 3.35, u), mix(8.9, 10.2, u)], [mix(-1.8, 1.2, u), mix(2.05, 3.15, u), -8.2], 43)
  }
}
