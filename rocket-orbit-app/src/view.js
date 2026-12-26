import * as T from 'three'
import {loadWorld,environment,buildOverview,V} from './world.js'
import {effects,lens} from './effects.js'
import {rocketModel,padModel} from './models.js'
import {DEG,clamp} from './flight.js'

export const cameras=['Cinematic','Launchpad','Tracking','Chase','Side','Onboard','Engine','Free','Earth overview','Trajectory','Impact']
export function controls(mode='Cinematic') {
  return {mode,az:0,el:0,panX:0,panY:0,zoom:1,pos:null,target:null}
}
export async function createView(canvas) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,logarithmicDepthBuffer:true,alpha:false,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const tex=await loadWorld()
  const overview=buildOverview(tex)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.1,70000000)
  const sun=new T.DirectionalLight(0xffe3bf,3.1)
  sun.position.set(62,39,37)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-67,right:67,top:72,bottom:-72,near:1,far:200})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.bias=-.00016;sun.shadow.normalBias=.027
  scene.add(sun,new T.HemisphereLight(0xd6ebff,0xabb1ca,1.65))
  const model=rocketModel(scene),site=padModel(scene)
  const env=environment(scene,tex),fx=effects(scene,model.root,tex.clouds),post=lens(renderer,tex.clouds)
  const lineMat=new T.LineBasicMaterial({color:0xff9d51,transparent:true,opacity:.84})
  const trail=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:221},()=>V())),lineMat)
  trail.frustumCulled=false;scene.add(trail)
  const arrows=[0x74dfff,0xff7854,0x86ffbe,0xffffff,0xffffff].map((color,i)=>{
    const a=new T.ArrowHelper(V(0,1,0),V(),1,color,3,1)
    scene.add(a)
    return a
  })
  let width,height,quality=2,pixel=1
  function resize(q){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(w!==width||h!==height||q!==quality){
      quality=q;width=w;height=h
      pixel=Math.min(devicePixelRatio,[.7,1,1.45,2][q])
      renderer.setPixelRatio(pixel);renderer.setSize(w,h,false)
      sun.castShadow=quality>0
    }
  }
  function preview(dest,isGlobe,az,el){
    renderer.setScissorTest(false)
    renderer.setViewport(0,0,Math.min(width,320),Math.min(height,204))
    const w=Math.min(width,320),h=Math.min(height,204)
    const o=overview(isGlobe,w/h,az,el,isGlobe?1.06:1.26,null,null,false,true)
    renderer.render(o.scene,o.camera)
    dest.getContext('2d').drawImage(canvas,0,canvas.height-h*pixel,w*pixel,h*pixel,0,0,dest.width,dest.height)
  }
  function render(rect,state,m,cam,flags,dt,realTime) {
    const {width:w,height:h,left}=rect
    const top=rect.top-canvas.getBoundingClientRect().top
    if(!w||!h)return
    renderer.setScissorTest(true)
    renderer.setViewport(left,height-top-h,w,h)
    renderer.setScissor(left,height-top-h,w,h)
    const s=state, {t,age}=s, {globe,straight}=m
    const broken=age>=0&&!straight
    const attached=t<155||straight
    const {root,first,second,halves}=model
    const pitch=s.pitch*DEG
    const cinematic=cam.mode==='Cinematic'
    let mode=cam.mode
    if(cinematic) {
      mode=t<4?'Launchpad':t<12?'Tracking':t<27?'Chase':'Side'
      if(t>=27 && t<151) mode=t%36<17?'Chase':'Side'
      if(m.impact && t>m.impact.t-7)mode='Impact'
      if(age>=(straight?11:6.5))mode='Earth overview'
      if(m.insertion && t>=m.insertion.t+5)mode='Earth overview'
      if(flags.replay && age>=1 && age<3)mode='Chase'
      if(flags.replay && age>=3)mode='Side'
    }
    if(mode==='Earth overview' || mode==='Trajectory'){
      const overviewView=overview(globe,w/h,cam.az+(globe?s.a:0),cam.el,clamp(cam.zoom*(mode==='Trajectory'?.86:1),.56,1.52),m,s,flags.path||mode==='Trajectory')
      renderer.render(overviewView.scene,overviewView.camera)
      cam.pos=null
      return
    }
    root.visible=!broken||age<.14
    const shake=straight && age>=0 && age<8
    root.rotation.z=pitch-Math.PI/2+(shake?.01*Math.sin(t*50):0)
    root.scale.y=broken?clamp(1-age*5,.1,1):1
    root.position.set(0,-35*root.scale.y,0).applyQuaternion(root.quaternion)
    if(shake)root.position.x+=Math.sin(t*34)*.19
    first.visible=attached||t<171
    first.position.y=attached?0:-Math.pow(t-155,2)*2.8
    first.rotation.z=attached?0:(t-155)*.05
    second.visible=true
    for(let i=0;i<2;i++){
      const f=halves[i],d=globe?Math.max(0,t-187):0
      f.visible=d<13
      f.position.set((i*2-1)*d*8,-d*d*2,0)
      f.rotation.x=(i*2-1)*d*.28
    }
    site.pad.visible=s.h<4800
    site.pad.position.set(-s.x,-35-s.h,0)
    site.arm.rotation.z=.28*clamp((t+4)/5)
    const focus=attached||broken?V():V(Math.cos(pitch)*18,Math.sin(pitch)*18,0)
    let pos=V(26,-13,116),target=focus.clone()
    if(mode==='Launchpad' && !flags.setup && t>=0){
      pos.y-=Math.min(32,s.h)
      if(t>=3)pos.z+=Math.min(s.h*.26,300)
    }
    if(mode==='Tracking') {
      pos=V(-52-s.x,-38-s.h,172)
      if(s.h>1300) pos.setLength(360)
    }
    if(mode==='Side') pos=V(-12,34,attached?144:79)
    if(mode==='Chase') pos=V(-42,30,attached?107:69)
    // Give the visible exhaust room above the playback controls.
    if(cinematic && attached && !broken && (mode==='Chase'||mode==='Side')){
      target.add(V(0,-13,0).applyQuaternion(root.quaternion))
      pos.multiplyScalar(mode==='Chase'?1.44:1.17)
    }
    if(mode==='Free')pos=V(34,24,126)
    if(mode==='Impact') {
      pos=V(38,straight?-22:-33,straight?111:88)
      if(straight)target.y=clamp(1-s.gap/500)*5
      if(age>0)pos.multiplyScalar(1+Math.min(10,age)*.12)
    }
    if(broken && ['Onboard','Engine'].includes(mode))pos=V(-37,-26,84)
    else if(mode==='Onboard'||mode==='Engine'){
      const eng=mode==='Engine'
      pos=V(0,eng?(attached?-28.5:14):22,eng?6.3:3.3).applyQuaternion(root.quaternion)
      const aim=w<h?17:5.5+10*clamp(1.9-w/h)
      target=pos.clone().add(V(0,-38,eng?-aim:4).applyQuaternion(root.quaternion))
    }
    if(!['Onboard','Engine','Tracking'].includes(mode))pos.add(focus)
    if(!flags.setup&&mode==='Launchpad')pos.z+=23
    if(mode==='Tracking')target.copy(focus)
    const direction=pos.clone().sub(target)
    const sphere=new T.Spherical().setFromVector3(direction)
    if(!flags.setup && !['Onboard','Engine'].includes(mode)){
      const extent=attached?Math.abs(Math.cos(pitch)):.4
      sphere.radius*=Math.max(1,(.4+.56*extent)*h/w)
    }
    sphere.theta+=cam.az;sphere.phi=clamp(sphere.phi-cam.el,.045,Math.PI-.045)
    sphere.radius/=cam.zoom
    const offset=V(cam.panX,cam.panY,0).applyAxisAngle(V(0,1,0),sphere.theta)
    target.add(offset)
    pos.setFromSpherical(sphere).add(target)
    if(s.h<500) pos.y=Math.max(-40.1-s.h,pos.y)
    if(cam.pos && dt>0 && !flags.setup && mode!=='Tracking' && !flags.seeking) {
      const a=1-Math.exp(-dt*7.5)
      pos.lerp(cam.pos,1-a);target.lerp(cam.target,1-a)
    }
    cam.pos=pos.clone();cam.target=target.clone()
    camera.position.copy(pos)
    if(t>-3&&t<9 || shake || age>=0&&age<.69) camera.position.x+=Math.sin(t*82)*.18
    const fov=m.opts.fov
    camera.fov=fov
    camera.aspect=w/h;camera.clearViewOffset()
    if(flags.setup) {
      const mobile=w<720
      const dx=mobile?0:Math.min(198,w*.143)
      camera.setViewOffset(w,h,-dx,mobile?h*.018:0,w,h)
    } else camera.setViewOffset(w,h,0,h*.018,w,h)
    // Mount the engine view to the vehicle, with the plume along the long
    // dimension of the pane as the rocket pitches away from vertical.
    camera.up.set(0,1,0)
    if(mode==='Engine'&&!broken){
      if(w<h)camera.up.set(0,0,-1)
      else camera.up.set(-1,0,0).applyQuaternion(root.quaternion)
    }
    camera.updateProjectionMatrix();camera.lookAt(target)
    env(s,m,camera)
    fx(s,m,h*pixel/(2*Math.tan(fov*DEG/2)),realTime,quality)
    trail.visible=flags.path && t>3
    if(trail.visible) {
      const vertices=trail.geometry.attributes.position
      for(let i=0;i<=220;i++){
        const prev=m.sample(Math.max(0,t-i*.19))
        vertices.setXYZ(i,prev.x-s.x,prev.h-s.h,-.35)
      }
      vertices.needsUpdate=true
    }
    for(const [i,arrow] of arrows.entries()){
      arrow.visible=flags.vectors && !broken
      if(!arrow.visible)continue
      const dir=[V(s.horizontal,s.u,0),V(0,-1,0),V(Math.cos(pitch),Math.sin(pitch),0),V(1,0,0),V(0,1,0)][i]
      if((!s.thrust&&i===2)||!dir.length()){arrow.visible=false;continue}
      arrow.position.copy(focus);arrow.position.z=3.5
      arrow.setDirection(dir.normalize());arrow.setLength([46,34,39,23,24][i],i>2?1:4,2)
    }
    renderer.render(scene,camera)
    if(quality>=2)post(s,m,root,camera)
  }
  return {preview,render,resize,renderer}
}
