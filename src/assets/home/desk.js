// The player's desk at home and the computer on it (homeworld.js computer): against the bath's
// wall, across from the bed: a thin all-in-one in aluminium with its keyboard and mouse, and a lamp. Its screen is a canvas
// drawn on by whoever owns the computer (story/main.js).
import * as THREE from 'three/webgpu'
import { HOME_LAYOUT } from '../../world/home/homeplan.js'
import { bevel, cloth, drum, join, orb, pipe, piece, ring, rod, soft, turned } from './pieces.js'

const OAK = 0xb98a56, TOP = 0xcfa26a, OAK_DARK = 0x7a5232, ALU = 0xe2e5e7, MINT = 0xb4cdbd, WHITE = 0xf4f5f5, DARK = 0x17191b, BRASS = 0xb08d4f, HALF = Math.PI / 2
const SILVER = { rough: .34, metal: .25 }, GLOSS = { rough: .16 }

// A thin plate with round corners standing in the plane x = 0, its front towards +x: w along z, h up from y = 0, d thick;
// r: its corners' radius, above and below
function plate(w, h, d, [above, below], b = .0008) {
  const s = new THREE.Shape(), X = w / 2 - b, H = h - b
  s.moveTo(-X + below, b); s.lineTo(X - below, b); s.absarc(X - below, b + below, below, -HALF, 0); s.lineTo(X, H - above); s.absarc(X - above, H - above, above, 0, HALF)
  s.lineTo(-X + above, H); s.absarc(-X + above, H - above, above, HALF, Math.PI); s.lineTo(-X, b + below); s.absarc(-X + below, b + below, below, Math.PI, Math.PI * 1.5)
  return new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 7 }).translate(0, 0, b - d).rotateY(HALF)
}
// the same lying down: w along z, l along x, its underside on y = 0
const tile = (w, l, h, r, b) => plate(w, l, h, [r, r], b).translate(h, -l / 2, 0).rotateZ(HALF)

// The keyboard's keys, a row at a time from the far one: [what is printed on it, how many keys wide]
const KEYS = [
  [['esc', 1.5], ...['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'].map(k => [k, 1]), ['', 1]],
  [...'§1234567890+´'].map(k => [k, 1]).concat([['⌫', 1.5]]),
  [['⇥', 1.5], ...[...'QWERTYUIOPÅ¨'].map(k => [k, 1]), ['⏎', 1]],
  [['⇪', 1.75], ...[...'ASDFGHJKLÖÄ'].map(k => [k, 1]), ['\'', 1.75]],
  [['⇧', 1.25], ...[...'<ZXCVBNM,.-'].map(k => [k, 1]), ['⇧', 2.25]],
  [['fn', 1], ['⌃', 1], ['⌥', 1], ['⌘', 1.25], ['', 5], ['⌘', 1.25], ['⌥', 1], ['◂', 1], ['▴▾', 1], ['▸', 1]],
]
const KEY = { pitch: .0191, row: .0182, across: 14.5 }
// what is printed on them, on one sheet laid over the keys
function legends(w, l) {
  const cv = document.createElement('canvas'), k = 4200, c = cv.getContext('2d')
  cv.width = Math.round(w * k); cv.height = Math.round(l * k)
  c.fillStyle = '#5b6064'; c.textAlign = 'center'; c.textBaseline = 'middle'
  for (const [j, row] of KEYS.entries()) {
    let u = 0
    for (const [text, wide] of row) {
      c.font = `500 ${text.length > 1 ? 17 : 27}px "Helvetica Neue", Arial, sans-serif`
      c.fillText(text, (w / 2 + (u + wide / 2 - KEY.across / 2) * KEY.pitch) * k, (l / 2 + (j - 2.5) * KEY.row) * k)
      u += wide
    }
  }
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
  return tex
}

// S: createSurfaces(); draw(ctx, w, h): the picture on the screen
export function buildDesk(S, draw) {
  const { desk, house: { floorY: F } } = HOME_LAYOUT, { x, z, w, d, top, screen } = desk, parts = [], lit = [], y = F + top
  const add = (g, color, at, surf, o) => parts.push(piece(g, color, at, surf, o))
  // the desk: a thick top on tapered legs, drawers on the right
  add(soft(d, .035, w, .012), TOP, { x, y: y - .035, z }, 'wood', { grain: 'z' })
  add(bevel(d - .1, .09, w - .12), OAK, { x, y: y - .125, z }, 'wood', { grain: 'z' })
  for (const a of [-1, 1]) for (const b of [-1, 1]) add(rod([x + a * (d / 2 - .05), F, z + b * (w / 2 - .06)], [x + a * (d / 2 - .07), y - .1, z + b * (w / 2 - .09)], .014, 10, .024), OAK_DARK, {}, 'wood')
  for (const e of [-.42, .42]) { add(bevel(.014, .07, .38, .004), 0xcb9c64, { x: x + d / 2 - .045, y: y - .115, z: z + e }, 'wood', { grain: 'z' }); add(orb(.01, 2), BRASS, { x: x + d / 2 - .034, y: y - .08, z: z + e }, 'brushed') }
  // the computer: a flat body of pale green aluminium, white round its screen and its chin bare below, on a bent sheet of the same
  const { x: sx, y: sy, w: sw, h: sh } = screen, rim = .013, chin = .05, wide = sw + rim * 2, low = sy - sh / 2 - rim - chin
  add(plate(wide, sh + rim * 2 + chin, .0115, [.014, .014], .0012), MINT, { x: sx - .0014, y: low, z }, 'plain', SILVER)
  add(plate(wide - .0014, sh + rim * 2 - .0007, .0012, [.0133, .0004], .0002), WHITE, { x: sx - .0006, y: low + chin, z }, 'plain', GLOSS)
  add(drum(.0024, .0024, .0006, 14).rotateZ(-HALF), 0x1b2226, { x: sx - .0007, y: sy + sh / 2 + rim / 2, z }, 'plain', { rough: .1 })
  const foot = sx - .082, neck = [.066, .285], tilt = Math.atan2(neck[0], neck[1])
  add(tile(.135, .15, .0055, .006), MINT, { x: foot + .075, y, z }, 'plain', SILVER)
  add(bevel(.0055, Math.hypot(...neck), .13, .001), MINT, { x: foot + .004, y: y + .002, z, rz: -tilt }, 'plain', SILVER)
  // (its lead, down behind the desk)
  add(pipe([[sx - .013, y + .19, z - .03], [sx - .06, y + .15, z - .05], [x - d / 2 + .012, y + .04, z - .09], [x - d / 2 - .008, y - .02, z - .1], [x - d / 2 - .008, y - .4, z - .11]], .0026, 26, 7), WHITE, {}, 'weave')
  // the keyboard: white keys close together on a thin plate, a round key for the finger at the far right
  const kx = x + .135, kw = KEY.across * KEY.pitch + .004, kl = KEYS.length * KEY.row + .005
  add(tile(kw, kl, .0065, .008), ALU, { x: kx, y, z }, 'plain', SILVER)
  for (const [j, row] of KEYS.entries()) {
    let u = 0
    for (const [text, k] of row) {
      // (right is -z for whoever sits there)
      const at = { x: kx + (j - 2.5) * KEY.row, y: y + .0062, z: z - (u + k / 2 - KEY.across / 2) * KEY.pitch }, across = k * KEY.pitch - .0026
      if (text === '▴▾') for (const e of [-1, 1]) add(bevel(.0072, .003, across, .0009), WHITE, { ...at, x: at.x + e * .0041 }, 'plain', { rough: .5 })
      else add(bevel(KEY.row - .0026, .003, across, .0009), WHITE, at, 'plain', { rough: .5 })
      if (!j && !text) add(drum(.0052, .0052, .0004, 22), 0xd3d7da, { ...at, y: at.y + .003 }, 'plain', { rough: .2 })
      u += k
    }
  }
  // the mouse: one white shell arched over an aluminium sole
  const mz = z - .215, shell = (u, v) => {
    const a = u * 2 - 1, b = v * 2 - 1, p = a * Math.sqrt(1 - b * b / 2), q = b * Math.sqrt(1 - a * a / 2), k = Math.max(Math.abs(a), Math.abs(b))
    return [kx + (a * .4 + p * .6) * .0565, y + .0045 + .0165 * Math.pow(1 - k ** 2.8, .62) * (1 - .12 * a * a), mz + (b * .4 + q * .6) * .0285]
  }
  add(tile(.05, .106, .0046, .018), ALU, { x: kx, y, z: mz }, 'plain', SILVER); add(cloth(18, 14, shell), WHITE, {}, 'plain', GLOSS)
  // the lamp: a heavy enamelled foot with its push button, a brass stem in its collars, and a bell of a shade, cream inside
  const lz = z + w / 2 - .19, lx = x - .13, hx = lx + .165, hz = lz - .05, hy = y + .365, GREEN = 0x3f5b42, ENAMEL = { rough: .24 }
  add(turned([[0, 0], [.08, 0], [.082, .004], [.082, .011], [.076, .017], [.036, .023], [.022, .031], [0, .031]], 40), GREEN, { x: lx, y, z: lz }, 'plain', ENAMEL); add(ring(.0815, .0022, 40, 7), BRASS, { x: lx, y: y + .0075, z: lz }, 'brushed')
  add(drum(.0085, .0095, .007, 18), BRASS, { x: lx + .052, y: y + .0195, z: lz - .012 }, 'brushed'); add(drum(.006, .006, .004, 16), WHITE, { x: lx + .052, y: y + .026, z: lz - .012 }, 'plain', GLOSS)
  add(turned([[.013, 0], [.014, .003], [.0095, .012], [.0095, .02], [.011, .023], [.0075, .027]], 20), BRASS, { x: lx, y: y + .03, z: lz }, 'brushed')
  add(pipe([[lx, y + .03, lz], [lx - .004, y + .2, lz], [lx - .002, y + .37, lz - .001], [lx + .045, y + .462, lz - .014], [hx - .035, y + .475, lz - .04], [hx, hy + .1, hz], [hx, hy + .08, hz]], .0055, 44, 12), BRASS, {}, 'brushed')
  for (const [h, r] of [[.198, .0088], [.21, .0078], [.36, .0085]]) add(drum(r, r, .009, 18), BRASS, { x: lx - .0035, y: y + h, z: lz }, 'brushed')
  add(turned([[.086, 0], [.0835, .012], [.074, .032], [.056, .05], [.033, .061], [.021, .066], [.0195, .078]], 40), GREEN, { x: hx, y: hy, z: hz }, 'plain', ENAMEL)
  add(turned([[.0185, .064], [.032, .0585], [.0545, .0475], [.072, .03], [.0815, .011], [.084, 0]], 40), 0xf3ead2, { x: hx, y: hy, z: hz }, 'plain', { rough: .5 }); add(ring(.085, .0018, 44, 7), BRASS, { x: hx, y: hy, z: hz }, 'brushed')
  add(turned([[.021, 0], [.021, .012], [.017, .02], [.0085, .025], [0, .026]], 24), BRASS, { x: hx, y: hy + .074, z: hz }, 'brushed'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; add(soft(.002, .008, .005, .0008), DARK, { x: hx + Math.cos(a) * .0207, y: hy + .076, z: hz + Math.sin(a) * .0207, ry: -a }) }
  add(drum(.014, .014, .026, 16), 0xe9e4d6, { x: hx, y: hy + .036, z: hz }, 'plain', { rough: .4 }); lit.push(piece(turned([[0, -.004], [.013, 0], [.0215, .012], [.021, .024], [.0125, .038], [.011, .044]], 20), 0xffefd0, { x: hx, y: hy + .002, z: hz }))
  add(pipe([[lx - .07, y + .006, lz + .02], [lx - .12, y + .004, lz + .035], [x - d / 2 + .01, y + .003, lz + .03], [x - d / 2 - .008, y - .02, lz + .03], [x - d / 2 - .008, y - .4, lz + .02]], .0028, 24, 7), DARK, {}, 'weave')
  // the chair, pushed out a little
  const cx = x + d / 2 + .3, seat = F + .46
  add(soft(.44, .06, .44, .025), 0x3f5b42, { x: cx, y: seat - .06, z }, 'weave'); add(soft(.045, .32, .4, .02), 0x3f5b42, { x: cx + .24, y: seat + .16, z, rz: -.12 }, 'weave')
  for (const b of [-1, 1]) add(rod([cx + .19, seat - .05, z + b * .15], [cx + .25, seat + .3, z + b * .15], .011, 8), OAK_DARK, {}, 'wood')
  for (const a of [-1, 1]) for (const b of [-1, 1]) add(rod([cx + a * .22, F, z + b * .21], [cx + a * .16, seat - .05, z + b * .16], .012, 10, .018), OAK_DARK, {}, 'wood')

  const group = new THREE.Group(); group.name = 'home-desk'
  const body = new THREE.Mesh(join(parts), S.mat()), glowMat = S.glow(0xffc66e), glow = new THREE.Mesh(join(lit), glowMat)
  body.castShadow = body.receiveShadow = true
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * sh / sw)
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh).rotateY(HALF), new THREE.MeshBasicMaterial({ map: tex, color: 0x9a9a9a })); glass.position.set(sx, sy, z); glass.name = 'computer'
  const print = legends(kw, kl), keys = new THREE.Mesh(new THREE.PlaneGeometry(kw, kl).rotateX(-HALF).rotateY(HALF).translate(kx, y + .0096, z), S.light(S.plain({ map: print, transparent: true, depthWrite: false, roughness: .6 })))
  group.add(body, glow, glass, keys)
  const refresh = () => { draw(cv.getContext('2d'), cv.width, cv.height); tex.needsUpdate = true }
  refresh()
  return { group, refresh, update(lamps) { glowMat.emissiveIntensity = .6 + lamps * 1.6 }, dispose() { tex.dispose(); print.dispose() } }
}
