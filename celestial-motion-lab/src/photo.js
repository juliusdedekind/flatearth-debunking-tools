// Camera paths are cached at a fixed sensor resolution. Zoom and exports rescale
// the drawing context, never the 3D trajectories or the measurement series.
const W=900,H=500,mint="#61e6d4",gold="#ffbf78",white="#eff6ff",muted="#b0c6df",ink="#081425";
const crux=[60718,61084,62434,59747,60260];
const guides=[[60718,61084],[62434,59747],[27989,26727],[26727,26311],[26311,25930],[25930,24436]];
function blank(w,h){
  const node=document.createElement("canvas");node.width=w;node.height=h;return node;
}
function context(canvas,w=W,h=H){
  const width=Math.round(canvas.clientWidth*min(2,window.devicePixelRatio||1))||w;
  const height=Math.round(width*h/w);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  const g=canvas.getContext("2d");
  g.setTransform(width/w,0,0,height/h,0,0);g.clearRect(0,0,w,h);return g;
}
function line(g,points,color,width=1,dash=[]){
  g.beginPath();
  let last=null;
  for(const p of points){
    if(p){if(last) g.lineTo(p[0],p[1]);else g.moveTo(p[0],p[1])}
    last=p;
  }
  g.setLineDash(dash);g.strokeStyle=color;g.lineWidth=width;g.stroke();g.setLineDash([]);
}
function dotAt(g,p,color,r=4,edge=ink){
  if(!p) return;
  g.beginPath();g.arc(p[0],p[1],r,0,TAU);g.fillStyle=color;g.fill();
  if(edge){g.strokeStyle=edge;g.lineWidth=1.6;g.stroke()}
}
function marker(g,p,i){
  if(!p) return;
  g.save();g.translate(p[0],p[1]);
  if(i===1) g.rotate(PI/4);
  if(i===2) dotAt(g,[0,0],gold,6);
  else{g.fillStyle=i?white:mint;g.fillRect(-5,-5,10,10);g.strokeStyle=ink;g.strokeRect(-5,-5,10,10)}
  g.restore();
}
function tag(g,p,text,color=white,size=17){
  if(!p)return;
  g.font="500 "+size+"px Segoe UI, sans-serif";
  const w=g.measureText(text).width;
  g.fillStyle="#06111fdd";g.fillRect(p[0]-6,p[1]-size-3,w+12,size+10);
  g.fillStyle=color;g.fillText(text,p[0],p[1]);
}
function arrow(g,p,q,color,size=9){
  if(!p||!q)return;
  const a=atan2(q[1]-p[1],q[0]-p[0]);
  line(g,[p,q],color,2);
  line(g,[[q[0]-size*cos(a-.5),q[1]-size*sin(a-.5)],q,[q[0]-size*cos(a+.5),q[1]-size*sin(a+.5)]],color,2);
}
function tone(bv){
  if(bv==null)return "#eeeef2";
  return ["#a7caff","#bedaff","#d3e5ff","#e3eeff","#f8f7ef","#ffebcc","#ffdbae","#ffbf91"][clamp(Math.floor((bv+.31)*4.3),0,7)];
}
function landscape(cam,s){
  const node=blank(W,H),g=node.getContext("2d"),data=g.createImageData(W,H);
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const u=cam.inverse(x,y),i=4*(x+y*W);
    data.data[i+3]=255;
    if(!u)continue;
    const a=atan2(u[0],u[1]),h=u[2];
    // A stationary, low illustrated ridge below the astronomical horizon.
    const ridge=-.028+.010*sin(11*a)+.006*cos(26*a)+.004*sin(51*a)+.002*sin(181*a);
    const v=Math.exp(-max(h,0)*2.9),l=s.pollution?v:0;
    const rgb=h<ridge?[3,8,16]:[7+24*v+82*l,17+38*v+40*l,36+50*v+14*l];
    for(let j=0;j<3;j++)data.data[i+j]=rgb[j];
  }
  g.putImageData(data,0,0);return node;
}
function grain(seed){
  const node=blank(W,H),g=node.getContext("2d"),im=g.createImageData(W,H);
  for(let j=0;j<im.data.length;j+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    im.data[j]=im.data[j+1]=im.data[j+2]=seed>>>24;
    im.data[j+3]=17;
  }
  g.putImageData(im,0,0);return node;
}
const sample=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n,j));
function exposure(s,sky,site,i,short=false){
  const cam=camera(s,W,H),obs=observer(site,!i),tracks=[],lookup=new Map();
  const steps=max(2,Math.ceil(s.duration/SID*240*(i?1:max(1,sky.c.speed,sky.c.group.length?sky.c.groupSpeed:0))));
  const times=sample(steps,f=>sky.at(f)),single=s.view==="Planetarium"||short;
  function position(e,t){
    const u=t.local(e,obs,!i),p=cam.project(u);
    return p?[p[0],p[1],u[2]]:null;
  }
  function trace(e){
    if(!i&&!e.p)return;
    const points=[];
    let last=null;
    // Refine rapid apparent motion near the observer and at the frame boundary.
    function segment(a,b,left,right,depth){
      if(!a&&!b)return;
      const outside=(x,k,m)=>x[k]<-40?-1:x[k]>m+40?1:0;
      if(a&&b&&((outside(a,0,W)&&outside(a,0,W)===outside(b,0,W))||
        (outside(a,1,H)&&outside(a,1,H)===outside(b,1,H))))return;
      const d=a&&b?hypot(a[0]-b[0],a[1]-b[1]):Infinity;
      if(depth<11&&d>15){
        const m=(left+right)/2,mid=position(e,sky.at(m));
        segment(a,mid,left,m,depth+1);segment(mid,b,m,right,depth+1);return;
      }
      if(!a||!b||d>100)return;
      if(points.length===0||points.at(-1)[3]!==left)points.push([...a,left,true]);
      points.push([...b,right,false]);
    }
    for(let j=0;j<=steps;j++){
      const p=position(e,times[j]);
      if(j) segment(last,p,(j-1)/steps,j/steps,0);
      last=p;
    }
    if(!points.length)return;
    // Accumulate dwell in short runs so perspective speed and extinction
    // can change along the same trail. Each run has its own time integral.
    const runs=[];
    let length=0,start=0,path=0,air=0;
    for(let j=1;j<points.length;j++){
      const a=points[j-1],b=points[j];
      if(b[4]){start=j;continue}
      path+=hypot(b[0]-a[0],b[1]-a[1]);
      air+=(a[2]+b[2])*.5*(b[3]-a[3]);
      if(path>=48||j===points.length-1||points[j+1][4]){
        const dt=b[3]-points[start][3];
        runs.push({start,end:j,dt,air:air/dt,path});
        length+=path;start=j;path=0;air=0;
      }
    }
    const track={e,points,length,runs,color:tone(e.s.bv)};
    tracks.push(track);lookup.set(e.s.id,track);
  }
  for(const e of sky.data.values()){
    if(e.s.v>s.limit)break;
    if(!single)trace(e);
    else tracks.push({e,color:tone(e.s.bv),dt:1,length:0,air:1});
  }
  const background=landscape(cam,s),noise=s.noise?grain(s.seed):null;
  const haze=new Map();
  function density(f,instant){
    // Smoothed density proxy, no additional point sources. Sample the same
    // magnitude-limited stars along their own paths, at fixed time bins.
    const k=single?f:Math.round(f*24);
    if(haze.has(k))return haze.get(k);
    if(single)haze.clear();
    const n=blank(180,100),g=n.getContext("2d"),t=single?instant:sky.at(k/24);
    g.fillStyle="#a7bede";g.globalAlpha=min(.42,1.35/sqrt(max(1,tracks.length/250)));
    for(const e of sky.data.values()){
      if(e.s.v>s.limit)break;
      const p=position(e,t);
      if(p&&cam.inside(p))g.fillRect(p[0]/5-1,p[1]/5-1,2,2);
    }
    const out=blank(180,100),b=out.getContext("2d");
    if("filter" in b){b.filter="blur(4px)";b.drawImage(n,0,0)}
    else{
      const low=blank(18,10);
      low.getContext("2d").drawImage(n,0,0,18,10);b.drawImage(low,0,0,180,100);
    }
    haze.set(k,out);return out;
  }
  return {cam,obs,i,site,tracks,lookup,position,sky,background,noise,density,single};
}
function strokeTrail(g,track,f,width,color,opacity,run){
  if(!track.points)return;
  g.beginPath();
  let last;
  for(let j=run?.start??0;j<=(run?.end??track.points.length-1);j++){
    const p=track.points[j];
    if(p[3]>f){
      if(!p[4]&&last){
        const k=(f-last[3])/(p[3]-last[3]);
        g.lineTo(last[0]+(p[0]-last[0])*k,last[1]+(p[1]-last[1])*k);
      }
      break;
    }
    if(p[4]||!last)g.moveTo(p[0],p[1]);else g.lineTo(p[0],p[1]);
    last=p;
  }
  g.globalAlpha=opacity;g.strokeStyle=color;g.lineWidth=width;g.stroke();g.globalAlpha=1;
}
function paint(g,ex,s,f,markers=true,t=ex.sky.at(f)){
  const {cam,i,tracks,position}=ex;
  g.save();g.drawImage(ex.background,0,0);
  const lit=s.daylight?clamp((sunAltitude(t.ms,ex.site)+18)/18,0,1):0;
  if(lit){g.globalAlpha=lit;g.fillStyle="#589ad5";g.fillRect(0,0,W,H);g.globalAlpha=1}
  g.globalCompositeOperation="lighter";
  if(s.milky){
    const n=ex.single?1:max(1,Math.round(12*f));
    g.globalAlpha=(1-lit)*.38/n;
    for(let j=1;j<=n;j++)g.drawImage(ex.density(j*f/n,t),0,0,W,H);
    g.globalAlpha=1;
  }
  const gain=s.iso/800*(2.8/s.aperture)**2;
  g.lineCap="round";
  for(const tr of tracks){
    const {e,color,length}=tr;
    const head=position(e,t);
    if(ex.single&&(!head||!cam.inside(head)))continue;
    const flux=e.s.flux*gain*(1-lit)**3;
    const signal=(air,dwell)=>Math.asinh(flux*dwell*.88*(s.extinction?10**(-.08/max(.035,air)):1));
    if(!ex.single&&lit<1){
      g.lineCap="butt";
      for(const run of tr.runs){
        const elapsed=f-tr.points[run.start][3];
        if(elapsed<=0)break;
        const dwell=s.duration*min(elapsed,run.dt/max(run.path,1));
        const light=signal(run.air,dwell);
        const alpha=clamp(.56*sqrt(light),0,1),width=.68+min(1.5,.19*light);
        if(s.bloom&&light>1)strokeTrail(g,tr,f,width*3,color,.043*min(3,light),run);
        strokeTrail(g,tr,f,width,color,alpha,run);
      }
      g.lineCap="round";
    }
    if(head&&cam.inside(head)&&(markers||ex.single||length<1)&&lit<1){
      const light=signal(head[2],ex.single||markers?20:s.duration*f);
      const alpha=clamp(.56*sqrt(light),0,1);
      const scint=s.twinkle?1+.28*sin(e.s.id*12.34+f*217):1;
      const r=(.82+min(3.2,.58*light))*scint;
      g.globalAlpha=min(1,alpha*1.6);
      dotAt(g,head,color,r,null);
      if(s.bloom&&light>1){g.globalAlpha=.13;dotAt(g,head,color,r*2.2,null)}
      g.globalAlpha=1;
    }
  }
  g.globalCompositeOperation="source-over";
  if(ex.noise)g.drawImage(ex.noise,0,0);
  if(markers) overlays(g,ex,s,f,t);
  g.restore();
}
function overlays(g,ex,s,f,t){
  const {cam,i,sky,obs,position,lookup}=ex;
  const point=(id,time=t)=>position(sky.data.get(id),time);
  if(s.view==="Planetarium"){
    const horizontalPoint=(az,el)=>cam.project(polar((90-az)*D,el*D),true);
    for(let el=0;el<=75;el+=15)line(g,sample(180,x=>horizontalPoint(x*360,el)),el?"#92b0cc40":mint);
    for(let az=0;az<360;az+=30){
      line(g,sample(24,x=>horizontalPoint(az,x*90)),"#92b0cc50");
      const p=horizontalPoint(az,2);
      if(cam.inside(p)&&!obs.polar)tag(g,p,["N","E","S","W"][az/90]||az+"°");
    }
  }
  if(s.layers[1]&&!sky.fit){
    const grid=(a,d)=>{
      const body=i?rz(polar(a,d),t.theta):ray(t.world({p:place(sky.c,a,d,sky.first.gmst),rate:sky.c.speed*sky.c.sign}),obs.pos);
      return cam.project(obs.local(body));
    };
    for(let d=-75;d<=75;d+=15){
      const pts=sample(360,u=>grid(TAU*u,d*D));
      line(g,pts,"#66e8da90",1.25);
      const p=pts.find(p=>cam.inside(p)&&p[0]>W*.53&&p[0]<W*.68);
      if(p)tag(g,p,d+"°",mint,15);
    }
    for(let a=0;a<360;a+=15)line(g,sample(150,x=>grid(a*D,(x*179.98-89.99)*D)),"#a0d0ed6e");
  }
  if(s.layers[2]||s.view==="Planetarium"){
    for(const [a,b] of [...guides,s.pair]){
      const p=point(a),q=point(b);
      if(p&&q)line(g,[p,q],a===s.pair[0]?gold:mint,2);
    }
    for(const id of new Set([...crux,...s.pair]))dotAt(g,point(id),s.pair.includes(id)?gold:mint);
  }
  const selected=s.selected;
  if(s.preset==="Southern trails")for(const tr of ex.tracks){
    if(tr.e.s.dec<=-85){strokeTrail(g,tr,f,2,mint,.8);dotAt(g,point(tr.e.s.id),mint,3)}
  }
  if(s.layers[3])for(const tr of ex.tracks){
    const id=tr.e.s.id;
    if(id!==selected&&!s.pair.includes(id)&&tr.e.s.v>2.5)continue;
    for(let j=1;j<=4;j++){
      const u=f*j/4,q=point(id,sky.at(u)),p=point(id,sky.at(u-.002));
      if(!cam.inside(q)||!p||u===0)continue;
      const d=hypot(q[0]-p[0],q[1]-p[1]);
      if(d>1e-6)arrow(g,[q[0]+18*(p[0]-q[0])/d,q[1]+18*(p[1]-q[1])/d],q,id===selected?gold:white);
    }
  }
  const tr=lookup.get(selected),p=point(selected);
  if(tr)strokeTrail(g,tr,f,3.1,gold,1);
  if(i){
    const axisPoint=cam.project(obs.local([0,0,obs.lat>0?1:-1]));
    if(cam.inside(axisPoint)&&!obs.polar){
      const [x,y]=axisPoint,q=[x+(x>620?-180:48),y+(y<70?62:-48)];
      line(g,[axisPoint,q],mint,1.5);dotAt(g,axisPoint,mint);
      tag(g,q,obs.lat>0?"North celestial pole":"South celestial pole",mint,18);
    }
  }
  if(cam.inside(p)){
    dotAt(g,p,gold,6);
    tag(g,[clamp(p[0]+13,10,W-155),clamp(p[1]-14,28,H-14)],label(selected),gold,19);
  }
  if(s.layers[0])for(let j=0;j<3;j++)marker(g,point(selected,sky.at(j/2)),j);
  if(s.preset==="Meridian crossing")for(const id of s.pair){
    const a=point(id),b=point(id,sky.at(f+5/sky.duration));
    if(a&&b){
      const d=hypot(b[0]-a[0],b[1]-a[1]);
      if(d>1e-7)arrow(g,a,[a[0]+45*(b[0]-a[0])/d,a[1]+45*(b[1]-a[1])/d],gold,12);
    }
  }
  if(s.view==="Planetarium"){
    const zenith=cam.project([0,0,1],true);
    if(cam.inside(zenith)){
      const [x,y]=zenith,px=W/g.canvas.clientWidth;
      const left=x>W-54*px,dx=left?-7:7,dy=y<20*px?16:-6;
      g.save();
      g.translate(x,y);g.scale(px,px);
      g.font="600 12px Segoe UI, sans-serif";g.textAlign=left?"right":"left";
      g.strokeStyle=ink;g.lineWidth=3;g.strokeText("zenith",dx,dy);
      g.fillStyle="#ffe45c";g.fillText("zenith",dx,dy);
      g.restore();
    }
  }
}
function pickTrail(ex,x,y,f){
  let best=15,id=null;
  const t=ex.sky.at(f);
  for(const tr of ex.tracks){
    let last=null;
    const pts=ex.single?[ex.position(tr.e,t)]:tr.points;
    for(const p of pts){
      if(!p)continue;
      if(p[4])last=null;
      const a=last||p,dx=p[0]-a[0],dy=p[1]-a[1];
      const k=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);
      if(p[3]>f&&(!last||a[3]+k*(p[3]-a[3])>f))break;
      const d=hypot(x-a[0]-k*dx,y-a[1]-k*dy);
      if(d<best){best=d;id=tr.e.s.id}
      last=p;
    }
  }
  return id;
}
