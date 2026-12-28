// Tileable close-up surfaces for Bensa's sets. Build the colour and relief once, in the film renderer only.
import * as T from 'three'
import { random } from '../arkivet-lib/print.js'

const maps = new Map(), materials = new Map()
const size = 2048
function sheet(n) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = n
  return canvas.getContext('2d')
}

// Interpolate periodic noise at several scales, from large damp patches down to individual grains.
function grain(c, rnd, contrast) {
  c.globalCompositeOperation = 'overlay'
  for (const n of [8, 32, 128, 512, size]) {
    const field = sheet(n + 2), pixels = field.createImageData(n + 2, n + 2)
    const stride = 4 * (n + 2), data = pixels.data
    for (let y = 1; y <= n; y++) {
      const row = y * stride
      for (let i = row + 4; i < row + stride - 4; i += 4) {
        data[i] = data[i + 1] = data[i + 2] = rnd() * 255
        data[i + 3] = 255
      }
      data.copyWithin(row, row + stride - 8, row + stride - 4)
      data.copyWithin(row + stride - 4, row + 4, row + 8)
    }
    data.copyWithin(0, n * stride, (n + 1) * stride)
    data.copyWithin((n + 1) * stride, stride, 2 * stride)
    field.putImageData(pixels, 0, 0)
    c.globalAlpha = contrast * (n === size ? .24 : .18)
    const scale = size / n
    c.drawImage(field.canvas, -scale, -scale, size + scale * 2, size + scale * 2)
  }
  c.globalAlpha = 1
  c.globalCompositeOperation = 'source-over'
}

function tile(kind) {
  if (maps.has(kind)) return maps.get(kind)
  const c = sheet(size), rnd = random(864)
  const wood = kind === 'wood'
  c.fillStyle = { wood: '#966340', brick: '#a18c77', rust: '#91492a', moss: '#556432',
    stone: '#8b857c', concrete: '#aaa598', iron: '#68737a', linen: '#b83430' }[kind]
  c.fillRect(0, 0, size, size)
  if (kind === 'brick') {
    for (let row = 0; row < 24; row++) for (let col = 0; col <= 8; col++) {
      const x = col * 256 - (row % 2) * 128, y = row * size / 24
      c.fillStyle = '#724234'
      c.fillRect(x, y, 250, 80)
      c.fillStyle = ['#9b4534', '#994638', '#b25c3d', '#a6533e'][(rnd() * 4) | 0]
      c.beginPath()
      c.roundRect(x, y + 3, 248, 77, 5)
      c.fill()
      c.fillStyle = '#ffcb9840'
      c.fillRect(x + 4, y + 4, 240, 2)
    }
  } else if (wood) {
    for (let i = 0; i < 1450; i++) {
      const x = rnd() * size, y = rnd() * size, len = 75 + rnd() * 1100
      c.strokeStyle = i % 3 ? '#31170455' : '#f7cb8755'
      c.lineWidth = .4 + rnd() * 3
      for (const dx of [0, -size]) {
        c.beginPath()
        c.moveTo(x + dx, y)
        c.bezierCurveTo(x + dx + len * .3, y + 16, x + dx + len * .6, y - 9, x + dx + len, y + 4)
        c.stroke()
      }
    }
    for (let i = 0; i < 16; i++) {
      const x = rnd() * 1700 + 170, y = rnd() * 1880 + 84
      c.strokeStyle = '#34140060'
      for (let j = 1; j < 11; j++) {
        c.beginPath()
        c.ellipse(x, y, j * 12, 4 + j * 2.4, .024, 0, Math.PI * 2)
        c.stroke()
      }
    }
  } else if (kind === 'linen') {
    for (let i = 0; i < size; i += 6) {
      c.fillStyle = '#56142155'
      c.fillRect(i, 0, 2, size)
      c.fillStyle = '#ffe8b33d'
      c.fillRect(0, i, size, 2)
    }
  }
  const coarse = kind === 'rust' || kind === 'moss'
  const palette = kind === 'moss' ? ['#392818', '#94a646', '#203214'] : ['#231912', '#db853b', '#55341b']
  if (coarse) {
    for (let i = 0; i < 950; i++) {
      const x = rnd() * size, y = rnd() * size, r = rnd() ** 2 * 95 + 6
      c.fillStyle = palette[i % 3] + '64'
      for (let j = 0; j < 56; j++) {
        const a = rnd() * 6.28, d = rnd() * r
        c.beginPath()
        c.arc((x + d * Math.cos(a) + size) % size, (y + d * Math.sin(a) + size) % size, 1 + rnd() * r * .19, 0, 6.29)
        c.fill()
      }
    }
  }
  for (let i = 0; i < 36000; i++) {
    const x = rnd() * size, y = rnd() * size, r = .6 + rnd() ** 5 * (coarse ? 8 : 4)
    c.fillStyle = i % 2 ? '#0e0a0455' : '#ffebc34a'
    c.fillRect(x, y, wood ? r * 5 : r, r * .7)
  }
  grain(c, rnd, kind === 'iron' ? .26 : 1)
  const map = new T.CanvasTexture(c.canvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  map.colorSpace = T.SRGBColorSpace
  maps.set(kind, map)
  return map
}

export function finish(kind, color = 0xffffff) {
  const key = kind + color
  if (!materials.has(key)) {
    const map = tile(kind), metal = kind === 'iron'
    materials.set(key, new T.MeshStandardMaterial({ color, map, bumpMap: map, bumpScale: metal ? .001 : .004,
      roughness: metal ? .46 : .89, metalness: metal ? .52 : .04 }))
  }
  return materials.get(key)
}

// Scale UVs by metres on each face so the grain keeps its size across walls, beams and steps.
export function slab(g, kind, x, y, z, w, h, d, span = 2, tint) {
  const geo = new T.BoxGeometry(w, h, d)
  const { position: p, normal: n, uv } = geo.attributes
  for (let i = 0; i < p.count; i++) {
    const u = n.getX(i) ? z + p.getZ(i) : x + p.getX(i)
    const v = n.getY(i) ? z + p.getZ(i) : y + p.getY(i)
    uv.setXY(i, u / span, v / span)
  }
  const mesh = new T.Mesh(geo, finish(kind, tint))
  mesh.position.set(x, y, z)
  g.add(mesh)
  return mesh
}
