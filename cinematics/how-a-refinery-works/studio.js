// The studio round the model: warm soft light, a lens with a short depth of field, a camera that follows keys, and the
// lettering laid over the picture. Everything is worked out from the film's time alone.
import * as T from 'three'
import '@fontsource/alfa-slab-one/latin-400.css'
import '@fontsource/rubik/latin-600.css'

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x))
export const ramp = (t, a, b) => ease((t - a) / (b - a))
export const mix = (a, b, k) => a + (b - a) * k
export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// keys: [t, ...values], in order. A smooth curve through them that never swings past one (Fritsch and Carlson)
export function track(keys) {
  const n = keys.length, w = keys[0].length - 1, slope = []
  for (let i = 0; i < n; i++) {
    slope.push(Array.from({ length: w }, (_, j) => {
      if (!i || i === n - 1) return 0
      const h0 = keys[i][0] - keys[i - 1][0], h1 = keys[i + 1][0] - keys[i][0]
      const a = (keys[i][j + 1] - keys[i - 1][j + 1]) / h0, b = (keys[i + 1][j + 1] - keys[i][j + 1]) / h1
      return a * b <= 0 ? 0 : (3 * (h0 + h1)) / ((2 * h1 + h0) / a + (h1 + 2 * h0) / b)
    }))
  }
  return t => {
    if (t <= keys[0][0]) return keys[0].slice(1)
    if (t >= keys[n - 1][0]) return keys[n - 1].slice(1)
    let i = 0
    while (t >= keys[i + 1][0]) i++
    const h = keys[i + 1][0] - keys[i][0], u = (t - keys[i][0]) / h, u2 = u * u, u3 = u2 * u
    return slope[i].map((m, j) =>
      (2 * u3 - 3 * u2 + 1) * keys[i][j + 1] + (u3 - 2 * u2 + u) * h * m + (3 * u2 - 2 * u3) * keys[i + 1][j + 1] + (u3 - u2) * h * slope[i + 1][j])
  }
}

const NEAR = 0.2, FAR = 420
function lens(renderer, width, height) {
  const target = new T.WebGLRenderTarget(width, height, {
    type: T.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter,
    depthTexture: new T.DepthTexture(width, height, T.FloatType),
  })
  const uniforms = {
    picture: { value: target.texture }, depth: { value: target.depthTexture }, clock: { value: 0 },
    focus: { value: 10 }, iris: { value: 0 }, light: { value: 1 }, shape: { value: width / height },
  }
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms, depthTest: false,
    vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 st;uniform sampler2D picture,depth;uniform float clock,focus,iris,light,shape;
    float metres(vec2 p){float d=texture2D(depth,p).r;return ${(NEAR * FAR).toFixed(3)}/(${FAR.toFixed(1)}-${(FAR - NEAR).toFixed(1)}*d);}
    float blur(float d){return min(.012,iris*abs(1./focus-1./d));}
    void main(){
      float here=metres(st),mine=blur(here);
      float spin=fract(sin(dot(st,vec2(812.3,297.1)))*4358.5)*6.283;
      vec3 sum=texture2D(picture,st).rgb;float total=1.;
      for(int i=1;i<30;i++){
        float r=sqrt(float(i)/30.)*.012,a=float(i)*2.39996+spin;
        vec2 p=st+vec2(cos(a),sin(a)*shape)*r;
        float d=metres(p),b=blur(d);
        if(d>here)b=min(b,mine);
        float w=smoothstep(r-.0015,r+.0005,b);
        sum+=min(texture2D(picture,p).rgb,vec3(6.))*w;total+=w;
      }
      vec3 rgb=sum/total;
      vec3 glow=textureLod(picture,st,4.).rgb*.5+textureLod(picture,st,6.).rgb*.5;
      rgb+=max(glow-.95,0.)*.5;
      vec2 o=st-.5;
      float grain=fract(sin(dot(st,vec2(1653.2,369.71))+clock)*43758.5)-.5;
      rgb*=vec3(1.1,1.12,1.13)*(1.-.5*dot(o,o))*(1.+.03*grain)*light;
      gl_FragColor=vec4(rgb,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }))
  const flat = new T.Camera()
  return (scene, cam, t, { focus, iris, light }) => {
    Object.assign(uniforms.clock, { value: (t * 57) % 97 })
    uniforms.focus.value = focus
    uniforms.iris.value = iris
    uniforms.light.value = light
    renderer.setRenderTarget(target)
    renderer.clear()
    renderer.render(scene, cam)
    renderer.setRenderTarget(null)
    renderer.clear()
    renderer.render(quad, flat)
  }
}

// a room of big soft lamps, for what shines to mirror
function room(renderer) {
  const s = new T.Scene(), g = new T.BoxGeometry()
  const lamp = (c, k, p, d) => {
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide }))
    m.position.set(...p)
    m.scale.set(...d)
    s.add(m)
  }
  lamp(0xe2d3b8, 0.75, [0, 0, 0], [40, 24, 40])
  lamp(0xfff2dc, 7, [-9, 11.4, 6], [12, 0.2, 7])
  lamp(0xffe2b8, 4, [19, 5, 9], [0.2, 9, 5])
  lamp(0xdfeaff, 3.4, [-19, 3, 4], [0.2, 8, 7])
  lamp(0xfff2dc, 2.4, [3, 7, 19.5], [16, 3, 0.2])
  lamp(0x5a3a26, 0.5, [0, -11.6, 0], [40, 0.4, 40])
  const pm = new T.PMREMGenerator(renderer), map = pm.fromScene(s, 0.03).texture
  pm.dispose()
  return map
}

function lettering(renderer, width, height) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height }), c = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map, transparent: true, depthTest: false, toneMapped: false }))
  const flat = new T.Camera()
  // (painted on a field of 1280 by 720)
  return paint => {
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, width, height)
    c.setTransform(width / 1280, 0, 0, height / 720, 0, 0)
    c.globalAlpha = 1
    if (!paint(c)) return
    map.needsUpdate = true
    renderer.render(quad, flat)
  }
}

export async function studio(width, height) {
  await Promise.all(['600 44px Rubik', '74px "Alfa Slab One"'].map(f => document.fonts.load(f).catch(() => {})))
  const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
  renderer.setPixelRatio(1)
  renderer.setSize(width, height)
  renderer.autoClear = false
  renderer.toneMapping = T.NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, width / height, NEAR, FAR)
  scene.environment = room(renderer)
  scene.environmentIntensity = 0.62
  // One lamp over the whole table, so that no shadow swims when the camera moves
  const key = new T.DirectionalLight(0xfff5e8, 2.6)
  key.position.set(-28, 62, 46)
  key.target.position.set(6, 0, 0)
  key.castShadow = true
  key.shadow.mapSize.set(8192, 3072)
  key.shadow.radius = 5
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.05
  Object.assign(key.shadow.camera, { left: -84, right: 84, top: 30, bottom: -26, near: 10, far: 170 })
  scene.add(key, key.target)
  const photograph = lens(renderer, width, height), letters = lettering(renderer, width, height)
  return { renderer, scene, cam, photograph, letters }
}
