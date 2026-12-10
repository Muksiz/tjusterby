// A play-money note.
import { rng } from '../../world/geo.js'
import { canvas, tex } from './canvas.js'

// ---------- play money ----------
function note(value, ink, tint) {
  const W = 512, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d'), r = rng(value)
  g.fillStyle = tint; g.fillRect(0, 0, W, H)
  // guilloche: fine interlaced waves
  g.strokeStyle = ink; g.lineWidth = 1
  for (let k = 0; k < 14; k++) {
    g.globalAlpha = .13; g.beginPath()
    for (let x = 0; x <= W; x += 4) { const y = H / 2 + Math.sin(x * .03 + k * .45) * (60 + k * 4) * Math.sin(x * .007 + k); x ? g.lineTo(x, y) : g.moveTo(x, y) }
    g.stroke()
  }
  g.globalAlpha = 1
  g.lineWidth = 6; g.strokeRect(10, 10, W - 20, H - 20); g.lineWidth = 2; g.strokeRect(20, 20, W - 40, H - 40)
  // the oval with a manor house in it
  g.save(); g.translate(W * .62, H * .52); g.scale(1.4, 1)
  g.beginPath(); g.arc(0, 0, 58, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.45)'; g.fill(); g.lineWidth = 2; g.stroke()
  g.restore()
  g.fillStyle = ink
  g.fillRect(W * .62 - 44, H * .52 - 6, 88, 34)
  g.beginPath(); g.moveTo(W * .62 - 52, H * .52 - 6); g.lineTo(W * .62, H * .52 - 38); g.lineTo(W * .62 + 52, H * .52 - 6); g.fill()
  g.fillStyle = tint
  for (let i = 0; i < 5; i++) g.fillRect(W * .62 - 36 + i * 16, H * .52 + 2, 8, 10)
  g.fillRect(W * .62 - 5, H * .52 + 14, 10, 14)
  g.fillStyle = ink; g.textBaseline = 'middle'
  g.font = '800 64px "Alfa Slab One", Georgia, serif'
  g.textAlign = 'left'; g.fillText(value, 34, 66)
  g.textAlign = 'right'; g.fillText(value, W - 34, H - 58)
  g.textAlign = 'left'; g.font = '700 22px Rubik, sans-serif'; g.fillText('TJUSTERBY SPARBANK', 36, 128)
  g.font = '500 15px Rubik, sans-serif'; g.fillText(`${value} EURO · SPELPENGAR`, 36, 154)
  g.fillText('Inget lagligt betalningsmedel', 36, 176)
  g.font = '500 13px Rubik, sans-serif'; g.fillText(`№ ${String(Math.floor(r() * 9e6 + 1e6))}`, 36, H - 40)
  return tex(cv, 4)
}

export { note }
