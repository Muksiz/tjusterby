// Terrain mesh, painted ground texture, water, the diorama board and the table.
import * as THREE from 'three'
import { BORGA, REF, FARM } from '../data.js'
import { BOARD, BW, BD, clamp, lerp, smooth, rng } from './geo.js'
import { TJ } from './land.js'

const TEX_W = 2400, TEX_H = Math.round(TEX_W * BD / BW)
const PX = TEX_W / BW // pixels per unit

const hex = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255]
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]

// ---------- ground texture ----------
function paintGround(L, extras) {
  const cv = document.createElement('canvas')
  cv.width = TEX_W; cv.height = TEX_H
  const g = cv.getContext('2d')
  // 1. base colours from height, coast and noise at quarter resolution
  const lw = TEX_W / 4, lh = Math.round(TEX_H / 4), low = document.createElement('canvas')
  low.width = lw; low.height = lh
  const lg = low.getContext('2d'), img = lg.createImageData(lw, lh), D = img.data
  const meadowA = hex(0x9ebe69), meadowB = hex(0x86aa55), meadowC = hex(0xb3c97a), sand = hex(0xe3d5a3), mud = hex(0x8f8a5c)
  const shallow = hex(0xbfc79a), mid = hex(0x3e8d8c), deep = hex(0x1d5268), forestFloor = hex(0x5f7f45)
  for (let j = 0; j < lh; j++) for (let i = 0; i < lw; i++) {
    const x = BOARD.x0 + (i + .5) / lw * BW, z = BOARD.z0 + (j + .5) / lh * BD
    const sd = L.sdf(x, z), rd = L.riverD(x, z)
    let c
    if (sd < 0) {
      const h = L.base(x, z)
      c = h > -1.2 ? mix(sand, shallow, smooth(.7, -1.2, h)) : h > -5 ? mix(shallow, mid, smooth(-1.2, -5, h)) : mix(mid, deep, smooth(-5, -10, h))
    } else {
      const n1 = L.noise(x * .012, z * .012), n2 = L.noise(x * .05 + 40, z * .05)
      c = mix(meadowA, meadowB, clamp(n1 + .5, 0, 1))
      c = mix(c, meadowC, clamp(n2 * 1.4, 0, .5))
      const h = L.base(x, z)
      c = mix(c, forestFloor, smooth(9, 16, h) * .35)
      c = mix(c, sand, 1 - smooth(1.5, 6, sd))
    }
    if (rd < 11) c = mix(c, mud, (1 - smooth(4, 11, rd)) * .8)
    const k = (j * lw + i) * 4
    D[k] = c[0]; D[k + 1] = c[1]; D[k + 2] = c[2]; D[k + 3] = 255
  }
  lg.putImageData(img, 0, 0)
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.drawImage(low, 0, 0, TEX_W, TEX_H)
  g.save()
  g.scale(PX, PX)
  g.translate(-BOARD.x0, -BOARD.z0)
  const poly = (P, close = true) => { g.beginPath(); P.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); if (close) g.closePath() }

  // 2. forest floor under tree clusters
  for (const [x, z, rad] of extras.clusters) {
    const gr = g.createRadialGradient(x, z, 0, x, z, rad * 1.25)
    gr.addColorStop(0, 'rgba(62,92,48,.55)'); gr.addColorStop(1, 'rgba(62,92,48,0)')
    g.fillStyle = gr; g.beginPath(); g.arc(x, z, rad * 1.25, 0, 7); g.fill()
  }
  // 3. farmland (from the real map), then the fields on it
  g.fillStyle = 'rgba(196,200,112,.42)'
  g.beginPath()
  for (const R of FARM) { for (let i = 0; i < R.length; i += 2) i ? g.lineTo(R[i], R[i + 1]) : g.moveTo(R[i], R[i + 1]); g.closePath() }
  g.fill('evenodd')
  const crop = { hay: ['#b9cf6c', '#a9c463'], wheat: ['#e0c46d', '#d4b65c'], barley: ['#d6c983', '#cbbd72'], rape: ['#e8d84a', '#d9c93d'], stubble: ['#cdb98a', '#bca777'], oats: ['#c8d07c', '#bac36d'] }
  const rnd = rng(5)
  for (const f of L.fields) {
    const [c1, c2] = crop[f.crop]
    g.save(); g.translate(f.x, f.z); g.rotate(f.a)
    g.fillStyle = 'rgba(70,90,40,.35)'; g.fillRect(-f.w / 2 - 1.2, -f.d / 2 - 1.2, f.w + 2.4, f.d + 2.4)
    g.fillStyle = c1; g.fillRect(-f.w / 2, -f.d / 2, f.w, f.d)
    if (f.rows) {
      g.fillStyle = c2
      const vertical = rnd() < .5, n = vertical ? f.w : f.d
      for (let t = -n / 2 + .6; t < n / 2; t += 2.2) vertical ? g.fillRect(t, -f.d / 2, 1, f.d) : g.fillRect(-f.w / 2, t, f.w, 1)
    } else {
      for (let k = 0; k < 30; k++) { g.fillStyle = rnd() < .5 ? c2 : 'rgba(255,255,230,.18)'; g.fillRect(rnd.range(-f.w / 2, f.w / 2 - 4), rnd.range(-f.d / 2, f.d / 2 - 3), rnd.range(2, 6), rnd.range(1, 3)) }
    }
    g.restore()
  }
  // 4. towns: paved ground, plots
  g.fillStyle = 'rgba(206,199,180,.92)'; poly(BORGA); g.fill()
  g.fillStyle = 'rgba(196,200,193,.95)'; poly(REF); g.fill()
  const bx = BORGA.map(p => p[0]), bz = BORGA.map(p => p[1])
  for (let k = 0; k < 220; k++) {
    const x = rnd.range(Math.min(...bx), Math.max(...bx)), z = rnd.range(Math.min(...bz), Math.max(...bz))
    if (!L.builtUp(x, z)) continue
    g.fillStyle = rnd() < .5 ? 'rgba(150,170,110,.55)' : 'rgba(180,172,150,.5)'
    g.fillRect(x, z, rnd.range(4, 9), rnd.range(3, 7))
  }
  // Tjusterby village green and yards
  g.fillStyle = 'rgba(170,196,110,.6)'; g.beginPath(); g.ellipse(TJ[0] + 4, TJ[1], 46, 30, 0, 0, 7); g.fill()
  // 5. gravel shoulders under roads and railway
  g.lineCap = 'round'; g.lineJoin = 'round'
  for (const r of L.roads) {
    g.strokeStyle = 'rgba(120,112,88,.55)'; g.lineWidth = r.w + 3; poly(r.line, false); g.stroke()
  }
  g.strokeStyle = 'rgba(130,120,100,.5)'; g.lineWidth = 9; poly(L.railLine, false); g.stroke()
  // 6. surf on the shore (shows through the water)
  g.restore()
  // 7. grain
  const grain = document.createElement('canvas'); grain.width = grain.height = 128
  const gg = grain.getContext('2d'), gi = gg.createImageData(128, 128)
  for (let k = 0; k < gi.data.length; k += 4) { const v = 128 + (rnd() - .5) * 60; gi.data[k] = gi.data[k + 1] = gi.data[k + 2] = v; gi.data[k + 3] = 40 }
  gg.putImageData(gi, 0, 0)
  g.globalCompositeOperation = 'overlay'
  g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, TEX_W, TEX_H)
  g.globalCompositeOperation = 'source-over'
  return cv
}

// ---------- terrain mesh ----------
function terrainGeometry(L, step) {
  const nx = Math.round(BW / step) + 1, nz = Math.round(BD / step) + 1
  const pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2)
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = BOARD.x0 + i / (nx - 1) * BW, z = BOARD.z0 + j / (nz - 1) * BD, k = j * nx + i
    pos[k * 3] = x; pos[k * 3 + 1] = L.height(x, z); pos[k * 3 + 2] = z
    uv[k * 2] = i / (nx - 1); uv[k * 2 + 1] = 1 - j / (nz - 1)
  }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6)
  let t = 0
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1
    idx[t++] = a; idx[t++] = c; idx[t++] = b; idx[t++] = b; idx[t++] = c; idx[t++] = d
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geo.setIndex(new THREE.BufferAttribute(idx, 1))
  geo.computeVertexNormals()
  return geo
}

function waterNormals() {
  const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n
  const g = cv.getContext('2d'), img = g.createImageData(n, n), r = rng(3)
  // sum of a few tileable waves -> height -> normals
  const waves = Array.from({ length: 14 }, () => ({ kx: r.int(-6, 6), ky: r.int(-6, 6), p: r() * 7, a: r.range(.3, 1) })).filter(w => w.kx || w.ky)
  const H = new Float32Array(n * n)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let h = 0
    for (const w of waves) h += Math.sin((w.kx * x + w.ky * y) / n * Math.PI * 2 + w.p) * w.a / Math.hypot(w.kx, w.ky)
    H[y * n + x] = h
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n], dy = H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x]
    const l = Math.hypot(dx * 6, dy * 6, 1), k = (y * n + x) * 4
    img.data[k] = (-dx * 6 / l * .5 + .5) * 255; img.data[k + 1] = (-dy * 6 / l * .5 + .5) * 255; img.data[k + 2] = (1 / l * .5 + .5) * 255; img.data[k + 3] = 255
  }
  g.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(cv)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

function woodTexture() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 64
  const g = cv.getContext('2d'), r = rng(9)
  g.fillStyle = '#5a3820'; g.fillRect(0, 0, 1024, 64)
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(${r() < .5 ? '30,16,6' : '120,80,45'},${r.range(.15, .4)})`
    g.lineWidth = r.range(.5, 2.5)
    const y = r.range(0, 64)
    g.beginPath(); g.moveTo(0, y)
    for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + Math.sin(x * .01 + i) * r.range(1, 4))
    g.stroke()
  }
  const t = new THREE.CanvasTexture(cv)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function plaqueTexture() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128
  const g = cv.getContext('2d')
  const gr = g.createLinearGradient(0, 0, 0, 128)
  gr.addColorStop(0, '#e9cd7a'); gr.addColorStop(.5, '#c59a3f'); gr.addColorStop(1, '#9c7428')
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 128)
  g.strokeStyle = '#6f5016'; g.lineWidth = 6; g.strokeRect(8, 8, 1008, 112)
  g.fillStyle = '#3d2a08'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = '400 52px "Alfa Slab One", Georgia, serif'
  g.fillText('TJUSTERBY · BORGÅ · SKÖLDVIK', 512, 48)
  g.font = '500 24px Rubik, sans-serif'
  g.fillText('Modell i skala 1:35 000 · Höjder överdrivna för dramatikens skull', 512, 86)
  g.font = '500 15px Rubik, sans-serif'
  g.fillText('Kartdata © OpenStreetMap-bidragsgivare', 512, 110)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

export function buildTerrain(L, scene, extras, quality) {
  const groundCanvas = paintGround(L, extras)
  const groundTex = new THREE.CanvasTexture(groundCanvas)
  groundTex.colorSpace = THREE.SRGBColorSpace
  groundTex.anisotropy = 8
  const terrain = new THREE.Mesh(terrainGeometry(L, quality.low ? 4 : 2.5), new THREE.MeshStandardMaterial({ map: groundTex, roughness: .96, metalness: 0 }))
  terrain.receiveShadow = true
  terrain.name = 'terrain'
  scene.add(terrain)

  // water: one sheet at y = 0, land pokes through it
  const wn = waterNormals()
  wn.repeat.set(14, 11)
  const water = new THREE.Mesh(new THREE.PlaneGeometry(BW, BD), new THREE.MeshStandardMaterial({
    color: 0x2c86a0, roughness: .1, metalness: .05, transparent: true, opacity: .78,
    normalMap: wn, normalScale: new THREE.Vector2(.35, .35), envMapIntensity: 1.2,
  }))
  water.rotation.x = -Math.PI / 2
  water.position.set(BOARD.x0 + BW / 2, 0, BOARD.z0 + BD / 2)
  water.receiveShadow = true
  water.renderOrder = 1
  scene.add(water)

  // board sides: layered soil, and see-through resin where the sea meets the edge
  const BOT = -24
  const soil = [], soilCol = [], wat = []
  // layer boundaries below the surface height h: grass lip, topsoil, then strata
  const layerY = [h => h, h => h - .9, h => h - 1.1, h => Math.min(h - 3, -5), h => Math.min(h - 4, -10), h => Math.min(h - 5, -16), () => BOT]
  const layerC = [0x6f9a48, 0x6f9a48, 0x5c4630, 0x4a3726, 0x6b5640, 0x58452f, 0x3b2c1f].map(c => new THREE.Color(c))
  const edge = []
  const S = 2.5
  for (let x = BOARD.x0; x < BOARD.x1; x += S) edge.push([x, BOARD.z1])
  for (let z = BOARD.z1; z > BOARD.z0; z -= S) edge.push([BOARD.x1, z])
  for (let x = BOARD.x1; x > BOARD.x0; x -= S) edge.push([x, BOARD.z0])
  for (let z = BOARD.z0; z <= BOARD.z1; z += S) edge.push([BOARD.x0, z])
  for (let i = 0; i < edge.length - 1; i++) {
    const [ax, az] = edge[i], [bx, bz] = edge[i + 1]
    const ha = L.height(ax, az), hb = L.height(bx, bz)
    for (let k = 0; k < layerY.length - 1; k++) {
      const ta = layerY[k](ha), tb = layerY[k](hb), ba = layerY[k + 1](ha), bb = layerY[k + 1](hb)
      soil.push(ax, ta, az, ax, ba, az, bx, tb, bz, bx, tb, bz, ax, ba, az, bx, bb, bz)
      const c0 = layerC[k], c1 = layerC[k + 1]
      const wetA = ha < 0 && k < 2 ? .72 : 1, wetB = hb < 0 && k < 2 ? .72 : 1
      soilCol.push(c0.r * wetA, c0.g * wetA, c0.b * wetA, c1.r, c1.g, c1.b, c0.r * wetB, c0.g * wetB, c0.b * wetB,
        c0.r * wetB, c0.g * wetB, c0.b * wetB, c1.r, c1.g, c1.b, c1.r, c1.g, c1.b)
    }
    if (ha < 0 || hb < 0) {
      const wa = Math.min(ha, 0), wb = Math.min(hb, 0)
      wat.push(ax, 0, az, ax, wa, az, bx, 0, bz, bx, 0, bz, ax, wa, az, bx, wb, bz)
    }
  }
  const sg = new THREE.BufferGeometry()
  sg.setAttribute('position', new THREE.Float32BufferAttribute(soil, 3))
  sg.setAttribute('color', new THREE.Float32BufferAttribute(soilCol, 3))
  sg.computeVertexNormals()
  const sides = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }))
  sides.receiveShadow = true
  scene.add(sides)
  const wg = new THREE.BufferGeometry()
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wat, 3))
  wg.computeVertexNormals()
  const resin = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: 0x2f8fae, transparent: true, opacity: .55, roughness: .05, side: THREE.DoubleSide, depthWrite: false }))
  resin.renderOrder = 2
  scene.add(resin)

  // wooden plinth and brass plaque
  const wood = woodTexture()
  const woodMat = new THREE.MeshStandardMaterial({ map: wood, roughness: .55, metalness: 0, color: 0xd8b8a0 })
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(BW + 22, 12, BD + 22), woodMat)
  plinth.position.set(BOARD.x0 + BW / 2, BOT - 6 + .01, BOARD.z0 + BD / 2)
  plinth.receiveShadow = plinth.castShadow = true
  scene.add(plinth)
  const lip = new THREE.Mesh(new THREE.BoxGeometry(BW + 30, 3, BD + 30), woodMat)
  lip.position.set(plinth.position.x, BOT - 12 - 1.5, plinth.position.z)
  lip.receiveShadow = lip.castShadow = true
  scene.add(lip)
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(170, 21), new THREE.MeshStandardMaterial({ map: plaqueTexture(), metalness: .75, roughness: .32 }))
  plaque.position.set(BOARD.x0 + BW / 2, BOT - 6, BOARD.z1 + 11.2)
  scene.add(plaque)

  // the table it all stands on
  const table = new THREE.Mesh(new THREE.CircleGeometry(4200, 64), new THREE.MeshStandardMaterial({ color: 0x173d2f, roughness: 1 }))
  table.rotation.x = -Math.PI / 2
  table.position.set(BOARD.x0 + BW / 2, BOT - 15, BOARD.z0 + BD / 2)
  table.receiveShadow = true
  scene.add(table)

  return {
    terrain, water,
    update(t) { wn.offset.set(t * .006, t * .0035) },
  }
}
