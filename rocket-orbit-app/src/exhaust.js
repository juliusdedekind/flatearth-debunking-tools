import * as T from 'three'
import {atmosphere,clamp} from './flight.js'
import {mesh,random} from './models.js'

const seaLevel=atmosphere(0).p

// A tile of seeded noise moves through the plume in vehicle coordinates.
// Sampling at mission time keeps the flow fixed on pause and repeatable on seek.
function flowTexture() {
  const n=64, rand=random(517)
  const data=Uint8Array.from({length:n**3},()=>rand()*256)
  const tex=new T.Data3DTexture(data,n,n,n)
  tex.format=T.RedFormat
  tex.minFilter=tex.magFilter=T.LinearFilter
  tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping
  tex.needsUpdate=true
  return tex
}

export function exhaust(root) {
  const u={flow:{value:flowTexture()},time:{value:0},power:{value:0},expansion:{value:0},
    reach:{value:0},slope:{value:0},ring:{value:0},bell:{value:0},steps:{value:0}}
  // Bound the volume with a tapered box. The exit face covers each pixel
  // once, even when the engine camera looks straight down the plume.
  const plume=mesh(root,new T.BoxGeometry(2,1,2).translate(0,-.5,0),new T.ShaderMaterial({
    transparent:true,depthWrite:false,premultipliedAlpha:true,side:T.BackSide,uniforms:u,
    vertexShader:`
    #include <common>
    #include <logdepthbuf_pars_vertex>
    uniform float reach,slope;
    varying vec3 back,eye;
    void main(){
      eye=inverse(modelViewMatrix)[3].xyz;
      back=position;
      back.y*=reach;
      back.xz*=3.-slope*back.y;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(back,1.);
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader:`
    #include <logdepthbuf_pars_fragment>
    uniform highp sampler3D flow;
    uniform float time,power,expansion,reach,slope,ring,bell;
    uniform int steps;
    varying vec3 back,eye;

    // Clip the eye-to-exit segment against the four sloping sides and end caps.
    float entry(vec3 ray){
      vec4 sides=vec4(eye.xz,-eye.xz)+slope*eye.y-3.;
      vec4 rate=vec4(ray.xz,-ray.xz)+slope*ray.y;
      vec4 f=sides/max(rate,vec4(.00001));
      vec2 caps=vec2(eye.y,-reach-eye.y)/max(vec2(ray.y,-ray.y),vec2(.00001));
      return clamp(max(max(caps.x,caps.y),max(max(f.x,f.y),max(f.z,f.w))),0.,1.);
    }

    // Distance to the nearest bell in the octagonal cluster, or the single
    // upper-stage bell when ring is zero.
    float jet(vec2 p,float d){
      vec2 a=abs(p);
      float axis=max(max(a.x,a.y),.707107*(a.x+a.y));
      float r2=dot(a,a)+min(0.,ring*(ring-2.*axis));
      float size=bell*(.94+.06*sin(d*3.8)) + d*(.09+.3*expansion);
      return 1.-smoothstep(.42,1.15,r2/(size*size));
    }

    void main(){
      vec3 ray=eye-back;
      float f=entry(ray);
      #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
        gl_FragDepth=log2(1.+(vFragDepth-1.)*f)*logDepthBufFC*.5;
      #endif
      vec3 front=eye-ray*f;
      // Divide by width before interpolating, so an end-on view still
      // samples the narrow, bright gas just outside the nozzle.
      vec4 a=vec4(front,1.)/(3.-slope*front.y);
      vec4 b=vec4(back,1.)/(3.-slope*back.y);
      vec3 sum=vec3(0.);
      float upper=ring==0.?1.:0.;
      float thin=expansion*expansion;
      for(int i=0;i<steps;i++){
        vec4 p=mix(a,b,(float(i)+.5)/float(steps));
        float d=-p.y/p.w, x=d/reach;
        float r=length(p.xz);
        float run=smoothstep(.01,.36,x);
        // Streaks follow the expanding stream. Shorter eddies break up the
        // cooler mixing layer most strongly in dense air.
        float v=d*(.19-.145*expansion)-time*2.5;
        vec3 st=vec3(p.xz*(4.+4.*expansion),v);
        float swirl=texture(flow,st/64.).r-.5;
        float detail=texture(flow,(st*vec3(5.,5.,2.4)+vec3(0.,swirl*1.6,time))/64.).r-.5;
        float noise=swirl+.65*detail;
        float radius=r+noise*(.09+.53*run);
        float cells=1.+.24*cos(d*1.22-r*4.)*(1.-expansion)*(1.-run);
        float core=exp(-(8.+11.*run)*radius*radius)*cells;
        core=mix(jet(p.xz/p.w,d),core,smoothstep(.3,6.,d));
        // Dilution and cooling leave translucent filaments outside the hot core.
        float streak=max(0.,1.+noise*(1.6+run*4.));
        float edge=exp(-5.5*r*r)*streak*streak;
        float fade=(1.-smoothstep(.1,1.,x))/(1.+x*(.65+thin*5.));
        sum+=fade*vec3(core*max(0.,1.+noise*run*3.),edge,exp(-3.*r*r))
          *(1.-smoothstep(.72,1.,r));
      }
      float column=length(b.xyz-a.xyz);
      sum*=power*min(column,2.25)/float(steps);
      float hot=sum.x*(5.6-3.4*thin)*(1.-upper*.32);
      float veil=sum.y*(.95-.33*thin);
      vec3 color=hot*mix(vec3(1.65,.79,.34),vec3(1.35,.71,.41),thin);
      color+=veil*mix(vec3(1.5,.32,.035),vec3(1.35,.49,.24),thin);
      color=mix(color,hot*vec3(1.1,.85,.58)+veil*vec3(.72,.72,1.),upper);
      vec3 glow=1.-exp(-color);
      float opacity=1.-exp(-hot-veil*.85);
      gl_FragColor=vec4(glow+sum.z*.08*vec3(1.,.42,.15),opacity);
    }`
  }))
  plume.frustumCulled=false
  plume.renderOrder=6
  return (s,engine,strength,quality)=>{
    plume.visible=strength>0
    if(!plume.visible)return
    plume.position.y=engine.exit
    // Art-directed response to ambient pressure, independent of the solver.
    const expansion=1-clamp(s.p/seaLevel)**.24
    u.time.value=s.t
    u.power.value=strength
    u.expansion.value=expansion
    u.reach.value=(engine.ring?72+24*expansion:54)*strength
    u.slope.value=.112+.94*expansion**2
    u.ring.value=engine.ring
    u.bell.value=engine.radius
    u.steps.value=[6,8,12,16][quality]
  }
}
