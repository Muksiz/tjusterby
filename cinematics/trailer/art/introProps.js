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
    g.font = '700 31px Georgia, "Times New Roman", serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const R = 360,
      span = 0.6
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

  drawFront(W * 0.25, W * 0.276)
  drawSide(W * 0.5, 'EVERY DROP LOST IN THE SNOW')
  drawFront(W * 0.75, W * 0.276)
  drawSide(W * 0.04, 'AGED IN TJUSTERBY')
  drawSide(W * 0.96, 'AGED IN TJUSTERBY')
  return canvasTex(c, { repeat: true })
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
      uv.push(1.375 - i / segs, v)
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
    color: 0x739595,
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.59,
    depthWrite: false,
  })
  const heavyGlass = new T.MeshPhysicalMaterial({
    color: 0x617b7d,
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
  bottle.rotation.x = PI / 2

  // Heavy clear punt base, square chamfered body, fluted shoulder, neck, and ridged cap.
  form(bottle, squareBottleGeo(0, 0.028 * S, 0.055 * S, 0.056 * S, 32), heavyGlass)
  form(bottle, squareBottleGeo(0.026 * S, 0.212 * S, 0.056 * S, 0.056 * S, 32), glass)
  form(bottle, squareBottleGeo(0.212 * S, 0.272 * S, 0.056 * S, 0.021 * S, 32), glass)
  form(bottle, new T.CylinderGeometry(0.02 * S, 0.023 * S, 0.042 * S, 24).translate(0, 0.29 * S, 0), glass)
  // Seal the thick base of the bottle. A thin amber residue catches the
  // light inside its lower edge as the viewer sits up.
  slab(bottle, heavyGlass, 0, 0.012 * S, 0, 0.108 * S, 0.024 * S, 0.108 * S, 0.011 * S)
  oval(bottle, dregsMat, 0, 0.032 * S, 0.041 * S, 0.043 * S, 0.014 * S, 0.006 * S)
  // Wrap-around matte "Whack Daniel's" label.
  form(bottle, squareBottleGeo(0.046 * S, 0.198 * S, 0.0574 * S, 0.0574 * S, 32), labelMat)
  // Neck foil & ridged screw cap.
  form(bottle, new T.CylinderGeometry(0.0165 * S, 0.0235 * S, 0.064 * S, 24).translate(0, 0.33 * S, 0), foilMat)
  form(bottle, new T.CylinderGeometry(0.0172 * S, 0.0176 * S, 0.036 * S, 24).translate(0, 0.378 * S, 0), capMat)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * tau
    slab(bottle, capMat, 0.0178 * S * cos(a), 0.378 * S, 0.0178 * S * sin(a), 0.002 * S, 0.032 * S, 0.002 * S)
  }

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

  // The reverse is visible as the driver turns the keys in his hand.
  slab(root, finish(0x282e37, 0.37), 0, 0.004 * S, 0, 0.044 * S, 0.004 * S, 0.083 * S, 0.002 * S)
  const back = form(root, new T.CircleGeometry(0.013 * S, 28).rotateX(PI / 2), roundelMat, 0, 0.0016 * S, -0.003 * S)
  back.castShadow = false
  hoop(root, brushed, 0, 0.002 * S, -0.003 * S, 0.013 * S, 0.001 * S, 'y')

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
  return { root, ledMat, glintMat, key }
}

// A spray of spruce needles for the fine tips of each bough. The white
// corner is the solid sample used by the trunk and the snow geometry.
export function spruceTips() {
  const [canvas, g] = makeCanvas(512, 512)
  const rand = rng(531)
  function stroke(x, y, x1, y1, width, colour) {
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x1, y1)
    g.lineWidth = width
    g.strokeStyle = colour
    g.stroke()
  }
  g.lineCap = 'round'
  stroke(256, 511, 256, 42, 11, '#403b30')
  for (let i = 0; i < 27; i++) {
    const f = i / 27
    const y = 486 - 404 * f
    const sign = i % 2 ? 1 : -1
    const dx = (147 + 54 * rand()) * (1 - 0.96 * f) ** 0.6 * sign
    const dy = -Math.min(55 + rand() * 84, y - 51)
    stroke(256, y, 256 + dx, y + dy, 7, '#32443a')
    for (let k = 0; k < 18; k++) {
      const t = k / 18
      const x0 = 256 + t * dx
      const y0 = y + t * dy
      const a = Math.atan2(dy, dx) + (k % 2 ? 1 : -1) * (0.32 + rand() * 0.93)
      const len = 17 + rand() * 29
      const rime = rand()
      stroke(x0, y0, x0 + len * cos(a), y0 + len * sin(a), 5, '#354b41')
      for (let j = 0; j < 11; j++) {
        const d = len * j / 11
        const x1 = x0 + d * cos(a), y1 = y0 + d * sin(a)
        const b = a + (rand() - 0.5) * 2.45
        const size = 8 + rand() * 14
        const color = rime + rand() > 1.29 ? '#a4b8bc' : rand() < 0.4 ? '#59736a' : '#354e45'
        stroke(x1, y1, x1 + size * cos(b), y1 + size * sin(b), 2 + rand() * 2.6, color)
      }
    }
    // Break the line of powder in places, leaving the drooping ends free.
    for (let k = 0; k < 26; k++) {
      const t = 0.91 * rand()
      const x = 256 + t * dx, h = y + t * dy - 7 - rand() * 11
      stroke(x, h, x + sign * (rand() * 13), h - 9 * rand(), 4 + rand() * 21, rand() > 0.6 ? '#bfcfd6' : '#e1ebee')
    }
  }
  g.fillStyle = '#fff'
  g.fillRect(0, 0, 45, 45)
  return canvasTex(canvas)
}

// One tree per mesh. Build curved boughs and their side shoots once, then
// reuse them along the walk. Distant trees only need the main branches.
export function snowSpruceGeometry(seed, close) {
  const rand = rng(seed * 193)
  const pos = []
  const uv = []
  const tint = []
  const index = []
  const vertex = (x, y, z, color, light, u = 0.042, v = 0.958) => {
    uv.push(u, v)
    pos.push(x, y, z)
    tint.push(color[0] * light, color[1] * light, color[2] * light)
    return pos.length / 3 - 1
  }
  const bark = [0.115, 0.083, 0.054]
  const green = [0.034, 0.084, 0.057]
  const frost = [0.36, 0.47, 0.49]
  const snow = [0.83, 0.91, 1]

  for (let i = 0; i <= 10; i++) {
    const a = i * tau / 10
    const radius = 0.013 + 0.003 * rand()
    const shade = 0.68 + 0.4 * rand()
    const n = vertex(radius * cos(a), 0, radius * sin(a), bark, shade)
    vertex(0.001 * cos(a), 1.01, 0.001 * sin(a), bark, shade)
    if (i) index.push(n - 2, n - 1, n, n, n - 1, n + 1)
  }

  // A rounded snow cap sits on a darker fan of needles. The spine bends
  // under the load, then the twigs turn up again near the tip.
  function spray(x, y, z, angle, reach, drop, width, cap, big) {
    const c = cos(angle), s = sin(angle)
    const light = 0.71 + 0.29 * rand()
    const sections = big ? 5 : 3
    const sides = big ? 7 : 5
    const sag = reach * (0.09 + 0.14 * rand())
    const arc = (u) => y - drop * u - sag * sin(PI * u)
    const curl = (rand() - 0.5) * width
    for (let j = 0; j <= sections; j++) {
      const u = j / sections
      const centre = arc(u)
      const span = width * (0.64 + 0.46 * sin(PI * u)) * (1 - 0.93 * u ** 3) * (0.81 + 0.34 * rand())
      const shade = light * (0.58 + 0.45 * u)
      for (let i = 0; i < sides; i++) {
        const a = tau * i / sides
        const height = cos(a)
        const above = height > -0.24
        const powder = above && cap > 0 && j < sections
        const side = span * sin(a) + curl * u
        const h = height * (above ? 0.26 + cap : 0.52) * span
        const col = powder ? snow : above && cap === 0 ? frost : green
        const n = vertex(x + c * reach * u - s * side, centre + h, z + s * reach * u + c * side, col, shade)
        if (!j) continue
        const next = i === sides - 1 ? n - i : n + 1
        index.push(n - sides, next - sides, n, n, next - sides, next)
      }
    }
    if (!big) return
    // Each side shoot has its own pitch, roll and bowed centre line.
    for (const sign of [-1, 1]) {
      for (let k = 0; k < 5; k++) {
        const u = 0.12 + 0.164 * k + rand() * 0.08
        const len = reach * (0.29 + rand() * 0.24) * (1.21 - 0.6 * u)
        const x0 = x + c * reach * u, z0 = z + s * reach * u
        const a = angle + sign * (0.54 + 0.64 * rand())
        const roll = sign * (0.08 + rand() * 1.16)
        const span = len * (0.37 + 0.19 * rand())
        const fall = (0.08 + 0.76 * rand()) * len
        for (let j = 0; j < 3; j++) {
          const t = j / 2
          const h = arc(u) - fall * t - len * 0.13 * sin(PI * t)
          for (const side of [-1, 1]) {
            const l = span * side * cos(roll)
            const n = vertex(x0 + len * t * cos(a) - l * sin(a), h - span * side * sin(roll),
              z0 + len * t * sin(a) + l * cos(a), snow, light, (side + 1) / 2, t)
            if (j && side === 1) index.push(n - 3, n - 2, n - 1, n - 1, n - 2, n)
          }
        }
      }
    }
  }

  const tiers = close ? 20 : 15
  const skirt = 0.114 + rand() * 0.053
  for (let k = 0; k < tiers; k++) {
    const u = k / (tiers - 1)
    const y = skirt + (0.991 - skirt) * u
    const radius = (0.19 - 0.166 * u ** 1.4) * (0.83 + 0.29 * rand())
    const count = Math.round((close ? 9 : 7) - 3.5 * u)
    const first = rand() * tau
    for (let j = 0; j < count; j++) {
      const a = first + tau * (j + rand() * 0.53) / count
      const reach = radius * (0.7 + 0.49 * rand())
      const drop = reach * (0.18 + 0.29 * rand() - 0.34 * u ** 4)
      const width = reach * (close ? 0.112 : 0.24) * (0.77 + 0.52 * rand())
      const cap = rand() < 0.08 ? 0 : 0.19 + 0.47 * rand()
      spray(0, y + 0.034 * (rand() - 0.5), 0, a, reach, drop, width, cap, close)
    }
  }

  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  g.setIndex(index)
  g.computeVertexNormals()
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
