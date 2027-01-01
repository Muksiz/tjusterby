// The map as it came to be: the real roads round Tjusterby, which the game has from OpenStreetMap, draw themselves out from the
// village in light; then the land rises under them, and the woods and the houses, all where they stand in the game
// (public/map/main/roads.json, public/story/land.bin and map.webp).
import { T, PI, form, finish, instances, shot, slab, motes } from '../../trailer/art/workshop.js'
import { loadPack, gridAt } from '../../../src/story/pack.js'
import { setupInteriorCinema } from '../../game-intro/film/setkit.js'
import { ease, hash, mix, photo, pop } from '../art.js'

// scene metres to a board unit, the village, how much the heights are drawn up
const K = .02, HOME = [937, 506], TALL = 2.1
const glowing = `
  attribute float far; varying float vFar; uniform float front;
  void main(){ vFar=far; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`

export async function kartan(scene, ctx) {
  const { key, rim, sky, onDrop } = ctx
  setupInteriorCinema(scene, ctx, { exposure: 1.02, far: 300 })
  scene.background = new T.Color(0x070b12)
  scene.fog = new T.FogExp2(0x070b12, .011)
  const [land, net, map] = await Promise.all([loadPack('/story/land.bin'), fetch('/map/main/roads.json').then(r => r.json()), photo('/story/map.webp')])
  const H = gridAt(land.meta.height, land.arrays.height, .01), { G } = land.meta
  const X = x => (x - HOME[0]) * K, Z = z => (z - HOME[1]) * K, Y = (x, z) => Math.max(-.35, H(x, z)) * K * TALL
  const reach = (x, z) => Math.hypot(x - HOME[0], z - HOME[1]) * K
  const wave = { value: 0 }, front = { value: 0 }

  // ---------- the land: dark as a screen until the colour reaches it ----------
  const w = G.w, h = G.h, nx = 480, nz = 384, geo = new T.PlaneGeometry(w * K, h * K, nx, nz).rotateX(-PI / 2), p = geo.attributes.position
  const cx = X(G.x0 + w / 2), cz = Z(G.z0 + h / 2)
  for (let i = 0; i < p.count; i++) p.setY(i, Y((p.getX(i) + cx) / K + HOME[0], (p.getZ(i) + cz) / K + HOME[1]))
  geo.computeVertexNormals()
  const soil = finish(0xffffff, .88, 0, { map })
  soil.onBeforeCompile = s => {
    Object.assign(s.uniforms, { wave, front })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wave; varying vec2 at;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec2 w0=(modelMatrix*vec4(position,1.)).xz; at=w0; float up=smoothstep(0.,2.6,wave-length(w0));
        transformed.y*=up*(1.+.5*sin(up*3.14159));`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float wave,front; varying vec2 at;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float d=wave-length(at), shown=smoothstep(0.,1.1,d);
        vec2 q=abs(fract(at/1.)-.5), fw=fwidth(at/1.); float grid=max(smoothstep(.5-fw.x*1.4,.5,q.x),smoothstep(.5-fw.y*1.4,.5,q.y));
        vec3 blank=vec3(.007,.014,.022)+vec3(.02,.06,.075)*grid*smoothstep(0.,6.,front-length(at)+5.);
        diffuseColor.rgb=mix(blank,diffuseColor.rgb*1.18,shown);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=vec3(1.,.62,.24)*.9*exp(-pow(d*1.8-.5,2.))*step(.001,wave);`)
  }
  const ground = form(scene, geo, soil, cx, 0, cz)
  ground.castShadow = false
  // (the edge of the board, and the floor far under it)
  const edge = finish(0x3a2c20, .6), low = -1.3
  for (const s of [-1, 1]) { slab(scene, edge, cx, low / 2 - .02, cz + s * h * K / 2, w * K + .5, -low, .25); slab(scene, edge, cx + s * w * K / 2, low / 2 - .02, cz, .25, -low, h * K + .5) }

  // ---------- the roads, as ribbons that know how far from the village they are ----------
  const wide = { motorvag: 15, vag: 7.5, ramp: 6, grus: 4.6, sten: 5 }
  const pos = [], far = [], col = []
  const ribbon = (pts, half, tone, lift) => {
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az)
      if (!l || l > 90) continue
      const ox = -(bz - az) / l * half, oz = (bx - ax) / l * half, a = reach(ax, az), b = reach(bx, bz)
      const q = [[ax + ox, az + oz, a], [ax - ox, az - oz, a], [bx + ox, bz + oz, b], [bx - ox, bz - oz, b]]
      for (const k of [0, 2, 1, 1, 2, 3]) { const [x, z, d] = q[k]; pos.push(X(x), Y(x, z) + lift, Z(z)); far.push(d); col.push(tone) }
    }
  }
  for (const s of Object.values(net.segs)) { const pts = s.pts.filter((_, i) => i % 3 === 0 || i === s.pts.length - 1).map(q => [q[0], q[1]]); ribbon(pts, (wide[s.type] ?? 6) / 2, s.type === 'motorvag' ? 1 : s.type === 'grus' ? .35 : .6, .035) }
  for (const l of land.meta.lanes) ribbon(l.line.filter((_, i) => i % 2 === 0), 1.5, .2, .025)
  const roads = new T.BufferGeometry()
  roads.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); roads.setAttribute('far', new T.Float32BufferAttribute(far, 1)); roads.setAttribute('tone', new T.Float32BufferAttribute(col, 1))
  const light = new T.ShaderMaterial({
    uniforms: { front, wave }, side: T.DoubleSide, transparent: true, depthWrite: false,
    // (flat until the land has risen)
    vertexShader: glowing.replace('uniform float front;', 'attribute float tone; varying float vTone; uniform float front,wave;')
      .replace('vFar=far;', 'vFar=far; vTone=tone; vec3 q=position; float up=smoothstep(0.,2.6,wave-far); q.y=mix(.03,q.y*(1.+.5*sin(up*3.14159))+.012,up);').replace('vec4(position,1.)', 'vec4(q,1.)'),
    fragmentShader: `varying float vFar,vTone; uniform float front,wave;
      void main(){ float d=front-vFar; if(d<0.) discard;
        vec3 line=mix(vec3(.02,.3,.62),vec3(1.,.36,.05),smoothstep(.36,.58,vTone))*(.4+vTone*.75);
        line+=vec3(1.,.8,.5)*2.4*exp(-d*3.2);
        vec3 paved=mix(vec3(.62,.55,.42),vec3(.5,.52,.55),smoothstep(.3,.5,vTone));
        float laid=smoothstep(.3,2.4,wave-vFar);
        gl_FragColor=vec4(mix(line,paved,laid),mix(1.,.9,laid));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const net3 = new T.Mesh(roads, light)
  net3.renderOrder = 2
  scene.add(net3)

  // ---------- the houses and the woods, in turn as the colour comes by ----------
  const o = new T.Object3D(), c = new T.Color()
  const body = new T.BoxGeometry().translate(0, .5, 0)
  const roof = new T.BufferGeometry()
  roof.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, .5, .5, 0, .5, .5, 1, 0, -.5, 0, .5, .5, 1, 0, -.5, 1, 0, .5, 0, -.5, -.5, 0, -.5, -.5, 1, 0, .5, 0, -.5, -.5, 1, 0, .5, 1, 0, .5, 0, .5, .5, 0, -.5, .5, 1, 0, -.5, 0, -.5, -.5, 0, .5, -.5, 1, 0], 3))
  roof.computeVertexNormals()
  const houses = land.meta.houses.map(([x, z, W, D, h, rh, a, wall, top]) => ({ x, z, W, D, h, rh: rh > 0 ? rh : D * .42, flat: h > 7 && rh <= 0, a, wall, top, d: reach(x, z) }))
  const S = K * 1.55, mat = finish(0xffffff, .8)
  const walls = instances(scene, body, mat, houses.length, (_, i) => c.setHex(houses[i].wall)), tops = instances(scene, roof, finish(0xffffff, .7, 0, { side: T.DoubleSide }), houses.length, (_, i) => c.setHex(houses[i].top >= 0 ? houses[i].top : 0x6a4038))
  const t0 = land.arrays.trees, trees = []
  for (let i = 0; i < t0.length; i += 5) trees.push({ x: t0[i], z: t0[i + 1], kind: t0[i + 2], s: t0[i + 3], d: reach(t0[i], t0[i + 1]) })
  // (the baked woods are sparse out here: the map's own dark green is filled in)
  { const c2 = document.createElement('canvas'), g = c2.getContext('2d', { willReadFrequently: true }), W = c2.width = 682, HH = c2.height = 546
    g.drawImage(map.image, 0, 0, W, HH); const d = g.getImageData(0, 0, W, HH).data
    for (let i = 0; i < 60000 && trees.length < 26000; i++) { const u = hash(i, 1), v = hash(i, 2), k = 4 * (Math.floor(v * HH) * W + Math.floor(u * W)), [r, gg, b] = [d[k], d[k + 1], d[k + 2]]
      if (r < 105 && gg > r + 12 && b < gg - 20) { const x = G.x0 + u * w, z = G.z0 + v * h; trees.push({ x, z, kind: i % 5 ? 0 : 1, s: .8 + .5 * hash(i, 3), d: reach(x, z) }) } } }
  const wood = instances(scene, new T.ConeGeometry(.5, 1, 6).translate(0, .5, 0), finish(0xffffff, .95, 0, { flatShading: true }), trees.length, (_, i) => c.setHex([0x2c5a34, 0x3f7440, 0x55864a][Math.floor(hash(i, 7) * 3)]).multiplyScalar(.9))
  for (const m of [walls, tops, wood]) m.frustumCulled = false
  const grown = d => pop(wave.value - d, .5, 2.2)
  function raise() {
    const hide = k => k <= .01
    houses.forEach((q, i) => {
      const k = grown(q.d), y = Y(q.x, q.z)
      o.position.set(X(q.x), hide(k) ? -50 : y, Z(q.z)); o.rotation.set(0, q.a, 0)
      o.scale.set(q.W * S, Math.max(.0001, q.h * S * k), q.D * S); o.updateMatrix(); walls.setMatrixAt(i, o.matrix)
      o.position.y += q.h * S * k; o.scale.set(q.W * S * 1.1, q.flat ? .0001 : Math.max(.0001, q.rh * S * k), q.D * S * 1.14); o.updateMatrix(); tops.setMatrixAt(i, o.matrix)
    })
    o.rotation.set(0, 0, 0)
    trees.forEach((q, i) => {
      const k = grown(q.d + .5 * hash(i, 5)), s = q.s * K
      o.position.set(X(q.x), hide(k) ? -50 : Y(q.x, q.z), Z(q.z)); o.scale.set(s * 7, Math.max(.0001, s * 13 * k), s * 7); o.updateMatrix(); wood.setMatrixAt(i, o.matrix)
    })
    for (const m of [walls, tops, wood]) m.instanceMatrix.needsUpdate = true
  }

  key.color.set(0xffe2b8); key.position.set(-38, 30, -26); key.castShadow = true
  key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -.0004; key.shadow.normalBias = .02
  Object.assign(key.shadow.camera, { left: -34, right: 34, top: 30, bottom: -30, near: 1, far: 140 }); key.shadow.camera.updateProjectionMatrix()
  rim.color.set(0x6fb4ff); rim.position.set(30, 14, 30)
  sky.color.set(0xbcd6ff); sky.groundColor.set(0x4a5a3a)
  const dust = motes(scene, 0xffd9a0, .03, 500, (i, t) => [hash(i, 1) * 30 - 8, .6 + hash(i, 2) * 6 + .2 * Math.sin(t + i), hash(i, 3) * 26 - 8])
  onDrop(() => light.dispose())

  return (cam, _u, t) => {
    front.value = .2 + 2.2 * t + 1.55 * t * t
    wave.value = t < 2.6 ? 0 : 1.1 * (t - 2.6) + 2.9 * (t - 2.6) ** 2
    raise()
    dust(t)
    const day = ease(t, 2.6, 4.6)
    key.intensity = mix(.1, 3.3, day); sky.intensity = mix(.12, .95, day); rim.intensity = mix(.1, .5, day)
    const k = ease(t, -.4, 7.8), turn = mix(-.5, .42, k), back = mix(3.6, 25, k ** 1.25), up = mix(1.5, 15.5, k ** 1.15)
    const tx = mix(.2, 7.6, k), tz = mix(.1, 5.2, k)
    shot(cam, [tx - Math.sin(turn) * back, up, tz + Math.cos(turn) * back], [tx, mix(.1, -.4, k), tz - .4], mix(46, 38, k))
  }
}
