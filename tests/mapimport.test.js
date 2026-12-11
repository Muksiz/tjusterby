// The map import (issue #90): the frame, the geometry, the tile format and the tile builder, on small made-up maps.
import { test, expect, describe } from 'bun:test'
import { BOARDS, OLD, TILE, project, unproject, bbox, tileOf, tileRange } from '../src/map/frame.js'
import { encodeTile, decodeTile, FLAG, ROAD_CLASSES } from '../src/map/tilefmt.js'
import { simplify, clipRing, clipLine, splitAtGrid, assemble, seaRings, multipolygon, inRings, ringArea, centroid } from '../scripts/mapimport/geom.js'
import { classify, areaKind, nameOf, buildTiles } from '../scripts/mapimport/build.js'
import { roadHeights, ROAD_UP, CLEAR, OVER_WATER, GRADE, DRY } from '../scripts/mapimport/roadheight.js'
import { smoothHeights, bilinear, packHeights } from '../scripts/mapimport/height.js'
import { makeCanvas, paintTiles, encodePNG } from '../scripts/mapimport/overview.js'
import { ALPHA, GROUND, AREA_STYLE } from '../src/map/style.js'
import { scanRings, distances, shoreField } from '../src/map/raster.js'
import { inflateSync } from 'node:zlib'

const B = BOARDS.main

describe('frame', () => {
  test('one unit is one metre, and an old map point times OLD is the same place', () => {
    // Borgå's centre: the old script put it at ((lon - LON0) * KLON * 44 - 20, (LAT0 - lat) * KLAT * 44 - 70)
    const lat = 60.3944, lon = 25.662, KLON = 111.32 * Math.cos(60.36 * Math.PI / 180)
    const old = [(lon - 25.40) * KLON * 44 - 20, (60.432 - lat) * 111.2 * 44 - 70]
    const [x, z] = project(B, lat, lon)
    expect(x).toBeCloseTo(old[0] * OLD, 3)
    expect(z).toBeCloseTo(old[1] * OLD, 3)
    // a hundredth of a degree north is 1112 m
    expect(project(B, lat, lon)[1] - project(B, lat + .01, lon)[1]).toBeCloseTo(1112, 3)
  })
  test('unproject undoes project, on both boards', () => {
    for (const b of Object.values(BOARDS)) {
      const [lat, lon] = unproject(b, ...project(b, 60.4, 25.9))
      expect(lat).toBeCloseTo(60.4, 9); expect(lon).toBeCloseTo(25.9, 9)
    }
  })
  test('the board is the old board, 27 by 22 km, and its box holds it', () => {
    expect(B.x1 - B.x0).toBeCloseTo(1200 * OLD, 6)
    expect(B.z1 - B.z0).toBeCloseTo(960 * OLD, 6)
    const [s, w, n, e] = bbox(B, 100)
    expect(project(B, n, w)[0]).toBeCloseTo(B.x0 - 100, 6)
    expect(project(B, s, e)[1]).toBeCloseTo(B.z1 + 100, 6)
  })
  test('tiles', () => {
    expect(tileOf(0, 0)).toEqual([0, 0])
    expect(tileOf(-.1, 999.9)).toEqual([-1, 0])
    expect(tileOf(1000, 2500)).toEqual([1, 2])
    const r = tileRange(B)
    expect(r.ix0).toBe(-2); expect(r.iz0).toBe(-2); expect(r.ix1).toBe(25); expect(r.iz1).toBe(19)
    expect(tileRange({ x0: 0, z0: 0, x1: 2000, z1: 1000 })).toEqual({ ix0: 0, iz0: 0, ix1: 1, iz1: 0 })
  })
})

describe('geometry', () => {
  const sq = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
  const r = { x0: 0, z0: 0, x1: 100, z1: 100 }
  test('simplify drops what is in line and keeps the corners', () => {
    expect(simplify([[0, 0], [5, .1], [10, 0], [10, 10]], .5)).toEqual([[0, 0], [10, 0], [10, 10]])
    expect(simplify([[0, 0], [5, 3], [10, 0]], .5)).toHaveLength(3)
    const ring = simplify([[0, 0], [5, .05], [10, 0], [10, 5], [10, 10], [0, 10]], .5, true)
    expect(ring).toHaveLength(4)
    expect(ringArea(ring)).toBeCloseTo(100, 6)
    // a ring never falls below a triangle
    expect(simplify([[0, 0], [.1, 0], [.1, .1], [0, .1], [0, .05]], 5, true).length).toBeGreaterThanOrEqual(3)
  })
  test('clipRing cuts a ring to a rectangle', () => {
    expect(ringArea(clipRing(sq(-50, -50, 50, 50), r))).toBeCloseTo(2500, 6)
    expect(ringArea(clipRing(sq(10, 10, 20, 20), r))).toBeCloseTo(100, 6)
    expect(clipRing(sq(200, 200, 300, 300), r)).toEqual([])
    // a ring all round the rectangle gives the rectangle
    expect(ringArea(clipRing(sq(-10, -10, 110, 110), r))).toBeCloseTo(10000, 6)
    // a U round the rectangle's east side: the even-odd fill of what comes back is still right
    const U = [[50, 10], [150, 10], [150, 90], [50, 90], [50, 70], [120, 70], [120, 30], [50, 30]]
    const c = clipRing(U, r)
    expect(inRings([c], 75, 20)).toBe(true); expect(inRings([c], 75, 80)).toBe(true); expect(inRings([c], 75, 50)).toBe(false)
  })
  test('clipLine gives the pieces inside, cut at the edge', () => {
    expect(clipLine([[-50, 50], [150, 50]], r)).toEqual([[[0, 50], [100, 50]]])
    expect(clipLine([[10, 10], [20, 20], [30, 10]], r)).toEqual([[[10, 10], [20, 20], [30, 10]]])
    // out and back in: two pieces
    const two = clipLine([[50, 50], [50, 150], [80, 150], [80, 50]], r)
    expect(two).toEqual([[[50, 50], [50, 100]], [[80, 100], [80, 50]]])
    expect(clipLine([[-10, -10], [-20, 50]], r)).toEqual([])
    // the points it does not cut are the very same points
    const a = [10, 10], b = [20, 20]
    const [p] = clipLine([a, b], r)
    expect(p[0]).toBe(a); expect(p[1]).toBe(b)
  })
  test('splitAtGrid cuts a line at the tile borders and shares the cut point', () => {
    const p = splitAtGrid([[500, 500], [2500, 500]], 1000)
    expect(p).toHaveLength(3)
    expect(p[0]).toEqual([[500, 500], [1000, 500]])
    expect(p[1][0]).toBe(p[0][1])
    expect(p[2]).toEqual([[2000, 500], [2500, 500]])
    // a diagonal through a corner region: every piece stays in one cell
    for (const q of splitAtGrid([[-300, 200], [1700, 2400], [900, 900]], 1000)) {
      const cells = new Set(q.slice(0, -1).map((a, i) => tileOf((a[0] + q[i + 1][0]) / 2, (a[1] + q[i + 1][1]) / 2).join()))
      expect(cells.size).toBe(1)
    }
    // a point right on a border ends a piece
    expect(splitAtGrid([[500, 500], [1000, 500], [1500, 500]], 1000)).toHaveLength(2)
    expect(splitAtGrid([[100, 100], [200, 200]], 1000)).toEqual([[[100, 100], [200, 200]]])
  })
  test('assemble joins lines into chains and rings', () => {
    const c = assemble([[[0, 0], [1, 0]], [[2, 0], [1, 0]], [[2, 0], [3, 0]]])
    expect(c).toHaveLength(1); expect(c[0]).toHaveLength(4)
    const ring = assemble([[[0, 0], [10, 0], [10, 10]], [[0, 0], [0, 10], [10, 10]]])
    expect(ring[0].closed).toBe(true); expect(ring[0]).toHaveLength(4)
    // directed: a line is never turned round, but the chain grows from both ends
    const d = assemble([[[1, 0], [2, 0]], [[0, 0], [1, 0]], [[2, 0], [3, 0]]], true)
    expect(d).toHaveLength(1); expect([...d[0]]).toEqual([[0, 0], [1, 0], [2, 0], [3, 0]])
    expect(assemble([[[0, 0], [1, 0]], [[2, 0], [1, 0]]], true)).toHaveLength(2)
  })
  test('multipolygon pairs the holes with their outer rings', () => {
    const polys = multipolygon([sq(0, 0, 10, 10).concat([[0, 0]]), sq(20, 0, 30, 10).concat([[20, 0]])], [sq(22, 2, 24, 4).concat([[22, 2]])])
    expect(polys).toHaveLength(2)
    expect(polys[0]).toHaveLength(1); expect(polys[1]).toHaveLength(2)
  })
  test('centroid', () => {
    expect(centroid(sq(0, 0, 10, 20))).toEqual([5, 10])
  })

  describe('the sea from coastlines (land on the left, water on the right)', () => {
    test('a shore running east: the land is north of it, the sea south', () => {
      const sea = seaRings([[[-50, 40], [30, 40]], [[30, 40], [150, 60]]], r)
      expect(inRings(sea, 50, 80)).toBe(true)
      expect(inRings(sea, 50, 20)).toBe(false)
      expect(inRings(sea, 5, 99)).toBe(true); expect(inRings(sea, 95, 99)).toBe(true)
    })
    test('a shore running west: the land is south of it', () => {
      const sea = seaRings([[[150, 50], [-50, 50]]], r)
      expect(inRings(sea, 50, 20)).toBe(true); expect(inRings(sea, 50, 80)).toBe(false)
    })
    test('an island (anticlockwise on the map, land inside) is a hole in the sea', () => {
      const island = [[40, 70], [60, 70], [60, 90], [40, 90], [40, 70]].reverse()
      const sea = seaRings([[[-50, 40], [150, 40]], island], r)
      expect(inRings(sea, 50, 80)).toBe(false) // on the island
      expect(inRings(sea, 20, 80)).toBe(true)
      expect(inRings(sea, 50, 20)).toBe(false)
    })
    test('a bay: the shore comes in and goes out on the same side', () => {
      // up from the south edge, east along the top and back down: the water is inside the U
      const sea = seaRings([[[30, 150], [30, 30], [70, 30], [70, 150]]], r)
      expect(inRings(sea, 50, 60)).toBe(true)
      expect(inRings(sea, 10, 60)).toBe(false); expect(inRings(sea, 90, 60)).toBe(false); expect(inRings(sea, 50, 10)).toBe(false)
    })
    test('two shores: a strait between two lands', () => {
      const sea = seaRings([[[-50, 30], [150, 30]], [[150, 70], [-50, 70]]], r)
      expect(inRings(sea, 50, 50)).toBe(true)
      expect(inRings(sea, 50, 10)).toBe(false); expect(inRings(sea, 50, 90)).toBe(false)
    })
    test('no shore through the rectangle: land unless told it is sea', () => {
      expect(seaRings([], r)).toEqual([])
      expect(inRings(seaRings([], r, false), 50, 50)).toBe(true)
    })
  })
})

describe('tile format', () => {
  test('a tile survives being written and read, to the decimetre', () => {
    const t = {
      ix: 3, iz: -2,
      roads: [{ a: 7, b: 9, cls: 'residential', name: 'Kungsvägen', ref: '1531', flags: FLAG.oneway | FLAG.bridge, lanes: 2, layer: 1, pts: [[3000, -2000, 1.2], [3512.34, -1500.06, 7.25]] }],
      buildings: [{ kind: 'house', levels: 2, name: '', height: 0, pts: [[3100, -1900], [3110, -1900], [3110, -1890.5]] }, { kind: 'cathedral', levels: 0, name: 'Borgå domkyrka', height: 28.5, pts: [[3200, -1800], [3230, -1800], [3230, -1780]] }],
      areas: { sea: [[[[3000, -2000], [4000, -2000], [4000, -1000]]]], forest: [] },
      lines: { rail: [{ flags: FLAG.tunnel, name: '', width: 0, pts: [[3000, -1500], [4000, -1500]] }] },
    }
    const j = JSON.parse(JSON.stringify(encodeTile(t))), back = decodeTile(j)
    expect(back.roads[0]).toEqual({ ...t.roads[0], pts: [[3000, -2000, 1.2], [3512.3, -1500.1, 7.3]] })
    expect(back.buildings).toEqual(t.buildings)
    expect(back.areas).toEqual({ sea: t.areas.sea })
    expect(back.lines).toEqual(t.lines)
    // names sit once in the string table, and every coordinate is a whole number
    expect(j.s.filter(s => s === 'Kungsvägen')).toHaveLength(1)
    expect(j.r[0][8].every(Number.isInteger)).toBe(true)
  })
  test('an unknown version is refused', () => {
    expect(() => decodeTile({ v: 99, ix: 0, iz: 0, s: [''] })).toThrow()
  })
})

describe('classing', () => {
  test('roads', () => {
    expect(classify({ highway: 'footway' })).toBe(null)
    expect(classify({ building: 'yes' })).toBe(null)
    expect(classify({ highway: 'pedestrian', area: 'yes' })).toBe(null)
    expect(classify({ highway: 'motorway' })).toMatchObject({ cls: 'motorway', flags: FLAG.oneway })
    expect(classify({ highway: 'motorway_link', bridge: 'yes' })).toMatchObject({ cls: 'motorway', flags: FLAG.oneway | FLAG.link | FLAG.bridge })
    expect(classify({ highway: 'tertiary', junction: 'roundabout' }).flags).toBe(FLAG.oneway | FLAG.roundabout)
    expect(classify({ highway: 'residential', oneway: '-1' })).toMatchObject({ rev: true, flags: FLAG.oneway })
    expect(classify({ highway: 'track' }).flags).toBe(FLAG.unpaved)
    expect(classify({ highway: 'track', surface: 'asphalt' }).flags).toBe(0)
    expect(classify({ highway: 'service', service: 'driveway', surface: 'gravel' }).flags).toBe(FLAG.unpaved | FLAG.driveway)
    expect(classify({ highway: 'primary', lanes: '2', ref: '55', name: 'Mäntsäläntie', 'name:sv': 'Mäntsälävägen', layer: '-1' }))
      .toMatchObject({ cls: 'primary', lanes: 2, ref: '55', name: 'Mäntsälävägen', layer: -1 })
    for (const c of ROAD_CLASSES) expect(classify({ highway: c }).cls).toBe(c)
  })
  test('areas and names', () => {
    expect(areaKind({ natural: 'water' })).toBe('lake')
    expect(areaKind({ landuse: 'forest' })).toBe('forest'); expect(areaKind({ natural: 'wood' })).toBe('forest')
    expect(areaKind({ landuse: 'farmland' })).toBe('farm')
    expect(areaKind({ amenity: 'parking' })).toBe('parking'); expect(areaKind({ amenity: 'parking', parking: 'underground' })).toBe(null)
    expect(areaKind({ highway: 'residential' })).toBe(null)
    expect(nameOf({ name: 'Porvoo', 'name:sv': 'Borgå' })).toBe('Borgå')
    expect(nameOf({ name: 'Kulloo' })).toBe('Kulloo'); expect(nameOf({})).toBe('')
  })
})

describe('buildTiles', () => {
  // a made-up village round the board's (500, 500): elements as Overpass gives them
  const ll = (x, z) => { const [lat, lon] = unproject(B, x, z); return { lat, lon } }
  let nid = 1
  const node = new Map()
  const N = (x, z) => { const k = x + ',' + z; if (!node.has(k)) node.set(k, nid++); return node.get(k) }
  const way = (tags, pts) => ({ type: 'way', id: nid++, tags, nodes: pts.map(p => N(...p)), geometry: pts.map(p => ll(...p)) })
  const els = [
    // a main street west to east over two tile borders, a side street off its middle, a one-way lane drawn backwards
    way({ highway: 'tertiary', name: 'Storgatan' }, [[200, 500], [600, 500], [2400, 500]]),
    way({ highway: 'residential', name: 'Sidogatan' }, [[600, 500], [600, 900]]),
    way({ highway: 'service', oneway: '-1' }, [[700, 900], [600, 900]]),
    way({ highway: 'footway' }, [[0, 0], [50, 50]]),
    // a road that leaves the board to the north
    way({ highway: 'secondary' }, [[600, 500], [600, B.z0 - 300]]),
    way({ building: 'house', 'building:levels': '2' }, [[610, 520], [620, 520], [620, 530], [610, 530], [610, 520]]),
    way({ building: 'yes', name: 'Porvoon tuomiokirkko', 'name:sv': 'Borgå domkyrka' }, [[990, 990], [1010, 990], [1010, 1005], [990, 1005], [990, 990]]),
    way({ building: 'shed' }, [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]), // under 4 m2: dropped
    way({ building: 'yes' }, [[B.x1 + 50, 0], [B.x1 + 60, 0], [B.x1 + 60, 10], [B.x1 + 50, 10], [B.x1 + 50, 0]]), // off the board
    way({ landuse: 'forest' }, [[800, 100], [1300, 100], [1300, 400], [800, 400], [800, 100]]),
    way({ natural: 'coastline' }, [[B.x0 - 500, 3500], [B.x1 + 500, 3500]]), // land north of it, sea south
    way({ railway: 'rail' }, [[100, 700], [1900, 700]]),
    way({ waterway: 'river', name: 'Porvoonjoki', 'name:sv': 'Borgå å' }, [[300, 100], [300, 800]]),
    { type: 'node', id: nid++, lat: ll(500, 500).lat, lon: ll(500, 500).lon, tags: { place: 'village', name: 'Tjusterby' } },
    {
      type: 'relation', id: nid++, tags: { type: 'multipolygon', natural: 'water' }, members: [
        { type: 'way', role: 'outer', geometry: [ll(100, 100), ll(200, 100), ll(200, 200)] },
        { type: 'way', role: 'outer', geometry: [ll(200, 200), ll(100, 200), ll(100, 100)] },
        { type: 'way', role: 'inner', geometry: [ll(140, 140), ll(160, 140), ll(160, 160), ll(140, 160), ll(140, 140)] },
      ],
    },
  ]
  const { tiles, places, named, allSea, stats } = buildTiles(els, B)
  const roads = [...tiles.values()].flatMap(t => t.roads)
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6

  test('roads are split at junctions and tile borders, and their nodes join up', () => {
    const main = roads.filter(r => r.name === 'Storgatan')
    // 200-600, 600-1000, 1000-2000, 2000-2400
    expect(main).toHaveLength(4)
    expect(main.map(r => r.pts[0][0]).sort((a, b) => a - b).map(Math.round)).toEqual([200, 600, 1000, 2000])
    // every node id stands for one place
    const where = new Map()
    for (const r of roads) for (const [n, p] of [[r.a, r.pts[0]], [r.b, r.pts[r.pts.length - 1]]]) {
      if (where.has(n)) expect(near(where.get(n), p)).toBe(true); else where.set(n, p)
    }
    // and each place has one id: the junction at (600, 500) is shared by Storgatan's two parts, Sidogatan and the road north
    const at = roads.flatMap(r => [[r.a, r.pts[0]], [r.b, r.pts[r.pts.length - 1]]]).filter(([, p]) => near(p, [600, 500]))
    expect(at).toHaveLength(4)
    expect(new Set(at.map(([n]) => n)).size).toBe(1)
    // each segment lies in the tile that holds it
    for (const [, t] of tiles) for (const r of t.roads) for (const [x, z] of r.pts) {
      expect(x).toBeGreaterThanOrEqual(t.ix * TILE - 1e-6); expect(x).toBeLessThanOrEqual((t.ix + 1) * TILE + 1e-6)
      expect(z).toBeGreaterThanOrEqual(t.iz * TILE - 1e-6); expect(z).toBeLessThanOrEqual((t.iz + 1) * TILE + 1e-6)
    }
    expect(roads.some(r => r.cls === undefined)).toBe(false)
    expect(stats.roadKm).toBeCloseTo((2200 + 400 + 100 + 500 - B.z0) / 1000, 3)
  })
  test('a one-way drawn backwards is turned round, and a road is cut at the board edge', () => {
    const lane = roads.find(r => r.cls === 'service')
    expect(lane.flags & FLAG.oneway).toBeTruthy()
    expect(near(lane.pts[0], [600, 900])).toBe(true)
    const north = roads.filter(r => r.cls === 'secondary')
    expect(Math.min(...north.flatMap(r => r.pts.map(p => p[1])))).toBeCloseTo(B.z0, 6)
  })
  test('buildings go to the tile of their middle, with floors and the Swedish name', () => {
    expect(stats.buildings).toBe(2)
    const house = tiles.get('0_0').buildings[0]
    expect(house).toMatchObject({ kind: 'house', levels: 2 }); expect(house.pts).toHaveLength(4)
    expect(tiles.get('1_0').buildings[0].name).toBe('Borgå domkyrka')
    expect(named).toEqual([{ name: 'Borgå domkyrka', kind: 'yes', x: 1000, z: 998 }])
  })
  test('areas are cut to the tiles they touch', () => {
    const f0 = tiles.get('0_0').areas.forest, f1 = tiles.get('1_0').areas.forest
    expect(ringArea(f0[0][0])).toBeCloseTo(200 * 300, 0); expect(ringArea(f1[0][0])).toBeCloseTo(300 * 300, 0)
    const lake = tiles.get('0_0').areas.lake[0]
    expect(lake).toHaveLength(2)
    expect(inRings(lake, 120, 120)).toBe(true); expect(inRings(lake, 150, 150)).toBe(false)
  })
  test('the sea lies south of the coastline, and open-sea tiles are only listed', () => {
    expect(inRings(tiles.get('0_3').areas.sea[0], 500, 3700)).toBe(true)
    expect(inRings(tiles.get('0_3').areas.sea[0], 500, 3300)).toBe(false)
    expect(tiles.get('0_2')?.areas.sea).toBeUndefined()
    expect(allSea).toContain('5_10'); expect(tiles.has('5_10')).toBe(false)
    // the tiles at the board's edge are not whole, so they are written
    expect(tiles.has('-2_10')).toBe(true)
  })
  test('lines and places', () => {
    const rail = [...tiles.values()].flatMap(t => t.lines.rail || [])
    expect(rail).toHaveLength(2)
    expect(tiles.get('0_0').lines.river[0]).toMatchObject({ name: 'Borgå å', width: 12 })
    expect(places).toEqual([{ name: 'Tjusterby', fi: 'Tjusterby', kind: 'village', x: 500, z: 500 }])
  })
  test('every tile encodes and decodes', () => {
    for (const t of tiles.values()) {
      const back = decodeTile(JSON.parse(JSON.stringify(encodeTile(t))))
      expect(back.roads.length).toBe(t.roads.length); expect(back.buildings.length).toBe(t.buildings.length)
    }
  })
})

describe('heights', () => {
  test('a lone roof or treetop is taken off, the ground kept', () => {
    const w = 9, d = 9, h = new Float32Array(w * d).fill(10)
    h[4 * w + 4] = 30
    const s = smoothHeights(h, w, d)
    for (const v of s) expect(v).toBeCloseTo(10, 5)
  })
  test('a slope stays a slope', () => {
    const w = 20, d = 20, h = new Float32Array(w * d)
    for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) h[z * w + x] = x * 2
    const s = smoothHeights(h, w, d)
    expect(s[10 * w + 12] - s[10 * w + 8]).toBeCloseTo(8, 3)
  })
  test('bilinear and packing', () => {
    const g = Float32Array.from([0, 10, 20, 30])
    expect(bilinear(g, 2, 2, .5, .5)).toBeCloseTo(15, 6)
    expect(bilinear(g, 2, 2, 0, 0)).toBe(0)
    expect(bilinear(g, 2, 2, 5, 5)).toBeCloseTo(30, 2)
    expect([...packHeights(Float32Array.from([-2, 1.26, 5000]))]).toEqual([0, 13, 32767])
  })
})

describe('overview picture', () => {
  test('areas fill by the even-odd rule, roads and buildings go on top, alpha is the kind of ground', () => {
    const cv = makeCanvas(100, 100, 10, 0, 0) // 1 km, 10 m to a pixel
    const at = (x, z) => Array.from(cv.px.slice((Math.floor(z / 10) * 100 + Math.floor(x / 10)) * 4, (Math.floor(z / 10) * 100 + Math.floor(x / 10)) * 4 + 4))
    const sq = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
    paintTiles(cv, [{
      roads: [{ cls: 'motorway', pts: [[0, 505], [1000, 505]] }], buildings: [{ pts: sq(800, 100, 830, 130) }],
      areas: { sea: [[sq(0, 0, 400, 400), sq(100, 100, 200, 200)]], forest: [[sq(600, 600, 900, 900)]] }, lines: {},
    }])
    expect(at(50, 50)[3]).toBe(ALPHA.water)
    expect(at(150, 150)).toEqual(GROUND) // the island
    expect(at(700, 700)[3]).toBe(ALPHA.forest)
    expect(at(500, 800)).toEqual(GROUND)
    expect(at(300, 505)[3]).toBe(ALPHA.hard); expect(at(300, 540)).toEqual(GROUND)
    expect(at(815, 115)[3]).toBe(ALPHA.hard)
  })
  test('the PNG is a PNG of the right size whose pixels come back', () => {
    const px = Uint8Array.from([255, 0, 0, 255, 0, 255, 0, 85, 0, 0, 255, 0, 9, 8, 7, 6])
    const png = encodePNG(px, 2, 2)
    expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10])
    expect(png.readUInt32BE(16)).toBe(2); expect(png.readUInt32BE(20)).toBe(2)
    const idat = png.subarray(33 + 8, 33 + 8 + png.readUInt32BE(33)), raw = inflateSync(idat)
    expect([...raw]).toEqual([0, 255, 0, 0, 255, 0, 255, 0, 85, 0, 0, 0, 255, 0, 9, 8, 7, 6])
  })
})

describe('raster', () => {
  test('scanRings paints the cells whose middle is inside', () => {
    const g = new Uint8Array(100)
    scanRings([[[2, 2], [8, 2], [8, 8], [2, 8]], [[4, 4], [6, 4], [6, 6], [4, 6]]], 0, 0, 1, 10, 10, (j, i0, i1) => { for (let i = i0; i <= i1; i++) g[j * 10 + i] = 1 })
    expect(g[2 * 10 + 2]).toBe(1); expect(g[7 * 10 + 7]).toBe(1); expect(g[1 * 10 + 1]).toBe(0); expect(g[8 * 10 + 8]).toBe(0)
    expect(g[4 * 10 + 4]).toBe(0); expect(g[5 * 10 + 5]).toBe(0) // the hole
    expect(g.reduce((a, b) => a + b)).toBe(36 - 4)
  })
  test('distances are exact', () => {
    const on = new Uint8Array(25); on[0] = 1
    const d = distances(on, 5, 5)
    expect(d[0]).toBe(0); expect(d[4]).toBe(4); expect(d[24]).toBeCloseTo(Math.hypot(4, 4), 5); expect(d[2 * 5 + 1]).toBeCloseTo(Math.hypot(1, 2), 5)
    expect(distances(new Uint8Array(4), 2, 2)[0]).toBe(Infinity)
  })
  test('the shore field is positive on land, negative in water, and zero half way between', () => {
    const w = 8, water = new Uint8Array(w * w)
    for (let j = 0; j < w; j++) for (let i = 0; i < 4; i++) water[j * w + i] = 1 // the west half is sea
    const f = shoreField(water, w, w)
    expect(f[3]).toBeCloseTo(-.5, 5); expect(f[4]).toBeCloseTo(.5, 5); expect(f[0]).toBeCloseTo(-3.5, 5); expect(f[7]).toBeCloseTo(3.5, 5)
  })
})

describe('water at sea level', () => {
  test('a lake on low ground is tide, one up in the hills stays a lake', () => {
    const ll = (x, z) => { const [lat, lon] = unproject(B, x, z); return { lat, lon } }
    const pond = (x, z) => ({ type: 'way', id: x, tags: { natural: 'water' }, nodes: [], geometry: [[0, 0], [50, 0], [50, 50], [0, 50], [0, 0]].map(([a, b]) => ll(x + a, z + b)) })
    const { tiles } = buildTiles([pond(100, 100), pond(5100, 100)], B, () => {}, x => x < 3000 ? .4 : 22)
    expect(tiles.get('0_0').areas.tide).toHaveLength(1); expect(tiles.get('0_0').areas.lake).toBeUndefined()
    expect(tiles.get('5_0').areas.lake).toHaveLength(1)
    expect(AREA_STYLE.some(([k]) => k === 'tide')).toBe(true)
  })
})

describe('road heights', () => {
  const part = (a, b, pts, flags = 0, layer = 0) => ({ a, b, pts, flags, layer })
  test('a road lies just over the ground, and stays dry where the ground is under water', () => {
    const [r] = roadHeights([part(1, 2, [[0, 0], [100, 0], [200, 0]])], [], x => x < 150 ? 4 + x / 100 : -3)
    expect(r.pts.map(p => +p[2].toFixed(2))).toEqual([4 + ROAD_UP, 5 + ROAD_UP, DRY + ROAD_UP])
  })
  test('a bridge over a road is lifted clear of it, and the roads up to it climb no steeper than the grade', () => {
    // west to east: an approach, the bridge, an approach; a road runs north-south under the bridge
    const parts = roadHeights([
      part(1, 2, [[0, 0], [300, 0]]), part(2, 3, [[300, 0], [340, 0]], FLAG.bridge, 1), part(3, 4, [[340, 0], [400, 0], [640, 0]]),
      part(5, 6, [[320, -200], [320, 200]]),
    ], [], () => 10)
    const [west, bridge, east, under] = parts
    const deck = 10 + CLEAR + ROAD_UP
    expect(bridge.pts[0][2]).toBeCloseTo(deck, 6); expect(bridge.pts[1][2]).toBeCloseTo(deck, 6)
    // the road under it stays on the ground
    for (const p of under.pts) expect(p[2]).toBeCloseTo(10 + ROAD_UP, 6)
    // the approaches meet the deck and come down at the grade: CLEAR / GRADE = 112 m
    expect(west.pts[1][2]).toBeCloseTo(deck, 6)
    expect(west.pts[0][2]).toBeCloseTo(10 + ROAD_UP, 6)
    expect(east.pts[0][2]).toBeCloseTo(deck, 6)
    expect(east.pts[1][2]).toBeCloseTo(deck - 60 * GRADE, 6)
    expect(east.pts[2][2]).toBeCloseTo(10 + ROAD_UP, 6)
  })
  test('the lift carries on through a junction when the bridge is close to it', () => {
    const parts = roadHeights([
      part(1, 2, [[0, 0], [40, 0]], FLAG.bridge, 1), part(2, 3, [[40, 0], [70, 0]]), part(3, 4, [[70, 0], [300, 0]]), part(3, 5, [[70, 0], [70, 300]]),
      part(8, 9, [[20, -50], [20, 50]]),
    ], [], () => 0)
    const at3 = DRY + CLEAR - 30 * GRADE + ROAD_UP
    expect(parts[1].pts[1][2]).toBeCloseTo(at3, 6)
    expect(parts[2].pts[0][2]).toBeCloseTo(at3, 6); expect(parts[3].pts[0][2]).toBeCloseTo(at3, 6)
    expect(parts[2].pts[1][2]).toBeCloseTo(DRY + ROAD_UP, 6)
  })
  test('a bridge over water is a level deck above the sea; one over a railway is lifted; a culvert is not', () => {
    const sea = x => x > 100 && x < 200 ? -4 : 1
    const [, b] = roadHeights([part(1, 2, [[0, 0], [100, 0]]), part(2, 3, [[100, 0], [150, 0], [200, 0]], FLAG.bridge, 1), part(3, 4, [[200, 0], [300, 0]])], [], sea)
    for (const p of b.pts) expect(p[2]).toBeCloseTo(OVER_WATER + ROAD_UP, 6)
    const [r] = roadHeights([part(1, 2, [[0, 0], [50, 0]], FLAG.bridge, 1)], [[[25, -50], [25, 50]]], () => 3)
    expect(r.pts[0][2]).toBeCloseTo(3 + CLEAR + ROAD_UP, 6)
    const [c] = roadHeights([part(1, 2, [[0, 0], [20, 0]], FLAG.bridge, 1)], [], () => 3)
    expect(c.pts[0][2]).toBeCloseTo(3 + ROAD_UP, 6)
  })
  test('buildTiles gives every road point a height, and the cut points theirs', () => {
    const ll = (x, z) => { const [lat, lon] = unproject(B, x, z); return { lat, lon } }
    const { tiles } = buildTiles([{ type: 'way', id: 1, tags: { highway: 'primary' }, nodes: [1, 2], geometry: [ll(500, 500), ll(1500, 500)] }], B, () => {}, x => x / 100)
    const a = tiles.get('0_0').roads[0], b = tiles.get('1_0').roads[0]
    expect(a.pts[0][2]).toBeCloseTo(5 + ROAD_UP, 2); expect(b.pts[1][2]).toBeCloseTo(15 + ROAD_UP, 2)
    expect(a.pts[1][2]).toBeCloseTo(10 + ROAD_UP, 2); expect(b.pts[0][2]).toBe(a.pts[1][2])
  })
})
