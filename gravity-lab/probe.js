'use strict';
// The optical layer is independent of the grid and the two field diagrams.
const probeCanvas=document.createElement('canvas'),maps={};
let probeKey='',surfaceNoise,lunarRelief;
function surfaceMap(name){
 if(!maps[name]){
  const img=new Image();
  maps[name]={};
  img.onload=()=>{
   const map=document.createElement('canvas');
   map.width=img.naturalWidth;map.height=img.naturalHeight;
   const context=map.getContext('2d');
   context.drawImage(img,0,0);
   maps[name]=context.getImageData(0,0,map.width,map.height);
   probeKey='';paint();
  };
  img.src=probeMaps[name];
 }
 return maps[name];
}

// A repeatable texture for illustrative details below the maps' resolution,
// cloud cover, and the stellar photospheres. No network or GPU required.
function texture(field,x,y,mask=511){
 const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
 const left=a&mask,right=(a+1)&mask,top=(b&mask)*512,bottom=((b+1)&mask)*512;
 return (1-v)*((1-u)*field[top+left]+u*field[top+right])+
  v*((1-u)*field[bottom+left]+u*field[bottom+right]);
}
function makeNoise(){
 let seed=23571;
 const base=Float32Array.from({length:512*512},()=>((seed=seed*16807%2147483647)/2147483647)-.5);
 const field=new Float32Array(base.length);
 for(let j=0;j<512;j++)for(let i=0;i<512;i++){
  let value=0;
  for(let scale=128;scale>=1;scale/=2)value=.63*value+texture(base,i/scale,j/scale,512/scale-1)*scale**.74;
  field[j*512+i]=value*.45;
 }
 return field;
}
function moonTerrain(){
 const field=surfaceNoise.slice();
 let seed=6742;
 const random=()=>(seed=seed*16807%2147483647)/2147483647;
 for(let i=0;i<700;i++){
  const x=i?random()*512:214,y=i?random()*512:278,r=i?1+random()**7*22:54;
  for(let b=Math.floor(y-r*1.5);b<y+r*1.5;b++)for(let a=Math.floor(x-r*1.5);a<x+r*1.5;a++){
   const k=(b&511)*512+(a&511),d=Math.hypot(a-x,b-y)/r+field[k]*.022;
   field[k]+=r*(.055*Math.exp(-45*(d-1)**2)-.17*Math.max(0,1-d*d));
  }
 }
 return field;
}
const unit=n=>Math.min(1,Math.max(0,n));
function drawSurface(ctx,layout,d,s,data,radius){
 const {w,h,X,Y}=layout,star=s.index<3,earth=s.index===3,neutron=s.index===1;
 const map=star?null:surfaceMap(data.src.id);
 if(map&&!map.data)return;
 if(!surfaceNoise)surfaceNoise=makeNoise();
 if(s.index===4&&!lunarRelief)lunarRelief=moonTerrain();
 const moving=animation||document.getElementById('r').matches(':active');
 const scale=moving?Math.min(1,500/w,270/h):Math.min(d,1120/w,560/h);
 const key=[s.index,s.r,data.rs,w,h,scale].join(',');
 const width=Math.min(w,2*radius+2),height=Math.min(h,2*radius+2);
 if(key!==probeKey){
  const cols=probeCanvas.width=Math.ceil(width*scale),rows=probeCanvas.height=Math.ceil(height*scale);
  const context=probeCanvas.getContext('2d'),image=context.createImageData(cols,rows),pixels=image.data;
  const R=data.src.radius,ratio=s.r/R,f=.5*h/Math.tan(verticalFov/2);
  const rays=neutron?starRays(R,s.r,data.rs):null;
  const lat=earth?.628:0,lon=earth?-.098:0,cs=Math.cos(lat),sn=Math.sin(lat);
  const field=surfaceNoise,local=unit(1-(ratio-1)/.015)**2;
  const relief=unit(1-(ratio-1)/.28)**3;
  const magnification=84/(.00022+Math.max(.0006,ratio-1));
  const sinEdge=Math.sin(data.angularRadius);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const px=((i+.5)/cols-.5)*width,py=(.5-(j+.5)/rows)*height;
   const p=Math.hypot(px,py),edge=radius-p;
   if(edge<-.5)continue;
   const slope=p/f,sinRay=slope/Math.sqrt(1+slope*slope);
   const limb=Math.sqrt(Math.max(0,1-(sinRay/sinEdge)**2));
   // Hit the near side of the sphere with an inward pinhole camera ray.
   // For the neutron star use the bent ray's central angle instead.
   let z,xy;
   if(neutron){
    const k=511.999999*limb,a=Math.floor(k);
    const angle=rays[a]+(k-a)*(rays[a+1]-rays[a]);
    z=Math.cos(angle);xy=Math.sin(angle)/(p||1);
   }else{
    const t=(ratio*ratio-1)/(ratio+Math.sqrt(Math.max(0,1-(ratio*ratio-1)*slope*slope)));
    z=ratio-t;xy=t/f;
   }
   const x=px*xy,y=py*xy;
   // At contact an inward ray has zero length. Give only the illustrative
   // fine texture a minimum footprint. The silhouette always uses the true r.
   const u=px*Math.max(xy,.0006/f),v=py*Math.max(xy,.0006/f);
   let red,green,blue;
   if(star){
    const size=125/(.0015+Math.min(1,ratio-1));
    const a=u*size+z*28+(neutron?214:83),b=v*size+z*47;
    const swirl=texture(field,a+63,b+48);
    const fire=texture(field,a+swirl*13,b+swirl*19);
    const filaments=texture(field,4*a-8*fire,4*b+10*swirl);
    const power=Math.max(0,.69+.4*fire+.18*filaments+.4*Math.exp(-Math.abs(fire)*6))*(.56+.44*limb);
    red=neutron?185*power**2:345*power;
    green=neutron?223*power:188*power**1.65;
    blue=neutron?125+185*power:98*power**3;
   }else{
    const longitude=Math.atan2(x,z*cs-y*sn)+lon,latitude=Math.asin(Math.max(-1,Math.min(1,y*cs+z*sn)));
    const mx=(longitude/(2*Math.PI)+.5)*map.width,my=(.5-latitude/Math.PI)*map.height;
    const a=Math.floor(mx),b=Math.min(map.height-2,Math.floor(my)),du=mx-a,dv=my-b;
    const offset=4*(b*map.width+((a+map.width)%map.width)),stride=map.width*4;
    const dx=offset%stride===stride-4?4-stride:4;
    const rgb=map.data,light=.15+.94*unit(.86*z+.34*y-.4*x);
    const channel=c=>((1-du)*((1-dv)*rgb[offset+c]+dv*rgb[offset+stride+c])+
      du*((1-dv)*rgb[offset+dx+c]+dv*rgb[offset+dx+stride+c]));
    const detail=texture(field,256+u*11000,256+v*11000);
    if(earth){
     const cloud=unit((texture(field,longitude*135,latitude*135)+.2*detail-.48)*1.8)*unit((ratio-1)*6);
     const haze=unit((ratio-1)*6)*(.12+.75*(1-limb)**3);
     const roughness=1+relief*detail*.2;
     const color=(c,sky)=>((1-cloud)*channel(c)*1.32*roughness+cloud*246)*light*(1-haze)+sky*haze;
     red=color(0,86);green=color(1,171);blue=color(2,255);
     if(local){
      const a=256+u*36000,b=256+v*36000;
      const fine=texture(field,5*a,5*b);
      const terrain=.55*texture(field,a,b)+.12*fine+.52*detail+Math.tanh((b-a)*.012*local);
      const ridge=texture(field,5*a+1,5*b+1)-texture(field,5*a-1,5*b-1);
      const land=unit((terrain-.14)*20),sand=unit(1-10*Math.abs(terrain-.14));
      const hill=land*(.8+ridge*1.3+.35*terrain),sea=(1-land)*unit(.89+terrain*.72);
      red+=(35*hill+179*sand+6-red)*local;
      green+=(70*hill+137*sea+120*sand+22-green)*local;
      blue+=(25*hill+101*sea+72*sand+48-blue)*local;
     }
    }else{
     let stone=light*channel(0)**2/188;
     if(relief){
      // Keep a single patch of relief in frame as the global map fades in.
      const a=256+u*magnification,b=256+v*magnification;
      const slope=texture(lunarRelief,a+1,b-1)-texture(lunarRelief,a-1,b+1);
      stone+=(119-stone)*local+relief*(79*slope+detail*15+texture(field,a*4,b*4)*20);
     }
     red=stone;green=stone*.985;blue=stone*.975;
    }
   }
   const k=4*(j*cols+i);
   pixels[k]=red;pixels[k+1]=green;pixels[k+2]=blue;pixels[k+3]=255*unit(edge+.5);
  }
  context.putImageData(image,0,0);
  probeKey=key;
 }
 ctx.drawImage(probeCanvas,X-width/2,Y-height/2,width,height);
}

function drawProbeScene(ctx,layout,d,s,data){
 const {w,h,X,Y}=layout,r=projectedRadius(data.angularRadius,h);
 const farEdge=Math.hypot(X,Y);
 ctx.save();
 if(r<5){
  // Point out an unresolved or tiny target without enlarging the disk.
  ctx.strokeStyle='#b9d7ffbd';
  for(let j=0;j<4;j++){
   ctx.beginPath();ctx.arc(X,Y,12,j*Math.PI/2+.4,j*Math.PI/2+1.17);ctx.stroke();
  }
 }
 if(r>=.5&&r<farEdge&&s.index!==4){
  const glow=ctx.createRadialGradient(X,Y,r-.5,X,Y,r*(s.index===3?1.1:1.55));
  const hot=s.index===0||s.index===2;
  glow.addColorStop(0,hot?'#ffeba2':'#b3eaff');
  glow.addColorStop(.12,hot?'#ff902398':'#53a1ff99');
  glow.addColorStop(.45,hot?'#ff450021':'#493aff26');glow.addColorStop(1,'transparent');
  ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
 }
 if(s.index===0){
  ctx.fillStyle='#010105';
  if(r>=farEdge)ctx.fillRect(0,0,w,h);
  else{ctx.beginPath();ctx.arc(X,Y,r,0,Math.PI*2);ctx.fill()}
 }else if(r>=.5)drawSurface(ctx,layout,d,s,data,r);
 ctx.restore();
}
