// Rain at night under street lamps: streaks, splashes and drips, all worked out in the shaders from the film's clock (no
// state carried from frame to frame, so any frame renders the same alone).
//
// - Streaks: each drop is a thin quad along its fall, as long as the drop travels while the shutter is open, turned
//   across the line of sight. A far drop keeps at least a pixel's width and gets fainter in step, so the distance does
//   not shimmer. Drops are lit by the lamps: dimly from the side, brightly when the lamp is behind them (water scatters
//   light forward), which is what makes rain glitter in a lamp's cone at night.
// - Splashes: where drops land, a ring spreads and fades on the wet ground, and a few droplets jump up from it.
// - Drips: drops running off the edges of roofs and canopies, falling the short way to the ground.
import { T } from './workshop.js'

const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

const lighting = `
uniform vec3 lamps[LAMPS];
uniform vec3 lampColor, sky;
uniform float lampPower;
// The light a drop at w sends towards the eye: the sky's dull glow, and each lamp's, strongest seen against the lamp.
vec3 shine(vec3 w) {
  vec3 c = sky;
  vec3 look = normalize(w - cameraPosition);
  for (int i = 0; i < LAMPS; i++) {
    vec3 l = lamps[i] - w;
    float d2 = dot(l, l);
    float facing = max(dot(look, l * inversesqrt(d2)), 0.);
    c += lampColor * lampPower * (.18 + 2.6 * pow(facing, 6.) + 9. * pow(facing, 60.)) / (1. + d2 * .9);
  }
  return c;
}`

const streakVertex = `
attribute vec4 seed;   // x and z where it falls, the phase of its fall, its size
attribute vec2 corner; // across (-1 to 1) and along (0 to 1) the streak
uniform float time, top, height, speed, shutter, fade;
uniform vec2 wind;
varying vec2 vCorner;
varying vec3 vLight;
varying float vAlpha;
${lighting}
void main() {
  float fall = speed * (.72 + .52 * seed.w);
  vec3 v = vec3(wind.x, -fall, wind.y);
  float period = height / fall;
  float k = fract(seed.z + time / period);
  vec3 head = vec3(seed.x, top, seed.y) + v * (k * period) - vec3(wind.x, 0., wind.y) * (period * .5);
  vec3 axis = normalize(v);
  float len = length(v) * shutter * (.8 + .4 * seed.w);
  vec3 mid = head - axis * len * .5;
  vec3 toEye = cameraPosition - mid;
  float dist = length(toEye);
  vec3 across = normalize(cross(axis, toEye));
  // at least a pixel and a bit wide at any distance (projectionMatrix[1][1] is 1 / tan(fov / 2))
  float pixel = 2.4 * dist / (projectionMatrix[1][1] * fade);
  float width = max(.0035 * (.7 + .6 * seed.w), pixel);
  vAlpha = (.0035 * (.7 + .6 * seed.w)) / width;
  vec3 w = mid + axis * (corner.y - .5) * len + across * corner.x * width;
  vCorner = corner;
  vLight = shine(mid);
  vAlpha *= smoothstep(.8, 3.2, dist) * exp(-dist * .022);
  vAlpha *= smoothstep(0., .04, k) * (1. - smoothstep(.96, 1., k));
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`
const streakFragment = `
varying vec2 vCorner;
varying vec3 vLight;
varying float vAlpha;
uniform float strength;
void main() {
  float across = 1. - vCorner.x * vCorner.x;
  float along = sin(3.14159 * vCorner.y) * (.55 + .45 * vCorner.y);
  float a = across * across * along * vAlpha * strength;
  gl_FragColor = vec4(vLight * a, a);
}`

const splashVertex = `
attribute vec4 seed;   // x, z, phase, size
attribute vec3 corner; // the ring's quad (x, z in -1 to 1) when corner.z = 0; else droplet corner.z - 1 of four
uniform float time, rate, ground;
varying vec2 vCorner;
varying vec3 vLight;
varying float vAge, vKind;
${lighting}
void main() {
  float life = rate * (.75 + .5 * seed.w);
  float k = fract(seed.z + time / life);
  // a splash lasts its first tenth of the cycle at most: most of the time the spot is still
  float age = k * life / .32;
  vAge = age;
  vec3 at = vec3(seed.x, ground, seed.y);
  vec3 w;
  if (corner.z < .5) {
    vKind = 0.;
    float r = (.02 + .11 * sqrt(clamp(age, 0., 1.))) * (.7 + .6 * seed.w);
    w = at + vec3(corner.x * r, .004, corner.y * r);
    vCorner = corner.xy;
  } else {
    // a droplet thrown up and out, falling back in about a sixth of a second
    vKind = 1.;
    float i = corner.z - 1.;
    float ang = i * 1.5708 + seed.z * 40.;
    float tt = age * .32 * life;
    vec3 out1 = vec3(cos(ang), 0., sin(ang)) * (.35 + .25 * fract(seed.z * 13. + i * .37));
    vec3 c = at + out1 * tt + vec3(0., 1.15 * tt - 4.9 * tt * tt, 0.);
    vec3 toEye = normalize(cameraPosition - c);
    vec3 right = normalize(cross(vec3(0., 1., 0.), toEye));
    vec3 up = cross(toEye, right);
    float s = .006 * (.7 + .6 * seed.w);
    w = c + (right * corner.x + up * corner.y) * s;
    vCorner = corner.xy;
    if (age > .55 || c.y < ground) w = vec3(0.);
  }
  if (age > 1.) w = vec3(0.);
  vLight = shine(at + vec3(0., .05, 0.));
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`
const splashFragment = `
varying vec2 vCorner;
varying vec3 vLight;
varying float vAge, vKind;
uniform float strength;
void main() {
  float a;
  if (vKind < .5) {
    float r = length(vCorner);
    float rim = smoothstep(.72, .9, r) * smoothstep(1., .9, r);
    a = rim * (1. - vAge) * (1. - vAge) * .55;
  } else {
    a = smoothstep(1., .2, length(vCorner)) * .8;
  }
  a *= strength;
  gl_FragColor = vec4(vLight * a, a);
}`

function quads(n, corners, fill) {
  const g = new T.InstancedBufferGeometry()
  const verts = [], index = []
  corners.forEach((quad, q) => {
    for (const c of quad) verts.push(...c)
    index.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3)
  })
  g.setAttribute('corner', new T.Float32BufferAttribute(verts, corners[0][0].length))
  g.setIndex(index)
  const seed = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) seed.set(fill(i), i * 4)
  g.setAttribute('seed', new T.InstancedBufferAttribute(seed, 4))
  g.instanceCount = n
  return g
}

// rain(p, { boxes, ground, lamps, edges, … }): boxes are [x0, x1, z0, z1, drops] the rain falls in, from `top` down to
// the ground; lamps the lamps' points; edges [[x0, z0], [x1, z1], y, drips] the edges it runs off. Returns
// update(t, camera).
export function rain(p, o) {
  const {
    boxes,
    ground = 0,
    top = 14,
    lamps,
    lampColor = 0xffd59c,
    lampPower = 1,
    sky = 0x0c1018,
    speed = 8.5,
    wind = [0.7, 0.25],
    shutter = 1 / 48,
    splashes = [],
    edges = [],
    seed = 7,
  } = o
  const r = rnd(seed)
  const shared = {
    lamps: { value: lamps.map((l) => new T.Vector3(...l)) },
    lampColor: { value: new T.Color(lampColor) },
    lampPower: { value: lampPower },
    sky: { value: new T.Color(sky) },
    time: { value: 0 },
    fade: { value: 540 },
  }
  const defines = { LAMPS: lamps.length }
  const blend = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, fog: false }

  const streakQuad = [[[-1, 0], [1, 0], [1, 1], [-1, 1]]]
  const streakMat = (h, t0, strength) =>
    new T.ShaderMaterial({
      defines,
      uniforms: {
        ...shared,
        top: { value: t0 },
        height: { value: h },
        speed: { value: speed },
        shutter: { value: shutter },
        wind: { value: new T.Vector2(...wind) },
        strength: { value: strength },
      },
      vertexShader: streakVertex,
      fragmentShader: streakFragment,
      ...blend,
    })
  const meshes = []
  const drops = []
  for (const [x0, x1, z0, z1, n] of boxes) for (let i = 0; i < n; i++) drops.push([x0 + r() * (x1 - x0), z0 + r() * (z1 - z0), r(), r()])
  meshes.push(new T.Mesh(quads(drops.length, streakQuad, (i) => drops[i]), streakMat(top - ground, top, 0.82)))
  // drips off the edges: short falls, bigger, slower to start
  const drips = []
  for (const [[ax, az], [bx, bz], _y, n] of edges)
    for (let i = 0; i < n; i++) {
      const k = r()
      drips.push([ax + (bx - ax) * k, az + (bz - az) * k, r(), 0.6 + 0.4 * r()])
    }
  if (drips.length) {
    const h = edges[0][2] - ground
    meshes.push(new T.Mesh(quads(drips.length, streakQuad, (i) => drips[i]), streakMat(h, edges[0][2], 0.75)))
  }
  // splashes on the ground
  const spots = []
  for (const [x0, x1, z0, z1, n] of splashes) for (let i = 0; i < n; i++) spots.push([x0 + r() * (x1 - x0), z0 + r() * (z1 - z0), r(), r()])
  if (spots.length) {
    const ring = [[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]]
    const droplets = [1, 2, 3, 4].map((d) => [[-1, -1, d], [1, -1, d], [1, 1, d], [-1, 1, d]])
    meshes.push(
      new T.Mesh(
        quads(spots.length, [ring, ...droplets], (i) => spots[i]),
        new T.ShaderMaterial({
          defines,
          uniforms: { ...shared, rate: { value: 0.55 }, ground: { value: ground }, strength: { value: 0.55 } },
          vertexShader: splashVertex,
          fragmentShader: splashFragment,
          ...blend,
        }),
      ),
    )
  }
  for (const m of meshes) {
    m.frustumCulled = false
    m.renderOrder = 5
    p.add(m)
  }
  return (t, cam) => {
    shared.time.value = t
    // the height of the picture in pixels, for the drops' least width
    if (cam) shared.fade.value = 540 * (cam.zoom || 1)
  }
}
