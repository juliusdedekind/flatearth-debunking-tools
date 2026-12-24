'use strict';
const atlas = new Image();
atlas.src='cosmos.png';
const scene=document.getElementById('view');
const stageCtx=scene.getContext('2d');
const thumbs=[];
let gridOn=true, nextPaint=null, pictureState, pictureData;
const subImage = (ctx,index,left,top,w,h) => {
 const cell=atlas.naturalWidth/2,row=atlas.naturalHeight/3;
 ctx.drawImage(atlas,cell*(index%2)+2,row*Math.floor(index/2)+2,cell-4,row-4,left,top,w,h);
};
function previews(){
 if(!atlas.naturalWidth)return;
 thumbs.forEach((canvas,index)=>{
  const ctx=canvas.getContext('2d'),size=canvas.width,scale=[1.53,1.8,1.03,1.01,1.01,1.06][index],h=size*scale,w=h*1.5;
  ctx.clearRect(0,0,size,size);
  subImage(ctx,index,(size-w)/2,(size-h)/2,w,h);
  ctx.globalCompositeOperation='destination-in';
  const mask=ctx.createRadialGradient(size/2,size/2,size*.35,size/2,size/2,size*.5);
  mask.addColorStop(0,'white');mask.addColorStop(1,'transparent');
  ctx.fillStyle=mask;ctx.fillRect(0,0,size,size);ctx.globalCompositeOperation='source-over';
 });
}
function layer(){return document.createElement('canvas')}
const background=layer(),objectLayer=layer();
let skyKey='',objectKey='';
function sky(width,height,d){
 const key=width+','+height+','+d;
 if(skyKey===key)return;
 skyKey=key;
 background.width=Math.round(width*d);background.height=Math.round(height*d);
 const ctx=background.getContext('2d');
 ctx.scale(d,d);ctx.fillStyle='#05070f';ctx.fillRect(0,0,width,height);
 let seed=314;
 function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
 function light(x,y,w,h,color){
  ctx.save();ctx.translate(x,y);ctx.scale(w,h);
  const halo=ctx.createRadialGradient(0,0,0,0,0,1);
  halo.addColorStop(0,color);halo.addColorStop(1,'transparent');
  ctx.fillStyle=halo;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 light(width*.12,height*.48,width*.45,height*.83,'#17224575');
 light(width*.88,height*.52,width*.52,height*.74,'#1715339e');
 light(width*.55,height*.8,width*.55,height*.46,'#19154380');
 for(let i=0;i<width*height/230;i++){
  const x=rand()*width,y=rand()*height,r=.22+Math.pow(rand(),9)*1.05;
  const col=['#bfcff5','#fef8ec','#adb9ff','#d5eaff'][i%4];
  ctx.globalAlpha=(.18+rand()*.76)*(y/height>.85?.38:1);
  if(r>1.02)light(x,y,r*5,r*5,'#9caaff6b');
  ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  if(r>1.19){ctx.fillRect(x-r*3,y-.22,r*6,.44);ctx.fillRect(x-.22,y-r*3,.44,r*6)}
 }
 ctx.globalAlpha=1;
}
function drawBody(ctx,w,h,d,s,data){
 if(!atlas.naturalWidth)return;
 const i=s.index,space=i===5;
 const key=i+':'+atlas.naturalWidth;
 if(key!==objectKey){
  objectKey=key;
  const ctx2=objectLayer.getContext('2d');
  objectLayer.width=630;objectLayer.height=420;
  subImage(ctx2,i,0,0,630,420);
  ctx2.globalCompositeOperation='destination-in';
  for(const dim of [0,1]){
   const mask=ctx2.createLinearGradient(0,0,dim?0:630,dim?420:0);
   const edge=space?.25:(dim?.055:.12);
   mask.addColorStop(0,'transparent');mask.addColorStop(edge,'white');mask.addColorStop(1-edge,'white');mask.addColorStop(1,'transparent');
   ctx2.fillStyle=mask;ctx2.fillRect(0,0,630,420);
  }
  ctx2.globalCompositeOperation='source-over';
 }
 const level=space?0:Math.max(0,Math.log10(s.r/data.lower));
 const scale=1-.60*(1-Math.exp(-.34*level));
 const maxH=[1.08,1.02,.655,.642,.636,1.38][i];
 const H=space?Math.max(w*.72,h*1.24):Math.min(h*maxH,w*(i<2?.77:.52))*scale;
 const W=1.5*H,X=w*.5,Y=h*((i===0?.458:i===1?.451:.46)+(w<600?.034:0));
 ctx.save();
 if(space){ctx.globalAlpha=.85}
 if(i===0){
  const a=ctx.createRadialGradient(X,Y,0,X,Y,H*.32);
  a.addColorStop(0,'#000');a.addColorStop(.64,'#000');a.addColorStop(1,'#0000');ctx.fillStyle=a;ctx.fillRect(0,0,w,h);
 }
 if(i>0&&!space){
  const radius=H*[0,.216,.419,.433,.41][i];
  ctx.fillStyle='#010208';ctx.beginPath();ctx.arc(X-(i===3?.007:0)*H,Y-(i===3||i===2?.02:0)*H,radius,0,Math.PI*2);ctx.fill();
 }
 ctx.globalCompositeOperation='screen';ctx.drawImage(objectLayer,X-W/2,Y-H/2,W,H);
 ctx.restore();
}
// A perspective mesh is a qualitative indicator of local compactness, not an embedding.
function drawGrid(ctx,w,h,s,data){
 if(!gridOn)return;
 const power=Math.min(1,Math.log1p(120*data.u)/Math.log(32));
 const sx=Math.max(w/19,h/9.8),cy=h*.747,depth=h*(.36*power);
 const tilt=.286,expansion=.054,twist=s.f/500*power*1.15;
 const gradient=ctx.createLinearGradient(0,h*.475,0,h*1.075);
 gradient.addColorStop(0,'rgba(107,105,209,0)');
 gradient.addColorStop(.21,'rgba(126,127,226,.22)');
 gradient.addColorStop(.43,'rgba(135,138,247,.58)');
 gradient.addColorStop(.68,'rgba(152,137,247,.7)');
 gradient.addColorStop(1,'rgba(102,101,203,.07)');
 ctx.save();
 ctx.strokeStyle=gradient;ctx.lineWidth=.87;ctx.lineJoin='round';
 function point(x,z){
  const rad=Math.hypot(x,z);
  const angle=twist*Math.exp(-.048*rad*rad);
  const xx=x*Math.cos(angle)-z*Math.sin(angle),zz=z*Math.cos(angle)+x*Math.sin(angle);
  const p=1/(1-expansion*zz);
  const dip=depth/(1+Math.pow(rad/2.38,1.86));
  const px=w/2+xx*sx*p,py=cy+(zz*sx*tilt+dip)*p;
  ctx.lineTo(px,py);
 }
 for(let axis=0;axis<2;axis++){
  for(let j=-21;j<=21;j++){
   ctx.beginPath();
   for(let k=axis?-75:-58;k<=(axis?75:40);k++){
    const t=k*.23;
    if(axis)point(t,j*.83);else point(j*.83,t);
   }
   if((j*.83)<10||axis===0)ctx.stroke();
  }
 }
 ctx.restore();
}
function paint(){
 nextPaint=null;if(!pictureState)return;
 const box=scene.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);
 const w=box.width,h=box.height;
 if(!w||!h)return;
 if(scene.width!==Math.round(w*d)||scene.height!==Math.round(h*d)){scene.width=Math.round(w*d);scene.height=Math.round(h*d)}
 const ctx=stageCtx;
 ctx.setTransform(d,0,0,d,0,0);
 sky(w,h,d);ctx.drawImage(background,0,0,w,h);
 const i=pictureState.index;
 if(i===5)drawBody(ctx,w,h,d,pictureState,pictureData);
 drawGrid(ctx,w,h,pictureState,pictureData);
 if(i!==5)drawBody(ctx,w,h,d,pictureState,pictureData);
 const fade=ctx.createLinearGradient(0,0,0,h);
 fade.addColorStop(0,'#0306106e');fade.addColorStop(.24,'#03061000');fade.addColorStop(.75,'#03061000');fade.addColorStop(1,'#080a16bd');
 ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
}
function draw(s,x){pictureState=s;pictureData=x;if(nextPaint===null)nextPaint=requestAnimationFrame(paint)}
atlas.addEventListener('load',()=>{previews();paint()});
new ResizeObserver(()=>paint()).observe(scene);
