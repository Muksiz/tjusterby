// Snigel's logo, a canvas texture.
import * as THREE from 'three/webgpu'

// the Snigel petrol station by the E18 (always there): a forecourt with a canopy over two pump islands, a shop at the
// back and a tall price sign towards the motorway; beside it the apron where the tankers deliver (SNIGEL_TANK): the
// underground tanks' lids at its edge and their vent pipes. Its logo is a yellow snail shell with a red rim (snigelLogo)
function snigelLogo(w = 256, h = 256, word = true) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  const g = cv.getContext('2d')
  g.fillStyle = '#ffd21f'; g.fillRect(0, 0, w, h)
  const s = Math.min(w, word ? h * .62 : h) / 256, cx = w / 2 + 6 * s, cy = (word ? h * .36 : h / 2) + 4 * s
  // the snail: a long red foot with two stalks, under a spiral shell
  g.fillStyle = '#e1251b'
  g.beginPath(); g.ellipse(cx - 10 * s, cy + 62 * s, 96 * s, 16 * s, 0, 0, Math.PI * 2); g.fill()
  g.lineWidth = 7 * s; g.strokeStyle = '#e1251b'; g.lineCap = 'round'
  for (const dx of [-8, 8]) { g.beginPath(); g.moveTo(cx - 88 * s, cy + 52 * s); g.lineTo(cx - 108 * s + dx * s, cy - 6 * s); g.stroke(); g.beginPath(); g.arc(cx - 108 * s + dx * s, cy - 8 * s, 6 * s, 0, Math.PI * 2); g.fill() }
  g.fillStyle = '#ffe680'; g.beginPath(); g.arc(cx + 10 * s, cy, 64 * s, 0, Math.PI * 2); g.fill()
  g.lineWidth = 9 * s; g.stroke()
  g.beginPath()
  for (let t = 0; t < Math.PI * 5.2; t += .05) { const r = 58 * s * (1 - t / (Math.PI * 5.6)); g.lineTo(cx + 10 * s + Math.cos(t) * r, cy + Math.sin(t) * r) }
  g.stroke()
  if (word) {
    g.fillStyle = '#e1251b'; g.font = `900 ${Math.round(h * .2)}px Rubik, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillText('SNIGEL', w / 2, h * .84)
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}

export { snigelLogo }
