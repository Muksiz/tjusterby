// What the trailers' pictures share: the grade after the lens, the opening's lettering and letting a set go again.
import { T, bitmap } from '../trailer/art/workshop.js'

export const grade = {
  uniforms: {
    tDiffuse: { value: null },
  },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `
 uniform sampler2D tDiffuse;
 varying vec2 v;
 const vec3 W=vec3(.21,.72,.07);
 void main(){
 vec2 uv=v,c=v-.5;
 float edge=dot(c,c);
 vec3 rgb=texture2D(tDiffuse,uv).rgb;
 // Halation and a soft periphery from one spiral of taps.
 vec3 haze=vec3(0.),around=vec3(0.);
 for(int i=0;i<24;i++){
   float a=float(i)*2.39996,r=sqrt((float(i)+.5)/24.);
   vec2 o=vec2(cos(a),sin(a)*1.78)*r;
   around+=texture2D(tDiffuse,uv+o*.0085).rgb;
   vec3 s=texture2D(tDiffuse,uv+o*.03).rgb;
   haze+=s*smoothstep(.8,1.,dot(s,W));
 }
 around/=24.;haze/=24.;
 rgb=mix(rgb,around,.2*smoothstep(.2,.42,edge));
 rgb=1.-(1.-rgb)*(1.-haze*vec3(1.,.9,.74)*.05);
 float luma=dot(rgb,W);
 rgb=mix(vec3(luma),rgb,.95);
 rgb=(rgb-.42)*1.06+.42;
 // Cool shadows, slightly warm highlights.
 rgb+=mix(vec3(-.004,.002,.008),vec3(.012,.006,-.006),smoothstep(.1,.8,luma));
 gl_FragColor=vec4(rgb,1.);
 }`,
}
// Drawn at the size of the picture, one texel to a pixel, so nothing resamples the letters.
export function lettering(words, width, height) {
  const map = bitmap(width, height, (g, w, h) => {
    g.fillStyle = '#000'
    g.fillRect(0, 0, w, h)
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.font = '500 ' + h * 0.037 + 'px Inter'
    const track = h * 0.0165
    g.letterSpacing = track + 'px'
    g.fontKerning = 'normal'
    g.fillStyle = '#f1efea'
    g.fillText(words, w / 2 + track / 2, h / 2)
  })
  map.magFilter = map.minFilter = T.NearestFilter
  map.generateMipmaps = false
  return map
}
export function release(scene) {
  const resources = new Set()
  scene.traverse((o) => {
    o.shadow?.dispose()
    if (o.isReflector || o.isInstancedMesh) o.dispose()
    if (o.geometry) resources.add(o.geometry)
    if (o.material) {
      resources.add(o.material)
      if (o.material.map) resources.add(o.material.map)
    }
  })
  for (const r of resources) r.dispose()
}
