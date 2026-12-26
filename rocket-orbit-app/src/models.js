import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {DEG} from './flight.js'

export const group = parent => { const g=new T.Group(); parent?.add(g); return g }
export function mesh(parent,geo,mat,x=0,y=0,z=0) {
  const m = new T.Mesh(geo,mat)
  m.position.set(x,y,z)
  parent.add(m)
  return m
}
export function random(seed) {
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
export function canvasMap(w,h,paint) {
  const c=document.createElement('canvas')
  c.width=w;c.height=h;paint(c.getContext('2d'),w,h)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
// Batch the fixed details of each moving assembly into a single draw call.
function builder(parent) {
  let parts=[]
  function add(geom,color,x,y,z,rotation) {
    const g=geom.index?geom.toNonIndexed():geom
    if(rotation) g.applyQuaternion(rotation)
    g.translate(x,y,z)
    const c=new T.Color(color), data=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<data.length;i+=3) c.toArray(data,i)
    g.setAttribute('color',new T.BufferAttribute(data,3))
    g.deleteAttribute('uv')
    parts.push(g)
  }
  const box=(x,y,z,w,h,d,c)=>add(new T.BoxGeometry(w,h,d),c,x,y,z)
  const cyl=(x,y,z,r,h,c,top=r,n=20)=>add(new T.CylinderGeometry(top,r,h,n),c,x,y,z)
  const ball=(x,y,z,r,c)=>add(new T.SphereGeometry(r,24,16),c,x,y,z)
  function beam(a,b,r,c,n=6) {
    const A=new T.Vector3(...a),B=new T.Vector3(...b), axis=B.clone().sub(A)
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.clone().normalize())
    add(new T.CylinderGeometry(r,r,axis.length(),n),c,...A.lerp(B,.5).toArray(),q)
  }
  function finish() {
    const result=mesh(parent,mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,metalness:.16,roughness:.69}))
    result.castShadow=result.receiveShadow=true
    for(const p of parts)p.dispose()
    parts=[]
    return result
  }
  return {box,cyl,ball,beam,finish}
}
const black=0x16202d, steel=0x657488, dark=0x364150, white=0xf8faf8, light=0xc6ced2, red=0xc54532, gold=0xf3aa36
// Exit plane, bell radius and radius of the eight outer engines in vehicle metres.
export const booster={exit:0,radius:.53,ring:1.18}, upper={exit:42.6,radius:1.45,ring:0}
export function rocketModel(parent) {
  const root=group(parent), first=group(root), second=group(root)
  const {box,cyl,beam,finish}=builder(first)
  for(let i=0;i<9;i++) {
    const a=i*Math.PI/4,x=i===8?0:Math.sin(a)*booster.ring,z=i===8?0:Math.cos(a)*booster.ring
    cyl(x,booster.exit+.72,z,booster.radius,1.44,black,.24)
    for(let j=0;j<4;j++) cyl(x,.12+j*.21,z,booster.radius-j*.04,.055,steel)
    cyl(x,1.5,z,.37,.46,steel)
  }
  cyl(0,2.3,0,1.85,1.4,black,1.85,48)
  cyl(0,21.8,0,1.85,37.6,white,1.85,48)
  cyl(0,42.4,0,1.87,4.8,black,1.87,48)
  for(const y of [3.1,4.2,7,11,18,25,32,37.2,39.7,40.2,44.75]) cyl(0,y,0,1.866,.065,y>40?steel:light,1.866,48)
  for(let j=0;j<4;j++) {
    const a=j*Math.PI/2+.78,s=Math.sin(a),c=Math.cos(a)
    beam([s*1.84,3,c*1.84],[s*1.84,40,c*1.84],.064,light)
    for(const k of [-1,1]) beam([s*1.75+c*.65*k,2.35,c*1.75-s*.65*k],[s*2,11,c*2],.17,black)
    beam([s*1.98,3,c*1.98],[s*2.04,10.5,c*2.04],.27,black)
    beam([s*1.88,37.3,c*1.88],[s*2.15,40.8,c*2.15],.25,black)
    for(let i=0;i<9;i++) beam([s*2+c*.4,38+i*.29,c*2-s*.4],[s*2-c*.4,38+i*.29,c*2+s*.4],.05,dark)
  }
  box(0,34.2,1.85,1.32,.8,.04,white)
  for(let i=0;i<7;i++) box(0,33.84+i*.12,1.88,1.32,.06,.03,red)
  box(-.34,34.37,1.91,.64,.45,.05,0x174586)
  finish()
  const ink=canvasMap(256,1536,c=>{
    c.fillStyle='#112b50';c.font='bold 180px Arial';c.textAlign='center'
    for(const [i,ch] of [...'AURORA'].entries()) c.fillText(ch,128,470+i*195)
    c.fillStyle='#e44c1c';c.beginPath();c.moveTo(39,274);c.lineTo(148,31);c.lineTo(209,281);c.lineTo(134,187);c.fill()
  })
  mesh(first,new T.CylinderGeometry(1.859,1.859,13,20,1,true,-.46,1.12),new T.MeshBasicMaterial({map:ink,transparent:true}),0,24)
  const b=builder(second)
  b.cyl(0,upper.exit+1.4,0,upper.radius,2.8,dark,.56)
  for(let i=0;i<10;i++) b.cyl(0,42.75+i*.26,0,1.44-i*.08,.05,steel)
  b.cyl(0,50.1,0,1.85,10.6,white,1.85,48)
  b.cyl(0,55.5,0,1.87,.66,black)
  b.cyl(0,59.4,0,1.43,7.2,0xc19355)
  for(let i=0;i<11;i++) b.cyl(0,56+i*.67,0,1.48,.19,dark)
  b.cyl(0,63,0,1.46,.35,steel)
  b.cyl(0,64,0,.46,1.9,light,.01)
  for(const side of [-1,1]) {
    b.box(side*1.49,59,0,.18,6.42,1.41,0x1c2c4c)
    b.box(side*1.55,58,0,.15,.34,1.42,light)
  }
  for(const y of [45.2,46,53.9,54.4]) b.cyl(0,y,0,1.871,.12,light)
  b.finish()
  const halves=[-1,1].map(side=>{
    const half=group(root)
    const profile=[[1.84,55.4],[2.6,57.1],[2.6,63.4],[2.55,64.3],[2.35,65.6],[2.02,66.72],[1.55,67.8],[.92,68.95],[.47,69.61],[.08,70],[0,70]]
    const shell=mesh(half,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),40,side<0?Math.PI:0,Math.PI),new T.MeshStandardMaterial({color:white,roughness:.54,side:T.DoubleSide}))
    shell.castShadow=shell.receiveShadow=true
    for(const [y,r,h] of [[57.34,2.606,.11],[63.41,2.605,.045],[57.02,2.58,.08]])
      mesh(half,new T.CylinderGeometry(r,r,h,36,1,true,side<0?Math.PI:0,Math.PI),new T.MeshStandardMaterial({color:steel}),0,y)
    return half
  })
  return {root,first,second,halves}
}

export function padModel(parent) {
  const pad=group(parent), arm=group(pad)
  const {box,cyl,beam,ball,finish}=builder(pad)
  // Access tower with steel cross-bracing, utility lines and safety rails.
  const tx=-10,tz=-2
  box(tx,27,tz,3.4,67,3.7,dark)
  for(let i=0;i<15;i++) {
    const y=i*4.6-6,c=i%6>=3?red:light
    for(const k of [-1,1]) {
      for(const j of [-1,1]) {
        box(tx+3*k,y+2.3,tz+3*j,.38,4.6,.38,c)
        beam([tx+3*k,y,tz+3*j],[tx-3*k,y+4.6,tz+3*j],.117,c)
        beam([tx+3*k,y,tz+3*j],[tx+3*k,y+4.6,tz-3*j],.117,c)
      }
      for(const h of [.5,1]) {
        box(tx,y+h,tz+3.24*k,6.6,.047,.05,gold)
        box(tx+3.24*k,y+h,tz,.05,.047,6.6,gold)
      }
    }
    box(tx,y,tz,6.9,.32,6.9,c)
    for(let k=-3;k<=3;k++) box(tx+k,y+.5,tz+3.24,.046,1,.046,gold)
    box(tx-2.22,y+1.63,tz,1.01,3.26,3.9,steel)
    for(let k=0;k<4;k++) box(tx-2.2,y+2.8-k*.52,tz+2,1,.23,.05,black)
  }
  for(let i=0;i<5;i++) cyl(tx-1.61+i*.83,26,tz+2.27,.16+i*.015,64,i%2?light:steel)
  box(tx,62.9,tz,7.7,1,7.7,red)
  box(tx,64.45,tz,4.6,2.1,4.9,light)
  box(tx,64.62,tz+2.47,4.35,.74,.12,dark)
  for(const [x,h] of [[-2.9,6],[1,12],[3,5]]) {
    cyl(tx+x,63+h/2,tz,.099,h,light,.04)
    ball(tx+x,63+h,tz,.17,0xff3d03)
  }
  for(let i=0;i<4;i++) {
    const y=10+i*13
    box(-5,y,-1,5.3,.33,2,dark)
    beam([-7,y-3,-.25],[-3.5,y,-.25],.2,steel)
    box(-5,y+1,-.12,5.2,.09,.09,gold)
  }
  // Mobile launch platform, hold-down posts and flame trench.
  box(0,-6,0,38,2,25,0x929397)
  box(0,-4.7,0,31,.5,22,black)
  for(let k=-1;k<=1;k+=2) {
    box(k*6.4,-2.8,0,8.5,3.5,17,dark)
    box(k*6.4,-1,0,8.7,.32,17.3,steel)
    box(k*13.1,-5.2,0,4,2.7,25,light)
    for(let i=-3;i<=3;i++) {
      box(k*6.4+i*1.2,-2.82,8.51,.22,3.4,.33,black)
      box(k*6.4+i*1.2,-.4,8.6,.051,1.13,.051,gold)
    }
    for(let i=0;i<3;i++) box(k*6.4,-.73+i*.35,8.6,8.32,.056,.056,gold)
    for(const z of [-1,1]) {
      box(k*2.24,.06,z*1.61,.65,2,.72,steel)
      beam([k*2.3,1,z*1.6],[k*1.13,1.96,z*1.12],.27,dark)
    }
    for(let i=0;i<4;i++) {
      const z=2.8+i*1.4
      beam([k*3,-.57,z],[k*11,-.57,z],.21,light)
      beam([k*11,-.57,z],[k*13,-4,z],.21,light)
    }
  }
  const b=builder(arm)
  arm.position.set(-4.5,-1,-2.1)
  for(let i=0;i<13;i++) {
    const y=i*4.2
    for(const z of [-1,1]) {
      b.box(0,y+2.1,z,.29,4.25,.29,black)
      b.box(1.62,y+2.1,z,.26,4.25,.26,dark)
      b.beam([0,y,z],[1.62,y+4.2,z],.14,dark)
      b.beam([1.62,y,z],[0,y+4.2,z],.11,steel)
    }
    b.box(.8,y,0,2,.21,2.55,steel)
  }
  for(const y of [15,32,40,52]) b.box(2,y,.41,3.3,.7,2.65,dark)
  b.finish()
  // Water tower and tank farm.
  for(let j=0;j<8;j++) {
    const x=55+Math.cos(j*.785)*4.4,z=-58+Math.sin(j*.785)*4.4
    cyl(x,8,z,.35,31,light)
    beam([x,1,z],[55+Math.cos((j+1)*.785)*4.4,12,-58+Math.sin((j+1)*.785)*4.4],.08,steel)
  }
  cyl(55,8,-58,1.23,31,white)
  cyl(55,22,-58,2,5,white,6.8)
  cyl(55,26.6,-58,6.8,4.2,white)
  cyl(55,29.4,-58,6.8,1.4,light,1.6)
  cyl(55,28.72,-58,6.9,.3,red)
  for(const [x,z,r] of [[35,-42,5.8],[49,-47,4.2],[-29,-54,8],[-48,-52,6],[89,-18,7]]) {
    ball(x,r-4.1,z,r,white)
    for(const k of [-1,1]) cyl(x+k*r*.63,-4.4,z,.44,5,steel)
    cyl(x,r*2-3.94,z,.59,.93,dark)
    beam([x,-5.75,z],[10,-5.75,z],.38,light)
  }
  const rng=random(25)
  for(let i=0;i<52;i++) {
    const x=(rng()-.5)*440,z=-78-rng()*145,w=6+rng()*17,d=7+rng()*13,h=2+rng()*5
    box(x,h/2-7,z,w,h,d,light)
    box(x,h-7,z,w+.33,.44,d+.33,steel)
    box(x,h-8,z+d/2,w*.88,.74,.08,dark)
    box(x,h-6.2,z,w*.3,.97,d*.4,steel)
    for(let j=-3;j<=3;j++)box(x+w*.12*j,h-8,z+d/2+.04,.13,.75,.1,white)
    box(x+1,-6.1,z+d/2+.05,w*.26,1.8,.08,steel)
  }
  for(const [x,z,h] of [[-52,11,58],[81,-84,63],[103,11,68],[-78,-82,47],[-105,120,65]]){
    for(const k of [-1,1]) {
      beam([x+k*1.13,-7,z],[x+k*.42,h-12,z],.15,light)
      for(let y=0;y<h-15;y+=3) beam([x+k*(1-y/h),y,z],[x-k*(1-y/h),y+3,z],.096,steel)
    }
    cyl(x,h-6,z,.17,12,white)
    ball(x,h,z,.25,red)
    beam([x,h-12,z],[x+34,-7,z+48],.039,dark)
    beam([x,h-12,z],[x-39,-7,z-29],.039,dark)
  }
  finish()
  const terrain=canvasMap(1536,1536,(c,n)=>{
    const a=c.createImageData(n,n)
    for(let i=0;i<a.data.length;i+=4) {
      const v=rng()*68,x=(i/4)%n,y=Math.floor(i/4/n)
      const f=Math.sin(x*.04+Math.sin(y*.08))*8+Math.sin(y*.34)*9
      a.data.set([71+v+f,84+v+f,35+v*.8+f,255],i)
    }
    c.putImageData(a,0,0)
    c.fillStyle='#aaaba6';c.fillRect(610,666,342,200)
    for(const angle of [0,Math.PI/2,-.64]){
      c.save();c.translate(768,768);c.rotate(angle)
      c.fillStyle='#535860';c.fillRect(-1100,-12,2200,24)
      c.setLineDash([16,15]); c.strokeStyle='#e5c689';c.beginPath();c.moveTo(-1100,0);c.lineTo(1100,0);c.stroke()
      c.restore()
    }
    for(let i=0;i<7500;i++){
      c.fillStyle=rng()>.5?'#ffffff16':'#0000001a'
      c.fillRect(607+rng()*345,660+rng()*210,rng()*6,rng()*3)
    }
    c.strokeStyle='#d6d1c8';c.lineWidth=7;c.beginPath();c.arc(768,768,360,0,Math.PI*2);c.stroke()
  })
  const ground=mesh(pad,new T.PlaneGeometry(580,580),new T.MeshStandardMaterial({map:terrain}),0,-7,0)
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true
  const island=mesh(pad,new T.CircleGeometry(3900,96),new T.MeshStandardMaterial({color:0x687844}),-200,-8,3580)
  island.rotation.x=-Math.PI/2
  const water=canvasMap(1024,1024,(c,n)=>{
    c.fillStyle='#357895';c.fillRect(0,0,n,n)
    for(let i=0;i<6800;i++){
      c.fillStyle=i%3?'#1327452c':'#c4f7ff46'
      c.fillRect(rng()*n,rng()*n,rng()*45,1+rng()*2)
    }
  })
  water.wrapS=water.wrapT=T.RepeatWrapping;water.repeat.set(560,560)
  const ocean=mesh(pad,new T.CircleGeometry(80000,96),new T.MeshPhongMaterial({map:water,specular:0xb1ced8,shininess:18}),0,-11,0)
  ocean.rotation.x=-Math.PI/2
  const leaves=canvasMap(256,192,c=>{
    for(let j=0;j<7200;j++){
      const a=rng()*Math.PI*2,r=Math.sqrt(rng())
      const x=126+Math.cos(a)*r*112,y=105+Math.sin(a)*r*78+9*Math.sin(x*.09)
      const l=(186-y)*.21+9+rng()*20
      c.fillStyle='hsl('+(70+rng()*34)+',30%,'+l+'%)'
      c.beginPath();c.arc(x,y,1+rng()*6,0,2*Math.PI);c.fill()
    }
  })
  const trees=new T.InstancedMesh(new T.PlaneGeometry(2.5,2.1),new T.MeshBasicMaterial({map:leaves,alphaTest:.4,side:T.DoubleSide}),1800)
  const obj=new T.Object3D()
  for(let i=0;i<1800;i++){
    const x=(rng()-.5)*790,z=i<1200?-215-rng()*62:-(73+rng()*87)
    const h=1.5+rng()**3*4.4
    obj.position.set(x,-7+h*.38,z);obj.scale.set(3+rng()*5,h,3.8)
    obj.rotation.y=rng()*3.14;obj.rotation.x=-.1-rng()*.45;obj.updateMatrix()
    trees.setMatrixAt(i,obj.matrix)
    trees.setColorAt(i,new T.Color().setScalar(.32+rng()*.6))
  }
  pad.add(trees)
  return {pad,arm}
}
