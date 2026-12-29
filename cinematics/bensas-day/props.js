// Cat-height hardware, canteen plants and the old yard's fixtures for sets.js.
import * as T from 'three'
import { piece, cyl, box, bar, round, steel, dark, red } from '../arkivet-lib/model.js'
import { random } from '../arkivet-lib/print.js'
import { slab } from './finishes.js'

const bead = new T.TorusGeometry(1, .055, 8, 48)
const bolt = new T.CylinderGeometry(.5, .5, 1, 6)
const leaf = new T.SphereGeometry(.5, 9, 6)

export function pot(g, x, y, z, s, seed) {
  const rnd = random(seed)
  piece(g, new T.CylinderGeometry(.15, .108, .24, 32), 0x9e4c32, x, y + .12 * s, z, s, s, s)
  cyl(g, 0xbc6844, x, y + .217 * s, z, .163 * s, .05 * s)
  cyl(g, 0x39251a, x, y + .244 * s, z, .146 * s, .012 * s)
  for (let j = 0; j < 19; j++) {
    const a = j * 2.4, h = s * (.13 + rnd() * .28), dx = s * .16 * Math.cos(a), dz = s * .16 * Math.sin(a)
    const b = y + .24 * s
    bar(g, 0x47632e, [x, b, z], [x + dx, b + h, z + dz], .003 * s)
    for (let i = 0; i < 7; i++) {
      const t = .38 + .094 * i, u = a + i * 2.4
      piece(g, leaf, [0x476b29, 0x759639, 0x97b445][i % 3], x + dx * t + .046 * s * Math.sin(u),
        b + h * t, z + dz * t + .046 * s * Math.cos(u), .046 * s, .012 * s, .117 * s).rotation.set(-.42, u, .2, 'YXZ')
    }
    if (j % 3 === 0) for (let i = 0; i < 6; i++)
      round(g, i % 2 ? 0x8d689a : 0xce9dbf, x + dx, b + h + i * s * .011, z + dz, s * .028, s * .019, s * .028)
  }
}

export function patio(g, z) {
  for (let j = -4; j <= 4; j++) {
    box(g, 0x746e64, j * .9 + .32, .0003, 0, .005, .0006, 5)
    box(g, 0x746e64, 0, .0003, j * .9 - .34, 9, .0006, .005)
  }
  slab(g, 'stone', 0, .06, z, 10, .12, .09)
  const rnd = random(81)
  for (let j = 0; j < 180; j++) {
    const x = rnd() * 5 - 2.5
    piece(g, leaf, j % 3 ? 0x855b27 : 0x85923a, x, .005, z + .08 + rnd() ** 3 * .66,
      .024, .007, .071).rotation.y = j * 1.8
  }
  cyl(g, 0x526266, -.91, 1.5, z + .095, .056, 3)
  for (const y of [.08, .39, 1.08]) cyl(g, steel, -.91, y, z + .095, .063, .032)
}

export function dial(g, x, y, z, angle) {
  cyl(g, 0x151d27, x, y, z, .116, .05).rotation.x = Math.PI / 2
  cyl(g, 0xf1edda, x, y, z + .028, .098, .008).rotation.x = Math.PI / 2
  piece(g, bead, steel, x, y, z + .031, .105, .105, .105)
  for (let i = -16; i <= 16; i++) {
    const a = i * .143
    box(g, i >= 11 ? red : dark, x + .08 * Math.sin(a), y + .08 * Math.cos(a), z + .033,
      i % 4 ? .002 : .004, i % 4 ? .009 : .018, .002).rotation.z = -a
  }
  bar(g, 0xaf2717, [x, y, z + .036], [x + .072 * Math.sin(angle), y + .072 * Math.cos(angle), z + .036], .003)
  cyl(g, dark, x, y, z + .038, .01, .007).rotation.x = Math.PI / 2
  for (const dx of [-.118, .118]) for (const dy of [-.122, .122])
    piece(g, bolt, steel, x + dx, y + dy, z, .013, .012, .013).rotation.x = Math.PI / 2
}

export function manifold(g) {
  slab(g, 'stone', .42, .04, 0, .46, .08, .46)
  for (const h of [.11, .23, .42, .46, .97]) {
    cyl(g, 0x556865, .42, h, 0, .167, .036)
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5
      piece(g, bolt, 0x8e7560, .42 + Math.cos(a) * .145, h, Math.sin(a) * .145, .023, .06, .023)
    }
  }
  bar(g, 0xa48952, [.42, .54, .08], [.42, .54, .22], .019)
  cyl(g, 0xb79952, .42, .57, .22, .016, .12)
  dial(g, .42, .72, .22, .65)
  for (let i = -3; i <= 4; i++) {
    const x = i * 1.2 + .4
    box(g, dark, x, 1.08, -2.8, .12, 2.16, .15)
    for (let k = 0; k < 4; k++) {
      const y = .6 + .42 * k
      box(g, steel, x, y - .14, -2.6, .08, .05, .6)
      cyl(g, k % 2 ? 0x496b66 : 0x884331, x, y, -2.6, .136, .068).rotation.z = Math.PI / 2
    }
  }
}

export function controlRoom(g) {
  // Banks of relay cabinets framing the windows.
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
    const x = side * (4.22 + i * .74)
    slab(g, 'iron', x, 1.21, -2.72, .719, 2.4, .52, 1.4, 0xd7e3ed)
    for (let j = 0; j < 11; j++) box(g, dark, x, 2.26 - j * .034, -2.45, .55, .012, .04)
    for (let j = 0; j < 6; j++) cyl(g, j % 3 ? 0x7acc8a : 0xe9a64a, x - .24 + j * .095, 1.7, -2.445, .024, .044).rotation.x = Math.PI / 2
    box(g, steel, x - .21, 1.09, -2.42, .04, .23, .082)
  }
  for (let i = -5; i <= 5; i++) box(g, 0x485666, i * .76, 2, -2.998, .042, 1.65, .072)
  for (let i = 0; i < 12; i++) box(g, 0xd3cfc0, 0, 2.79 - i * .125, -2.946, 7.64, .02, .108).rotation.x = -.52
  for (let i = -4; i <= 4; i++) {
    const x = i * .34
    slab(g, 'iron', x, 1.063, -.396, .335, .4, .024, .7, 0x969da4)
    dial(g, x, 1.08, -.376, Math.sin(i * 2.61) * 1.57)
    for (let j = -3; j <= 3; j++) box(g, j === i % 3 ? 0x65c797 : 0x162331, x + j * .038, .92, -.378, .032, .027, .018)
    for (let j = 0; j < 3; j++) {
      const z = .336 - j * .022
      box(g, 0x152332, x, .795 + j * .0035, z, .213, .006, .009)
    }
    cyl(g, dark, x + .125, .824, .314, .023, .063)
    cyl(g, steel, x + .125, .854, .314, .019, .01)
  }
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3
    cyl(g, steel, .88 + .066 * Math.cos(a), 1.41, -.48 + .066 * Math.sin(a), .004, .145)
  }
  cyl(g, dark, .88, 1.49, -.48, .074, .015)
}

export function underframe(g) {
  for (const side of [-1, 1]) {
    const z = .75 * side
    piece(g, bead, 0x937760, -4.27, .64, z, .166, .166, .166).rotation.y = Math.PI / 2
    for (let j = 0; j < 6; j++) {
      const a = j * Math.PI / 3
      piece(g, bolt, 0x6a5645, -4.272, .64 + .114 * Math.sin(a), z + .114 * Math.cos(a), .028, .009, .028).rotation.z = Math.PI / 2
    }
    for (const dx of [-2.4, 2.4]) {
      const z = side * .825
      cyl(g, 0x76513a, dx, .42, z, .164, .12).rotation.x = Math.PI / 2
      for (let i = 0; i < 5; i++) box(g, 0x483325, dx, .53 + i * .026, z, 1.25 - i * .12, .022, .14)
    }
    box(g, 0x352d2a, 0, .84, side * 1.04, 7.66, .072, .12)
    for (let i = 0; i < 40; i++) {
      const x = .19 * i - 3.74
      piece(g, bolt, 0x967158, x, .68, side * 1.06, .052, .044, .052).rotation.x = Math.PI / 2
    }
  }
  for (let j = -4; j <= 4; j++) {
    piece(g, bead, 0x593426, j * .77, 1.85, 0, 1.1, 1.1, 1.1).rotation.y = Math.PI / 2
    for (const y of [.53, .76]) piece(g, bolt, dark, -3.916, y, j * .22, .05, .035, .05).rotation.z = Math.PI / 2
  }
  for (let i = 0; i < 14; i++)
    bar(g, i % 2 ? 0xb28b60 : 0x482819, [-3.914, .53, -.06 + i * .025], [-3.914, .72 + .076 * Math.sin(i), .02 + i * .025], .005)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++)
      piece(g, bead, 0x604733, -3.87 - .026 * i, .57 - .32 * Math.sin(i * .26), side * .48, .044, .065, .1).rotation.y = (i % 2) * 1.57
  }
}

// Broad ambient contact, independent of the direction of the key light.
export function contactShadow(parent, w, d, y = .003) {
  const pad = document.createElement('canvas')
  pad.width = pad.height = 64
  const ctx = pad.getContext('2d')
  const shade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  shade.addColorStop(0, 'rgba(20,12,4,.65)')
  shade.addColorStop(1, 'rgba(20,12,4,0)')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 64, 64)
  const contact = new T.Mesh(new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(pad), transparent: true, depthWrite: false }))
  contact.rotation.x = -Math.PI / 2
  contact.position.y = y
  contact.userData.noShadow = true
  parent.add(contact)
  return contact
}
