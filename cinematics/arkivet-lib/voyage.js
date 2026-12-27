// Sköldvik and the open sea, shared by the two voyages. Distances on the chart are schematic.
import * as T from 'three'
import { group, box, bar, cyl, white, steel, yellow, dark, red, lanterns } from './model.js'
import { battery, stack, process, tanker, panel, sign } from './fabrication.js'
export function sea(g) {
  const clock = { value: 0 },
    water = new T.Mesh(
      new T.PlaneGeometry(2050, 2050),
      new T.ShaderMaterial({
        uniforms: { clock },
        vertexShader:
          'varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}',
        fragmentShader: `varying vec3 v;uniform float clock;void main(){
 vec3 d=normalize(v-cameraPosition);float t=clock*1.7;
 float ripple=sin(v.z*4.+sin(v.x*1.7+t)+t)+.56*sin(9.*v.z-2.*t+sin(2.7*v.x-t))+.7*sin(.5*v.x+.7*v.z+t);
 float h=clamp(-d.y+.04*ripple,0.,1.);
 vec3 rgb=mix(vec3(.32,.44,.55),vec3(.007,.062,.105),smoothstep(0.,.37,h));
 rgb+=vec3(.016,.03,.044)*ripple;
 rgb+=vec3(1.,.51,.18)*smoothstep(.85,2.,ripple)*exp(-25.*abs(d.x+.4+.08*sin(v.z)))*3.;
 gl_FragColor=vec4(rgb,1.);}`,
      }),
    )
  water.rotation.x = -Math.PI / 2
  g.add(water)
  return t => (clock.value = t)
}
export function port(g) {
  const wave = sea(g),
    ship = tanker(g),
    pier = group(g, 0, 0, 22)
  box(pier, steel, 0, 2, 0, 202, 1.5, 8)
  const works = group(pier, 0, 2.7, 66)
  box(works, 0x59644b, 0, -2.5, 18, 520, 5, 160)
  battery(works, -65, 15, 7, 10)
  process(works, -46, -32, 'cdu')
  process(works, 36, -32, 'fcc')
  stack(works, 1, -37, 74)
  for (let i = -99; i <= 99; i += 6) {
    cyl(pier, dark, i, 1, -3, 0.64, 5)
    box(pier, steel, i, 3.54, 0, 0.4, 1.5, 3.2)
    if (i % 30 === 3) {
      cyl(pier, steel, i, 10, 3, 0.15, 15)
      box(pier, white, i, 17, 3, 2, 0.75, 0.55)
      lanterns(
        pier,
        [
          [i, 17, 2.65],
          [i, 17, 3.35],
        ],
        6,
      )
    }
  }
  for (let i = -1; i <= 1; i++) {
    bar(pier, white, [-100, 4.4, i], [96, 4.4, i], 0.4)
    const x = i * 4
    const path = [
      [x, 4.4, i],
      [x, 21, 0],
      [x, 25, -8],
      [x, 13, -15],
    ]
    for (let j = 1; j < 4; j++) {
      bar(pier, yellow, path[j - 1], path[j], 0.36)
      cyl(pier, steel, ...path[j], 0.59, 1.1)
    }
  }
  sign(pier, 'NÄSTE', 0, 8, 2, 8, 2)
  const buoy = group(g, 70, 0, 48)
  for (let j = 0; j < 6; j++) cyl(buoy, j % 2 ? white : red, 0, 0.6 * j, 0, j ? 0.42 : 1.26, 0.61)
  sign(buoy, '8', 0, 2.7, 0.45, 0.65, 0.76)
  return { ship, pier, buoy, wave }
}
export function chart(g, dated = true) {
  box(g, 0x613a28, 0, 0, -0.08, 4.2, 2.54, 0.12)
  panel(g, 0, 0, 0, 4, 2.4, c => {
    c.fillStyle = '#87b1be'
    c.fillRect(0, 0, 1024, 640)
    c.fillStyle = '#ebdba6'
    for (const path of [
      [
        [762, 0],
        [728, 91],
        [641, 110],
        [603, 152],
        [547, 183],
        [574, 96],
        [469, 147],
        [433, 88],
        [525, 0],
      ],
      [
        [802, 0],
        [779, 125],
        [695, 152],
        [646, 190],
        [601, 186],
        [551, 225],
        [468, 255],
        [498, 305],
        [408, 320],
        [399, 370],
        [502, 375],
        [575, 289],
        [688, 368],
        [850, 375],
        [1024, 322],
        [1024, 0],
      ],
      [
        [399, 401],
        [481, 394],
        [610, 373],
        [784, 426],
        [1024, 400],
        [1024, 640],
        [850, 640],
        [748, 545],
        [450, 548],
        [345, 504],
        [322, 464],
      ],
      [
        [386, 138],
        [361, 196],
        [427, 241],
        [466, 223],
        [422, 191],
        [432, 145],
      ],
    ]) {
      c.beginPath()
      for (const pt of path) c.lineTo(...pt)
      c.fill()
    }
    c.fillStyle = '#243b4670'
    for (let i = 0; i < 1024; i += 64) {
      c.fillRect(i, 0, 1, 640)
      c.fillRect(0, i, 1024, 1)
    }
    c.fillStyle = '#21334a'
    c.font = '600 25px Rubik'
    for (const [text, x, y] of [
      ['Sköldvik', 785, 98],
      ['Kanarieöarna', 96, 446],
      ['Engelska kanalen', 105, 270],
      ['AFRIKA', 588, 482],
      ['ATLANTEN', 78, 130],
    ])
      c.fillText(text, x, y)
  })
  const route = [
    [754, 109],
    [628, 170],
    [558, 198],
    [526, 174],
    [481, 232],
    [357, 279],
    [316, 424],
    [270, 526],
    [437, 593],
  ]
  const path = route.slice(1).map(([x, y], i) => {
    const [a, b] = route[i],
      seg = group(g, a / 256 - 2, 1.2 - b * 0.00375, 0.021),
      len = Math.hypot((x - a) / 256, (y - b) * 0.00375)
    seg.rotation.z = Math.atan2((b - y) * 0.00375, (x - a) / 256)
    box(seg, red, len / 2, 0, 0, len, 0.026, 0.008)
    return seg
  })
  if (dated) sign(g, '×   29.3', -0.067, -1.02, 0.04, 0.56, 0.154, 0, '#f3dbb8', '#8c160c')
  const draw = p => path.forEach((s, i) => (s.scale.x = Math.max(0.00001, Math.min(1, p * 8 - i))))
  // where the line's end is on the chart, for a ship that follows it
  draw.at = p => {
    const k = Math.min(7.9999, Math.max(0, p * 8)),
      i = Math.floor(k),
      [[ax, ay], [bx, by]] = [route[i], route[i + 1]]
    return [(ax + (bx - ax) * (k - i)) / 256 - 2, 1.2 - (ay + (by - ay) * (k - i)) * 0.00375]
  }
  return draw
}
