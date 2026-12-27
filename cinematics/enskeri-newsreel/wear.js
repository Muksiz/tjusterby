// The worn print: everything the film shows is photographed once more through an old projector. Twenty pictures a second,
// black and white (or the faded colour of the reel from Africa), weave, flicker, scratches, dust, and the gate's round corners.
// All of it comes from the picture's number, so a frame looks the same every time it is rendered.
import * as T from 'three'
import { random } from '../arkivet-lib/print.js'

export const STEP = 20
export function projector(renderer, width, height) {
  const picture = new T.FramebufferTexture(width, height)
  picture.minFilter = picture.magFilter = T.LinearFilter
  const uniforms = {
    picture: { value: picture },
    n: { value: 0 },
    colour: { value: 0 },
    weave: { value: new T.Vector2() },
    light: { value: 1 },
    lines: { value: new T.Vector3() },
    hair: { value: new T.Vector4() },
    aspect: { value: width / height },
    cue: { value: 0 },
  }
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
    varying vec2 v;
    uniform sampler2D picture;
    uniform float n,colour,light,aspect,cue;
    uniform vec2 weave;
    uniform vec3 lines;
    uniform vec4 hair;
    float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
    vec3 take(vec2 p){return texture2D(picture,p).rgb;}
    float tone(vec3 c){return dot(c,vec3(.3,.58,.12));}
    void main(){
      vec2 p=v+weave;
      // an old lens: soft, and softer towards the edges
      vec2 off=v-.5;
      float r=.00075+.0022*dot(off,off);
      vec3 c=take(p)*.36, halo=vec3(0.);
      for(int i=0;i<8;i++){
        float a=float(i)*.7854;vec2 d=vec2(cos(a),sin(a)*aspect);
        c+=take(p+d*r)*.08;
        halo+=max(take(p+d*.011)-.55,0.)*.125;
      }
      c+=halo*.55;
      float g=tone(c);
      g=mix(g,smoothstep(.0,.92,pow(g,.82)),.72);
      vec3 silver=mix(vec3(.052,.046,.038),vec3(.97,.94,.86),g);
      // two dyes that have faded for years: warm lights, green-blue shadows
      vec3 dye=mix(vec3(g),c,1.12);
      dye=mix(vec3(.10,.085,.085),vec3(1.,.93,.80),clamp(dye*vec3(1.1,1.,.95),0.,1.));
      vec3 rgb=mix(silver,dye,colour);
      // grain, the size of 1/480 of the picture's height, strongest in the middle tones
      vec2 cell=vec2(v.x*aspect,v.y)*520.;
      float grain=noise(cell+n*vec2(17.3,9.1))+.6*noise(cell*1.9-n*vec2(7.7,13.9))-.8;
      rgb+=grain*.15*(.35+g*(1.-g)*2.6);
      // uneven bath: broad clouds that change from picture to picture
      rgb*=1.+.05*(noise(v*vec2(3.,2.)+n*3.1)-.5);
      // scratches that run down the whole print, and come and go
      float y=v.y*1.3+n;
      for(int i=0;i<3;i++){
        float x=lines[i];
        float w=smoothstep(.0009,.0002,abs(v.x-x-.0016*noise(vec2(y*2.,float(i)*9.))));
        rgb=mix(rgb,i==1?vec3(.05):vec3(.93,.9,.82),step(0.,x)*w*.42*smoothstep(.25,.55,noise(vec2(y*5.,x*90.))));
      }
      // specks, and now and then a hair in the gate
      vec2 q=vec2(v.x*aspect,v.y)*9.;
      vec2 id=floor(q);
      float h=hash(id+n*3.7);
      if(h>.972){
        vec2 at=fract(q)-.5-.3*(vec2(hash(id+n+1.),hash(id+n+2.))-.5);
        float s=length(at*vec2(1.,.6+hash(id-n)))+.03*noise(fract(q)*18.);
        rgb=mix(rgb,h>.988?vec3(.96,.94,.87):vec3(.03),.75*smoothstep(.05,.028,s));
      }
      if(hair.w>0.){
        vec2 e=(v-hair.xy)*vec2(aspect,1.);
        float a=atan(e.y,e.x+.0001);
        float ring=abs(length(e)-hair.z*(1.+.25*sin(a*2.+hair.x*30.)));
        rgb=mix(rgb,vec3(.04),.8*smoothstep(.0022,.0008,ring)*step(.2,sin(a*.5+hair.y*9.)));
      }
      vec2 dot_=(v-vec2(.935,.9))*vec2(aspect,1.);
      rgb=mix(rgb,vec3(.04),cue*smoothstep(.02,.017,length(dot_)));
      // the lamp: bright in the middle, and the gate's dark round corners
      rgb*=light*(1.06-.95*dot(off,off));
      vec2 edge=abs(off)*vec2(aspect,1.)-(vec2(aspect,1.)*.5-.047-weave.yx*.8);
      float gate=length(max(edge,0.))-.035+.0016*noise(v*90.);
      rgb*=1.-smoothstep(-.003,.004,gate);
      gl_FragColor=vec4(clamp(rgb,0.,1.),1.);
    }`,
    }),
  )
  quad.frustumCulled = false
  const camera = new T.Camera(),
    corner = new T.Vector2()
  // cuts: when the picture is changed, for the cue mark in the corner just before
  return (n, { colour = 0, jump = 0, cue = 0 } = {}) => {
    const rnd = random(1975 + n * 151),
      slow = random(400 + Math.floor(n / 26) * 77),
      u = uniforms
    renderer.copyFramebufferToTexture(picture, corner)
    u.n.value = n % 997
    u.colour.value = colour
    u.cue.value = cue
    // (a splice at a cut: the picture sits wrong for a moment)
    u.weave.value.set((rnd() - 0.5) * 0.0016 + 0.0009 * Math.sin(n * 0.31), (rnd() - 0.5) * 0.0024 + jump * 0.035)
    // (a slow, small flicker: never a flash)
    u.light.value = 1 + 0.022 * Math.sin(n * 0.9) + 0.018 * Math.sin(n * 0.37) + (rnd() - 0.5) * 0.022
    u.lines.value.set(slow() < 0.7 ? slow() : -1, slow() < 0.4 ? slow() : -1, slow() < 0.45 ? 0.72 + 0.2 * slow() : -1)
    const curl = random(90 + Math.floor(n / 9) * 31)
    u.hair.value.set(curl(), curl(), 0.02 + 0.03 * curl(), curl() < 0.16 ? 1 : 0)
    renderer.render(quad, camera)
  }
}
