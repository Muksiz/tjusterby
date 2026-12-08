// What lies on the table beside the board, as if a game were in progress: two dice, play money and spare houses
// at the front right, and at the front left a brass compass whose needle points north (map north is −z).
// The compass can be picked up and thrown (grab, drag, release): it flies, bounces off houses and trees, slides,
// comes to rest on top of whatever is under it, and floats on open water. It changes nothing in the game.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BOARD, rng } from './geo.js'
import { part, merge, box, gable, mesh, MAT, instanced } from './kit.js'
import { SNACKVIKEN } from './winter.js'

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

// ---------- the table ----------
// L: the land (heights), renderer: for the compass's height probe, emit: particles (its splash), top: the plinth's
// top face (the board stands on it), table: the table's height
export function buildTabletop(L, scene, { renderer, emit, top, table, low = false, reduce = false } = {}) {
  const props = new THREE.Group()
  scene.add(props)
  const { x0, x1, z0, z1 } = BOARD

  // dice, one showing five and one six
  const faces = [3, 4, 1, 6, 2, 5].map(dieFace) // +x, −x, +y, −y, +z, −z: opposite faces add up to seven
  const dieGeo = new RoundedBoxGeometry(8, 8, 8, 4, 1.2)
  for (const [x, z, rx, ry] of [[x1 - 88, z1 + 30, Math.PI / 2, .5], [x1 - 72, z1 + 41, Math.PI, -.35]]) {
    const d = new THREE.Mesh(dieGeo, faces)
    d.rotation.order = 'YXZ'; d.rotation.set(rx, ry, 0)
    d.position.set(x, table + 4, z); d.castShadow = d.receiveShadow = true
    props.add(d)
  }

  // play money: a pile of each note, and a few loose ones fanned out
  const edge = new THREE.MeshStandardMaterial({ color: 0xeee8d8, roughness: .9 })
  const noteGeo = new THREE.BoxGeometry(30, .22, 15)
  const r = rng(77)
  for (const [i, [v, ink, tint]] of [[20, '#1f4f8a', '#cddcef'], [50, '#a4531a', '#f3d9bf'], [100, '#1f6b3d', '#cfe8d4']].entries()) {
    const face = new THREE.MeshStandardMaterial({ map: note(v, ink, tint), roughness: .85 })
    const n = 9 + Math.floor(r() * 6), cx = x1 - 190 + i * 36, cz = z1 + 40 + (i % 2) * 6, items = []
    for (let k = 0; k < n; k++) items.push({ x: cx + r.range(-.6, .6), y: table + .11 + k * .23, z: cz + r.range(-.6, .6), ry: r.range(-.07, .07) + (i - 1) * .12 })
    if (i === 2) for (let k = 0; k < 3; k++) items.push({ x: cx + 14 + k * 6, y: table + .11 + k * .23, z: cz + 14 + k * 3, ry: -.5 + k * .35 })
    props.add(instanced(noteGeo, [edge, edge, face, face, edge, edge], items))
  }

  // spare houses, one knocked over
  const hg = houseGeo()
  for (const [x, z, ry, tipped] of [[x1 - 40, z1 + 26, .3, false], [x1 - 31, z1 + 33, -.2, false], [x1 - 46, z1 + 37, 1.1, false], [x1 - 26, z1 + 45, .6, true]]) {
    const h = mesh(hg)
    h.rotation.order = 'YXZ'; h.rotation.set(0, ry, tipped ? Math.PI / 2 : 0)
    h.position.set(x, table + (tipped ? 2.45 : 0), z)
    props.add(h)
  }

  // ---------- the compass, and throwing it ----------
  const { group: compass, needle, frost } = buildCompass(low)
  scene.add(compass)
  const out = (x, z) => Math.max(x0 - x, x - x1, z0 - z, z - z1, 0)
  // sea ice: all of it in winter (setIce), and Snäckviken's always
  let iceK = 0
  const frozen = (x, z) => iceK > .5 || Math.hypot(x - SNACKVIKEN[0], z - SNACKVIKEN[1]) < SNACKVIKEN[2] * .8
  const wet = (x, z) => out(x, z) === 0 && L.height(x, z) < -.4 && !frozen(x, z)
  // the floor when nothing stands there: the land (the sea bed under open water, the ice on frozen water), the
  // plinth's top, the lip and the table (which the OLED theme hides from the probe)
  const floor = (x, z) => {
    const o = out(x, z)
    if (o === 0) { const h = L.height(x, z); return frozen(x, z) ? Math.max(h, 0) : h }
    return o <= 11 ? top : o <= 15 ? top - 12 : table
  }
  const probe = renderer ? surfaceProbe(renderer, scene, o => o === compass) : null
  // what the compass rests on at (x, z): it tilts a little towards the higher side, and its base lies just above
  // every point under it (trees, houses, vehicles, the board's edge), so nothing pokes through
  const RF = R + 1.8, OFFS = []
  for (let dz = -RF; dz <= RF; dz += 1.5) for (let dx = -RF; dx <= RF; dx += 1.5) if (dx * dx + dz * dz <= RF * RF) OFFS.push(dx, dz)
  const HS = new Float32Array(OFFS.length / 2), sup = { y: 0, a: 0, b: 0 }
  const QUAD = [[0, 0], [0, -RF * .6], [0, RF * .6], [RF * .6, 0], [-RF * .6, 0]]
  function support(x, z, moving) {
    probe?.cover(x, z, RF, moving ? .3 : 2)
    const fq = QUAD.map(([dx, dz]) => floor(x + dx, z + dz))
    let n = fq[1], s = fq[2], e = fq[3], w = fq[4]
    for (let k = 0; k < HS.length; k++) {
      const dx = OFFS[k * 2], dz = OFFS[k * 2 + 1], h = probe ? probe.at(x + dx, z + dz) : -Infinity
      HS[k] = h
      if (dz < 0) n = Math.max(n, h); else s = Math.max(s, h)
      if (dx > 0) e = Math.max(e, h); else w = Math.max(w, h)
    }
    const a = Math.max(-.3, Math.min(.3, (e - w) / (2.4 * RF))), b = Math.max(-.3, Math.min(.3, (s - n) / (2.4 * RF)))
    let y = -Infinity
    QUAD.forEach(([dx, dz], k) => { y = Math.max(y, fq[k] - a * dx - b * dz) })
    for (let k = 0; k < HS.length; k++) y = Math.max(y, HS[k] - a * OFFS[k * 2] - b * OFFS[k * 2 + 1])
    sup.y = y; sup.a = a; sup.b = b
    return sup
  }
  const DRAFT = 1.8 // how deep it floats
  const FAR = 170 // an invisible fence this far outside the board keeps the compass in reach
  const pos = new THREE.Vector3(x0 + 120, table, z1 + 46), vel = new THREE.Vector3()
  let held = false, settled = true, floating = false, yaw = 0, spin = 0, tiltX = 0, tiltZ = 0, tvX = 0, tvZ = 0
  let north = 0, northV = 0 // the needle's heading in the world (0 = north) and how fast it swings
  const hold = { plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), at: new THREE.Vector3(), off: new THREE.Vector3(), v: new THREE.Vector3() }
  const G = 420, _p = new THREE.Vector3()
  let nudgeIn = 6, lastT = null, onHit = null

  function place() {
    compass.position.copy(pos)
    // yaw first, then the tilts about the world's axes: tiltX lifts the north edge, tiltZ the east edge
    compass.rotation.order = 'XZY'; compass.rotation.set(tiltX, yaw, tiltZ)
    needle.rotation.y = north - yaw
  }
  place()
  const splash = k => {
    onHit?.(k, 'splash')
    emit?.burst(pos.x, .6, pos.z, Math.round(10 + 20 * k), { color: 0xe4f4f8, size: 2.2, grow: 5, life: .9, rise: 10 + 20 * k, speed: 20 + 40 * k, alpha: .85, spread: RF * .7 })
  }

  const api = {
    object: compass, props,
    set onHit(f) { onHit = f },
    // k: how frozen the sea is, 0 to 1
    setIce(k) { iceK = k },
    // drop it from above at (x, z) (for trying things from the console)
    drop(x, z) { held = settled = floating = false; pos.set(x, 60, z); vel.set(0, 0, 0) },
    // grab, drag and hit take a Raycaster
    hit: ray => ray.intersectObject(compass, true).length > 0,
    // grab: start holding where the ray meets it; the compass lifts and follows the pointer at that height
    grab(ray) {
      const h = ray.intersectObject(compass, true)[0]
      if (!h) return false
      held = true; settled = floating = false
      hold.plane.constant = -(pos.y + 16)
      hold.off.set(pos.x - h.point.x, 0, pos.z - h.point.z)
      hold.at.copy(pos).y += 16; hold.v.set(0, 0, 0)
      return true
    },
    drag(ray) {
      if (!held || !ray.ray.intersectPlane(hold.plane, _p)) return
      _p.add(hold.off)
      // keep the pointer's spot within reach of the camera's working area
      _p.x = Math.min(Math.max(_p.x, x0 - FAR), x1 + FAR); _p.z = Math.min(Math.max(_p.z, z0 - FAR), z1 + FAR)
      const under = Math.max(support(_p.x, _p.z, true).y, wet(_p.x, _p.z) ? 0 : -Infinity)
      hold.at.set(_p.x, Math.max(-hold.plane.constant, under + 10), _p.z)
    },
    // let go: it flies off with the hand's speed, a little upwards, and spinning
    release() {
      if (!held) return
      held = false
      const v = hold.v.clone()
      const sp = Math.min(v.length(), 900)
      if (sp > 0) v.setLength(sp)
      vel.copy(v); vel.y = Math.max(vel.y, 0) + sp * .18
      spin += (Math.random() - .5) * sp * .012
    },
    update(t) {
      const dt = lastT == null ? 0 : Math.min(.05, t - lastT)
      lastT = t
      if (!dt) return
      let tgtX = 0, tgtZ = 0, lean = false
      if (held) {
        // follow the hand with a little lag, and remember how fast it moved
        const k = 1 - Math.exp(-dt * 18)
        _p.copy(pos)
        pos.lerp(hold.at, k)
        const v = _p.subVectors(pos, _p).divideScalar(dt)
        hold.v.lerp(v, 1 - Math.exp(-dt * 14))
        tiltX += (Math.max(-.5, Math.min(.5, hold.v.z * .0012)) - tiltX) * k
        tiltZ += (Math.max(-.5, Math.min(.5, -hold.v.x * .0012)) - tiltZ) * k
        spin *= Math.exp(-dt * 3)
        northV += -hold.v.x * .0024 * dt
      } else {
        const moving = !settled
        vel.y -= G * dt
        const nx = pos.x + vel.x * dt, nz = pos.z + vel.z * dt
        // a wall (a house, a tree, the side of the board or of the plinth): bounce off it
        if ((vel.x || vel.z) && support(nx, nz, moving).y > pos.y + 4) {
          const bx = support(nx, pos.z, moving).y > pos.y + 4, bz = support(pos.x, nz, moving).y > pos.y + 4
          if (bx || !bz) vel.x *= -.45
          if (bz || !bx) vel.z *= -.45
          onHit?.(Math.min(1, Math.hypot(vel.x, vel.z) / 500), 'knock')
          northV += (Math.random() - .5) * 3
        } else { pos.x = nx; pos.z = nz }
        // the fence
        if (out(pos.x, pos.z) > FAR) {
          if (pos.x < x0 - FAR || pos.x > x1 + FAR) vel.x *= -.5
          if (pos.z < z0 - FAR || pos.z > z1 + FAR) vel.z *= -.5
          pos.x = Math.min(Math.max(pos.x, x0 - FAR), x1 + FAR); pos.z = Math.min(Math.max(pos.z, z0 - FAR), z1 + FAR)
        }
        pos.y += vel.y * dt
        const s = support(pos.x, pos.z, moving)
        // open water: it floats, low in the water, bobbing, unless it rests on something there (a shallow, a boat)
        const bob = reduce ? 0 : Math.sin(t * 1.4) * .3 + Math.sin(t * .83 + 1) * .2
        const line = wet(pos.x, pos.z) ? -DRAFT + bob : -Infinity
        const wasFloating = floating
        floating = line > s.y && pos.y < line + 1
        if (floating) {
          if (!wasFloating && vel.y < -60) { splash(Math.min(1, -vel.y / 500)); vel.y *= .25; northV += (Math.random() - .5) * 4 }
          // buoyancy pulls it to the waterline; the water slows it, and a slow current carries it off
          // (the water carries its weight: gravity is given back, so it settles at the waterline, not below it)
          vel.y += (G + (line - pos.y) * 55 - vel.y * 7) * dt
          const f = Math.exp(-dt * 1.4), ca = t * .05
          vel.x = vel.x * f + Math.cos(ca) * 2.2 * (1 - f); vel.z = vel.z * f + Math.sin(ca) * 1.4 * (1 - f)
          spin = spin * Math.exp(-dt * .8) + (reduce ? 0 : Math.sin(t * .3) * .02 * dt)
          if (!reduce) { tgtX = Math.sin(t * 1.3) * .045 + Math.sin(t * .7) * .02; tgtZ = Math.cos(t * 1.1) * .04 }
          settled = false
        } else if (pos.y <= s.y) {
          pos.y = s.y
          if (vel.y < -40) {
            // a bounce: it rattles, wobbles and the needle swings
            const hit = -vel.y
            onHit?.(Math.min(1, hit / 400), 'knock')
            vel.y = hit * .32
            tvX += (Math.random() - .5) * hit * .012; tvZ += (Math.random() - .5) * hit * .012
            northV += (Math.random() - .5) * hit * .05
            spin += (Math.random() - .5) * hit * .01
          } else vel.y = 0
          // sliding: friction on the ground
          const f = Math.exp(-dt * 4)
          vel.x *= f; vel.z *= f; spin *= Math.exp(-dt * 2.5)
          settled = vel.y === 0 && Math.hypot(vel.x, vel.z) < 4 && Math.abs(spin) < .2
          if (settled) { vel.x = vel.z = 0 }
          // it lies the way the ground under it lies
          tgtX = Math.atan(-s.b); tgtZ = Math.atan(s.a)
        } else { lean = true; settled = false }
        if (lean) {
          // in the air it leans into its flight
          tiltX += (Math.max(-.6, Math.min(.6, vel.z * .0008)) - tiltX) * (1 - Math.exp(-dt * 4))
          tiltZ += (Math.max(-.6, Math.min(.6, -vel.x * .0008)) - tiltZ) * (1 - Math.exp(-dt * 4))
        } else {
          // a rocking wobble that settles
          tvX += (-60 * (tiltX - tgtX) - 5 * tvX) * dt; tvZ += (-60 * (tiltZ - tgtZ) - 5 * tvZ) * dt
          tiltX += tvX * dt; tiltZ += tvZ * dt
        }
      }
      yaw += spin * dt
      // the needle: drawn back to north, dragged a little by the case turning under it, now and then nudged
      if (!reduce && settled && (nudgeIn -= dt) <= 0) { nudgeIn = 6 + Math.random() * 10; northV += (Math.random() - .5) * .5 }
      const d = Math.atan2(Math.sin(north), Math.cos(north))
      northV += (-14 * d - 1.3 * northV + .6 * (spin - northV)) * dt
      north += northV * dt
      // frost on the glass in winter, or in Snäckviken
      const fk = Math.max(iceK, Math.hypot(pos.x - SNACKVIKEN[0], pos.z - SNACKVIKEN[1]) < SNACKVIKEN[2] ? 1 : 0)
      frost.material.opacity += (fk - frost.material.opacity) * (1 - Math.exp(-dt * 1.5))
      frost.visible = frost.material.opacity > .01
      place()
    },
  }
  return api
}

// A height map of what stands round a point, seen from straight above: a small depth render of the scene (only
// solid meshes, without skip(o)) into a float texture, read back. cover() takes a new one when the area asked for
// is outside the last one, or the last one is older than maxAge seconds; at() reads it (−Infinity where there is
// nothing, or before the first capture).
function surfaceProbe(renderer, scene, skip) {
  if (!renderer.extensions.has('EXT_color_buffer_float')) return null
  const N = 160, HALF = N / 2, TOP = 400, NEAR = 1, FARZ = 480 // one pixel per world unit
  const rt = new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  const cam = new THREE.OrthographicCamera(-HALF, HALF, HALF, -HALF, NEAR, FARZ)
  cam.rotation.x = -Math.PI / 2 // looking down, with north at the top of the image
  const mat = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide })
  const buf = new Float32Array(N * N * 4), clear = new THREE.Color()
  let cx = 0, cz = 0, at = -Infinity
  function capture(x, z) {
    cx = Math.round(x); cz = Math.round(z); at = performance.now()
    cam.position.set(cx, TOP, cz); cam.updateMatrixWorld()
    const hidden = []
    scene.traverse(o => {
      if (!o.visible) return
      if (skip(o) || o.isPoints || o.isSprite || o.isLine || (o.isMesh && [].concat(o.material).some(m => m.transparent))) { o.visible = false; hidden.push(o) }
    })
    const bg = scene.background, prev = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, alpha = renderer.getClearAlpha()
    renderer.getClearColor(clear)
    scene.background = null; scene.overrideMaterial = mat; renderer.shadowMap.autoUpdate = false
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear()
    renderer.render(scene, cam)
    renderer.readRenderTargetPixels(rt, 0, 0, N, N, buf)
    renderer.setRenderTarget(prev); renderer.setClearColor(clear, alpha)
    scene.background = bg; scene.overrideMaterial = null; renderer.shadowMap.autoUpdate = auto
    for (const o of hidden) o.visible = true
  }
  return {
    cover(x, z, r, maxAge) {
      if (Math.abs(x - cx) + r > HALF - 2 || Math.abs(z - cz) + r > HALF - 2 || performance.now() - at > maxAge * 1000) capture(x, z)
    },
    at(x, z) {
      const i = Math.floor(x - cx + HALF), j = Math.floor(cz + HALF - z) // row 0 is the image's bottom: the south
      if (i < 0 || j < 0 || i >= N || j >= N) return -Infinity
      const v = buf[(j * N + i) * 4]
      return v > 0 ? TOP - (NEAR + (1 - v) * (FARZ - NEAR)) : -Infinity
    },
  }
}
