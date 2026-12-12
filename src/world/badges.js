import * as THREE from 'three/webgpu'

// the clubs' badges, painted here in their colours (not their real logos: keep it so). IFK: a red and blue shield on
// white; Jokerit: a round black badge with a red rim and a jester's cap, the jokers being the club's name. emblem() draws
// just the shield or the ring, centred on (x, y) and s across (in canvas pixels), for the stickers (badgeTexture, the
// dump trucks') and the big screen at SEO
export function emblem(g, k, x, y, s) {
  g.save(); g.translate(x, y)
  if (k === 'ifk') {
    // the shield: blue, a white diagonal band and a red field below it (drawn 156 by 186 round its middle)
    g.scale(s / 186, s / 186); g.translate(-118, -133)
    const shield = () => { g.beginPath(); g.moveTo(40, 40); g.lineTo(196, 40); g.lineTo(196, 130); g.quadraticCurveTo(196, 200, 118, 226); g.quadraticCurveTo(40, 200, 40, 130); g.closePath() }
    shield(); g.fillStyle = '#1d4f9a'; g.fill()
    g.save(); shield(); g.clip()
    g.fillStyle = '#c8312a'; g.beginPath(); g.moveTo(40, 226); g.lineTo(40, 150); g.lineTo(196, 80); g.lineTo(196, 226); g.fill()
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(40, 132); g.lineTo(196, 62); g.lineTo(196, 92); g.lineTo(40, 162); g.fill()
    g.restore()
    shield(); g.lineWidth = 8; g.strokeStyle = '#f2c230'; g.stroke()
    g.fillStyle = '#f2c230'; g.font = '800 40px Rubik, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★', 118, 90)
  } else {
    // a red ring, a black disc, a jester's cap with three points and bells (208 across)
    g.scale(s / 208, s / 208); g.translate(-128, -128)
    g.fillStyle = '#d63f2e'; g.beginPath(); g.arc(128, 128, 104, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#121212'; g.beginPath(); g.arc(128, 128, 86, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#f4f4f2'; g.fillRect(70, 150, 116, 26)
    const point = (x1, tx, ty, x2, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x1, 152); g.quadraticCurveTo((x1 + tx) / 2, ty + 40, tx, ty); g.quadraticCurveTo((x2 + tx) / 2, ty + 50, x2, 152); g.fill() }
    point(72, 58, 72, 118, '#d63f2e'); point(104, 128, 54, 152, '#f4f4f2'); point(138, 198, 72, 184, '#d63f2e')
    g.fillStyle = '#f2c230'; for (const [bx, by] of [[58, 72], [128, 54], [198, 72]]) { g.beginPath(); g.arc(bx, by, 10, 0, Math.PI * 2); g.fill() }
  }
  g.restore()
}

// a sticker: the emblem and the club's name on a rounded card
export function badgeTexture(k) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256
  const g = cv.getContext('2d')
  const round = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
  g.textAlign = 'center'; g.textBaseline = 'middle'
  if (k === 'ifk') {
    g.fillStyle = '#f6f4ee'; round(6, 6, 500, 244, 28); g.fill()
    g.lineWidth = 10; g.strokeStyle = '#1d4f9a'; g.stroke()
    emblem(g, 'ifk', 118, 133, 186)
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillStyle = '#1d4f9a'; g.font = '900 120px Rubik, sans-serif'; g.fillText('IFK', 352, 112)
    g.fillStyle = '#c8312a'; g.font = '700 30px Rubik, sans-serif'; g.fillText('HELSINGFORS', 352, 196)
  } else {
    g.fillStyle = '#121212'; round(6, 6, 500, 244, 28); g.fill()
    g.lineWidth = 10; g.strokeStyle = '#d63f2e'; g.stroke()
    emblem(g, 'jok', 128, 128, 208)
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillStyle = '#f4f4f2'; g.font = '800 76px Rubik, sans-serif'; g.fillText('JOKERIT', 362, 112)
    g.fillStyle = '#d63f2e'; g.font = '700 28px Rubik, sans-serif'; g.fillText('HELSINKI', 362, 186)
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}

// A 16:9 derby broadcast, also legible from the hillside behind the restaurant.
export function derbyCanvas() {
  const cv = document.createElement('canvas'); cv.width = 768; cv.height = 432
  const g = cv.getContext('2d')
  const bg = g.createLinearGradient(0, 0, 768, 180)
  for (const [stop, c] of [[0, '#144796'], [.5, '#081629'], [1, '#921e2f']]) bg.addColorStop(stop, c)
  g.fillStyle = bg; g.fillRect(0, 0, 768, 432)
  g.fillStyle = '#081423'; g.fillRect(0, 0, 768, 72); g.fillRect(0, 356, 768, 76)
  g.fillStyle = '#ffcb44'; g.fillRect(0, 70, 768, 4); g.fillRect(0, 354, 768, 4)
  g.textAlign = 'center'; g.textBaseline = 'middle'
  const label = (text, x, y, size, color = '#ffffff') => {
    g.font = '900 ' + size + 'px Rubik, sans-serif'
    g.fillStyle = color; g.fillText(text, x, y)
  }
  label('SEO   /   HELSINGFORSDERBY', 306, 36, 34)
  g.fillStyle = '#d62c42'; g.fillRect(590, 12, 158, 46)
  label('DIREKT', 669, 36, 28)
  emblem(g, 'ifk', 155, 188, 184)
  emblem(g, 'jok', 613, 188, 184)
  label('IFK', 155, 318, 56)
  label('JOKERIT', 613, 318, 52)
  label('2–2', 384, 202, 102)
  label('PERIOD 3', 384, 285, 29, '#ffcb44')
  label('HAMMARS   •   ISHOCKEY', 384, 396, 32)
  return cv
}
