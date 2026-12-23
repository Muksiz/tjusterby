// Flames, lamps' haloes, smoke and the plant across the water. All of it is a function of the clock.
import { T, V, PI, tau, sin, cos, rng, node, put, instances, finish } from '../../trailer/art/workshop.js'

const face = `
 varying vec2 q;uniform vec2 size;
 void main(){q=uv;vec3 at=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
  vec3 to=cameraPosition-at;to.y=0.;to=normalize(to);vec3 side=vec3(to.z,0.,-to.x);
  gl_Position=projectionMatrix*viewMatrix*vec4(at+side*(uv.x-.5)*size.x+vec3(0.,uv.y*size.y,0.),1.);}`
const noise = `
 float h(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}`
const card = (p, uniforms, fragmentShader, x, y, z) => {
  const m = new T.ShaderMaterial({ uniforms, vertexShader: face, fragmentShader: noise + fragmentShader, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })
  const o = put(p, new T.Mesh(new T.PlaneGeometry(1, 1), m), x, y, z)
  o.frustumCulled = false
  return o
}

// One flame, w wide and h tall. `gas` is a torch in the wind: ragged, leaning and torn off at the top.
export function flame(p, x, y, z, w, h, { gain = 5, gas = false, seed = 0 } = {}) {
  const U = { size: { value: new T.Vector2(w, h) }, t: { value: 0 }, k: { value: 1 }, gain: { value: gain }, seed: { value: seed } }
  card(
    p, U,
    `varying vec2 q;uniform float t,k,gain,seed;
 void main(){
  vec2 u=vec2(q.x-.5,q.y);float up=u.y/max(.25+.75*k,.05);
  ${gas
    ? `u.x-=.24*up*up+.09*up*sin(t*2.1+up*4.+seed);
  float d=fb(vec2(u.x*5.+seed,up*3.-t*2.6))-.5,e=fb(vec2(u.x*13.,up*7.-t*5.)+seed)-.5;
  float wide=(.05+.3*pow(up,.75)*(1.-.55*up));float body=1.-abs(u.x+d*.34*up+e*.12*up)/wide;
  float a=smoothstep(0.,.55,body+.2*d)*smoothstep(1.,.45,up+d*.7)*smoothstep(0.,.02,up);
  vec3 c=mix(vec3(1.,.2,.025),vec3(1.,.62,.2),smoothstep(.15,.9,body+.5*(1.-up)));`
    : `u.x-=.05*up*up*(sin(t*3.1+seed*7.)+.5*sin(t*7.3+seed));
  float wide=.34*sqrt(max(up,0.))*(1.-up)*2.1;float body=1.-abs(u.x)/max(wide,.001);
  float a=smoothstep(0.,.5,body)*smoothstep(0.,.08,up)*smoothstep(1.,.85,up);a*=mix(.45,1.,smoothstep(.05,.45,up));
  vec3 c=mix(vec3(1.,.42,.08),vec3(1.,.82,.45),smoothstep(.1,.8,body));c=mix(vec3(.12,.2,.9),c,smoothstep(.02,.22,up));`}
  gl_FragColor=vec4(c*gain*a*smoothstep(0.,.06,k),1.);}`,
    x, y, z,
  )
  return (t, k = 1) => {
    U.t.value = t
    U.k.value = k
  }
}
export function halo(p, color, x, y, z, r, gain = 0.4) {
  const U = { size: { value: new T.Vector2(2 * r, 2 * r) }, tint: { value: new T.Color(color) }, gain: { value: gain } }
  const o = card(p, U, `varying vec2 q;uniform vec3 tint;uniform float gain;void main(){float d=length(q-.5)*2.;float a=pow(max(0.,1.-d),3.);gl_FragColor=vec4(tint*gain*a,1.);}`, x, y - r, z)
  return Object.assign(U.gain, { at: ([a, b, c]) => o.position.set(a, b - r, c) })
}
// Steam or smoke off something small: a rising, thinning ribbon.
export function steam(p, x, y, z, w, h, { gain = 0.12, color = 0xffffff, seed = 0, pace = 1 } = {}) {
  const U = { size: { value: new T.Vector2(w, h) }, t: { value: 0 }, gain: { value: gain }, tint: { value: new T.Color(color) }, seed: { value: seed } }
  card(
    p, U,
    `varying vec2 q;uniform float t,gain,seed;uniform vec3 tint;void main(){
  float y=q.y;vec2 u=vec2((q.x-.5)*2.,y);u.x+=.55*y*(fb(vec2(y*2.-t*.45+seed,seed))-.5)*2.;
  float s=fb(vec2(u.x*3.+seed+2.*fb(u*2.-vec2(0.,t*.3)),y*2.4-t*.6));float r=abs(u.x)/(.16+.65*y);
  float a=smoothstep(.42,.78,s)*smoothstep(1.,.1,r)*smoothstep(0.,.12,y)*smoothstep(1.,.3,y);
  gl_FragColor=vec4(tint*gain*a,1.);}`,
    x, y, z,
  )
  return (t) => (U.t.value = t * pace)
}

// ---- Sköldvik by night, from far enough away to be a skyline: columns with their decks, stacks, spheres, tanks and pipe
// racks, some thousand lamps, and the two flares. `far` is out along -z. Returns { flares, burn(t, [a, b]) }.
export function plant(p, { width = 190, at = [-46, 34], tall = 46, seed = 5, glow = 1, fog = true } = {}) {
  const rand = rng(seed)
  const skin = finish(0x20262c, 0.7, 0.3, { fog })
  const cyl = [], box = [], ball = [], lamps = [], tones = []
  const lamp = (x, y, z, k = 1) => {
    lamps.push(x, y, z)
    const c = rand() < 0.78 ? [1, 0.58, 0.22] : rand() < 0.6 ? [0.85, 0.95, 1] : [0.6, 1, 0.75]
    tones.push(...c.map((v) => v * k * (0.5 + rand())))
  }
  for (let i = 0; i < 64; i++) {
    const x = (rand() - 0.5) * width, z = -rand() * 55, h = 7 + 27 * rand() ** 2.2, r = 0.7 + rand() * 1.5
    cyl.push([x, h / 2, z, r, h])
    const decks = Math.floor(h / 4.2)
    for (let j = 1; j <= decks; j++) {
      cyl.push([x, j * 4.1, z, r * 1.7, 0.18])
      for (let n = 0; n < 3; n++) lamp(x + r * 1.7 * cos(n * 2.1 + i), j * 4.1 + 1, z + r * 1.7 * sin(n * 2.1 + i) + 0.4)
    }
    box.push([x + r + 0.6, h / 2, z, 0.14, h, 0.14], [x + r + 1.4, h / 2, z, 0.14, h, 0.14])
    if (rand() < 0.4) cyl.push([x, h + 2, z, 0.12, 5])
  }
  for (let i = 0; i < 15; i++) {
    const x = (rand() - 0.5) * width, z = 4 - rand() * 40, w = 8 + rand() * 18, h = 5 + rand() * 9, floors = Math.round(h / 3)
    for (let f = 1; f <= floors; f++) {
      box.push([x, f * 3, z, w, 0.3, 5])
      for (let n = 0; n <= w / 3; n++) lamp(x - w / 2 + n * 3, f * 3 - 0.5, z + 2.6, 0.8)
    }
    for (let n = 0; n <= w / 3; n++) for (const d of [-2.4, 2.4]) box.push([x - w / 2 + n * 3, floors * 1.5, z + d, 0.28, floors * 3, 0.28])
    for (let n = 0; n < 5; n++) box.push([x, 1 + rand() * h * 0.8, z - 1.6 + n * 0.8, w * 1.3, 0.34, 0.34])
  }
  for (let i = 0; i < 6; i++) {
    const x = -width / 2 + 14 + i * 7.5
    ball.push([x, 5.2, 8, 3.4])
    for (let n = 0; n < 8; n++) box.push([x + 3 * cos((n * tau) / 8), 2.2, 8 + 3 * sin((n * tau) / 8), 0.2, 4.6, 0.2])
    lamp(x, 9, 8)
    lamp(x + 2.6, 3, 11)
  }
  for (let i = 0; i < 9; i++) {
    const x = width / 2 - 8 - i * 11
    cyl.push([x, 3.2, 12 + 4 * (i % 2), 5, 6.4])
    lamp(x, 7, 17)
    lamp(x - 4.6, 6.8, 16, 0.6)
  }
  for (const [x, h] of [[-12, 40], [6, 34], [58, 37]]) {
    cyl.push([x, h / 2, -30, 1.5, h])
    for (let n = 0; n < 4; n++) {
      lamps.push(x, h * (0.4 + n * 0.2), -28)
      tones.push(1.6, 0.1, 0.06)
    }
  }
  // the two flares: a pipe in a lattice of its own
  const flares = at.map((x) => {
    cyl.push([x, tall / 2, -6, 0.42, tall])
    for (let n = 0; n < 4; n++) {
      const a = (n * PI) / 2 + PI / 4
      box.push([x + 1.6 * cos(a), tall / 2 - 1, -6 + 1.6 * sin(a), 0.2, tall - 2, 0.2])
    }
    for (let y = 2; y < tall - 2; y += 2.6) box.push([x, y, -6, 2.4, 0.14, 2.4])
    return V(x, tall, -6)
  })
  const group = node(p)
  const make = (g, list, set) => {
    const o = instances(group, g, skin, list.length, (o, i) => set(o, list[i]))
    o.castShadow = o.receiveShadow = false
  }
  make(new T.CylinderGeometry(1, 1, 1, 18), cyl, (o, [x, y, z, r, h]) => (o.position.set(x, y, z), o.scale.set(r, h, r), undefined))
  make(new T.BoxGeometry(), box, (o, [x, y, z, w, h, d]) => (o.position.set(x, y, z), o.scale.set(w, h, d), undefined))
  make(new T.SphereGeometry(1, 28, 18), ball, (o, [x, y, z, r]) => (o.position.set(x, y, z), o.scale.setScalar(r), undefined))
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(lamps, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
  // (round lamps, about as big as they are, never smaller than a pixel or so)
  const dots = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexColors: true, uniforms: { gain: { value: glow }, res: { value: 1 } },
    vertexShader: 'varying vec3 c;uniform float res;void main(){c=color;vec4 e=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*e;float s=.75*res*projectionMatrix[1][1]/-e.z;gl_PointSize=max(s,2.2);c*=min(1.,s*s/4.84+.45);}',
    fragmentShader: 'varying vec3 c;uniform float gain;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*gain*pow(max(0.,1.-d),1.6),1.);}',
  })
  const points = put(group, new T.Points(g, dots))
  points.onBeforeRender = (r) => (dots.uniforms.res.value = r.getDrawingBufferSize(new T.Vector2()).y / 2)
  const torches = flares.map((v, i) => {
    const burn = flame(group, v.x, v.y - 0.4, v.z, 13, 15, { gas: true, gain: 7, seed: i * 3 })
    const air = halo(group, 0xff7a2a, v.x, v.y + 5, v.z, 34, 0.5)
    return (t, k) => (burn(t + i * 9, k), (air.value = 0.42 * k))
  })
  return { group, flares, burn: (t, ks) => torches.forEach((f, i) => f(t, ks[i])) }
}

// A sky from horizon to zenith, with stars if there are to be any.
export function dome(scene, { zenith, horizon, low = horizon, stars = 0, band = 0.35 }) {
  const m = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new T.Color(zenith) }, b: { value: new T.Color(horizon) }, c: { value: new T.Color(low) }, stars: { value: stars }, band: { value: band } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: noise + `varying vec3 d;uniform vec3 a,b,c;uniform float stars,band;void main(){vec3 v=normalize(d);float y=max(v.y,0.);
   vec3 col=mix(b,a,pow(smoothstep(0.,1.,y/ (band+.65)),.6));col=mix(c,col,smoothstep(0.,band*.6,y));
   float cl=fb(v.xz/(y+.12)*1.3);col=mix(col,mix(b,c,.5)*.8,.35*smoothstep(.5,.8,cl)*smoothstep(.02,.2,y));
   vec2 g=vec2(atan(v.x,v.z)*160.,v.y*190.);vec2 i=floor(g),f=fract(g)-.5;float s=h(i);
   if(s>.982)col+=stars*vec3(.8,.9,1.)*smoothstep(.28,.0,length(f-(vec2(h(i+3.),h(i+7.))-.5)*.5))*(s-.982)*55.*smoothstep(.05,.3,y)*(1.-smoothstep(.45,.65,cl));
   gl_FragColor=vec4(col,1.);}`,
  })
  const o = put(scene, new T.Mesh(new T.SphereGeometry(500, 48, 32), m))
  o.userData.unshaded = true
  o.renderOrder = -10
  o.frustumCulled = false
  return o
}
