// Moving double exposures for the opening credits. Each stencil is drawn in a
// 800 × 500 field. Its camera moves independently of the three.js footage.
import { TITLE_CARDS } from './titles.js'
import { VAN } from '../../../src/assets/oil/van.js'

const ink = '#191927'
const ease = x => Math.min(1, Math.max(0, x)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, x)))
const path = (g, d, colour) => {
  g.fillStyle = colour
  g.fill(new Path2D(d))
}
function circle(g, x, y, r, colour) {
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fillStyle = colour
  g.fill()
}
function lettering(g, text, x, y, size, colour, script = false) {
  g.save()
  g.translate(x, y)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = colour
  if (script) {
    g.rotate(-.07)
    g.font = '700 ' + size + 'px Caveat'
  } else {
    g.scale(.75, 1)
    g.font = '400 ' + size + 'px "Alfa Slab One"'
  }
  g.fillText(text, 0, 0)
  g.restore()
}

// Side elevation of the mission van, nose right. The beacon and the wheels
// move against the picture printed across the body.
function van(g, t) {
  path(g, 'M12 367 L24 97 Q26 78 46 77 Q330 67 475 77 L556 99 L680 229 L764 261 Q788 272 790 355 L782 380 L23 380 Z M434 77 V57 Q435 45 448 45 H461 Q474 45 474 57 V77Z', '#fff')
  for (const x of [VAN.back, VAN.front]) circle(g, 400 + x * 146, 367, 146 * VAN.r, '#fff')
  return () => {
    path(g, 'M498 109 L546 120 L641 226 L498 226 Z M433 226 V105 L482 107 V226 Z M622 204 h40 v38 h-40Z', ink)
    path(g, 'M12 334 H187 L177 342 H12Z M305 334 H582 L577 342 H305Z M714 334 H791 V343 H717Z M435 243 h29 v7 h-29Z', ink)
    path(g, 'M742 267 l34 10 8 19 -33 -5Z', '#fff5cb')
    path(g, 'M17 221 h14 v54 h-18Z', '#ff5964')
    lettering(g, 'NÄSTE', 207, 165, 55, '#fff6db')
    circle(g, 454, 60, 10 + 5 * Math.sin(t * 11), '#ffcd6e')
    for (const axle of [VAN.back, VAN.front]) {
      const x = 400 + axle * 146
      circle(g, x, 367, 58, ink)
      circle(g, x, 367, 37, '#9180bc')
      circle(g, x, 367, 26, ink)
      for (let k = 0; k < 5; k++) {
        const a = k * Math.PI * .4 + t * 5
        circle(g, x + Math.cos(a) * 17, 367 + Math.sin(a) * 17, 4, '#ffc4a0')
      }
    }
  }
}

function hill(g, t) {
  path(g, 'M0 500 L18 452 97 430 214 332 356 278 438 272 625 354 760 451 800 500Z', '#fff')
  for (let i = 0; i < 44; i++) {
    const x = 28 + i * 17, h = 32 + 58 * Math.sin(i * 42) ** 2
    const y = 257 + .61 * Math.abs(x - 400)
    if (Math.abs(x - 400) < 70) continue
    path(g, 'M' + x + ' ' + (y - h) + ' l22 ' + h + ' h-44Z', '#fff')
  }
  return () => {
    g.strokeStyle = '#b7e7dc'
    g.lineWidth = 5
    g.stroke(new Path2D('M360 281 L393 45 H407 L440 281 M400 45 V5 M365 245 L422 153 H378 L412 82 H388 L428 209 H374 L437 275 M366 245 H435 M367 153 H433 M381 83 H419'))
    for (let i = 0; i < 3; i++) {
      const k = (t * .45 + i / 3) % 1
      g.globalAlpha = 1 - k
      for (const a of [0, Math.PI]) {
        g.beginPath()
        g.arc(400, 18, 30 + k * 182, a - .56, a + .56)
        g.stroke()
      }
    }
    g.globalAlpha = 1
    circle(g, 400, 6, 6 + 5 * Math.sin(t * 6) ** 4, '#ff756b')
    lettering(g, '104,2', 401, 244, 30, '#fff6cb')
  }
}

// The ribbed west wall, loading bay and roof bridge of Lager 5.
function store(g) {
  path(g, 'M62 167 L530 70 742 159 V474 H62Z M320 118 V84 L391 70 V107Z M674 158 H800 V183 H674Z', '#fff')
  return () => {
    path(g, 'M530 70 L742 159 V474 H530Z', '#19143755')
    path(g, 'M97 474 V376 L191 371 V474Z M85 363 L203 357 V367 L85 373Z', ink)
    g.save()
    g.transform(1, -.17, 0, 1, 342, 188)
    g.fillStyle = ink
    g.fillRect(-127, -30, 254, 60)
    lettering(g, 'LAGER 5', 0, 3, 43, '#ffddb1')
    g.restore()
    g.strokeStyle = '#17173326'
    g.lineWidth = 3
    for (let x = 70; x < 742; x += 14) {
      g.beginPath()
      g.moveTo(x, 71 + Math.abs(x - 530) * (x < 530 ? .207 : .42))
      g.lineTo(x, 474)
      g.stroke()
    }
    g.strokeStyle = '#ed988c'
    g.stroke(new Path2D('M64 167 L530 70 742 159 M530 70 V474 M707 157 V122 H800 M737 122 V158 M774 122 V158 M768 183 V474 M783 183 V474'))
  }
}

function vinyl(g, t) {
  circle(g, 400, 250, 246, '#fff')
  return () => {
    g.save()
    g.translate(400, 250)
    g.rotate(t * 3.49)
    for (let r = 93; r < 245; r += 6) {
      g.strokeStyle = r % 4 === 1 ? '#17152675' : '#fff3ce47'
      g.lineWidth = 2
      g.beginPath()
      g.arc(0, 0, r, 0, Math.PI * 2)
      g.stroke()
    }
    circle(g, 0, 0, 86, '#ef856f')
    circle(g, 0, 0, 12, ink)
    lettering(g, '33', 0, -42, 24, ink)
    lettering(g, 'A', 0, 47, 28, ink)
    g.restore()
    path(g, 'M671 72 L697 83 601 328 581 322Z', '#d2cacb')
    path(g, 'M575 300 L614 316 593 377 548 361Z', ink)
    circle(g, 683, 78, 35, '#f2b378')
    circle(g, 683, 78, 23, ink)
  }
}

function atlas(g, t) {
  path(g, 'M32 113 L257 45 515 114 758 48 V381 L515 451 257 386 32 457Z', '#fff')
  return () => {
    path(g, 'M257 45 L515 114 V451 L257 386Z', '#25254d4a')
    g.lineWidth = 5
    g.strokeStyle = '#fff4bd'
    const route = new Path2D('M97 340 Q234 195 333 272 T592 219 L685 164')
    g.setLineDash([12, 8])
    g.lineDashOffset = -t * 54
    g.stroke(route)
    g.setLineDash([])
    for (const [x, y] of [[97, 340], [685, 164]]) {
      circle(g, x, y, 18, ink)
      circle(g, x, y, 10, '#ffc386')
    }
  }
}

function cat(g, t) {
  path(g, 'M184 180 Q171 86 205 12 Q262 29 326 90 Q395 73 476 90 Q525 38 598 12 Q625 90 611 183 Q682 314 553 411 Q393 537 243 409 Q117 319 184 180Z', '#fff')
  return () => {
    path(g, 'M198 148 L211 51 292 104Z M508 104 L586 51 601 148Z M377 337 Q399 329 423 337 L400 356Z', '#f7a887')
    g.lineWidth = 4
    g.strokeStyle = '#ffddb9'
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        g.beginPath()
        g.moveTo(400 + side * 160, 320 + i * 18)
        g.quadraticCurveTo(400 + side * 257, 296 + i * 36, 400 + side * 370, 310 + i * 48 + Math.sin(t * 4) * 7)
        g.stroke()
      }
    }
  }
}

const portraits = {
  instrumental: [vinyl, 'Musik', 'Sound', -1, '#a74597', '#ffc089'],
  record: [vinyl, 'Musik', 'Journey', -1, '#a74597', '#ffc089'],
  atlas: [atlas, 'Kartdata', '© OpenStreetMap', 1, '#31768f', '#ffec9e'],
  paws: [cat, 'Larmansvarig', 'Bensa', -1, '#a4527d', '#ffcf83'],
  edvin: [van, 'Näste', 'Edvin', 1, '#7869c6', '#ffb887'],
  jerry: [hill, 'Gupiberget', 'Jerry', -1, '#429597', '#ffdc94'],
  jani: [store, 'Lager 5', 'Jani', 1, '#c45383', '#ffcc84'],
}

// Grade the moving plate before compositing it through the holes in the backdrop.
let plate
function tinted(frame, mid, light) {
  plate ??= document.createElement('canvas').getContext('2d')
  if (plate.canvas.width !== frame.width || plate.canvas.height !== frame.height) {
    plate.canvas.width = frame.width
    plate.canvas.height = frame.height
  }
  plate.save()
  plate.drawImage(frame, 0, 0)
  plate.globalCompositeOperation = 'multiply'
  plate.fillStyle = light
  plate.fillRect(0, 0, frame.width, frame.height)
  plate.globalCompositeOperation = 'screen'
  plate.globalAlpha = .47
  plate.fillStyle = mid
  plate.fillRect(0, 0, frame.width, frame.height)
  plate.restore()
  return plate.canvas
}

function portrait(g, frame, u, t, [mask, label, name, side, mid, light]) {
  g.fillStyle = ink
  g.fillRect(-640, -360, 1280, 720)
  g.save()
  const scale = .97 + .10 * u
  g.translate(side * (206 - 39 * u), mask === hill ? 35 : 17)
  g.rotate(side * (.036 - .083 * u))
  g.scale(scale, scale)
  g.translate(-400, -250)
  // Punch the outline out of the backdrop and expose the footage behind it.
  g.globalCompositeOperation = 'destination-out'
  const detail = mask(g, t)
  g.globalCompositeOperation = 'destination-over'
  g.drawImage(tinted(frame, mid, light), -82 + u * 56, -10, 952, 536)
  g.globalCompositeOperation = 'source-over'
  detail()
  g.restore()
  const x = -side * (431 - 10 * u)
  g.globalAlpha = ease(u * 7) * ease((1 - u) * 7)
  lettering(g, label, x, 11, 48, light, true)
  lettering(g, name, x, 88, mask === atlas ? 41 : 92, '#fff8ee')
  if (mask === atlas) lettering(g, 'bidragsgivare', x, 138, 35, '#fff8ee')
  if (mask === vinyl && name === 'Journey') {
    lettering(g, 'Separate Ways', x, 161, 36, '#fff8ee')
    lettering(g, '(Worlds Apart)', x, 196, 30, '#fff8ee')
  }
  g.globalAlpha = 1
}

const cast = {
  claude: ['Ett spel av', 'Claude'],
  gpt: ['Ett spel av', 'GPT'],
  gemini: ['Ett spel av', 'Gemini'],
  bensa: ['Säkerhetschef', 'Bensa'],
  ville: ['Ansvarig för trafiksäkerhet', 'Ville'],
}

export function compose(g, name, u, t, frame) {
  if (portraits[name]) return portrait(g, frame, u, t, portraits[name])
  if (frame) g.drawImage(frame, -640, -360, 1280, 720)
  if (name === 'credit') {
    g.fillStyle = '#000'
    g.fillRect(-640, -360, 1280, 720)
    g.globalAlpha = ease(u * 5) * ease((1 - u) * 5)
    g.font = '500 26.64px Inter'
    g.letterSpacing = '11.88px'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#f1efea'
    g.fillText(TITLE_CARDS[0].toUpperCase(), 5.94, 0)
  } else if (cast[name]) {
    const [job, who] = cast[name]
    const right = name === 'gemini'
    const direction = right ? -1 : 1
    const grad = g.createLinearGradient(-640 * direction, 0, 200 * direction, 0)
    grad.addColorStop(0, '#111124')
    grad.addColorStop(1, '#11112400')
    g.fillStyle = grad
    g.fillRect(-640, -360, 1280, 720)
    const x = (-407 + 20 * u) * direction, y = name === 'ville' ? -193 : 10
    g.globalAlpha = ease(u * 7) * ease((1 - u) * 7)
    lettering(g, job, x, y - 51, name === 'ville' ? 34 : 46, '#ff9792', true)
    lettering(g, who, x, y + 31, 90, '#fff7ed')
  } else if (name === 'titles') {
    g.fillStyle = 'rgba(11,10,30,.63)'
    g.fillRect(-640, -360, 1280, 720)
    const [town, game] = TITLE_CARDS[1].split(' ')
    g.save()
    g.rotate(-.075)
    lettering(g, town, 0, -32, 176 + u * 15, '#fff6e1')
    lettering(g, game, 108, 88, 161 + u * 15, '#ff837c', true)
    g.restore()
  }
}
