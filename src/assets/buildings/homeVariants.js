// Alternate Finnish house designs on the same plots as the original homes. Front faces +Z, heights from grade.
// Details drawn in 'trim' are for the street view. Keep the silhouette, entrances and glazing at map scale.
import { box, cyl } from '../../world/kit.js'
import { PAINT, SHADE, TRIM, GLASS, DECK, METAL, CAP, STACK, CONCRETE, TIMBER_PANEL, PLINTH, SKIRT, poly } from './homeKit.js'

const PINE = 0xc18a53, SPRUCE = 0x37534a, OXBLOOD = 0x782d26, INK = 0x282e31
const dark = { frame: INK, cross: false }, pale = { frame: TRIM, cross: false }

// Decorative truss with a pendant below the ridge, seen from the street.
function truss(k, x, y, z, half, rise) {
  k.block('trim', TRIM, 2 * half, .09, .12, x, y, z)
  k.block('trim', TRIM, .085, rise + .22, .1, x, y - .18, z)
  for (const s of [-1, 1]) {
    const brace = box(.07, Math.hypot(half, rise) / 2, .08).center()
    k.add('trim', brace, TRIM, { x: x + s * half * .25, y: y + rise * .25, z, rz: -s * Math.atan(half / rise) })
  }
}

// A projecting glass porch with a coloured double door and narrow sidelights.
function glassPorch(k, z, w, top, upper) {
  const d = .94
  k.walls(w, d, top, 0, z + d / 2, SHADE)
  k.gableRoof(d, w, top, .85, { z: z + d / 2, ry: Math.PI / 2, over: .19, thick: .12 })
  const f = k.faces(w, d, 0, z + d / 2)
  k.door(f.front, 0, { w: 1.08, h: 1.98, color: upper ? SPRUCE : 0x30506b })
  k.panel('trim', 0x252f35, f.front, 0, .28, .036, 1.78, .09)
  for (const s of [-1, 1]) {
    const side = s > 0 ? f.right : f.left
    k.win(f.front, s * w * .335, .81, .55, 1.2, { lit: s > 0, cross: false })
    k.win(side, 0, .81, .65, 1.2)
    if (upper) k.win(side, 0, 3.04, .65, 1.32, { lit: s > 0 })
  }
  if (upper) {
    k.row(f.front, 3, w * .82, 3.04, .65, 1.32, { lit: j => j !== 0 })
    k.block('trim', TRIM, w + .13, .13, d + .09, 0, 2.5, z + d / 2)
  }
  k.block('fixed', CONCRETE, 1.9, .23, .62, 0, 0, f.front.z + .31)
  k.corners(w, d, top, 0, z + d / 2)
  truss(k, 0, top + .1, f.front.z + .16, w * .46, .71)
}

export const variants = {
  // A small hirsimökki. Projecting crossed log ends, a pair of shutters and a sheltered bench.
  torp(k, { w, d, h }) {
    k.walls(w, d, h)
    const f = k.faces(w, d)
    k.gableRoof(w, d, h, 1.52, { over: .46 })
    for (const side of Object.values(f)) k.courses(side, side.len, .34, h - .34, .24, 0x4e372b)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx * (w / 2 - .09), z = sz * (d / 2 - .09)
      k.block('wall', SHADE, .18, h - .34, .52, x, .34, z)
      k.block('wall', SHADE, .52, h - .34, .18, x, .34, z)
      for (let i = 0; i < 8; i++) {
        const a = i % 2 === 0, end = a ? .19 : .025
        k.block('trim', a ? 0xb87b48 : 0x785034, end, .204, a ? .025 : .19,
          x + (a ? 0 : .26 * sx), .35 + i * .24, z + (a ? .26 * sz : 0))
      }
    }
    k.door(f.front, -.98, { w: .78, h: 1.62, color: SPRUCE })
    k.win(f.front, .84, .93, .93, .86, { lit: true })
    for (const s of [-1, 1]) {
      const u = .84 + s * .75
      k.bar(SPRUCE, f.front, u, .88, .34, .99, .085)
      for (const y of [1.01, 1.66]) k.panel('trim', 0x72927a, f.front, u, y, .34, .06, .09)
    }
    for (const side of [f.left, f.right]) {
      k.win(side, -.37, .88, .82, .85, { lit: side === f.right })
      k.win(side, 0, h + .25, .48, .42, { cross: false })
    }
    k.row(f.back, 2, w * .77, .87, .84, .9)
    k.block('fixed', DECK, w - .28, .22, .94, 0, 0, f.front.z + .47)
    k.bench(.82, .22, f.front.z + .38, 1.57)
    k.chimney(-.92, h + .68, -.42, 1.33)
  },

  // A one-storey weatherboard house with an enclosed veranda and decorated gables.
  veranda(k, { w, d, h }) {
    k.walls(w, d, h)
    k.gableRoof(w, d, h, 2.18, { over: .37 })
    const f = k.faces(w, d)
    glassPorch(k, f.front.z, 3.08, 2.42, false)
    for (const s of [-1, 1]) {
      const side = s > 0 ? f.right : f.left
      k.win(f.front, s * 2.31, .9, .92, 1.39, { lit: s < 0, six: true })
      k.planter(f.front, s * 2.31, .62, 1.06, 0xc84970)
      k.row(side, 2, d * .83, .9, 1.05, 1.39, { six: true })
      k.win(side, 0, h + .31, .86, .93)
      k.chimney(s * 1.58, h + 1.5, -.11, 1.28)
    }
    k.row(f.back, 4, w * .91, .9, .94, 1.39, { six: true })
    for (const side of Object.values(f)) {
      k.courses(side, side.len, .34, h - .4, .27, 0x978370)
      k.bar(TRIM, side, 0, h - .35, side.len, .1, .085)
    }
    k.corners(w, d, h)
  },

  // Tall, long double farmhouse. Two hearths, two storeys of paired six-pane windows and a central stair porch.
  parstuga(k, { w, d, h }) {
    k.walls(w, d, h)
    k.gableRoof(w, d, h, 2.12, { over: .43 })
    const f = k.faces(w, d)
    glassPorch(k, f.front.z, 3.18, h - .28, true)
    for (const side of Object.values(f)) {
      k.boards(side, side.len, .34, h - .39, .38, 0x723226)
      k.bar(TRIM, side, 0, 2.59, side.len, .11, .13)
      k.bar(TRIM, side, 0, h - .22, side.len, .12, .13)
    }
    for (const s of [-1, 1]) {
      const side = s > 0 ? f.right : f.left
      for (const y of [.91, 3.14]) {
        for (const u of [2.47, 4.08]) k.win(f.front, s * u, y, .89, 1.27, { six: true, lit: (y > 2) === (s > 0) })
        k.row(side, 2, d * .89, y, .96, 1.27, { six: true, lit: i => i === 1 && y < 2 })
      }
      k.win(side, 0, h + .33, .71, .74)
      k.chimney(s * 2.77, h + 1.25, 0, 1.53)
    }
    for (const y of [.91, 3.14]) k.row(f.back, 6, w * .97, y, .89, 1.27, { six: true, lit: i => i % 3 === (y < 2 ? 1 : 0) })
    k.corners(w, d, h)
  },

  // A seaside timber villa. The fretwork on the veranda and the king post under the cross gable are white.
  spetsvilla(k, { w, d, h }) {
    const f = k.faces(w, d), x = -1.65, z = f.front.z
    k.walls(w, d, h)
    k.hipRoof(w, d, h, 3.1, { over: .42 })
    k.walls(2.94, 1.04, h + .18, x, z + .37)
    k.gableRoof(3.58, 2.94, h + .18, 1.69, { x, z: z - .9, ry: Math.PI / 2, over: .31 })
    const bay = k.faces(2.94, 1.04, x, z + .37)
    for (const y of [.82, 3.16]) {
      k.row(bay.front, 2, 2.45, y, .98, 1.36, { lit: i => i === 1 || y < 1, six: true })
      for (const side of [f.left, f.right]) k.row(side, 3, d * .9, y, 1.1, 1.36, { six: true, lit: j => j === 1 })
      k.row(f.back, 4, w * .9, y, 1.02, 1.36, { six: true })
    }
    k.win(bay.front, 0, h + .42, .65, .66)
    truss(k, x, h + 1.25, bay.front.z + .28, .62, .62)
    k.corners(w, d, h)
    k.corners(2.94, 1.04, h + .15, x, z + .37)
    k.door(f.front, .85, { w: .98, h: 1.93, color: OXBLOOD })
    k.win(f.front, 2.55, .82, 1.16, 1.32, { lit: true, six: true })
    k.row({ ...f.front, x: 1.7 }, 2, 3.26, 2.95, 1.08, 1.55)
    k.block('fixed', DECK, 3.77, .24, 1.27, 1.71, 0, z + .635)
    k.balcony(f.front, 1.71, 2.46, 3.77, { d: 1.27, panel: SPRUCE })
    k.roof([[.77, 0], [-.77, .71]], 3.78, { x: 1.71, z: z + .63, y: 4.64, over: .18, ends: false })
    for (const px of [.08, 1.71, 3.36]) {
      k.block('fixed', TRIM, .13, 4.43, .13, px, .24, z + 1.17)
      for (const y of [2.23, 4.36]) k.block('trim', TRIM, .26, .13, .24, px, y, z + 1.17)
    }
    for (const y of [2.34, 4.51]) {
      k.block('trim', TRIM, 3.78, .15, .12, 1.71, y, z + 1.17)
      for (let i = 0; i < 16; i++) k.add('trim', box(.145, .145, .09).center(), TRIM,
        { x: .09 + i * .216, y: y - .024, z: z + 1.17, rz: Math.PI / 4 })
    }
    for (let i = 0; i < 13; i++) k.block('trim', TRIM, .067, .66, .05, .2 + i * .25, 2.6, z + 1.294)
    k.block('trim', TRIM, w + .15, .15, d + .15, 0, 2.5, 0)
    k.chimney(-.5, h + 1.36, -.73, 2.45)
  },

  // A low manor in the manner of Näsi. A long run of tall windows, tiny roof lights and a classical portico.
  herrgard(k, { w, d, h }) {
    k.walls(w, d, h)
    k.roof([[d / 2, 0], [1.32, 1.59], [0, 1.94], [-1.32, 1.59], [-d / 2, 0]], w, { y: h, over: .27 })
    const f = k.faces(w, d), z = f.front.z
    k.block('fixed', 0x918a7f, w + .08, .36, d + .08, 0, .34, 0)
    k.block('trim', TRIM, w + .21, .14, d + .21, 0, .64, 0)
    k.block('trim', TRIM, w + .15, .12, d + .15, 0, h - .31, 0)
    for (const side of Object.values(f)) k.courses(side, side.len, .82, h - 1.2, .28, 0xb69b77)
    for (const side of [f.left, f.right]) {
      k.row(side, 3, 3.93, 1.23, .79, 1.81, { six: true })
      k.row(side, 2, 2.45, h + .31, .66, .72)
    }
    k.row(f.back, 7, w * .94, 1.23, .79, 1.81, { six: true, lit: i => i % 3 === 1 })
    for (const s of [-1, 1]) {
      k.row({ ...f.front, x: s * 3.28 }, 3, 3.67, 1.23, .76, 1.81, { six: true, lit: i => i === 1 })
      const x = s * 2.45
      k.block('wall', SHADE, .86, .96, .67, x, h + .23, z - .5)
      k.block('roof', PAINT, .99, .1, .87, x, h + 1.19, z - .46)
      k.win({ x, z: z - .165, ry: 0 }, 0, h + .53, .58, .54)
      k.chimney(s * 3.46, h + 1.52, -.1, 1.28)
    }
    k.door(f.front, 0, { w: 1.31, h: 2.15, color: SPRUCE })
    k.win(f.front, 0, 2.48, 1.31, .43, { cross: false, lit: true })
    k.block('fixed', CONCRETE, 2.98, .39, 1.17, 0, 0, z + .585)
    for (const x of [-1.27, -.98, .98, 1.27]) {
      k.block('fixed', TRIM, .17, 2.86, .17, x, .39, z + .94)
      for (const y of [.39, 3.08]) k.block('trim', TRIM, .24, .17, .24, x, y, z + .94)
    }
    k.block('fixed', TRIM, 3.02, .23, 1.25, 0, 3.23, z + .59)
    k.gableRoof(1.62, 3, 3.46, .87, { z: z + .37, ry: Math.PI / 2, over: .14, thick: .12 })
    k.corners(w, d, h - .08)
  },

  // Garden-city duplex. The three attic sashes and the fanlight are typical of the wooden houses in Käpylä.
  tradgard(k, { w, d, h }) {
    k.walls(w, d, h)
    k.brokenRoof(w, d, h, 2.96, { over: .36 })
    const f = k.faces(w, d), z = f.front.z
    k.block('fixed', 0x847970, w + .07, .53, d + .07, 0, .34, 0)
    for (const side of Object.values(f)) k.boards(side, side.len, .88, h - 1, .3, 0x61362a)
    for (const s of [-1, 1]) {
      const side = s > 0 ? f.right : f.left, x = s * 3.49
      k.row(side, 2, 4.06, 1.26, 1.03, 1.54, { six: true })
      k.row(side, 3, 2.93, h + .19, .67, 1.24, { six: true, lit: i => i === 1 })
      // Two concentric half-discs, with a pair of white radial glazing bars.
      for (const r of [.49, .405]) {
        const arc = Array.from({ length: 11 }, (_, i) => [r * Math.cos(i * Math.PI / 10), r * Math.sin(i * Math.PI / 10), 0])
        k.add('trim', poly(arc), r > .45 ? TRIM : GLASS, { x: s * (w / 2 + (r > .45 ? .04 : .06)), y: h + 1.82, ry: side.ry })
      }
      k.bar(TRIM, side, 0, h + 1.77, 1.07, .07, .11)
      for (const a of [-.57, .57]) k.add('trim', box(.045, .43, .04), TRIM, { x: s * (w / 2 + .08), y: h + 1.81, rx: a })
      k.row({ ...f.front, x: s * 1.26 }, 2, 2.36, 1.26, .83, 1.54, { six: true, lit: i => i === +(s > 0) })
      k.walls(2.17, 1.04, 2.68, x, z + .52)
      k.shedRoof(2.17, 1.04, 2.68, -.41, { x, z: z + .52, over: .19 })
      const entry = k.faces(2.17, 1.04, x, z + .52)
      k.door(entry.front, s * .36, { h: 2.09, w: .89, color: s > 0 ? SPRUCE : 0x3c4656 })
      k.win(entry.front, -s * .58, .97, .51, 1.16, { lit: true })
      for (const end of [entry.left, entry.right]) k.win(end, 0, .97, .69, 1.16)
      k.corners(2.17, 1.04, 2.66, x, z + .52)
      k.block('fixed', DECK, 1.51, .38, .68, x + s * .36, 0, entry.front.z + .34)
      k.chimney(s * 2.2, h + 2.41, -.23, 1.07)
    }
    k.row(f.back, 6, w * .89, 1.26, .91, 1.54, { six: true, lit: i => i % 3 !== 2 })
    k.corners(w, d, h - .15)
  },

  // White-rendered Functionalist villa. The ribbon windows, eaves and plinth all follow the same rounded corner.
  rundhus(k, { w, d, h }) {
    const f = k.faces(w, d), W = w / 2, D = d / 2, R = 1.64, n = 6, angle = Math.PI / (2 * n)
    const edge = (lift, y) => {
      const points = [[-W - lift, y, D + lift]]
      for (let i = 0; i <= n; i++) points.push([W - R + (R + lift) * Math.sin(i * angle), y, D - R + (R + lift) * Math.cos(i * angle)])
      points.push([W + lift, y, -D - lift], [-W - lift, y, -D - lift])
      return points
    }
    const band = (part, color, lift, y, top) => {
      const lo = edge(lift, y), hi = edge(lift, top)
      for (let i = 0; i < lo.length; i++) {
        const j = (i + 1) % lo.length
        k.add(part, poly([lo[i], lo[j], hi[j], hi[i]]), color)
      }
    }
    band('fixed', PLINTH, .052, -SKIRT, .37)
    k.add('fixed', poly(edge(.052, .37)), PLINTH)
    band('wall', PAINT, 0, .37, h)
    band('wall', SHADE, .18, h, h + .19)
    k.add('wall', poly(edge(.18, h).reverse()), SHADE)
    k.add('roof', poly(edge(.18, h + .19)), PAINT)
    const chord = 2 * R * Math.sin(angle / 2), mid = R * Math.cos(angle / 2)
    for (const y of [.89, 3.45]) {
      const lit = y < 2, length = 1.79
      for (const [face, u] of [[f.front, W - R - length / 2], [f.right, -D + R + length / 2]]) {
        k.panel(lit ? 'lit' : 'fixed', GLASS, face, u, y, length + .04, 1.19, .04)
        k.bar(TRIM, face, u, y - .08, length + .04, .08, .11)
        k.panel('trim', METAL, face, u, y, .064, 1.19, .07)
      }
      for (let i = 0; i < n; i++) {
        const ry = angle * (i + .5)
        const face = { x: W - R + mid * Math.sin(ry), z: D - R + mid * Math.cos(ry), ry }
        k.panel(lit ? 'lit' : 'fixed', GLASS, face, 0, y, chord + .028, 1.19, .04)
        k.panel('trim', METAL, face, -chord / 2, y, .044, 1.19, .066)
        k.bar(TRIM, face, 0, y - .08, chord + .028, .08, .11)
      }
    }
    k.door(f.front, -1.96, { color: TIMBER_PANEL, h: 2.03, frame: TRIM })
    k.lamp(f.front, -1.19, 1.59)
    k.win(f.front, -1.92, 2.86, 1.56, 1.78, { ...pale, lit: true })
    k.balcony(f.front, -1.87, 2.57, 2.37, { d: 1.11, panel: 0x964934 })
    for (const y of [.89, 3.45]) {
      k.row(f.back, 3, w * .91, y, 1.48, 1.19, pale)
      k.win(f.left, -.88, y, 2.11, 1.19, { ...pale, lit: y > 2 })
    }
    for (const r of [.49, .405]) k.add('trim', cyl(r, r, .065, 16).rotateZ(Math.PI / 2), r > .45 ? METAL : GLASS,
      { x: -W - (r > .45 ? 0 : .04), y: 2.65, z: 1.41 })
    k.block('wall', PAINT, .93, 1.15, .81, -1.33, h + .16, -1.41)
    k.block('fixed', CAP, 1.04, .095, .92, -1.33, h + 1.31, -1.41)
    k.flue(-1.33, h + 1.405, -1.41)
  },

  // Post-war rintamamiestalo. A steep roof around the central flue, cellar lights, a small lean-to vestibule.
  egnahem(k, { w, d, h }) {
    const f = k.faces(w, d), z = f.front.z, x = -.88
    k.walls(w, d, h)
    k.gableRoof(w, d, h, 2.66, { over: .34 })
    k.block('fixed', 0x918b81, w + .08, .35, d + .08, 0, .34, 0)
    k.walls(2.07, 1.04, 2.36, x, z + .52)
    k.shedRoof(2.07, 1.04, 2.36, -.44, { x, z: z + .52, over: .18 })
    const entry = k.faces(2.07, 1.04, x, z + .52)
    k.door(entry.front, -.32, { color: 0x603e27, h: 1.89 })
    k.win(entry.front, .61, 1, .41, 1.01, { lit: true, cross: false })
    for (const side of [entry.right, entry.left]) k.win(side, 0, 1, .66, 1, { cross: false })
    k.corners(2.07, 1.04, 2.36, x, z + .52)
    k.win(f.front, 1.44, 1, 1.64, 1.31, { ...pale, lit: true })
    k.panel('trim', TRIM, f.front, 1.13, 1, .07, 1.31, .095)
    k.row(f.back, 2, w * .91, 1, 1.53, 1.31)
    for (const side of [f.right, f.left]) {
      k.row(side, 2, d * .8, 1, 1.16, 1.31)
      k.row(side, 2, 1.95, h + .34, .74, 1.1, { ...pale, lit: i => i === 1 })
      for (const u of [-1.1, 1.1]) k.panel('trim', GLASS, side, u, .4, .76, .2, .06)
    }
    for (const side of Object.values(f)) k.courses(side, side.len, .7, h - .72, .29, 0x9d8b72)
    k.corners(w, d, h)
    k.ladder(f.left, 1.98, h - .18)
    k.chimney(.15, h + 1.9, -.15, 1.48)
  },

  // A low brick atrium house. An open court between two short wings, with a timber pergola over the entry.
  atrium(k, { w, d, h }) {
    const end = d / 2, set = 2.6, span = d - set, back = k.faces(w, span, 0, -set / 2)
    k.walls(w, span, h, 0, -set / 2)
    k.flatRoof(w, span, h, { z: -set / 2 })
    k.door(back.front, -1.02, { color: PINE, h: 1.95 })
    k.win(back.front, .87, .43, 1.97, 1.78, { ...dark, lit: true })
    k.row(back.back, 4, w * .91, .88, 1.59, 1.28, dark)
    for (const s of [-1, 1]) {
      const wing = 2.08, x = s * (w - wing) / 2, z = span / 2
      k.walls(wing, set, h, x, z)
      k.flatRoof(wing, set, h, { x, z })
      const f = k.faces(wing, set, x, z)
      k.win(f.front, 0, 1.49, 1.56, .57, { ...dark, lit: s > 0 })
      k.win(s < 0 ? f.right : f.left, 0, .56, 1.71, 1.61, dark)
      k.win(s < 0 ? back.left : back.right, 0, 1.3, 1.9, .76, dark)
      k.block('fixed', INK, wing + .16, .37, set + .1, x, h - .02, z)
      for (const side of [f.front, s < 0 ? f.left : f.right]) k.courses(side, side.len, .34, h - .4, .29)
      k.bar(0x653d2a, f.front, 0, 1.12, wing, .22, .06)
    }
    k.block('fixed', INK, w + .16, .37, span + .16, 0, h - .02, -set / 2)
    k.block('fixed', DECK, w - 4.16, .21, set, 0, 0, span / 2)
    // Knee wall and timber cap, leaving a clear path to the front steps.
    k.walls(2.16, .24, .98, 1.05, end - .12)
    k.block('fixed', CAP, 2.22, .09, .3, 1.05, .98, end - .12)
    k.block('fixed', TIMBER_PANEL, 4.4, .18, .16, 0, 2.41, end - .24)
    for (let i = 0; i < 10; i++) k.block('trim', PINE, .1, .15, set + .1, -1.98 + i * .44, 2.59, span / 2)
    k.block('fixed', CONCRETE, 2.1, .22, 1.16, -1.9, h + .38, -1.62)
    k.block('fixed', 0x536973, 1.94, .08, 1.02, -1.9, h + .6, -1.62)
    k.chimney(2.2, h + .38, -1.95, 1.03)
  },

  // A split-level house. Unequal pitched wings meet at a high strip of clerestory glazing.
  sax(k, { w, d, h }) {
    const left = w * .56, right = w - left, cut = left - w / 2
    const a = -right / 2, b = left / 2, low = h - .24
    k.walls(left, d, h, a)
    k.walls(right, d - .6, low, b, -.3)
    k.shedRoof(d, left, h, 2.05, { x: a, ry: Math.PI / 2, over: .4 })
    k.shedRoof(d - .6, right, low, -.89, { x: b, z: -.3, ry: Math.PI / 2, over: .33 })
    const high = k.faces(left, d, a), entry = k.faces(right, d - .6, b, -.3)
    for (const side of [high.front, high.back, entry.front, entry.back, high.left, entry.right]) k.courses(side, side.len, .34, 1.86, .29)
    k.panel('fixed', 0x70462f, high.front, .25, 2.24, left - .5, .61, .016)
    k.win(high.front, -.33, .8, 3.74, 1.29, { ...dark, lit: true })
    k.panel('trim', INK, high.front, -1.36, .8, .08, 1.29, .085)
    k.win(high.front, 1.23, 3.09, 1.99, .61, dark)
    k.row(high.left, 2, d * .77, 1.11, 1.26, 1.04, dark)
    k.row(high.right, 3, d * .82, 3.73, 1.03, .61, { ...dark, lit: i => i === 2 })
    k.row(high.back, 2, left * .84, .75, 1.76, 1.44, dark)
    k.door(entry.front, -1.15, { color: PINE, h: 1.92 })
    k.win(entry.front, .75, 1.05, 1.73, 1.03, dark)
    k.row(entry.back, 2, right * .86, .92, 1.33, 1.18, dark)
    k.win(entry.right, -.58, 1.12, 1.67, .99, { ...dark, lit: true })
    k.block('fixed', 0x70462f, 1.94, .15, 1.22, b - 1.15, 2.25, entry.front.z + .6)
    k.block('fixed', STACK, .74, h + 2.69, .88, cut - .78, 0, -.62)
    k.block('fixed', CAP, .92, .13, 1.06, cut - .78, h + 2.69, -.62)
    k.flue(cut - .78, h + 2.82, -.62)
    k.planter(high.front, -.94, .53, 1.42, 0xffc054)
  },

  // Single-storey garden row. Three colour-coded entrances, patio screens and raised rooflights.
  kedja(k, { w, d, h }) {
    const f = k.faces(w, d), span = w / 3
    k.walls(w, d, h)
    k.flatRoof(w, d, h)
    k.block('fixed', TRIM, w + .32, .36, d + .32, 0, h - .07, 0)
    for (const [i, color] of [0x38695a, 0xc85934, 0xe7a735].entries()) {
      const x = (1 - i) * span
      k.panel('fixed', color, f.front, x, .35, span - .12, h - .47, .023)
      k.door(f.front, x - 1.33, { h: 1.89, color: INK })
      k.win(f.front, x + .82, .76, 2.16, 1.39, { ...pale, lit: !!i })
      k.win(f.back, x, .4, 3.62, 1.87, { ...dark, lit: i === 0 })
      k.block('fixed', METAL, 1.98, .115, 1.08, x - 1.33, 2.24, f.front.z + .52)
      k.block('fixed', TRIM, .17, h - .08 + SKIRT, 1.26, x - 2.36, -SKIRT, f.front.z + .57)
      k.block('fixed', TIMBER_PANEL, .14, 1.38 + SKIRT, 1.13, x - 2.36, -SKIRT, f.back.z - .565)
      for (let u = -2; u < 2; u += .31) k.panel('trim', 0x573f2e, f.front, x + u, .36, .022, h - .5, .034)
      k.block('fixed', INK, 2.16, .36, 1.26, x, h + .35, .22)
      k.block('fixed', 0x718995, 2.03, .05, 1.11, x, h + .71, .22)
      k.planter(f.front, x + .84, .43, 1.3, i === 1 ? 0xf3dc94 : 0xe0584d)
    }
    for (const side of [f.right, f.left]) {
      k.row(side, 2, d * .8, 1.25, 1.29, .83, dark)
      k.courses(side, d, .35, h - .48, .31)
    }
  },

  // A plastered post-war walk-up: hipped tile roof, stairwell lights and stacked steel-fronted balconies.
  arava(k, { w, d, h }) {
    k.walls(w, d, h)
    k.hipRoof(w, d, h, 1.87, { over: .42 })
    const f = k.faces(w, d)
    k.block('fixed', 0x897f72, w + .07, .33, d + .07, 0, .34, 0)
    k.panel('fixed', TRIM, f.front, 0, .35, 1.76, h - .49, .03)
    k.door(f.front, 0, { h: 1.97, w: 1.16, color: SPRUCE, frame: TRIM })
    k.block('fixed', 0x685748, 2.16, .14, 1.12, 0, 2.29, d / 2 + .56)
    for (let i = 0; i < 3; i++) {
      const y = .96 + i * 2.25
      if (i) k.win(f.front, 0, y - .43, .83, 1.91, { frame: SPRUCE, lit: true })
      k.row(f.back, 4, w * .91, y, 1.5, 1.23, { ...pale, lit: j => (i + j) % 3 === 1 })
      for (const s of [-1, 1]) {
        const u = s * 3.5
        k.win(f.front, s * 1.66, y, .86, 1.23, { ...pale, lit: i === 0 && s < 0 })
        k.win(f.front, u, i ? y - .48 : y, 1.65, i ? 1.72 : 1.23, { ...pale, lit: i === 1 || s > 0 })
        k.row(s < 0 ? f.left : f.right, 2, d * .82, y, 1.33, 1.23, { ...pale, lit: j => i === j })
        if (i) k.balcony(f.front, u, y - .67, 2.18, { d: .86, panel: 0x4e746c })
      }
    }
    for (const x of [-2.32, 2.32]) k.chimney(x, h + 1.05, -.6, 1.34)
  },

  // Two black timber cabins on one deck. The sauna has its own flue, with a covered passage to the main room.
  skargard(k, { w, d, h }) {
    const main = 4.12, x = (main - w) / 2, bath = 1.76, b = (w - bath) / 2
    const f = k.faces(main, d, x), sauna = k.faces(bath, d - .42, b, -.21)
    k.walls(main, d, h, x)
    k.shedRoof(main, d, h, 1.06, { x, over: .45 })
    k.walls(bath, d - .42, h - .19, b, -.21)
    k.shedRoof(bath, d - .42, h - .19, -.46, { x: b, z: -.21, over: .22 })
    k.block('roof', SHADE, 1.15, .16, d - .3, 1.18, h - .45, -.12)
    k.block('fixed', DECK, w + .1, .23, 1.35, 0, 0, d / 2 + .675)
    k.block('fixed', DECK, 2.71, .23, d, 2.05, 0, 0)
    for (let i = 0; i < 6; i++) k.block('trim', 0x684528, w, .012, .023, 0, .23, d / 2 + (i + .5) * .225)
    k.door(f.front, 1.31, { h: 2.06, color: PINE })
    for (const u of [-1.46, -.61, .24]) {
      k.win(f.front, u, .38, .68, 2.06, { ...dark, lit: u < 0 })
      k.win(f.front, u, 2.7, .68, .68, dark)
    }
    k.win(f.left, -.89, .41, 2.09, 2.03, dark)
    k.win(f.left, 1.09, 1.54, 1.18, .64, { ...dark, lit: true })
    k.row(f.back, 2, main * .91, 1.41, 1.24, .69, dark)
    k.win(sauna.front, 0, 1.28, 1.25, .71, { ...dark, lit: true })
    k.win(sauna.right, .17, 1.39, 2.58, .62, dark)
    k.win(sauna.back, 0, 1.33, 1.1, .78, dark)
    k.panel('fixed', PINE, sauna.left, .85, .21, .77, 1.87, .07)
    for (const side of [sauna.front, sauna.right, sauna.back, f.front, f.left, f.back]) k.boards(side, side.len, .34, h - .54, .24, 0x171b1b)
    k.add('fixed', cyl(.16, .16, 1.78, 8), 0x8c5939, { x: b, y: h, z: -.69 })
    k.add('trim', cyl(.22, .22, .084, 8), INK, { x: b, y: h + 1.66, z: -.69 })
    k.flue(b, h + 1.78, -.69)
    for (let i = 0; i < 6; i++) k.block('trim', PINE, .09, 2.27, .12, b - .78 + i * .17, .23, 2.08)
  },

  // Porvoo's west bank: an ochre, gable-fronted two-storey home with a deep loggia and timber sun screens.
  strandhus(k, { w, d, h }) {
    const f = k.faces(w, d), z = d / 2, rise = 1.61
    k.walls(w, d, h)
    k.gableRoof(d + .95, w, h, rise, { z: .475, ry: Math.PI / 2, over: .16, ends: false })
    k.add('wall', poly([[-w / 2, h, -z], [0, h + rise, -z], [w / 2, h, -z]]), PAINT)
    k.add('fixed', poly([[-w / 2, h, z], [w / 2, h, z], [0, h + rise, z]]), GLASS)
    k.panel('fixed', INK, f.front, 0, .34, w - .24, h - .34, .018)
    k.door(f.front, -1.72, { color: TIMBER_PANEL, h: 2.04 })
    k.win(f.front, -.47, .42, 1.04, 1.85, { ...dark, lit: true })
    k.win(f.front, 1.37, .42, 2.12, 1.85, dark)
    for (const u of [-1.28, 1.28]) {
      k.win(f.front, u, 2.73, 2.24, 1.95, { ...dark, lit: u > 0 })
      k.win(f.back, u, 3.05, 1.34, 1.46, { ...dark, lit: u < 0 })
    }
    k.row(f.back, 3, w * .92, .91, 1.03, 1.35, dark)
    for (const side of [f.right, f.left]) {
      k.boards(side, d, .34, h - .34, .25, 0x803f25)
      k.win(side, -.91, 3.09, 1.73, 1.41, dark)
      k.win(side, 1.08, .95, .89, 1.34, { ...dark, lit: side === f.right })
    }
    k.block('fixed', DECK, w, .22, 1.12, 0, 0, z + .56)
    k.balcony(f.front, -1.29, 2.43, 2.58, { d: .96, panel: 0x4a6061 })
    k.block('fixed', TIMBER_PANEL, w / 2, .14, .96, w / 4, 2.43, z + .48)
    for (const [x, top] of [[-2.61, h], [0, h + rise], [2.61, h]]) k.block('fixed', PINE, .11, top - .22, .11, x, .22, z + .88)
    k.block('fixed', PINE, w - .1, .14, .12, 0, 2.42, z + .98)
    k.block('fixed', PINE, w - .1, .12, .12, 0, h - .13, z + .91)
    for (let i = 1; i < 12; i++) k.block('trim', PINE, .075, 2.2, .095, i * .22, .22, z + .97)
    for (let i = 0; i < 8; i++) {
      const t = 2.73 + i * .43, len = Math.min(2.62, (h + rise - t) * (w / 2) / rise)
      k.block('trim', 0xe1b57c, len, .062, .08, len / 2, t, z + .97)
    }
    k.block('fixed', METAL, .34, 1.51, .42, -1.32, h + .55, -1.37)
    k.flue(-1.32, h + 2.06, -1.37)
  },

  // A projecting upper storey above a recessed wooden entrance. The solar array follows the pitch.
  solhus(k, { w, d, h }) {
    const z = .96, base = k.faces(w - .95, d - z, -.475, -z / 2)
    k.walls(w - .95, d - z, 2.48, -.475, -z / 2, SHADE)
    k.block('wall', PAINT, w, h - 2.48, d, 0, 2.48, 0)
    k.block('fixed', INK, w + .04, .16, d + .04, 0, 2.38, 0)
    k.shedRoof(w, d, h, -1.26, { over: .13 })
    const f = k.faces(w, d)
    k.panel('fixed', PINE, base.front, 0, .35, base.front.len, 2.03, .019)
    k.door(base.front, -1.55, { color: INK, h: 2.02 })
    k.win(base.front, .86, .4, 2.92, 1.77, { ...dark, lit: true })
    k.win(base.right, -.34, .42, 2.83, 1.74, dark)
    k.win(base.left, .41, 1.32, 1.46, .74, dark)
    k.row(base.back, 2, base.back.len * .89, .72, 1.94, 1.42, dark)
    k.block('fixed', DECK, w, .22, z + .4, 0, 0, d / 2 - z / 2 + .2)
    k.block('fixed', INK, .17, 2.21, .17, w / 2 - .23, .22, d / 2 - .2)
    for (let i = 0; i < 6; i++) k.block('trim', PINE, .092, 2.2, .13, .32 + i * .4, .22, d / 2 - .21)
    k.win(f.front, -1.49, 3.02, 2.16, 1.37, dark)
    k.win(f.front, 1.56, 2.86, 2.57, 1.62, { ...dark, lit: true })
    k.win(f.right, -.8, 2.86, 3.03, 1.62, { ...dark, lit: true })
    k.win(f.left, .3, 3.55, 2.69, .79, dark)
    k.row(f.back, 3, w * .9, 3.4, 1.25, 1.52, dark)
    const pitch = Math.atan(1.26 / d)
    k.add('fixed', box(5.41, .099, 3.77).center(), INK, { y: h + .87, rx: pitch })
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
      const v = s * .92
      k.add('trim', box(1.01, .035, 1.79).center(), (i + s) % 2 ? 0x304767 : 0x293f5d,
        { x: (i - 2) * 1.06, y: h + .946 - v * Math.sin(pitch), z: v * Math.cos(pitch), rx: pitch })
    }
  },

  // Four floors of timber flats split into two street gables, with recessed-colour balcony stacks.
  trahus(k, { w, d, h }) {
    const span = w / 2
    for (const s of [-1, 1]) {
      const x = s * w / 4, z = s * .22, top = h + .39 * s
      k.walls(span, d, top, x, z, s > 0 ? SHADE : PAINT)
      k.gableRoof(d, span, top, 2.17, { x, z, ry: Math.PI / 2, over: .105 })
      const f = k.faces(span, d, x, z), side = s > 0 ? f.right : f.left, u = 1.64 * s
      k.boards(f.front, span, .35, top - .35, .29, 0x8b4329)
      k.boards(side, d, .35, top - .35, .29, 0x8b4329)
      k.panel('fixed', 0x553933, f.front, u, .35, 2.96, top - .35, .021)
      k.door(f.front, -1.58 * s, { w: 1.22, h: 2.02, color: TIMBER_PANEL })
      k.block('fixed', METAL, 2.27, .12, 1.03, x - 1.58 * s, 2.2, f.front.z + .5)
      for (let n = 0; n < 4; n++) {
        const y = .64 + 2.26 * n
        k.win(f.front, u, y - .18, 2.44, 1.8, { ...dark, lit: n % 3 === (s > 0 ? 1 : 0) })
        if (n) {
          k.balcony(f.front, u, y - .46, 2.98, { d: .9, panel: 0x5e787f })
          k.win(f.front, -1.59 * s, y, 1.55, 1.53, { ...dark, lit: n === 2 })
        }
        k.row(side, 3, d * .94, y, 1.07, 1.51, { ...dark, lit: i => (i + n) % 3 === 0 })
        k.row(f.back, 3, span * .89, y, 1.42, 1.51, { ...dark, lit: i => (n + i * s) % 3 === 1 })
      }
      k.win(f.front, 0, top + .17, 1.74, 1.02, { ...dark, lit: s > 0 })
      k.win(f.back, 0, top + .17, 1.74, 1.02, dark)
      k.block('fixed', METAL, 3.1, .12, 1.01, x + u, top - .09, f.front.z + .5)
      for (const j of [-1, 1]) k.block('trim', PINE, .095, top - .41, .12, x + u + j * 1.43, .32, f.front.z + .91)
    }
  },
}
