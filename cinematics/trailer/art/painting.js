// Keep the painted surface flat as the camera moves. Light, dust and steam move independently.
import { T, node, slab, oval, form, rod, light, type, brass, finish, iron } from './workshop.js'

const paint = new T.Texture()
paint.colorSpace = T.SRGBColorSpace
paint.anisotropy = 8
export async function loadPainting() {
  paint.image = await new T.ImageLoader().loadAsync(new URL('./paintings/council.jpg', import.meta.url).href)
  paint.needsUpdate = true
}

export const size = [1.6, 0.9]
const vertexShader = `
varying vec2 place;
void main() {
  place = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`
const fragmentShader = `
uniform sampler2D paint;
uniform float time, alive, gain;
varying vec2 place;
const vec2 size = vec2(${size[0].toFixed(3)}, ${size[1].toFixed(3)});

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float fog(vec2 p) {
  return .52 * noise(p) + .27 * noise(p * 2.1 + 7.) + .14 * noise(p * 4.3 + 3.) + .07 * noise(p * 8.7);
}
void main() {
  vec2 uv = place / size + .5;
  vec3 c = texture2D(paint, clamp(uv, .002, .998)).rgb;

  // Clouds pass outside; the window light comes and goes over the table.
  float cloud = .5 + .5 * sin(time * 1.05 + 2.1);
  float lane = uv.x - .12 - .55 * max(.88 - uv.y, 0.);
  float beam = exp(-lane * lane / .058) * clamp(uv.y + .25, 0., 1.);
  c *= 1. + alive * (cloud - .35) * (.42 * beam + .16 * exp(-uv.x * uv.x / .3));

  // Dust in that light.
  for (int i = 0; i < 26; i++) {
    float k = float(i);
    vec2 at = vec2(.05 + .55 * hash(vec2(k, 1.)), .4 + .5 * hash(vec2(k, 2.)));
    at += vec2(.02 * sin(time * .4 + k) + .004 * time, .012 * sin(time * .55 + k * 2.));
    vec2 d = (uv - at) * size;
    float r = .0011 + .0013 * hash(vec2(k, 3.));
    c += alive * vec3(.2, .17, .12) * beam * cloud * (.55 + .45 * sin(time * 1.7 + k * 3.)) * smoothstep(r, r * .3, length(d));
  }

  // Steam off the coffee.
  float up = (uv.y - .487) / .32, over = (uv.x - .7135) / .155;
  if (up > 0. && up < 1.) {
    over += (noise(vec2(over * .8 + time * .06, up * 2. - time * .42)) - .5) * 1.1 * up;
    float wide = .13 + .25 * up;
    float puff = fog(vec2(over * 4. + 3., up * 2.6 - time * .62));
    puff = clamp((puff - .4) * 3., 0., 1.) * exp(-over * over / (wide * wide));
    puff *= smoothstep(0., .1, up) * pow(1. - up, 1.2) * alive;
    c = mix(c, vec3(.74, .67, .55), .8 * puff);
  }
  // The film's tone curve is hard on dark varnish: lift it beforehand.
  gl_FragColor = vec4(pow(c, vec3(.8)) * gain, 1.);
}`

export function painting(p, x, y, z) {
  const root = node(p, x, y, z)
  const uniforms = {
    paint: { value: paint },
    time: { value: 0 },
    alive: { value: 0 },
    gain: { value: 0.86 },
  }
  const canvas = form(root, new T.PlaneGeometry(...size), new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader }))
  canvas.castShadow = canvas.receiveShadow = false

  // A gilded frame in three steps, with the corners a council would pay for.
  const gold = finish(0xa8782c, 0.36, 0.82)
  const worn = finish(0x6d4a1c, 0.5, 0.7)
  const [w, h] = size
  for (const [out, width, thick, depth, m] of [
    [0.012, 0.024, 0.03, 0.012, worn],
    [0.052, 0.06, 0.062, 0.016, gold],
    [0.1, 0.04, 0.088, 0.012, gold],
    [0.128, 0.02, 0.06, 0.006, worn],
  ]) {
    for (const s of [-1, 1]) {
      slab(root, m, 0, s * (h / 2 + out), thick / 2 - 0.02, w + 2 * out + width, width, thick, depth)
      slab(root, m, s * (w / 2 + out), 0, thick / 2 - 0.02, width, h + 2 * out + width, thick, depth)
    }
  }
  for (const s of [-1, 1])
    for (const r of [-1, 1]) {
      const cx = s * (w / 2 + 0.07)
      const cy = r * (h / 2 + 0.07)
      oval(root, gold, cx, cy, 0.06, 0.034, 0.034, 0.022)
      for (let i = 0; i < 5; i++) {
        oval(root, gold, cx - s * (0.05 + 0.034 * i), cy, 0.056, 0.02 - 0.002 * i, 0.016 - 0.002 * i, 0.014)
        oval(root, gold, cx, cy - r * (0.05 + 0.034 * i), 0.056, 0.016 - 0.002 * i, 0.02 - 0.002 * i, 0.014)
      }
    }
  for (let i = -9; i <= 9; i++)
    for (const s of [-1, 1]) oval(root, gold, i * 0.07, s * (h / 2 + 0.07), 0.056, 0.011, 0.011, 0.009)
  type(root, 'HUMMER 1987', 0.3, 0.034, 0, -h / 2 - 0.185, 0.012, '#2a1f10', '#b08a45')

  // The picture lamp above it.
  rod(root, brass, 0.007, [0, h / 2 + 0.12, 0], [0, h / 2 + 0.25, 0.17])
  rod(root, brass, 0.019, [-0.3, h / 2 + 0.25, 0.18], [0.3, h / 2 + 0.25, 0.18])
  rod(root, iron, 0.012, [-0.28, h / 2 + 0.238, 0.185], [0.28, h / 2 + 0.238, 0.185])
  light(root, 0xffdca6, 0.5, 0, h / 2 + 0.2, 0.3)

  return (t, alive) => {
    uniforms.time.value = t
    uniforms.alive.value = alive
  }
}
