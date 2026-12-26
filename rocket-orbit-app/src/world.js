import * as T from 'three'
import earthURL from '../assets/earth.jpg'
import skyURL from '../assets/sky.png'
import {R,DISK,LAT,LON,ROT,SITE,clamp} from './flight.js'
import {mesh,group,random,canvasMap} from './models.js'
export const V=(...a)=>new T.Vector3(...a)
const up=V(0,1,0), east=V(1,0,0)
const initial=V(Math.cos(LON)*Math.cos(LAT),Math.sin(LAT),-Math.sin(LON)*Math.cos(LAT))
const tangent=V(-Math.sin(LON),0,-Math.cos(LON))
const radial=a=>initial.clone().multiplyScalar(Math.cos(a)).addScaledVector(tangent,Math.sin(a))
const wallRadius=SITE/DISK
const basic=(color,extra={})=>new T.MeshBasicMaterial({color,...extra})
function line(parent,points,color,opacity=1) {
  const l=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color,transparent:true,opacity}))
  parent.add(l)
  return l
}
function stars(parent) {
  const rand=random(142), positions=[]
  for(let i=0;i<3600;i++){
    const a=rand()*6.28,b=rand()*2-1
    positions.push(Math.cos(a)*Math.sqrt(1-b*b)*440,b*440,Math.sin(a)*Math.sqrt(1-b*b)*440)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  parent.add(new T.Points(geo,new T.PointsMaterial({size:1.3,sizeAttenuation:false,color:0xb3dbff,transparent:true,opacity:.61})))
}
// A seamless density field. Each layer samples the same pattern from a
// different depth to give the cloud tops parallax above the surface.
function cloudDensity(){
  const rng=random(995)
  const map=canvasMap(1024,1024,(ctx,n)=>{
    ctx.fillStyle='#000';ctx.fillRect(0,0,n,n)
    ctx.globalCompositeOperation='lighter'
    for(let i=0;i<7;i++){
      const dim=8<<i
      const layer=document.createElement('canvas')
      layer.width=layer.height=dim+1
      const c=layer.getContext('2d'),data=c.createImageData(dim+1,dim+1)
      for(let y=0;y<=dim;y++)for(let x=0;x<=dim;x++){
        const v=x===dim||y===dim?data.data[4*((y%dim)*(dim+1)+x%dim)]:rng()*255
        data.data.set([v,v,v,255],4*(y*(dim+1)+x))
      }
      c.putImageData(data,0,0)
      ctx.globalAlpha=[.36,.23,.16,.1,.065,.05,.035][i]
      ctx.drawImage(layer,.5,.5,dim,dim,0,0,n,n)
    }
  })
  map.colorSpace=T.NoColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}
function weather(material,tex,scale) {
  material.onBeforeCompile=shader=>{
    shader.uniforms.density={value:tex.clouds}
    shader.uniforms.repeats={value:scale}
    shader.fragmentShader='uniform sampler2D density; uniform vec2 repeats;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=vMapUv*repeats;
      vec3 ray=normalize(vViewPosition);
      float facing=clamp(dot(normal,ray),.0,1.);
      float occlusion=smoothstep(.44,.67,texture2D(density,p+vec2(.013,.008)).r);
      outgoingLight*=1.-.26*occlusion;
      float a=0.;
      for(int i=0;i<5;i++){
        vec2 uv=p+float(i)*.0017*ray.xy;
        float n=texture2D(density,uv).r*.67+texture2D(density,uv*4.13).r*.24+texture2D(density,uv*23.).r*.09;
        a+=smoothstep(.505+.008*float(i),.653,n)*.2;
      }
      vec3 clouds=mix(vec3(.45,.55,.7),vec3(.99,.99,1.),a);
      outgoingLight=mix(outgoingLight,clouds,a*(repeats.x>10. ? .76 : .43));
      outgoingLight=mix(outgoingLight,vec3(.13,.46,.91),.72*exp(-facing*7.));
      outgoingLight+=vec3(.14,.31,.45)*exp(-facing*21.);
      #include <opaque_fragment>
    `)
  }
}
export async function loadWorld() {
  const loader=new T.TextureLoader()
  const [earth,sky]=await Promise.all([loader.loadAsync(earthURL),loader.loadAsync(skyURL)])
  earth.colorSpace=T.SRGBColorSpace
  earth.wrapS=T.RepeatWrapping
  earth.anisotropy=4
  sky.wrapS=T.MirroredRepeatWrapping
  // Resample the equirectangular NASA map as a polar equidistant disk.
  const disk=canvasMap(2048,2048,(ctx,n)=>{
    const source=document.createElement('canvas')
    source.width=4096;source.height=2048
    const c=source.getContext('2d')
    c.drawImage(earth.image,0,0,4096,2048)
    const pixels=c.getImageData(0,0,4096,2048).data
    const out=ctx.createImageData(n,n)
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const a=2*x/n-1,b=2*y/n-1,r=Math.sqrt(a*a+b*b)
      if(r>1)continue
      const lng=Math.atan2(a,b)+LON
      const i=4*(Math.min(2047,Math.floor(r*2048))*4096+Math.floor((lng/Math.PI/2+1.5)%1*4096)),j=4*(y*n+x)
      out.data[j]=pixels[i];out.data[j+1]=pixels[i+1];out.data[j+2]=pixels[i+2];out.data[j+3]=255
    }
    ctx.putImageData(out,0,0)
  })
  return {earth,sky,disk,clouds:cloudDensity()}
}
function atmosphere(parent,r) {
  return mesh(parent,new T.SphereGeometry(r*1.032,112,64),new T.ShaderMaterial({
    transparent:true,side:T.BackSide,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec3 n; varying vec3 eye;
    void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);eye=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec3 n;varying vec3 eye;
    void main(){float rim=pow(max(0.,-dot(normalize(n),normalize(eye))),2.);
    gl_FragColor=vec4(.18,.57,1.,min(.87,rim*12.));}`
  }))
}
export function buildOverview(tex) {
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,.1,800)
  scene.background=new T.Color(0x040d1c)
  const galaxy=group(scene);stars(galaxy)
  const sun=new T.DirectionalLight(0xfff8ec,3.85)
  sun.position.set(-3,5,6);scene.add(sun,new T.HemisphereLight(0xd3eeff,0x9cb7df,1.56))
  const earth=group(scene),disk=group(scene)
  const globe=mesh(earth,new T.SphereGeometry(40,120,84),new T.MeshPhongMaterial({map:tex.earth,specular:0x27354b,shininess:13}))
  weather(globe.material,tex,new T.Vector2(5,2))
  atmosphere(earth,40)
  const surface=mesh(disk,new T.CircleGeometry(46,144),new T.MeshPhongMaterial({map:tex.disk,color:0xddeaff,side:T.DoubleSide}))
  weather(surface.material,tex,new T.Vector2(4,4))
  surface.rotation.x=-Math.PI/2
  mesh(disk,new T.CylinderGeometry(46,45,2.6,144,1,true),new T.MeshStandardMaterial({color:0xadc9dd,side:T.DoubleSide}),0,-1.3)
  const rim=mesh(disk,new T.TorusGeometry(45.7,.64,8,128),basic(0xe0f6ff))
  rim.rotation.x=Math.PI/2
  const dome=mesh(disk,new T.SphereGeometry(46,128,64,0,Math.PI*2,0,Math.PI/2),new T.MeshPhongMaterial({color:0x69befe,transparent:true,opacity:.132,specular:0xabcfff,shininess:30,depthWrite:false,side:T.DoubleSide}))
  dome.scale.y=.74
  const grid=group(disk)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    line(grid,Array.from({length:51},(_,j)=>{
      const b=j*Math.PI/100
      return V(46*Math.cos(a)*Math.cos(b),34*Math.sin(b),46*Math.sin(a)*Math.cos(b))
    }),0x91dcff,.24)
  }
  for(let j=1;j<6;j++){
    const b=j*Math.PI/12
    line(grid,Array.from({length:101},(_,i)=>V(46*Math.cos(i*.062832)*Math.cos(b),34*Math.sin(b),46*Math.sin(i*.062832)*Math.cos(b))),0x91dcff,.19)
  }
  const glow=canvasMap(128,128,c=>{
    const g=c.createRadialGradient(64,64,3,64,64,63)
    for(const [p,v] of [[0,'#fffdc7'],[.25,'#ffb649a1'],[1,'#ff790000']])g.addColorStop(p,v)
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const halo=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  halo.scale.set(17,17,1);halo.position.set(-19,16,7);disk.add(halo)
  mesh(disk,new T.SphereGeometry(2.3),basic(0xffed9e),-19,16,7)
  mesh(disk,new T.SphereGeometry(2.1),new T.MeshPhongMaterial({color:0xc6d9ee}),21,15,-1)
  const marker=mesh(scene,new T.SphereGeometry(.91),basic(0xff702f))
  const pin=mesh(scene,new T.SphereGeometry(.68),basic(0xffffff))
  const pathsForWorld=[false,true].map(()=>({history:line(scene,[],0xff802e),predicted:line(scene,[],0x80e4ff,.66)}))
  const flatPos=s=>V(s.x/13000,34*Math.sqrt(1-wallRadius**2)*s.h/100000,wallRadius*46)
  const spherePos=s=>radial(s.a).multiplyScalar(40*(1+s.h/R))
  function view(isGlobe,aspect,az,el,zoom,m,s,paths,preview=false) {
    const store=pathsForWorld[Number(isGlobe)]
    const {history,predicted}=store
    const other=pathsForWorld[Number(!isGlobe)]
    other.history.visible=other.predicted.visible=false
    earth.visible=isGlobe;disk.visible=!isGlobe
    const time=s?.t||0
    camera.aspect=aspect;camera.updateProjectionMatrix()
    const yaw=az+(isGlobe?Math.PI/2+LON-.13:0)
    const pitch=clamp(el+ (isGlobe?.35:.36),-.1,1.42)
    const distance=(isGlobe?153:161)/zoom*Math.max(1,1/aspect)
    const target=V(0,isGlobe?0:8,0)
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(distance).add(target)
    camera.lookAt(target)
    galaxy.rotation.y=az*.3
    globe.rotation.y=ROT*Math.max(0,time)
    marker.position.copy(isGlobe?initial.clone().applyAxisAngle(up,globe.rotation.y).multiplyScalar(40.55):V(0,.91,wallRadius*46))
    marker.scale.setScalar(preview?1.3:.68)
    pin.visible=!!s
    if(s) {
      const at=f=>isGlobe?spherePos(f):flatPos(f).multiply(V(1,100/m.opts.height,1))
      pin.position.copy(at(s))
      if(store.prev!==m) {
        const points=m.frames.map(at)
        for(const l of [history,predicted]) {
          l.geometry.dispose()
          l.geometry=new T.BufferGeometry().setFromPoints(points)
        }
        store.prev=m
      }
      const n=m.frames.findIndex(f=>f.t>=time),i=n<0?m.frames.length:n
      history.geometry.setDrawRange(0,i);predicted.geometry.setDrawRange(i,Math.max(0,m.frames.length-i))
      dome.material.opacity=(100-m.opts.transparency)/190
    } else dome.material.opacity=.16
    history.visible=predicted.visible=!!paths && !!s
    return {scene,camera}
  }
  return view
}
export function environment(scene,tex) {
  const sky=mesh(scene,new T.SphereGeometry(55000000,56,36),new T.ShaderMaterial({
    uniforms:{photo:{value:tex.sky},globe:{value:false},altitudeKm:{value:0},dip:{value:0}},
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D photo;
    uniform bool globe;
    uniform float altitudeKm, dip;
    varying vec3 dir;
    float hash(vec2 p){return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453123);}
    void main(){
      vec3 d=normalize(dir);float a=atan(d.x,-d.z);
      float elevation=asin(clamp(d.y,-1.,1.));
      vec2 st=vec2(a,elevation)*510.;
      float star=smoothstep(.997,1.,hash(floor(st)))*max(0.,1.-length(fract(st)-.5)*2.);
      vec3 outer=vec3(.008,.018,.049)+star*.88;
      vec3 col;
      if(globe){
        // Angular height above the curved limb. Never stretch the strip of
        // ocean at the bottom of the launch panorama across the sky.
        float above=max(0.,elevation+dip);
        float width=.026+.26*exp(-altitudeKm/14.);
        vec3 zenith=mix(vec3(.055,.32,.66),outer,smoothstep(2.,36.,altitudeKm));
        float high=smoothstep(6.,58.,altitudeKm);
        vec3 blue=mix(vec3(.30,.62,.94),vec3(.12,.38,.81),high);
        vec3 haze=mix(vec3(.58,.75,.90),vec3(.36,.68,1.),high);
        col=mix(zenith,blue,exp(-above/width));
        col=mix(col,haze,exp(-above/(width*.21)));
        if(altitudeKm<8.){
          vec2 uv=vec2(.67+.63662*a,.021+above*1.52);
          col=mix(texture2D(photo,uv).rgb,col,smoothstep(.5,8.,altitudeKm));
        }
      }else{
        vec2 uv=vec2(.67+.63662*a,.021+elevation*1.52);
        float space=clamp(altitudeKm/68.,0.,1.3);
        float night=smoothstep(.04,1.,space+min(d.y,0.)*.24);
        col=mix(texture2D(photo,uv).rgb,outer,night);
        col+=smoothstep(.08,.82,space)*exp(-max(0.,d.y)*31.)*vec3(.17,.49,.85);
      }
      gl_FragColor=vec4(col,1.);
    }`
  }))
  sky.renderOrder=-10
  const earth=mesh(scene,new T.SphereGeometry(R,360,192),new T.MeshPhongMaterial({map:tex.earth,specular:0x18253c,shininess:16}))
  const disk=mesh(scene,new T.CircleGeometry(DISK,128),new T.MeshPhongMaterial({map:tex.disk}))
  weather(earth.material,tex,new T.Vector2(22,11))
  weather(disk.material,tex,new T.Vector2(22,22))
  disk.rotation.x=-Math.PI/2
  const haze=new T.FogExp2(0x87a6bb,.0026)
  scene.fog=haze
  return (s,m,camera)=>{
    const h=Math.max(0,s.h)
    sky.position.copy(camera.position)
    const uniforms=sky.material.uniforms
    const cameraHeight=Math.max(0,h+42+camera.position.y)
    uniforms.globe.value=m.globe
    uniforms.altitudeKm.value=(m.globe?cameraHeight:h)/1000
    uniforms.dip.value=m.globe?Math.acos(R/(R+cameraHeight)):0
    haze.color.setHex(0x7393a9).lerp(new T.Color(0x85b0d7),clamp(h/3600))
    haze.density=.00091/(1+h/310)*Math.exp(-h/23000)
    earth.visible=m.globe && h>2500;disk.visible=!m.globe && h>2500
    if(earth.visible) {
      const vertical=radial(s.a),forward=radial(s.a+Math.PI/2)
      const basis=new T.Matrix4().makeBasis(forward,vertical,forward.clone().cross(vertical)).transpose()
      earth.quaternion.setFromRotationMatrix(basis).multiply(new T.Quaternion().setFromAxisAngle(up,ROT*s.t))
      earth.position.set(0,-R-h-42,0)
    }
    if(disk.visible) disk.position.set(-s.x,-h-42,-SITE)
  }
}
