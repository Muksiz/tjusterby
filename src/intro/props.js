// Custom 3D assets for the playable intro sequence (three/webgpu + standardMat):
// - Empty "Whack Daniel's" parody whiskey bottle (square-shouldered, detailed wrap label)
// - BMW M-series car key fob + keyring with subtle glint
// - Finnish motorway signs ("Borgå 70 km" with E18 shield), winter speed signs & elk warning
// - Forest floor details: fallen snowy logs, stumps, Finnish orange snow-plough stakes, guardrails
import * as THREE from 'three/webgpu'
import { standardMat } from '../world/material.js'
import { part, merge, box, cyl, instanced } from '../world/kit.js'
import { roundel } from '../assets/vehicles/roundel.js'
import { rng } from '../world/geo.js'

function makeCanvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  return [c, c.getContext('2d')]
}
function canvasTex(c, { srgb = true, repeat = false } = {}) {
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 4
  return t
}

// ---------- 1. Empty "Whack Daniel's" parody whiskey bottle ----------
function whackLabelTex() {
  const W = 1024, H = 512, [c, g] = makeCanvas(W, H)
  // Matte charcoal-black paper wrap
  g.fillStyle = '#0e0e0e'
  g.fillRect(0, 0, W, H)

  // Draw one face centered at cx with width fw (main front face + side text panels + back)
  function drawFront(cx, fw) {
    const x0 = cx - fw * .45, x1 = cx + fw * .45, y0 = 26, y1 = H - 26
    // Outer & inner white filigree borders
    g.strokeStyle = '#f2eee4'
    g.lineWidth = 5
    g.strokeRect(x0, y0, x1 - x0, y1 - y0)
    g.lineWidth = 2
    g.strokeRect(x0 + 10, y0 + 10, x1 - x0 - 20, y1 - y0 - 20)

    // Corner filigree flourishes
    g.lineWidth = 2.5
    for (const [px, py, sx, sy] of [[x0 + 14, y0 + 14, 1, 1], [x1 - 14, y0 + 14, -1, 1], [x0 + 14, y1 - 14, 1, -1], [x1 - 14, y1 - 14, -1, -1]]) {
      g.beginPath()
      g.moveTo(px, py + sy * 28)
      g.quadraticCurveTo(px, py, px + sx * 28, py)
      g.stroke()
    }

    // Arched "WHACK DANIEL'S" title
    const title = "WHACK DANIEL'S"
    g.save()
    g.fillStyle = '#f6f2e8'
    g.font = '700 44px Georgia, "Times New Roman", serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const R = 360, span = .78
    for (let i = 0; i < title.length; i++) {
      const a = -span * .5 + (i / (title.length - 1)) * span
      g.save()
      g.translate(cx + Math.sin(a) * R, 114 + R - Math.cos(a) * R)
      g.rotate(a * .92)
      g.fillText(title[i], 0, 0)
      g.restore()
    }
    g.restore()

    // Oval cartouche: OLD No. 7 BRAND
    g.strokeStyle = '#f2eee4'
    g.lineWidth = 3
    g.beginPath()
    g.ellipse(cx, 204, 88, 42, 0, 0, Math.PI * 2)
    g.stroke()
    g.lineWidth = 1.5
    g.beginPath()
    g.ellipse(cx, 204, 81, 36, 0, 0, Math.PI * 2)
    g.stroke()

    g.fillStyle = '#f4f0e6'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '700 15px Georgia, serif'
    g.fillText('OLD', cx, 184)
    g.font = '700 32px Georgia, serif'
    g.fillText('No.7', cx, 206)
    g.font = '700 13px Georgia, serif'
    g.fillText('BRAND', cx, 227)

    // QUALITY / Tjusterby / SOUR MASH / WHISKEY
    g.font = '600 13px Inter, sans-serif'
    g.fillText('QUALITY', cx, 266)
    g.font = 'italic 700 38px Georgia, "Times New Roman", serif'
    g.fillText('Tjusterby', cx, 300)
    g.font = '700 17px Inter, sans-serif'
    g.fillText('SOUR MASH', cx, 330)
    g.font = '800 38px Georgia, serif'
    g.fillText('WHISKEY', cx, 366)

    // Fine print & volume
    g.font = '600 11px Inter, sans-serif'
    g.fillStyle = '#dcd7cc'
    g.fillText('DISTILLED AND BOTTLED BY', cx, 400)
    g.font = '700 13px Georgia, serif'
    g.fillText('WHACK DANIEL DISTILLERY', cx, 417)
    g.font = '600 11px Inter, sans-serif'
    g.fillText('TJUSTERBY, NYLAND · FINLAND', cx, 434)
    g.font = '700 13px Inter, sans-serif'
    g.fillStyle = '#f4f0e6'
    g.fillText('40% ALC/VOL  80 PROOF  1L', cx, 458)
  }

  function drawSide(cx, text) {
    g.save()
    g.translate(cx, H / 2)
    g.rotate(-Math.PI / 2)
    g.fillStyle = '#e8e3d8'
    g.font = '600 17px Inter, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(text, 0, 0)
    g.restore()
  }

  // UV wrap around the 4 sides of the square bottle (front at 0.25, right at 0.5, back at 0.75, left at 0.0/1.0)
  drawFront(W * .25, W * .42)
  drawSide(W * .5, 'EVERY DROP LOST IN THE SNOW')
  drawFront(W * .75, W * .42)
  drawSide(W * .04, 'AGED IN TJUSTERBY')
  drawSide(W * .96, 'AGED IN TJUSTERBY')

  return canvasTex(c)
}

function neckFoilTex() {
  const W = 256, H = 128, [c, g] = makeCanvas(W, H)
  g.fillStyle = '#111214'
  g.fillRect(0, 0, W, H)
  g.fillStyle = '#e9e2d2'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  for (const cx of [64, 192]) {
    g.font = '700 13px Georgia, serif'
    g.fillText('OLD', cx, 42)
    g.font = '700 24px Georgia, serif'
    g.fillText('No.7', cx, 66)
    g.font = '700 12px Georgia, serif'
    g.fillText('BRAND', cx, 88)
  }
  return canvasTex(c)
}

// Square chamfered profile (rounded square) for the iconic bottle silhouette
function squareBottleGeo(h0, h1, r0, r1, segs = 16) {
  const pos = [], uv = [], idx = []
  const ring = (y, r, v) => {
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2 + Math.PI / 4
      const ca = Math.cos(a), sa = Math.sin(a)
      // Superellipse n=4 gives the classic square whiskey bottle with chamfered corners
      const sc = 1 / Math.pow(Math.pow(Math.abs(ca), 4) + Math.pow(Math.abs(sa), 4), .25)
      pos.push(ca * sc * r, y, sa * sc * r)
      uv.push(i / segs, v)
    }
  }
  ring(h0, r0, 0)
  ring(h1, r1, 1)
  const stride = segs + 1
  for (let i = 0; i < segs; i++) {
    const a = i, b = i + 1, c = i + stride, d = c + 1
    idx.push(a, c, b, b, c, d)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export function buildWhiskeyBottle() {
  const root = new THREE.Group()
  root.name = 'whack_daniels_bottle'

  // Scaled slightly generous (~0.35 units tall) so the parody label reads cleanly on the snow at your feet
  const S = 1.15
  const glassMat = standardMat({
    color: 0xd8e2de,
    roughness: .14,
    metalness: .08,
    transparent: true,
    opacity: .42,
    depthWrite: false,
  })
  glassMat.userData.noSnow = true

  // Heavy clear base + lower body + upper shoulder + neck ring (all empty glass!)
  const baseGeo = new THREE.BoxGeometry(.108 * S, .03 * S, .108 * S).translate(0, .015 * S, 0)
  const lowerGlass = new THREE.Mesh(squareBottleGeo(.025 * S, .21 * S, .056 * S, .056 * S, 20), glassMat)
  const shoulder = new THREE.Mesh(squareBottleGeo(.21 * S, .265 * S, .056 * S, .022 * S, 20), glassMat)
  const neckGlass = new THREE.Mesh(new THREE.CylinderGeometry(.021 * S, .025 * S, .04 * S, 16).translate(0, .282 * S, 0), glassMat)
  const baseMesh = new THREE.Mesh(baseGeo, glassMat)

  // Tiny leftover drop/ring of amber whiskey inside the bottom corner of the empty bottle
  const dregsMat = standardMat({ color: 0x9b4810, roughness: .22, metalness: .05, transparent: true, opacity: .55 })
  dregsMat.userData.noSnow = true
  const dregs = new THREE.Mesh(new THREE.BoxGeometry(.088 * S, .012 * S, .042 * S), dregsMat)
  dregs.position.set(0, .034 * S, .026 * S)

  // Wrap-around black & white "Whack Daniel's" paper label (opaque)
  const labelMat = standardMat({ map: whackLabelTex(), roughness: .72, metalness: .02 })
  labelMat.userData.noSnow = true
  const labelMesh = new THREE.Mesh(squareBottleGeo(.048 * S, .196 * S, .0572 * S, .0572 * S, 20), labelMat)

  // Black neck foil with "OLD No.7 BRAND"
  const foilMat = standardMat({ map: neckFoilTex(), roughness: .42, metalness: .15 })
  foilMat.userData.noSnow = true
  const foil = new THREE.Mesh(new THREE.CylinderGeometry(.0165 * S, .0235 * S, .062 * S, 16).translate(0, .326 * S, 0), foilMat)

  // Matte black ridged screw cap
  const capMat = standardMat({ color: 0x16181c, roughness: .45, metalness: .12 })
  capMat.userData.noSnow = true
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.0165 * S, .017 * S, .034 * S, 16).translate(0, .374 * S, 0), capMat)

  const bottle = new THREE.Group()
  bottle.add(baseMesh, lowerGlass, shoulder, neckGlass, dregs, labelMesh, foil, cap)
  // Toppled on its side in the snow, front label facing up toward the waking player!
  bottle.rotation.x = Math.PI / 2
  bottle.rotation.z = .18
  bottle.position.y = .058 * S
  root.add(bottle)
  return root
}

// ---------- 2. BMW M-series car keys ----------
export function buildCarKeys() {
  const root = new THREE.Group()
  root.name = 'bmw_car_keys'

  // Slightly generous real-world size (~0.17 units) so it catches the eye on the dark snow
  const S = 1.45
  const fobParts = [
    // Main sculpted matte-black fob body
    part(new THREE.BoxGeometry(.052 * S, .016 * S, .095 * S), 0x181c22, { y: .012 * S }),
    // Brushed metallic silver side rails
    part(new THREE.BoxGeometry(.058 * S, .012 * S, .086 * S), 0xc8d2dc, { y: .012 * S }),
    // Raised center panel
    part(new THREE.BoxGeometry(.038 * S, .005 * S, .076 * S), 0x111419, { y: .021 * S }),
    // Classic BMW M stripes along the lower bevel
    part(new THREE.BoxGeometry(.011 * S, .004 * S, .018 * S), 0x4aa8e0, { x: -.012 * S, y: .022 * S, z: .033 * S }),
    part(new THREE.BoxGeometry(.011 * S, .004 * S, .018 * S), 0x1d3f8f, { x: 0, y: .022 * S, z: .033 * S }),
    part(new THREE.BoxGeometry(.011 * S, .004 * S, .018 * S), 0xc9252d, { x: .012 * S, y: .022 * S, z: .033 * S }),
    // Lock / unlock / boot metallic icons
    part(new THREE.BoxGeometry(.024 * S, .003 * S, .012 * S), 0xdce4ee, { y: .0235 * S, z: -.022 * S }),
    part(new THREE.BoxGeometry(.024 * S, .003 * S, .012 * S), 0xdce4ee, { y: .0235 * S, z: .014 * S }),
    // Chrome keyring & small key blade / tag
    part(new THREE.TorusGeometry(.021 * S, .003 * S, 8, 20).rotateX(Math.PI / 2), 0xdce4ee, { y: .01 * S, z: -.064 * S }),
    // Small classic metal house/garage key on the ring
    part(new THREE.CylinderGeometry(.011 * S, .011 * S, .003 * S, 12), 0xc2b280, { x: .016 * S, y: .009 * S, z: -.082 * S }),
    part(new THREE.BoxGeometry(.007 * S, .003 * S, .042 * S), 0xc2b280, { x: .032 * S, y: .009 * S, z: -.106 * S, ry: -.55 }),
    // Tiny BMW roundel facing up on the center lock button
    roundel(0, .024 * S, -.004 * S, .011 * S, 0).rotateX(-Math.PI / 2).translate(0, .024 * S - .004 * S, -.004 * S),
  ]
  // Cleanly re-place the roundel using standard coordinates
  fobParts.pop()
  const rGeo = roundel(0, 0, 0, .011 * S, Math.PI / 2)
  rGeo.rotateZ(Math.PI / 2)
  rGeo.translate(0, .0245 * S, -.004 * S)
  fobParts.push(rGeo)

  const mat = standardMat({ vertexColors: true, roughness: .26, metalness: .55 })
  mat.userData.noSnow = true
  const fob = new THREE.Mesh(merge(fobParts), mat)
  root.add(fob)

  // Tiny subtle cool-white/amber fob LED glint so you can spot your keys in the dark snowstorm at your feet
  const ledMat = standardMat({ color: 0xe8f4ff, emissive: 0x7acbff, emissiveIntensity: 1.8, roughness: .2 })
  ledMat.userData.noSnow = true
  const led = new THREE.Mesh(new THREE.SphereGeometry(.007 * S, 8, 6), ledMat)
  led.position.set(.014 * S, .024 * S, -.036 * S)
  root.add(led)

  // Soft tiny moonlight glint halo when player looks near
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xbce6ff,
    transparent: true,
    opacity: .22,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(.24 * S, .24 * S).rotateX(-Math.PI / 2), haloMat)
  halo.position.y = .028 * S
  root.add(halo)

  root.userData = { ledMat, haloMat }
  return root
}

// ---------- 3. Finnish Highway Signs ("Borgå 70 km", winter speed limit, elk warning) ----------
function highwaySignTex({ text = 'Borgå', dist = '70 km', route = 'E18', arrow = 'ramp' }) {
  const W = 1024, H = 512, [c, g] = makeCanvas(W, H)
  // Authentic Finnish motorway green (#007a4d)
  g.fillStyle = '#007a4d'
  g.fillRect(0, 0, W, H)

  // Rounded crisp white outer border
  g.strokeStyle = '#f3f6f4'
  g.lineWidth = 18
  const r = 34, m = 20
  g.beginPath()
  g.roundRect(m, m, W - m * 2, H - m * 2, r)
  g.stroke()

  // Top row: Finnish motorway symbol + green E18 route shield
  // Motorway icon (two converging lanes with overpass bridge)
  g.save()
  g.translate(110, 118)
  g.fillStyle = '#f3f6f4'
  // Left & right converging lanes
  g.beginPath(); g.moveTo(-42, 46); g.lineTo(-14, 46); g.lineTo(-6, -42); g.lineTo(-18, -42); g.closePath(); g.fill()
  g.beginPath(); g.moveTo(42, 46); g.lineTo(14, 46); g.lineTo(6, -42); g.lineTo(18, -42); g.closePath(); g.fill()
  // Overpass bar
  g.fillRect(-52, -16, 104, 15)
  g.fillStyle = '#007a4d'
  g.fillRect(-52, -1, 104, 6)
  g.restore()

  // E18 route shield
  g.save()
  g.fillStyle = '#008c55'
  g.strokeStyle = '#f3f6f4'
  g.lineWidth = 8
  g.beginPath()
  g.roundRect(205, 74, 156, 86, 16)
  g.fill()
  g.stroke()
  g.fillStyle = '#f6faf7'
  g.font = '700 58px Rubik, Inter, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(route, 283, 120)
  g.restore()

  // Main destination text: "Borgå 70 km" (big, crisp, immediately readable at speed!)
  g.fillStyle = '#f8fbf9'
  g.textAlign = 'left'
  g.textBaseline = 'middle'
  g.font = '700 132px Rubik, Inter, sans-serif'
  g.fillText(text, 76, 308)

  g.textAlign = 'right'
  g.font = '600 108px Rubik, Inter, sans-serif'
  g.fillText(dist, 800, 312)

  // Directional highway arrow on the right side
  g.save()
  g.translate(892, 268)
  if (arrow === 'ramp') g.rotate(.42) // angled up-right onto the ramp
  g.fillStyle = '#f8fbf9'
  g.beginPath()
  g.moveTo(0, -108)
  g.lineTo(54, -22)
  g.lineTo(22, -22)
  g.lineTo(22, 106)
  g.lineTo(-22, 106)
  g.lineTo(-22, -22)
  g.lineTo(-54, -22)
  g.closePath()
  g.fill()
  g.restore()

  // Subtle winter frost & snow dusting along the very top rim
  const rd = rng(70)
  g.fillStyle = 'rgba(240, 246, 252, .85)'
  for (let i = 0; i < 65; i++) {
    g.beginPath()
    g.arc(rd.range(24, W - 24), rd.range(6, 24), rd.range(4, 13), 0, Math.PI * 2)
    g.fill()
  }

  return canvasTex(c)
}

function speedSignTex(value = 80) {
  const S = 512, [c, g] = makeCanvas(S, S)
  g.clearRect(0, 0, S, S)
  g.fillStyle = '#e8eaec'; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#c8202a'; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 16, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#f4c518'; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 72, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#141414'
  g.font = '700 200px Rubik, Inter, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.save(); g.translate(S / 2, S / 2 + 8); g.scale(value >= 100 ? .76 : .88, 1); g.fillText(String(value), 0, 0); g.restore()
  return canvasTex(c)
}

function elkSignTex() {
  const S = 512, [c, g] = makeCanvas(S, S)
  const tri = inset => {
    g.beginPath()
    g.moveTo(S / 2, 24 + inset * 1.8)
    g.lineTo(S - 18 - inset * 1.5, S - 46 - inset * .8)
    g.lineTo(18 + inset * 1.5, S - 46 - inset * .8)
    g.closePath()
  }
  g.fillStyle = '#e8eaec'; tri(0); g.fill()
  g.fillStyle = '#c8202a'; tri(12); g.fill()
  g.fillStyle = '#f4c518'; tri(48); g.fill()
  g.fillStyle = '#141414'
  g.save(); g.translate(S / 2 - 10, 332); g.scale(1.04, 1.04)
  g.beginPath(); g.ellipse(0, 0, 76, 33, 0, 0, Math.PI * 2); g.fill()
  for (const [x, w] of [[-56, 10], [-38, 10], [42, 11], [58, 10]]) g.fillRect(x, 10, w, 64)
  g.beginPath(); g.moveTo(50, -20); g.lineTo(90, -56); g.lineTo(110, -44); g.lineTo(78, -6); g.fill()
  g.beginPath(); g.ellipse(110, -40, 25, 12, .5, 0, Math.PI * 2); g.fill()
  g.lineWidth = 7; g.strokeStyle = '#141414'; g.lineCap = 'round'
  for (const [a, b] of [[[94, -58], [78, -90]], [[78, -90], [64, -94]], [[78, -90], [84, -110]], [[98, -58], [116, -92]], [[116, -92], [130, -98]], [[116, -92], [114, -114]]]) {
    g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke()
  }
  g.restore()
  return canvasTex(c)
}

export function buildRoadSigns(signs) {
  const group = new THREE.Group()
  const postMat = standardMat({ color: 0x8b949c, roughness: .52, metalness: .65 })
  const backMat = standardMat({ color: 0x626a72, roughness: .65, metalness: .4 })
  const snowCapMat = standardMat({ color: 0xeaf1f8, roughness: .82 })
  postMat.userData.noSnow = true

  for (const s of signs) {
    const g = new THREE.Group()
    g.position.set(s.x, s.y, s.z)
    // Face oncoming traffic (opposite of road heading):
    // road forward is (cos h, -sin h); sign face is local +z -> turning ry = h - π/2 puts +z facing -forward!
    g.rotation.y = s.heading - Math.PI / 2

    if (s.kind === 'highway') {
      const w = 4.9, h = 2.45, lift = 2.55
      const tex = highwaySignTex(s)
      // Slight retro-reflective emissive glow so headlights & twilight make "Borgå 70 km" pop cleanly
      const faceMat = standardMat({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(0x98b4a4),
        emissiveIntensity: .28,
        roughness: .38,
        metalness: .08,
      })
      faceMat.userData.noSnow = true
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat)
      panel.position.set(0, lift + h / 2, .05)
      const backing = new THREE.Mesh(new THREE.BoxGeometry(w + .08, h + .08, .07), backMat)
      backing.position.set(0, lift + h / 2, 0)
      backing.castShadow = true
      const snowBar = new THREE.Mesh(new THREE.BoxGeometry(w + .04, .12, .16), snowCapMat)
      snowBar.position.set(0, lift + h + .07, .02)
      for (const px of [-1.45, 1.45]) {
        const post = new THREE.Mesh(cyl(.09, .1, lift + h - .2, 8), postMat)
        post.position.set(px, -.3, -.08)
        post.castShadow = true
        g.add(post)
      }
      g.add(backing, panel, snowBar)
    } else if (s.kind === 'speed') {
      const r = .62, lift = 2.15
      const tex = speedSignTex(s.value)
      const faceMat = standardMat({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(0xc8b87a),
        emissiveIntensity: .24,
        transparent: true,
        alphaTest: .3,
        roughness: .38,
      })
      faceMat.userData.noSnow = true
      const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 24), faceMat)
      disc.position.set(0, lift, .04)
      const back = new THREE.Mesh(new THREE.CircleGeometry(r, 24).rotateY(Math.PI), backMat)
      back.position.set(0, lift, .01)
      const post = new THREE.Mesh(cyl(.055, .06, lift + .15, 8), postMat)
      post.position.set(0, -.3, -.03)
      g.add(post, back, disc)
    } else if (s.kind === 'elk') {
      const sz = 1.25, lift = 2.15
      const tex = elkSignTex()
      const faceMat = standardMat({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(0xc8b87a),
        emissiveIntensity: .22,
        transparent: true,
        alphaTest: .3,
        roughness: .38,
      })
      faceMat.userData.noSnow = true
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz), faceMat)
      plate.position.set(0, lift, .04)
      const post = new THREE.Mesh(cyl(.055, .06, lift + .1, 8), postMat)
      post.position.set(0, -.3, -.03)
      g.add(post, plate)
    }

    g.matrixAutoUpdate = false
    g.updateMatrix()
    group.add(g)
  }
  return group
}

// ---------- 4. Forest floor & roadside props (all instanced / merged for low draw calls) ----------
export function buildForestProps(layout) {
  const group = new THREE.Group()

  // A. Snow-covered fallen spruce logs (1 instanced draw call)
  if (layout.logs.length) {
    const logParts = [
      part(new THREE.CylinderGeometry(.92, 1.0, 1, 8).rotateZ(Math.PI / 2), 0x433227),
      part(new THREE.CylinderGeometry(.82, .88, .96, 7).rotateZ(Math.PI / 2), 0xe8eff8, { y: .42, sy: .45 }),
    ]
    const logMat = standardMat({ vertexColors: true, roughness: .88 })
    const im = instanced(merge(logParts), logMat, layout.logs.map(l => ({
      x: l.x, y: l.y + l.rad * .55, z: l.z, ry: l.rot, sx: l.len, sy: l.rad, sz: l.rad,
    })), { shadow: false })
    im.matrixAutoUpdate = false; im.updateMatrix()
    group.add(im)
  }

  // B. Snowy tree stumps (1 instanced draw call)
  if (layout.stumps.length) {
    const stParts = [
      part(cyl(.9, 1.18, 1, 8), 0x4c382a),
      part(new THREE.CylinderGeometry(.96, .92, .22, 8), 0xeef4fb, { y: .98 }),
    ]
    const stMat = standardMat({ vertexColors: true, roughness: .88 })
    const im = instanced(merge(stParts), stMat, layout.stumps.map(st => ({
      x: st.x, y: st.y - .08, z: st.z, sx: st.rad, sy: st.h, sz: st.rad,
    })), { shadow: false })
    im.matrixAutoUpdate = false; im.updateMatrix()
    group.add(im)
  }

  // C. Orange Finnish wooden snow-plough stakes (aurauskeppi) with retro-reflective white collar (2 instanced draw calls)
  if (layout.stakes.length) {
    const bodyGeo = merge([
      part(cyl(.026, .03, 1.55, 6), 0x8f7154),
      part(cyl(.032, .031, .34, 6), 0xf05a1a, { y: 1.24 }),
    ])
    const bodyMat = standardMat({ vertexColors: true, roughness: .72 })
    const bodies = instanced(bodyGeo, bodyMat, layout.stakes.map(s => ({
      x: s.x, y: s.y - .15, z: s.z,
    })), { shadow: false })
    bodies.matrixAutoUpdate = false; bodies.updateMatrix()

    // White reflective band catches headlights clearly in the dark blizzard!
    const bandGeo = cyl(.036, .036, .12, 6)
    const bandMat = standardMat({
      color: 0xffffff,
      emissive: 0xdce8ff,
      emissiveIntensity: .65,
      roughness: .25,
    })
    bandMat.userData.noSnow = true
    const bands = instanced(bandGeo, bandMat, layout.stakes.map(s => ({
      x: s.x, y: s.y + 1.15, z: s.z,
    })), { shadow: false })
    bands.matrixAutoUpdate = false; bands.updateMatrix()
    group.add(bodies, bands)
  }

  // D. Highway W-beam steel guardrails along the ramp and motorway median / outer cliff edges (merged into 2 meshes!)
  const railMat = standardMat({ color: 0xa2acb4, roughness: .46, metalness: .68 })
  railMat.userData.noSnow = true
  const railPos = [], railIdx = []
  const postItems = []
  const addGuardrail = (s0, s1, sideAt) => {
    const step = 4
    const rows = Math.floor((s1 - s0) / step)
    const base = railPos.length / 3
    for (let r = 0; r <= rows; r++) {
      const s = s0 + r * step
      const side = sideAt(s)
      const pt = layout.road.point(s, side)
      const y = pt.y + .42
      railPos.push(pt.x, y, pt.z, pt.x, y + .28, pt.z)
      if (r % 2 === 0) postItems.push({ x: pt.x, y: pt.y - .1, z: pt.z })
      if (r > 0) {
        const a = base + (r - 1) * 2, b = base + r * 2
        railIdx.push(a, b, a + 1, b, b + 1, a + 1)
        // Double-sided W-beam faces
        railIdx.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
  }
  // Ramp outer right guardrail + highway central median guardrail + right outer guardrail along cliff sections
  addGuardrail(355, layout.road.length - 40, s => -(layout.roadHalfWidth(s) + .85))
  addGuardrail(480, layout.road.length - 40, s => layout.roadHalfWidth(s) + .85)

  const rg = new THREE.BufferGeometry()
  rg.setAttribute('position', new THREE.Float32BufferAttribute(railPos, 3))
  rg.setIndex(railIdx)
  rg.computeVertexNormals()
  const railMesh = new THREE.Mesh(rg, railMat)
  railMesh.matrixAutoUpdate = false; railMesh.updateMatrix()
  group.add(railMesh)

  if (postItems.length) {
    const postGeo = box(.1, .72, .1)
    const posts = instanced(postGeo, railMat, postItems, { shadow: false })
    posts.matrixAutoUpdate = false; posts.updateMatrix()
    group.add(posts)
  }

  return group
}
