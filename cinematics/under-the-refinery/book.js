// The red book on the desk in main.js: its covers and pages, and the name written in it.
// Its proportions are those of src/assets/home/redbook.js.
import * as T from 'three'
import { builder } from './builder.js'
import { batch, box, cyl, white } from '../arkivet-lib/model.js'
import { surfaceMat } from '../trailer/art/workshop.js'
import { random } from '../arkivet-lib/print.js'

const { PI, min, max } = Math
const TAU = PI * 2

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

// Photograph the same builder in his site helmet once, then mount the print on the old entry.
function portrait(renderer, page) {
  const studio = new T.Scene(), camera = new T.PerspectiveCamera(26, .8, .1, 4)
  studio.background = new T.Color(0x638196)
  const key = new T.DirectionalLight(0xffedcd, 2.1)
  key.position.set(-2, 3, 3)
  studio.add(key, new T.HemisphereLight(0xfff6ef, 0x8795a7, 1.65))
  builder(studio, 0, 0, -.16, white)
  batch(studio)
  camera.position.set(0, 1.52, 1.58)
  const target = new T.WebGLRenderTarget(320, 400, { samples: 4 })
  renderer.setRenderTarget(target)
  renderer.clear()
  renderer.render(studio, camera)
  renderer.setRenderTarget(null)
  const border = new T.Mesh(new T.PlaneGeometry(.066, .082), new T.MeshStandardMaterial({ color: 0xfff6df }))
  border.position.set(.063, .08, .002)
  border.rotation.z = -.087
  const print = new T.Mesh(new T.PlaneGeometry(.059, .074), new T.MeshStandardMaterial({ map: target.texture }))
  print.position.z = .0002
  border.add(print)
  page.add(border)
}

// Animated Red Book: hinged red cloth covers, pale label, gold ribbon, turning pages, progressive writing.
export function redBook(renderer) {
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

  const write = signature()
  function entry(g, title, job) {
    g.textAlign = 'left'
    g.fillStyle = '#202b46'
    g.font = 'bold 53px Georgia, serif'
    g.fillText(title, 135, 302)
    g.font = '48px Georgia, serif'
    g.fillText('Yrke: ' + job, 135, 418)
    g.fillText('Framtida roll', 135, 478)
  }
  const leftPageTex = canvasTex(1536, 1920, g => {
    g.scale(2, 2)
    paintRuledBase(g, 768, 960, 'N  Ä  S  T  E')
    entry(g, '§ 7   Borgå', 'byggmästare')
    write(g, 1)
    g.translate(450, 714)
    g.rotate(-.093)
    g.strokeStyle = g.fillStyle = '#962d21'
    g.lineWidth = 6
    g.strokeRect(-202, -41, 404, 82)
    g.font = 'bold 55px Rubik'
    g.textAlign = 'center'
    g.fillText('VERKSTÄLLT', 0, 20, 383)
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
  portrait(renderer, leftPageMesh)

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
    rightCanvas.tex.needsUpdate = true
    if (q === null) return // Still an empty page when the builder is chosen.
    entry(g, '§ 8   Tjusterby', 'journalist')
    const { x, y } = write(g, q)
    tip.set(rightPageMesh.position.x + (x / w - .5) * (W - .012), rightPageMesh.position.y + .0005, (y / h - .5) * (H - .018))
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
