// The runway's texture: markings, numbers and the centre line.
import * as THREE from 'three/webgpu'
import { rng } from '../../world/geo.js'

// ---------- airport ----------
function runwayTexture() {
  const W = 2048, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d'), r = rng(4)
  g.fillStyle = '#45494d'; g.fillRect(0, 0, W, H)
  for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${r.range(.02, .07)})`; g.fillRect(r() * W, r() * H, 3, 3) }
  g.fillStyle = 'rgba(0,0,0,.25)'
  for (let i = 0; i < 40; i++) g.fillRect(r.range(60, 400), H / 2 - 30 + r.range(-10, 10), r.range(30, 120), 6)
  g.fillStyle = '#f4f4ee'
  g.fillRect(0, 10, W, 5); g.fillRect(0, H - 15, W, 5)
  for (let x = 240; x < W - 240; x += 90) g.fillRect(x, H / 2 - 3, 50, 6)
  for (const x0 of [24, W - 84]) for (let k = 0; k < 8; k++) g.fillRect(x0, 30 + k * 26, 60, 12)
  g.font = '700 80px Rubik, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.save(); g.translate(150, H / 2); g.rotate(Math.PI / 2); g.fillText('08', 0, 0); g.restore()
  g.save(); g.translate(W - 150, H / 2); g.rotate(-Math.PI / 2); g.fillText('26', 0, 0); g.restore()
  for (const x0 of [300, W - 360]) { g.fillRect(x0, 70, 60, 22); g.fillRect(x0, H - 92, 60, 22) }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}

export { runwayTexture }
