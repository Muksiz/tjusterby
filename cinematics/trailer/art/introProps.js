// Movie-grade WebGL props, snow-laden Finnish spruces, and highway signs for the trailer opening sequence.
// (The BMW M5 exterior and cockpit live in ./m5.js, ported directly from the game.)
import { T, PI, tau, sin, cos, rng, node, form, slab, drum, oval, hoop, finish, lit } from './workshop.js'


function makeCanvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}

function canvasTex(c, { srgb = true, repeat = false } = {}) {
  const t = new T.CanvasTexture(c)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  return t
}

// Soft radial glow texture for hazard indicators, headlight flares, and key fob glint.
export function radialGlowTex(stops) {
  const [c, g] = makeCanvas(128, 128)
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [k, col] of stops) gr.addColorStop(k, col)
  g.fillStyle = gr
  g.fillRect(0, 0, 128, 128)
  return canvasTex(c)
}

// Procedural BMW roundel texture (crisp at macro close-up on key fob, bonnet, and steering wheel).
function roundelTex() {
  const [c, g] = makeCanvas(256, 256)
  const cx = 128,
    cy = 128
  g.fillStyle = '#d4dce4'
  g.beginPath()
  g.arc(cx, cy, 124, 0, tau)
  g.fill()
  g.fillStyle = '#0c0f14'
  g.beginPath()
  g.arc(cx, cy, 114, 0, tau)
  g.fill()
  g.fillStyle = '#d8e0e8'
  g.beginPath()
  g.arc(cx, cy, 74, 0, tau)
  g.fill()
  for (let q = 0; q < 4; q++) {
    g.fillStyle = q % 2 === 0 ? '#1c69d4' : '#f4f8fc'
    g.beginPath()
    g.moveTo(cx, cy)
    g.arc(cx, cy, 69, q * (PI / 2), (q + 1) * (PI / 2))
    g.closePath()
    g.fill()
  }
  return canvasTex(c)
}

// ---------- 1. High-detail empty "Whack Daniel's" whiskey bottle ----------
function whackLabelTex() {
  const W = 1024,
    H = 512,
    [c, g] = makeCanvas(W, H)
  g.fillStyle = '#0d0e10'
  g.fillRect(0, 0, W, H)

  // Subtle paper grain so close-up lighting reveals matte printed paper texture.
  const r = rng(701)
  for (let i = 0; i < 4000; i++) {
    const v = 10 + Math.floor(r() * 14)
    g.fillStyle = `rgb(${v},${v},${v + 1})`
    g.fillRect(r() * W, r() * H, 2, 2)
  }

  function drawFront(cx, fw) {
    const x0 = cx - fw * 0.45,
      x1 = cx + fw * 0.45,
      y0 = 26,
      y1 = H - 26
    g.strokeStyle = '#f2eee4'
    g.lineWidth = 5
    g.strokeRect(x0, y0, x1 - x0, y1 - y0)
    g.lineWidth = 2
    g.strokeRect(x0 + 10, y0 + 10, x1 - x0 - 20, y1 - y0 - 20)

    g.lineWidth = 2.5
    for (const [px, py, sx, sy] of [
      [x0 + 14, y0 + 14, 1, 1],
      [x1 - 14, y0 + 14, -1, 1],
      [x0 + 14, y1 - 14, 1, -1],
      [x1 - 14, y1 - 14, -1, -1],
    ]) {
      g.beginPath()
      g.moveTo(px, py + sy * 28)
      g.quadraticCurveTo(px, py, px + sx * 28, py)
      g.stroke()
    }

    const title = "WHACK DANIEL'S"
    g.save()
    g.fillStyle = '#f6f2e8'
    g.font = '700 44px Georgia, "Times New Roman", serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const R = 360,
      span = 0.78
    for (let i = 0; i < title.length; i++) {
      const a = -span * 0.5 + (i / (title.length - 1)) * span
      g.save()
      g.translate(cx + sin(a) * R, 114 + R - cos(a) * R)
      g.rotate(a * 0.92)
      g.fillText(title[i], 0, 0)
      g.restore()
    }
    g.restore()

    g.strokeStyle = '#f2eee4'
    g.lineWidth = 3
    g.beginPath()
    g.ellipse(cx, 204, 88, 42, 0, 0, tau)
    g.stroke()
    g.lineWidth = 1.5
    g.beginPath()
    g.ellipse(cx, 204, 81, 36, 0, 0, tau)
    g.stroke()

    g.fillStyle = '#f4f0e6'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '700 15px Georgia, serif'
    g.fillText('OLD', cx, 184)
    g.font = '700 32px Georgia, serif'
    g.fillText('No.7', cx, 206)
    g.font = '700 13px Georgia, serif'
    g.fillText('BRAND', cx, 227)

    g.font = '600 13px Inter, sans-serif'
    g.fillText('QUALITY', cx, 266)
    g.font = 'italic 700 38px Georgia, "Times New Roman", serif'
    g.fillText('Tjusterby', cx, 300)
    g.font = '700 17px Inter, sans-serif'
    g.fillText('SOUR MASH', cx, 330)
    g.font = '800 38px Georgia, serif'
    g.fillText('WHISKEY', cx, 366)

    g.font = '600 11px Inter, sans-serif'
    g.fillStyle = '#dcd7cc'
    g.fillText('DISTILLED AND BOTTLED BY', cx, 400)
    g.font = '700 13px Georgia, serif'
    g.fillText('WHACK DANIEL DISTILLERY', cx, 417)
    g.font = '600 11px Inter, sans-serif'
    g.fillText('TJUSTERBY, NYLAND · FINLAND', cx, 434)
    g.font = '700 13px Inter, sans-serif'
    g.fillStyle = '#f4f0e6'
    g.fillText('40% ALC/VOL  80 PROOF  1L', cx, 458)
  }

  function drawSide(cx, text) {
    g.save()
    g.translate(cx, H / 2)
    g.rotate(-PI / 2)
    g.fillStyle = '#e8e3d8'
    g.font = '600 17px Inter, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(text, 0, 0)
    g.restore()
  }

  drawFront(W * 0.25, W * 0.42)
  drawSide(W * 0.5, 'EVERY DROP LOST IN THE SNOW')
  drawFront(W * 0.75, W * 0.42)
  drawSide(W * 0.04, 'AGED IN TJUSTERBY')
  drawSide(W * 0.96, 'AGED IN TJUSTERBY')
  return canvasTex(c)
}

function neckFoilTex() {
  const [c, g] = makeCanvas(256, 128)
  g.fillStyle = '#111317'
  g.fillRect(0, 0, 256, 128)
  g.fillStyle = '#ece5d6'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  for (const cx of [64, 192]) {
    g.font = '700 13px Georgia, serif'
    g.fillText('OLD', cx, 42)
    g.font = '700 24px Georgia, serif'
    g.fillText('No.7', cx, 66)
    g.font = '700 12px Georgia, serif'
    g.fillText('BRAND', cx, 88)
  }
  return canvasTex(c)
}

function squareBottleGeo(h0, h1, r0, r1, segs = 32) {
  const pos = [],
    uv = [],
    idx = []
  const ring = (y, r, v) => {
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * tau + PI / 4
      const ca = cos(a),
        sa = sin(a)
      const sc = 1 / Math.pow(Math.pow(Math.abs(ca), 4) + Math.pow(Math.abs(sa), 4), 0.25)
      pos.push(ca * sc * r, y, sa * sc * r)
      uv.push(i / segs, v)
    }
  }
  ring(h0, r0, 0)
  ring(h1, r1, 1)
  const stride = segs + 1
  for (let i = 0; i < segs; i++) {
    const a = i,
      b = i + 1,
      c = i + stride,
      d = c + 1
    idx.push(a, c, b, b, c, d)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export function whiskeyBottle(parent) {
  const root = node(parent)
  const S = 1.18
  const glass = new T.MeshPhysicalMaterial({
    color: 0xdbe8ea,
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  })
  const heavyGlass = new T.MeshPhysicalMaterial({
    color: 0xc2d6dc,
    roughness: 0.14,
    metalness: 0.06,
    clearcoat: 1,
    transparent: true,
    opacity: 0.65,
  })
  const dregsMat = new T.MeshPhysicalMaterial({
    color: 0xa84f10,
    roughness: 0.16,
    metalness: 0.05,
    transparent: true,
    opacity: 0.62,
  })
  const labelMat = finish(0xffffff, 0.78, 0.02, { map: whackLabelTex() })
  const foilMat = finish(0xffffff, 0.4, 0.18, { map: neckFoilTex() })
  const capMat = finish(0x16191e, 0.42, 0.16)

  const bottle = node(root, 0, 0.058 * S, 0)
  bottle.rotation.set(PI / 2, 0, 0.22)

  // Heavy clear punt base, square chamfered body, fluted shoulder, neck, and ridged cap.
  form(bottle, squareBottleGeo(0, 0.028 * S, 0.055 * S, 0.056 * S, 32), heavyGlass)
  form(bottle, squareBottleGeo(0.026 * S, 0.212 * S, 0.056 * S, 0.056 * S, 32), glass)
  form(bottle, squareBottleGeo(0.212 * S, 0.272 * S, 0.056 * S, 0.021 * S, 32), glass)
  form(bottle, new T.CylinderGeometry(0.02 * S, 0.023 * S, 0.042 * S, 24).translate(0, 0.29 * S, 0), glass)
  // Tiny amber puddle of leftover whiskey pooled on the lower wall.
  slab(bottle, dregsMat, 0, 0.036 * S, 0.024 * S, 0.086 * S, 0.014 * S, 0.044 * S, 0.004 * S)
  // Wrap-around matte "Whack Daniel's" label.
  form(bottle, squareBottleGeo(0.046 * S, 0.198 * S, 0.0574 * S, 0.0574 * S, 32), labelMat)
  // Neck foil & ridged screw cap.
  form(bottle, new T.CylinderGeometry(0.0165 * S, 0.0235 * S, 0.064 * S, 24).translate(0, 0.33 * S, 0), foilMat)
  form(bottle, new T.CylinderGeometry(0.0172 * S, 0.0176 * S, 0.036 * S, 24).translate(0, 0.378 * S, 0), capMat)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * tau
    slab(bottle, capMat, 0.0178 * S * cos(a), 0.378 * S, 0.0178 * S * sin(a), 0.002 * S, 0.032 * S, 0.002 * S)
  }

  // Smooth organic windblown snow drift tucked softly around the half-buried bottle.
  const snowMat = finish(0xcad9ec, 0.94, 0.01)
  oval(root, snowMat, -0.02, 0.004, 0.03, 0.22, 0.022, 0.26)
  oval(root, snowMat, 0.06, 0.008, -0.07, 0.14, 0.02, 0.16)
  return root
}

// ---------- 2. High-detail BMW M-series key fob & keyring ----------
export function carKeys(parent) {
  const root = node(parent)
  const S = 1.35
  const matteBlack = finish(0x14171d, 0.42, 0.18)
  const brushed = finish(0xd2dce6, 0.22, 0.88)
  const chrome = finish(0xe4ecf4, 0.14, 0.95)
  const brassKey = finish(0xcfb97a, 0.28, 0.85)
  const roundelMat = finish(0xffffff, 0.24, 0.35, { map: roundelTex() })

  // Main sculpted fob housing & silver side rails.
  slab(root, matteBlack, 0, 0.013 * S, 0, 0.052 * S, 0.016 * S, 0.096 * S, 0.005 * S)
  slab(root, brushed, 0, 0.013 * S, 0, 0.059 * S, 0.011 * S, 0.085 * S, 0.004 * S)
  slab(root, finish(0x0d1015, 0.32, 0.22), 0, 0.021 * S, 0, 0.038 * S, 0.005 * S, 0.078 * S, 0.002 * S)
  // BMW M tri-color stripes on the lower bevel.
  slab(root, finish(0x4aa8e0, 0.3, 0.2), -0.012 * S, 0.023 * S, 0.033 * S, 0.011 * S, 0.004 * S, 0.018 * S)
  slab(root, finish(0x1d3f8f, 0.3, 0.2), 0, 0.023 * S, 0.033 * S, 0.011 * S, 0.004 * S, 0.018 * S)
  slab(root, finish(0xd4222c, 0.3, 0.2), 0.012 * S, 0.023 * S, 0.033 * S, 0.011 * S, 0.004 * S, 0.018 * S)
  // Metallic buttons + crisp BMW roundel center lock button.
  slab(root, chrome, 0, 0.024 * S, -0.023 * S, 0.024 * S, 0.003 * S, 0.011 * S)
  slab(root, chrome, 0, 0.024 * S, 0.015 * S, 0.024 * S, 0.003 * S, 0.011 * S)
  const badge = form(root, new T.CircleGeometry(0.0115 * S, 24).rotateX(-PI / 2), roundelMat, 0, 0.0252 * S, -0.004 * S)
  badge.castShadow = false

  // Chrome split keyring & brass house key hanging off the ring.
  hoop(root, chrome, 0, 0.011 * S, -0.064 * S, 0.022 * S, 0.0032 * S, 'y')
  const key = node(root, 0.018 * S, 0.01 * S, -0.084 * S)
  key.rotation.y = -0.52
  drum(key, brassKey, 0, 0, 0, 0.012 * S, 0.0035 * S)
  slab(key, brassKey, 0, 0, -0.028 * S, 0.007 * S, 0.003 * S, 0.044 * S)
  for (let i = 0; i < 4; i++) slab(key, brassKey, 0.004 * S, 0, -0.016 * S - i * 0.008 * S, 0.004 * S, 0.003 * S, 0.004 * S)

  // Blinking subtle cool-cyan key fob LED + soft moonlight glint sprite so it catches the eye in the storm.
  const ledMat = lit(0x88d8ff, 3.2)
  oval(root, ledMat, 0.014 * S, 0.025 * S, -0.036 * S, 0.0055 * S)
  const glintTex = radialGlowTex([
    [0, 'rgba(215,242,255,0.95)'],
    [0.25, 'rgba(130,205,255,0.45)'],
    [1, 'rgba(80,150,255,0)'],
  ])
  const glintMat = new T.SpriteMaterial({
    map: glintTex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const glint = new T.Sprite(glintMat)
  glint.position.set(0.01 * S, 0.035 * S, -0.02 * S)
  glint.scale.setScalar(0.18 * S)
  root.add(glint)
  return { root, ledMat, glintMat }
}

// ---------- 3. Heavily snow-laden Finnish spruce geometry ----------
// Layered drooping conifer boughs with dark Nordic spruce needles underneath and thick sculpted snow cushions on top.
export function snowSpruceGeometry(seed) {
  const rand = rng(seed * 193)
  const at = [],
    tint = [],
    normals = []

  const quad = (a, b, c, d, n, colA, colB) => {
    for (const [v, col] of [
      [a, colA],
      [b, colA],
      [c, colB],
      [a, colA],
      [c, colB],
      [d, colB],
    ]) {
      at.push(...v)
      normals.push(...n)
      tint.push(...col)
    }
  }

  // Dark furrowed spruce trunk.
  const trunkR = 0.028
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * tau,
      b = ((i + 1) / 8) * tau
    const ca = cos(a),
      sa = sin(a),
      cb = cos(b),
      sb = sin(b)
    const n = [cos((a + b) * 0.5), 0.1, sin((a + b) * 0.5)]
    quad(
      [ca * trunkR * 1.4, 0, sa * trunkR * 1.4],
      [cb * trunkR * 1.4, 0, sb * trunkR * 1.4],
      [cb * trunkR * 0.25, 0.94, sb * trunkR * 0.25],
      [ca * trunkR * 0.25, 0.94, sa * trunkR * 0.25],
      n,
      [0.08, 0.06, 0.05],
      [0.11, 0.08, 0.06],
    )
  }

  // 17 dense tiers of snow-heavy drooping boughs from base to spire tip.
  const tiers = 17
  for (let k = 0; k < tiers; k++) {
    const u = k / (tiers - 1)
    const y = 0.09 + 0.88 * u
    const radius = 0.29 * (1 - 0.88 * u ** 0.85) * (0.88 + 0.24 * rand())
    const count = Math.max(5, Math.round(9 - 4 * u))
    for (let j = 0; j < count; j++) {
      const a = (j / count) * tau + k * 0.85 + (rand() - 0.5) * 0.35
      const s = sin(a),
        c = cos(a)
      const reach = radius * (0.85 + 0.3 * rand())
      const droop = 0.075 * (1 - 0.55 * u) + 0.025 * rand()
      const w = reach * 0.34
      const tip = [reach * s, y - droop, reach * c]
      const mid = [reach * 0.45 * s, y - droop * 0.35, reach * 0.45 * c]
      const lBase = [mid[0] - w * c, mid[1] - 0.015, mid[2] + w * s]
      const rBase = [mid[0] + w * c, mid[1] - 0.015, mid[2] - w * s]
      const core = [0, y + 0.02, 0]

      // Dark evergreen needle underside & flanks.
      const gVar = 0.78 + 0.35 * rand()
      const innerCol = [0.025 * gVar, 0.055 * gVar, 0.04 * gVar]
      const tipCol = [0.05 * gVar, 0.11 * gVar, 0.07 * gVar]
      quad(core, lBase, tip, rBase, [s * 0.35, -0.8, c * 0.35], innerCol, tipCol)

      // Thick cold-blue-white snow cushion resting on top of each bough!
      const snowLift = 0.024 * (1 - 0.45 * u)
      const sCore = [0, y + 0.026, 0]
      const sL = [mid[0] - w * 0.86 * c, mid[1] + snowLift * 0.55, mid[2] + w * 0.86 * s]
      const sR = [mid[0] + w * 0.86 * c, mid[1] + snowLift * 0.55, mid[2] - w * 0.86 * s]
      const sTip = [tip[0] * 0.94, tip[1] + snowLift * 0.4, tip[2] * 0.94]
      const sv = 0.82 + 0.18 * rand()
      quad(sCore, sR, sTip, sL, [s * 0.25, 0.94, c * 0.25], [0.74 * sv, 0.82 * sv, 0.92 * sv], [0.9 * sv, 0.95 * sv, 1.0 * sv])
    }
  }

  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  return g
}

// ---------- 4. Finnish Highway Signs ("Borgå 70 km E18", winter 80/100, elk) ----------
function highwaySignTex({ text = 'Borgå', dist = '70 km', route = 'E18', arrow = 'ramp' }) {
  const W = 1024,
    H = 512,
    [c, g] = makeCanvas(W, H)
  g.fillStyle = '#007a4d'
  g.fillRect(0, 0, W, H)

  g.strokeStyle = '#f3f6f4'
  g.lineWidth = 18
  g.beginPath()
  g.roundRect(20, 20, W - 40, H - 40, 34)
  g.stroke()

  // Finnish motorway icon
  g.save()
  g.translate(110, 118)
  g.fillStyle = '#f3f6f4'
  g.beginPath()
  g.moveTo(-42, 46)
  g.lineTo(-14, 46)
  g.lineTo(-6, -42)
  g.lineTo(-18, -42)
  g.closePath()
  g.fill()
  g.beginPath()
  g.moveTo(42, 46)
  g.lineTo(14, 46)
  g.lineTo(6, -42)
  g.lineTo(18, -42)
  g.closePath()
  g.fill()
  g.fillRect(-52, -16, 104, 15)
  g.fillStyle = '#007a4d'
  g.fillRect(-52, -1, 104, 6)
  g.restore()

  // E18 shield
  g.save()
  g.fillStyle = '#008c55'
  g.strokeStyle = '#f3f6f4'
  g.lineWidth = 8
  g.beginPath()
  g.roundRect(205, 74, 156, 86, 16)
  g.fill()
  g.stroke()
  g.fillStyle = '#f6faf7'
  g.font = '700 58px Rubik, Inter, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(route, 283, 120)
  g.restore()

  g.fillStyle = '#f8fbf9'
  g.textAlign = 'left'
  g.textBaseline = 'middle'
  g.font = '700 132px Rubik, Inter, sans-serif'
  g.fillText(text, 76, 308)

  g.textAlign = 'right'
  g.font = '600 108px Rubik, Inter, sans-serif'
  g.fillText(dist, 800, 312)

  g.save()
  g.translate(892, 268)
  if (arrow === 'ramp') g.rotate(0.42)
  g.fillStyle = '#f8fbf9'
  g.beginPath()
  g.moveTo(0, -108)
  g.lineTo(54, -22)
  g.lineTo(22, -22)
  g.lineTo(22, 106)
  g.lineTo(-22, 106)
  g.lineTo(-22, -22)
  g.lineTo(-54, -22)
  g.closePath()
  g.fill()
  g.restore()

  // Frost speckles along the upper rim
  const rd = rng(70)
  g.fillStyle = 'rgba(240, 246, 252, .85)'
  for (let i = 0; i < 65; i++) {
    g.beginPath()
    g.arc(24 + rd() * (W - 48), 6 + rd() * 18, 4 + rd() * 9, 0, tau)
    g.fill()
  }
  return canvasTex(c)
}

function speedSignTex(value = 80) {
  const S = 512,
    [c, g] = makeCanvas(S, S)
  g.clearRect(0, 0, S, S)
  g.fillStyle = '#e8eaec'
  g.beginPath()
  g.arc(S / 2, S / 2, S / 2 - 4, 0, tau)
  g.fill()
  g.fillStyle = '#c8202a'
  g.beginPath()
  g.arc(S / 2, S / 2, S / 2 - 16, 0, tau)
  g.fill()
  g.fillStyle = '#f4c518'
  g.beginPath()
  g.arc(S / 2, S / 2, S / 2 - 72, 0, tau)
  g.fill()
  g.fillStyle = '#141414'
  g.font = '700 200px Rubik, Inter, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.save()
  g.translate(S / 2, S / 2 + 8)
  g.scale(value >= 100 ? 0.76 : 0.88, 1)
  g.fillText(String(value), 0, 0)
  g.restore()
  return canvasTex(c)
}

export function highwaySigns(parent, signs) {
  const group = node(parent)
  const postMat = finish(0x8a939c, 0.5, 0.65)
  const backMat = finish(0x5e666e, 0.65, 0.4)
  const snowCap = finish(0xeef4fb, 0.86)
  for (const s of signs) {
    const g = node(group, s.x, s.y, s.z)
    g.rotation.y = s.heading - PI / 2
    if (s.kind === 'highway') {
      const w = 4.9,
        h = 2.45,
        lift = 2.55
      const tex = highwaySignTex(s)
      const face = finish(0xffffff, 0.36, 0.08, {
        map: tex,
        emissiveMap: tex,
        emissive: new T.Color(0x9ec0ae),
        emissiveIntensity: 0.35,
      })
      form(g, new T.PlaneGeometry(w, h), face, 0, lift + h / 2, 0.05)
      slab(g, backMat, 0, lift + h / 2, 0, w + 0.08, h + 0.08, 0.07)
      slab(g, snowCap, 0, lift + h + 0.07, 0.02, w + 0.04, 0.12, 0.16, 0.04)
      for (const px of [-1.45, 1.45]) drum(g, postMat, px, (lift + h - 0.5) / 2, -0.08, 0.095, lift + h)
    } else if (s.kind === 'speed') {
      const r = 0.62,
        lift = 2.15
      const tex = speedSignTex(s.value)
      const face = finish(0xffffff, 0.42, 0.04, {
        map: tex,
        emissiveMap: tex,
        emissive: new T.Color(0xc8b87a),
        emissiveIntensity: 0.09,
        transparent: true,
        alphaTest: 0.3,
      })
      form(g, new T.CircleGeometry(r, 28), face, 0, lift, 0.04)
      form(g, new T.CircleGeometry(r, 28).rotateY(PI), backMat, 0, lift, 0.01)
      drum(g, postMat, 0, lift / 2, -0.03, 0.058, lift + 0.2)
    }
  }
  return group
}
