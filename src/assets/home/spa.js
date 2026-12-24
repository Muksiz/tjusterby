// The jacuzzi at the far end of the player's garden: a cedar-clad tub sunk to its rim in a deck, a slatted screen and a
// pergola over it, loungers beside it. In summer it bubbles and steams, lit from below at dusk; the rest of the year a
// padded plastic cover is strapped over it (homeplan.js spaOpen).
import * as THREE from 'three/webgpu'
import { Fn, mix, positionWorld, renderGroup, sin, smoothstep, uniform, uv, vec3, vec4 } from 'three/tsl'
import { bevel, drum, piece, pillow, pipe, pot, ring, rod, slab, soft, turned, join } from './pieces.js'
import { HOME_LAYOUT, spaOpen } from '../../world/home/homeplan.js'
import { rng } from '../../world/geo.js'

const HALF = Math.PI / 2, TAU = Math.PI * 2
const CEDAR = 0x9a5f3a, CEDAR_B = 0xa86c45, CEDAR_C = 0x8a5232, DECK = 0xb08b64, DARK = 0x4b3a2e, SLATE = 0x3d4347, SHELL = 0xe9eef0, CHROME = 0xd3d9dd, CREAM = 0xefe7d4, TEAL = 0x2f6f78

// Everything of it that stays the year round, put into the garden's own meshes
export function buildSpa(add, glow, leaves) {
  const { x0, x1, z0, z1, y, tub: { x, z, half: H, rim, water } } = HOME_LAYOUT.spa, r = rng(196), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
  // the deck, its boards running across, and a step along its front
  for (let i = 0, n = Math.round((z1 - z0) / .15); i < n; i++) add(bevel(x1 - x0, .032, .142), [DECK, 0xa6825c, 0xb9946c][i % 3], { x: cx, y: y - .032, z: z0 + (i + .5) * (z1 - z0) / n }, 'rough')
  for (const s of [z0 + .02, z1 - .02]) add(bevel(x1 - x0, y - .03, .035), DARK, { x: cx, z: s }, 'rough'); for (const s of [x0 + .02, x1 - .02]) add(bevel(.035, y - .03, z1 - z0), DARK, { x: s, z: cz }, 'rough')
  // the tub: cedar boards all round, a slate rim, a white shell with a bench round the inside
  const n = 15, face = 2 * H
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const at = -H + (i + .5) * face / n, tone = () => [CEDAR, CEDAR_B, CEDAR_C][Math.floor(r() * 3)]
    add(bevel(face / n - .006, rim - y - .07, .03), tone(), { x: x + at, y: y + .01, z: z + s * (H - .015) }, 'wood', { grain: 'y' })
    add(bevel(.03, rim - y - .07, face / n - .006), tone(), { x: x + s * (H - .015), y: y + .01, z: z + at }, 'wood', { grain: 'y' })
  }
  const I = H - .24
  for (const s of [-1, 1]) {
    add(soft(face + .06, .06, .27, .018), SLATE, { x, y: rim - .06, z: z + s * (H - .105) }, 'slate'); add(soft(.27, .06, face - .4, .018), SLATE, { x: x + s * (H - .105), y: rim - .06, z }, 'slate')
    add(soft(I * 2 + .1, rim - y - .08, .06, .02), SHELL, { x, y: y + .02, z: z + s * I }, 'plain', { rough: .18 }); add(soft(.06, rim - y - .08, I * 2 + .1, .02), SHELL, { x: x + s * I, y: y + .02, z }, 'plain', { rough: .18 })
    add(soft(I * 2, .3, .36, .05), SHELL, { x, y: y + .04, z: z + s * (I - .2) }, 'plain', { rough: .2 }); add(soft(.36, .3, I * 2, .05), SHELL, { x: x + s * (I - .2), y: y + .04, z }, 'plain', { rough: .2 })
    // head rests, jets in the backs, lights at the foot
    for (const a of [-.42, .42]) { add(soft(.3, .09, .07, .03), 0x565d62, { x: x + a, y: water - .015, z: z + s * (I - .035) }, 'plain', { rough: .6 }); for (const j of [-.09, 0, .09]) add(drum(.019, .024, .01, 14).rotateX(-s * HALF), CHROME, { x: x + a + j, y: water - .13, z: z + s * (I - .03) }, 'brushed') }
    for (const a of [-.4, .4]) for (const j of [-.09, .09]) add(drum(.019, .024, .01, 14).rotateZ(s * HALF), CHROME, { x: x + s * (I - .03), y: water - .13, z: z + a + j }, 'brushed')
  }
  add(slab(I * 2, .02, I * 2), 0xcfe3e6, { x, y: y + .03, z }, 'plain', { rough: .2 })
  // two steps up to it, a handrail, a control panel, a tray with two glasses
  for (const [k, d] of [[0, .62], [1, .3]]) add(bevel(1.1, .2, .32), k ? CEDAR_B : CEDAR, { x, y: y + k * .2, z: z + H + d - .15 }, 'wood', { grain: 'x' })
  add(pipe([[x + .66, y, z + H + .3], [x + .66, rim + .52, z + H + .22], [x + .66, rim + .6, z + H], [x + .66, rim + .5, z + H - .1], [x + .66, rim, z + H - .12]], .017, 34, 12), CHROME, {}, 'brushed')
  add(soft(.17, .012, .11, .005), 0x15191c, { x: x - .55, y: rim, z: z + H - .1 }, 'plain', { rough: .1 }); glow.push(piece(slab(.06, .002, .03), 0x9fe6ff, { x: x - .55, y: rim + .0125, z: z + H - .1 }))
  const gx = x + H - .1, gz = z - .5
  add(soft(.19, .018, .36, .008), 0x9b744c, { x: gx, y: rim, z: gz }, 'wood')
  for (const s of [-1, 1]) add(turned([[0, 0], [.028, 0], [.028, .003], [.004, .006], [.0035, .075], [.02, .1], [.029, .135], [.026, .17], [.024, .17], [.027, .135], [.018, .102], [0, .092]], 18), 0xdfeef0, { x: gx, y: rim + .018, z: gz + s * .08 }, 'plain', { rough: .05 })

  // the screen behind, of lying slats, and the pergola over the tub with its string of lamps
  for (let i = 0; i < 15; i++) add(bevel(x1 - x0, .082, .022), [CEDAR, CEDAR_B, CEDAR_C][i * 7 % 3], { x: cx, y: y + .08 + i * .122, z: z0 + .1 }, 'wood')
  for (let i = 0; i <= 4; i++) add(bevel(.07, 1.95, .07), DARK, { x: x0 + .05 + i * (x1 - x0 - .1) / 4, y: y - .02, z: z0 + .05 }, 'rough')
  const px = 1.6, back = z0 + .16, front = z + 1.75, top = 2.62
  for (const s of [-1, 1]) {
    for (const pz of [back, front]) add(bevel(.12, top - y, .12, .01), DARK, { x: x + s * px, y, z: pz }, 'rough')
    add(bevel(.1, .16, front - back + .5, .01), DARK, { x: x + s * px, y: top, z: (back + front) / 2 }, 'rough')
    for (const [pz, d] of [[back, 1], [front, -1]]) add(rod([x + s * px, top - .5, pz], [x + s * px, top + .03, pz + d * .5], .035, 6), DARK, {}, 'rough')
  }
  for (let i = 0; i < 13; i++) add(bevel(px * 2 + .7, .11, .04), CEDAR, { x, y: top + .14, z: back - .1 + i * (front - back + .2) / 12 }, 'wood')
  const line = t => [x - px + px * 2 * t, top - .06 - Math.sin(t * Math.PI) * .2, front]
  add(pipe(Array.from({ length: 9 }, (_, i) => line(i / 8)), .005, 32, 5), 0x24272a)
  for (let i = 1; i < 8; i++) { const [a, b, c] = line(i / 8); add(drum(.015, .018, .045, 10), 0x24272a, { x: a, y: b - .045, z: c }); glow.push(piece(turned([[0, 0], [.015, .004], [.03, .026], [.028, .047], [.013, .07], [0, .073]], 12), 0xffe29c, { x: a, y: b - .115, z: c })) }

  // two loungers with a table between them, towels, tall grasses in pots, lanterns by the steps
  for (const lx of [2.675, 3.825]) {
    const foot = -18.78, seat = y + .3, on = (t, up) => t < .64 ? [seat + up, foot - t * 1.85] : [seat + up + (t - .64) * 1.15, foot - .64 * 1.85 - (t - .64) * 1.45]
    for (let i = 0; i < 17; i++) { const [a, b] = on(i / 16, 0); add(bevel(.62, .022, .085), CEDAR_B, { x: lx, y: a, z: b, rx: i > 10 ? .67 : 0 }, 'wood') }
    for (const s of [-1, 1]) { add(bevel(.04, .06, 1.3), DARK, { x: lx + s * .28, y: seat - .055, z: foot - .62 }, 'rough'); for (const q of [-.06, -1.15]) add(bevel(.05, seat - y - .05, .05), DARK, { x: lx + s * .28, y, z: foot + q }, 'rough') }
    const pad = [on(.3, .024), on(.82, .035)]
    add(pillow(.56, 1.18, .08, 10, .03), CREAM, { x: lx, y: pad[0][0], z: pad[0][1] - .02 }, 'weave'); add(pillow(.56, .8, .08, 10, .03).translate(0, 0, 0), CREAM, { x: lx, y: pad[1][0], z: pad[1][1], rx: .67 }, 'weave')
    add(drum(.055, .055, .36, 18).translate(0, -.18, 0).rotateZ(HALF), lx < 3 ? TEAL : 0xc66947, { x: lx, y: seat + .13, z: foot - .16 }, 'wool')
  }
  add(drum(.19, .19, .025, 26), CEDAR, { x: 3.25, y: y + .4, z: -19.75 }, 'wood'); add(drum(.018, .12, .4, 14), DARK, { x: 3.25, y, z: -19.75 }, 'sheet'); add(soft(.13, .02, .19, .004), 0x35566d, { x: 3.24, y: y + .425, z: -19.76, ry: .4 }, 'weave')
  for (const [a, b, s] of [[-2.2, -21.3, 1.15], [-2.15, -17.75, .85], [2.35, -21.35, 1.05], [4.05, -21.35, 1.2]]) {
    add(pot(.24, .42), 0x54595c, { x: a, y, z: b }, 'stone'); add(drum(.21, .21, .01, 18), 0x4a3426, { x: a, y: y + .36, z: b }, 'soil')
    for (let i = 0; i < 150; i++) { const q = r.range(0, TAU), lean = r.range(.08, .5), l = Math.hypot(lean, 1), nx = Math.cos(q), nz = Math.sin(q); leaves.add(a + nx * r.range(0, .14), y + .36, b + nz * r.range(0, .14), nx * lean / l, 1 / l, nz * lean / l, r.range(.5, .95) * s, .016, [0x7c9a4e, 0x96aa5c, 0x64853f][i % 3], r.range(.75, 1.15), nx * .5, .75, nz * .5) }
  }
  for (const s of [-1, 1]) {
    const lx = x + s * .95, lz = z + H + .32
    add(bevel(.17, .02, .17), 0x2c2f32, { x: lx, y, z: lz }, 'sheet'); for (const a of [-1, 1]) for (const b of [-1, 1]) add(bevel(.011, .28, .011), 0x2c2f32, { x: lx + a * .072, y: y + .02, z: lz + b * .072 }, 'sheet'); add(new THREE.ConeGeometry(.12, .08, 4).rotateY(Math.PI / 4).translate(0, .04, 0), 0x2c2f32, { x: lx, y: y + .3, z: lz }, 'sheet'); add(ring(.032, .004, 16, 5).rotateX(HALF), 0x2c2f32, { x: lx, y: y + .41, z: lz }, 'sheet')
    glow.push(piece(drum(.03, .03, .14, 14), 0xffe7bd, { x: lx, y: y + .02, z: lz }))
  }
}

// What changes with the season: { group, update(clock, climate) }. Water, its steam, and the cover
export function buildSpaWater(S, reduce) {
  const { x, z, half: H, rim, water } = HOME_LAYOUT.spa.tub, group = new THREE.Group(), I = H - .24
  const time = uniform(0).setGroup(renderGroup), lit = uniform(0).setGroup(renderGroup), day = uniform(1).setGroup(renderGroup)
  const mat = S.light(S.plain({ roughness: .08, transparent: true, side: THREE.DoubleSide }), true)
  // foam boiling up where the jets are, thinning out towards the middle
  const p = positionWorld.xz.sub(vec3(x, 0, z).xz)
  const foam = Fn(() => {
    const t = time, a = sin(p.x.mul(23).add(sin(p.y.mul(17).add(t.mul(3.1))).mul(1.6)).add(t.mul(2.3))), b = sin(p.y.mul(27).add(sin(p.x.mul(19).sub(t.mul(2.7))).mul(1.7)).sub(t.mul(1.9)))
    const fine = sin(p.x.mul(83).add(a.mul(3)).add(t.mul(5))).mul(sin(p.y.mul(79).add(b.mul(3)).sub(t.mul(4)))), edge = p.x.abs().max(p.y.abs()).div(I)
    return smoothstep(.15, 1.15, a.mul(b).mul(.55).add(fine.mul(.3)).add(edge.mul(.55)))
  })
  const f = foam().toVar()
  mat.colorNode = vec4(mix(vec3(.16, .52, .58), vec3(.93, .98, 1), f), f.mul(.4).add(.58))
  mat.emissiveNode = vec3(.05, .55, .72).mul(lit).mul(f.mul(.5).add(.5))
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(I * 2 - .04, I * 2 - .04, 1, 1).rotateX(-HALF).translate(x, water, z), mat)
  surface.name = 'spa-water'
  // a dozen soft wisps, moved by hand
  const wisps = reduce ? [] : Array.from({ length: 9 }, () => {
    const m = new THREE.SpriteNodeMaterial({ color: 0xf4f8fc, transparent: true, depthWrite: false }), fade = uniform(0)
    m.opacityNode = smoothstep(1, 0, uv().sub(.5).length().mul(2)).pow(1.6).mul(fade).mul(day)
    const s = new THREE.Sprite(m)
    group.add(s)
    return { s, fade }
  })
  // the cover: two padded halves folded at the seam, straps with buckles, a skirt over the rim, a puddle on top
  const parts = [], C = 0x4a5257, W = H * 2 + .1
  for (const s of [-1, 1]) {
    parts.push(piece(soft(W, .11, H + .045, .035), C, { x, y: rim + .002, z: z + s * (H + .05) / 2, rx: s * .035 }, 'plain', { rough: .34 }))
    parts.push(piece(soft(W + .012, .13, .02, .008), 0x3f474c, { x, y: rim - .11, z: z + s * (H + .05) }, 'plain', { rough: .4 }), piece(soft(.02, .13, W, .008), 0x3f474c, { x: x + s * (H + .05), y: rim - .11, z }, 'plain', { rough: .4 }))
    for (const a of [-.72, .72]) parts.push(piece(slab(.045, .34, .006), 0x1f2326, { x: x + a, y: rim - .3, z: z + s * (H + .064) }, 'weave'), piece(soft(.062, .05, .016, .005), 0x111315, { x: x + a, y: rim - .24, z: z + s * (H + .07) }, 'plain', { rough: .3 }), piece(slab(.045, .004, H - .1), 0x1f2326, { x: x + a, y: rim + .13, z: z + s * H * .54, rx: s * .035 }, 'weave'))
    parts.push(piece(pipe([[x + s * (H + .05), rim + .04, z - .16], [x + s * (H + .1), rim + .02, z - .12], [x + s * (H + .1), rim + .02, z + .12], [x + s * (H + .05), rim + .04, z + .16]], .012, 18, 7), 0x1f2326, {}, 'weave'))
  }
  parts.push(piece(rod([x - H, rim + .128, z], [x + H, rim + .128, z], .014, 8), 0x343b3f, {}, 'plain', { rough: .4 }))
  const cover = new THREE.Mesh(join(parts), S.both(true))
  cover.name = 'spa-cover'
  cover.castShadow = cover.receiveShadow = true
  // (snow lies on it in winter)
  const snow = new THREE.Mesh(piece(pillow(H * 2 - .02, H * 2 - .02, .13, 12, .02), 0xf3f7fc, { x, y: rim + .085, z }, 'plaster', { relief: .5 }), S.both(true))
  snow.receiveShadow = true
  group.add(surface, cover, snow)
  group.name = 'home-spa'

  function update(clock, climate) {
    const open = spaOpen(climate)
    surface.visible = open; cover.visible = !open; snow.visible = climate.winter > .5
    for (const w of wisps) w.s.visible = open
    if (!open) return
    if (!reduce) time.value = clock
    lit.value = climate.lamps ** 2 * .9
    day.value = 1 - climate.night * .55
    for (let i = 0; i < wisps.length; i++) {
      const { s, fade } = wisps[i], u = (clock * .14 + i / wisps.length) % 1, a = i * 2.4
      s.position.set(x + Math.cos(a) * .62 + Math.sin(clock * .3 + i) * .12 + u * .3, water + .08 + u * 1.15, z + Math.sin(a) * .62)
      s.scale.setScalar(.5 + u * .95)
      fade.value = Math.sin(u * Math.PI) * .13
    }
  }
  return { group, update }
}
