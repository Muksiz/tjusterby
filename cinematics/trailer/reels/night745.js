// The game's intro (intro.html, src/film/) as a set of the trailer's own: a clear winter night on the real roads from
// Hindhår to Storkärr, no lights in the houses, and the old maroon Volvo 745 driving Kungsvägen, right onto
// Tjusterbyvägen past its small sign, right onto Storkärrsvägen and into the farm's drive, where its engine seizes and
// smoke rises from under the bonnet. The land is what bake/night745.js took from the map; the drive and the
// cameras are art/night745.js. In map units, which are metres here.
import { T, PI, sin, cos, rng, node, slab, form, finish, mist, instances, bitmap, shot } from '../art/workshop.js'
import { spruceGeometry, birchGeometry } from '../../intro/gfx/forest.js'
import { buildSnow } from '../../intro/gfx/snow.js'
import { oldCar } from '../art/oldcars.js'
import { roadTexture, roadBump, beamTexture, glowTexture } from '../../intro/gfx/textures.js'
import { NIGHT, CARDS, LOCK, DRIVE, driveFrame, driveAt, routeAt } from '../art/night745.js'

const MAROON = 0x6b2526
const SNOW = new T.Color(0xdde6f4), ICE = new T.Color(0x9fb0c4), BARE = new T.Color(0xb9c3d2)

// the ground: the baked heights as one mesh, snow everywhere, the ice on the water a little greyer, the snow under
// the trees a little darker
function land(p) {
  const { x0, z0, step, w, h } = NIGHT.box
  const raw = Uint8Array.from(atob(NIGHT.heights), (c) => c.charCodeAt(0))
  const cm = new Int16Array(raw.buffer)
  const g = new T.PlaneGeometry((w - 1) * step, (h - 1) * step, w - 1, h - 1).rotateX(-PI / 2)
  g.translate(x0 + ((w - 1) * step) / 2, 0, z0 + ((h - 1) * step) / 2)
  const pos = g.attributes.position,
    color = new Float32Array(pos.count * 3),
    c = new T.Color()
  const rand = rng(17)
  // (the ground pressed down under the roads, a little past their edges, so nowhere does a corner of its coarse grid
  // stick up through the asphalt as a white wedge)
  const under = new Float32Array(pos.count).fill(Infinity)
  for (const r of NIGHT.roads) {
    const reach = r.w / 2 + 1
    for (let k = 1; k < r.pts.length; k++) {
      const [ax, az, ay] = r.pts[k - 1], [bx, bz, by] = r.pts[k], dx = bx - ax, dz = bz - az, ll = dx * dx + dz * dz || 1
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach - x0) / step)), i1 = Math.min(w - 1, Math.ceil((Math.max(ax, bx) + reach - x0) / step))
      const j0 = Math.max(0, Math.floor((Math.min(az, bz) - reach - z0) / step)), j1 = Math.min(h - 1, Math.ceil((Math.max(az, bz) + reach - z0) / step))
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const x = x0 + i * step, z = z0 + j * step, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / ll))
          if (Math.hypot(x - ax - dx * t, z - az - dz * t) < reach) under[j * w + i] = Math.min(under[j * w + i], ay + (by - ay) * t - 0.12)
        }
    }
  }
  for (let i = 0; i < pos.count; i++) {
    const y = Math.min(cm[i] / 100, under[i])
    pos.setY(i, y)
    c.copy(y === 0 ? ICE : SNOW).lerp(BARE, 0.18 * rand())
    c.toArray(color, i * 3)
  }
  g.setAttribute('color', new T.BufferAttribute(color, 3))
  g.computeVertexNormals()
  form(p, g, finish(0xffffff, 0.86, 0, { vertexColors: true }))
}

// a strip along a line of [x, z, y] points, from `a` to `b` across it (left is +), lifted `up`
function strip(line, a, b, up, rise = 0, tile = false) {
  const at = [],
    uv = [],
    index = []
  let run = 0
  line.forEach(([x, z, y], i) => {
    if (i) run += Math.hypot(x - line[i - 1][0], z - line[i - 1][1])
    uv.push(0.5 + a / 7.4, run / 12, 0.5 + b / 7.4, run / 12)
    const [px, pz] = line[Math.max(0, i - 1)],
      [nx, nz] = line[Math.min(line.length - 1, i + 1)]
    const dx = nx - px, dz = nz - pz, l = Math.hypot(dx, dz) || 1
    const sx = -dz / l, sz = dx / l
    at.push(x + sx * a, y + up, z + sz * a, x + sx * b, y + up + rise, z + sz * b)
    if (i) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i)
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  if (tile) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
// the roads: ploughed, the asphalt dark between banks of snow; the gravel packed white
function roads(p) {
  // (drawn over the ground, the asphalt over a gravel drive where one meets it: never the same depth, so no flicker)
  // (the intro film's winter road, cinematics/intro: bare asphalt in the wheel paths, packed snow in patches and at the
  // edges, the yellow dashed centre line and the white edge lines half buried; a tile 7.4 m across and 12 m along)
  const asphalt = new T.MeshStandardMaterial({ map: roadTexture({ snow: 0.4 }), bumpMap: roadBump(), bumpScale: 0.6, roughness: 0.62, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
  const packed = finish(0xb7bfcb, 0.8, 0, { side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  const bank = finish(0xe4ecf7, 0.9, 0, { side: T.DoubleSide })
  const across = crossings()
  // (round patches of asphalt under each asphalt road's two ends, just below the roads: where two pieces meet at an
  // angle, their square ends leave a wedge between them, and the patch fills it)
  const joint = finish(0x30333a, 0.62, 0.05, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })
  const ends = NIGHT.roads.filter((r) => !r.gravel).flatMap((r) => [[...r.pts[0], r.w / 2], [...r.pts[r.pts.length - 1], r.w / 2]])
  instances(p, new T.CircleGeometry(1, 32).rotateX(-PI / 2), joint, ends.length, (o, i) => {
    const [x, z, y, half] = ends[i]
    o.position.set(x, y + 0.035, z)
    o.scale.setScalar(half)
  })
  NIGHT.roads.forEach((r, k) => {
    const half = r.w / 2
    form(p, strip(r.pts, -half, half, 0.04, 0, !r.gravel), r.gravel ? packed : asphalt).receiveShadow = true
    if (r.gravel) return
    // the plough's banks either side, broken off where another road meets this one, so none runs across its mouth
    for (const sd of [-1, 1])
      for (const run of runs(r.pts, [half - 0.05, half + 0.6, half + 1.3].map((o) => sd * o), (x, z) => across(k, x, z, 0.7))) form(p, strip(run, sd * (half - 0.05), sd * (half + 1.3), 0.05, 0.32), bank)
  })
}
// the stretches of a line of [x, z, y] points where every point `offs` to its left (- right) is clear (the bank's
// inner edge, middle and outer edge, so no part of it reaches over a road that meets this one)
function runs(line, offs, blocked) {
  const out = []
  let run = []
  line.forEach(([x, z, y], i) => {
    const [px, pz] = line[Math.max(0, i - 1)], [nx, nz] = line[Math.min(line.length - 1, i + 1)]
    const dx = nx - px, dz = nz - pz, l = Math.hypot(dx, dz) || 1
    if (offs.some((off) => blocked(x - (dz / l) * off, z + (dx / l) * off))) {
      if (run.length > 1) out.push(run)
      run = []
    } else run.push([x, z, y])
  })
  if (run.length > 1) out.push(run)
  return out
}
// whether (x, z) lies on a road other than road k (within its half width and `pad`): the roads' segments in a grid
function crossings() {
  const CELL = 10, grid = new Map()
  const key = (i, j) => i * 100003 + j
  NIGHT.roads.forEach((r, k) => {
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], reach = r.w / 2 + 2
      for (let gi = Math.floor((Math.min(ax, bx) - reach) / CELL); gi <= Math.floor((Math.max(ax, bx) + reach) / CELL); gi++)
        for (let gj = Math.floor((Math.min(az, bz) - reach) / CELL); gj <= Math.floor((Math.max(az, bz) + reach) / CELL); gj++) {
          const c = grid.get(key(gi, gj)) ?? []
          c.push([k, ax, az, bx, bz, r.w / 2])
          grid.set(key(gi, gj), c)
        }
    }
  })
  return (k, x, z, pad) => {
    for (const [o, ax, az, bx, bz, half] of grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) {
      if (o === k) continue
      const dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
      if (Math.hypot(x - ax - u * dx, z - az - u * dz) < half + pad) return true
    }
    return false
  }
}

// A pitched roof one unit wide, one high and one long, its ridge along z: two thin boards meeting at the ridge, a little
// past the eaves, snow on their tops and dark boards at their edges and undersides. Open at the ends, over the gables.
const roofGeo = (() => {
  const s = new T.Shape()
  s.moveTo(-0.5, -0.06)
  s.lineTo(0, 1)
  s.lineTo(0.5, -0.06)
  s.lineTo(0.5, -0.12)
  s.lineTo(0, 0.9)
  s.lineTo(-0.5, -0.12)
  s.closePath()
  const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).rotateY(PI / 2)
  const n = g.attributes.normal, snow = new T.Color(0xe8eef8), board = new T.Color(0x3b302a), c = []
  for (let i = 0; i < n.count; i++) c.push(...(n.getY(i) > 0.3 ? snow : board).toArray())
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3))
  return g
})()
// the gables: the end walls' triangles up under the roof, in the walls' paint
const gableGeo = (() => {
  const s = new T.Shape()
  s.moveTo(-0.5, 0)
  s.lineTo(0, 0.9)
  s.lineTo(0.5, 0)
  s.closePath()
  return new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).rotateY(PI / 2)
})()
// the houses, dark: the walls in their own paint under the moon, snow on the roofs, dark windows, a chimney on some
// (the map's houses but one: the small yellow house at the road's edge in the chase along Kungsvägen, its gable in the
// camera's face as it came over; picked by where it stands, so a new bake can't take another)
const LEFT_OUT = [[875.06, 347.14]]
function houses(p) {
  // (and the small outbuildings standing all but against a bigger house, where the two roofs ran into each other)
  const big = NIGHT.houses.filter((hh) => hh.w >= 6)
  const tucked = (hh) => hh.w < 5 && !hh.hall && hh.kind !== 'barn' && big.some((b) => Math.hypot(b.x - hh.x, b.z - hh.z) < (b.w + hh.w) / 2 + 2)
  const list = NIGHT.houses.filter((hh) => !LEFT_OUT.some(([x, z]) => Math.hypot(hh.x - x, hh.z - z) < 1) && !tucked(hh))
  const wall = new T.Color(),
    box = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    unit = new T.BoxGeometry(1, 1, 1)
  // (painted boards: the walls' cladding, a faint line between boards, as many to a wall whatever its size)
  const cladding = bitmap(16, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'
    g.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 8) {
      g.fillStyle = 'rgba(0,0,0,.28)'
      g.fillRect(0, y, w, 1)
      g.fillStyle = 'rgba(255,255,255,.5)'
      g.fillRect(0, y + 1, w, 1)
    }
  })
  instances(p, box, finish(0xffffff, 0.9, 0, { map: cladding }), list.length, (o, i) => {
    const hh = list[i]
    o.position.set(hh.x, hh.y - 1, hh.z)
    o.rotation.y = hh.a
    o.scale.set(hh.w, hh.h + 1, hh.d)
    return wall.setHex(hh.wall ?? 0x8a6a50).multiplyScalar(0.62)
  })
  const roofed = list.filter((hh) => hh.roof >= 0 || hh.hall)
  // (the hall's ridge runs from its door's gable back, the houses' along their length; the eaves a little past the
  // walls, the roof a little past the gables)
  const pitch = (hh) => {
    const [along, across] = hh.hall ? [hh.d, hh.w] : [hh.w, hh.d]
    return { along, across, rise: hh.hall ? hh.rise : hh.rh > 0 ? hh.rh : hh.d * 0.55 }
  }
  instances(p, roofGeo, finish(0xffffff, 0.88, 0, { vertexColors: true }), roofed.length, (o, i) => {
    const hh = roofed[i], { along, across, rise } = pitch(hh)
    o.position.set(hh.x, hh.y + hh.h, hh.z)
    o.rotation.y = hh.a + (hh.hall ? PI / 2 : 0)
    o.scale.set(across + 0.6, rise, along + 0.5)
  })
  instances(p, gableGeo, finish(0xffffff, 0.9, 0, { map: cladding }), roofed.length, (o, i) => {
    const hh = roofed[i], { along, across, rise } = pitch(hh)
    o.position.set(hh.x, hh.y + hh.h - 0.01, hh.z)
    o.rotation.y = hh.a + (hh.hall ? PI / 2 : 0)
    o.scale.set(across, rise, along)
    return wall.setHex(hh.wall ?? 0x8a6a50).multiplyScalar(0.62)
  })
  // flat roofs under snow
  const flat = list.filter((hh) => !(hh.roof >= 0) && !hh.hall)
  instances(p, box, finish(0xe3eaf5, 0.9), flat.length, (o, i) => {
    const hh = flat[i]
    o.position.set(hh.x, hh.y + hh.h, hh.z)
    o.rotation.y = hh.a
    o.scale.set(hh.w + 0.2, 0.25, hh.d + 0.2)
  })
  // The details, each kind one instanced mesh: [x, y, z, yaw, width, height, depth] in the world, from a place on a
  // house's own walls (lx along its length, lz across, y up from its floor; `out`: the wall faces its ends, x)
  const parts = { plinth: [], trim: [], frame: [], pane: [], bar: [], door: [], step: [] }
  const put = (kind, hh, lx, y, lz, w, h, d, out = false) => {
    const c = cos(hh.a), s = sin(hh.a)
    parts[kind].push([hh.x + lx * c + lz * s, hh.y + y, hh.z - lx * s + lz * c, hh.a + (out ? PI / 2 : 0), w, h, d])
  }
  // a window on a wall: white frame, dark glass, the cross of its bars
  const window = (hh, lx, y, lz, out, sign) => {
    // (k out from the wall, along its normal)
    const at = (k, up = 0) => (out ? [lx + sign * k, y + up, lz] : [lx, y + up, lz + sign * k])
    put('frame', hh, ...at(0.03), 1.3, 1.45, 0.06, out)
    put('pane', hh, ...at(0.06), 1.08, 1.22, 0.04, out)
    put('bar', hh, ...at(0.085), 0.06, 1.22, 0.03, out)
    put('bar', hh, ...at(0.085, 0.12), 1.08, 0.06, 0.03, out)
  }
  for (const hh of list) {
    const { w, d, h } = hh, block = hh.kind === 'block', barn = hh.kind === 'barn'
    // the grey stone plinth, a little proud of the walls
    put('plinth', hh, 0, -0.35, 0, w + 0.14, 0.7, d + 0.14)
    // white corner boards (not on the blocks of flats, plastered)
    if (!block) for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) put('trim', hh, (a * w) / 2, h / 2, (b * d) / 2, 0.16, h, 0.16)
    if (hh.hall) {
      // the homestead's hall: its door in the gable
      put('door', hh, w / 2 + 0.03, 1.2, 0, 2.4, 2.4, 0.08, true)
      continue
    }
    if (barn) {
      put('door', hh, 0, 1.3, d / 2 + 0.03, Math.min(3, w * 0.4), 2.6, 0.08)
      put('trim', hh, 0, 1.3, d / 2 + 0.05, 0.12, 2.6, 0.03)
      continue
    }
    if (h < 2.4) continue
    // the windows: a row to each storey along the long walls, one in each end; the front door in the near end
    const floors = block ? Math.max(1, Math.round((h - 0.6) / 2.9)) : 1
    const across = Math.max(1, Math.floor(w / (block ? 2.8 : 3.2)))
    for (let f = 0; f < floors; f++) {
      const y = block ? 1.55 + f * 2.9 : Math.min(1.55, h * 0.5)
      for (const sd of [-1, 1])
        for (let k = 0; k < across; k++) window(hh, (k - (across - 1) / 2) * (w / across), y, (sd * d) / 2, false, sd)
      if (!block) window(hh, -w / 2, y, 0, true, -1)
    }
    const end = block ? 0 : w / 2
    put('door', hh, block ? 0 : end + 0.03, 1.05, block ? d / 2 + 0.03 : 0, 0.95, 2.05, 0.08, !block)
    put('frame', hh, block ? 0 : end + 0.02, 1.1, block ? d / 2 + 0.02 : 0, 1.2, 2.25, 0.05, !block)
    put('step', hh, block ? 0 : end + 0.45, 0.1, block ? d / 2 + 0.45 : 0, 1.5, 0.2, 0.9, !block)
  }
  const looks = {
    plinth: finish(0x5f5d5a, 0.95),
    trim: finish(0xb9b6ae, 0.8),
    frame: finish(0xc4c1b8, 0.7),
    pane: finish(0x0b1017, 0.15, 0.4),
    bar: finish(0xc4c1b8, 0.7),
    door: finish(0x3a2a20, 0.8),
    step: finish(0x77746f, 0.95),
  }
  for (const [kind, list2] of Object.entries(parts))
    instances(p, unit, looks[kind], list2.length, (o, i) => {
      const [x, y, z, a, w, h, d] = list2[i]
      o.position.set(x, y, z)
      o.rotation.y = a
      o.scale.set(w, h, d)
    })
  const stacks = roofed.filter((hh, i) => !hh.hall && hh.kind !== 'barn' && i % 3 === 0)
  instances(p, new T.BoxGeometry(0.6, 1, 0.6).translate(0, 0.5, 0), finish(0x55504c, 0.9), stacks.length, (o, i) => {
    const hh = stacks[i], c = cos(hh.a), s = sin(hh.a), u = hh.w * 0.25, v = hh.d * 0.18
    o.position.set(hh.x + u * c + v * s, hh.y + hh.h, hh.z - u * s + v * c)
    o.scale.y = (hh.rh > 0 ? hh.rh : hh.d * 0.55) * 0.9 + 0.5
  })
}

// The forest as the intro film draws it (cinematics/intro/gfx/forest.js): spruces in tiers of drooping, jagged
// branches with snow on their tops, bare birches of white bark and fine twigs. (The map's pines grow as spruces here:
// the intro's pine, its snowy clumps on a bare trunk, read in rows as something that doesn't grow in Finland.)
// The full models within reach of the drive's cameras, the plain spruce further off. (Heights of a Finnish wood:
// spruces some 8 to 15 m.)
function forest(p) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 })
  const rand = rng(745)
  // (where the car and the cameras pass, on a 20 m grid)
  const near = new Set(), CELL = 20
  for (let t = 0; t < DRIVE; t += 0.25) {
    const F = driveFrame(t)
    for (const [x, z] of [[F.car.x, F.car.z], [F.eye[0], F.eye[2]]])
      for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) near.add(`${Math.floor(x / CELL) + i},${Math.floor(z / CELL) + j}`)
  }
  const spruces = [[], [], [], []], birches = []
  for (const t of NIGHT.trees) {
    const close = near.has(`${Math.floor(t[0] / CELL)},${Math.floor(t[1] / CELL)}`)
    if (t[4] === 2) birches.push(t)
    else spruces[close ? Math.floor(rand() * 3) : 3].push(t)
  }
  const plant = (geo, list, tall, wide, shadow) => {
    const m = instances(p, geo, mat, list.length, (o, i) => {
      const [x, z, y, s, kind] = list[i]
      const h = tall(kind) * s
      o.position.set(x, y - 0.3, z)
      o.scale.set(h * wide, h, h * wide)
      o.rotation.y = rand() * 6.3
      return new T.Color().setScalar(0.8 + 0.3 * rand())
    })
    m.castShadow = shadow
  }
  // (narrower than the intro's: these cameras look down on them, where a broad crown reads as a stack of plates)
  const spruceTall = (kind) => (kind ? 11 : 10), wide = () => 0.55 + 0.15 * rand()
  ;[spruceGeometry(1, 5), spruceGeometry(1, 6), spruceGeometry(1, 7), spruceGeometry(0, 8)].forEach((g, k) => plant(g, spruces[k], spruceTall, wide(), k < 3))
  // (bare birches, the two shapes taking turns)
  ;[birchGeometry(21), birchGeometry(22)].forEach((g, k) => plant(g, birches.filter((_, i) => i % 2 === k), () => 9, 1, true))
}

// Tjusterby's small blue place sign on one pole (the game's world/places.js buildSigns)
function sign(p) {
  const { text, x, z, a, y } = NIGHT.sign
  const map = bitmap(512, 256, (g, w, h) => {
    g.fillStyle = '#1d5fa8'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#fff'
    g.lineWidth = 10
    g.strokeRect(14, 14, w - 28, h - 28)
    g.fillStyle = '#fff'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    // (small enough that the j's tail clears the line under it)
    g.font = '600 70px Rubik'
    text.split('\n').forEach((line, i) => g.fillText(line, w / 2, h * (0.33 + 0.37 * i)))
  })
  const post = node(p, x, y, z)
  post.rotation.y = a
  form(post, new T.PlaneGeometry(2.6, 1.3), finish(0xffffff, 0.5, 0, { map, side: T.DoubleSide }), 0, 1.7, 0)
  slab(post, 0x777777, 0, 1.2, -0.1, 0.14, 2.4, 0.14)
}

export function night745(env, id) {
  if (id !== 'night745') return
  const p = env.set('dark', 'none', 40)
  env.far = 900
  env.noDOF = true
  env.bloom = 0.09
  env.ambient = 0.3
  const U = env.sky.uniforms
  U.uZenith.value.setHex(0x050b1c)
  U.uHorizon.value.setHex(0x18263f)
  U.uSunward.value.setHex(0x22324f)
  U.uOvercast.value.setHex(0x101a2e)
  U.uGlow.value.setHex(0x000000)
  U.uClouds.value = 0.08
  env.scene.fog.color.setHex(0x0f192c)
  env.scene.fog.density = 0.0042
  // the moon, high in the south-east, its light cold and soft
  env.key.color.setHex(0xb4c8ff)
  env.key.intensity = 0.55
  env.key.castShadow = false

  land(p)
  roads(p)
  houses(p)
  forest(p)
  sign(p)

  // the 745, its lamps lit, the paint a maroon whose clear coat has gone
  const car = oldCar(p, 'volvo', MAROON, true)
  car.children[0].material = finish(MAROON, 0.72, 0.05)
  // Its lights as the intro film's car has them (cinematics/intro/gfx/car.js): a low beam from each headlamp, the
  // pattern's sharp cut-off projected on the road; a glow on each lamp that blooms as the car faces the camera; soft red
  // glows on the tail lamps. (oldCar's own round glows taken off for these.)
  for (const o of car.children.filter((o) => o.isSprite)) car.remove(o)
  const box = (mesh) => (mesh.geometry.computeBoundingBox(), mesh.geometry.boundingBox)
  const head = box(car.children[2]), rear = box(car.children[3])
  const lampZ = head.max.z - 0.16, lampY = (head.min.y + head.max.y) / 2, tailZ = rear.max.z - 0.14, tailY = (rear.min.y + rear.max.y) / 2
  const pattern = beamTexture(), glow = glowTexture(128)
  const sprite = (c, o) => new T.Sprite(new T.SpriteMaterial({ map: glow, color: c, transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending }))
  const flares = [], beams = []
  for (const sd of [1, -1]) {
    const beam = new T.SpotLight(0xfff0d8, 120, 140, 0.5, 0.55, 1.5)
    beam.map = pattern
    beam.position.set(head.max.x + 0.05, lampY, sd * lampZ)
    beam.target.position.set(head.max.x + 30, -0.6, sd * lampZ + 0.8)
    car.add(beam, beam.target)
    beams.push(beam)
    const f = sprite(0xfff0d0, 1)
    f.position.set(head.max.x + 0.08, lampY, sd * lampZ)
    car.add(f)
    flares.push(f)
    const tg = sprite(0xff2414, 0.75)
    tg.position.set(rear.min.x - 0.05, tailY, sd * tailZ)
    tg.scale.set(0.7, 0.4, 1)
    car.add(tg)
  }
  const tail = new T.PointLight(0xff2a14, 1.5, 6, 1.6)
  tail.position.set(rear.min.x - 0.3, tailY, 0)
  car.add(tail)
  const toCam = new T.Vector3()
  // a light snowfall, the intro film's flakes (cinematics/intro/gfx/snow.js) at a third of its fall, caught by the lamps
  const snow = buildSnow()
  snow.uniforms.uAmount.value = 0.3
  snow.uniforms.uAmb.value.setRGB(0.24, 0.26, 0.32)
  p.add(snow.mesh)
  const tailAt = new T.Vector3(rear.min.x - 0.05, tailY, 0)

  // the smoke from under the bonnet once it has gone: thin at first, thick and dark once the engine has locked, then
  // a steady column that keeps rising from the bonnet as the car stands
  const puffs = []
  {
    const rand = rng(23)
    let acc = 0
    for (let t = 0; t < NIGHT.hold + 6; t += 1 / 60) {
      acc += (t < LOCK ? 11 : Math.max(10, 28 - (t - LOCK) * 3)) / 60
      while (acc >= 1) {
        acc--
        const dark = t > LOCK && t < LOCK + 3 && rand() < 0.75
        puffs.push({ born: t, dark, size: dark ? 1.5 : 1, grow: dark ? 5.5 : 4, life: dark ? 3.6 : 3, alpha: dark ? 0.75 : 0.55, dx: rand() - 0.5, dz: rand() - 0.5, drift: rand() })
      }
    }
  }
  const sprites = puffs.map((q) => {
    // (each from under the bonnet where the car was as it left, the car still rolling to its stop)
    const c = routeAt(driveAt(NIGHT.breakAt + q.born).s)
    Object.assign(q, { x: c.x + c.hx * 1.7, y: c.y + 1.05, z: c.z + c.hz * 1.7 })
    // (pale where the headlights catch it, against the dark barn; the thick smoke grey)
    return mist(p, q.dark ? 0x4a4c50 : 0xa9afb8, 0, 0, 0, 1, 1, 0)
  })

  // (the fade up from black as the drive starts, src/film/main.js)
  let front = { veil: 1 }
  env.fade = () => 1 - front.veil
  return (cam, u, t) => {
    const F = driveFrame(t - CARDS)
    front = F
    const { car: c } = F
    car.position.set(c.x, c.y, c.z)
    car.rotation.set(c.roll, c.yaw, c.pitch, 'YZX')
    // (the sign's shot looks past the car at the sign; every other shot at the car)
    shot(cam, F.eye, F.look, 36)
    // (the headlamps' glow shows as they face the camera)
    toCam.set(F.eye[0] - c.x, F.eye[1] - c.y, F.eye[2] - c.z).normalize()
    const facing = Math.max(0, Math.min(1, (toCam.x * Math.cos(c.yaw) - toCam.z * Math.sin(c.yaw)) * 1.3 - 0.1))
    for (const f of flares) {
      f.material.opacity = facing
      f.scale.set(0.4 + 1.6 * facing, 0.4 + 1.6 * facing, 1)
    }
    cam.userData.focus = F.dist
    car.updateMatrixWorld()
    const S = snow.uniforms
    S.uTime.value = t
    S.uPx.value = globalThis.innerHeight || 1080
    S.uCarInv.value.copy(car.matrixWorld).invert()
    S.uHL0.value.setFromMatrixPosition(beams[0].matrixWorld)
    S.uHL1.value.setFromMatrixPosition(beams[1].matrixWorld)
    S.uHLDir.value.set(Math.cos(c.yaw), -0.02, -Math.sin(c.yaw))
    S.uTail.value.copy(tailAt).applyMatrix4(car.matrixWorld)
    sprites.forEach((m, i) => {
      const q = puffs[i], age = F.since - q.born
      m.visible = F.broke && age >= 0 && age < q.life
      if (!m.visible) return
      const k = age / q.life
      // (they rise and drift with the night's light air, growing as they go)
      m.position.set(q.x + q.dx * 0.6 + q.drift * age * 0.5, q.y + 2.8 * age * (1 - 0.3 * k), q.z + q.dz * 0.6 + q.drift * age * 0.3)
      m.scale.setScalar(1.5 * (q.size + q.grow * k))
      m.material.opacity = Math.min(0.9, 1.25 * q.alpha) * (1 - k) * Math.min(1, age * 6)
    })
  }
}
