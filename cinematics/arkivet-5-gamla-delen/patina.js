// Coating loss on the archive kit's steelwork. Sample in fabrication coordinates so the rust falls with the column.
import * as T from 'three'
import { random } from '../arkivet-lib/print.js'

export function patina() {
  const rnd = random(5830)
  const data = new Uint8Array(512 * 512 * 4)
  for (let i = 0; i < data.length; i++) data[i] = rnd() * 256
  const field = new T.DataTexture(data, 512, 512)
  field.wrapS = field.wrapT = T.RepeatWrapping
  field.magFilter = T.LinearFilter
  field.minFilter = T.LinearMipmapLinearFilter
  field.generateMipmaps = field.needsUpdate = true
  const years = { value: 0 }, frost = { value: 0 }
  const metal = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .43, metalness: .18 })
  metal.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { field: { value: field }, years, frost })
    const varying = 'varying vec3 steelPos, steelNormal;\n'
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      steelPos = position;
      steelNormal = normal;
    `)
    shader.fragmentShader = varying + 'uniform sampler2D field; uniform float years, frost;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec3 p = steelPos;
        vec2 wall = vec2(p.x + .73*p.z, p.y);
        vec2 sheet = mix(wall, p.xz, abs(steelNormal.y)) / 512.;
        vec4 broad = texture2D(field, sheet*.41);
        vec4 chips = texture2D(field, sheet*4.8);
        float grit = texture2D(field, sheet*24.).r;
        float pools = texture2D(field, p.xz/512.*.64).b;
        float run = texture2D(field, p.xz/512.*6.).g;
        // Water collects on horizontal welds, then follows narrow channels down the shell.
        float below = fract(-p.y/2.4 + .018*chips.r);
        float seam = exp(-below*16.) + exp((below-1.)*39.);
        float drip = smoothstep(.49,.88,run) * exp(-below*2.7) * (1.-abs(steelNormal.y));
        float bottom = 1.-smoothstep(.1,2.4,p.y);
        float loss = years*.914 + broad.r*.39 + chips.b*.22 + grit*.12 + pools*.16
                   + bottom*.14 + (seam*.23 + drip*.38)*smoothstep(0.,.24,years);
        float rust = smoothstep(.91,1.055,loss);
        vec3 oxide = mix(vec3(.12,.029,.009),vec3(.62,.226,.059),clamp(.24*broad.g+.53*chips.g+.29*grit,0.,1.));
        oxide *= .84+.28*broad.b-.39*drip-.27*seam;
        vec3 paint = diffuseColor.rgb * (1.-.28*years-.22*seam);
        vec3 base = mix(paint,oxide,rust);
        float lichen = smoothstep(1.05,1.22,years*.4+broad.a*.46+chips.r*.27+bottom*.44);
        base = mix(base,vec3(.062,.103,.024),lichen);
        float snow = frost*smoothstep(.35,.8,steelNormal.y)*(.63+.36*chips.a);
        diffuseColor.rgb = mix(base,vec3(.79,.86,.92),snow);
      `).replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        roughnessFactor = mix(.43,.94,max(rust,snow));
      `)
  }
  return {
    coat(g) {
      for (const m of g.children) if (m.isMesh && m.geometry.attributes.color) m.material = metal
      return g
    },
    update(age, winter) { years.value = age; frost.value = winter },
  }
}
