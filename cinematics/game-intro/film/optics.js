// The sign's reflective border becomes a film gate, then closes around the title.
// The journalist's four exposures are new for this film, paired on two sheets.
import { TITLE_CARDS } from './titles.js'
import { rng } from '../../../src/world/geo.js'

const clamp = x => Math.max(0, Math.min(1, x))
const ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x))
const random = rng(119)
const flakes = Array.from({ length: 580 }, () => [random(), random(), random()])
function snow(g, t, speed) {
  g.fillStyle = '#e5faff'
  for (const [a, b, d] of flakes) {
    const z = .35 + 1.8 * d ** 4
    const x = (a * 1500 + t * 9 * z) % 1500 - 750 + 14 * Math.sin(t + b * 23)
    const y = (b * 790 + t * 30 * z) % 790 - 395
    g.globalAlpha = (.2 + .34 * b) * speed
    g.beginPath()
    g.ellipse(x, y, z, z * 1.3, -.3, 0, Math.PI * 2)
    g.fill()
  }
  g.globalAlpha = 1
}
function glow(g, x, y, radius, color) {
  const spot = g.createRadialGradient(x, y, 0, x, y, radius)
  spot.addColorStop(0, color)
  spot.addColorStop(1, color.slice(0, 7) + '00')
  g.fillStyle = spot
  g.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}
function ink(g, text, y, font, color, spacing = 0) {
  g.fillStyle = color
  g.textAlign = 'center'
  g.font = font
  g.letterSpacing = spacing + 'px'
  g.fillText(text, spacing / 2, y)
}
function border(g, w, h, line, color, r = 9) {
  g.lineWidth = line
  g.strokeStyle = color
  g.beginPath()
  g.roundRect(-w / 2, -h / 2, w, h, r)
  g.stroke()
}
function enamel(g, u) {
  const k = .94 + .24 * (1 - ease(u * 6)) + .07 * u
  g.scale(k, k)
  g.rotate(-.045 + .026 * u)
  const blue = g.createLinearGradient(-300, -230, 160, 190)
  for (const [x, c] of [[0, '#126698'], [.35, '#103f7c'], [1, '#061838']]) blue.addColorStop(x, c)
  g.fillStyle = blue
  g.beginPath()
  g.roundRect(-388, -161, 776, 322, 20)
  g.fill()
  border(g, 776, 322, 10, '#0f253e', 20)
  border(g, 776, 322, 3, '#92bccc', 19)
  border(g, 750, 298, 6, '#fff3d3', 12)
  const [town, game] = TITLE_CARDS[1].split(' ')
  for (const off of [7, 0]) {
    ink(g, town, off - 8, '400 116px "Alfa Slab One"', off ? '#03152e' : '#fff3d3', -3)
    ink(g, game.toUpperCase(), off + 103, '800 90px Inter', off ? '#03152e' : '#ffba44', 21)
  }
  for (const x of [-349, 349]) for (const y of [-122, 122]) {
    for (const [d, c] of [[3, '#030e26'], [0, '#87a8b8'], [-2, '#ecfcff']]) {
      g.fillStyle = c
      g.beginPath()
      g.arc(x, y + d, d === -2 ? 3 : 6, 0, 2 * Math.PI)
      g.fill()
    }
  }
  g.save()
  g.clip(new Path2D('M-384 -153H384V153H-384Z'))
  g.globalCompositeOperation = 'screen'
  glow(g, 1900 * u - 720, -140, 320, '#9feaff91')
  g.restore()
}
export function titles(g, name, u, t) {
  if (!['sign', 'credit', 'titles'].includes(name)) return false
  if (name === 'sign') {
    const w = 177 * Math.exp(2.4 * u ** 2), h = w * .5
    g.globalAlpha = ease(4 * u)
    g.fillStyle = '#040e22'
    g.fillRect(-w / 2, -h / 2, w, h)
    border(g, w, h, 5 + 6 * u, '#dfffee')
    g.globalAlpha *= 1 - ease((u - .25) * 2.4)
    ink(g, 'Tjusterby', -w * .052, '800 ' + w * .166 + 'px Inter', '#fff8de')
    ink(g, 'Tyysteri', w * .16, '800 ' + w * .166 + 'px Inter', '#fff8de')
    g.globalAlpha = 1
    glow(g, -w / 2 + w * ease(u * 2), -h / 2, 200, '#aaffef9a')
    return true
  }
  g.fillStyle = '#040e22'
  g.fillRect(-640, -360, 1280, 720)
  glow(g, 120, -180, 680, '#0d756b7d')
  glow(g, -380, 330, 510, '#1b488a8a')
  if (name === 'credit') {
    const gap = 7 + 4 * u
    g.globalAlpha = ease(u * 6) * ease((1 - u) * 6)
    ink(g, TITLE_CARDS[0].toUpperCase(), 14, '500 37px Inter', '#fff4da', gap)
    g.globalAlpha = 1
  } else enamel(g, u)
  snow(g, t, name === 'credit' ? .4 : 1)
  return true
}

export async function photographs() {
  const sheets = await Promise.all(['warehouse', 'quay'].map(async name => {
    const img = new Image()
    img.src = new URL('../prints/' + name + '.webp', import.meta.url).href
    await img.decode()
    return img
  }))
  const ids = ['fence', 'warehouse', 'quay', 'thief']
  function expose(g, i, w) {
    const img = sheets[i >> 1], h = img.height / 2
    g.drawImage(img, 4, (i % 2) * h + 5, img.width - 8, h - 10, -w / 2, -w * 9 / 32, w, w * 9 / 16)
  }
  return (g, name, u, t) => {
    const i = ids.indexOf(name)
    if (i < 0 && name !== 'driver' && name !== 'contacts') return false
    g.fillStyle = '#090908'
    g.fillRect(-640, -360, 1280, 720)
    if (name === 'contacts') {
      g.rotate(-.19)
      g.translate(-1480 * u, 0)
      for (let k = -2; k <= 6; k++) {
        g.save()
        g.translate(k * 720, 0)
        expose(g, (k + 4) % 4, 695)
        g.fillStyle = '#e6a558'
        for (const y of [-236, 214]) for (let n = -4; n < 4; n++) g.fillRect(n * 90 + 22, y, 44, 24)
        ink(g, 'TJU   745     ◆     ' + (k + 12), 210, '800 13px Inter', '#d78646', 2)
        g.restore()
      }
    } else {
      const dt = t % .5
      if (name === 'driver') g.translate(0, 194)
      expose(g, i < 0 ? 3 : i, i < 0 ? 2330 - 340 * u : 1290 + 62 * u)
      if (u < .16) {
        g.globalAlpha = .39 * Math.exp(-dt * 26)
        g.fillStyle = '#fff4d8'
        g.fillRect(-1000, -690, 2000, 1380)
      }
    }
    return true
  }
}
