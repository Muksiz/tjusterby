// The Avant quattro sideways round a yard in the woods, in new snow at blue hour, its lamps sweeping the trees.
import { T, PI, form, node, lit, mist, motes, shot, surfaceMat, instances } from '../../trailer/art/workshop.js'
import { spruceGeometry, conifer } from '../../trailer/art/trees.js'
import { setupCinema } from '../../game-intro/film/setkit.js'
import { avantCar } from '../../../src/assets/vehicles/avant.js'
import { clamp, contact, ease, gameCar, hash, mix, puffs } from '../art.js'

// The light a lamp leaves in falling snow: brightest at the glass, gone at the far end and soft at the edges.
const beam = () => new T.ShaderMaterial({
  transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
  vertexShader: `varying float along; varying vec3 n, eye;
    void main(){ along=-position.y/8.; vec4 q=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); eye=-q.xyz; gl_Position=projectionMatrix*q; }`,
  fragmentShader: `varying float along; varying vec3 n, eye;
    void main(){ float soft=pow(abs(dot(normalize(n),normalize(eye))),2.5);
      gl_FragColor=vec4(1.,.9,.72,.6*soft*pow(1.-along,1.5));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
})

// round this circle, m and rad/s; the nose points into it by SLIP
const R = 10.5, SPIN = .98, SLIP = .62
export function avant(scene, ctx) {
  const { random } = ctx
  const cinema = setupCinema(scene, ctx, {
    sunAlt: -9, sunDir: [-.7, .32, -.62], clouds: .36, crisp: .35, fogColor: 0x6d83ad, fogDensity: .012, stars: .5, exposure: 1.1, envIntensity: .75, envGround: 0x8fa6cc,
    shadowSpan: 24, keyColor: 0xa9c0f2, keyIntensity: 1.7, skyIntensity: 1.5, skyGround: 0x8197c0, rimColor: 0x8fa9e0, rimIntensity: .6,
  })
  const snow = surfaceMat(0xd3e0f5, 'powder', 16, .88, .05)
  // (mirrored where it repeats: no seams)
  for (const k of ['map', 'bumpMap', 'roughnessMap']) if (snow[k]) { snow[k] = snow[k].clone(); snow[k].wrapS = snow[k].wrapT = T.MirroredRepeatWrapping; snow[k].needsUpdate = true }
  const land = new T.PlaneGeometry(150, 150, 420, 420).rotateX(-PI / 2), p = land.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), ring = Math.abs(d - R)
    // (the track it has worn, and the bank it has thrown up outside)
    const bank = .42 * Math.exp(-(((d - R - 3.4) / 1.1) ** 2)) * (.7 + .3 * Math.sin(Math.atan2(z, x) * 13))
    p.setY(i, clamp((d - 19) / 30) * (1.6 + 1.5 * Math.sin(x * .09) * Math.cos(z * .07)) + bank - .05 * Math.exp(-((ring / 1.9) ** 4)) + .025 * Math.sin(x * 2.1) * Math.sin(z * 1.7))
  }
  land.computeVertexNormals()
  form(scene, land, snow).castShadow = false
  for (const [r, w] of [[R - .95, .34], [R + .85, .36], [R - .6, .2], [R + 1.25, .22]]) {
    const o = form(scene, new T.RingGeometry(r - w / 2, r + w / 2, 160), new T.MeshStandardMaterial({ color: 0x8ea3c6, roughness: .5, transparent: true, opacity: .55, depthWrite: false }), 0, .035, 0)
    o.rotation.x = -PI / 2; o.castShadow = false
  }
  const fir = spruceGeometry(4), fc = fir.attributes.color
  for (let i = 0; i < fc.count; i++) { const b = fc.getY(i) * 5; fc.setXYZ(i, b * .74, b * .87, b) }
  instances(scene, fir, conifer, 430, o => { const a = random() * 6.283, d = 22 + 75 * random() ** 1.3; o.position.set(Math.cos(a) * d, clamp((d - 19) / 30) * .8 - .3, Math.sin(a) * d); o.scale.setScalar(7 + random() * 11); o.rotation.y = random() * 7 }).castShadow = false
  const car = node(scene), body = node(car), { wheels, damageMeshes, wheelRadius } = gameCar(body, avantCar).userData
  damageMeshes[4].material = lit(0xfff2d4, 3)
  const tail = damageMeshes[2].material = lit(0xff2418, 1.1)
  contact(car, 0, .05, 0, 6, 2.9, .7)
  for (const s of [-1, 1]) {
    const r = mist(car, 0xff2b20, -2.3, .74, s * .6, .9, .5, .5); r.material.blending = T.AdditiveBlending
  }
  // two headlamps, each with its own beam in the snowy air, and nothing of it on the ground
  const ray = beam()
  for (const s of [-1, 1]) {
    // (the lens as the model has it: avant.js, src/assets/vehicles/)
    const x = 2.19, y = .61, z = s * .575
    const cone = form(body, new T.CylinderGeometry(.045, .52, 8, 40, 1, true).translate(0, -4, 0), ray, x, y, z)
    cone.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), new T.Vector3(1, .03, s * .1).normalize())
    cone.castShadow = cone.receiveShadow = false
    const glare = mist(body, 0xfff3da, x + .05, y, z, .42, .32, .9); glare.material.blending = T.AdditiveBlending
  }
  const turn = t => .7 - SPIN * t, slip = t => SLIP + .12 * Math.sin(t * 1.7), rad = t => R + .35 * Math.sin(t * 1.3)
  // where the car is, and which way it points (going round clockwise seen from above is towards -angle)
  const pose = t => { const a = turn(t), r = rad(t); return [Math.cos(a) * r, Math.sin(a) * r, a + PI / 2 - slip(t)] }
  // snow off the wheels: thrown outwards in sheets, and a cloud of it left hanging in the air
  const N = 3400, snowing = puffs(scene, N, 0xe4edfc, (i, t) => {
    const cloud = i % 4 === 0, life = cloud ? 2.1 : .85, born = -2 + i / N * 8, age = t - born
    if (age < 0 || age > life) return null
    const [x, z, h] = pose(born), a = turn(born), fx = i % 3 ? -1.35 : 1.25, side = (hash(i, 6) < .5 ? -1 : 1) * .72
    // (ahead of the car and to its right, as it lies on the ground)
    const wx = x - Math.cos(h) * fx + Math.sin(h) * side, wz = z - Math.sin(h) * fx - Math.cos(h) * side
    const out = (cloud ? 2.4 : 6.5) * (.35 + hash(i, 1)), along = (cloud ? 1.5 : 4.5) * hash(i, 2), k = cloud ? (1 - Math.exp(-age * 2.2)) / 2.2 : age
    const y = .1 + (cloud ? .75 + .7 * hash(i, 3) : 3.9 * hash(i, 3)) * k - (cloud ? 0 : 4.6) * age * age
    if (y < 0) return null
    return [wx + (Math.cos(a) * out + Math.sin(a) * along) * k, y, wz + (Math.sin(a) * out - Math.cos(a) * along) * k, cloud ? .9 + age * 2 : .09 + .3 * hash(i, 4) + age * .5, (cloud ? .2 : .6) * (1 - age / life) ** 1.3]
  })
  const flakes = motes(scene, 0xe2ecff, .05, 1400, (i, t) => [hash(i, 1) * 50 - 25, (hash(i, 2) * 14 + 140 - t * 1.1) % 14, hash(i, 3) * 50 - 25 + Math.sin(t + i) * .4])
  return (cam, _u, t) => {
    cinema.update(cam, t)
    const [x, z, h] = pose(t), d = 10.3 * t
    car.position.set(x, .02, z); car.rotation.y = -h + PI
    body.rotation.set(-.045 - .012 * Math.sin(t * 8), 0, .01 * Math.sin(t * 11))
    wheels.forEach((w, i) => { w.userData.spin.rotation.z = -d * (i % 2 ? 1.5 : 1) / wheelRadius; if (w.position.x > 0) w.rotation.y = -.45 - .08 * Math.sin(t * 3) })
    tail.color.setHex(0xff2418).multiplyScalar(1.1)
    snowing(t); flakes(t)
    ctx.key.target.position.set(0, 0, 0)
    // near the snow inside the circle: it comes at the camera, sweeps by, and goes round
    const k = ease(t, 0, 5.3)
    shot(cam, [mix(-1.5, 1.8, k), mix(2.3, 2.9, k), mix(1.5, 3.2, k)], [x * .94, .72, z * .94], mix(40, 46, k), .02 * Math.sin(t * 2))
  }
}
