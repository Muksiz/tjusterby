// Draws "I den här byn" (film.js): the village from trailer 2's data center (sets/minnet.js), peopled by people.js, over the game in
// runner.js, with captions and stickers on top.
import '@fontsource/rubik/600.css'
import '@fontsource/rubik/700.css'
import '@fontsource/rubik/900.css'
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { buildPost } from '../intro/gfx/post.js'
import { Corners, bounce } from '../lib/bounce.js'
import { grade } from '../lib/picture.js'
import { T, V, PI, E, sin, mix, node, form, slab, range, rng, bitmap, finish, instances } from '../trailer/art/workshop.js'
import { cow } from '../trailer/art/cow.js'
import { look, rail, hand, spot } from '../trailer2/art/stage.js'
import { minnet } from '../trailer2/sets/minnet.js'
import { HITS, HUSS, POPS, STICKERS, ZOOM, at, caption, cuts, duration, split, start } from './film.js'
import { gem, hat, villager } from './people.js'
import { score } from './course.js'
import { runner } from './runner.js'

const GEM = [1.5, -27], TO_MOON = Math.atan2(-5, 7) // GEM-1 has its back to the parked moon
const SEAM = 1220 // of 1920: the film is over it, the game under it

function build() {
  const set = minnet(), { world: p } = set, lamps = []
  set.scene.traverse((o) => o.isLight && lamps.push([o, o.intensity]))
  const groups = {}, group = (...ids) => { const g = node(p); for (const id of ids) groups[id] = g; return g }

  const welcome = group('byn'), greeters = [[-2.55, -0.4], [-1.75, -0.9], [-0.95, -0.3], [-0.3, -1.3], [-2.2, -1.9], [0.5, -2.2], [1.5, -1.2], [2.4, -2.6]]
    .map(([x, z], i) => villager(welcome, x, z, { i, turn: 0.05 * (i - 3) }))

  const waver = villager(group('fingrar', 'sexsju'), 1.2, -4, { i: 0 })

  const yard = group('datacenter'), led = [0x45ff8a, 0xffb02e, 0x4aa8ff].map((c) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(3) }))
  const owners = range(7, (i) => {
    const side = i % 2 ? 1 : -1, x = 1.2 + side * (i ? 0.75 : 0.35), z = -3.4 - i * 2.3, rack = node(yard, x + 0.72, 0.07, z - 0.1), rand = rng(i + 3)
    slab(rack, finish(0x15181b, 0.35, 0.6), 0, 0.95, 0, 0.66, 1.9, 0.8, 0.02)
    for (let j = 0; j < 15; j++) {
      slab(rack, finish(0x2b3035, 0.4, 0.6), 0, 0.15 + j * 0.115, 0.402, 0.58, 0.095, 0.02)
      for (let k = 0; k < 4; k++) slab(rack, led[Math.floor(rand() * 3)], -0.24 + k * 0.05, 0.15 + j * 0.115, 0.415, 0.022, 0.022, 0.008)
    }
    // a bow: it was a present
    slab(rack, finish(0xc22b1e, 0.5), 0, 0.95, 0.008, 0.09, 1.92, 0.83)
    for (const s of [-1, 1]) slab(rack, finish(0xc22b1e, 0.5), s * 0.13, 1.96, 0.3, 0.24, 0.12, 0.08, 0.04).rotation.z = s * 0.45
    return villager(yard, x, z, { i: i + 1 })
  })

  const pasture = group('kon'), bessie = cow(node(pasture, 1.2, 0.07, -6.2), 1)
  hat(bessie.head, 0, 0, 0.07, -0.02).rotation.x = -0.5
  // (a smile on a sheet of paper, taped on)
  const grin = bitmap(512, 320, (c) => {
    c.fillStyle = '#f6f1e4'; c.fillRect(0, 0, 512, 320)
    c.fillStyle = '#c22b1e'; c.beginPath(); c.moveTo(60, 80); c.lineTo(452, 80); c.quadraticCurveTo(420, 285, 256, 285); c.quadraticCurveTo(92, 285, 60, 80); c.fill()
    c.fillStyle = '#fff'; c.fillRect(98, 84, 316, 48)
  })
  form(bessie.head, new T.PlaneGeometry(0.34, 0.2125), finish(0xffffff, 0.9, 0, { map: grin, side: T.DoubleSide }), 0, -0.02, 0.545)
  for (const s of [-1, 1]) slab(bessie.head, finish(0xd8c58a, 0.4), s * 0.15, 0.07, 0.548, 0.09, 0.03, 0.004).rotation.z = s * 0.7

  // its eyes, after the crash zoom
  const ray = new T.MeshBasicMaterial({ color: new T.Color(4.5, 0.12, 0.08) }), rays = [-1, 1].map((s) => {
    const g = node(bessie.head, s * 0.1, 0.04, 0.13)
    form(g, new T.CylinderGeometry(0.05, 0.016, 3, 12).rotateX(PI / 2).translate(0, 0, 1.5), ray)
    form(g, new T.SphereGeometry(0.04, 16, 12), ray)
    return g
  })

  const party = group('festen'), rand = rng(5)
  const dancers = range(17, (i) => villager(party, 1.2 + ((i % 4) - 1.5) * 0.95 + (rand() - 0.5) * 0.3, -8 - Math.floor(i / 4) * 1.35 + (rand() - 0.5) * 0.4, { i, party: true }))
  const paper = instances(party, new T.PlaneGeometry(0.06, 0.035), new T.MeshStandardMaterial({ side: T.DoubleSide }), 260, () => new T.Color().setHSL(rand(), 0.8, 0.5))
  const bits = range(260, () => [1.2 + (rand() - 0.5) * 5, rand() * 4, -6 - rand() * 7, rand() * 6]), o = new T.Object3D()
  const disco = [0xff3fa4, 0x35c8ff, 0xffc02e].map((c) => spot(party, c, 0, [1.2, 7, -8], [1.2, 0, -9], 0.5, { blur: 0.7 }))

  const gym = group('jag', 'tranar', 'huss1', 'huss2', 'huss3', 'dig'), star = gem(gym, ...GEM, TO_MOON)
  const spotlight = spot(gym, 0xffe6bd, 0, [GEM[0] - 2.2, 4.6, GEM[1] + 1.2], [GEM[0], 0.9, GEM[1]], 0.36, { blur: 0.8, shadow: 2048 })
  const watchers = group('watch')
  const [dx, dz] = [5 / 8.6, -7 / 8.6]
  // rows behind GEM-1, as seen from in front of it
  for (let i = 0; i < 13; i++) {
    const row = i < 4 ? 0 : i < 8 ? 1 : 2, n = row === 2 ? i - 8 : i % 4, side = (n - (row === 2 ? 2 : 1.5)) * 0.62, back = 1 + row * 0.75
    villager(watchers, GEM[0] + dx * back - dz * side, GEM[1] + dz * back + dx * side, { i, turn: TO_MOON }).look('stare')
  }

  const swoop = rail([3.4, 12.5, 12], [1.6, 6.5, 9.5], [-0.9, 2.1, 6.2], [-1.5, 1.72, 4.9]), down = rail([-1, 0, -9], [-1.2, 0.9, -3], [-1.7, 1.65, 1.2])
  // from GEM-1: so far in front, so far to its side, so high
  const near = (front, side, y) => [GEM[0] - dx * front - dz * side, y, GEM[1] - dz * front + dx * side]
  const beat = (t) => Math.abs(sin(t * PI / 0.435))
  set.middle = V(0.5, 3, -9)
  set.pose = (cam, _, t) => {
    const cut = at(t), s = t - cut.start, u = s / (cut.end - cut.start), { id } = cut
    for (const g of Object.values(groups)) g.visible = false
    if (groups[id]) groups[id].visible = true
    watchers.visible = id === 'dig'
    const alone = groups[id] === gym, dim = id === 'festen' ? 0.3 : alone ? (watchers.visible ? 0.16 : 0.3) : 1
    for (const [l, power] of lamps) l.intensity = power * dim
    set.scene.environmentIntensity = alone ? 0.3 : id === 'festen' ? 0.45 : 1.1
    spotlight.intensity = alone ? 130 : 0
    // the weights go up with each breath
    const last = HUSS.findLast((h) => h - 0.07 <= t), rep = last === undefined ? 0 : E(t, last - 0.07, last + 0.02) * (1 - E(t, last + 0.06, last + 0.19))
    star.state.mode = { jag: 'alone', dig: t < 14.72 ? 'stare' : 'smile' }[id] ?? 'train'
    star.state.load = mix(0.12, 1, E(t, start('tranar'), start('dig')))
    if (alone) star.live(t, id === 'tranar' ? 0.5 - 0.5 * Math.cos(s * 6) : rep)
    if (id === 'byn') {
      greeters.forEach((v, i) => v.move(0, 0.9 + 0.1 * sin(t * 13 + i), 0.05 * beat(t + i * 0.1)))
      const k = E(u, 0, 0.92)
      look(cam, swoop(k), down(k), mix(58, 46, k), { sharp: mix(14, 3.8, k), aperture: 0.0004 })
    } else if (id === 'fingrar') {
      waver.move(0, 1, 0, 0)
      waver.arms[1].rotation.z += 0.1 * sin(t * 11) - 0.12
      waver.arms[1].userData.fingers.forEach((f, i) => f.scale.setScalar(Math.max(0.001, E(t, POPS[i] - 0.03, POPS[i] + 0.05) * (1 + 0.35 * sin(PI * E(t, POPS[i], POPS[i] + 0.14))))))
      const k = mix(3, 2.55, u)
      look(cam, [1.5, 1.6, -4 + k], [1.5, 1.72, -4], 44, { aperture: 0.0012 })
    } else if (id === 'sexsju') {
      // six, seven: weighed in the hands, as the young do
      const w = sin(s * PI / 0.21)
      waver.move(0.34 + 0.13 * w, 0.34 - 0.13 * w, 0.03 * Math.abs(w), 0.06 * w)
      waver.head.rotation.z = -0.16 * w
      for (const a of waver.arms) a.userData.fingers.forEach((f) => f.scale.setScalar(1.15))
      look(cam, [1.2, 1.5, -4 + mix(2.6, 2.1, u)], [1.2, 1.42, -4], 44, { aperture: 0.0008, roll: 0.07 * w })
    } else if (id === 'datacenter') {
      owners.forEach((v, i) => { v.move(0.05, 0.52 + 0.04 * sin(t * 9 + i), 0.04 * beat(t + i * 0.13)); v.head.rotation.y = 0.35 * sin(t * 2 + i) })
      look(cam, [1.3, mix(1.35, 2.1, E(u)), mix(0.4, 1.3, E(u))], [1.25, 1.05, -5], 46, { sharp: 4.4, aperture: 0.0006 })
    } else if (id === 'kon') {
      bessie.live(t)
      bessie.head.rotation.x = 0.42
      // a crash zoom on the vine boom, and then the eyes
      const k = E(t, ZOOM, ZOOM + 0.1), hot = E(t, ZOOM + 0.28, ZOOM + 0.36)
      rays.forEach((g, i) => { g.scale.set(1 + 0.3 * sin(t * 70), 1 + 0.3 * sin(t * 70), Math.max(0.001, hot)); g.visible = hot > 0; g.rotation.set(-0.3 + 0.1 * sin(t * 9), (i ? 1 : -1) * (0.3 + 0.1 * sin(t * 7)), 0) })
      look(cam, [1.2 + 0.25 * (1 - k), 1.3, mix(-1.5, -2.9, k)], [1.2, mix(1.25, 1.5, k), -4.9], mix(44, 38, k), { sharp: mix(3.3, 1.6, k), aperture: 0.0008, roll: 0.06 * k })
    } else if (id === 'festen') {
      dancers.forEach((v, i) => v.move(0.75 + 0.25 * sin(t * 14 + i), 0.75 + 0.25 * sin(t * 14 + i * 2), 0.16 * beat(t + (i % 3) * 0.07), 0.09 * sin(t * 7.2 + i)))
      bits.forEach(([x, y, z, a], i) => { o.position.set(x + 0.1 * sin(t * 2 + a), (((y - t * 0.9) % 4) + 4) % 4 + 0.1, z); o.rotation.set(t * 5 + a, a, t * 3); o.updateMatrix(); paper.setMatrixAt(i, o.matrix) })
      paper.instanceMatrix.needsUpdate = true
      disco.forEach((l, i) => { l.intensity = 420 * (0.5 + 0.5 * beat(t + i * 0.14)); l.target.position.set(1.2 + 2 * sin(t * 4 + i * 2.1), 0, -9 + 2 * sin(t * 3 + i)) })
      look(cam, [1.2 + 0.3 * sin(t * 3), mix(1.0, 1.5, u), mix(-3.2, -4.3, u)], [1.2, 1.35, -9], 46, { sharp: 4.4, aperture: 0.0005, roll: 0.05 * sin(t * 3.6) })
    } else {
      const y = 1.02
      if (id === 'jag') look(cam, near(mix(3.6, 2.5, E(u)), 0, 1.05), near(0, 0, y), 42, { aperture: 0.0012 })
      else if (id === 'tranar') look(cam, near(2.1, 0.25, 0.72), near(0, 0, y), 42, { aperture: 0.0012 })
      else if (id === 'huss1') look(cam, near(1.75 - 0.3 * u, -0.55, 0.85), near(0, 0, y), 44, { aperture: 0.0012, roll: -0.08 })
      else if (id === 'huss2') look(cam, near(1.35 - 0.25 * u, 0.6, 1.35), near(0, 0, 1.0), 46, { aperture: 0.0012, roll: 0.1 })
      else if (id === 'huss3') look(cam, near(1.15 - 0.3 * u, 0, 0.98), near(0, 0, 1.06), 60, { aperture: 0.0006, roll: 0.14 * sin(t * 15) })
      else look(cam, near(mix(3.3, 2.9, u) - 1.5 * E(t, 14.93, 15.03), 0, 1.2), near(0, 0, 1.15), 42, { aperture: 0.0002 })
    }
    if (id !== 'dig') hand(cam, t, 1.4)
    // every yellow word is a push, every hit a shake
    const word = caption(t), push = word?.key ? 0.13 * Math.exp(-(t - word.from) * 8) : 0
    let jolt = 0
    for (const [when, much] of [...HITS, ...HUSS.map((h) => [h, 0.55])]) if (t >= when) jolt += much * Math.exp(-(t - when) * 7)
    cam.fov *= 1 - push
    cam.rotateX(0.03 * jolt * sin(t * 91))
    cam.rotateY(0.03 * jolt * sin(t * 77 + 1))
    cam.rotateZ(0.05 * jolt * sin(t * 83 + 2))
    cam.updateProjectionMatrix()
  }
  return set
}

// The words, and who has "made" it. Drawn at the picture's own size.
function words(width, height) {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d'), map = new T.CanvasTexture(canvas), k = width / 1080
  canvas.width = width
  canvas.height = height
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  const scene = new T.Scene()
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map, transparent: true, premultipliedAlpha: true, toneMapped: false, depthTest: false }))
  plane.position.z = -1
  scene.add(plane)
  const put = (text, x, y, size, fill, weight, edge) => {
    c.font = `${weight} ${size * k}px Rubik`
    c.lineJoin = 'round'
    c.lineWidth = edge * k
    c.strokeStyle = 'rgba(0,0,0,.9)'
    c.strokeText(text, x * k, y * k)
    c.fillStyle = fill
    c.fillText(text, x * k, y * k)
  }
  const sticker = (what, x, y, size, tilt, grow) => {
    c.save()
    c.translate(x * k, y * k)
    c.rotate(tilt)
    c.scale(grow, grow)
    const r = size * k
    c.strokeStyle = '#ff1f1f'
    c.lineWidth = 20 * k
    c.lineCap = 'round'
    if (what === 'RING') { c.beginPath(); c.ellipse(0, 0, r, r * 0.8, 0, 0, 2 * PI); c.stroke() }
    else if (what === 'ARROW') { c.beginPath(); c.moveTo(-r * 0.6, 0); c.lineTo(r * 0.6, 0); c.moveTo(r * 0.2, -r * 0.35); c.lineTo(r * 0.6, 0); c.lineTo(r * 0.2, r * 0.35); c.stroke() }
    else if (/^\p{Extended_Pictographic}/u.test(what)) { c.font = `${r}px "Noto Color Emoji"`; c.fillStyle = '#fff'; c.fillText(what, 0, r * 0.35) }
    else put(what, 0, size * 0.35, size, '#fff', 900, size * 0.2)
    c.restore()
  }
  return {
    scene,
    draw(t) {
      c.clearRect(0, 0, width, height)
      const flash = cuts.findLast((q) => q.start <= t && q.id !== 'byn' && q.id !== 'dig')
      if (flash && split(t)) { c.fillStyle = `rgba(255,255,255,${0.55 * Math.exp(-(t - flash.start) * 22)})`; c.fillRect(0, 0, width, SEAM * k) }
      c.textAlign = 'left'
      put('@gem1', 40, 1838, 40, '#fff', 700, 6)
      put('den här byn känner jag till #tjustreby #huss #aura', 40, 1886, 32, '#fff', 600, 5)
      if (split(t)) {
        const [points, coins] = score(t)
        c.textAlign = 'right'
        put(String(points).padStart(6, '0'), 1040, SEAM + 176, 62, '#fff', 900, 14)
        put(`${coins} ×`, 975, SEAM + 246, 52, '#ffd02a', 900, 12)
        c.fillStyle = '#ffc21a'; c.beginPath(); c.arc(1012 * k, (SEAM + 228) * k, 25 * k, 0, 2 * PI); c.fill()
        c.lineWidth = 6 * k; c.strokeStyle = '#8a5200'; c.stroke()
      }
      c.textAlign = 'center'
      for (const [from, to, what, x, y, size, tilt] of STICKERS) if (from <= t && t < to)
        sticker(what, x, y, size, tilt + 0.06 * sin(t * 13 + x), 1 + 0.7 * Math.exp(-(t - from) * 16) + 0.05 * sin(t * 19 + y))
      const w = caption(t)
      if (w) {
        c.save()
        c.translate(540 * k, (split(t) ? SEAM + 40 : 1500) * k)
        c.rotate((w.key ? 0.05 : 0.025) * sin(w.from * 37))
        c.scale(...[1, 1].map(() => 1 + 0.4 * Math.exp(-(t - w.from) * 18)))
        put(w.text, 0, 0, w.key ? 138 : 106, w.key ? '#ffe11f' : '#fff', 900, 26)
        c.restore()
      }
      map.needsUpdate = true
    },
  }
}

export async function init({ width, height }) {
  await Promise.all(['600', '700', '900'].map((w) => document.fonts.load(w + ' 96px Rubik', 'AÅÄÖ')))
  const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true, antialias: true, powerPreference: 'high-performance' })
  renderer.setSize(width, height, false)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const cam = new T.PerspectiveCamera(45, width / height, 0.02, 700), set = build()
  bounce(renderer, set, { start: 0, end: duration })
  const post = buildPost(renderer, set.scene, cam, width, height), corners = new Corners(set.scene, cam, width, height)
  corners.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.4, thickness: 1, scale: 1.15, samples: 16 })
  corners.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 })
  corners.blendIntensity = set.corners
  const lens = new BokehPass(set.scene, cam, { maxblur: 0.012, aperture: 0.001 })
  post.composer.insertPass(corners, 1)
  post.composer.insertPass(lens, 2)
  post.composer.insertPass(new ShaderPass(grade), 5)
  Object.assign(post.bloom, { threshold: 1, radius: 0.7, strength: set.bloom })
  const retro = post.retro.uniforms
  retro.uBar.value = 0
  retro.uGrain.value = 0.018
  renderer.toneMappingExposure = set.exposure
  const top = words(width, height), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 3)
  const game = runner(), seam = Math.round((height * (1920 - SEAM)) / 1920)
  let under = 0
  function frame(t) {
    const now = split(t) ? seam : 0
    if (now !== under) {
      under = now
      post.setSize(width, height - under)
      cam.aspect = width / (height - under)
    }
    const part = (y, h) => { renderer.setViewport(0, y, width, h); renderer.setScissor(0, y, width, h) }
    renderer.setRenderTarget(null)
    renderer.setScissorTest(true)
    part(under, height - under)
    set.pose(cam, 0, t)
    lens.uniforms.focus.value = cam.userData.focus
    lens.uniforms.aperture.value = cam.userData.aperture
    lens.uniforms.aspect.value = cam.aspect
    retro.uFade.value = 1
    retro.uTime.value = t
    post.composer.render(0)
    if (under) {
      part(0, under)
      game.pose(t, width / under)
      renderer.render(game.scene, game.cam)
    }
    part(0, height)
    top.draw(t)
    renderer.autoClear = false
    renderer.render(top.scene, flat)
    renderer.autoClear = true
  }
  // mix.js has made the sound: pass it with --song
  return { cam, renderer, frame, audio: (song) => song ?? new ArrayBuffer(0) }
}
