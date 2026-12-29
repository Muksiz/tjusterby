// Moving double exposures and credits for the opening sequence. Each stencil is
// drawn in an 800 × 500 field; its camera moves independently of the three.js footage.
import { TITLE_CARDS } from './titles.js'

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
// (trailing pantograph car `vagnp` + bellows gangway + aerodynamic `lok` driving nose),
// running on a ballasted sleeper track beneath an overhead catenary wire.
function trSm3(g, t) {
  // Trailing passenger carriage (left, x = -20..268) + sleek leading Pendolino nose (right, x = 294..788).
  path(g, 'M-20 342 V210 H260 Q268 210 268 220 V342 Z', '#fff')
  path(g, 'M294 342 V220 Q294 210 306 210 H584 Q634 210 682 246 L776 304 Q792 316 786 334 Q782 344 762 344 H294 Z', '#fff')
  // Slight recessed articulated gangway bellows coupling the two cars.
  path(g, 'M264 224 H298 V336 H264 Z', '#fff')
  return () => {
    // Overhead catenary contact wire, messenger wire & vertical droppers spanning the frame.
    g.strokeStyle = 'rgba(255,222,190,.65)'
    g.lineWidth = 2.6
    g.beginPath()
    g.moveTo(-40, 118); g.lineTo(840, 118)
    g.moveTo(-40, 88); g.quadraticCurveTo(400, 110, 840, 88)
    for (let x = 20; x <= 780; x += 95) {
      const sag = 88 + 16 * (1 - ((x - 400) / 420) ** 2)
      g.moveTo(x, sag); g.lineTo(x, 118)
    }
    g.stroke()
    // Raised single-arm Z-pantograph mounted on the trailing `vagnp` roof (authentic to src/assets/vehicles/train.js).
    g.strokeStyle = '#ffddb8'
    g.lineWidth = 4.6
    g.lineJoin = 'round'
    g.lineCap = 'round'
    g.stroke(new Path2D('M102 208 H172 M146 208 L92 162 L176 122 M144 120 H212'))
    // Roof equipment pods / HVAC fairing.
    path(g, 'M22 198 H76 V210 H22 Z M354 198 H468 V210 H354 Z', '#6b6496')
    // Dark corrugated accordion bellows joint between the two coupled cars!
    path(g, 'M268 214 H294 V342 H268 Z', ink)
    g.strokeStyle = '#6c6892'
    g.lineWidth = 2
    for (let x = 273; x <= 289; x += 5) {
      g.beginPath(); g.moveTo(x, 220); g.lineTo(x, 336); g.stroke()
    }
    // Signature TR green lower livery stripe running continuously across both cars and sweeping up into the nose.
    path(g, 'M-20 298 H268 V316 H-20 Z', '#3aa856')
    path(g, 'M294 298 H644 L692 268 L710 280 L656 316 H294 Z', '#3aa856')
    // Continuous dark horizontal passenger window ribbon with crisp thin mullions (not boxy car windows!).
    path(g, 'M-16 234 H254 V274 H-16 Z', ink)
    path(g, 'M308 234 H612 V274 H308 Z', ink)
    g.fillStyle = '#9b8cc2'
    for (const mx of [48, 114, 180, 366, 424, 482, 540]) g.fillRect(mx, 234, 4.5, 40)
    // Flush raked aerodynamic cab windscreen & side cab door window.
    path(g, 'M628 234 L718 282 L658 282 L620 242 Z', ink)
    // Passenger entry door seams.
    g.strokeStyle = 'rgba(25,25,39,.65)'
    g.lineWidth = 3
    g.strokeRect(216, 224, 34, 110)
    g.strokeRect(312, 224, 34, 110)
    // Nose buffer skirt, LED headlamp & red marker lamp.
    path(g, 'M748 310 L780 318 L774 331 L744 324 Z', '#fff5cb')
    path(g, 'M724 328 H768 L760 342 H720 Z', ink)
    // Recessed dark railway bogie frames + compact steel flanged wheelsets on steel rail!
    for (const cx of [118, 412, 622]) {
      // Flat bogie side beam sitting under the carriage skirt.
      path(g, `M${cx - 56} 338 H${cx + 56} V356 H${cx - 56} Z`, ink)
      g.fillStyle = '#5a5582'
      g.fillRect(cx - 46, 343, 92, 6)
      for (const wx of [cx - 32, cx + 32]) {
        circle(g, wx, 358, 14, ink)
        circle(g, wx, 358, 9, '#9f94c4')
        circle(g, wx, 358, 4.5, ink)
        const a = t * 14
        circle(g, wx + Math.cos(a) * 5.5, 358 + Math.sin(a) * 5.5, 1.8, '#ffddb8')
      }
    }
    // Continuous steel railhead & repeating railway sleepers scrolling rapidly beneath the wheels!
    path(g, 'M-40 370 H840 V376 H-40 Z', '#b4aed4')
    path(g, 'M-40 376 H840 V384 H-40 Z', '#383458')
    const shift = (t * 210) % 28
    g.fillStyle = '#736c9c'
    for (let sx = -40 - shift; sx < 840; sx += 28) {
      g.fillRect(sx, 376, 13, 8)
    }
  }
}

// Finnish 3-aspect traffic signal silhouette for Jerry: Trafik, with cycling lamps.
function signal(g, t) {
  path(g, 'M304 26 Q304 6 326 6 H474 Q496 6 496 26 V374 Q496 394 474 394 H424 V494 H376 V394 H326 Q304 394 304 374 Z', '#fff')
  // Side lamp visors giving an unmistakable traffic-light contour.
  for (const y of [82, 200, 318]) {
    path(g, `M246 ${y - 34} Q276 ${y - 46} 308 ${y - 38} V${y + 24} Q276 ${y + 8} 252 ${y - 6} Z`, '#fff')
    path(g, `M554 ${y - 34} Q524 ${y - 46} 492 ${y - 38} V${y + 24} Q524 ${y + 8} 548 ${y - 6} Z`, '#fff')
  }
  return () => {
    const phase = (t * .85) % 3
    const lamps = [
      [82, '#ff5c5c', phase < 1.1 ? 1 : .28],
      [200, '#ffcb52', phase >= .85 && phase < 1.9 ? 1 : .28],
      [318, '#4be89c', phase >= 1.75 ? 1 : .28],
    ]
    g.strokeStyle = '#ffecba'
    g.lineWidth = 4
    g.strokeRect(316, 18, 168, 364)
    for (const [y, col, bright] of lamps) {
      circle(g, 400, y, 48, ink)
      g.globalAlpha = bright
      circle(g, 400, y, 38, col)
      if (bright > .5) {
        g.globalAlpha = .32
        circle(g, 400, y, 54, col)
      }
      g.globalAlpha = 1
    }
  }
}

// Vintage twin-reel 35 mm movie camera silhouette for GPT: Film.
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

const portraits = {
  instrumental: [vinyl, 'Musik', 'Sound', -1, '#a74597', '#ffc089'],
  record: [vinyl, 'Musik', 'Journey', -1, '#a74597', '#ffc089'],
  erik: [atlas, 'Karta', 'Erik', 1, '#31768f', '#ffec9e'],
  edvin: [trSm3, 'Fordon', 'Edvin', 1, '#7869c6', '#ffb887'],
  gpt: [cinema, 'Film', 'GPT', -1, '#684ea8', '#ffcf98'],
  jerry: [signal, 'Trafik', 'Jerry', -1, '#429597', '#ffdc94'],
  jani: [store, 'Berättelse', 'Jani', 1, '#c45383', '#ffcc84'],
}

// Grade the moving plate before compositing it through the holes in the backdrop.
let plate, stencil, titleBuf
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

function portrait(g, frame, u, t, [mask, label, name, side, mid, light]) {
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
  const scale = .97 + .10 * u
  sg.translate(side * (206 - 39 * u), 17)
  sg.rotate(side * (.036 - .083 * u))
  sg.scale(scale, scale)
  sg.translate(-400, -250)
  // Punch the outline out of the backdrop and expose the footage behind it.
  sg.globalCompositeOperation = 'destination-out'
  const detail = mask(sg, t)
  sg.globalCompositeOperation = 'destination-over'
  sg.drawImage(tinted(frame, mid, light, t), -82 + u * 56, -10, 952, 536)
  sg.globalCompositeOperation = 'source-over'
  detail()
  sg.restore()
  const x = -side * (431 - 10 * u)
  sg.globalAlpha = ease(u * 7) * ease((1 - u) * 7)
  lettering(sg, label, x, 11, 48, light, true, light)
  lettering(sg, name, x, 88, 92, '#fff8ee')
  if (mask === vinyl && name === 'Journey') {
    lettering(sg, 'Separate Ways', x, 161, 36, '#fff8ee')
    lettering(sg, '(Worlds Apart)', x, 196, 30, '#fff8ee')
  }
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
  const graphAlpha = ease((u - .46) / .22)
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
  const drawAlpha = ease((u - .38) / .18)
  if (drawAlpha > 0) {
    const curveX = s => -510 + s * 1015
    const curveY = s => 228 - 515 * ((Math.exp(4.8 * s) - 1) / (Math.exp(4.8) - 1))
    const dotS = Math.min(.985, .36 + .625 * ease((u - .42) / .56))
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
      const s = (i / steps) * dotS
      if (i === 0) g.moveTo(curveX(s), curveY(s))
      else g.lineTo(curveX(s), curveY(s))
    }
    g.stroke()
    g.shadowBlur = 0
    // The drawn dot itself, pulsing as the slope rockets skyward.
    const dx = curveX(dotS), dy = curveY(dotS)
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
  g.globalAlpha = ease(u * 7) * ease((1 - u) * 7)
  lettering(g, 'Ett spel av', x, y - 54, 46, '#ffb391', true)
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
  const x = 404 - 18 * u, y = 14
  // Quick "Googol" fade right before / above Gemini locks in.
  const googolAlpha = ease((u - .04) / .1) * ease((.44 - u) / .16)
  if (googolAlpha > 0) {
    g.globalAlpha = googolAlpha
    googolMark(g, x, y + 31, 86)
  }
  const labelAlpha = ease(u * 7) * ease((1 - u) * 7)
  g.globalAlpha = labelAlpha
  lettering(g, 'Kod', x, y - 51, 46, '#ff9792', true)
  const geminiAlpha = ease((u - .26) / .14) * ease((1 - u) * 7)
  if (geminiAlpha > 0) {
    g.globalAlpha = geminiAlpha
    lettering(g, 'Gemini', x, y + 31, 90, '#fff7ed')
  }
  g.globalAlpha = 1
}

// Double-exposure phone-to-neon-silhouette transition (inspired by gtavi.webm 04:54):
// Live 3D phone-lit figure smoothly transforms into a crisp silhouette filled with
// animated glowing Kreppelby / Snigel / Radio Gupi neon signage!
function phoneNeonOverlay(g, u, t) {
  const k = ease((u - .42) / .24)
  if (k <= .005) return
  // Render the vibrant Kreppelby/Snigel/Radio Gupi neon night collage onto `plate` first,
  // then reveal it strictly inside the punched-out silhouette via destination-over!
  plate ??= document.createElement('canvas').getContext('2d')
  if (plate.canvas.width !== 1280 || plate.canvas.height !== 720) {
    plate.canvas.width = 1280
    plate.canvas.height = 720
  }
  const pg2 = plate
  pg2.save()
  pg2.globalCompositeOperation = 'source-over'
  pg2.setTransform(1, 0, 0, 1, 0, 0)
  pg2.translate(640, 360)
  const sky = pg2.createLinearGradient(0, -280, 0, 360)
  sky.addColorStop(0, '#190f36')
  sky.addColorStop(.45, '#591c6e')
  sky.addColorStop(.78, '#d43f7e')
  sky.addColorStop(1, '#ff9852')
  pg2.fillStyle = sky
  pg2.fillRect(-640, -360, 1280, 720)
  // Animated neon speed streaks & warm streetlamp bokeh orbs sweeping across inside the figure!
  const scroll = (t * 95) % 180
  for (let i = -3; i <= 4; i++) {
    const y = -220 + i * 74 + (scroll * .4)
    pg2.fillStyle = i % 2 === 0 ? 'rgba(92,240,255,.32)' : 'rgba(255,105,190,.34)'
    pg2.fillRect(-340, y, 680, 14)
  }
  for (const [bx, by, br, col] of [
    [-110, -40, 44, 'rgba(110,242,255,.55)'],
    [55, 70, 58, 'rgba(255,195,90,.48)'],
    [-40, 185, 52, 'rgba(255,95,180,.55)'],
    [95, -95, 34, 'rgba(155,130,255,.5)'],
  ]) {
    circle(pg2, bx + Math.sin(t * 2.2 + by) * 18, by, br, col)
  }
  // Glowing neon signage floating inside the double exposure!
  pg2.save()
  pg2.shadowColor = '#66f2ff'; pg2.shadowBlur = 18
  pg2.fillStyle = '#d4fdff'; pg2.font = '800 36px Inter'; pg2.textAlign = 'center'
  pg2.fillText('KREPPELBY', 20 - (t * 18 % 40), 42)
  pg2.shadowColor = '#ff5aa8'; pg2.shadowBlur = 18
  pg2.fillStyle = '#ffe2f2'; pg2.font = '400 42px "Alfa Slab One"'
  pg2.fillText('SNIGEL', -15 + (t * 14 % 36), 152)
  pg2.shadowColor = '#ffd062'; pg2.shadowBlur = 16
  pg2.fillStyle = '#fff5cc'; pg2.font = '700 34px Caveat'
  pg2.fillText('Radio Gupi 104,2', -14, -36)
  pg2.restore()
  pg2.restore()

  stencil ??= Object.assign(document.createElement('canvas'), { width: 1280, height: 720 }).getContext('2d')
  const sg = stencil
  sg.save()
  sg.globalCompositeOperation = 'source-over'
  sg.setTransform(1, 0, 0, 1, 0, 0)
  sg.clearRect(0, 0, 1280, 720)
  sg.translate(640, 360)

  // Deep midnight matte backdrop.
  sg.fillStyle = '#121222'
  sg.fillRect(-640, -360, 1280, 720)

  // Punch out a crisp profile silhouette of the phone-scrolling figure!
  sg.globalCompositeOperation = 'destination-out'
  sg.fillStyle = '#fff'
  sg.beginPath()
  sg.arc(-10, -118, 92, 0, Math.PI * 2)
  sg.fill()
  path(sg, 'M-92 -90 Q-145 -45 -182 32 L-225 148 Q-238 190 -185 212 L-110 226 L-145 360 H218 L184 95 Q162 -15 86 -54 L46 -72 Z', '#fff')
  sg.save()
  sg.translate(-165, 22)
  sg.rotate(-.38)
  sg.fillRect(-24, -52, 48, 104)
  sg.restore()

  // Expose the neon night plate cleanly inside the silhouette!
  sg.globalCompositeOperation = 'destination-over'
  sg.drawImage(plate.canvas, -640, -360, 1280, 720)

  // Crisp glowing pink/cyan rim around the phone glow!
  sg.globalCompositeOperation = 'source-over'
  sg.save()
  sg.globalAlpha = .45
  const pg = sg.createRadialGradient(-165, 22, 8, -165, 22, 175)
  pg.addColorStop(0, 'rgba(130,245,255,.95)')
  pg.addColorStop(.5, 'rgba(255,90,190,.35)')
  pg.addColorStop(1, 'rgba(18,18,34,0)')
  sg.fillStyle = pg
  sg.fillRect(-400, -220, 460, 460)
  sg.restore()
  sg.restore()

  g.save()
  g.globalAlpha = k
  g.drawImage(sg.canvas, -640, -360, 1280, 720)
  g.restore()
}

// Neon-rimmed title reveal: outlines trace in electric sunset magenta/cyan, then
// fill with a northern-lights & spruce-treeline gradient inside "TJUSTERBY".
function drawTitleCard(g, u) {
  g.fillStyle = 'rgba(11,10,30,.66)'
  g.fillRect(-640, -360, 1280, 720)
  const [town, game] = TITLE_CARDS[1].split(' ')
  const size = 176 + u * 15
  const fillAlpha = ease((u - .22) / .34)
  const rimAlpha = ease(u / .18)

  // Render the filled TJUSTERBY wordmark into an offscreen buffer so the spruce treeline
  // and Nordic sunset/aurora gradient clip cleanly inside the letters.
  titleBuf ??= Object.assign(document.createElement('canvas'), { width: 1280, height: 720 }).getContext('2d')
  const tg = titleBuf
  tg.save()
  tg.globalCompositeOperation = 'source-over'
  tg.setTransform(1, 0, 0, 1, 0, 0)
  tg.clearRect(0, 0, 1280, 720)
  tg.translate(640, 360)
  tg.rotate(-.075)
  tg.save()
  tg.translate(0, -32)
  tg.scale(.75, 1)
  tg.textAlign = 'center'
  tg.textBaseline = 'middle'
  tg.font = '400 ' + size + 'px "Alfa Slab One"'
  tg.fillStyle = '#fff'
  tg.fillText(town, 0, 0)
  tg.globalCompositeOperation = 'source-in'
  // Nordic aurora + golden sunset gradient inside the letters!
  const grad = tg.createLinearGradient(0, -105, 0, 95)
  grad.addColorStop(0, '#5ef2c8')
  grad.addColorStop(.28, '#ffe69e')
  grad.addColorStop(.62, '#ff8e72')
  grad.addColorStop(1, '#582552')
  tg.fillStyle = grad
  tg.fillRect(-720, -140, 1440, 280)
  // Switch to source-atop so the spruce silhouettes paint inside the letters without erasing them!
  tg.globalCompositeOperation = 'source-atop'
  tg.fillStyle = '#1b1430'
  for (let x = -640; x <= 640; x += 34) {
    const h = 22 + ((Math.abs(x * 17) % 27))
    tg.beginPath()
    tg.moveTo(x - 16, 86)
    tg.lineTo(x, 86 - h)
    tg.lineTo(x + 16, 86)
    tg.closePath()
    tg.fill()
  }
  tg.restore()
  tg.globalCompositeOperation = 'source-over'
  tg.restore()

  // Composite filled wordmark once phase 2 kicks in.
  if (fillAlpha > .01) {
    g.save()
    g.globalAlpha = fillAlpha
    g.drawImage(tg.canvas, -640, -360, 1280, 720)
    g.restore()
  }

  // Electric neon rim outline around TJUSTERBY + glowing coral script "Tycoon".
  g.save()
  g.rotate(-.075)
  if (rimAlpha > .01) {
    g.save()
    g.translate(0, -32)
    g.scale(.75, 1)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '400 ' + size + 'px "Alfa Slab One"'
    const rimGrad = g.createLinearGradient(-560, 0, 560, 0)
    rimGrad.addColorStop(0, '#72f6ff')
    rimGrad.addColorStop(.5, '#ff8ad6')
    rimGrad.addColorStop(1, '#ffc874')
    g.strokeStyle = rimGrad
    g.shadowColor = '#ff60b8'
    g.shadowBlur = 24 * (1 - .35 * fillAlpha)
    g.lineWidth = 4.6
    g.globalAlpha = rimAlpha
    g.strokeText(town, 0, 0)
    g.restore()
  }
  g.globalAlpha = ease((u - .16) / .24)
  lettering(g, game, 108, 88, 161 + u * 15, '#ff9086', true, '#ff487c')
  g.restore()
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
  } else if (name === 'phoneNeon') {
    phoneNeonOverlay(g, u, t)
  } else if (name === 'titles') {
    drawTitleCard(g, u)
  }
}
