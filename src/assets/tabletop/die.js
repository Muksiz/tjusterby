// A die's faces.
import { standardMat } from '../../world/material.js'
import { canvas, tex } from './canvas.js'

// ---------- dice ----------
const PIPS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]] }
function dieFace(n) {
  const S = 256, cv = canvas(S), g = cv.getContext('2d')
  const bg = g.createRadialGradient(S / 2, S / 2, S * .1, S / 2, S / 2, S * .75)
  bg.addColorStop(0, '#f7f3ea'); bg.addColorStop(1, '#e4dccb')
  g.fillStyle = bg; g.fillRect(0, 0, S, S)
  for (const [i, j] of PIPS[n]) {
    const x = S * (.25 + i * .25), y = S * (.25 + j * .25), r = S * (n === 1 ? .13 : .085)
    const pg = g.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r)
    pg.addColorStop(0, n === 1 ? '#7a120e' : '#000'); pg.addColorStop(1, n === 1 ? '#c22a22' : '#3a3530')
    g.fillStyle = pg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
  }
  return standardMat({ map: tex(cv), roughness: .28 })
}

export { dieFace }
