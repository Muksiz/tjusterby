// The tabletop's models: a die's faces, play money, the spare houses, and the brass compass with its card, bezel
// and frosted glass. Where they lie, and the compass's throw, is world/tabletop.js.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rng } from '../world/geo.js'
import { part, merge, box, gable, MAT } from '../world/kit.js'

const canvas = s => { const c = document.createElement('canvas'); c.width = c.height = s; return c }
const tex = (cv, aniso = 8) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t }

// ---------- dice ----------
const PIPS = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]] }
function dieFace(n) {
  const S = 256, cv = canvas(S), g = cv.getContext('2d')
  const bg = g.createRadialGradient(S / 2, S / 2, S * .1, S / 2, S / 2, S * .75)
  bg.addColorStop(0, '#f7f3ea'); bg.addColorStop(1, '#e4dccb')
  g.fillStyle = bg; g.fillRect(0, 0, S, S)
  for (const [i, j] of PIPS[n]) {
    const x = S * (.25 + i * .25), y = S * (.25 + j * .25), r = S * (n === 1 ? .13 : .085)
    const pg = g.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r)
    pg.addColorStop(0, n === 1 ? '#7a120e' : '#000'); pg.addColorStop(1, n === 1 ? '#c22a22' : '#3a3530')
    g.fillStyle = pg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
  }
  return new THREE.MeshStandardMaterial({ map: tex(cv), roughness: .28 })
}

// ---------- play money ----------
function note(value, ink, tint) {
  const W = 512, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d'), r = rng(value)
  g.fillStyle = tint; g.fillRect(0, 0, W, H)
  // guilloche: fine interlaced waves
  g.strokeStyle = ink; g.lineWidth = 1
  for (let k = 0; k < 14; k++) {
    g.globalAlpha = .13; g.beginPath()
    for (let x = 0; x <= W; x += 4) { const y = H / 2 + Math.sin(x * .03 + k * .45) * (60 + k * 4) * Math.sin(x * .007 + k); x ? g.lineTo(x, y) : g.moveTo(x, y) }
    g.stroke()
  }
  g.globalAlpha = 1
  g.lineWidth = 6; g.strokeRect(10, 10, W - 20, H - 20); g.lineWidth = 2; g.strokeRect(20, 20, W - 40, H - 40)
  // the oval with a manor house in it
  g.save(); g.translate(W * .62, H * .52); g.scale(1.4, 1)
  g.beginPath(); g.arc(0, 0, 58, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.45)'; g.fill(); g.lineWidth = 2; g.stroke()
  g.restore()
  g.fillStyle = ink
  g.fillRect(W * .62 - 44, H * .52 - 6, 88, 34)
  g.beginPath(); g.moveTo(W * .62 - 52, H * .52 - 6); g.lineTo(W * .62, H * .52 - 38); g.lineTo(W * .62 + 52, H * .52 - 6); g.fill()
  g.fillStyle = tint
  for (let i = 0; i < 5; i++) g.fillRect(W * .62 - 36 + i * 16, H * .52 + 2, 8, 10)
  g.fillRect(W * .62 - 5, H * .52 + 14, 10, 14)
  g.fillStyle = ink; g.textBaseline = 'middle'
  g.font = '800 64px "Alfa Slab One", Georgia, serif'
  g.textAlign = 'left'; g.fillText(value, 34, 66)
  g.textAlign = 'right'; g.fillText(value, W - 34, H - 58)
  g.textAlign = 'left'; g.font = '700 22px Rubik, sans-serif'; g.fillText('TJUSTERBY SPARBANK', 36, 128)
  g.font = '500 15px Rubik, sans-serif'; g.fillText(`${value} EURO · SPELPENGAR`, 36, 154)
  g.fillText('Inget lagligt betalningsmedel', 36, 176)
  g.font = '500 13px Rubik, sans-serif'; g.fillText(`№ ${String(Math.floor(r() * 9e6 + 1e6))}`, 36, H - 40)
  return tex(cv, 4)
}

// ---------- spare houses: small wooden pieces, Falu red with white corners ----------
function houseGeo() {
  return merge([
    part(box(4.4, 2.8, 3), 0x9b2a22),
    ...[[-2.15, -1.45], [2.15, -1.45], [-2.15, 1.45], [2.15, 1.45]].map(([x, z]) => part(box(.3, 2.8, .3), 0xf1ece0, { x, z })),
    part(gable(4.4, 3, 1.8, .25), 0x2f2a28, { y: 2.8 }),
    part(box(.7, 1.3, .1), 0xf1ece0, { y: 0, z: 1.52 }),
  ])
}

// ---------- the compass ----------
// the card: a 32-point rose with a fleur-de-lis for north, a degree scale, a rope ring and the maker's name
function cardTexture(S) {
  const cv = canvas(S), g = cv.getContext('2d'), c = S / 2, R = c * .995, r = rng(1923)
  const ink = '#2a241c', navy = '#1f3554', red = '#9e2f27', gold = '#b8892e', paper = '#f3ead2'
  const P = (a, d) => [c + Math.sin(a) * d * R, c - Math.cos(a) * d * R] // a: clockwise from north; d: share of R
  const circle = (d, w, col = ink) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(c, c, d * R, 0, Math.PI * 2); g.stroke() }
  // aged paper
  const bg = g.createRadialGradient(c, c, 0, c, c, R)
  bg.addColorStop(0, '#f8f1de'); bg.addColorStop(.75, paper); bg.addColorStop(1, '#dccb9f')
  g.fillStyle = bg; g.beginPath(); g.arc(c, c, R, 0, Math.PI * 2); g.fill()
  for (let i = 0; i < 900; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * .98, [x, y] = P(a, d)
    g.fillStyle = `rgba(120,90,40,${r.range(.02, .08)})`; g.beginPath(); g.arc(x, y, r.range(.3, 2.2) * S / 1024, 0, Math.PI * 2); g.fill()
  }
  const px = S / 1024
  // degree scale
  circle(.975, 3 * px); circle(.895, 2 * px)
  for (let i = 0; i < 360; i++) {
    const a = i * Math.PI / 180, d1 = i % 10 === 0 ? .9 : i % 5 === 0 ? .925 : .945
    const [x0, y0] = P(a, .975), [x1, y1] = P(a, d1)
    g.strokeStyle = ink; g.lineWidth = (i % 10 === 0 ? 2.4 : i % 5 === 0 ? 1.6 : 1) * px
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke()
  }
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = `600 ${Math.round(22 * px)}px Rubik, sans-serif`
  for (let i = 0; i < 360; i += 10) {
    const a = i * Math.PI / 180, [x, y] = P(a, .865)
    g.save(); g.translate(x, y); g.rotate(a); g.fillText(String(i), 0, 0); g.restore()
  }
  circle(.835, 2 * px)
  // the maker's name round a band, letter by letter
  const text = 'TJUSTERBY INSTRUMENTFABRIK ✦ BORGÅ ✦ ANNO 1923 ✦ RÄTTVISANDE NORR ✦ '
  g.font = `700 ${Math.round(19 * px)}px Rubik, sans-serif`; g.fillStyle = navy
  const chars = [...text], step = Math.PI * 2 / chars.length
  chars.forEach((ch, i) => { const a = i * step, [x, y] = P(a, .808); g.save(); g.translate(x, y); g.rotate(a); g.fillText(ch, 0, 0); g.restore() })
  circle(.78, 2 * px)
  // rope ring
  for (let i = 0; i < 144; i++) {
    const a = i * Math.PI * 2 / 144, [x0, y0] = P(a, .772), [x1, y1] = P(a + Math.PI * 2 / 144 * 1.6, .748)
    g.strokeStyle = i % 2 ? gold : '#8a6420'; g.lineWidth = 3.2 * px; g.lineCap = 'round'
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke()
  }
  g.lineCap = 'butt'
  circle(.74, 2 * px)
  // rhumb lines, every 11.25°
  g.strokeStyle = 'rgba(42,36,28,.28)'; g.lineWidth = 1.2 * px
  for (let i = 0; i < 32; i++) { const [x, y] = P(i * Math.PI / 16, .74); g.beginPath(); g.moveTo(c, c); g.lineTo(x, y); g.stroke() }
  // the points: each a kite from the centre, one half dark, the other light, outlined in ink
  const point = (a, len, rb, da, dark, light) => {
    const [tx, ty] = P(a, len), [lx, ly] = P(a - da, rb), [rx, ry] = P(a + da, rb)
    g.lineWidth = 1.6 * px; g.strokeStyle = ink; g.lineJoin = 'round'
    g.fillStyle = light; g.beginPath(); g.moveTo(c, c); g.lineTo(lx, ly); g.lineTo(tx, ty); g.closePath(); g.fill(); g.stroke()
    g.fillStyle = dark; g.beginPath(); g.moveTo(c, c); g.lineTo(tx, ty); g.lineTo(rx, ry); g.closePath(); g.fill(); g.stroke()
  }
  for (let i = 0; i < 16; i++) point((i + .5) * Math.PI / 8, .36, .07, Math.PI / 32, ink, '#efe4c6')
  for (let i = 0; i < 8; i++) point((i + .5) * Math.PI / 4, .46, .09, Math.PI / 16, gold, '#f6eed8')
  for (let i = 0; i < 4; i++) point((i + .5) * Math.PI / 2, .55, .11, Math.PI / 8, red, '#f6eed8')
  for (let i = 0; i < 4; i++) point(i * Math.PI / 2, .66, .14, Math.PI / 4, navy, '#f6eed8')
  // the centre: rings of gold and navy round a boss
  for (const [d, col] of [[.12, navy], [.1, '#f6eed8'], [.085, gold], [.06, navy], [.04, '#f6eed8']]) { g.fillStyle = col; g.beginPath(); g.arc(c, c, d * R, 0, Math.PI * 2); g.fill(); circle(d, 1.2 * px) }
  // the letters: O, S and V for the cardinals (north has the lily), and the half-cardinals between
  g.fillStyle = navy; g.font = `400 ${Math.round(58 * px)}px "Alfa Slab One", Georgia, serif`
  for (const [i, l] of [[1, 'O'], [2, 'S'], [3, 'V']]) { const a = i * Math.PI / 2, [x, y] = P(a, .705); g.save(); g.translate(x, y); g.rotate(a); g.fillText(l, 0, 0); g.restore() }
  g.fillStyle = red; g.font = `700 ${Math.round(28 * px)}px Rubik, sans-serif`
  for (const [i, l] of [[0, 'NO'], [1, 'SO'], [2, 'SV'], [3, 'NV']]) { const a = (i + .5) * Math.PI / 2, [x, y] = P(a, .6); g.save(); g.translate(x, y); g.rotate(a); g.fillText(l, 0, 0); g.restore() }
  // fleur-de-lis
  const [fx, fy] = P(0, .705)
  g.save(); g.translate(fx, fy); g.scale(.055 * R, .055 * R); g.lineWidth = 1.4 * px / (.055 * R); g.strokeStyle = ink; g.fillStyle = navy
  g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(.38, -.6, .32, -.1, 0, .3); g.bezierCurveTo(-.32, -.1, -.38, -.6, 0, -1); g.fill(); g.stroke()
  for (const s of [1, -1]) {
    g.save(); g.scale(s, 1)
    g.beginPath(); g.moveTo(.1, .26); g.bezierCurveTo(.35, -.25, .95, -.4, .88, .08); g.bezierCurveTo(.84, .32, .58, .3, .62, .1)
    g.bezierCurveTo(.48, .26, .3, .34, .1, .36); g.closePath(); g.fill(); g.stroke()
    g.restore()
  }
  g.fillStyle = gold; g.beginPath(); g.rect(-.5, .3, 1, .16); g.fill(); g.stroke()
  g.fillStyle = navy; g.beginPath(); g.moveTo(-.28, .46); g.lineTo(0, .85); g.lineTo(.28, .46); g.closePath(); g.fill(); g.stroke()
  g.restore()
  circle(.995, 4 * px, '#8a6420')
  return tex(cv, 8)
}
// the bezel: brushed brass with engraved ticks, a triangle at each cardinal
function bezelTexture(S) {
  const cv = canvas(S), g = cv.getContext('2d'), c = S / 2
  const bg = g.createRadialGradient(c, c, c * .8, c, c, c)
  bg.addColorStop(0, '#d8b45e'); bg.addColorStop(.5, '#f0d48a'); bg.addColorStop(1, '#b38a3a')
  g.fillStyle = bg; g.fillRect(0, 0, S, S)
  g.strokeStyle = 'rgba(90,60,20,.18)'
  for (let i = 0; i < 720; i++) { const a = i * Math.PI / 360; g.lineWidth = 1; g.beginPath(); g.moveTo(c + Math.sin(a) * c * .9, c - Math.cos(a) * c * .9); g.lineTo(c + Math.sin(a + .02) * c, c - Math.cos(a + .02) * c); g.stroke() }
  g.strokeStyle = '#4a3412'
  for (let i = 0; i < 72; i++) {
    const a = i * Math.PI / 36, d0 = i % 6 === 0 ? .958 : .972
    g.lineWidth = i % 6 === 0 ? 3 : 1.6
    g.beginPath(); g.moveTo(c + Math.sin(a) * c * d0, c - Math.cos(a) * c * d0); g.lineTo(c + Math.sin(a) * c * .99, c - Math.cos(a) * c * .99); g.stroke()
  }
  g.fillStyle = '#4a3412'
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2
    g.save(); g.translate(c + Math.sin(a) * c * .955, c - Math.cos(a) * c * .976); g.rotate(a)
    g.beginPath(); g.moveTo(0, -c * .02); g.lineTo(c * .018, c * .014); g.lineTo(-c * .018, c * .014); g.closePath(); g.fill(); g.restore()
  }
  return tex(cv, 8)
}

// frost on glass: a mottled haze of rime that thickens towards the rim, feathery fern frost growing in from the
// edge, all softened, and a few sparkling crystals; the middle stays fairly clear so the card can be read
function frostTexture(S) {
  const cv = canvas(S), g = cv.getContext('2d'), c = S / 2, r = rng(31), u = S / 512
  const soft = (x, y, rad, a) => {
    const b = g.createRadialGradient(x, y, 0, x, y, rad)
    b.addColorStop(0, `rgba(255,255,255,${a})`); b.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = b; g.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }
  // haze: many soft blobs, denser and brighter towards the rim
  for (let i = 0; i < 2200; i++) {
    const a = r() * Math.PI * 2, d = Math.pow(r(), .4) * c, k = d / c
    soft(c + Math.cos(a) * d, c + Math.sin(a) * d, r.range(6, 24) * u, .05 + .2 * k * k)
  }
  // fern frost: a curving stem from the rim with fine barbs on both sides, each smaller towards the tip
  // (drawn on a canvas of their own, then softened in one go)
  const fc = canvas(S), f2 = fc.getContext('2d')
  f2.strokeStyle = '#fff'; f2.lineCap = 'round'
  const fern = (x, y, a, len, w, depth) => {
    const n = Math.max(4, Math.round(len / (4 * u))), bend = r.range(-.5, .5) / n
    let px = x, py = y
    for (let k = 0; k < n; k++) {
      a += bend
      const f = 1 - k / n, nx = px + Math.cos(a) * len / n, ny = py + Math.sin(a) * len / n
      f2.globalAlpha = Math.min(1, .7 * w * (.5 + .5 * f)); f2.lineWidth = Math.max(.7, 2.6 * w * f) * u
      f2.beginPath(); f2.moveTo(px, py); f2.lineTo(nx, ny); f2.stroke()
      if (depth > 0 && k % 2 === 0) for (const side of [1, -1]) {
        const bl = len * .28 * f * r.range(.6, 1)
        if (bl > 3 * u) fern(nx, ny, a + side * r.range(.7, 1.1), bl, w * .7, depth - 1)
      }
      px = nx; py = ny
    }
  }
  for (let i = 0; i < 60; i++) {
    const a = r() * Math.PI * 2, d = c * r.range(.9, 1)
    fern(c + Math.cos(a) * d, c + Math.sin(a) * d, a + Math.PI + r.range(-.6, .6), c * r.range(.22, .55), 1, 2)
  }
  g.filter = `blur(${.8 * u}px)`; g.drawImage(fc, 0, 0); g.filter = 'none'
  // sparkles
  for (let i = 0; i < 500; i++) {
    const a = r() * Math.PI * 2, d = Math.pow(r(), .35) * c
    soft(c + Math.cos(a) * d, c + Math.sin(a) * d, r.range(1, 2.6) * u, r.range(.4, .9))
  }
  return tex(cv, 4)
}

const R = 24 // the compass's radius, in world units
function buildCompass(low) {
  const group = new THREE.Group()
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a04a, metalness: .85, roughness: .26 })
  const darkBrass = new THREE.MeshStandardMaterial({ color: 0x8a6a2c, metalness: .8, roughness: .4 })
  // the case, turned on a lathe: foot, belly, knurled collar, rounded rim, inner wall down to the card
  const prof = [[0, 0], [R - 1, 0], [R - .2, .4], [R, 1.2], [R + .25, 2.6], [R + .1, 3.8], [R + .6, 4.2], [R + 1.5, 4.5], [R + 1.7, 5],
    [R + 1.7, 5.7], [R + 1.4, 6.1], [R + .7, 6.25], [R - .5, 6.25], [R - .9, 6], [R - 1.1, 5.4], [R - 1.15, 2.8], [R - 1.6, 2.6], [0, 2.6]]
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), low ? 64 : 128), brass)
  body.material.side = THREE.DoubleSide
  // knurling round the collar
  const knurl = []
  for (let i = 0; i < 160; i++) { const a = i * Math.PI * 2 / 160; knurl.push(new THREE.BoxGeometry(.28, .7, .3).rotateY(-a).translate(Math.sin(a) * (R + 1.75), 5.35, Math.cos(a) * (R + 1.75))) }
  const knurls = new THREE.Mesh(mergeGeometries(knurl), darkBrass)
  const bezel = new THREE.Mesh(new THREE.RingGeometry(R - .45, R + .65, low ? 96 : 192, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: bezelTexture(low ? 1024 : 2048), metalness: .85, roughness: .3 }))
  bezel.position.y = 6.27
  // the card
  const card = new THREE.Mesh(new THREE.CircleGeometry(R - 1.15, low ? 96 : 192).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: cardTexture(low ? 1024 : 2048), roughness: .75 }))
  card.position.y = 2.62
  // the pivot pin, and the needle on it: a raised diamond, north half red, south half blued steel
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(.22, .3, 1, 12).translate(0, 3.1, 0), darkBrass)
  const NL = R - 4.6, NW = 1.35, NH = .45
  const tipN = [0, 0, -NL], tipS = [0, 0, NL], lft = [-NW, 0, 0], rgt = [NW, 0, 0], top = [0, NH, 0]
  const tri = (...p) => p.flat()
  const ng = new THREE.BufferGeometry()
  const pos = [...tri(tipN, lft, top), ...tri(tipN, top, rgt), ...tri(tipS, top, lft), ...tri(tipS, rgt, top),
    ...tri(tipN, rgt, lft), ...tri(tipS, lft, rgt)] // and the underside
  const red = [.75, .16, .12], steel = [.2, .26, .34], col = []
  for (let i = 0; i < 18; i++) col.push(...(i < 6 || (i >= 12 && i < 15) ? red : steel))
  ng.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  ng.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  ng.computeVertexNormals()
  const needle = new THREE.Group()
  needle.add(new THREE.Mesh(ng, MAT.vcShiny.clone()))
  needle.add(new THREE.Mesh(new THREE.CylinderGeometry(.95, 1.05, .45, 20).translate(0, .3, 0), brass))
  needle.add(new THREE.Mesh(new THREE.SphereGeometry(.42, 16, 10).translate(0, .62, 0), new THREE.MeshStandardMaterial({ color: 0x9c1020, roughness: .1, metalness: .2 })))
  needle.position.y = 3.6
  // the glass: a shallow dome inside the rim
  const a = R - .95, sag = .7, rg = (a * a + sag * sag) / (2 * sag)
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .16, roughness: .03, metalness: .9, depthWrite: false })
  glassMat.userData.noSnow = glassMat.userData.noGem = true
  const glass = new THREE.Mesh(new THREE.SphereGeometry(rg, low ? 48 : 96, 6, 0, Math.PI * 2, 0, Math.asin(a / rg)), glassMat)
  glass.position.y = 5.5 + sag - rg; glass.renderOrder = 3
  // the crown and its ring on the north side, as on a pocket compass
  const crown = new THREE.Mesh(merge([
    part(new THREE.CylinderGeometry(.9, .9, 2.2, 16).rotateX(Math.PI / 2), 0xc9a04a, { y: 4.4, z: -(R + 2.6) }),
    part(new THREE.CylinderGeometry(1.15, 1.15, .7, 20).rotateX(Math.PI / 2), 0xc9a04a, { y: 4.4, z: -(R + 3.3) }),
    part(new THREE.TorusGeometry(2.3, .5, 12, 40).rotateY(Math.PI / 2), 0xc9a04a, { y: 4.4, z: -(R + 5.9) }),
  ]), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .85, roughness: .26 }))
  // frost: a thin layer of ice on the glass in winter, thickest round the rim, so the card can still be read
  const frostMat = new THREE.MeshStandardMaterial({ map: frostTexture(low ? 512 : 1024), color: 0xf2f8fc, emissive: 0x8fa4b4, emissiveIntensity: .35, transparent: true, opacity: 0, roughness: .5, depthWrite: false })
  const frost = new THREE.Mesh(new THREE.CircleGeometry(R - .95, 64).rotateX(-Math.PI / 2), frostMat)
  frost.position.y = 5.5 + sag + .03; frost.renderOrder = 4; frost.visible = false
  group.add(body, knurls, bezel, card, pin, needle, glass, crown, frost)
  group.traverse(o => {
    if (!o.isMesh) return
    if (o !== glass && o !== frost) { o.castShadow = true; o.receiveShadow = true }
    // no snow: it lies under glass (the frost shows the winter)
    for (const m of [].concat(o.material)) m.userData.noSnow = true
  })
  return { group, needle, frost }
}

export { dieFace, note, houseGeo, R, buildCompass }
