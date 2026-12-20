function canvasFor(w,h){let q=document.createElement('canvas');q.width=w;q.height=h;return q}
function grab(img){
 const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
 let c=canvasFor(w,h),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
 let pixels=ctx.getImageData(0,0,w,h).data;
 c.width=c.height=1;
 return {data:new Uint32Array(pixels.buffer),w,h}
}
// The surface is a spherical cap with colatitude k*theta. The k=0 limit is polar azimuthal equidistant.
function surfaceAt(x,y,o){
 const {k,a,b,sb,cb,height}=o;
 if(!k){
   if(abs(sb)<1e-7)return null;
   let Z=y/sb,r2=x*x+Z*Z;
   if(r2>1)return null;
   return [x,Z,sqrt(r2),Z*cb,0,sb<0?-1:1,0,abs(sb),sb<0]
 }
 // Work in sphere radii before solving for the front or exposed interior intersection.
 const u=a*x,v=b*cb-y*a,disc=1-u*u-v*v;
 if(disc<0)return null;
 let F=sqrt(disc),V=v*cb+sb*F,back=false;
 if(V<2*b-1-1e-9){
  F=-F;V=v*cb+sb*F;back=true;
  if(V<2*b-1-1e-9)return null;
 }
 const T=(F-b*sb)/a,Z=F*cb-v*sb,lat=atan2(sqrt(u*u+Z*Z),V)/(PI*k);
 return [u,Z,lat,T,back?-u:u,back?-v:v,F,abs(F),back]
}
function surfaceCache(tex){
 let prevKey='',sz=0,output,ctx,pixels,buf,col,row,illum,glow,lo,hi,stamp;
 function cache(o,n){
  const key=[o.k,o.B,n].join('/');
  if(key===prevKey)return;
  prevKey=key;stamp=NaN;
  if(sz!==n){
   sz=n;output=canvasFor(n,n);ctx=output.getContext('2d');
   pixels=ctx.createImageData(n,n);buf=new Uint32Array(pixels.data.buffer);
   col=new Uint32Array(n*n);row=new Uint32Array(n*n);
   illum=new Uint16Array(n*n);glow=new Uint8Array(n*n);lo=new Int32Array(n);hi=new Int32Array(n);
  }
  buf.fill(0);illum.fill(0);lo.fill(n);hi.fill(0);
  const f=tex.w*65536/TAU,sc=2/n;
  for(let j=0;j<n;j++){
   let y=(j+.5)*sc-1;
   for(let i=0;i<n;i++){
    const x=(i+.5)*sc-1,id=i+j*n,p=surfaceAt(x,y,o);
    if(p===null)continue;
    if(i<lo[j])lo[j]=i;hi[j]=i+1;
    const [u,Z,v,T,nx,ny,nz,vis,back]=p;
    col[id]=Math.floor((atan2(u,Z)+PI)*f);
    row[id]=clamp(Math.floor(v*tex.h),0,tex.h-1)*tex.w;
    const light=clamp(.46+.625*(-.37*nx+.555*ny+.745*vis),.345,1.08);
    const rim=(1-vis)**3*min(1,o.k*2);
    illum[id]=max(1,Math.round(256*(back?.44:1)*(o.k*light+(1-o.k)*1.015-0.075*rim)));
    glow[id]=Math.round(112*rim*(back?.15:1));
   }
  }
 }
 function paint(c,geom,ratio,quick){
  const {size,X,Y,o}=geom;
  let n=min(quick?424:1328,max(192,Math.ceil(size*2*ratio/8)*8));cache(o,n);
  const m=tex.w-1,raw=tex.data,shift=Math.round(-o.lon/TAU*tex.w*65536)-32768;
  if(shift!==stamp){
   stamp=shift;
   for(let j=0;j<n;j++){
    let end=hi[j]+j*n;
    for(let t=lo[j]+j*n;t<end;t++){
     const L=illum[t];if(!L)continue;
     const uu=(col[t]+shift)|0,fx=(uu>>>8)&255,ix=(uu>>16)&m,k=row[t];
     const p=raw[k+ix],q=raw[k+((ix+1)&m)],f=256-fx,g=glow[t];
     const r=(((p&255)*f+(q&255)*fx)*L>>16)+(g>>2);
     const a=((((p>>8)&255)*f+((q>>8)&255)*fx)*L>>16)+(g*3>>2);
     const b=((((p>>16)&255)*f+((q>>16)&255)*fx)*L>>16)+g;
     buf[t]=(255<<24)|(min(255,b)<<16)|(min(255,a)<<8)|min(255,r);
    }
   }
   ctx.putImageData(pixels,0,0)
  }
  c.drawImage(output,X-size,Y-size,2*size,2*size)
 }
 return paint
}
function background(w,h,dpr){
 let b=canvasFor(Math.round(w*dpr),Math.round(h*dpr)),c=b.getContext('2d');c.scale(dpr,dpr);
 let seed=8623,rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647};
 let g=c.createRadialGradient(.47*w,.43*h,0,w*.51,h*.53,max(w,h)*.69);
 g.addColorStop(0,'#122943');g.addColorStop(.57,'#08172a');g.addColorStop(1,'#030913');
 c.fillStyle=g;c.fillRect(0,0,w,h);
 for(let i=0;i<w*h/515;i++){
  const x=rnd()*w,y=rnd()*h,r=.25+1.05*rnd()**5;
  c.globalAlpha=.22+rnd()*.63;c.fillStyle=['#b7e3ff','#f2faff','#7fa8cb','#efdfc5'][i%4];
  c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  if(i%67===0){c.globalAlpha=.21;c.fillRect(x-2.5,y-.33,5,.66);c.fillRect(x-.33,y-2.5,.66,5)}
 }
 c.globalAlpha=1;return b
}
function renderScene(canvas,tex){
 const c=canvas.getContext('2d'),earth=surfaceCache(tex);
 let under,bkey='',lastBoxes={};
 function render(w,h,dpr,s,quick){
  const geom=sceneGeometry(w,h,s),{o,size,X,Y,sites,proj,small}=geom;
  const cssKey=w+'_'+h+'_'+dpr;
  if(cssKey!==bkey){bkey=cssKey;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);under=background(w,h,dpr)}
  c.setTransform(dpr,0,0,dpr,0,0);c.drawImage(under,0,0,w,h);c.lineCap='round';c.lineJoin='round';
  const line=(p,q,color,z=1)=>{c.strokeStyle=color;c.lineWidth=z;c.beginPath();c.moveTo(...p.slice(0,2));c.lineTo(...q.slice(0,2));c.stroke()};
  function dotAt(p,r,fill,col,lw){c.fillStyle=fill;c.beginPath();c.arc(p[0],p[1],r,0,TAU);c.fill();if(col){c.lineWidth=lw;c.strokeStyle=col;c.stroke()}}
  function area(p,r,col){let light=c.createRadialGradient(p[0],p[1],0,p[0],p[1],r);light.addColorStop(0,col);light.addColorStop(1,'rgba(5,19,38,0)');dotAt(p,r,light)}
  function hidden(p){
   const x=(p[0]-X)/size,y=(p[1]-Y)/size,hit=surfaceAt(x,y,o);
   return !!(hit&&p[2]<hit[3]-.008)
  }
  function curve(fn,N,color,lw,check=true){
   c.strokeStyle=color;c.lineWidth=lw;c.beginPath();
   let active=false;
   for(let i=0;i<=N;i++){
    const P=proj(fn(i/N));
    if(check&&hidden(P)){active=false;continue}
    if(active)c.lineTo(P[0],P[1]);else c.moveTo(P[0],P[1]);
    active=true
   }
   c.stroke()
  }
  function cap(t,l){const r=o.k?sin(o.k*t)/o.a:t/PI;return [r*sin(l),o.k?(cos(o.k*t)-o.b)/o.a:0,r*cos(l)]}
  if(o.k>.5){
   c.save();c.globalAlpha=clamp((o.k-.5)*2,0,1);
   let atmosphere=c.createRadialGradient(X,Y,size*.97,X,Y,size*1.16);
   atmosphere.addColorStop(0,'rgba(81,168,255,.46)');atmosphere.addColorStop(.18,'rgba(63,147,247,.19)');atmosphere.addColorStop(1,'rgba(44,139,231,0)');
   dotAt([X,Y],size*1.16,atmosphere);c.restore()
  }
  earth(c,geom,dpr,quick);
  if(s.grid){
   for(let j=0;j<12;j++)curve(t=>cap(t*PI,j*PI/6+o.lon),72,'rgba(223,245,255,.21)',.75);
   for(let j=1;j<=5;j++)curve(t=>cap(j*PI/6,t*TAU),125,j===3?'rgba(245,252,255,.46)':'rgba(225,245,255,.22)',j===3?1.05:.72)
  }
  if(o.k<1)curve(t=>cap(PI,t*TAU),200,'rgba(188,234,255,.77)',1.32);
  if(o.k<.07){
    let P=proj([0,o.height,0]);dotAt(P,3.1,navy,paper,1.3);
    c.font='bold '+(small?10:12)+'px system-ui,sans-serif';c.textAlign='center';c.strokeStyle=navy;c.lineWidth=2;c.strokeText('N',P[0],P[1]-7);c.fillStyle=paper;c.fillText('N',P[0],P[1]-7)
  }
  function arrow(p,q,color,width,dash,head,dim=1){
   const dx=q[0]-p[0],dy=q[1]-p[1],len=hypot(dx,dy);
   c.save();c.globalAlpha=dim;c.translate(p[0],p[1]);c.rotate(atan2(dy,dx));
   if(len<8){dotAt([len,0],3.5,color,navy,1.2);c.restore();return}
   const ah=min(head,len*.48);
   if(dash)c.setLineDash([5,4]);
   for(const [z,f] of [[width+2.6,'rgba(3,12,24,.78)'],[width,color]])line([0,0],[len-ah*.64,0],f,z);
   c.setLineDash([]);c.beginPath();c.moveTo(len,0);c.lineTo(len-ah,ah*.48);c.lineTo(len-ah*.8,0);c.lineTo(len-ah,-ah*.48);c.closePath();
   c.strokeStyle='rgba(3,12,24,.85)';c.lineWidth=2;c.stroke();c.fillStyle=color;c.fill();c.restore()
  }
  // The tiny figures, binoculars and local horizontal are exaggerated for readability.
  function person(a){
   const {P,U,S,E,base,eye,H,behind}=a;
   const Q=(s,u,e=0)=>proj(add(add(add(base,S,H*s),U,H*u),E,H*e));
   const thick=H*size,far=Q(.02,.43),chest=Q(0,.7);
   c.save();c.globalAlpha=behind?.60:1;
   const stroke=(x,y,col,z)=>{line(x,y,navy,z+2.4);line(x,y,col,z)};
   dotAt(P,max(3.3,thick*.16),ice,navy,1.7);
   for(let d of [-1,1])stroke(far,Q(.12*d,.055,.13*d),paper,thick*.13);
   stroke(far,chest,'#dbe9f6',thick*.30);
   stroke(chest,Q(.31,.84),paper,thick*.125);
   dotAt(eye,thick*.259,paper,navy,1.4);dotAt(Q(.054,1),thick*.181,'#102538');
   stroke(Q(.12,.98),Q(.39,1.025),'#f9d35c',.115*thick);
   c.restore();
  }
  const figures=sites.map(a=>{
    const base=a.pos,H=clamp(size*.115,small?18:21,35)/size,P=proj(base),eye3=add(base,a.U,H),eye=proj(eye3),behind=hidden(P);
    const ray=s.lock?o.star:a.carry;
    const dp=projection(o,ray);
    let reach=.626;
    if(s.zoom<=1.02){
     for(let j=0;j<2;j++)if(abs(dp[j])>.0001){
      let room=dp[j]>0?(j?h:w)-eye[j]-9:eye[j]-9;
      reach=max(.10,min(reach,room/(abs(dp[j])*size)))
     }
    }
    const end3=add(eye3,ray,reach),end=proj(end3),foot=proj(add(base,a.S,.27));
    return {...a,P,H,base,eye,eye3,behind,end3,end,foot,ray}
  });
  const obstacles=[];
  for(const a of figures){
   const dim=s.focus!==-1&&s.focus!==a.i?.45:1;
   arrow(a.P,a.foot,ice,small?2.05:2.6,a.behind,small?9:12,dim);
   if(s.showBoth&&s.k<.988){
    let other=proj(add(a.eye3,s.lock?a.carry:o.star,.626));
    arrow(a.eye,other,'#f4f9ff',1.65,true,small?9:12,.89*dim)
   }
   const blocked=hidden(proj(add(a.eye3,a.ray,.28)))||a.behind;
   arrow(a.eye,a.end,gold,small?2.95:3.6,blocked||s.lock&&a.alt<0,small?12:16,dim);
   obstacles.push(a.P,a.eye,a.foot,a.end,...[.3,.6,.82].map(t=>proj(add(a.eye3,a.ray,.626*t))))
  }
  for(const a of figures.sort((p,q)=>p.P[2]-q.P[2])){
   if(a.i===s.focus){area(a.P,27,'#7bedef99');c.beginPath();c.arc(a.P[0],a.P[1],13,0,TAU);c.strokeStyle=ice;c.lineWidth=1.5;c.stroke()}
   person(a)
  }
  const rects=[];
  if(s.labels){
   c.font='600 '+(small?11:13)+'px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';
   for(const a of figures.slice().sort((a,b)=>a.i-b.i)){
    const p=a.P,title=a.c.name,bw=c.measureText(title).width+(small?14:19),bh=small?22:26;
    let best=Infinity,box;
    const pref=p[0]<X?-1:1;
    for(let z=0;z<2;z++)for(const side of [pref,-pref,0])for(const down of [-1,1,0]){
      if(side===0&&down===0)continue;
      let x=clamp(p[0]+side*(bw/2+16+z*17),bw/2+5,w-5-bw/2);
      let y=clamp(p[1]+down*((side===0?45:24)+z*25),bh/2+6,h-6-bh/2);
      let score=abs(x-p[0])*.1+abs(y-p[1])*.11+(side!==pref?6:0)+(down===1?5:0)+z*5;
      for(let b of obstacles)if(abs(x-b[0])<bw/2+6&&abs(y-b[1])<bh/2+6)score+=50;
      for(let b of rects)if(abs(x-b.x)<(bw+b.w)/2+6&&abs(y-b.y)<(bh+b.h)/2+4)score+=300;
      if(lastBoxes[a.i]&&lastBoxes[a.i].key===side+':'+down+':'+z)score-=20;
      if(score<best){best=score;box={x,y,w:bw,h:bh,key:side+':'+down+':'+z,id:a.i}}
    }
    const {x,y}=box;lastBoxes[a.i]=box;rects.push(box);
    let q=[clamp(p[0],x-bw/2+3,x+bw/2-3),clamp(p[1],y-bh/2+3,y+bh/2-3)];
    line(p,q,'#051223c9',2.7);line(p,q,'#deefffcc',1);
    c.beginPath();if(c.roundRect)c.roundRect(x-bw/2,y-bh/2,bw,bh,6);else c.rect(x-bw/2,y-bh/2,bw,bh);c.fillStyle=a.i===s.focus?'#17474f':'#041020ed';c.fill();
    c.strokeStyle=a.i===s.focus?ice:a.behind?'#718398aa':'#9fb8d99e';c.lineWidth=1;c.stroke();
    c.fillStyle=a.behind?'#bed0de':paper;c.fillText(title,x,y+.5)
   }
  }
  return {geom,rects,figures}
 }
 return render
}
