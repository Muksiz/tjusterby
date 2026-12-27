// Port of the HDR treatment in cinematics/nightfall/light.js for the archive's WebGL renderer.
import * as T from 'three'

export function lens(renderer, width, height) {
  const target = new T.WebGLRenderTarget(width, height, {
    type: T.HalfFloatType,
    samples: 4,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    depthTexture: new T.DepthTexture(width, height),
  })
  const uniforms = {
    picture: { value: target.texture },
    depth: { value: target.depthTexture },
    clock: { value: 0 },
    exposure: { value: 1 },
    focus: { value: 0 },
    iris: { value: 0 },
    mist: { value: 0 },
    hazeGain: { value: 1 },
    warmth: { value: 0 },
  }
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: 'varying vec2 st; void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
    varying vec2 st;
    uniform sampler2D picture,depth;
    uniform float clock,exposure,focus,iris,mist,hazeGain,warmth;
    float metres(vec2 p){return .035/(1.-.99993636*texture2D(depth,p).r);}
    void main(){
      float dist=metres(st), shade=0.;
      for(int i=0;i<7;i++){
        float r=.0016+float(i)*.002, a=float(i)*2.4;
        vec2 d=vec2(cos(a),sin(a)*1.778)*r;
        float delta=(metres(st+d)+metres(st-d))*.5/dist;
        shade+=(1.-smoothstep(1.-r*2.8,1.-r*.4,delta))*smoothstep(.72,.89,delta);
      }
      vec3 base=iris>0.?textureLod(picture,st,min(3.8,abs(1./max(dist,.05)-focus)*iris)).rgb:texture2D(picture,st).rgb;
      vec3 detail=min(base,vec3(24.))*(1.-shade*.073);
      vec3 light=min(textureLod(picture,st,3.).rgb*.54+textureLod(picture,st,5.).rgb*.46,vec3(24.));
      vec3 beam=vec3(0.);
      for(int i=-8;i<=8;i++){
        vec3 tap=min(textureLod(picture,st+vec2(float(i)*.0032,0.),3.2).rgb,vec3(24.));
        beam+=clamp(tap-.64,0.,3.)*.019*(1.-abs(float(i))/9.);
      }
      vec3 glow=min(light,vec3(4.))*.12+clamp(light-.35,0.,3.)*.22;
      vec3 haze=(vec3(.095,.18,.32)+vec3(.39,.15,.046)*mist)*hazeGain;
      vec3 rgb=detail+glow+beam*vec3(.7,.88,1.25)+haze*smoothstep(30.,610.,dist)*.18;
      vec3 sh=mix(vec3(.72,.96,1.27),vec3(.96,.88,.82),warmth);
      vec3 hi=mix(vec3(1.12,.95,.82),vec3(1.18,.98,.76),warmth);
      vec3 tint=mix(sh,hi,smoothstep(.02,.44,dot(rgb,vec3(.21,.71,.08))));
      float grain=fract(sin(dot(st,vec2(1653.2,369.71))+clock)*43758.5)-.5;
      vec2 offset=st-.5;
      gl_FragColor=vec4(rgb*tint*(1.-1.22*dot(offset,offset))*(.94+.036*grain)*exposure,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  )
  const camera = new T.Camera()
  return (scene, cam, t, exposure = 1, opts = {}) => {
    uniforms.clock.value = t * 57
    uniforms.exposure.value = exposure
    uniforms.focus.value = opts.focus ?? 0
    uniforms.iris.value = opts.iris ?? 0
    uniforms.mist.value = opts.mist ?? 0
    uniforms.hazeGain.value = opts.hazeGain ?? 1
    uniforms.warmth.value = opts.warmth ?? 0
    renderer.setRenderTarget(target)
    renderer.clear()
    renderer.render(scene, cam)
    renderer.setRenderTarget(null)
    renderer.clear()
    renderer.render(quad, camera)
  }
}
