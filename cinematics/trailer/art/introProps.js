// Movie-grade WebGL props, snow-laden Finnish spruces, and highway signs for the trailer opening sequence.
// (The BMW M5 exterior and cockpit live in ./m5.js, ported directly from the game.)
import { T, PI, tau, sin, cos, rng, node, form, slab, drum, finish } from './workshop.js'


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
