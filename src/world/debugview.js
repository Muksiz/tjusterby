// Debug mode's part of the map (src/devtools/debug.js says what it is for): the roads as the background traffic sees them
// (L.net.graph, pale blue, nodes as ticks), the player's fleets' routes (infra.routes, orange), a diamond over every
// vehicle held up in the colour of why (vehicles.debugHeld, reasonColor), and for the vehicle followed its way ahead (a
// green ribbon: WebGL draws lines one pixel wide) to its goal (a ring). Drawn over everything, never picked.
import * as THREE from 'three/webgpu'
import { reasonColor, settleRows } from '../devtools/debug.js'
import { noPick } from '../assets/vehicles/lights.js'
import { traceLine } from './corners.js'

const LIFT = .6, AHEAD = 900, STEP = 2

export function debugView(scene, L, infra, vehicles) {
  const group = new THREE.Group()
  group.visible = false
  scene.add(group)
  const lineMat = (color, opacity) => new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthTest: false })
  const segs = (mat, order) => { const o = new THREE.LineSegments(new THREE.BufferGeometry(), mat); o.visible = false; o.frustumCulled = false; o.renderOrder = order; o.raycast = noPick; group.add(o); return o }
  const roads = segs(lineMat(0x7fe3ff, .9), 11), routes = segs(lineMat(0xffa020, .85), 11)
  const goalRing = segs(lineMat(0x40ff70, 1), 12)
  const way = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0x40ff70, transparent: true, opacity: .8, depthTest: false, side: THREE.DoubleSide }))
  way.visible = false; way.frustumCulled = false; way.renderOrder = 12; way.raycast = noPick; group.add(way)
  const MARKS = 400, marks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1.4), new THREE.MeshBasicMaterial({ depthTest: false }), MARKS)
  marks.count = 0; marks.visible = false; marks.frustumCulled = false; marks.renderOrder = 13; marks.raycast = noPick; group.add(marks)
  const setSegs = (o, pts, cols) => {
    if (!pts.length) { o.visible = false; return }
    o.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    if (cols) o.geometry.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3))
    o.geometry.computeBoundingSphere()
    o.visible = true
  }

  // the roads: each street's line, and a cross at each node (built again when the network changes)
  let graphOf = null
  function buildRoads() {
    const G = L.net.graph
    graphOf = G
    const pts = []
    for (const r of Object.values(G.roads)) {
      const l = r.line, y = (x, z) => (L.net.surfaceY?.(r.id, x, z) ?? L.height(x, z)) + LIFT
      for (let i = 1; i < l.length; i++) pts.push(l[i - 1][0], y(l[i - 1][0], l[i - 1][1]), l[i - 1][1], l[i][0], y(l[i][0], l[i][1]), l[i][1])
    }
    for (const n of G.nodes) {
      const [x, z] = n.p, y = L.height(x, z) + LIFT + .2, k = n.ring ? 3 : 1.6
      pts.push(x - k, y, z, x + k, y, z, x, y, z - k, x, y, z + k)
    }
    setSegs(roads, pts)
  }
  // the fleets' routes: every path in infra.routes, once, in the lane they are driven in (P.laneAt: a road's piece is
  // its middle line with the lane beside it, a roundabout's laid out in its lane already, lane 0)
  function buildRoutes() {
    const pts = [], seen = new Set()
    const add = P => {
      if (!P?.len || seen.has(P)) return
      seen.add(P)
      // (as few points as keep its shape: corners.js traceLine)
      const line = traceLine(P)
      for (let i = 1; i < line.length; i++) pts.push(line[i - 1][0], line[i - 1][1] + LIFT, line[i - 1][2], line[i][0], line[i][1] + LIFT, line[i][2])
      if (P.hem) add(P.hem)
    }
    const walk = v => { if (v?.at && v.len != null) add(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk) }
    walk(infra.routes)
    setSegs(routes, pts)
  }

  // the way ahead of the vehicle followed, from where it is to the end of its path (or AHEAD along it): a ribbon WIDE
  // across, with a ring at the end, its goal
  const q = [0, 0, 0], WIDE = .8
  function drawWay(info) {
    const w = info?.way, pts = [], ring = []
    if (w?.P?.len) {
      const { P, s, dir } = w, end = dir > 0 ? Math.min(P.len, s + AHEAD) : Math.max(0, s - AHEAD)
      let prev = null
      const lane = t => P.laneAt ? P.laneAt(t) * dir : 0
      for (let t = s; dir > 0 ? t <= end : t >= end; t += dir * STEP) {
        if (lane(t)) P.side(t, lane(t), q); else P.at(t, q)
        q[1] += LIFT + .3
        if (prev) pts.push(...prev, ...q)
        prev = [...q]
      }
      if (prev) {
        const [x, y, z] = prev
        for (let r = 4; r <= 5; r += .5) for (let i = 0; i < 32; i++) {
          const a = i / 32 * Math.PI * 2, b = (i + 1) / 32 * Math.PI * 2
          ring.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r, x + Math.cos(b) * r, y, z + Math.sin(b) * r)
        }
        ring.push(x, y, z, x, y + 10, z)
      }
    }
    // (each piece of the way a quad WIDE across it)
    const tri = []
    for (let i = 0; i < pts.length; i += 6) {
      const ax = pts[i], ay = pts[i + 1], az = pts[i + 2], bx = pts[i + 3], by = pts[i + 4], bz = pts[i + 5]
      const l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l * WIDE, nz = (bx - ax) / l * WIDE
      tri.push(ax + nx, ay, az + nz, ax - nx, ay, az - nz, bx + nx, by, bz + nz, bx + nx, by, bz + nz, ax - nx, ay, az - nz, bx - nx, by, bz - nz)
    }
    setSegs(way, tri); setSegs(goalRing, ring)
  }

  // a diamond over each vehicle held up, in the colour of why
  const col = new THREE.Color(), m4 = new THREE.Matrix4()
  function drawMarks() {
    let n = 0
    for (const [x, y, z, code] of settleRows(vehicles.debugHeld())) {
      if (n >= MARKS) break
      marks.setMatrixAt(n, m4.makeTranslation(x, y + 7, z))
      marks.setColorAt(n++, col.setHex(reasonColor(code)))
    }
    marks.count = n
    marks.visible = n > 0
    if (n > 0) {
      marks.instanceMatrix.needsUpdate = true
      if (marks.instanceColor) marks.instanceColor.needsUpdate = true
    }
  }

  let t = 0
  return {
    group,
    get on() { return group.visible },
    set(on) {
      group.visible = !!on
      if (on) { buildRoads(); buildRoutes() }
    },
    // each frame while on: the marks and the way ahead every tenth of a second; the roads again if they changed
    update(dt, info) {
      if (!group.visible) return
      if (L.net.graph !== graphOf) buildRoads()
      if ((t += dt) < .1) return
      t = 0
      drawMarks(); drawWay(info)
    },
  }
}
