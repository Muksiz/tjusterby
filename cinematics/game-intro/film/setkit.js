// Shared procedural PBR textures, cinema lighting/sky/env-map setup and living ambient details for rebuilt game-intro sets.
// Used by scenes_gta2.js, scenes_gta.js, scenes_road.js, projects.js, spectacle.js, claude.js, e18.js, council.js, cast.js.
import { T, V, PI, sin, cos, rng, node, form, finish, bitmap, instances, range } from '../../trailer/art/workshop.js'
import { buildSky, buildStars, palette } from '../../intro/gfx/sky.js'
import { noise2 } from '../../intro/lib/rand.js'

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))

// Configure ACESFilmic tone mapping, PCFShadowMap, procedural sky dome (with drifting clouds + stars at night)
// and a PMREM environment map baked from the sky so wet/metallic/glass surfaces have real reflections.
export function setupCinema(scene, { key, rim, sky, renderer, camera, onDrop }, opts = {}) {
  const {
    sunAlt = 4, sunDir = [-.45, .24, -1], clouds = .48, crisp = .2,
    fogColor = null, fogDensity = .0065,
    exposure = 1.05, envIntensity = .55, envGround = 0x463d34,
    shadowSpan = 42, shadowBias = -.00025, shadowNormalBias = .025,
    far = 650, stars = false, keyColor = null, keyIntensity = null,
    skyIntensity = null, skyGround = null, rimColor = null, rimIntensity = null,
  } = opts

  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = exposure
  camera.far = far
  camera.updateProjectionMatrix()

  const dome = buildSky()
  const col = palette(sunAlt)
  const dir = V(...sunDir).normalize()
  const night = sunAlt < -4
  const U = dome.uniforms
  U.uSun.value.copy(dir)
  U.uClouds.value = clouds
  U.uCrisp.value = crisp
  U.uOvercast.value.copy(col.horizon).lerp(col.zenith, .45)
  U.uZenith.value.copy(col.zenith).multiplyScalar(.82)
  U.uSunward.value.copy(col.sunward)
  U.uHorizon.value.copy(col.horizon)
  U.uGlow.value.copy(col.glow).multiplyScalar(.22)
  U.uDark.value = night ? .92 : 0
  U.uExposure.value = .84
  scene.add(dome.mesh)

  let starField = null
  if (stars || night) {
    starField = buildStars()
    starField.uniforms.uVis.value = typeof stars === 'number' ? stars : (sunAlt < -9 ? .9 : .45)
    scene.add(starField.mesh)
  }

  scene.fog = new T.FogExp2(fogColor ?? col.horizon.clone().lerp(col.zenith, .3), fogDensity)

  key.color.set(keyColor ?? (night ? 0x9ab4ff : sunAlt > 8 ? 0xfff0dc : 0xffbe7d))
  key.intensity = keyIntensity ?? (night ? .75 : 2.95)
  key.position.copy(dir).multiplyScalar(120)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, {
    left: -shadowSpan, right: shadowSpan, top: shadowSpan, bottom: -shadowSpan, near: 1, far: 280,
  })
  key.shadow.bias = shadowBias
  key.shadow.normalBias = shadowNormalBias
  key.shadow.camera.updateProjectionMatrix()

  sky.color.copy(col.zenith).lerp(new T.Color(0xdbe8ff), .45)
  sky.groundColor.set(skyGround ?? (night ? 0x2a2434 : 0x6c5a48))
  sky.intensity = skyIntensity ?? (night ? .45 : .95)

  rim.color.set(rimColor ?? (night ? 0x7098dd : 0xffd2a4))
  rim.intensity = rimIntensity ?? (night ? .35 : .65)
  rim.position.set(-dir.x * 40, 18, -dir.z * 40)

  // Bake a PMREM environment map from the sky dome + ground bounce.
  const pmrem = new T.PMREMGenerator(renderer)
  const envScene = new T.Scene()
  envScene.add(dome.mesh.clone())
  const gMesh = new T.Mesh(new T.CircleGeometry(2400, 32), new T.MeshBasicMaterial({ color: envGround }))
  gMesh.rotation.x = -PI / 2
  gMesh.position.y = -1
  envScene.add(gMesh)
  const rt = pmrem.fromScene(envScene, 0, .1, 4000)
  gMesh.geometry.dispose()
  gMesh.material.dispose()
  pmrem.dispose()
  scene.environment = rt.texture
  scene.environmentIntensity = envIntensity
  onDrop?.(() => {
    scene.environment = null
    rt.dispose()
    dome.mesh.geometry.dispose()
    dome.mesh.material.dispose()
    if (starField) {
      starField.mesh.geometry.dispose()
      starField.mesh.material.dispose()
    }
  })

  return {
    dome,
    sun: dir,
    update(cam, t) {
      dome.mesh.position.copy(cam.position)
      U.uCloudT.value = .012 * t
      if (starField) {
        starField.mesh.position.copy(cam.position)
        starField.uniforms.uLST.value = t * .0004
      }
    },
  }
}

// Bake a self-bounced indoor environment map once the room is built (like trailer2's bounceEnv).
export function setupInteriorCinema(scene, { renderer, camera, onDrop }, opts = {}) {
  const { exposure = 1.05, envIntensity = .55, far = 250, middle = new T.Vector3(0, 1.5, 0) } = opts
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = exposure
  camera.far = far
  camera.updateProjectionMatrix()

  return {
    bakeEnv() {
      const pmrem = new T.PMREMGenerator(renderer)
      const hidden = []
      scene.traverse(o => {
        if ((o.isPoints || o.isSprite) && o.visible) { o.visible = false; hidden.push(o) }
      })
      const rt = pmrem.fromScene(scene, 0, .05, 300, { size: 128, position: middle })
      scene.environment = rt.texture
      scene.environmentIntensity = envIntensity
      for (const o of hidden) o.visible = true
      pmrem.dispose()
      onDrop?.(() => { scene.environment = null; rt.dispose() })
    },
  }
}

// Procedural tileable PBR texture helpers (albedo + roughness/bump).
function tiled(w, h, draw, rx = 1, ry = rx, srgb = true) {
  const tex = bitmap(w, h, draw)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(rx, ry)
  if (!srgb) tex.colorSpace = T.NoColorSpace
  return tex
}

// Weathered concrete with formwork seams, aggregate speckle, vertical rainwater streaks and subtle stains.
export function concreteMat({ color = 0x9b968c, rx = 2, ry = 2, roughness = .88, bump = .04, seed = 11 } = {}) {
  const rand = rng(seed)
  const map = tiled(512, 512, (g, w, h) => {
    const img = g.createImageData(w, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h
      const n = noise2(u * 6, v * 6, seed) * .55 + noise2(u * 22, v * 22, seed + 3) * .3 + (rand() - .5) * .22
      const streak = noise2(u * 36, v * 2.5, seed + 9) * .12 * (1 - v)
      const seam = (y % 128 < 2 || x % 256 < 2) ? -.14 : 0
      const base = clamp(.82 + n * .22 - streak + seam, .35, 1)
      const k = 4 * (y * w + x)
      img.data[k] = 255 * base
      img.data[k + 1] = 255 * base * .99
      img.data[k + 2] = 255 * base * .96
      img.data[k + 3] = 255
    }
    g.putImageData(img, 0, 0)
    // Subtle dark tie-rod holes along formwork panels
    g.fillStyle = 'rgba(35,32,28,0.45)'
    for (let py = 64; py < h; py += 128) for (let px = 64; px < w; px += 128) {
      g.beginPath(); g.arc(px, py, 3, 0, PI * 2); g.fill()
    }
  }, rx, ry)
  return finish(color, roughness, .03, { map, bumpMap: map, bumpScale: bump, roughnessMap: map })
}

// Weathered Nordic prison/industrial brick masonry with colour variation per brick and mortar grooves.
export function brickMat({ base = [142, 92, 74], mortar = [156, 148, 134], rx = 4, ry = 3, seed = 23 } = {}) {
  const rand = rng(seed)
  const map = tiled(512, 512, (g, w, h) => {
    g.fillStyle = `rgb(${mortar[0]},${mortar[1]},${mortar[2]})`
    g.fillRect(0, 0, w, h)
    const rows = 16, cols = 8, bh = h / rows, bw = w / cols
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw / 2)
      for (let c = -1; c <= cols; c++) {
        const bx = c * bw + off, by = r * bh
        const shade = .76 + rand() * .38 + noise2(c * .5, r * .4, seed) * .18
        const cr = clamp(Math.round(base[0] * shade + (rand() - .5) * 14), 30, 235)
        const cg = clamp(Math.round(base[1] * shade + (rand() - .5) * 10), 25, 225)
        const cb = clamp(Math.round(base[2] * shade + (rand() - .5) * 10), 25, 220)
        g.fillStyle = `rgb(${cr},${cg},${cb})`
        g.fillRect(bx + 2, by + 2, bw - 4, bh - 4)
        // subtle weathering speck on each brick
        g.fillStyle = `rgba(20,18,16,${(.04 + rand() * .09).toFixed(3)})`
        g.fillRect(bx + 2, by + bh - 6, bw - 4, 4)
      }
    }
    // Rain grime from top
    const gr = g.createLinearGradient(0, 0, 0, h)
    gr.addColorStop(0, 'rgba(20,18,16,0.22)')
    gr.addColorStop(.3, 'rgba(20,18,16,0.03)')
    gr.addColorStop(1, 'rgba(20,18,16,0.16)')
    g.fillStyle = gr
    g.fillRect(0, 0, w, h)
  }, rx, ry)
  return finish(0xffffff, .9, .02, { map, bumpMap: map, bumpScale: .045 })
}

// Weathered asphalt with fine aggregate, tar crack lines, oil patches and tyre-wear variation.
export function asphaltMat({ rx = 8, ry = 2, wet = 0, seed = 31 } = {}) {
  const rand = rng(seed)
  const map = tiled(512, 512, (g, w, h) => {
    const img = g.createImageData(w, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h
      // Tile-periodic smooth variation using sin/cos so no tile seams appear
      const p1 = sin(u * PI * 2 + 1.1) * cos(v * PI * 2 + .4) * .04 + sin(u * PI * 4 - v * PI * 2) * .025
      const p2 = noise2(u * 12, v * 12, seed + 5) * .045
      const grain = (rand() - .5) * .11
      const c = clamp(.20 + p1 + p2 + grain, .09, .38)
      const k = 4 * (y * w + x)
      img.data[k] = 255 * c * .97
      img.data[k + 1] = 255 * c * .99
      img.data[k + 2] = 255 * c * 1.05
      img.data[k + 3] = 255
    }
    g.putImageData(img, 0, 0)
    // Fine tarred cracks
    g.strokeStyle = 'rgba(10,11,14,0.48)'
    g.lineWidth = 1.4
    for (let i = 0; i < 6; i++) {
      g.beginPath()
      let cx = rand() * w, cy = rand() * h
      g.moveTo(cx, cy)
      for (let s = 0; s < 9; s++) { cx += (rand() - .5) * 44; cy += (rand() - .5) * 44; g.lineTo(cx, cy) }
      g.stroke()
    }
  }, rx, ry)
  const rMap = tiled(256, 256, (g, w, h) => {
    const img = g.createImageData(w, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h
      // Periodic multi-frequency smooth noise with no polka-dot grid
      const a = u * PI * 2, b = v * PI * 2
      const wave = .5 + .18 * sin(a + .6 * cos(b)) + .14 * cos(b - .5 * sin(a * 2)) + .1 * sin(a * 2 - b + 1.3) + (rand() - .5) * .08
      const puddle = wet > 0 ? smoothstep(.56 - wet * .26, .84 - wet * .16, wave) : 0
      const r = clamp((.88 - wet * .26) * (1 - puddle * .52), .18, .95)
      const k = 4 * (y * w + x)
      img.data[k] = img.data[k + 1] = img.data[k + 2] = 255 * r
      img.data[k + 3] = 255
    }
    g.putImageData(img, 0, 0)
  }, Math.max(1, rx * .35), Math.max(1, ry * .35), false)
  return finish(0xffffff, 1, wet > 0 ? .08 : .03, {
    map, roughnessMap: rMap, bumpMap: map, bumpScale: .022,
  })
}

// Crushed gravel / prison yard / country road surface with pebbles, wheel tracks, damp soil variation.
export function gravelMat({ color = 0x9b8972, rx = 10, ry = 10, damp = .2, seed = 43 } = {}) {
  const rand = rng(seed)
  const map = tiled(512, 512, (g, w, h) => {
    const img = g.createImageData(w, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h
      const n = noise2(u * 5, v * 5, seed) * .25 + noise2(u * 19, v * 19, seed + 7) * .16 + (rand() - .5) * .28
      const base = clamp(.72 + n, .3, 1)
      const k = 4 * (y * w + x)
      img.data[k] = 255 * base
      img.data[k + 1] = 255 * base * .96
      img.data[k + 2] = 255 * base * .90
      img.data[k + 3] = 255
    }
    g.putImageData(img, 0, 0)
    // Scattered small pebbles
    for (let i = 0; i < 650; i++) {
      const x = rand() * w, y = rand() * h, r = 1 + rand() * 2.5
      const shade = Math.round(90 + rand() * 120)
      g.fillStyle = `rgb(${shade},${shade - 5},${shade - 12})`
      g.beginPath(); g.arc(x, y, r, 0, PI * 2); g.fill()
    }
  }, rx, ry)
  return finish(color, .94 - damp * .25, .02, { map, bumpMap: map, bumpScale: .045 })
}

// Procedural alpha-tested chain-link fence wire mesh (diamonds + metallic specular).
export function chainLinkMat({ rx = 6, ry = 3 } = {}) {
  const tex = tiled(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h)
    g.strokeStyle = '#9aa3ab'
    g.lineWidth = 4.2
    const step = 32
    for (let i = -h; i < w + h; i += step) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke()
      g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke()
    }
    // Highlight wire twists at crossings
    g.fillStyle = '#c8d0d8'
    for (let y = 0; y < h; y += step / 2) for (let x = 0; x < w; x += step / 2) {
      if (((x + y) / (step / 2)) % 2 === 0) g.fillRect(x - 1.5, y - 1.5, 3, 3)
    }
  }, rx, ry)
  return new T.MeshStandardMaterial({
    map: tex, alphaTest: .35, transparent: false, side: T.DoubleSide,
    roughness: .42, metalness: .72,
  })
}

// Corrugated steel cladding for containers, roofs and industrial sheds.
export function corrugatedMat({ color = 0x9c3228, rx = 3, ry = 1, roughness = .55, metalness = .35 } = {}) {
  const map = tiled(256, 256, (g, w, h) => {
    const img = g.createImageData(w, h)
    const rand = rng(71)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const rib = .5 + .5 * sin((x / w) * PI * 24)
      const grime = noise2((x / w) * 5, (y / h) * 3, 71) * .16 + (rand() - .5) * .05
      const v = clamp(.72 + rib * .26 - grime * .5, .4, 1)
      const k = 4 * (y * w + x)
      img.data[k] = img.data[k + 1] = img.data[k + 2] = 255 * v
      img.data[k + 3] = 255
    }
    g.putImageData(img, 0, 0)
  }, rx, ry)
  return finish(color, roughness, metalness, { map, bumpMap: map, bumpScale: .04 })
}

// Soaring gulls / crows in the sky for background life.
export function flock(parent, { count = 7, center = [0, 18, -30], spread = [30, 6, 20], color = 0x22262e, scale = .45, speed = 1 } = {}) {
  const g = node(parent)
  const mat = finish(color, .85, 0, { side: T.DoubleSide })
  const wingGeo = new T.BufferGeometry()
  wingGeo.setAttribute('position', new T.Float32BufferAttribute([
    0, 0, .06,  .55, .04, -.04,  1.05, -.05, .02,
    0, 0, -.08, .55, .04, -.04,  0, 0, .06,
  ], 3))
  wingGeo.computeVertexNormals()
  const birds = range(count, i => {
    const b = node(g)
    const body = form(b, new T.ConeGeometry(.07, .42, 5).rotateX(PI / 2), mat)
    body.castShadow = false
    const wL = form(b, wingGeo, mat), wR = form(b, wingGeo, mat)
    wL.castShadow = wR.castShadow = false
    wL.scale.x = -1
    b.scale.setScalar(scale * (.85 + (i % 3) * .18))
    return { b, wL, wR, i, phase: i * 1.73, r: .5 + (i % 4) * .25 }
  })
  return t => {
    for (const { b, wL, wR, i, phase, r } of birds) {
      const a = t * .28 * speed + phase
      const x = center[0] + cos(a) * spread[0] * r
      const z = center[2] + sin(a * .85) * spread[2] * r
      const y = center[1] + sin(a * 1.7 + i) * spread[1] * .5
      const dx = -sin(a) * spread[0] * r, dz = cos(a * .85) * .85 * spread[2] * r
      b.position.set(x, y, z)
      b.rotation.y = Math.atan2(dx, dz)
      const flap = .38 * sin(t * (5.2 + (i % 3)) + phase)
      wL.rotation.z = -flap
      wR.rotation.z = flap
    }
  }
}

// Fluttering fabric flag on a flagpole.
export function flagPole(parent, { x = 0, y = 0, z = 0, h = 9, w = 1.9, fh = 1.1, draw, gusts = false } = {}) {
  const g = node(parent, x, y, z)
  form(g, new T.CylinderGeometry(.055, .09, h, 10), finish(0xd6dadf, .35, .65), 0, h / 2, 0)
  form(g, new T.SphereGeometry(.12, 12, 10), finish(0xe2b84a, .25, .8), 0, h + .08, 0)
  const tex = bitmap(256, 160, draw ?? ((c, W, H) => {
    c.fillStyle = '#f2f4f8'; c.fillRect(0, 0, W, H)
    c.fillStyle = '#003580'; c.fillRect(0, H * 4 / 11, W, H * 3 / 11); c.fillRect(W * 5 / 18, 0, W / 6, H)
  }))
  const cols = gusts ? 42 : 18, rows = gusts ? 18 : 6
  const geo = new T.PlaneGeometry(w, fh, cols, rows)
  geo.translate(w / 2, 0, 0)
  form(g, geo, finish(0xffffff, .75, 0, { map: tex, side: T.DoubleSide }), .06, h - fh / 2 - .15, 0)
  const pos = geo.attributes.position
  if (gusts) {
    // Integrate each row from the fixed hoist. The free edge draws in as
    // folds deepen, keeping the cloth length constant even in a gust.
    const segment = w / cols
    return t => {
      const wind = .5 + .32 * sin(t * 3.1) + .18 * sin(t * 5.3)
      for (let row = 0; row <= rows; row++) {
        const v = row / rows
        let dx = 0, dy = fh * (.5 - v), dz = 0
        for (let col = 1; col <= cols; col++) {
          const u = (col - .5) / cols
          const ripple = 10 * u - 8 * t + .78 * v + .42 * sin(4 * t - v * 2)
          const yaw = .24 * sin(3 * t) + (.44 + .65 * u) * sin(ripple) + .22 * sin(1.9 * ripple - 2 * v)
          const pitch = -.38 + .29 * wind + .32 * sin(5 * u - 6 * t + v) + .38 * u * sin(ripple + .8)
          const reach = segment * cos(pitch)
          dx += reach * cos(yaw)
          dy += segment * sin(pitch)
          dz += reach * sin(yaw)
          pos.setXYZ(row * (cols + 1) + col, dx, dy, dz)
        }
      }
      pos.needsUpdate = true
      geo.computeVertexNormals()
    }
  }
  const base = pos.array.slice()
  return t => {
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3], by = base[i * 3 + 1], k = bx / w
      const wave = sin(bx * 3.8 - t * 6.5) * .16 * k + cos(bx * 7.2 + by * 2 - t * 9.2) * .05 * k
      pos.setZ(i, wave)
      pos.setY(i, by - .06 * k * k + .03 * sin(bx * 2.5 - t * 5) * k)
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  }
}

// Sparse grass/weed tufts along fence lines, cracks and kerbs.
export function weedTufts(parent, spots, { color = 0x5c6838, height = .38, seed = 61 } = {}) {
  const rand = rng(seed)
  const blade = new T.PlaneGeometry(.08, 1, 1, 3)
  const p = blade.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + .5
    p.setXYZ(i, p.getX(i) * (1 - y * .88), y, .18 * y * y)
  }
  blade.computeVertexNormals()
  const all = []
  for (const [sx, sy, sz, n = 10, rad = .5] of spots) {
    for (let i = 0; i < n; i++) all.push([sx + (rand() - .5) * rad * 2, sy, sz + (rand() - .5) * rad * 2])
  }
  instances(parent, blade, finish(color, .88, 0, { side: T.DoubleSide }), all.length, (o, i) => {
    const [x, y, z] = all[i]
    o.position.set(x, y, z)
    o.rotation.y = rand() * PI * 2
    o.rotation.x = (rand() - .5) * .35
    o.scale.set(.7 + rand() * .9, height * (.45 + rand() * .95), 1)
    return new T.Color().setHSL(.22 + (rand() - .5) * .05, .28 + rand() * .15, .22 + rand() * .18)
  })
}

function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
