// Film fittings for the two banks of three reactors in oilunits.js and the tanks north of the truck park.
import { UNITS, TANKS } from '../../src/world/refineryplan.js'
import { S, X, Z } from '../../src/world/oil/oilground.js'
import { PAINT as C } from '../../src/world/oil/oilkit.js'

const tau = Math.PI * 2
function reactor(s, id) {
  // Jackets, welds and the bolts on each of the two main flanges.
  for (let i = 0; i < 10; i++) {
    const y = 4.3 + i * 1.76
    s.lathe(0, y, 0, [[1.89, -.046], [1.926, -.036], [1.926, .036], [1.89, .046]], C.alu2, { seg: 40 })
  }
  for (const y of [5.67, 17.85, 20.45]) {
    s.lathe(0, y, 0, [[1.89, -.15], [2.08, -.12], [2.08, .12], [1.89, .15]], C.steel, { seg: 48, sharp: true })
    s.ring(0, y, 0, 2.08, .034, C.dark, { seg: 48 })
    for (let j = 0; j < 32; j++) {
      const a = j * tau / 32
      s.cyl(2 * Math.cos(a), y - .175, 2 * Math.sin(a), .047, .35, C.silver, { seg: 6 })
    }
  }
  // Instrument rails and pressure lines on the face visible from the pipe rack.
  for (const side of [-1, 1]) {
    const x = 1.44 * side
    s.pipe([[x, 3.2, 0], [x, 3.2, 1.68], [x, 20.73, 1.68], [x, 20.73, 0]], .07, side > 0 ? C.green2 : C.alu, { seg: 12 })
    for (const y of [5, 9.5, 13.8, 17.23, 19.96]) {
      s.box(x, y, 1.47, .12, .09, .64, C.dark)
      s.flange(x, y + .24, 1.68, .081, C.steel, 'y')
    }
    for (let j = 0; j < 2; j++) {
      const u = side * (.91 + .105 * j)
      s.pipe([[u, 4, .4], [u, 4, 1.96], [u, 15.6 + j * 2, 1.96], [u, 15.6 + j * 2, .8]], .037, C.alu2, { seg: 9 })
    }
  }
  for (const y of [7.6, 14.14]) {
    const cover = (r, z, depth, color) => s.lathe(0, y, z, [[r, 0], [r, depth], [0, depth]], color, { axis: 'z', seg: 28, sharp: true })
    cover(.45, 1.83, .25, C.alu2)
    cover(.55, 2.08, .13, C.dark)
    cover(.41, 2.21, .03, C.silver)
    for (let i = 0; i < 12; i++) {
      const a = tau * i / 12
      s.lathe(.477 * Math.cos(a), y + .477 * Math.sin(a), 2.2, [[.038, 0], [.038, .064], [0, .064]], C.alu, { axis: 'z', seg: 6 })
    }
  }
  s.sign('R–' + id, 0, 19.69, 1.932, 1.46, .52, 0, { bg: '#19354a', fg: '#eaf2f8', glow: .23 })
  for (const y of [11.4, 18.32]) {
    s.box(0, y, 2.65, 1.11, .13, .22, C.steel)
    s.box(0, y - .02, 2.65, 1.02, .04, .18, C.warm)
    s.lamp(0, y - .15, 2.65, 'warm', 1.25, { body: false, see: false })
  }
  for (const y of [22.25, 23.13]) s.flange(0, y, 0, .32, C.steel, 'y')
  for (const y of [5, 11, 17, 22.6]) s.flange(3.5, y, 0, .32, C.steel, 'y')
  for (const x of [.72, 2.78]) s.flange(x, 23.6, 0, .32, C.alu2)
  s.lamp(1.7, 23.95, .76, 'sodium', 1.45, { body: false, see: false })
}

export function fittings(s) {
  let id = 301
  for (const u of UNITS.filter(q => q.kind === 'reformer')) {
    s.chunk('reactors' + id).rust(false)
    const north = u.z < 1553, depth = (north ? u.w : u.d) * S
    s.at(X(u.x), 0, Z(u.z), north ? 1 : 0, () => {
      for (const dx of [-10.5, -3.5, 3.5]) s.at(dx - 3, 0, depth > 50 ? depth / 2 - 26 : 5, 0, () => reactor(s, id++))
    })
  }
  // Drain risers, warning bands and small red lights along the tank farm skyline.
  for (const t of TANKS) {
    if (t.roof !== 'cone' || Z(t.z) > -110) continue
    const x = X(t.x), z = Z(t.z), r = t.r * S, h = t.h * S * (t.r < 4 ? .8 : 1)
    s.chunk('tanks' + t.bund)
    for (const y of [h * .78, h * .81]) s.ring(x, y, z, r + .02, .095, C.steel, { seg: 64 })
    for (const a of [0, 2.1, 4.2]) {
      const dx = (r + .22) * Math.cos(a), dz = (r + .22) * Math.sin(a)
      s.pipe([[x + dx, 0, z + dz], [x + dx, h - .8, z + dz], [x + dx * .91, h - .8, z + dz * .91]], .098, C.alu2)
      for (let y = 1.2; y < h - 1; y += 3) s.flange(x + dx, y, z + dz, .099, C.dark, 'y')
    }
    s.cyl(x + r, h, z, .052, 1.4, C.steel)
    s.cyl(x + r, h + 1.4, z, .1, .14, C.beacon)
    s.lamp(x + r, h + 1.57, z, 'red', 1.23, { body: false })
  }
}
