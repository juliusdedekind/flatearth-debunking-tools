import * as T from 'three'
import {random,canvasMap,mesh,group,booster,upper} from './models.js'
import {exhaust} from './exhaust.js'
import {V} from './world.js'
import {DEG,clamp} from './flight.js'

function particles(parent,map,additive=false) {
  const geom=new T.BufferGeometry(),max=1000
  const points=new Float32Array(max*3),colors=new Float32Array(max*4),sizes=new Float32Array(max)
  geom.setAttribute('position',new T.BufferAttribute(points,3))
  geom.setAttribute('tint',new T.BufferAttribute(colors,4))
  geom.setAttribute('size',new T.BufferAttribute(sizes,1))
  const mat=new T.ShaderMaterial({
    uniforms:{map:{value:map},scale:{value:1}},
    vertexShader:`
    #include <common>
    #include <logdepthbuf_pars_vertex>
    attribute vec4 tint; attribute float size; uniform float scale;
    varying vec4 color;
    void main(){
      color=tint;vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;gl_PointSize=max(1.,size*scale/max(.1,-p.z));
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader:`
    #include <common>
    #include <logdepthbuf_pars_fragment>
    varying vec4 color;uniform sampler2D map;
    void main(){
      #include <logdepthbuf_fragment>
      gl_FragColor=color*texture2D(map,gl_PointCoord);
    }`,transparent:true,depthWrite:false,blending:additive?T.AdditiveBlending:T.NormalBlending
  })
  const cloud=new T.Points(geom,mat)
  cloud.frustumCulled=false;cloud.renderOrder=additive?6:4;parent.add(cloud)
  let i=0
  return {
    emit(x,y,z,r,c,opacity) {
      if(i>=max || opacity<=0)return
      points.set([x,y,z],i*3);colors.set([(c>>16)/255,((c>>8)&255)/255,(c&255)/255,opacity],i*4);sizes[i++]=r
    },
    sync(scale) {
      mat.uniforms.scale.value=scale
      geom.setDrawRange(0,i)
      for(const a of Object.values(geom.attributes)) a.needsUpdate=true
      i=0
    }
  }
}
function glass(scene) {
  const shell=group(scene)
  const plane=mesh(shell,new T.CircleGeometry(15000,80),new T.MeshPhongMaterial({
    color:0x83ddff,transparent:true,side:T.DoubleSide,opacity:.2,shininess:31,depthWrite:false}))
  plane.rotation.x=Math.PI/2
  const outer=plane.clone()
  outer.material=plane.material.clone()
  shell.add(outer)
  const grid=new T.GridHelper(1600,64,0xe2faff,0xaee9ff)
  grid.material.transparent=true;grid.material.depthWrite=false;shell.add(grid)
  const rand=random(425),pts=[]
  for(let j=0;j<24;j++) {
    const a=j*Math.PI/12
    let p=V(0,0,0)
    for(let i=1;i<=13;i++){
      const b=a+(rand()-.5)*.31,r=i*3*(1+rand()*.51)
      const end=V(Math.cos(b)*r,0,Math.sin(b)*r)
      pts.push(p,end)
      if(i%2===0)pts.push(end,end.clone().add(V(rand()*14-7,0,rand()*12-6)))
      p=end
    }
  }
  const cracks=new T.LineSegments(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xeafaff}))
  shell.add(cracks)
  const ring=mesh(shell,new T.RingGeometry(1,1.037,96),new T.MeshBasicMaterial({color:0xffe6af,transparent:true,side:T.DoubleSide}))
  ring.rotation.x=Math.PI/2
  const scorch=mesh(shell,new T.CircleGeometry(6),new T.MeshBasicMaterial({color:0x201810,transparent:true,opacity:.83,side:T.DoubleSide}))
  scorch.rotation.x=Math.PI/2
  return (s,m)=>{
    shell.visible=!m.globe && s.gap<13500
    if(!shell.visible)return
    const hit=m.impact
    const y=hit.h+(hit.t<155?35:12)*Math.sin(hit.pitch*DEG)-s.h
    shell.position.set(s.age>=0&&!m.straight?12:0,y,0)
    plane.material.opacity=(1-m.opts.transparency/100)*clamp(1-s.gap/13500)
    outer.position.y=m.opts.thickness
    outer.material.opacity=plane.material.opacity*.27
    grid.material.opacity=.22*clamp(1-s.gap/1600)
    cracks.visible=s.age>=0
    cracks.scale.setScalar(clamp(s.age*3,.01,1)*100/m.opts.strength)
    scorch.visible=cracks.visible&&!m.straight
    ring.visible=scorch.visible&&s.age<2
    ring.scale.setScalar(1+s.age*70)
    ring.material.opacity=clamp(1-s.age/2)
  }
}
// Shade one soft billow from the same seeded density field as the cloud deck.
function vaporMap(noise) {
  const map=canvasMap(128,128,(c,n)=>{
    c.drawImage(noise.image,0,0,384,384,0,0,n,n)
    const image=c.getImageData(0,0,n,n),pixels=image.data
    for(let i=0;i<pixels.length;i+=4){
      const x=(i/4%n)/64-1,y=Math.floor(i/4/n)/64-1
      const detail=pixels[i]/255-.5, radius=Math.hypot(x,y)
      const value=255*clamp(.86+.13*x-.22*y+.65*detail)
      pixels[i]=pixels[i+1]=pixels[i+2]=value
      pixels[i+3]=255*clamp((.8-radius+detail*.9)*3)*clamp((1-radius)*8)
    }
    c.putImageData(image,0,0)
  })
  map.colorSpace=T.NoColorSpace
  return map
}
export function effects(scene,root,noise) {
  const rand=random(481)
  const puff=canvasMap(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'white');g.addColorStop(.45,'#ffffff92');g.addColorStop(1,'#ffffff00')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const smoke=particles(scene,puff),fire=particles(scene,puff,true),plume=exhaust(root)
  const vapor=particles(scene,vaporMap(noise))
  const dome=glass(scene)
  const pool=Array.from({length:450},()=>Array.from({length:6},()=>rand()))
  const debris=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0xc1cee9}),76)
  debris.frustumCulled=false;scene.add(debris)
  const fragment=new T.Object3D()
  const light=new T.PointLight(0xff7f24,0,150,1.6);scene.add(light)
  return (s,m,scale,time,quality)=>{
    const {t,h,age}=s,k=[.35,.6,.85,1][quality],clock=t===-10?time:t
    dome(s,m)
    const attached=t<155||m.straight
    const strength=clamp(s.thrust/(attached?7500000:980000))
    const engine=attached?booster:upper
    plume(s,engine,strength,quality)
    light.intensity=0
    if(t<8) {
      for(let i=0;i<85*k;i++){
        const [a,b,c]=pool[i],f=(a+clock*.28+40)%1
        smoke.emit(1.81+f*9,-s.h+10-f*8+f*(b-.5)*5,1+f*(c-.5)*4,1+f*6,0xf6ffff,.31*(1-f))
      }
      if(t>-6)for(let i=0;i<95*k;i++){
        const [a,b,c]=pool[i],f=(a+clock*.91+40)%1
        smoke.emit((i%2?-1:1)*(9-8*f),-s.h-35+Math.sin(f*3.14)*3+b,6*c-3,1+2*f,0xe9f8ff,.48*(1-f))
      }
    }
    if(t>-3 && t<23) for(let i=0;i<375*k;i++){
      const [a,b,c,d,e]=pool[i],f=(a*1.3+t*.093+10)%1
      const spread=f*Math.min(90,(t+3)*9)
      const lit=clamp(1-spread/28)*clamp(1-h/85)
      const value=176+70*d
      const color=(Math.min(255,value+120*lit)<<16) | ((value+6*lit)<<8) | (value-66*lit)
      vapor.emit((i%2?1:-1)*spread,f*(4+(t+3)*b)-h-37,
        (c-.5)*(spread+15),7+(10+e*25)*f,color,clamp((t+3)/2)*clamp((23-t)/14)*.54)
    }
    if(strength>0) {
      light.position.set(0,engine.exit-3,2).applyQuaternion(root.quaternion).add(root.position)
      light.intensity=900*strength
      if(h<40000&&t>2)for(let i=0;i<150*k;i++){
        const [a,b,c,d]=pool[i],f=(a+clock*.52)%1
        const p=V((b-.5)*f*35,-34-f*260,(c-.5)*f*28).applyQuaternion(root.quaternion).add(root.position)
        vapor.emit(p.x,p.y,p.z,10+f*46,0xf4f0ea,clamp(f*16)*(1-f)*d*.52*(1-h/40000))
      }
    }
    debris.count=0
    if(age>=0) {
      const boom=!m.straight
      const o=boom?12:0, y=boom?0:35-s.depth
      if(boom && age<2.4){
        fire.emit(o,y,0,105*clamp(1-age/1.1),0xffd18a,1.8)
        light.position.set(o,y-3,4);light.intensity=25000*clamp(1-age/2.4)
      }
      for(let i=0;i<(boom?75:27);i++){
        const [a,b,c,d,e]=pool[i],v=boom?68:19
        const x=o+(a-.5)*age*v,z=(b-.5)*age*v,dy=y-4.91*age*age-age*c*v*.37
        fragment.position.set(x,dy,z)
        fragment.rotation.set(a*age*9,b*age*5,age*d*4)
        fragment.scale.set((.17+e)*(boom?1.6:.53),.22,.57+d)
        fragment.updateMatrix()
        debris.setMatrixAt(debris.count++,fragment.matrix)
        if(boom) {
          fire.emit(x,dy,z,3+d*4,0xff8726,clamp(2-age*.31))
          for(let j=0;j<4;j++)smoke.emit(x*(1-j*.042),dy*(1-j*.067),z,2+j*2,0x443a3c,.64)
        }
      }
      if(boom)for(let i=0;i<340*k;i++){
        const [a,b,c,d,e]=pool[i],v=(8+age*16)*b
        const x=o+(a-.5)*v,dy=(c-.52)*v,z=(d-.5)*v
        smoke.emit(x,dy,z,(9+age*6)*e,0x594c4b,clamp(1-age/10)*.53)
        fire.emit(x,dy,z,3+17*e, d>.7?0xffba31:0xff4910,clamp(1-age/3))
      }
    }
    debris.instanceMatrix.needsUpdate=true
    for(const p of [fire,smoke,vapor])p.sync(scale)
  }
}

// One screen-space pass for heat shimmer, glass distortion and highlights.
export function lens(renderer,noise){
  const scene=new T.Scene(), camera=new T.Camera(),vp=new T.Vector4()
  const u={frame:{value:null},engine:{value:new T.Vector2()},axis:{value:new T.Vector2()},t:{value:0},speed:{value:0},
    noise:{value:noise},heat:{value:0},clearance:{value:0},glass:{value:0},ratio:{value:1}}
  const mat=new T.ShaderMaterial({
    uniforms:u,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 st;
    uniform sampler2D frame,noise;
    uniform vec2 engine,axis;
    uniform float t,heat,clearance,speed,glass,ratio;
    void main(){
      vec2 d=(st-engine)*vec2(ratio,1.);
      float span=max(.001,length(axis));
      float along=dot(d,axis)/(span*span);
      float side=length(d-axis*along)/span;
      float f=heat*smoothstep(.02,.21,along-clearance/span)*(1.-smoothstep(.68,1.8,along))
        *(1.-smoothstep(.03,.17+.12*max(along,0.),side));
      vec2 warp=vec2(0.);
      if(f>0.){
        vec2 uvFlow=(d-axis*t*.75)/span;
        warp=(vec2(textureLod(noise,uvFlow,0.).r,textureLod(noise,uvFlow+.37,0.).r)-.5)
          *min(span,.32)*.036*f/vec2(ratio,1.);
      }
      vec2 q=st-.5;
      float shard=sin(12.*atan(q.y,q.x)+length(q)*39.);
      vec2 uv=st+warp+.006*glass*shard*q;
      vec3 c=texture2D(frame,uv).rgb;
      vec3 glow=vec3(0.);
      for(int i=0;i<6;i++){
        float a=float(i)*1.0472;
        vec3 b=texture2D(frame,uv+vec2(cos(a)/ratio,sin(a))*.013).rgb;
        glow+=b*max(0.,b.r-.76);
      }
      vec3 blur=texture2D(frame,uv+q*.007).rgb;
      c=mix(c,blur,smoothstep(.25,.58,length(q))*.35*speed);
      gl_FragColor=vec4(c+glow*.138,1.);
    }`
  })
  mesh(scene,new T.PlaneGeometry(2,2),mat).frustumCulled=false
  const buffers=new Map()
  return (s,m,root,eye)=>{
    if(!(s.thrust>0 || s.age>=0 && s.age<4 || s.gap<1400))return
    renderer.getCurrentViewport(vp)
    const key=vp.z+'x'+vp.w
    if(!buffers.has(key)){
      if(buffers.size>3){for(const b of buffers.values())b.dispose();buffers.clear()}
      const frame=new T.FramebufferTexture(vp.z,vp.w)
      frame.minFilter=frame.magFilter=T.LinearFilter
      buffers.set(key,frame)
    }
    u.frame.value=buffers.get(key)
    renderer.copyFramebufferToTexture(u.frame.value,new T.Vector2(vp.x,vp.y))
    const engine=s.t<155||m.straight?booster:upper
    const inView=d=>V(0,engine.exit-d,0).applyMatrix4(root.matrixWorld).applyMatrix4(eye.matrixWorldInverse)
    const e=inView(0),tail=inView(36),radius=engine.ring+engine.radius
    // A plume crossing the camera plane would project back over the rocket.
    u.heat.value=0
    if(-e.z>radius+eye.near && -tail.z>eye.near){
      // Protect the whole bell cluster, including the near rim in oblique
      // views. Measure its radius at the nearest depth in viewport heights.
      u.clearance.value=.5*eye.projectionMatrix.elements[5]*radius/(-e.z-radius)
      e.applyMatrix4(eye.projectionMatrix)
      tail.applyMatrix4(eye.projectionMatrix)
      u.engine.value.set(.5+e.x*.5,.5+e.y*.5)
      u.axis.value.set((tail.x-e.x)*vp.z/vp.w*.5,(tail.y-e.y)*.5)
      u.heat.value=clamp(s.thrust/7500000)*clamp(s.rho)**.5
    }
    u.speed.value=clamp(s.speed/3000)
    u.glass.value=m.globe?0:clamp(1-s.gap/1400)*(1-m.opts.transparency/100)*2
    u.t.value=s.t;u.ratio.value=vp.z/vp.w
    renderer.autoClear=false
    renderer.render(scene,camera)
    renderer.autoClear=true
  }
}
