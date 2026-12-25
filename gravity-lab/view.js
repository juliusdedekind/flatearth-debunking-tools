'use strict';
const atlas = new Image();
atlas.src='cosmos.png';
const scene=document.getElementById('view');
const stageCtx=scene.getContext('2d');
const tidalView=document.getElementById('tidalView');
const thumbs=[];
const overlays={grid:true,curvature:false,tides:false};
let probeView=false;
let nextPaint=null, pictureState, pictureData;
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
function sceneLayout(w,h,s,data){
 const i=s.index,space=i===5;
 const level=space?0:Math.max(0,Math.log10(s.r/data.lower));
 const scale=1-.60*(1-Math.exp(-.34*level));
 const maxH=[1.08,1.02,.655,.642,.636,1.38][i];
 const size=space?Math.max(w*.72,h*1.24):Math.min(h*maxH,w*(i<2?.77:.52));
 const H=size*scale;
 const X=w*.5,Y=probeView?h*.5:h*((i===0?.458:i===1?.451:.46)+(w<600?.034:0));
 const atSurface=size*[.24,.216,.419,.433,.41,0][i],radius=atSurface*scale;
 const ringSize=Math.min(20,w*.04,h*.054);
 // In Overview the marker and inner contour share a compressed radial axis.
 // At the surface the marker touches the limb, then moves outward as r grows.
 const start=atSurface*(i===0?1.05:1);
 const contour=space||probeView?Math.min(w*.28,h*.36):
  start+(w*.36-start)*Math.log1p(2.5*level)/Math.log(16);
 return {w,h,H,W:1.5*H,X,Y,radius,contour,ringSize};
}
function drawProbeMarker(ctx,{X,Y,radius,contour}){
 const x=X-contour;
 ctx.save();
 ctx.lineWidth=1.25;ctx.strokeStyle='#c7faf5';ctx.shadowColor='#020410';ctx.shadowBlur=4;
 if(contour>radius+8){
  ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(X-radius,Y);ctx.lineTo(x,Y);ctx.stroke();ctx.setLineDash([]);
 }
 const compact=x<70;
 const tx=compact?x:x-40,ty=compact?Y-26:Y;
 ctx.beginPath();ctx.moveTo(x,Y);ctx.lineTo(tx,ty);ctx.stroke();
 ctx.fillStyle='#091824ed';ctx.beginPath();ctx.roundRect(tx-23,ty-10,46,20,7);ctx.fill();
 ctx.fillStyle='#bcfff2';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.font='600 12px "Segoe UI",sans-serif';ctx.fillText('Probe',tx,ty);
 ctx.fillStyle='#091824';ctx.beginPath();ctx.arc(x,Y,7,0,2*Math.PI);ctx.fill();ctx.stroke();
 ctx.shadowBlur=7;ctx.shadowColor='#4bfadc';ctx.fillStyle='#82ffde';
 ctx.beginPath();ctx.arc(x,Y,3.5,0,2*Math.PI);ctx.fill();
 ctx.restore();
}
function drawBody(ctx,layout,i){
 if(!atlas.naturalWidth)return;
 const {w,h,H,W,X,Y,radius}=layout,space=i===5;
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
 ctx.save();
 if(space){ctx.globalAlpha=.85}
 if(i===0){
  const a=ctx.createRadialGradient(X,Y,0,X,Y,H*.32);
  a.addColorStop(0,'#000');a.addColorStop(.64,'#000');a.addColorStop(1,'#0000');ctx.fillStyle=a;ctx.fillRect(0,0,w,h);
 }
 if(i>0&&!space){
  ctx.fillStyle='#010208';ctx.beginPath();ctx.arc(X-(i===3?.007:0)*H,Y-(i===3||i===2?.02:0)*H,radius,0,Math.PI*2);ctx.fill();
 }
 ctx.globalCompositeOperation='screen';ctx.drawImage(objectLayer,X-W/2,Y-H/2,W,H);
 ctx.restore();
}
// A perspective mesh is a qualitative indicator of local compactness, not an embedding.
function drawGrid(ctx,w,h,s,data){
 if(!overlays.grid)return;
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
// Fixed log10(K / m⁻⁴) stops shared by the field and its legend.
const heatStops=[
 [-84,[45,52,112]],[-62,[71,74,178]],[-52,[62,113,232]],[-47,[40,171,242]],
 [-43,[57,232,211]],[-34,[121,145,255]],[-28,[177,100,253]],[-24,[241,89,180]],
 [-20,[255,105,65]],[-17,[255,180,63]],[-14,[255,244,178]]
];
const heatMin=heatStops[0][0],heatMax=heatStops[heatStops.length-1][0];
const heatPosition=exponent=>100*Math.max(0,Math.min(1,(exponent-heatMin)/(heatMax-heatMin)));
document.getElementById('spectrum').style.background='linear-gradient(to right,'+
 heatStops.map(([e,rgb])=>'rgb('+rgb+') '+heatPosition(e)+'%').join(',')+')';
function heatColor(exponent,alpha){
 const i=heatStops.findIndex(([e])=>e>=exponent);
 if(i===-1)return 'rgba('+heatStops[heatStops.length-1][1]+','+alpha+')';
 if(i===0)return 'rgba('+heatStops[0][1]+','+alpha+')';
 const [lo,a]=heatStops[i-1],[hi,b]=heatStops[i];
 const rgb=a.map((value,k)=>Math.round(value+(b[k]-value)*(exponent-lo)/(hi-lo)));
 return 'rgba('+rgb+','+alpha+')';
}
function drawCurvature(ctx,layout,K){
 if(!overlays.curvature||!K)return;
 const {w,h,X,Y,contour,ringSize}=layout;
 // The image is illustrative. Outside the probe contour each equal step
 // means ten times the radius, so log10(K) decreases by six per step.
 const step=(w/2-contour-12)/2.45,base=Math.log10(K);
 const inner=contour-1.55*ringSize,outer=contour+3*step;
 const heat=ctx.createRadialGradient(X,Y,inner,X,Y,outer);
 heat.addColorStop(0,heatColor(base,0));
 for(let k=0;k<=60;k++){
  const decades=k/20,offset=(contour+decades*step-inner)/(outer-inner);
  heat.addColorStop(Math.min(1,offset),heatColor(base-6*decades,.8*(1-decades/3)**1.35));
 }
 ctx.save();
 ctx.fillStyle=heat;ctx.fillRect(0,0,w,h);
 const small=step<48;
 ctx.font='500 '+(small?10:12)+'px "Segoe UI",sans-serif';
 ctx.textAlign='center';ctx.textBaseline='middle';
 for(let j=0;j<=2;j++){
  const r=contour+step*j;
  ctx.strokeStyle=j?'#e3eaff61':'#fff4dfc9';ctx.lineWidth=j?1:1.25;
  ctx.setLineDash(j?[3,5]:[]);
  ctx.beginPath();ctx.arc(X,Y,r,0,Math.PI*2);ctx.stroke();
  if((j===2&&step<33)||(j===1&&step<20))continue;
  const label=['r','10r','100r'][j],width=ctx.measureText(label).width+(small?7:12);
  ctx.fillStyle='#060b1ee6';ctx.beginPath();ctx.roundRect(X+r-width/2,Y-9,width,18,6);ctx.fill();
  ctx.fillStyle='#f4f8ff';ctx.fillText(label,X+r,Y);
 }
 ctx.restore();
}

const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const releaseEnd=.72;
let tidePaused=reducedMotion.matches,tideFrame=null,tideLayout,lastTick=null;
let tidePhase=tidePaused?releaseEnd:.5;
function drawTides(now){
 const {X,Y,contour,ringSize,w,h}=tideLayout;
 const ctx=tidalView.getContext('2d'),rate=pictureData.radialTide;
 ctx.clearRect(0,0,w,h);
 if(!tidePaused&&rate){
  if(lastTick!==null)tidePhase=(tidePhase+Math.max(0,Math.min(80,now-lastTick))/3600)%1;
  lastTick=now;
  tideFrame=requestAnimationFrame(drawTides);
 }
 // A short, local release from rest: displacement ∝ (relative acceleration) t².
 // Compress the strength range for display and preserve the +2 : −1 ratio.
 const elapsed=Math.min(1,tidePhase/releaseEnd);
 const stretch=.88*Math.log1p(rate/1e-18)/Math.log1p(1e27)*elapsed**2;
 const radial=ringSize*(1+stretch),across=ringSize*(1-stretch/2);
 const fade=rate&&!tidePaused?Math.min(1,tidePhase/.08,(1-tidePhase)/.12):1;
 const maxOffset=h*(w>500&&contour>w*.21?.138:.18);
 const inclination=Math.asin(Math.min(.56,maxOffset/contour));
 for(const side of [0,Math.PI])for(const tilt of [-inclination,inclination]){
  const angle=side+tilt;
  ctx.save();
  ctx.translate(X+contour*Math.cos(angle),Y+contour*Math.sin(angle));
  ctx.rotate(angle);
  ctx.strokeStyle='#f0ffffaa';ctx.setLineDash([2,3]);
  ctx.beginPath();ctx.arc(0,0,ringSize,0,2*Math.PI);ctx.stroke();
  ctx.setLineDash([]);ctx.globalAlpha=fade;
  ctx.fillStyle='#b4fff1';ctx.strokeStyle='#052e3b';ctx.lineWidth=1.2;
  ctx.beginPath();
  for(let k=0;k<16;k++){
   const t=k*Math.PI/8,x=radial*Math.cos(t),y=across*Math.sin(t);
   const dot=Math.min(2.35,ringSize*.14);
   ctx.moveTo(x+dot,y);ctx.arc(x,y,dot,0,Math.PI*2);
  }
  ctx.stroke();ctx.shadowColor='#42ffde';ctx.shadowBlur=5;ctx.fill();
  ctx.restore();
 }
}
function syncTides(layout,d){
 if(tideFrame!==null)cancelAnimationFrame(tideFrame);
 tideFrame=null;
 tidalView.hidden=!overlays.tides;
 if(!overlays.tides){lastTick=null;return}
 if(tidalView.width!==scene.width||tidalView.height!==scene.height){
  tidalView.width=scene.width;tidalView.height=scene.height;
 }
 tidalView.getContext('2d').setTransform(d,0,0,d,0,0);
 tideLayout=layout;
 if(tidePaused||!pictureData.radialTide)lastTick=null;
 drawTides(performance.now());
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
 const layout=sceneLayout(w,h,pictureState,pictureData);
 const hint=document.getElementById('viewHint');
 const opticalRadius=projectedRadius(pictureData.angularRadius,h);
 const message=!probeView||i===5?'':opticalRadius<.5?'Under 1 pixel':
  i===0&&opticalRadius>=Math.hypot(w,h)/2?'Shadow fills view':'';
 if(hint.textContent!==message)hint.textContent=message;
 hint.hidden=!message;
 if(i===5)drawBody(ctx,layout,i);
 else if(probeView)drawProbeScene(ctx,layout,d,pictureState,pictureData);
 drawGrid(ctx,w,h,pictureState,pictureData);
 if(i!==5&&!probeView)drawBody(ctx,layout,i);
 drawCurvature(ctx,layout,pictureData.kretschmann);
 const fade=ctx.createLinearGradient(0,0,0,h);
 fade.addColorStop(0,probeView?'#030610d9':'#0306106e');fade.addColorStop(probeView?.36:.24,'#03061000');
 fade.addColorStop(.72,'#03061000');fade.addColorStop(1,probeView?'#080a16ea':'#080a16bd');
 ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
 if(!probeView&&i!==5)drawProbeMarker(ctx,layout);
 syncTides(layout,d);
}
function draw(s,x){pictureState=s;pictureData=x;if(nextPaint===null)nextPaint=requestAnimationFrame(paint)}
atlas.addEventListener('load',()=>{previews();paint()});
new ResizeObserver(()=>paint()).observe(scene);
