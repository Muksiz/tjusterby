// Moving double exposures and credits for the opening sequence. Each stencil is
// drawn in an 800 × 500 field; its camera moves independently of the three.js footage.
import { curveX, curveY } from './claude.js'
import { GEM_AT, GEMINI_AT, GEMINI_SECONDS } from './edit.js'

const ink = '#191927'
const ease = x => Math.min(1, Math.max(0, x)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, x)))
// Every credit shows what was done first and, after a short beat, who did it. Both leave together.
const leave = u => ease((1 - u) * 7)
const roleAlpha = u => ease(u * 7) * leave(u)
const nameAlpha = u => ease((u - .22) / .12) * leave(u)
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
function lettering(g, text, x, y, size, colour, script = false, glow = null) {
  g.save()
  g.translate(x, y)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = colour
  if (script) {
    g.rotate(-.07)
    g.font = '700 ' + size + 'px Caveat'
    g.shadowColor = glow ?? colour
    g.shadowBlur = 16
  } else {
    g.scale(.75, 1)
    g.font = '400 ' + size + 'px "Alfa Slab One"'
    if (glow) {
      g.shadowColor = glow
      g.shadowBlur = 14
    }
  }
  g.fillText(text, 0, 0)
  g.restore()
}

// Side elevation of a coupled two-car TR Sm3 Pendolino high-speed train
// (trailing car + bellows gangway + aerodynamic `lok` driving nose) on a ballasted sleeper track.
// The trailing car and the track run out of the frame on the left.
function trSm3(g, t) {
  // Trailing passenger carriage (left, to x = 268) + sleek leading Pendolino nose (right, x = 294..788).
  path(g, 'M-160 342 V210 H260 Q268 210 268 220 V342 Z', '#fff')
  path(g, 'M294 342 V220 Q294 210 306 210 H584 Q634 210 682 246 L776 304 Q792 316 786 334 Q782 344 762 344 H294 Z', '#fff')
  // Slight recessed articulated gangway bellows coupling the two cars.
  path(g, 'M264 224 H298 V336 H264 Z', '#fff')
  return () => {
    // Dark corrugated accordion bellows joint between the two coupled cars!
    path(g, 'M268 214 H294 V342 H268 Z', ink)
    g.strokeStyle = '#6c6892'
    g.lineWidth = 2
    for (let x = 273; x <= 289; x += 5) {
      g.beginPath(); g.moveTo(x, 220); g.lineTo(x, 336); g.stroke()
    }
    // The green band runs low along both cars and round the nose, with the headlamp just above it.
    path(g, 'M-160 304 H268 V324 H-160 Z M294 304 H776 Q788 312 787.5 324 H294 Z', '#4fab79a6')
    path(g, 'M733 283 L764 301 H744 Q733 296 733 283 Z', '#fff5cb')
    // Separate windows with rounded corners, as on the real train.
    g.fillStyle = ink
    g.beginPath()
    for (const x of [-142, -76, -10, 56, 122, 364, 430, 496, 562]) g.roundRect(x, 236, 50, 36, 8)
    g.fill()
    // Raked windscreen in profile and the driver's side window behind it.
    path(g, 'M640 230 Q664 240 682 252 L722 277 H690 Q664 264 640 230 Z', ink)
    // Entry doors at the ends, with a window each.
    g.strokeStyle = 'rgba(25,25,39,.65)'
    g.lineWidth = 3
    for (const x of [206, 308]) {
      g.beginPath()
      g.roundRect(x, 226, 40, 112, 6)
      g.stroke()
      g.beginPath()
      g.roundRect(x + 11, 238, 18, 40, 6)
      g.fill()
    }
    running(g)
    // Rail, sleepers and ballast.
    path(g, 'M-160 380 H960 V398 H-160 Z', '#2a2745')
    const shift = (t * 210) % 28
    g.fillStyle = '#5d5786'
    for (let sx = -160 - shift; sx < 960; sx += 28) g.fillRect(sx, 377, 15, 8)
    path(g, 'M-160 372 H960 V377 H-160 Z', '#b4aed4')
  }
}

// What a Pendolino has below its body, from the side: a skirt of equipment boxes close to the rail, open only for the bogies,
// whose wheels go up behind the body's edge. The wheelbase and wheels are to the body's scale (2.7 m and .89 m).
const BOGIES = [118, 408, 640]
function running(g) {
  const under = '#3b3760', frame = '#666092'
  // (skirts between the bogies, and the plough under the nose)
  path(g, 'M-160 342 H36 L28 362 H-160 Z M200 342 H268 V360 H208 Z M294 342 H326 L318 360 H294 Z M490 342 H558 L550 362 H498 Z', under)
  path(g, 'M722 342 H771 Q766 364 744 366 H732 Z', under)
  g.strokeStyle = ink
  g.lineWidth = 2
  g.stroke(new Path2D('M-102 344 V362 M-46 344 V362 M4 344 V362 M236 344 V360 M524 344 V362'))
  g.save()
  g.beginPath()
  g.rect(-160, 342, 1120, 40)
  g.clip()
  for (const cx of BOGIES) {
    for (const x of [cx - 54, cx + 54]) {
      circle(g, x, 353, 19, '#9f94c4')
      circle(g, x, 353, 14.5, '#77709f')
    }
    // Frame over the axles, axle boxes and the air spring in the middle.
    path(g, `M${cx - 74} 346 H${cx + 74} V352 H${cx + 34} L${cx + 24} 360 H${cx - 24} L${cx - 34} 352 H${cx - 74} Z`, frame)
    path(g, `M${cx - 13} 342 H${cx + 13} V350 H${cx - 13} Z`, '#8a83b4')
    for (const x of [cx - 54, cx + 54]) {
      circle(g, x, 353, 6.5, ink)
      circle(g, x, 353, 3.5, '#b4aed4')
    }
  }
  g.restore()
}

// Finnish 3-aspect traffic signal silhouette for Jerry: Trafik, with cycling lamps.
function signal(g, _t, u) {
  path(g, 'M304 26 Q304 6 326 6 H474 Q496 6 496 26 V374 Q496 394 474 394 H424 V640 H376 V394 H326 Q304 394 304 374 Z', '#fff')
  // Side lamp visors giving an unmistakable traffic-light contour.
  for (const y of [82, 200, 318]) {
    path(g, `M246 ${y - 34} Q276 ${y - 46} 308 ${y - 38} V${y + 24} Q276 ${y + 8} 252 ${y - 6} Z`, '#fff')
    path(g, `M554 ${y - 34} Q524 ${y - 46} 492 ${y - 38} V${y + 24} Q524 ${y + 8} 548 ${y - 6} Z`, '#fff')
  }
  return () => {
    // Two beats of red, red + amber, then green on the fourth beat.
    const beat = 8 * u
    g.strokeStyle = '#ffecbaa8'
    g.lineWidth = 3
    g.strokeRect(316, 18, 168, 364)
    for (const [y, rgb, on] of [[82, '255,103,84', beat < 3], [200, '255,205,97', beat >= 2 && beat < 3], [318, '84,240,172', beat >= 3]]) {
      circle(g, 400, y, 48, '#14152899')
      const glass = g.createRadialGradient(391, y - 12, 3, 400, y, 45)
      for (const [stop, alpha] of [[0, .87], [.76, .68], [1, .14]]) glass.addColorStop(stop, 'rgba(' + rgb + ',' + alpha * (on ? 1 : .24) + ')')
      circle(g, 400, y, 43, glass)
      if (on) {
        const halo = g.createRadialGradient(400, y, 27, 400, y, 67)
        halo.addColorStop(0, 'rgba(' + rgb + ',.34)')
        halo.addColorStop(1, 'rgba(' + rgb + ',0)')
        circle(g, 400, y, 67, halo)
      }
    }
  }
}

// Vintage twin-reel 35 mm movie camera silhouette for GPT-6.3: Film.
function cinema(g, t) {
  circle(g, 250, 126, 108, '#fff')
  circle(g, 476, 126, 108, '#fff')
  path(g, 'M158 214 H568 Q588 214 588 234 V412 Q588 432 568 432 H158 Q138 432 138 412 V234 Q138 214 158 214 Z M584 268 L742 214 V414 L584 360 Z M280 432 H446 L496 492 H230 Z', '#fff')
  return () => {
    for (const cx of [250, 476]) {
      circle(g, cx, 126, 92, 'rgba(25,25,39,.45)')
      g.save()
      g.translate(cx, 126)
      g.rotate(t * 2.6)
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2
        circle(g, Math.cos(a) * 48, Math.sin(a) * 48, 22, ink)
      }
      circle(g, 0, 0, 22, '#ffcf98')
      circle(g, 0, 0, 9, ink)
      g.restore()
    }
    // Film gate frame, REC indicator and matte-box lens ribs.
    g.strokeStyle = '#ffcf98'
    g.lineWidth = 4
    g.strokeRect(184, 248, 356, 148)
    circle(g, 212, 274, 10 + 3 * Math.sin(t * 8), '#ff5959')
    for (let i = 0; i < 6; i++) {
      g.fillStyle = ink
      g.fillRect(198 + i * 58, 226, 26, 12)
      g.fillRect(198 + i * 58, 408, 26, 12)
    }
    path(g, 'M692 232 L738 218 V410 L692 396 Z', 'rgba(255,220,165,.22)')
  }
}

// The ribbed west wall and loading bay of Lager 5.
function store(g) {
  path(g, 'M62 167 L530 70 742 159 V474 H62Z', '#fff')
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
    g.stroke(new Path2D('M64 167 L530 70 742 159 M530 70 V474'))
  }
}

function atlas(g) {
  path(g, 'M32 113 L257 45 515 114 758 48 V381 L515 451 257 386 32 457Z', '#fff')
  return () => {
    path(g, 'M257 45 L515 114 V451 L257 386Z', '#25254d4a')
  }
}

const portraits = {
  erik: [atlas, 'Karta', 'Erik', 1, '#31768f', '#ffec9e'],
  // The train is as wide as the frame, with the lettering above its roof.
  edvin: [trSm3, 'Fordon', 'Edvin', 1, '#7869c6', '#ffb887', { zoom: 1.42, x: -186, y: 47, text: -200 }],
  gpt: [cinema, 'Film', 'GPT-6.3', -1, '#684ea8', '#ffcf98'],
  jerry: [signal, 'Trafik', 'Jerry', -1, '#429597', '#ffdc94', { zoom: 1.34, x: 24, y: 58 }],
  jani: [store, 'Berättelse', 'Jani', 1, '#c45383', '#ffcc84'],
}

// Grade the moving plate before compositing it through the holes in the backdrop.
let plate, stencil
function tinted(frame, mid, light, t) {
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
  // Subtle scrolling Art-Deco / Nordic diamond lattice clipped cleanly inside the cutout!
  plate.globalAlpha = .11
  plate.strokeStyle = light
  plate.lineWidth = Math.max(1.5, frame.width / 640)
  const step = Math.max(24, Math.round(frame.width / 26))
  const shift = ((t * 24) % step)
  const r = step * .34
  plate.beginPath()
  for (let x = -step + shift; x < frame.width + step; x += step) {
    for (let y = -step; y < frame.height + step; y += step) {
      plate.moveTo(x, y - r)
      plate.lineTo(x + r, y)
      plate.lineTo(x, y + r)
      plate.lineTo(x - r, y)
      plate.closePath()
    }
  }
  plate.stroke()
  plate.restore()
  return plate.canvas
}

function portrait(g, frame, u, t, [mask, label, name, side, mid, light, { zoom = 1, x: dx = 0, y: dy = 0, text = 0 } = {}]) {
  stencil ??= Object.assign(document.createElement('canvas'), { width: 1280, height: 720 }).getContext('2d')
  const sg = stencil
  sg.save()
  sg.globalCompositeOperation = 'source-over'
  sg.setTransform(1, 0, 0, 1, 0, 0)
  sg.clearRect(0, 0, 1280, 720)
  sg.translate(640, 360)
  sg.fillStyle = ink
  sg.fillRect(-640, -360, 1280, 720)
  sg.save()
  const scale = zoom * (.97 + .10 * u)
  sg.translate(side * (206 - 39 * u) + dx, 17 + dy)
  sg.rotate(side * (.036 - .083 * u))
  sg.scale(scale, scale)
  sg.translate(-400, -250)
  // Punch the outline out of the backdrop and expose the footage behind it.
  sg.globalCompositeOperation = 'destination-out'
  const detail = mask(sg, t, u)
  sg.globalCompositeOperation = 'destination-over'
  // A zoomed stencil shows more of its field at the sides, so its footage reaches further out.
  const [wide, high] = zoom > 1 ? [1088, 612] : [952, 536]
  sg.drawImage(tinted(frame, mid, light, t), 394 - wide / 2 + u * 56, 258 - high / 2, wide, high)
  sg.globalCompositeOperation = 'source-over'
  detail()
  sg.restore()
  const x = -side * (431 - 10 * u)
  sg.globalAlpha = roleAlpha(u)
  lettering(sg, label, x, 11 + text, 48, light, true, light)
  sg.globalAlpha = nameAlpha(u)
  lettering(sg, name, x, 88 + text, name.length > 6 ? 78 : 92, '#fff8ee')
  sg.globalAlpha = 1
  sg.restore()

  // Live-shot-to-silhouette diagonal neon wipe during the opening 15% of each credit card!
  if (u < .15 && frame) {
    const p = ease(u / .15)
    const edge = -760 + p * 1580
    g.drawImage(frame, -640, -360, 1280, 720)
    g.save()
    g.beginPath()
    g.moveTo(-640, -360)
    g.lineTo(edge + 95, -360)
    g.lineTo(edge - 95, 360)
    g.lineTo(-640, 360)
    g.closePath()
    g.clip()
    g.drawImage(sg.canvas, -640, -360, 1280, 720)
    g.restore()
    g.save()
    g.strokeStyle = light
    g.shadowColor = mid
    g.shadowBlur = 22
    g.lineWidth = 5
    g.beginPath()
    g.moveTo(edge + 95, -360)
    g.lineTo(edge - 95, 360)
    g.stroke()
    g.restore()
  } else {
    g.drawImage(sg.canvas, -640, -360, 1280, 720)
  }
}

// Claude credit: 3D car climbing the exponential hill dissolves seamlessly into
// a crisp drawn dot rocketing up an exponential curve.
function claudeOverlay(g, u, t) {
  const graphAlpha = ease((u - .46) / .20)
  if (graphAlpha > 0) {
    g.save()
    g.globalAlpha = graphAlpha
    g.fillStyle = '#111424'
    g.fillRect(-640, -360, 1280, 720)
    // Subtle blueprint grid.
    g.strokeStyle = 'rgba(130,155,215,.11)'
    g.lineWidth = 1.2
    for (let gx = -560; gx <= 560; gx += 64) {
      g.beginPath(); g.moveTo(gx, -300); g.lineTo(gx, 260); g.stroke()
    }
    for (let gy = -260; gy <= 260; gy += 64) {
      g.beginPath(); g.moveTo(-560, gy); g.lineTo(560, gy); g.stroke()
    }
    // Axes with clean arrowheads.
    g.strokeStyle = 'rgba(235,238,250,.48)'
    g.lineWidth = 2.6
    g.beginPath()
    g.moveTo(-530, 238); g.lineTo(556, 238)
    g.moveTo(-530, 238); g.lineTo(-530, -296)
    g.stroke()
    path(g, 'M556 238 L542 230 V246 Z M-530 -296 L-538 -282 H-522 Z', 'rgba(235,238,250,.65)')
    g.restore()
  }
  // Exponential curve y(s) drawn progressively as the dot shoots upward.
  const drawAlpha = ease((u - .52) / .13)
  if (drawAlpha > 0) {
    g.save()
    g.globalAlpha = drawAlpha
    // Faint full reference curve ahead of the dot once the graph is up.
    if (graphAlpha > .05) {
      g.strokeStyle = 'rgba(217,119,87,.22)'
      g.lineWidth = 3
      g.setLineDash([8, 8])
      g.beginPath()
      for (let i = 0; i <= 80; i++) {
        const s = i / 80
        if (i === 0) g.moveTo(curveX(s), curveY(s))
        else g.lineTo(curveX(s), curveY(s))
      }
      g.stroke()
      g.setLineDash([])
    }
    // Glowing drawn terracotta curve up to the dot.
    g.strokeStyle = '#d97757'
    g.shadowColor = '#ff926b'
    g.shadowBlur = 18
    g.lineWidth = 6.5
    g.lineCap = 'round'
    g.beginPath()
    const steps = 90
    for (let i = 0; i <= steps; i++) {
      const s = (i / steps) * u
      if (i === 0) g.moveTo(curveX(s), curveY(s))
      else g.lineTo(curveX(s), curveY(s))
    }
    g.stroke()
    g.shadowBlur = 0
    // The drawn dot itself, pulsing as the slope rockets skyward.
    const dx = curveX(u), dy = curveY(u)
    const pulse = 1 + .18 * Math.sin(t * 16)
    g.globalAlpha = drawAlpha * .32
    circle(g, dx, dy, 28 * pulse, '#ff9a73')
    g.globalAlpha = drawAlpha
    circle(g, dx, dy, 13, '#d97757')
    circle(g, dx, dy, 6.5, '#fff5ec')
    g.restore()
  }
  // Left scrim during the 3D first half, then crisp credit lockup in the open upper-left.
  if (graphAlpha < 1) {
    const grad = g.createLinearGradient(-640, 0, 140, 0)
    grad.addColorStop(0, `rgba(17,17,36,${(.88 * (1 - graphAlpha)).toFixed(3)})`)
    grad.addColorStop(1, 'rgba(17,17,36,0)')
    g.fillStyle = grad
    g.fillRect(-640, -360, 1280, 720)
  }
  const x = -390 + 22 * u, y = -98
  g.globalAlpha = roleAlpha(u)
  lettering(g, 'Ett spel av', x, y - 54, 46, '#ffb391', true)
  g.globalAlpha = nameAlpha(u)
  lettering(g, 'Claude', x, y + 28, 92, '#fff7ed')
  g.globalAlpha = 1
}

// Parody Googol wordmark in its exact six-letter palette (from trailer/reels/googol.js).
const GOOGOL = [
  ['G', '#4b89f0'], ['o', '#e35542'], ['o', '#f2bd33'],
  ['g', '#4b89f0'], ['o', '#48b05e'], ['l', '#e35542'],
]
function googolMark(g, x, y, size) {
  g.save()
  g.translate(x, y)
  g.scale(.78, 1)
  g.font = '400 ' + size + 'px "Alfa Slab One"'
  g.textBaseline = 'middle'
  g.textAlign = 'left'
  const widths = GOOGOL.map(([ch]) => g.measureText(ch).width)
  let cx = -widths.reduce((a, b) => a + b, 0) / 2
  for (let i = 0; i < GOOGOL.length; i++) {
    g.fillStyle = GOOGOL[i][1]
    g.fillText(GOOGOL[i][0], cx, 0)
    cx += widths[i]
  }
  g.restore()
}

function geminiOverlay(g, u) {
  const grad = g.createLinearGradient(640, 0, -220, 0)
  grad.addColorStop(0, '#111124')
  grad.addColorStop(1, '#11112400')
  g.fillStyle = grad
  g.fillRect(-640, -360, 1280, 720)
  // Googol stays over the name, where GEM-1, its strange AI in the game, quickly turns into Gemini.
  const x = 404 - 18 * u, y = 14, s = u * GEMINI_SECONDS
  g.globalAlpha = ease((s - .45) / .25) * leave(u)
  googolMark(g, x, y - 45, 54)
  const turned = ease((s - GEMINI_AT + .12) / .24)
  g.globalAlpha = ease((s - GEM_AT + .05) / .15) * (1 - turned)
  if (g.globalAlpha > 0) lettering(g, 'GEM-1', x, y + 38, 90, '#8fe9ff')
  g.globalAlpha = turned * leave(u)
  if (g.globalAlpha > 0) lettering(g, 'Gemini', x, y + 38, 90, '#fff7ed')
  g.globalAlpha = 1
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
    g.fillText('GUPI GAMES PRESENTERAR', 5.94, 0)
    g.letterSpacing = '0px'
    g.globalAlpha = 1
  } else if (name === 'claude') {
    claudeOverlay(g, u, t)
  } else if (name === 'gemini') {
    geminiOverlay(g, u)
  }
}
