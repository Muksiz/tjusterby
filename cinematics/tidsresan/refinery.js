// The whole refinery as the player walks through it, but for the old yard (decay.js). Its geometry comes straight from the
// game's plan (src/world/oil/oilplan.js), so what is built in the film is what stands in the game, and what the
// plan gets later is in the film the next time it is rendered. schedule.js says when each piece is built.
import * as T from 'three'
import { buildPlan, FLARE_AT, HARBOUR, SEA, SHIP_AT } from '../../src/world/oil/oilplan.js'
import { group } from '../arkivet-lib/model.js'
import { panel } from '../arkivet-lib/fabrication.js'
import { random, clamp } from '../arkivet-lib/print.js'
import { ease } from '../arkivet-lib/reel.js'
import { clock, depth, growing, moments } from './build.js'
import { builtAt, leftOut } from './schedule.js'
import { cuts } from './plan.js'

const OLD = (x, z) => x > -152 && x < 9 && z > 286 && z < 446 || x < -138 && z > 376

function geometry(buf) {
  const geo = new T.BufferGeometry(), rgb = new Float32Array(3 * buf.n), normal = new Int8Array(3 * buf.n), tint = new T.Color()
  for (let i = 0; i < buf.n; i++) {
    const j = 4 * i
    tint.setRGB(buf.col[j] / 255, buf.col[j + 1] / 255, buf.col[j + 2] / 255, T.SRGBColorSpace)
    // (what shines by itself in the game: windows, gauges, a glowing peephole)
    tint.multiplyScalar(1 + buf.aux[j] / 60).toArray(rgb, 3 * i)
    for (let k = 0; k < 3; k++) normal[3 * i + k] = buf.nrm[j + k]
  }
  geo.setIndex(new T.BufferAttribute(buf.idx.slice(0, buf.m), 1))
  geo.setAttribute('position', new T.BufferAttribute(buf.pos.slice(0, 3 * buf.n), 3))
  geo.setAttribute('normal', new T.BufferAttribute(normal, 3, true))
  geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
  return geo
}
const middle = buf => {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9
  for (let i = 0; i < buf.n; i++) { const x = buf.pos[3 * i], z = buf.pos[3 * i + 2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) }
  return { x0, x1, z0, z1, x: (x0 + x1) / 2, z: (z0 + z1) / 2 }
}
const paint = growing(new T.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .12, side: T.DoubleSide }), { snow: true })

// A piece of the plan with its three kinds of mesh. long: laid along its longer side rather than from the ground up
function lay(parent, chunk, span, areas) {
  for (const buf of [chunk.main, chunk.grate, chunk.fine]) {
    if (!buf.m) continue
    // (the light mast where the old still stands: the game has only the fallen one)
    if (chunk.name === 'masts') buf.idx = buf.idx.slice(0, buf.m).filter((v, i, all) => { const o = 3 * all[i - i % 3]; return !OLD(buf.pos[o], buf.pos[o + 2]) })
    if (chunk.name === 'masts') buf.m = buf.idx.length
    const at = middle(buf), w = at.x1 - at.x0, d = at.z1 - at.z0, long = Math.max(w, d) > 90
    const mesh = new T.Mesh(moments(geometry(buf), ...span, { sweep: long ? w > d ? [1, 0] : [0, -1] : null }), paint)
    mesh.customDepthMaterial = depth
    parent.add(mesh)
    if (buf === chunk.main && areas) areas.push({ ...at, from: span[0], to: span[1], name: chunk.name })
  }
}

// Lamps, each lit once what it hangs on is there. dusk: how dark it is
function lamps(parent, list, bornAt) {
  const geo = new T.BufferGeometry().setFromPoints(list.map(l => new T.Vector3(l.x, l.y, l.z)))
  geo.setAttribute('lit', new T.Float32BufferAttribute(list.map(bornAt), 1))
  const tone = { red: [1, .1, .05], white: [.8, .93, 1], cool: [.8, .93, 1] }
  geo.setAttribute('tone', new T.Float32BufferAttribute(list.flatMap(l => tone[l.kind] ?? [1, .62, .22]), 3))
  const dusk = { value: 0 }
  const lights = new T.Points(geo, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { dusk, clock },
    vertexShader: `attribute float lit; attribute vec3 tone; uniform float dusk,clock; varying vec3 shine;
      void main(){ vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p;
        float on=dusk*smoothstep(lit,lit+.4,clock); shine=tone*on;
        gl_PointSize=on<.01?0.:clamp(3200./(-p.z),5.,120.); }`,
    fragmentShader: `varying vec3 shine; void main(){ float r=length(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(shine*(.3*pow(max(0.,1.-r),3.)+2.6*exp(-70.*r*r)),1.); }`,
  }))
  lights.frustumCulled = false
  parent.add(lights)
  return v => { dusk.value = v }
}

// White steam and thin smoke, a string of soft puffs from each mouth. Its place depends on the time alone
function steam(parent, list, bornAt) {
  const N = 13, at = [], own = [], rnd = random(51)
  for (const s of list) for (let i = 0; i < N; i++) { at.push(s.x, s.y, s.z); own.push(bornAt(s), (i + rnd() * .6) / N, s.size, rnd()) }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  geo.setAttribute('own', new T.Float32BufferAttribute(own, 4))
  const day = { value: 1 }
  const puffs = new T.Points(geo, new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { clock, day },
    vertexShader: `attribute vec4 own; uniform float clock; varying float thin; varying float turn;
      void main(){ float age=fract(own.y+clock*.21); vec3 q=position;
        q+=vec3(34.*age*age+5.*age,30.*age-9.*age*age,-9.*age)*(.5+own.z*.22)+vec3(sin(own.w*40.+age*5.),0.,cos(own.w*31.+age*4.))*age*3.;
        vec4 p=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*p; turn=own.w*6.28;
        thin=smoothstep(own.x,own.x+1.,clock)*smoothstep(0.,.08,age)*(1.-age)*(1.-age)*.25;
        gl_PointSize=thin<.002?0.:projectionMatrix[1][1]*(1.6+own.z*(1.+6.*age))*620./(-p.z); }`,
    fragmentShader: `uniform float day; varying float thin,turn; void main(){ vec2 p=gl_PointCoord-.5;
      float r=length(p)*2.+.13*sin(atan(p.y,p.x)*3.+turn)+.08*sin(atan(p.y,p.x)*7.+turn*3.);
      gl_FragColor=vec4(mix(vec3(.12,.12,.15),vec3(.88,.9,.92),day),thin*smoothstep(1.,.1,r)); }`,
  }))
  puffs.frustumCulled = false
  puffs.renderOrder = 4
  parent.add(puffs)
  return v => { day.value = v }
}

function flame(parent, { x, y, z }) {
  const uniforms = { clock, k: { value: 0 } }
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1).translate(0, .5, 0), new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms,
    vertexShader: `varying vec2 q; void main(){ q=uv; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
      gl_Position=projectionMatrix*(p+vec4(position.x*15.,position.y*24.-1.,0.,0.)); }`,
    fragmentShader: `uniform float clock,k; varying vec2 q; void main(){
      float h=q.y, sway=.1*sin(clock*13.+h*7.)*h+.05*sin(clock*29.+h*17.)*h+.13*h*h;
      float w=.21*sqrt(max(0.,h))*pow(max(0.,1.-h),.8)*2.2, d=abs(q.x-.5-sway)/max(w,.001);
      float f=smoothstep(1.,.15,d)*smoothstep(0.,.03,h);
      float halo=exp(-22.*dot(q-vec2(.5,.35),q-vec2(.5,.35)));
      gl_FragColor=vec4((mix(vec3(6.,1.7,.25),vec3(9.,5.6,2.4),f*(1.-h))*f+vec3(1.,.36,.08)*halo*.5*(1.-smoothstep(.3,.5,abs(q.x-.5))))*k,1.); }`,
  }))
  mesh.position.set(x, y, z)
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  mesh.userData.noShadow = mesh.userData.own = true
  parent.add(mesh)
  return v => { uniforms.k.value = v; mesh.visible = v > .01 }
}

export function refinery(g) {
  const { site, harbour, ship } = buildPlan({ story: true }), areas = []
  for (const c of site.chunks.values()) {
    if (leftOut(c.name, c.near) || !c.main.m && !c.grate.m && !c.fine.m) continue
    const at = middle(c.main.m ? c.main : c.fine)
    lay(g, c, builtAt(c.name, at.x, at.z), areas)
  }
  // the jetty and its tanker have frames of their own
  const quay = group(g, HARBOUR.x, 0, HARBOUR.z), vessel = group(quay, SHIP_AT.x, SEA, SHIP_AT.z)
  quay.rotation.y = HARBOUR.a
  vessel.rotation.y = SHIP_AT.turn
  for (const c of harbour.chunks.values()) if (!leftOut(c.name, c.near)) lay(quay, c, builtAt(c.name, 400, 0))
  for (const c of ship.chunks.values()) if (!leftOut(c.name, c.near)) lay(vessel, c, [-20, -19])

  // When a spot has got what stands there: the piece whose ground it is on, the smallest one if there are several
  const done = ({ x, z }) => {
    let best = null, size = Infinity
    for (const a of areas) {
      const s = (a.x1 - a.x0) * (a.z1 - a.z0)
      if (x > a.x0 - 2 && x < a.x1 + 2 && z > a.z0 - 2 && z < a.z1 + 2 && s < size) { best = a; size = s }
    }
    return best ? best.to : cuts.forfall
  }
  // Windows: dark glass that turns warm at dusk
  const corners = [], index = [], lit = []
  for (const p of site.panes) {
    const o = corners.length / 3
    for (const v of p) { corners.push(...v); lit.push(done({ x: p[0][0], z: p[0][2] }) - .4, .4, 0, 0) }
    index.push(o, o + 1, o + 2, o, o + 2, o + 3)
  }
  const panes = new T.BufferGeometry()
  panes.setAttribute('position', new T.Float32BufferAttribute(corners, 3))
  panes.setAttribute('born', new T.Float32BufferAttribute(lit, 4))
  panes.setIndex(index)
  panes.computeVertexNormals()
  const glass = growing(new T.MeshStandardMaterial({ color: 0x27343c, roughness: .16, metalness: .5, side: T.DoubleSide }), { fresh: false })
  const windows = new T.Mesh(panes, glass)
  windows.customDepthMaterial = depth
  g.add(windows)

  // The names that can be read from the air
  const signs = site.signs.filter(p => p.w * p.h > 5 && !p.on && !OLD(p.x, p.z) && !/FAT/.test(p.text)).map(p => {
    const mesh = panel(g, p.x, p.y, p.z, p.w, p.h, c => {
      if (p.bg) { c.fillStyle = p.bg; c.fillRect(0, 0, 1024, 640) }
      c.fillStyle = p.fg ?? '#fff'
      c.font = '600 440px Rubik'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(p.text.split('\n')[0], 512, 340, 960)
    }, p.a)
    mesh.material.side = T.FrontSide
    return { mesh, from: done(p) }
  })
  const outside = l => !OLD(l.x, l.z)
  const night = lamps(g, site.lamps.filter(outside), done)
  const smoke = steam(g, site.steams.filter(s => outside(s) && (s.size > 1.7 || s.y > 45)), done)
  const flares = FLARE_AT.map(p => ({ show: flame(g, p), from: done(p) + .4 }))
  // The tanker comes and goes: [in, out] in film time
  const calls = [[cuts.hamn + .9, cuts.torn + 1], [cuts.cisterner - 2, cuts.lager - 2], [cuts.lager - 1.2, 99]]
  return { areas, plants: site.plants, update(t, { dusk = 0, light = 1 } = {}) {
    night(dusk)
    smoke(Math.min(1, light + .1))
    glass.emissive.setRGB(1.5, .82, .33).multiplyScalar(dusk * .8)
    for (const s of signs) s.mesh.visible = t > s.from
    for (const f of flares) f.show(ease((t - f.from) / .8) * (.55 + .45 * dusk))
    const call = calls.find(([, out]) => t < out + 2.4) ?? calls.at(-1)
    const away = 1 - ease((t - call[0]) / 2.4) + ease((t - call[1]) / 2.4)
    vessel.visible = away < .999
    vessel.position.set(SHIP_AT.x + 620 * away, SEA, SHIP_AT.z + 90 * clamp(away) ** 2)
    vessel.rotation.y = SHIP_AT.turn + .1 * away
  } }
}
