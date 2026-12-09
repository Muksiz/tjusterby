// Terrain mesh, painted ground texture, water, the diorama board (its frame is in frame.js) and the table.
import * as THREE from 'three'
import { BOARD, BW, BD, clamp, lerp, smooth, rng } from './geo.js'
import { buildFrame } from './frame.js'

const TEX_W = 2400, TEX_H = Math.round(TEX_W * BD / BW)
const PX = TEX_W / BW // pixels per unit

const hex = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255]
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]

// ---------- ground texture ----------
function paintGround(L, extras) {
  const M = L.map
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
  for (const R of M.FARM) { for (let i = 0; i < R.length; i += 2) i ? g.lineTo(R[i], R[i + 1]) : g.moveTo(R[i], R[i + 1]); g.closePath() }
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
  for (const [P, fill] of M.paved) { g.fillStyle = fill; poly(P); g.fill() }
  const bx = M.plots.map(p => p[0]), bz = M.plots.map(p => p[1])
  for (let k = 0; k < 220; k++) {
    const x = rnd.range(Math.min(...bx), Math.max(...bx)), z = rnd.range(Math.min(...bz), Math.max(...bz))
    if (!L.builtUp(x, z)) continue
    g.fillStyle = rnd() < .5 ? 'rgba(150,170,110,.55)' : 'rgba(180,172,150,.5)'
    g.fillRect(x, z, rnd.range(4, 9), rnd.range(3, 7))
  }
  // village greens and yards
  for (const [x, z, rx, rz] of M.greens) { g.fillStyle = 'rgba(170,196,110,.6)'; g.beginPath(); g.ellipse(x, z, rx, rz, 0, 0, 7); g.fill() }
  // 5. gravel shoulders under roads (Östbanan brings its own ballast when it is built)
  g.lineCap = 'round'; g.lineJoin = 'round'
  for (const r of L.roads) {
    // (Biltema's road is only there once Biltema is built: no shoulder before)
    if (r.id === 'r13') continue
    g.strokeStyle = 'rgba(120,112,88,.55)'; g.lineWidth = r.w + 3; poly(r.line, false); g.stroke()
  }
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
// the height of the terrain mesh (terrainGeometry: each cell split from (i + 1, j) to (i, j + 1)) at (x, z)
function groundY(pos, nx, nz) {
  return (x, z) => {
    const fx = clamp((x - BOARD.x0) / BW * (nx - 1), 0, nx - 1.001), fz = clamp((z - BOARD.z0) / BD * (nz - 1), 0, nz - 1.001)
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, y = (a, b) => pos[((j + b) * nx + i + a) * 3 + 1]
    return u + v <= 1 ? y(0, 0) + u * (y(1, 0) - y(0, 0)) + v * (y(0, 1) - y(0, 0)) : y(1, 1) + (1 - u) * (y(0, 1) - y(1, 1)) + (1 - v) * (y(1, 0) - y(1, 1))
  }
}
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

// ---------- water ----------
// Shared by both boards: the clock that moves the ripples and foam, and the sky colour the water reflects at low
// angles (index.js sets both every frame)
export const waterTime = { value: 0 }
export const waterSky = { value: new THREE.Color(0xcfe6ff) }
const DEPTH_MAX = 12
// The depth under the water sheet, from the terrain mesh's own heights (one texel per vertex, so the shore it gives
// matches the mesh's), 0…DEPTH_MAX units in one byte. refresh(x0, z0, x1, z1) re-reads a part of it after the ground
// moves (Hammars sinking).
function depthMap(geo, nx, nz) {
  const data = new Uint8Array(nx * nz), pos = geo.attributes.position
  const tex = new THREE.DataTexture(data, nx, nz, THREE.RedFormat, THREE.UnsignedByteType)
  tex.magFilter = tex.minFilter = THREE.LinearFilter
  tex.unpackAlignment = 1 // one byte a texel: rows are not padded to 4
  const refresh = (x0 = -Infinity, z0 = -Infinity, x1 = Infinity, z1 = Infinity) => {
    const i0 = Math.max(0, Math.floor((x0 - BOARD.x0) / BW * (nx - 1))), i1 = Math.min(nx - 1, Math.ceil((x1 - BOARD.x0) / BW * (nx - 1)))
    const j0 = Math.max(0, Math.floor((z0 - BOARD.z0) / BD * (nz - 1))), j1 = Math.min(nz - 1, Math.ceil((z1 - BOARD.z0) / BD * (nz - 1)))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) data[j * nx + i] = clamp(-pos.getY(j * nx + i) / DEPTH_MAX, 0, 1) * 255
    tex.needsUpdate = true
  }
  refresh()
  return { tex, refresh }
}
// The water's shader, on top of MeshStandardMaterial: colour by depth (turquoise shallows, deep blue further out), a
// soft edge where the depth runs out, wide enough that the terrain's triangles don't show along the shore, a band of foam along
// it, two ripple layers sliding across each other, and the sky reflected at low angles (Fresnel). uIce (winter.js)
// fades all of it into the material's own colour: the ice.
function waterShader(mat, depth, nx, nz) {
  const uIce = { value: 0 }
  mat.userData.uIce = uIce
  mat.customProgramCacheKey = () => 'water1'
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uDepth: { value: depth }, uWT: waterTime, uSky: waterSky, uIce })
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWaterW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWaterW = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vWaterW;
uniform sampler2D uDepth;
uniform float uWT, uIce;
uniform vec3 uSky;
float waterD, waterFoam;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec2 g = vec2((vWaterW.x - (${BOARD.x0.toFixed(2)})) / ${BW.toFixed(2)} * ${nx - 1}.0, (vWaterW.z - (${BOARD.z0.toFixed(2)})) / ${BD.toFixed(2)} * ${nz - 1}.0);
  waterD = texture2D(uDepth, (g + .5) / vec2(${nx}.0, ${nz}.0)).r * ${DEPTH_MAX.toFixed(1)};
  vec3 col = mix(vec3(.20, .60, .62), vec3(.12, .44, .57), smoothstep(.1, 1.6, waterD));
  col = mix(col, vec3(.07, .27, .40), smoothstep(2.5, 9.0, waterD));
  col = pow(col, vec3(2.2)); // written as sRGB, the shader works in linear
  // foam: a broken band along the shore that breathes in and out
  float n = texture2D(normalMap, vWaterW.xz * .021 + uWT * vec2(.004, .003)).r;
  float band = smoothstep(1.0, .35, waterD) * smoothstep(.12, .35, waterD);
  waterFoam = band * smoothstep(.5, .75, n + .2 * sin(uWT * 1.4 - waterD * 9.0)) * (1.0 - uIce);
  col = mix(col, vec3(.95, .97, .96), waterFoam * .7);
  diffuseColor.rgb = mix(col, diffuseColor.rgb, uIce);
  float a = opacity * mix(.9, 1.0, smoothstep(.3, 3.0, waterD)) * smoothstep(.1, .9, waterD);
  diffuseColor.a = mix(max(a, waterFoam * .7), opacity * smoothstep(.0, .15, waterD), uIce);
}`)
      .replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;',
        `vec3 mapN = normalize(texture2D( normalMap, vNormalMapUv + uWT * vec2(.011, .006) ).xyz * 2.0 - 1.0
      + texture2D( normalMap, vNormalMapUv * 1.63 + uWT * vec2(-.008, .012) ).xyz * 2.0 - 1.0);`)
      .replace('#include <opaque_fragment>', `{
  float fr = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 5.0) * (1.0 - uIce) * smoothstep(.1, .9, waterD);
  outgoingLight = mix(outgoingLight, uSky, fr * .35);
  diffuseColor.a = mix(diffuseColor.a, 1.0, fr * .4);
}
#include <opaque_fragment>`)
  }
}

export function buildTerrain(L, scene, extras, quality) {
  const groundCanvas = paintGround(L, extras)
  const groundTex = new THREE.CanvasTexture(groundCanvas)
  groundTex.colorSpace = THREE.SRGBColorSpace
  groundTex.anisotropy = 8
  const step = quality.low ? 4 : 2.5, nx = Math.round(BW / step) + 1, nz = Math.round(BD / step) + 1
  const terrain = new THREE.Mesh(terrainGeometry(L, step), new THREE.MeshStandardMaterial({ map: groundTex, roughness: .96, metalness: 0 }))
  terrain.receiveShadow = true
  terrain.name = 'terrain'
  scene.add(terrain)
  // the ground as drawn: straight between the mesh's points, `step` apart (which L.height is not, between them), for
  // what must lie on it without the ground showing through (sites.js drape)
  L.groundY = groundY(terrain.geometry.attributes.position.array, nx, nz)

  // water: one sheet at y = 0, land pokes through it (waterShader does the rest)
  const wn = waterNormals()
  wn.repeat.set(14, 11)
  const depth = depthMap(terrain.geometry, nx, nz)
  terrain.userData.refreshDepth = depth.refresh
  const water = new THREE.Mesh(new THREE.PlaneGeometry(BW, BD), new THREE.MeshStandardMaterial({
    color: 0x2c86a0, roughness: .1, metalness: .05, transparent: true, opacity: .87,
    normalMap: wn, normalScale: new THREE.Vector2(.3, .3), envMapIntensity: 1.2,
  }))
  waterShader(water.material, depth.tex, nx, nz)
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

  // the wooden frame, its inlay and the brass plaque (frame.js)
  buildFrame(scene, BOT, L.map.plaque)

  // the table it all stands on
  const table = new THREE.Mesh(new THREE.CircleGeometry(4200, 64), new THREE.MeshStandardMaterial({ color: 0x173d2f, roughness: 1 }))
  table.rotation.x = -Math.PI / 2
  table.position.set(BOARD.x0 + BW / 2, BOT - 15, BOARD.z0 + BD / 2)
  table.receiveShadow = true
  scene.add(table)

  return {
    terrain, water, groundCanvas, groundTex, texScale: PX, table, top: BOT, tableY: BOT - 15,
    update(t) { wn.offset.set(t * .006, t * .0035) },
  }
}
