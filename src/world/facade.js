// What the houses on the map are made of, seen from close by: painted boards, tin, tiles, shingles, granite, brick and
// plaster. Each vertex says which (the attribute `facade`, a KIND; the homes have it in their paints, homes.js), and the
// shader works out the seams, the grain, the gloss and how the light falls on them. Nothing is drawn or modelled for it:
// it changes only what the surface looks like, fades out with the distance, and is off on Låg and far off.
import * as THREE from 'three/webgpu'
import {
  If, attribute, cameraPosition, cameraViewMatrix, cross, dFdx, dFdy, diffuseColor, dot, float, floor, fract, max, mix, normalWorldGeometry,
  positionWorld, roughness, select, sin, smoothstep, texture, varying, vec2, vec3,
} from 'three/tsl'
import { noiseTexture } from './noisetex.js'
import { parallaxOn } from './parallax.js'
import { snowUniforms } from './winter.js'

// (upright boards; boards lying down; tin with standing seams; tin whose seams are modelled; roof tiles; shingles;
// granite blocks; brick; plaster or cast concrete; pressed straw; gravel and asphalt: the last two only where a material of
// their own is asked for, grains: true)
export const KIND = { none: 0, boards: 1, clapboard: 2, tin: 3, sheet: 4, tiles: 5, shingles: 6, stone: 7, brick: 8, plaster: 9, straw: 10, gravel: 11 }

// What lies in courses, one over the other: [length, height, half a joint's width, how much the pieces differ in tone]
const COURSES = { [KIND.shingles]: [.17, .24, .009, .34], [KIND.stone]: [1.05, .46, .016, .2], [KIND.brick]: [.25, .085, .007, .26] }
const BOARD = .17, SEAM = .62, TILE = [.25, .36]
// From where it starts to fade to where it is gone, in units
const NEAR = 22, FAR = 48

let noise = null

// Puts the materials on m. kind: a node with each vertex's KIND (or one number for all of m). grains: there is straw or
// gravel among them (the shader of those without doesn't ask)
export function facade(m, kind = attribute('facade', 'float'), { grains = false } = {}) {
  m.fx.facade = {
    key: (typeof kind === 'number' ? 'facade' + kind : 'facade') + (grains ? '-grains' : ''),
    apply(_, st) {
      noise ??= noiseTexture({ mipmaps: true })
      const id = typeof kind === 'number' ? float(kind) : floor(varying(kind).add(.5)).toVar(), is = k => id.equal(k)
      const p = positionWorld, N = normalWorldGeometry.normalize().toVar(), px = dFdx(p).toVar(), py = dFdy(p).toVar()
      const away = p.distance(cameraPosition), lies = smoothstep(.35, .78, N.y)
      // (under the snow there is nothing to see of it)
      const k = smoothstep(NEAR, FAR, away).oneMinus().mul(parallaxOn).mul(lies.mul(snowUniforms.uSnow).oneMinus()).mul(select(id.greaterThan(.5), 1, 0)).toVar()
      const tone = float(1).toVar(), gloss = float(.8).toVar(), n = vec3(N).toVar()
      If(k.greaterThan(.01), () => {
        // along the surface, level (T), and up it (B): where on them, and how far a pixel reaches
        const T = select(N.y.abs().greaterThan(.95), vec3(1, 0, 0), vec3(N.z, 0, N.x.negate())).normalize().toVar(), B = cross(N, T).toVar()
        const at = vec2(dot(p, T), dot(p, B)).toVar(), gx = vec2(dot(px, T), dot(px, B)).toVar(), gy = vec2(dot(py, T), dot(py, B)).toVar()
        const wide = vec2(vec2(gx.x, gy.x).length(), vec2(gx.y, gy.y).length()).toVar()
        const lean = vec2(0).toVar()
        // a joint half t wide, d from its middle (signed): how dark it is, as wide as a pixel at least, and the way its sides slope
        const joint = (d, t, w) => smoothstep(0, float(t).add(w), d.abs()).oneMinus().mul(float(t).div(float(t).add(w)))
        const apart = (x, every) => fract(x.div(every)).sub(.5).mul(every), one = v => fract(sin(dot(v, vec2(12.9898, 78.233))).mul(43758.5453))

        // the grain: how the noise lies on each of them, and how deep it is
        const wood = is(KIND.boards).or(is(KIND.clapboard)), flat = is(KIND.tin).or(is(KIND.sheet))
        const straw = is(KIND.straw), grit = is(KIND.gravel), among = (a, b, rest) => grains ? select(straw, a, select(grit, b, rest)) : rest
        const per = among(vec2(.12, 1.7), vec2(1.25), select(is(KIND.boards), vec2(1.9, .1), select(is(KIND.clapboard), vec2(.1, 1.9), select(flat, vec2(.055, .04), select(is(KIND.plaster), vec2(.62), vec2(.95)))))).toVar()
        const deep = among(.012, .013, select(wood, .0035, select(flat, .02, select(is(KIND.plaster), .0045, select(is(KIND.stone), .009, .005))))).toVar()
        // (what has no way of its own has the noise laid on askew, or its squares would show)
        const turn = select(grains ? wood.or(flat).or(straw) : wood.or(flat), vec2(1, 0), vec2(.8, .6)).toVar(), askew = v => vec2(v.x.mul(turn.x).add(v.y.mul(turn.y)), v.y.mul(turn.x).sub(v.x.mul(turn.y)))
        const q = askew(at).mul(per).toVar(), qx = askew(gx).mul(per).toVar(), qy = askew(gy).mul(per).toVar(), e = 1.5 / 256
        const look = d => texture(noise, q.add(d)).grad(qx, qy)
        const g = look(vec2(0)).toVar()
        const s = vec2(look(vec2(e, 0)).x.sub(g.x), look(vec2(0, e)).x.sub(g.x)).div(e).mul(per).mul(deep).toVar()
        lean.assign(vec2(s.x.mul(turn.x).sub(s.y.mul(turn.y)), s.x.mul(turn.y).add(s.y.mul(turn.x))))
        // (weather: lighter and darker stretches, metres across)
        const worn = texture(noise, at.mul(vec2(.021, .013))).grad(gx.mul(.02), gy.mul(.02)).y.sub(.5).toVar()
        tone.assign(g.x.sub(.5).mul(.16).add(worn.mul(.14)).add(1))

        If(wood, () => {
          const upright = is(KIND.boards), x = select(upright, at.x, at.y).toVar(), w = select(upright, wide.x, wide.y)
          const d = apart(x, BOARD).toVar(), edge = float(BOARD / 2).sub(d.abs()), seam = joint(edge, .009, w).toVar()
          tone.mulAssign(one(vec2(floor(x.div(BOARD)), 3)).sub(.5).mul(.12).add(1.035).mul(seam.mul(.55).oneMinus()))
          // (a lying board leans out at its foot, over the one below)
          const side = d.sign().negate().mul(seam).mul(.55).add(select(upright, 0, -.07))
          lean.addAssign(select(upright, vec2(side, 0), vec2(0, side)))
          gloss.assign(g.y.mul(.2).add(.58))
        }).ElseIf(flat, () => {
          const d = apart(at.x, SEAM).toVar(), rib = joint(d, .022, wide.x).mul(select(is(KIND.tin), 1, 0)).toVar()
          tone.mulAssign(rib.mul(.25).add(1))
          lean.x.addAssign(d.sign().negate().mul(rib).mul(1.1))
          gloss.assign(g.z.mul(.16).add(worn.mul(.2)).add(.44))
        }).ElseIf(is(KIND.tiles), () => {
          const row = floor(at.y.div(TILE[1])), d = apart(at.x, TILE[0]).div(TILE[0]).mul(Math.PI * 2).toVar(), up = fract(at.y.div(TILE[1])).toVar()
          const clear = smoothstep(.25, .7, wide.x.div(TILE[0])).oneMinus().toVar(), foot = joint(up.sub(.5).abs().sub(.5).mul(TILE[1]), .02, wide.y)
          tone.mulAssign(one(vec2(floor(at.x.div(TILE[0])), row)).sub(.5).mul(.22).add(1.1).mul(d.cos().mul(.13).mul(clear).add(1)).mul(foot.mul(.5).oneMinus()))
          lean.addAssign(vec2(d.sin().mul(-.62).mul(clear), -.1))
          gloss.assign(g.y.mul(.2).add(.62))
        }).ElseIf(grains ? is(KIND.plaster).or(straw).or(grit) : is(KIND.plaster), () => {
          gloss.assign(.9)
          if (grains) tone.addAssign(among(g.x.sub(.5).mul(.85), g.y.sub(.5).mul(.6), 0))
        })
          .Else(() => {
            const pick = i => select(is(KIND.shingles), COURSES[KIND.shingles][i], select(is(KIND.stone), COURSES[KIND.stone][i], COURSES[KIND.brick][i]))
            const long = pick(0).toVar(), high = pick(1).toVar(), t = pick(2).toVar()
            // (every other course half a piece along; the stones and the shingles a little more or less than that)
            const row = floor(at.y.div(high)).toVar(), x = at.x.add(row.mul(.5).add(one(vec2(row, 7)).mul(select(is(KIND.brick), 0, .4))).mul(long)).toVar()
            const d = vec2(apart(x, long), apart(at.y, high)).toVar(), edge = vec2(long, high).mul(.5).sub(d.abs()).toVar()
            const jx = joint(edge.x, t, wide.x).toVar(), jy = joint(edge.y, t, wide.y).toVar()
            tone.mulAssign(one(vec2(floor(x.div(long)), row)).sub(.5).mul(pick(3)).add(1.05).mul(max(jx, jy).mul(select(is(KIND.brick), .3, .5)).oneMinus()))
            lean.addAssign(d.sign().negate().mul(vec2(jx, jy)).mul(.6))
            gloss.assign(g.y.mul(.16).add(.76))
          })
        n.assign(N.sub(T.mul(lean.x).add(B.mul(lean.y)).mul(k)).normalize())
        diffuseColor.rgb.mulAssign(mix(float(1), tone, k))
      })
      st.facade = { k, gloss, n }
    },
    variants(st) {
      const { k, gloss } = st.facade
      roughness.assign(mix(roughness, gloss, k))
    },
    normal: st => st.facade.n.transformDirection(cameraViewMatrix),
  }
  m.needsUpdate = true
  return m
}

const _c = new THREE.Color()
// The kinds of the vertices from..to by their paint: col, their colours, three numbers each; paints: [[hex, KIND], …], the first that fits
export function kindsOf(col, paints, kinds = [], from = 0, to = col.length / 3) {
  const known = paints.map(([hex, kind]) => { _c.set(hex); return [_c.r, _c.g, _c.b, kind] })
  for (let i = from; i < to; i++) {
    const r = col[i * 3], g = col[i * 3 + 1], b = col[i * 3 + 2]
    kinds[i] = known.find(c => Math.abs(c[0] - r) + Math.abs(c[1] - g) + Math.abs(c[2] - b) < 1e-5)?.[3] ?? KIND.none
  }
  return kinds
}
