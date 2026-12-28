// The 11 m round stone hall under the control building, dynamic leaning candles, and animated red book.
// Hall architecture adapted locally from src/world/oil/oilcult.js and src/story/cultworld.js;
// red book proportions adapted from src/assets/home/redbook.js.
import * as T from 'three'
import { box, cyl, round, group } from '../arkivet-lib/model.js'
import { hoop, surfaceMat } from '../trailer/art/workshop.js'
import { random } from '../arkivet-lib/print.js'

const { sin, cos, PI, min, max } = Math
const TAU = PI * 2

export const HALL_R = 11.0
export const HALL_EAVES = 6.0
export const HALL_DOME = 9.8
export const WINDOW_HALF = (75 / 180) * PI

// Helper for crisp canvas textures
function canvasTex(w, h, draw) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
  const ctx = c.getContext('2d')
  draw(ctx, w, h)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return { tex, ctx, canvas: c }
}

// Hanging gold medallion texture (adapted from src/story/cultworld.js)
function medallionTexture() {
  return canvasTex(1536, 1536, (g, n) => {
    g.scale(3, 3)
    n /= 3
    g.translate(n / 2, n / 2)
    g.strokeStyle = g.fillStyle = '#dcb256'
    for (const [r, w] of [
      [236, 9],
      [176, 5],
    ]) {
      g.lineWidth = w
      g.beginPath()
      g.arc(0, 0, r, 0, TAU)
      g.stroke()
    }
    g.font = '600 38px Georgia, serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const say = 'NÄSTE · OLEUM NOSTRUM · MCMXLVIII · FAMILIA · '
    for (let i = 0; i < say.length; i++) {
      g.save()
      g.rotate((i / say.length) * TAU)
      g.fillText(say[i], 0, -206)
      g.restore()
    }
  }).tex
}

// Agenda sheet texture: 1. Mötet öppnas. / 2. Oljan. / 3. Kakor.
function agendaTexture() {
  return canvasTex(512, 640, (g, w, h) => {
    g.fillStyle = '#d4c39c'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#9c8c6c'
    g.lineWidth = 5
    g.strokeRect(18, 18, w - 36, h - 36)
    g.fillStyle = '#123978'
    g.font = '700 42px Rubik, sans-serif'
    g.textAlign = 'center'
    g.fillText('DAGORDNING', w / 2, 92)
    g.fillStyle = '#6c5c42'
    g.fillRect(62, 122, w - 124, 4)
    g.fillStyle = '#14110e'
    g.font = '700 46px Georgia, serif'
    g.textAlign = 'left'
    g.fillText('1. Mötet öppnas.', 52, 228)
    g.fillText('2. Oljan.', 52, 332)
    g.fillText('3. Kakor.', 52, 436)
    g.fillStyle = '#4e4434'
    g.font = 'italic 28px Georgia, serif'
    g.fillText('Näste · Kommittén', 52, 558)
  }).tex
}

// The same path drives the pen and the ink. Samples are equally spaced along
// each stroke, including the two separate touches for the dots over ä.
function signature() {
  const script = [
    // affä
    'M39 44 C23 22 1 61 10 69 Q20 79 41 36 Q22 86 55 65 ' +
    'C99 33 83 -18 66 15 C55 36 42 100 59 98 Q77 93 57 57 Q69 62 91 48 ' +
    'C118 25 122 -13 104 9 C88 31 79 99 92 97 Q111 91 92 57 Q105 66 125 46 ' +
    'C106 75 132 87 154 37 C151 26 133 32 125 46 Q136 30 154 37 Q137 93 173 59',
    'M134 20 l1 -2', 'M154 18 l1 -2',
    // rsman
    'M173 59 Q187 37 179 32 Q161 40 199 41 Q177 85 213 63 ' +
    'L238 33 C225 48 259 65 230 72 Q218 73 219 65 Q235 78 264 51 ' +
    'L271 35 L260 71 Q303 0 288 66 C321 10 320 44 311 61 Q306 82 336 61 ' +
    'C362 30 367 38 369 42 C354 18 323 64 335 71 Q347 78 370 36 Q349 91 392 54 ' +
    'L401 36 L389 71 C416 26 435 24 419 55 C406 88 448 64 477 51',
  ]
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  const points = []
  for (const d of script) {
    path.setAttribute('d', d)
    const n = Math.ceil(path.getTotalLength())
    for (let i = 0; i <= n; i++) {
      const { x, y } = path.getPointAtLength(i)
      points.push({ x: x + 136, y: y + 517, start: i === 0 })
    }
  }
  return (g, progress) => {
    const end = Math.round(progress * (points.length - 1))
    g.lineCap = 'round'
    g.strokeStyle = '#81171e'
    for (let i = 1; i <= end; i++) {
      const a = points[i - 1], b = points[i]
      if (b.start) continue
      g.lineWidth = 5.6 + 2.4 * (b.y - a.y)
      g.beginPath()
      g.moveTo(a.x, a.y)
      g.lineTo(b.x, b.y)
      g.stroke()
    }
    return points[end]
  }
}

// Animated Red Book: hinged red cloth covers, pale label, gold ribbon, turning pages, progressive writing.
export function redBook() {
  const root = new T.Group()
  const W = 0.24, // single page width
    H = 0.32, // book height (z)
    THICK = 0.026 // closed thickness

  const clothMat = surfaceMat(0x9b1920, 'linen', 1, .7, .001)
  const spineMat = new T.MeshStandardMaterial({ color: 0x741415, roughness: 0.82, metalness: 0.05 })
  const pageEdgeMat = new T.MeshStandardMaterial({ color: 0xefe6cf, roughness: 0.88, metalness: 0.02 })
  const labelMat = new T.MeshStandardMaterial({ color: 0xe9dcb8, roughness: 0.86 })
  const inkMat = new T.MeshStandardMaterial({ color: 0x2a2620, roughness: 0.9 })
  const ribbonMat = new T.MeshStandardMaterial({ color: 0xc79b45, roughness: 0.45, metalness: 0.35 })

  // Spine at x = 0 (lies flat under open pages, full height when closed)
  const spine = new T.Mesh(new T.BoxGeometry(0.02, 1, H + 0.008), spineMat)
  root.add(spine)

  // Back (right-hand when open) cover + right page block
  const rightSide = new T.Group()
  rightSide.position.set(0.006, 0.004, 0)
  const backCover = new T.Mesh(new T.BoxGeometry(W + 0.01, 0.005, H + 0.01), clothMat)
  backCover.position.set(W / 2, 0, 0)
  rightSide.add(backCover)
  const rightBlock = new T.Mesh(new T.BoxGeometry(W - 0.004, THICK * 0.55, H - 0.008), pageEdgeMat)
  rightBlock.position.set(W / 2 - 0.002, THICK * 0.275 + 0.0025, 0)
  rightSide.add(rightBlock)
  root.add(rightSide)

  // Left page block (visible when book is open)
  const leftBlock = new T.Mesh(new T.BoxGeometry(W - 0.004, THICK * 0.45, H - 0.008), pageEdgeMat)
  leftBlock.position.set(-W / 2 - 0.002, THICK * 0.225 + 0.005, 0)
  root.add(leftBlock)

  // Front cover (hinged at spine x = 0, swings open to PI)
  const frontHinge = new T.Group()
  frontHinge.position.set(0, 0.008, 0)
  const frontCover = new T.Mesh(new T.BoxGeometry(W + 0.01, 0.0055, H + 0.01), clothMat)
  frontCover.position.set(W / 2 + 0.004, THICK * 0.85, 0)
  frontHinge.add(frontCover)
  // Pale front label + 3 dark ink lines glued directly onto frontCover exterior
  const label = new T.Mesh(new T.BoxGeometry(0.115, 0.0012, 0.075), labelMat)
  label.position.set(0.008, 0.0033, -0.045)
  frontCover.add(label)
  for (const [dz, len] of [
    [-0.062, 0.082],
    [-0.046, 0.066],
    [-0.03, 0.076],
  ]) {
    const line = new T.Mesh(new T.BoxGeometry(len, 0.0014, 0.0042), inkMat)
    line.position.set(0.008, 0.004, dz)
    frontCover.add(line)
  }
  root.add(frontHinge)

  // Gold bookmark ribbon trailing out of the bottom edge
  const ribbonCurve = new T.CatmullRomCurve3([
    new T.Vector3(0.02, 0.014, H * 0.46),
    new T.Vector3(0.032, 0.01, H * 0.52),
    new T.Vector3(0.052, 0.004, H * 0.59),
    new T.Vector3(0.075, 0.003, H * 0.65),
  ])
  const ribbon = new T.Mesh(new T.TubeGeometry(ribbonCurve, 16, 0.0032, 6, false), ribbonMat)
  root.add(ribbon)

  // Helper to paint a ruled protocol page
  function paintRuledBase(g, w, h, header) {
    g.fillStyle = '#d2c29c'
    g.fillRect(0, 0, w, h)
    // Subtle aged paper vignette
    const grad = g.createLinearGradient(0, 0, w, 0)
    grad.addColorStop(0, 'rgba(90,65,35,0.16)')
    grad.addColorStop(0.12, 'rgba(90,65,35,0)')
    grad.addColorStop(0.9, 'rgba(90,65,35,0)')
    grad.addColorStop(1, 'rgba(90,65,35,0.12)')
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
    // Header
    g.fillStyle = '#6f6248'
    g.font = 'bold 34px Georgia, serif'
    g.textAlign = 'center'
    g.fillText(header, w / 2, 78)
    // Ruled lines & red margin
    g.fillStyle = '#b4a585'
    for (let j = 0; j < 13; j++) g.fillRect(58, 134 + j * 58, w - 116, 2)
    g.fillStyle = '#b56c54'
    g.fillRect(112, 32, 2.5, h - 64)
    g.fillRect(104, 32, 1, h - 64)
    g.strokeStyle = '#79582894'
    g.lineWidth = 2.5
    g.strokeRect(26, 22, w - 52, h - 44)
    g.beginPath()
    g.arc(664, 74, 34, 0, TAU)
    g.stroke()
    g.fillStyle = '#8b452a'
    g.beginPath()
    g.moveTo(664, 49)
    g.bezierCurveTo(616, 110, 712, 110, 664, 49)
    g.fill()
    const rand = random(804)
    g.fillStyle = '#7742111a'
    for (let i = 0; i < 14500; i++) g.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1)
  }

  // Left page (N Ä S T E)
  const leftPageTex = canvasTex(768, 960, (g, w, h) => {
    paintRuledBase(g, w, h, 'N  Ä  S  T  E')
  }).tex

  // Right page dynamic canvas (re-painted only when page or writeProgress changes)
  const rightCanvas = canvasTex(1536, 1920, (g, w, h) => paintRuledBase(g, w, h, 'P  R  O  T  O  K  O  L  L'))
  rightCanvas.ctx.scale(2, 2)
  const leftPageMesh = new T.Mesh(
    new T.PlaneGeometry(W - 0.012, H - 0.018, 48, 1),
    new T.MeshStandardMaterial({ map: leftPageTex, roughness: 0.88 }),
  )
  leftPageMesh.rotation.x = -PI / 2
  leftPageMesh.position.set(-W / 2 - 0.002, THICK * 0.45 + 0.0058, 0)
  root.add(leftPageMesh)

  const rightPageMesh = new T.Mesh(
    new T.PlaneGeometry(W - 0.012, H - 0.018, 48, 1),
    new T.MeshStandardMaterial({ map: rightCanvas.tex, roughness: 0.88 }),
  )
  rightPageMesh.rotation.x = -PI / 2
  rightPageMesh.position.set(W / 2 + 0.004, THICK * 0.55 + 0.0068, 0)
  root.add(rightPageMesh)

  // Gilt thumb tabs following the red cover. The page has a shallow curl at the gutter.
  for (let j = 0; j < 5; j++) {
    const z = -.116 + j * .058
    box(rightSide, 0x921b19, W, .009, z, .023, .002, .037)
    for (let i = 0; i <= j; i++) box(rightSide, 0xc28b46, W + .006, .0105, z + .004 * (i - j / 2), .006, .0006, .0016)
  }
  for (let i = 0; i < 13; i++) {
    const z = -.137 + i * .023
    cyl(root, 0xb48c43, .004, .022, z, .00084, .012).rotation.x = PI / 2
  }
  for (const [page, side] of [[leftPageMesh, -1], [rightPageMesh, 1]]) {
    const pos = page.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const t = pos.getX(i) * side + W / 2
      pos.setZ(i, .004 * Math.exp(-t * 58) + .00046 * (1 + Math.cos(t * 15)))
    }
    page.geometry.computeVertexNormals()
  }

  // Turning page sheet pivoted at the spine
  const turnPivot = new T.Group()
  turnPivot.position.set(0.002, THICK * 0.55 + 0.0075, 0)
  const turnSheet = new T.Mesh(
    new T.PlaneGeometry(W - 0.014, H - 0.02),
    new T.MeshStandardMaterial({ color: 0xf7ebd0, roughness: 0.86, side: T.DoubleSide }),
  )
  turnSheet.rotation.x = -PI / 2
  turnSheet.position.set((W - 0.014) / 2, 0, 0)
  turnPivot.add(turnSheet)
  turnPivot.visible = false
  root.add(turnPivot)

  const write = signature()
  const tip = new T.Vector3()
  let lastProgress
  function drawRightPage(writeProgress) {
    const q = writeProgress
    if (q === lastProgress) return
    lastProgress = q
    const { ctx: g, canvas } = rightCanvas
    const w = canvas.width / 2,
      h = canvas.height / 2
    paintRuledBase(g, w, h, 'P  R  O  T  O  K  O  L  L')
    g.textAlign = 'left'
    g.fillStyle = '#202b46'
    g.font = 'bold 50px Georgia, serif'
    g.fillText('§ 8   Tjusterby', 135, 186)
    g.font = '46px Georgia, serif'
    g.fillText('Yrke: journalist', 135, 302)
    g.fillText('Tidning: Borgåbladet', 135, 360)
    g.fillText('Framtida roll -', 135, 478)
    const { x, y } = write(g, q)
    tip.set(rightPageMesh.position.x + (x / w - .5) * (W - .012), rightPageMesh.position.y + .0005, (y / h - .5) * (H - .018))
    rightCanvas.tex.needsUpdate = true
  }

  function setState({ open = 1, flip = 0, writeProgress = 1 } = {}) {
    const o = min(1, max(0, open))
    const spineH = 0.008 * o + (THICK + 0.008) * (1 - o)
    spine.scale.y = spineH
    spine.position.set(0, spineH / 2 + 0.001, 0)
    // When open=0, front cover lies flat on top of right block (rotation.z = 0).
    // When open=1, front cover swings open to the left (rotation.z = PI).
    frontHinge.rotation.z = o * PI
    frontCover.position.y = THICK * 0.85 * (1 - o) + 0.0025 * o
    leftBlock.visible = o > 0.12
    leftPageMesh.visible = o > 0.16
    rightPageMesh.visible = o > 0.08
    const f = min(1, max(0, flip))
    turnPivot.visible = o > 0.85 && f > 0.01 && f < 0.99
    turnPivot.rotation.z = f * PI
    drawRightPage(writeProgress)
  }

  // Default state for model inspection: open with §8 written
  setState({ open: 1, flip: 0, writeProgress: 1 })
  root.userData.tip = tip
  root.userData.setState = setState
  return root
}

// Build the full 11 m round stone hall with dynamic leaning candles, curtains, altar, table, and lights.
export function buildHall(parent) {
  const g = new T.Group()
  parent.add(g)

  const wallMat = new T.MeshStandardMaterial({ color: 0x5c5a55, roughness: 0.9, metalness: 0.05 })
  const wall2Mat = new T.MeshStandardMaterial({ color: 0x4a4844, roughness: 0.92, metalness: 0.05 })
  const floorMat = surfaceMat(0x474646, 'stone', 5, .47, .004)
  const stepMat = new T.MeshStandardMaterial({ color: 0x6a6862, roughness: 0.82, metalness: 0.06 })
  const inlayMat = new T.MeshStandardMaterial({ color: 0x15458f, roughness: 0.42, metalness: 0.18 })
  const goldMat = new T.MeshStandardMaterial({ color: 0xc29842, roughness: 0.3, metalness: 0.85 })
  const clothMat = new T.MeshStandardMaterial({ color: 0x14233f, roughness: 0.92, metalness: 0.04, side: T.DoubleSide })
  const ironMat = new T.MeshStandardMaterial({ color: 0x6b4a34, roughness: 0.72, metalness: 0.42 })
  const blackMat = new T.MeshStandardMaterial({ color: 0x111214, roughness: 0.55, metalness: 0.45 })
  const waxMat = new T.MeshStandardMaterial({ color: 0xebe0c4, roughness: 0.68, metalness: 0.02 })
  const acidMat = new T.MeshStandardMaterial({
    color: 0x7dff5a,
    emissive: 0x68f042,
    emissiveIntensity: 2.2,
    roughness: 0.18,
    metalness: 0.1,
  })

  // Circular stone floor
  const floor = new T.Mesh(new T.CylinderGeometry(HALL_R + 0.4, HALL_R + 0.4, 0.3, 48), floorMat)
  floor.position.y = -0.15
  g.add(floor)

  // Perimeter wall (36 segments), open over +-75 deg window (z > 0) and entrance passage (z < 0)
  const N = 36
  const glazed = a => Math.abs(Math.atan2(sin(a), cos(a))) < WINDOW_HALF - 0.01
  for (let k = 0; k < N; k++) {
    const a = ((k + 0.5) / N) * TAU
    const u = sin(a),
      w = cos(a)
    const segW = 2 * HALL_R * Math.tan(PI / N) + 0.08
    const door = w < 0 && Math.abs(u * HALL_R) < 1.25
    if (glazed(a)) {
      // Low stone sill + horizontal black mullion bar
      const sill = new T.Mesh(new T.BoxGeometry(segW, 0.22, 0.36), stepMat)
      sill.position.set(u * (HALL_R + 0.1), 0.11, w * (HALL_R + 0.1))
      sill.rotation.y = a
      g.add(sill)
      const transom = new T.Mesh(new T.BoxGeometry(segW, 0.08, 0.09), blackMat)
      transom.position.set(u * (HALL_R + 0.05), 3.3, w * (HALL_R + 0.05))
      transom.rotation.y = a
      g.add(transom)
    } else if (door) {
      const lintel = new T.Mesh(new T.BoxGeometry(segW, HALL_EAVES - 2.6, 0.36), wall2Mat)
      lintel.position.set(u * (HALL_R + 0.1), 2.6 + (HALL_EAVES - 2.6) / 2, w * (HALL_R + 0.1))
      lintel.rotation.y = a
      g.add(lintel)
    } else {
      const seg = new T.Mesh(new T.BoxGeometry(segW, HALL_EAVES, 0.36), k % 3 ? wallMat : wall2Mat)
      seg.position.set(u * (HALL_R + 0.1), HALL_EAVES / 2, w * (HALL_R + 0.1))
      seg.rotation.y = a
      g.add(seg)
    }
  }

  // Eaves ring & dome ceiling (open over window upper panes)
  const eavesRing = new T.Mesh(new T.TorusGeometry(HALL_R - 0.1, 0.2, 10, 48), stepMat)
  eavesRing.rotation.x = PI / 2
  eavesRing.position.y = HALL_EAVES
  g.add(eavesRing)

  // Solid stone dome shell excluding the glazed upper skylight arc
  const domeShell = new T.Mesh(
    new T.SphereGeometry(HALL_R + 0.15, 36, 14, WINDOW_HALF + PI / 2, TAU - WINDOW_HALF * 2, 0, PI / 2.2),
    wall2Mat,
  )
  domeShell.scale.set(1, (HALL_DOME - HALL_EAVES) / HALL_R, 1)
  domeShell.position.y = HALL_EAVES
  domeShell.material = wall2Mat.clone()
  domeShell.material.side = T.BackSide
  g.add(domeShell)
  // Top oculus cap
  const cap = new T.Mesh(new T.CylinderGeometry(HALL_R * 0.62, HALL_R * 0.66, 0.25, 36), wall2Mat)
  cap.position.y = HALL_DOME - 0.35
  g.add(cap)

  // Candle list: [x, y, z, scale]
  const candleList = []
  const waxParts = []
  function addCandle(x, y, z, h = 0.18, r = 0.032) {
    waxParts.push({ x, y, z, h, r })
    candleList.push([x, y + h + 0.038, z, 0.9 + r * 6])
  }

  // 12 fluted stone pillars + vault ribs + candles at each pillar base
  for (let k = 0; k < 12; k++) {
    const a = ((k + 0.5) / 12) * TAU
    const u = sin(a),
      w = cos(a)
    const px = u * (HALL_R - 0.38),
      pz = w * (HALL_R - 0.38)
    const shaft = new T.Mesh(new T.CylinderGeometry(0.28, 0.31, HALL_EAVES - 0.6, 12), stepMat)
    shaft.position.set(px, HALL_EAVES / 2, pz)
    g.add(shaft)
    const base = new T.Mesh(new T.CylinderGeometry(0.42, 0.44, 0.36, 12), stepMat)
    base.position.set(px, 0.18, pz)
    g.add(base)
    const capP = new T.Mesh(new T.CylinderGeometry(0.44, 0.34, 0.34, 12), stepMat)
    capP.position.set(px, HALL_EAVES - 0.17, pz)
    g.add(capP)

    for (let j = 0; j < 14; j++) {
      const t = TAU * j / 14
      cyl(g, 0x5c5952, px + .291 * sin(t), 3, pz + .291 * cos(t), .037, 5.19)
    }
    for (const y of [.42, .62, 1.17, 4.77, 5.39, 5.58]) cyl(g, 0x99713b, px, y, pz, .354, .067)
    // Vault rib curving from pillar top to oculus
    const ribCurve = new T.CatmullRomCurve3([
      new T.Vector3(u * (HALL_R - 0.3), HALL_EAVES, w * (HALL_R - 0.3)),
      new T.Vector3(u * HALL_R * 0.84, HALL_DOME - 2.3, w * HALL_R * 0.84),
      new T.Vector3(u * HALL_R * 0.56, HALL_DOME - 1.0, w * HALL_R * 0.56),
      new T.Vector3(u * 0.7, HALL_DOME - 0.25, w * 0.7),
    ])
    g.add(new T.Mesh(new T.TubeGeometry(ribCurve, 12, 0.13, 6, false), stepMat))

    // Pillar-foot candles
    for (let i = 0; i < 5; i++) {
      const b = a + (i - 2) * 0.05
      const q = HALL_R - 1.05 - ((i * 5) % 3) * 0.16
      addCandle(sin(b) * q, 0, cos(b) * q, 0.1 + ((i * 7 + k * 3) % 5) * 0.06, 0.032 + ((i + k) % 3) * 0.006)
    }
  }

  // Upright black window mullions
  for (let k = -7; k <= 7; k++) {
    if (k % 3 === 0) continue
    const a = (k * PI) / 18
    const u = sin(a),
      w = cos(a)
    const mullion = new T.Mesh(new T.BoxGeometry(0.08, HALL_EAVES, 0.09), blackMat)
    mullion.position.set(u * HALL_R, HALL_EAVES / 2, w * HALL_R)
    mullion.rotation.y = a
    g.add(mullion)
  }

  // Subtle curved Fresnel glass panes across the +-75 deg window
  const glassGeo = new T.CylinderGeometry(HALL_R, HALL_R, HALL_EAVES, 28, 1, true, -WINDOW_HALF, WINDOW_HALF * 2)
  const glassMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec3 vN, vV;
      void main(){
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `varying vec3 vN, vV;
      void main(){
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.6);
        vec3 col = vec3(0.08, 0.12, 0.18) * 0.14 + vec3(0.26, 0.18, 0.1) * f * 0.45;
        gl_FragColor = vec4(col, 0.35);
      }`,
  })
  const glass = new T.Mesh(glassGeo, glassMat)
  glass.position.y = HALL_EAVES / 2
  g.add(glass)

  // Blue and gold floor rings + hexagram
  for (const [r, mat] of [
    [5.7, inlayMat],
    [5.5, goldMat],
    [3.3, inlayMat],
  ]) {
    const ring = new T.Mesh(new T.RingGeometry(r - 0.09, r, 60), mat)
    ring.rotation.x = -PI / 2
    ring.position.y = 0.008
    g.add(ring)
  }
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU,
      b = a + TAU / 3
    const x0 = sin(a) * 3.25,
      z0 = cos(a) * 3.25
    const x1 = sin(b) * 3.25,
      z1 = cos(b) * 3.25
    const len = Math.hypot(x1 - x0, z1 - z0)
    const bar = new T.Mesh(new T.BoxGeometry(0.075, 0.01, len), inlayMat)
    bar.position.set((x0 + x1) / 2, 0.006, (z0 + z1) / 2)
    bar.rotation.y = Math.atan2(x1 - x0, z1 - z0)
    g.add(bar)
  }

  // Center tiered stone altar + open rusted oil drum + glowing green acid
  const altar1 = new T.Mesh(new T.CylinderGeometry(1.28, 1.32, 0.18, 24), stepMat)
  altar1.position.y = 0.09
  g.add(altar1)
  const altar2 = new T.Mesh(new T.CylinderGeometry(1.02, 1.05, 0.18, 24), stepMat)
  altar2.position.y = 0.27
  g.add(altar2)
  const drum = new T.Mesh(new T.CylinderGeometry(0.295, 0.295, 0.88, 24), ironMat)
  drum.position.y = 0.36 + 0.44
  g.add(drum)
  for (const ry of [0.39, 0.67, 0.96, 1.22]) {
    const rib = new T.Mesh(new T.TorusGeometry(0.3, 0.015, 8, 24), ironMat)
    rib.rotation.x = PI / 2
    rib.position.y = ry
    g.add(rib)
  }
  const acid = new T.Mesh(new T.CylinderGeometry(0.27, 0.27, 0.05, 24), acidMat)
  acid.position.y = 1.21
  g.add(acid)

  // 16 altar candles
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * TAU
    const rr = 0.64 + (k % 2) * 0.2
    addCandle(sin(a) * rr, 0.36, cos(a) * rr, 0.09 + ((k * 5) % 4) * 0.06, 0.03)
  }

  // Leader's dais + two golden candelabras
  const dais1 = new T.Mesh(new T.BoxGeometry(4.4, 0.18, 4.0), stepMat)
  dais1.position.set(0, 0.09, 7.4)
  g.add(dais1)
  const dais2 = new T.Mesh(new T.BoxGeometry(3.4, 0.18, 3.2), stepMat)
  dais2.position.set(0, 0.27, 7.6)
  g.add(dais2)
  const runner = new T.Mesh(new T.BoxGeometry(1.3, 0.012, 2.7), inlayMat)
  runner.position.set(0, 0.366, 7.4)
  g.add(runner)

  for (const e of [-1, 1]) {
    const cx = e * 2.5,
      cz = 7.6
    const stand = new T.Mesh(new T.CylinderGeometry(0.045, 0.06, 1.72, 12), goldMat)
    stand.position.set(cx, 0.86, cz)
    g.add(stand)
    const foot = new T.Mesh(new T.CylinderGeometry(0.14, 0.3, 0.14, 14), goldMat)
    foot.position.set(cx, 0.07, cz)
    g.add(foot)
    const dish = new T.Mesh(new T.CylinderGeometry(0.22, 0.14, 0.08, 14), goldMat)
    dish.position.set(cx, 1.76, cz)
    g.add(dish)
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU
      addCandle(cx + sin(a) * 0.14, 1.8, cz + cos(a) * 0.14, 0.18 + (i % 2) * 0.06, 0.028)
    }
  }

  // Dark-blue wall banners with gold top rods
  for (const a of [-2.09, -1.57, 1.57, 2.09]) {
    const u = sin(a),
      w = cos(a),
      q = HALL_R - 0.45
    const banner = new T.Mesh(new T.PlaneGeometry(1.4, 4.6), clothMat)
    banner.position.set(u * q, 3.0, w * q)
    banner.rotation.y = a + PI
    g.add(banner)
    const rod = new T.Mesh(new T.CylinderGeometry(0.036, 0.036, 1.65, 10), goldMat)
    rod.rotation.z = PI / 2
    rod.rotation.y = a + PI
    rod.position.set(u * (q - 0.05), 5.35, w * (q - 0.05))
    g.add(rod)
  }

  // Hanging gold medallion before the great window
  const medMesh = new T.Mesh(
    new T.PlaneGeometry(4.6, 4.6),
    new T.MeshStandardMaterial({
      map: medallionTexture(),
      transparent: true,
      roughness: 0.32,
      metalness: 0.72,
      side: T.DoubleSide,
    }),
  )
  medMesh.position.set(0, 4.3, HALL_R - 0.7)
  medMesh.rotation.y = PI
  g.add(medMesh)

  // Gilt rays pick out the seal while the leader fills the centre of it.
  const halo = group(g, 0, 4.3, HALL_R - .74)
  for (const r of [1.46, 1.53, 2.19, 2.27]) hoop(halo, goldMat, 0, 0, 0, r, .022)
  for (let i = 0; i < 96; i++) {
    const a = i * TAU / 96, x = sin(a), y = cos(a)
    const len = [.58, .24, .38, .24][i % 4]
    const r = 1.42 - len / 2
    box(halo, 0xb78435, x * r, y * r, 0, .027, len, .044).rotation.z = -a
    round(halo, 0xe7be62, x * 2.236, y * 2.236, -.02, .055)
  }
  for (const [y, z, w] of [[.155, 5.38, 4.4], [.337, 5.978, 3.4]]) {
    box(g, 0xb47c32, 0, y, z, w, .027, .048)
    box(g, 0x33231a, 0, y - .038, z, w, .017, .042)
  }
  for (const side of [-1, 1]) {
    for (const x of [.564, .62]) box(g, 0xd8ad56, x * side, .374, 7.4, .016, .004, 2.68)
    for (let j = 0; j < 17; j++) {
      box(g, 0xab8040, side * .59, .377, 6.14 + j * .157, .035, .004, .035).rotation.y = PI / 4
    }
    for (let i = 0; i < 7; i++) {
      const x = side * (.79 + .129 * i), z = 6.86 + .15 * i, y = 1.16 + .31 * sin(i * .83) + .11 * i
      cyl(g, 0x725229, x, (y + .36) / 2, z, .022, y - .36)
      for (const [h, r] of [[.4, .092], [y - .26, .039], [y - .064, .052], [y, .095]]) cyl(g, 0xb5853c, x, h, z, r, .042)
      addCandle(x, y + .02, z, .17 + .065 * cos(4 * i), .037)
    }
  }
  // An amber edge on the green hood and a dim front bounce off the candles.
  for (const side of [-1, 1]) {
    const rim = new T.PointLight(side < 0 ? 0xffb659 : 0x70c7aa, 2.1, 3.8, 1.6)
    rim.position.set(side * .87, 2.3, 6.62)
    g.add(rim)
  }
  const bounce = new T.PointLight(0xffcc88, .78, 3, 1.6)
  bounce.position.set(.56, 1.7, 5.59)
  g.add(bounce)

  // Parting dark-blue velvet curtains across the +-75 deg window
  const curtainGroup = new T.Group()
  const curtainPanels = []
  const curtainSegs = 12
  const pleats = new T.PlaneGeometry(1.34, HALL_EAVES - .1, 64, 14)
  const pos = pleats.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i)
    pos.setZ(i, .082 * sin(x * 18.76 + .31 * sin(y * 1.1 + x)) + .014 * cos(x * 37.52))
  }
  pleats.computeVertexNormals()
  for (const side of [-1, 1]) {
    const panelGroup = new T.Group()
    for (let i = 0; i < curtainSegs; i++) {
      if (!i && side < 0) continue
      const frac = i / curtainSegs
      const ang = side * (frac * WINDOW_HALF)
      const r = HALL_R - 0.32
      const fold = new T.Mesh(pleats, clothMat)
      fold.position.set(sin(ang) * r, HALL_EAVES / 2, cos(ang) * r)
      fold.rotation.y = ang
      fold.userData.baseFrac = frac
      fold.userData.side = side
      panelGroup.add(fold)
      curtainPanels.push(fold)
    }
    curtainGroup.add(panelGroup)
  }
  g.add(curtainGroup)

  function setCurtain(open) {
    const o = min(1, max(0, open))
    for (const fold of curtainPanels) {
      const { baseFrac, side } = fold.userData
      // Gather toward the outer edge WINDOW_HALF as o goes 0 -> 1
      const ang = side * (o * WINDOW_HALF * 0.94 + baseFrac * WINDOW_HALF * (1 - o * 0.84))
      const r = HALL_R - 0.34
      fold.position.set(sin(ang) * r, HALL_EAVES / 2, cos(ang) * r)
      fold.rotation.y = ang
      fold.scale.x = 1 - o * 0.74
    }
  }
  setCurtain(0)

  // Draped meeting table (z = -2.8) with tablecloth, cakes, napkins, velvet gold-watch box, agenda, and table candles
  const tableGroup = new T.Group()
  tableGroup.position.set(0, 0, -2.8)
  const tableTopY = 0.78
  const tableCloth = new T.Mesh(new T.BoxGeometry(2.9, 0.78, 1.35), clothMat)
  tableCloth.position.y = 0.39
  tableGroup.add(tableCloth)
  // Gold runner trim along table edge
  const tableTrim = new T.Mesh(new T.BoxGeometry(2.94, 0.032, 1.39), goldMat)
  tableTrim.position.y = 0.76
  tableGroup.add(tableTrim)

  // Agenda sheet: 1. Mötet öppnas. / 2. Oljan. / 3. Kakor.
  const agenda = new T.Mesh(
    new T.PlaneGeometry(0.28, 0.35),
    new T.MeshStandardMaterial({ map: agendaTexture(), roughness: 0.84 }),
  )
  agenda.rotation.x = -PI / 2
  agenda.rotation.z = 0.08
  agenda.position.set(-0.52, tableTopY + 0.004, 0.14)
  tableGroup.add(agenda)

  // Plates with Swedish cakes (prinsesstårta / cinnamon buns) & white napkins
  const plateMat = new T.MeshStandardMaterial({ color: 0xedeae0, roughness: 0.32 })
  const napkinMat = new T.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.88, side: T.DoubleSide })
  const cakeMat = new T.MeshStandardMaterial({ color: 0x8d5228, roughness: 0.75 })
  const icingMat = new T.MeshStandardMaterial({ color: 0x89c46e, roughness: 0.55 })
  const napkins = []
  for (const [px, pz, isCake] of [
    [-0.95, -0.15, true],
    [0.85, -0.2, true],
    [-0.12, -0.36, false],
    [0.55, 0.25, false],
  ]) {
    const plate = new T.Mesh(new T.CylinderGeometry(0.115, 0.085, 0.016, 18), plateMat)
    plate.position.set(px, tableTopY + 0.008, pz)
    tableGroup.add(plate)
    if (isCake) {
      const cake = new T.Mesh(new T.CylinderGeometry(0.068, 0.072, 0.056, 16), icingMat)
      cake.position.set(px, tableTopY + 0.042, pz)
      tableGroup.add(cake)
    } else {
      const bun = new T.Mesh(new T.SphereGeometry(0.042, 12, 8), cakeMat)
      bun.scale.set(1.15, 0.65, 1.15)
      bun.position.set(px, tableTopY + 0.032, pz)
      tableGroup.add(bun)
    }
  }
  for (const [nx, nz, ry] of [
    [-0.85, 0.34, 0.18],
    [-0.22, 0.38, -0.1],
    [0.42, 0.36, 0.22],
    [0.98, 0.28, -0.15],
  ]) {
    const nap = new T.Mesh(new T.BoxGeometry(0.16, 0.005, 0.16), napkinMat)
    nap.position.set(nx, tableTopY + 0.005, nz)
    nap.rotation.y = ry
    tableGroup.add(nap)
    napkins.push(nap)
  }

  // Velvet gold-watch box (open, gleaming gold watch inside)
  const watchBox = new T.Group()
  watchBox.position.set(0.32, tableTopY, -0.14)
  watchBox.rotation.y = -0.28
  const velvetMat = new T.MeshStandardMaterial({ color: 0x162448, roughness: 0.92 })
  const boxBase = new T.Mesh(new T.BoxGeometry(0.12, 0.036, 0.12), velvetMat)
  boxBase.position.y = 0.018
  watchBox.add(boxBase)
  const boxLid = new T.Mesh(new T.BoxGeometry(0.12, 0.016, 0.12), velvetMat)
  boxLid.position.set(0, 0.075, -0.058)
  boxLid.rotation.x = -1.28
  watchBox.add(boxLid)
  const watchCase = new T.Mesh(new T.CylinderGeometry(0.024, 0.024, 0.012, 18), goldMat)
  watchCase.position.set(0, 0.042, 0)
  watchBox.add(watchCase)
  const watchFace = new T.Mesh(new T.CylinderGeometry(0.019, 0.019, 0.014, 18), plateMat)
  watchFace.position.set(0, 0.0425, 0)
  watchBox.add(watchFace)
  const strap = new T.Mesh(new T.BoxGeometry(0.022, 0.008, 0.095), ironMat)
  strap.position.set(0, 0.038, 0)
  watchBox.add(strap)
  tableGroup.add(watchBox)

  // Table candlesticks (added into global candle list so they lean inward too!)
  for (const [tx, tz] of [
    [-1.18, 0.0],
    [1.18, 0.0],
    [-0.65, -0.45],
    [0.65, -0.45],
  ]) {
    const holder = new T.Mesh(new T.CylinderGeometry(0.045, 0.065, 0.08, 12), goldMat)
    holder.position.set(tx, tableTopY + 0.04, tz)
    tableGroup.add(holder)
    addCandle(tx, tableTopY + 0.08, -2.8 + tz, 0.22, 0.024)
  }
  g.add(tableGroup)

  // Brass wall hook near the passage for hanging up the last robe (Beat 7)
  const hook = new T.Group()
  hook.position.set(-2.2, 1.72, -10.35)
  const plateH = new T.Mesh(new T.BoxGeometry(0.1, 0.18, 0.02), goldMat)
  hook.add(plateH)
  const peg = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.14, 8), goldMat)
  peg.rotation.x = PI / 2
  peg.position.set(0, 0.02, 0.07)
  hook.add(peg)
  g.add(hook)

  // Batch all wax cylinders into one InstancedMesh
  const waxMesh = new T.InstancedMesh(new T.CylinderGeometry(1, 1.08, 1, 8), waxMat, waxParts.length)
  const dummy = new T.Object3D()
  waxParts.forEach((c, i) => {
    dummy.position.set(c.x, c.y + c.h / 2, c.z)
    dummy.scale.set(c.r, c.h, c.r)
    dummy.updateMatrix()
    waxMesh.setMatrixAt(i, dummy.matrix)
  })
  g.add(waxMesh)

  // Dynamic GLSL leaning candle flames (InstancedMesh)
  const flameUniforms = {
    uTime: { value: 0 },
    uLean: { value: 0 },
    uPower: { value: 1 },
  }
  const flamePts = [
    new T.Vector2(0, -0.026),
    new T.Vector2(0.013, -0.014),
    new T.Vector2(0.017, 0.005),
    new T.Vector2(0.012, 0.032),
    new T.Vector2(0.005, 0.056),
    new T.Vector2(0, 0.074),
  ]
  const flameGeo = new T.LatheGeometry(flamePts, 8)
  const flameMat = new T.ShaderMaterial({
    uniforms: flameUniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float uTime, uLean, uPower;
      varying float vH;
      void main() {
        vH = clamp((position.y + 0.026) / 0.10, 0.0, 1.0);
        vec3 baseWorld = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        vec2 toCenter = -baseWorld.xz;
        float dist = length(toCenter);
        vec2 inward = dist > 0.05 ? toCenter / dist : vec2(0.0, 0.0);
        float seed = baseWorld.x * 3.7 + baseWorld.z * 5.3;
        float flick = sin(uTime * 7.2 + seed) * 0.009 + sin(uTime * 13.1 + seed * 1.7) * 0.005;
        vec3 p = position * max(0.01, uPower);
        // Stretch and bend sharply inward toward the centre of the hall when uLean > 0
        p.y *= 1.0 + uLean * 0.55;
        float bend = vH * vH * (uLean * 0.115);
        vec4 wp = instanceMatrix * vec4(p, 1.0);
        wp.x += inward.x * bend + flick * vH;
        wp.z += inward.y * bend + flick * 0.8 * vH;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uPower;
      varying float vH;
      void main() {
        vec3 blueCore = vec3(0.28, 0.48, 1.45);
        vec3 goldTip = vec3(3.6, 1.85, 0.45);
        vec3 col = mix(blueCore, goldTip, smoothstep(0.06, 0.42, vH)) * uPower;
        float alpha = smoothstep(0.0, 0.15, vH) * (1.0 - smoothstep(0.85, 1.0, vH)) * uPower;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  })
  const flames = new T.InstancedMesh(flameGeo, flameMat, candleList.length)
  candleList.forEach(([x, y, z, s], i) => {
    dummy.position.set(x, y, z)
    dummy.scale.set(s, s * 1.18, s)
    dummy.updateMatrix()
    flames.setMatrixAt(i, dummy.matrix)
  })
  flames.frustumCulled = false
  g.add(flames)

  // Additive amber halo sprites around every candle flame
  const haloGeo = new T.BufferGeometry().setFromPoints(candleList.map(([x, y, z]) => new T.Vector3(x, y + 0.02, z)))
  const haloMat = new T.ShaderMaterial({
    uniforms: flameUniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float uPower, uTime;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float pulse = 0.94 + 0.06 * sin(uTime * 6.5 + position.x * 4.0 + position.z * 3.0);
        gl_PointSize = clamp(320.0 * uPower * pulse / max(0.5, -mv.z), 0.0, 96.0);
      }
    `,
    fragmentShader: `
      uniform float uPower;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        float g = exp(-4.8 * r * r) * 0.42 * uPower;
        gl_FragColor = vec4(vec3(1.0, 0.58, 0.18) * g, g);
      }
    `,
  })
  const halos = new T.Points(haloGeo, haloMat)
  g.add(halos)

  // Real Three.js PointLights for warm golden candlelight, toxic green altar glow, and cool hollow light
  const waxLights = [
    { pos: [0, 2.7, 7.6], base: 22, dist: 24 },
    { pos: [-7.8, 2.2, 2.0], base: 18, dist: 22 },
    { pos: [7.8, 2.2, 2.0], base: 18, dist: 22 },
    { pos: [-4.8, 1.9, -6.5], base: 14, dist: 20 },
    { pos: [4.8, 1.9, -6.5], base: 14, dist: 20 },
    { pos: [0, 2.65, -2.15], base: 5.5, dist: 14 }, // Soft warm key over meeting table
  ].map(({ pos, base, dist }) => {
    const l = new T.PointLight(0xffa448, base, dist, 1.55)
    l.position.set(...pos)
    g.add(l)
    return { l, base }
  })
  const toxicLight = new T.PointLight(0x5aff78, 11, 14, 1.6)
  toxicLight.position.set(0, 1.65, 0)
  g.add(toxicLight)
  const hollowLight = new T.PointLight(0x4b74d8, 22, 34, 1.35)
  hollowLight.position.set(0, 4.4, HALL_R + 4.5)
  g.add(hollowLight)

  // Seeded flicker helper
  const rnd = random(808)
  const phases = waxLights.map(() => rnd() * TAU)

  function update({ t = 0, lean = 0, power = 1, curtain = 0, breath = 1 } = {}) {
    flameUniforms.uTime.value = t
    flameUniforms.uLean.value = lean
    flameUniforms.uPower.value = power
    flames.visible = power > 0.02
    halos.visible = power > 0.02
    setCurtain(curtain)
    waxLights.forEach(({ l, base }, i) => {
      const flick = 0.92 + 0.08 * sin(t * 6.8 + phases[i]) + 0.04 * sin(t * 12.3 + i * 2.1)
      l.intensity = base * power * flick * (1 + lean * 0.22)
    })
    toxicLight.intensity = 11 * (0.25 + 0.75 * power) * breath
    acidMat.emissiveIntensity = 2.2 * (0.25 + 0.75 * power) * breath
    hollowLight.intensity = 24 * curtain * breath * (0.2 + 0.8 * power)
    // Napkins flutter slightly when flames lean inward
    napkins.forEach((n, i) => {
      n.position.y = tableTopY + 0.005 + lean * 0.006 * Math.abs(sin(t * 8 + i))
    })
  }

  return {
    group: g,
    tableGroup,
    tableTopY,
    watchBox,
    agenda,
    hook,
    update,
  }
}
