// The realistic-scale map's ground (issue #89). Far from the camera the whole board is one coarse mesh with the
// import's overview picture on it; near the camera each 1 km tile has its own mesh, cut down to the sea bed along the
// real shoreline, with a ground texture painted from the tile's areas, and a sheet of water where it has sea.
import * as THREE from 'three'
import { TILE } from '../map/frame.js'
import { GROUND, AREA_STYLE, RIVER } from '../map/style.js'
import { shoreOf, tileGround } from '../map/ground.js'
import { rng } from '../world/geo.js'

const css = c => `rgb(${c[0]},${c[1]},${c[2]})`
const SKIRT = 12 // a tile's edge hangs down this far, so no gap shows against the coarse ground beside it

function waterNormals() {
  const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n
  const g = cv.getContext('2d'), img = g.createImageData(n, n), r = rng(3)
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

// a tile's ground texture: its areas in the map's colours (src/map/style.js), `px` pixels to the kilometre
function paintTile(t, px) {
  const cv = document.createElement('canvas'); cv.width = cv.height = px
  const g = cv.getContext('2d'), s = px / TILE
  g.fillStyle = css(GROUND); g.fillRect(0, 0, px, px)
  g.setTransform(s, 0, 0, s, -t.ix * TILE * s, -t.iz * TILE * s)
  for (const [kind, c] of AREA_STYLE) {
    const polys = t.areas[kind]
    if (!polys) continue
    g.fillStyle = css(c)
    for (const rings of polys) {
      g.beginPath()
      for (const R of rings) { R.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); g.closePath() }
      g.fill('evenodd')
    }
  }
  g.strokeStyle = css(RIVER); g.lineCap = g.lineJoin = 'round'
  for (const l of t.lines.river || []) { g.lineWidth = Math.max(l.width, 2 / s); g.beginPath(); l.pts.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); g.stroke() }
  return cv
}

// a tile's mesh: (q + 1)^2 points `y` (tileGround), kept inside the board, and a skirt round its edge
function tileGeometry(ix, iz, y, q, rect) {
  const n = q + 1, s = TILE / q, pos = [], uv = [], idx = []
  const X = i => Math.max(rect.x0, Math.min(rect.x1, ix * TILE + i * s)), Z = j => Math.max(rect.z0, Math.min(rect.z1, iz * TILE + j * s))
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { pos.push(X(i), y[j * n + i], Z(j)); uv.push((X(i) - ix * TILE) / TILE, 1 - (Z(j) - iz * TILE) / TILE) }
  for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) { const a = j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1) }
  // the skirt: each edge point again, lower
  const edge = []
  for (let i = 0; i < q; i++) edge.push(i)
  for (let j = 0; j < q; j++) edge.push(j * n + q)
  for (let i = q; i > 0; i--) edge.push(q * n + i)
  for (let j = q; j > 0; j--) edge.push(j * n)
  const base = pos.length / 3
  for (const e of edge) { pos.push(pos[e * 3], pos[e * 3 + 1] - SKIRT, pos[e * 3 + 2]); uv.push(uv[e * 2], uv[e * 2 + 1]) }
  for (let k = 0; k < edge.length; k++) { const a = edge[k], b = edge[(k + 1) % edge.length], c = base + k, d = base + (k + 1) % edge.length; idx.push(a, b, c, b, d, c) }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  // (the skirt must not bend the edge's shading: give its points the normals of the points above them)
  const nor = geo.attributes.normal
  edge.forEach((e, k) => nor.setXYZ(base + k, nor.getX(e), nor.getY(e), nor.getZ(e)))
  return geo
}

export async function buildGround(scene, map, { low = false, url }) {
  const { meta, heights } = map, R = meta.rect
  // ---------- the whole board, coarse ----------
  const every = 4, nx = Math.floor((heights.w - 1) / every) + 1, nz = Math.floor((heights.d - 1) / every) + 1, st = heights.step * every
  const pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), idx = []
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = Math.min(R.x1, R.x0 + i * st), z = Math.min(R.z1, R.z0 + j * st), k = j * nx + i
    pos[k * 3] = x; pos[k * 3 + 1] = heights.at(x, z); pos[k * 3 + 2] = z
    uv[k * 2] = (x - meta.overview.x0) / (meta.overview.w * meta.overview.m); uv[k * 2 + 1] = 1 - (z - meta.overview.z0) / (meta.overview.h * meta.overview.m)
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; idx.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1) }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const picture = await new THREE.TextureLoader().loadAsync(url(meta.overview.file))
  picture.colorSpace = THREE.SRGBColorSpace
  picture.anisotropy = 8
  // which tiles have their own ground on show: the coarse ground is not drawn there
  const gx = map.range.ix1 - map.range.ix0 + 1, gz = map.range.iz1 - map.range.iz0 + 1, shown = new Uint8Array(gx * gz)
  const shownTex = new THREE.DataTexture(shown, gx, gz, THREE.RedFormat, THREE.UnsignedByteType)
  shownTex.unpackAlignment = 1; shownTex.needsUpdate = true
  const mat = new THREE.MeshStandardMaterial({ map: picture, roughness: .96, metalness: 0 })
  mat.customProgramCacheKey = () => 'overview1'
  mat.onBeforeCompile = sh => {
    sh.uniforms.uShown = { value: shownTex }
    sh.uniforms.uGrid = { value: new THREE.Vector4(map.range.ix0 * TILE, map.range.iz0 * TILE, 1 / (gx * TILE), 1 / (gz * TILE)) }
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOvW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvOvW = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOvW;\nuniform sampler2D uShown;\nuniform vec4 uGrid;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (texture2D(uShown, (vOvW.xz - uGrid.xy) * uGrid.zw).r > .5) discard;')
  }
  const overview = new THREE.Mesh(geo, mat)
  overview.name = 'overview'
  overview.receiveShadow = true
  scene.add(overview)
  const setShown = (ix, iz, on) => { shown[(iz - map.range.iz0) * gx + ix - map.range.ix0] = on ? 255 : 0; shownTex.needsUpdate = true }

  // ---------- the tiles ----------
  const wn = waterNormals()
  wn.repeat.set(TILE / 90, TILE / 90)
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x2a6f8f, roughness: .12, metalness: .05, transparent: true, opacity: .8, normalMap: wn, normalScale: new THREE.Vector2(.25, .25) })
  waterMat.userData.noSnow = true; waterMat.userData.shared = true
  const waterGeo = new THREE.PlaneGeometry(TILE, TILE).rotateX(-Math.PI / 2)
  waterGeo.userData.shared = true
  const px = low ? 256 : 512, q = low ? 32 : 64
  const layer = {
    // ctx: { ix, iz, data, group }; adds the tile's ground to its group, and leaves the ground's own numbers on ctx
    build(ctx) {
      const { ix, iz, data } = ctx
      const shore = shoreOf(ix, iz, map.get, map.allSea, R), y = tileGround(ix, iz, heights, shore, q)
      ctx.shore = shore
      // the ground as drawn: straight between the mesh's points
      const n = q + 1, s = TILE / q
      ctx.groundAt = (x, z) => {
        const fx = Math.max(0, Math.min(q - 1e-4, (x - ix * TILE) / s)), fz = Math.max(0, Math.min(q - 1e-4, (z - iz * TILE) / s))
        const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * n + i
        return (y[k] * (1 - u) + y[k + 1] * u) * (1 - v) + (y[k + n] * (1 - u) + y[k + n + 1] * u) * v
      }
      const tex = new THREE.CanvasTexture(paintTile(data, px))
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = 8
      const mesh = new THREE.Mesh(tileGeometry(ix, iz, y, q, R), new THREE.MeshStandardMaterial({ map: tex, roughness: .96, metalness: 0 }))
      mesh.receiveShadow = true
      mesh.name = 'ground'
      ctx.group.add(mesh)
      let wet = false
      for (let i = 0; i < y.length && !wet; i++) wet = y[i] < 0
      if (wet) {
        const w = new THREE.Mesh(waterGeo, waterMat)
        w.position.set((ix + .5) * TILE, 0, (iz + .5) * TILE)
        w.renderOrder = 1; w.receiveShadow = true; w.name = 'water'
        ctx.group.add(w)
      }
      setShown(ix, iz, true)
    },
    dispose(ctx) { setShown(ctx.ix, ctx.iz, false) },
  }
  return { overview, layer, waterMat, update(t) { wn.offset.set(t * .006, t * .0035) } }
}
