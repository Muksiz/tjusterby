// Supporting sets for the film Under raffinaderiet: control-building corridor & coffee trolley, lift button panel,
// descending shaft, 1966 service gallery with iron door "8", 1963 underwater FARLED launch reverse angle,
// candlelit debt blackboard, and night quay overhead with Eagle S.
// Tanker hull built via arkivet-lib/oilship.js (adapted with EAGLE S signs); water shader from arkivet-lib/voyage.js.
import * as T from 'three'
import { random } from '../arkivet-lib/print.js'
import { group, box, cyl, bar, lanterns, steel, dark, white, yellow } from '../arkivet-lib/model.js'
import { fabricate, sign } from '../arkivet-lib/fabrication.js'
import { buildShip } from '../arkivet-lib/oilship.js'
import { sea } from '../arkivet-lib/voyage.js'
import { robeMesh, committeeMember } from './cult.js'

const { sin, cos, PI, min, max } = Math

function canvasTex(w, h, draw) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
  const ctx = c.getContext('2d')
  draw(ctx, w, h)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return { tex, ctx, canvas: c }
}

// Brown-and-cream striped sounding line material (Film 1 callback)
function soundingLineMat() {
  const { tex } = canvasTex(64, 256, (g, w, h) => {
    for (let y = 0; y < h; y += 32) {
      g.fillStyle = (y / 32) % 2 === 0 ? '#5c3820' : '#efe2c2'
      g.fillRect(0, y, w, 32)
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(1, 24)
  return new T.MeshStandardMaterial({ map: tex, roughness: 0.85 })
}

// ---------- Beat 1a: Night Control-Building Corridor + Robed Hi-Vis Figure & Coffee Trolley ----------
export function buildCorridor(stage) {
  const g = stage()
  const floorTex = canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#9aa09a'
    c.fillRect(0, 0, w, h)
    const rnd = random(101)
    for (let i = 0; i < 1200; i++) {
      c.fillStyle = ['#7b807a', '#b6bcb4', '#5b5e5a', '#c9c4b4'][i % 4]
      c.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 4, 2 + rnd() * 4)
    }
  }).tex
  floorTex.wrapS = floorTex.wrapT = T.RepeatWrapping
  floorTex.repeat.set(2, 10)

  const floorMat = new T.MeshStandardMaterial({ map: floorTex, roughness: 0.36, metalness: 0.08 })
  const wallTopMat = new T.MeshStandardMaterial({ color: 0xd9d4c4, roughness: 0.85 })
  const wallBotMat = new T.MeshStandardMaterial({ color: 0x768978, roughness: 0.78 })
  const ceilMat = new T.MeshStandardMaterial({ color: 0xbfc3be, roughness: 0.9 })
  const steelMat = new T.MeshStandardMaterial({ color: 0xaab4bc, roughness: 0.28, metalness: 0.82 })
  const chromeMat = new T.MeshStandardMaterial({ color: 0xd4dce2, roughness: 0.2, metalness: 0.9 })
  const tubeMat = new T.MeshBasicMaterial({ color: 0xf4fbff })

  // Corridor shell: width 3.2 m, height 2.9 m, length 22 m (z = +6 to -16)
  const fl = new T.Mesh(new T.PlaneGeometry(3.2, 22), floorMat)
  fl.rotation.x = -PI / 2
  fl.position.z = -5
  g.add(fl)
  const ceil = new T.Mesh(new T.PlaneGeometry(3.2, 22), ceilMat)
  ceil.rotation.x = PI / 2
  ceil.position.set(0, 2.9, -5)
  g.add(ceil)
  for (const s of [-1, 1]) {
    const wTop = new T.Mesh(new T.PlaneGeometry(22, 1.75), wallTopMat)
    wTop.position.set(s * 1.6, 2.025, -5)
    wTop.rotation.y = -s * (PI / 2)
    g.add(wTop)
    const wBot = new T.Mesh(new T.PlaneGeometry(22, 1.15), wallBotMat)
    wBot.position.set(s * 1.6, 0.575, -5)
    wBot.rotation.y = -s * (PI / 2)
    g.add(wBot)
    // Office doors along the corridor
    for (const dz of [-1.5, -6.5, -11.5]) {
      const door = new T.Mesh(new T.BoxGeometry(0.06, 2.15, 0.96), new T.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.75 }))
      door.position.set(s * 1.58, 1.075, dz)
      g.add(door)
    }
  }
  // End wall with brushed steel lift doors (z = -15.8)
  const endWall = new T.Mesh(new T.PlaneGeometry(3.2, 2.9), wallTopMat)
  endWall.position.set(0, 1.45, -15.8)
  g.add(endWall)
  const liftFrame = new T.Mesh(new T.BoxGeometry(1.65, 2.28, 0.14), new T.MeshStandardMaterial({ color: 0x353b42, roughness: 0.5, metalness: 0.5 }))
  liftFrame.position.set(0, 1.14, -15.72)
  g.add(liftFrame)
  for (const s of [-1, 1]) {
    const ld = new T.Mesh(new T.BoxGeometry(0.7, 2.16, 0.06), steelMat)
    ld.position.set(s * 0.36, 1.08, -15.65)
    g.add(ld)
  }
  sign(g, 'HISS', 0, 2.48, -15.66, 0.72, 0.22, 0, '#15458f', '#fff8e4')

  // Fluorescent ceiling fixtures
  for (const lz of [1, -4, -9, -14]) {
    const fix = new T.Mesh(new T.BoxGeometry(0.24, 0.08, 1.35), tubeMat)
    fix.position.set(0, 2.86, lz)
    g.add(fix)
    const pt = new T.PointLight(0xdff2ff, 12, 11, 1.5)
    pt.position.set(0, 2.65, lz)
    g.add(pt)
  }

  // Robed cultist in bright hi-vis vest pushing chrome coffee trolley
  const mover = new T.Group()
  const figure = robeMesh({ leader: false, hiVis: true, buckle: false })
  figure.rotation.y = PI // facing -z toward the lift
  figure.position.set(0, 0, 0.58)
  mover.add(figure)

  // Chrome coffee trolley
  const trolley = new T.Group()
  trolley.position.set(0, 0, -0.25)
  for (const sx of [-0.36, 0.36]) {
    for (const sz of [-0.26, 0.26]) {
      const leg = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.88, 8), chromeMat)
      leg.position.set(sx, 0.48, sz)
      trolley.add(leg)
      const wheel = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.024, 12), new T.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.7 }))
      wheel.rotation.z = PI / 2
      wheel.position.set(sx, 0.045, sz)
      trolley.add(wheel)
    }
  }
  // Push handle & 2 chrome shelves
  const handle = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.74, 8), chromeMat)
  handle.rotation.z = PI / 2
  handle.position.set(0, 0.94, 0.28)
  trolley.add(handle)
  for (const sy of [0.28, 0.82]) {
    const shelf = new T.Mesh(new T.BoxGeometry(0.76, 0.025, 0.56), chromeMat)
    shelf.position.y = sy
    trolley.add(shelf)
  }
  // Thermos, mugs, and plate of cakes on top shelf
  const thermos = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 0.3, 14), steelMat)
  thermos.position.set(-0.2, 0.98, -0.05)
  trolley.add(thermos)
  const cap = new T.Mesh(new T.CylinderGeometry(0.052, 0.056, 0.06, 14), new T.MeshStandardMaterial({ color: 0xba3826 }))
  cap.position.set(-0.2, 1.15, -0.05)
  trolley.add(cap)
  const mugMat = new T.MeshStandardMaterial({ color: 0xf0ece0, roughness: 0.35 })
  for (let m = 0; m < 4; m++) {
    const mug = new T.Mesh(new T.CylinderGeometry(0.036, 0.034, 0.088, 12), mugMat)
    mug.position.set(0.02 + (m % 2) * 0.11, 0.875, -0.1 + Math.floor(m / 2) * 0.14)
    trolley.add(mug)
  }
  const plate = new T.Mesh(new T.CylinderGeometry(0.14, 0.11, 0.018, 18), mugMat)
  plate.position.set(0.24, 0.84, 0.02)
  trolley.add(plate)
  const cake = new T.Mesh(new T.CylinderGeometry(0.085, 0.09, 0.065, 16), new T.MeshStandardMaterial({ color: 0x8cc770, roughness: 0.55 }))
  cake.position.set(0.24, 0.88, 0.02)
  trolley.add(cake)
  mover.add(trolley)
  g.add(mover)

  return {
    group: g,
    update(p, t) {
      mover.position.z = -1.8 - p * 6.5
      // Subtle squeaky trolley wobble & walking sway
      trolley.rotation.z = sin(t * 11) * 0.012
      figure.rotation.z = sin(t * 5.2) * 0.018
    },
  }
}

// ---------- Beat 1b: Brushed-Steel Lift Button Panel ----------
export function buildButtons(stage) {
  const g = stage()
  const panelMat = new T.MeshStandardMaterial({ color: 0x9aa4ac, roughness: 0.32, metalness: 0.78 })
  const wallMat = new T.MeshStandardMaterial({ color: 0x5c646a, roughness: 0.65, metalness: 0.35 })
  const bgWall = new T.Mesh(new T.BoxGeometry(2.4, 2.4, 0.1), wallMat)
  bgWall.position.z = -0.08
  g.add(bgWall)

  // Tall brushed-steel button plate with crisp labels
  const plate = new T.Mesh(new T.BoxGeometry(0.38, 1.38, 0.024), panelMat)
  g.add(plate)

  const labels = ['2', '1', 'BV', 'K', 'K2', 'K3', 'K4', 'K5', 'K6', 'K7', '8']
  const tapeMat = new T.MeshStandardMaterial({ color: 0xd9cfa8, roughness: 0.88 })
  const redTapeMat = new T.MeshStandardMaterial({ color: 0xb93226, roughness: 0.75 })
  const btnMetal = new T.MeshStandardMaterial({ color: 0xd0d6dc, roughness: 0.25, metalness: 0.85 })
  const lowestGlow = new T.MeshStandardMaterial({
    color: 0xffc864,
    emissive: 0xff9a24,
    emissiveIntensity: 0.1,
    roughness: 0.3,
  })

  let lowestBtn = null
  labels.forEach((lbl, i) => {
    const y = 0.56 - i * 0.108
    const handAdded = i >= 4
    // Hand-added buttons look slightly crooked and taped on!
    const tilt = handAdded ? ((i % 2 ? 1 : -1) * 0.035) : 0
    const row = new T.Group()
    row.position.set(0, y, 0.016)
    row.rotation.z = tilt
    const bezel = new T.Mesh(new T.CylinderGeometry(0.027, 0.029, 0.014, 18), handAdded ? new T.MeshStandardMaterial({ color: 0x45494e, roughness: 0.6 }) : btnMetal)
    bezel.rotation.x = PI / 2
    bezel.position.x = -0.055
    row.add(bezel)
    const cap = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.016, 16), i === labels.length - 1 ? lowestGlow : new T.MeshStandardMaterial({ color: 0x26292e, roughness: 0.4 }))
    cap.rotation.x = PI / 2
    cap.position.set(-0.055, 0, 0.004)
    row.add(cap)
    if (i === labels.length - 1) lowestBtn = cap

    // Label next to button (clean factory plate for top 4, taped handwritten strips for lower 7)
    if (handAdded) {
      const strip = new T.Mesh(new T.BoxGeometry(0.145, 0.052, 0.004), i === labels.length - 1 ? redTapeMat : tapeMat)
      strip.position.set(0.055, 0, 0.002)
      row.add(strip)
    }
    const { tex } = canvasTex(128, 64, (c, w, h) => {
      c.fillStyle = handAdded ? (i === labels.length - 1 ? '#b93226' : '#d9cfa8') : '#8d979f'
      c.fillRect(0, 0, w, h)
      c.fillStyle = i === labels.length - 1 ? '#fff7e6' : '#181a1f'
      c.font = handAdded ? 'italic 700 40px Georgia, serif' : '700 38px Rubik, sans-serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(lbl, w / 2, h / 2 + 2)
    })
    const lblMesh = new T.Mesh(new T.PlaneGeometry(0.13, 0.048), new T.MeshStandardMaterial({ map: tex, roughness: 0.72 }))
    lblMesh.position.set(0.055, 0, 0.005)
    row.add(lblMesh)
    g.add(row)
  })

  // Robed sleeve + dark gloved finger reaching in to press the lowest button ("8")
  const hand = new T.Group()
  const sleeve = new T.Mesh(
    new T.CylinderGeometry(0.055, 0.085, 0.42, 14),
    new T.MeshStandardMaterial({ color: 0x1d1f23, roughness: 0.88 }),
  )
  sleeve.rotation.z = PI / 2
  sleeve.position.set(0.24, 0, 0)
  hand.add(sleeve)
  const hem = new T.Mesh(
    new T.CylinderGeometry(0.057, 0.059, 0.025, 14),
    new T.MeshStandardMaterial({ color: 0x1e5838, roughness: 0.85 }),
  )
  hem.rotation.z = PI / 2
  hem.position.set(0.04, 0, 0)
  hand.add(hem)
  const finger = new T.Mesh(
    new T.CapsuleGeometry(0.011, 0.065, 6, 10),
    new T.MeshStandardMaterial({ color: 0xd4a484, roughness: 0.72 }),
  )
  finger.rotation.z = PI / 2
  finger.position.set(-0.015, 0, 0)
  hand.add(finger)
  g.add(hand)

  const key = new T.PointLight(0xeef6ff, 10, 4, 1.4)
  key.position.set(0.35, 0.4, 0.85)
  g.add(key)
  const amber = new T.PointLight(0xff9c30, 0, 1.5, 1.5)
  amber.position.set(-0.055, -0.52, 0.14)
  g.add(amber)

  return {
    group: g,
    update(p) {
      const press = max(0, min(1, (p - 0.56) / 0.16))
      const lit = p > 0.68 ? 1 : 0
      hand.position.set(0.18 - press * 0.14, -0.52, 0.18 - press * 0.135)
      if (lowestBtn) lowestBtn.position.z = 0.004 - press * 0.006
      lowestGlow.emissiveIntensity = lit ? 2.6 : 0.08
      amber.intensity = lit ? 4.5 : 0
    },
  }
}

// ---------- Beat 1c: Descending Lift Shaft (Pipes -> Granite -> Roots -> Sounding Line) ----------
export function buildShaft(stage) {
  const g = stage()
  const rnd = random(303)
  const concMat = new T.MeshStandardMaterial({ color: 0x45484a, roughness: 0.92 })
  const graniteMat = new T.MeshStandardMaterial({ color: 0x2c3035, roughness: 0.84, metalness: 0.08 })
  const rootMat = new T.MeshStandardMaterial({ color: 0x4d3522, roughness: 0.92 })
  const pipeMat = new T.MeshStandardMaterial({ color: 0x62707a, roughness: 0.45, metalness: 0.6 })
  const rustMat = new T.MeshStandardMaterial({ color: 0x7a4228, roughness: 0.72, metalness: 0.35 })

  // Shaft walls: concrete at top (y = 2..-11), rough granite below (-11..-38)
  const upperTube = new T.Mesh(new T.CylinderGeometry(2.6, 2.6, 14, 12, 1, true), concMat)
  upperTube.material = concMat.clone()
  upperTube.material.side = T.BackSide
  upperTube.position.y = -4.5
  g.add(upperTube)

  // Vertical steel rails & industrial pipes
  for (const sx of [-1.9, 1.9]) {
    const rail = new T.Mesh(new T.BoxGeometry(0.12, 42, 0.16), pipeMat)
    rail.position.set(sx, -19, -0.2)
    g.add(rail)
  }
  for (let i = 0; i < 6; i++) {
    const ang = -PI * 0.85 + (i / 5) * PI * 0.7
    const r = 2.22
    const p = new T.Mesh(new T.CylinderGeometry(0.09 + (i % 2) * 0.04, 0.09 + (i % 2) * 0.04, 16, 8), i % 3 === 0 ? rustMat : pipeMat)
    p.position.set(sin(ang) * r, -6, cos(ang) * r)
    g.add(p)
  }

  // Faceted granite rock blocks lining y = -10..-38
  for (let i = 0; i < 95; i++) {
    const a = rnd() * PI * 2
    const y = -10 - rnd() * 28
    const r = 2.15 + rnd() * 0.65
    const rock = new T.Mesh(new T.DodecahedronGeometry(0.65 + rnd() * 0.65, 0), graniteMat)
    rock.position.set(sin(a) * r, y, cos(a) * r)
    rock.rotation.set(rnd() * PI, rnd() * PI, rnd() * PI)
    rock.scale.set(1.2, 0.85 + rnd() * 0.7, 1.1)
    g.add(rock)
  }

  // Tangled tree roots pushing out of granite between y = -18 and -26
  for (let i = 0; i < 18; i++) {
    const y0 = -18.5 - rnd() * 7.2
    const a = -PI * 0.7 + rnd() * PI * 1.4
    const pts = [
      new T.Vector3(sin(a) * 2.4, y0, -cos(a) * 2.4),
      new T.Vector3(sin(a) * 1.6, y0 - 0.5, -cos(a) * 1.6),
      new T.Vector3(sin(a) * 1.15 + (rnd() - 0.5) * 0.4, y0 - 1.3, -cos(a) * 1.15),
      new T.Vector3(sin(a) * 1.35, y0 - 2.2, -cos(a) * 1.35),
    ]
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 10, 0.055 + rnd() * 0.04, 6, false), rootMat))
  }

  // Film 1's brown-and-cream striped sounding line hanging straight down beneath dry land!
  const lineMesh = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 22, 10), soundingLineMat())
  lineMesh.position.set(0.12, -29, -1.25)
  g.add(lineMesh)

  // Moving lift cage light + deep warm golden glow far below
  const cageLight = new T.PointLight(0xffcf84, 34, 15, 1.35)
  g.add(cageLight)
  const shaftFill = new T.PointLight(0x526e82, 12, 16, 1.4)
  g.add(shaftFill)
  const abyssGlow = new T.PointLight(0xffa030, 56, 24, 1.2)
  abyssGlow.position.set(0, -37.5, -1.0)
  g.add(abyssGlow)
  const glowFloor = new T.Mesh(new T.CircleGeometry(3.2, 20), new T.MeshBasicMaterial({ color: 0xffb14a }))
  glowFloor.rotation.x = -PI / 2
  glowFloor.position.y = -38.5
  g.add(glowFloor)

  return {
    group: g,
    update(p) {
      const y = -2.0 - p * 27.5
      cageLight.position.set(0, y + 0.6, 0.4)
      shaftFill.position.set(0, y - 3.5, 0.6)
      return y
    },
  }
}

// ---------- Beat 2a & 2c: 1966 Concrete Service Gallery with Iron Door "8" ----------
export function buildGallery(stage) {
  const g = stage()
  const concMat = new T.MeshStandardMaterial({ color: 0x5c5f5a, roughness: 0.92 })
  const floorMat = new T.MeshStandardMaterial({ color: 0x434644, roughness: 0.72 })
  const ironMat = new T.MeshStandardMaterial({ color: 0x2d3236, roughness: 0.56, metalness: 0.62 })
  const stepMat = new T.MeshStandardMaterial({ color: 0x56544e, roughness: 0.85 })

  // Concrete tunnel (width 4.8 m, height 3.2 m, z = +4 to -8)
  const fl = new T.Mesh(new T.PlaneGeometry(4.8, 13), floorMat)
  fl.rotation.x = -PI / 2
  fl.position.z = -2
  g.add(fl)
  const ceil = new T.Mesh(new T.PlaneGeometry(4.8, 13), concMat)
  ceil.rotation.x = PI / 2
  ceil.position.set(0, 3.2, -2)
  g.add(ceil)
  for (const s of [-1, 1]) {
    const wall = new T.Mesh(new T.PlaneGeometry(13, 3.2), concMat)
    wall.position.set(s * 2.4, 1.6, -2)
    wall.rotation.y = -s * (PI / 2)
    g.add(wall)
  }
  // Concrete ceiling ribs
  for (const rz of [1.5, -1.5, -4.5, -7.2]) {
    const beam = new T.Mesh(new T.BoxGeometry(4.8, 0.28, 0.34), concMat)
    beam.position.set(0, 3.06, rz)
    g.add(beam)
  }
  // End concrete bulkhead wall with doorway opening (width 1.4, height 2.35)
  for (const [bx, by, bw, bh] of [
    [-1.55, 1.6, 1.7, 3.2],
    [1.55, 1.6, 1.7, 3.2],
    [0, 2.78, 1.4, 0.85],
  ]) {
    const w = new T.Mesh(new T.BoxGeometry(bw, bh, 0.36), concMat)
    w.position.set(bx, by, -7.6)
    g.add(w)
  }

  // Heavy riveted iron door pivoted on left hinge (x = -0.7, z = -7.45)
  const doorPivot = new T.Group()
  doorPivot.position.set(-0.7, 0, -7.45)
  const doorSlab = new T.Mesh(new T.BoxGeometry(1.38, 2.3, 0.1), ironMat)
  doorSlab.position.set(0.69, 1.18, 0) // 3 cm gap at bottom for the sounding line!
  doorPivot.add(doorSlab)
  // Rivets & iron handle
  for (const ry of [0.25, 1.18, 2.1]) {
    const strap = new T.Mesh(new T.BoxGeometry(1.34, 0.08, 0.12), new T.MeshStandardMaterial({ color: 0x202428, roughness: 0.5, metalness: 0.7 }))
    strap.position.set(0.69, ry, 0)
    doorPivot.add(strap)
  }
  const handle = new T.Mesh(new T.BoxGeometry(0.18, 0.04, 0.08), new T.MeshStandardMaterial({ color: 0x8f969c, metalness: 0.8, roughness: 0.3 }))
  handle.position.set(1.18, 1.05, 0.07)
  doorPivot.add(handle)
  // Screwed-on red "8" enamel plate
  const { tex: eightTex } = canvasTex(256, 320, (c, w, h) => {
    c.fillStyle = '#b92b22'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#efe6d0'
    c.lineWidth = 10
    c.strokeRect(14, 14, w - 28, h - 28)
    c.fillStyle = '#fff8e8'
    c.font = '700 210px Rubik, sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('8', w / 2, h / 2 + 12)
    // 4 screw heads
    c.fillStyle = '#c8cfd6'
    for (const sx of [32, w - 32]) for (const sy of [32, h - 32]) {
      c.beginPath()
      c.arc(sx, sy, 8, 0, PI * 2)
      c.fill()
    }
  })
  const plate8 = new T.Mesh(new T.PlaneGeometry(0.32, 0.4), new T.MeshStandardMaterial({ map: eightTex, roughness: 0.38 }))
  plate8.position.set(0.69, 1.66, 0.062)
  doorPivot.add(plate8)
  g.add(doorPivot)

  // Beyond the iron door: descending stone steps bathed in warm golden light
  const beyond = new T.Group()
  beyond.position.set(0, 0, -7.8)
  for (let s = 0; s < 8; s++) {
    const step = new T.Mesh(new T.BoxGeometry(1.7, 0.24, 0.42), stepMat)
    step.position.set(0, -0.12 - s * 0.22, -0.3 - s * 0.36)
    beyond.add(step)
  }
  const goldBack = new T.Mesh(new T.PlaneGeometry(3.2, 4.0), new T.MeshBasicMaterial({ color: 0xffb94a }))
  goldBack.position.set(0, 0.6, -4.2)
  beyond.add(goldBack)
  g.add(beyond)

  // Striped sounding line threading under the door gap across the concrete floor
  const line = new T.Mesh(new T.CylinderGeometry(0.016, 0.016, 4.2, 8), soundingLineMat())
  line.rotation.x = PI / 2
  line.position.set(0.22, 0.018, -6.2)
  g.add(line)

  // 8 faceless 1966 committee members (seen from behind/side)
  const members = []
  const spots = [
    [0.24, -4.55, PI], // puller nearest the door & line
    [-0.72, -4.9, PI - 0.22],
    [1.05, -4.95, PI + 0.25],
    [-1.35, -3.9, PI - 0.32],
    [0.85, -3.7, PI + 0.18],
    [-0.35, -3.5, PI - 0.08],
    [-1.1, -2.9, PI - 0.2],
    [1.25, -3.1, PI + 0.28],
  ]
  spots.forEach(([x, z, yaw], i) => {
    const m = committeeMember(i)
    m.position.set(x, 0, z)
    m.rotation.y = yaw
    g.add(m)
    members.push({ m, baseYaw: yaw })
  })

  // Overhead cool industrial gallery light + warm golden doorway spill light
  const overhead = new T.PointLight(0xcfe0ec, 14, 14, 1.4)
  overhead.position.set(0, 2.8, -3.8)
  g.add(overhead)
  const goldSpill = new T.PointLight(0xffa438, 2, 16, 1.35)
  goldSpill.position.set(0, 1.5, -8.3)
  g.add(goldSpill)

  return {
    group: g,
    update({ pull = 0, doorOpen = 0, look = 0 }) {
      doorPivot.rotation.y = -doorOpen * 1.48 // swings inward into the golden stairway
      goldSpill.intensity = 2 + doorOpen * 44
      // Puller leans forward & tugs line
      const puller = members[0].m
      puller.rotation.x = pull * 0.28
      puller.userData.arms[1].rotation.x = -0.8 - pull * 0.45
      line.position.z = -6.2 + pull * 0.26
      // After "Oleum nostrum.", members turn their heads slightly toward each other
      members.forEach(({ m }, i) => {
        if (i > 0) m.userData.head.rotation.y = look * (i % 2 === 0 ? 0.45 : -0.45)
      })
    },
  }
}

// ---------- Beat 2b: 1963 Underwater Reverse Angle below FARLED Survey Launch ----------
export function buildLaunch(stage) {
  const g = stage()
  const uniforms = { uTime: { value: 0 } }

  // Underwater backdrop dome (murky Baltic teal-blue, bright caustic sky overhead)
  const waterDome = new T.Mesh(
    new T.SphereGeometry(90, 24, 16),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform float uTime;
        varying vec3 vD;
        void main() {
          float up = max(vD.y, 0.0);
          vec3 deep = vec3(0.012, 0.055, 0.075);
          vec3 mid = vec3(0.04, 0.19, 0.23);
          vec3 surf = vec3(0.32, 0.64, 0.68);
          float ripple = sin(vD.x * 18.0 + uTime * 2.2) * cos(vD.z * 16.0 - uTime * 1.8) * 0.08;
          vec3 col = mix(deep, mid, smoothstep(-0.2, 0.35, vD.y));
          col = mix(col, surf, smoothstep(0.32, 0.88, up + ripple));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  )
  g.add(waterDome)

  // Shimmering water surface plane overhead (y = 0)
  const surfMat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 24.0;
        float w = sin(p.x + uTime * 2.4) * sin(p.y * 1.1 - uTime * 1.9);
        float glint = smoothstep(0.35, 0.95, w * 0.5 + 0.5);
        gl_FragColor = vec4(vec3(0.45, 0.85, 0.88) * (0.35 + glint * 0.75), 0.42);
      }
    `,
  })
  const surface = new T.Mesh(new T.PlaneGeometry(50, 50), surfMat)
  surface.rotation.x = PI / 2
  surface.position.y = 0.05
  g.add(surface)

  // FARLED survey launch hull seen from underwater (keel, dark blue hull, orange boot stripe, rudder & bronze prop)
  const boat = new T.Group()
  boat.position.set(0, 0.15, 0)
  const hullBlue = new T.MeshStandardMaterial({ color: 0x1b478a, roughness: 0.45 })
  const orangeMat = new T.MeshStandardMaterial({ color: 0xe0762c, roughness: 0.45 })
  const keelMat = new T.MeshStandardMaterial({ color: 0x6b221a, roughness: 0.58 })
  const bronzeMat = new T.MeshStandardMaterial({ color: 0xc2923c, roughness: 0.3, metalness: 0.85 })

  const lowerHull = new T.Mesh(new T.BoxGeometry(9.2, 1.05, 3.1), keelMat)
  lowerHull.position.y = -0.45
  boat.add(lowerHull)
  const bow = new T.Mesh(new T.ConeGeometry(1.55, 2.8, 4), keelMat)
  bow.rotation.z = -PI / 2
  bow.rotation.x = PI / 4
  bow.scale.set(1, 0.55, 1)
  bow.position.set(5.9, -0.4, 0)
  boat.add(bow)
  const upperHull = new T.Mesh(new T.BoxGeometry(9.6, 0.72, 3.25), hullBlue)
  upperHull.position.y = 0.28
  boat.add(upperHull)
  const stripe = new T.Mesh(new T.BoxGeometry(9.65, 0.18, 3.3), orangeMat)
  stripe.position.y = -0.02
  boat.add(stripe)
  const keelFin = new T.Mesh(new T.BoxGeometry(7.8, 0.34, 0.18), keelMat)
  keelFin.position.set(-0.2, -1.08, 0)
  boat.add(keelFin)
  const prop = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.08, 6), bronzeMat)
  prop.rotation.z = PI / 2
  prop.position.set(-4.7, -0.75, 0)
  boat.add(prop)
  g.add(boat)

  // Striped sounding line & heavy conical lead plummet hanging down from the launch
  const lineGroup = new T.Group()
  lineGroup.position.set(0.8, 0.0, 1.55)
  const rope = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 8.5, 10), soundingLineMat())
  rope.position.y = -4.25
  lineGroup.add(rope)
  const lead = new T.Mesh(
    new T.ConeGeometry(0.095, 0.32, 12),
    new T.MeshStandardMaterial({ color: 0x6a727a, roughness: 0.42, metalness: 0.72 }),
  )
  lead.rotation.x = PI
  lead.position.y = -5.6
  lineGroup.add(lead)
  g.add(lineGroup)

  const sun = new T.DirectionalLight(0x8be4f0, 2.8)
  sun.position.set(4, 15, 6)
  g.add(sun)

  return {
    group: g,
    update(p, t) {
      uniforms.uTime.value = t
      boat.rotation.z = sin(t * 1.4) * 0.035
      boat.rotation.x = cos(t * 1.1) * 0.025
      // Three sharp downward tugs snapping the sounding line taut!
      const tugPhase = (p * 3) % 1
      const snap = tugPhase < 0.28 ? sin((tugPhase / 0.28) * PI) : 0
      lineGroup.position.y = -snap * 0.42
      lineGroup.rotation.z = (1 - snap) * 0.14 * sin(t * 2.5)
    },
  }
}

// ---------- Beat 4a: Candlelit Debt Blackboard on Wooden Easel ----------
export function buildBoard(stage) {
  const g = stage()
  const woodMat = new T.MeshStandardMaterial({ color: 0x4c321e, roughness: 0.78 })
  const stoneMat = new T.MeshStandardMaterial({ color: 0x3b3a38, roughness: 0.92 })

  // Stone wall backdrop behind easel
  const backWall = new T.Mesh(new T.PlaneGeometry(14, 8), stoneMat)
  backWall.position.set(0, 2.2, -2.2)
  g.add(backWall)

  // Easel legs & frame
  const easel = new T.Group()
  easel.position.set(0, 1.55, 0)
  for (const s of [-1, 1]) {
    const leg = new T.Mesh(new T.BoxGeometry(0.08, 2.9, 0.08), woodMat)
    leg.position.set(s * 0.72, -0.32, -0.1)
    leg.rotation.z = s * 0.11
    leg.rotation.x = -0.1
    easel.add(leg)
  }
  const frame = new T.Mesh(new T.BoxGeometry(2.42, 1.62, 0.07), woodMat)
  easel.add(frame)
  const ledge = new T.Mesh(new T.BoxGeometry(2.46, 0.07, 0.16), woodMat)
  ledge.position.set(0, -0.82, 0.06)
  easel.add(ledge)
  // Piece of white chalk resting on ledge
  const chalk = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.09, 8), new T.MeshStandardMaterial({ color: 0xf0ede2, roughness: 0.95 }))
  chalk.rotation.z = PI / 2
  chalk.position.set(0.45, -0.77, 0.1)
  easel.add(chalk)

  const boardTex = canvasTex(1024, 680, () => {})
  const slate = new T.Mesh(
    new T.PlaneGeometry(2.26, 1.46),
    new T.MeshStandardMaterial({ map: boardTex.tex, roughness: 0.92 }),
  )
  slate.position.z = 0.038
  easel.add(slate)
  g.add(easel)

  // Two warm candles flanking the blackboard
  const waxMat = new T.MeshStandardMaterial({ color: 0xebe0c4, roughness: 0.7 })
  const flameMat = new T.MeshBasicMaterial({ color: 0xffc448 })
  for (const s of [-1, 1]) {
    const c = new T.Mesh(new T.CylinderGeometry(0.04, 0.044, 0.34, 10), waxMat)
    c.position.set(s * 1.45, 0.95, 0.45)
    g.add(c)
    const fl = new T.Mesh(new T.ConeGeometry(0.024, 0.09, 8), flameMat)
    fl.position.set(s * 1.45, 1.16, 0.45)
    g.add(fl)
    const pt = new T.PointLight(0xffa442, 14, 7, 1.4)
    pt.position.set(s * 1.35, 1.5, 0.9)
    g.add(pt)
  }

  let lastStage = -1
  function drawBoard(stageIdx) {
    if (stageIdx === lastStage) return
    lastStage = stageIdx
    const { ctx: c, canvas } = boardTex
    const w = canvas.width,
      h = canvas.height
    c.fillStyle = '#1b2022'
    c.fillRect(0, 0, w, h)
    // Chalk dust texture
    const rnd = random(404)
    c.fillStyle = 'rgba(235, 232, 220, 0.035)'
    for (let i = 0; i < 60; i++) c.fillRect(rnd() * w, rnd() * h, 40 + rnd() * 140, 2 + rnd() * 6)

    c.fillStyle = '#efe9d8'
    c.font = '600 58px Georgia, serif'
    c.textAlign = 'left'
    c.fillText('Det som blir över', 86, 118)
    c.fillRect(86, 134, 490, 4)

    c.font = '500 48px Georgia, serif'
    c.fillText('1970:  levererat 400.', 86, 236)
    c.fillText('1975:  0.', 86, 316)

    c.fillStyle = '#c8c2b2'
    c.fillRect(86, 368, 780, 4)

    // Growing sum: 690 -> 756 -> 6 000 + ränta
    c.fillStyle = '#fff5dc'
    c.font = '700 68px Georgia, serif'
    if (stageIdx >= 0) c.fillText('690', 96, 468)
    if (stageIdx >= 1) {
      // Cross out 690 lightly and write 756
      c.fillStyle = '#d4b886'
      c.fillRect(88, 444, 138, 4)
      c.fillStyle = '#fff5dc'
      c.fillText('756', 286, 468)
    }
    if (stageIdx >= 2) {
      c.fillStyle = '#d4b886'
      c.fillRect(278, 444, 138, 4)
      c.fillStyle = '#ffd57a'
      c.font = '700 84px Georgia, serif'
      c.fillText('6 000', 482, 476)
      c.fillStyle = '#e6c98c'
      c.font = 'italic 54px Georgia, serif'
      c.fillText('ränta', 735, 456)
      c.fillRect(478, 494, 235, 5)
    }
    boardTex.tex.needsUpdate = true
  }
  drawBoard(0)

  return {
    group: g,
    update(p) {
      const idx = p < 0.34 ? 0 : p < 0.64 ? 1 : 2
      drawBoard(idx)
    },
  }
}

// ---------- Beat 4b: Night Quay Overhead with EAGLE S ----------
export function buildEagles(stage) {
  const g = stage()
  const wave = sea(g)

  // Tanker hull via oilship.js, replacing ENSKERI signs with crisp EAGLE S / AVATIU signs
  const ship = fabricate(group(g), s => {
    buildShip(s)
    s.signs = s.signs.filter(p => !p.text.includes('ENSKERI'))
    s.sign('EAGLE S\nAVATIU', -105.12, 7.2, 0, 13, 4.2, -PI / 2, { bg: null, fg: '#f2f0e8' })
  })
  // Crisp unclipped EAGLE S bow name mounted cleanly outboard on the flat forward hull flank
  sign(ship, 'EAGLE S', 64, 8.8, -15.65, 14.5, 2.5, PI, null, '#f6f3ea')

  // Concrete Sköldvik jetty beside her (+z side)
  const pier = group(g, 0, 0, 22)
  box(pier, steel, 0, 2, 0, 210, 1.5, 9)
  for (let i = -96; i <= 96; i += 8) {
    cyl(pier, dark, i, 1, -3.5, 0.64, 5)
    if (i % 32 === 0) {
      cyl(pier, steel, i, 10, 3.4, 0.16, 15)
      box(pier, white, i, 17, 3.4, 2, 0.75, 0.55)
      lanterns(
        pier,
        [
          [i, 17, 3.0],
          [i, 17, 3.8],
        ],
        6.5,
      )
      const pt = new T.PointLight(0xffb85c, 85, 55, 1.35)
      pt.position.set(i, 16.5, 1.0)
      pier.add(pt)
    }
  }
  // Yellow crude loading arms on jetty
  for (const x of [-6, 0, 6]) {
    bar(pier, yellow, [x, 4.4, 0], [x, 20, -2], 0.36)
    bar(pier, yellow, [x, 20, -2], [x, 14, -14], 0.32)
  }
  sign(pier, 'NÄSTE', 0, 7.5, 2.4, 8, 2)

  // Key light on Eagle S bow so the ship & name gleam clearly in the night shot
  const bowLight = new T.PointLight(0xffca7a, 95, 75, 1.25)
  bowLight.position.set(78, 18, -28)
  g.add(bowLight)

  return {
    group: g,
    ship,
    update(t) {
      wave(t)
    },
  }
}
