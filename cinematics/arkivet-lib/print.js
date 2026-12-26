// The archive's rostrum camera. Paint on a 1280 × 720 field, then photograph the cel through a worn print.
import * as THREE from 'three'
import '@fontsource/alfa-slab-one/latin-400.css'
import '@fontsource/rubik/latin-600.css'

export const blue = '#1f4f9c',
  paper = '#f1e6c8',
  orange = '#e0762c',
  gold = '#d9a62e'
export const brown = '#4a2f20',
  oil = '#17130f',
  red = '#bc372a'
export const clamp = t => Math.max(0, Math.min(1, t))
export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function at(c, x, y, scale, angle, draw) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(scale, scale)
  draw()
  c.restore()
}
export function box(c, ink, x, y, w, h) {
  c.fillStyle = ink
  c.fillRect(x, y, w, h)
}
export function oval(c, ink, x, y, w, h = w, angle = 0) {
  c.fillStyle = ink
  c.beginPath()
  c.ellipse(x, y, w, h, angle, 0, 2 * Math.PI)
  c.fill()
}
export function shape(c, ink, path) {
  c.fillStyle = ink
  c.fill(new Path2D(path))
}
export function type(c, text, x, y, size, ink = blue, title = false, width = 1120) {
  c.font = title ? size + 'px "Alfa Slab One"' : '600 ' + size + 'px Rubik'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = ink
  c.fillText(text, x, y, width)
}
export function card(c, title, subtitle, t) {
  box(c, paper, -8, -8, 1296, 736)
  // Two strips of blue enamel and a folded orange strip make the N.
  at(c, 640, 240, 1, 0, () => {
    for (const side of [-1, 1]) {
      const slide = 800 * (1 - clamp(t * 6)) ** 2
      box(c, blue, side * 52 - 20, -76 + side * slide, 40, 152)
    }
    if (t >= 0.16) shape(c, orange, 'M-72 -76H-22L72 76H22Z')
  })
  if (t >= 0.16) type(c, title, 640, 409, 78, blue, true)
  if (t >= 0.5) type(c, subtitle, 640, 514, 48, brown)
}
export function caption(c, lines) {
  lines.forEach((s, i) => {
    const y = 632 - (lines.length - 1 - i) * 62
    c.font = '600 44px Rubik'
    const w = Math.min(1140, c.measureText(s).width + 44)
    box(c, blue, 640 - w / 2, y - 31, w, 62)
    type(c, s, 640, y, 44, paper)
  })
}
export function stamp(c, text, t) {
  if (t < 0) return
  at(c, 640, 355, 1 + 2 * (1 - clamp(t * 6)) ** 2, -0.145, () => {
    box(c, red, -492, -84, 984, 168)
    box(c, paper, -482, -74, 964, 148)
    type(c, text, 0, 6, 89, red, true, 920)
    const rnd = random(63)
    for (let i = 0; i < 1650; i++) box(c, paper, rnd() * 984 - 492, rnd() * 168 - 84, 1 + rnd() * 5, 2)
  })
}
export async function rostrum({ width, height }, cuts, paint) {
  await Promise.all(['600 44px Rubik', '78px "Alfa Slab One"'].map(f => document.fonts.load(f)))
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  const c = canvas.getContext('2d', { alpha: false })
  const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true })
  renderer.setSize(width, height)
  const cel = new THREE.CanvasTexture(canvas)
  cel.generateMipmaps = false
  cel.minFilter = THREE.LinearFilter
  const uniforms = { picture: { value: cel }, seed: { value: 0 } }
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: 'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
      uniform sampler2D picture;
      uniform float seed;
      varying vec2 v;
      void main(){
        vec3 p=fract(vec3(gl_FragCoord.xy,seed)*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);
        float grain=fract((p.x+p.y)*p.z)-.5;
        vec3 ink=texture2D(picture,v).rgb;
        gl_FragColor=vec4(ink*.951+vec3(.043,.034,.019)+grain*.052,1.);
      }`,
    }),
  )
  const camera = new THREE.Camera()
  function frame(time) {
    const n = Math.floor(time * 12 + 1e-6),
      t = n / 12,
      rnd = random(1975 + n * 151)
    c.save()
    c.scale(width / 1280, height / 720)
    c.translate(rnd() - 0.5, rnd() - 0.5)
    box(c, paper, -8, -8, 1296, 736)
    paint(c, t)
    if (cuts.some(cut => cut - t > 0 && cut - t <= 0.17)) {
      c.strokeStyle = brown
      c.lineWidth = 5
      c.beginPath()
      c.arc(1195, 72, 16, 0, Math.PI * 2)
      c.stroke()
    }
    c.globalAlpha = 0.46
    for (let i = 0; i < 22; i++) oval(c, i % 2 ? brown : paper, 1280 * rnd(), 720 * rnd(), 0.5 + rnd(), 0.4 + 2 * rnd(), rnd() * 3)
    if (rnd() < 0.08) box(c, '#fff6', 1280 * rnd(), 0, 1, 720)
    c.restore()
    cel.needsUpdate = true
    uniforms.seed.value = n
    renderer.render(screen, camera)
  }
  return { renderer, frame }
}
