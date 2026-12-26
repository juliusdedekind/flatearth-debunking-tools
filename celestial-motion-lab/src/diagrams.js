let mapPixels=null;
const texture=new Image();
function readMap(){
  const node=blank(1024,512),g=node.getContext("2d");
  g.drawImage(texture,0,0,1024,512);mapPixels=g.getImageData(0,0,1024,512).data;
}
function mapView(canvas,site){
  if(!mapPixels)return;
  const g=context(canvas,1024,512);
  g.drawImage(texture,0,0,1024,512);
  const p=[(180+site[1])/360*1024,(90-site[0])/180*512];
  dotAt(g,p,ink,10,white);dotAt(g,p,gold,6);
}
const groundCache=new WeakMap();
function ground(canvas,frame,disk){
  const {right,up,front,k,cx,cy}=frame;
  const key=[...front,k,cx,cy,disk].join();
  if(groundCache.get(canvas)?.key===key)return groundCache.get(canvas).node;
  const node=blank(W,H),g=node.getContext("2d"),im=g.createImageData(W,H);
  if(!mapPixels)return node;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const a=(x-cx)/k,b=(cy-y)/k;
    if(a*a+b*b>1)continue;
    const z=disk?(-a*right[2]-b*up[2])/front[2]:sqrt(1-a*a-b*b);
    const v=add(add(scale(right,a),up,b),front,z);
    const r=hypot(v[0],v[1]);
    if(disk&&r>1)continue;
    const lng=atan2(v[1],v[0]),colat=disk?r*PI:acos(clamp(v[2],-1,1));
    const index=4*(min(511,Math.floor(colat/PI*512))*1024+min(1023,Math.floor((lng+PI)/TAU*1024)));
    const j=4*(y*W+x),l=disk?.65:.46+.46*z;
    for(let c=0;c<3;c++)im.data[j+c]=mapPixels[index+c]*l;
    im.data[j+3]=215;
  }
  g.putImageData(im,0,0);groundCache.set(canvas,{key,node});return node;
}
function external(canvas,sky,s,i){
  const g=context(canvas),disk=!i,[az,el,zoom]=disk?s.orbit:s.earthOrbit;
  const a=az*D,b=(abs(el)<.5?.5:el)*D,front=polar(a,b),right=[-sin(a),cos(a),0],up=cross(front,right);
  const obs=observer(s.site,disk),e=sky.data.get(s.selected),c=sky.c;
  const bound=disk?max(1,c.radius,height(c),norm(sky.o)+norm(e.p||[0,0,0])):1;
  const k=(disk?203:138)*zoom/bound,cx=W*.5,cy=H*(disk?.63:.52);
  const proj=v=>v?[cx+dot(v,right)*k,cy-dot(v,up)*k]:null;
  const t=sky.at(s.f),hits=[];
  const gradient=g.createLinearGradient(0,0,0,H);gradient.addColorStop(0,"#0a1529");gradient.addColorStop(1,"#18304c");
  g.fillStyle=gradient;g.fillRect(0,0,W,H);
  g.drawImage(ground(canvas,{right,up,front,k,cx,cy},disk),0,0);
  if(disk){
    line(g,sample(120,x=>proj(polar(TAU*x,0))),mint,2);
    for(let j=0;j<16;j++){
      const l=j*TAU/16;
      line(g,sample(50,f=>{const r=c.radius*sin(f*PI/2);return proj([r*cos(l),r*sin(l),surface(c,r)])}),"#99c7ef51");
    }
    for(let j=1;j<=8;j++){
      const r=c.radius*sin(j*PI/16);
      line(g,sample(100,x=>proj([r*cos(x*TAU),r*sin(x*TAU),surface(c,r)])),"#9bc9ec65");
    }
  }else{
    for(const d of [-60,-30,0,30,60])line(g,sample(160,x=>proj(polar(x*TAU,d*D))),"#a7d3e946");
    line(g,sample(120,x=>proj(scale(add(scale(right,cos(TAU*x)),up,sin(TAU*x)),1.55))),"#91cee076");
  }
  const n=disk?sky.n:[0,0,1],o=disk?sky.o:[0,0,0],end=proj(add(o,n,1.26*bound));
  line(g,[proj(add(o,n,-.8*bound)),end],mint,2,[8,4]);
  tag(g,[clamp(end[0]+10,10,785),clamp(end[1],24,475)],"Fixed axis",mint);
  const O=proj(obs.pos),cam=camera(s,W,H);
  const corners=[[0,0],[W,0],[W,H],[0,H],[0,0]].map(([x,y])=>{
    const u=cam.inverse(x,y);if(!u)return null;
    const p=proj(add(obs.pos,obs.world(u),.36));line(g,[O,p],"#daeaff82");return p;
  });
  line(g,corners,"#daeaff82");
  for(const [v,text,color] of [[obs.E,"E","#e8bcff"],[obs.N,"N",mint],[obs.U,"Up",white]]){
    if(obs.polar&&text!=="Up")continue;
    const p=proj(add(obs.pos,v,.22));
    arrow(g,O,p,color,7);tag(g,[p[0]+4,p[1]-4],text,color,14);
  }
  function pos(entry,f){
    const u=sky.at(f);
    return disk?u.world(entry):scale(u.earth(entry),1.55);
  }
  for(const id of new Set([...s.pair,...crux,s.selected])){
    if(id===s.selected)continue;
    const q=sky.data.get(id),p=proj(pos(q,s.f));
    if(!p)continue;
    if(s.pair.includes(id)){
      const path=sample(90,f=>proj(pos(q,f)));
      line(g,path,"#54e1ce94",1.6);
      path.forEach(pt=>hits.push({id,p:pt}));
    }
    dotAt(g,p,mint,4);hits.push({p,id});
  }
  const cur=pos(e,s.f);
  if(cur){
    const full=sample(180,f=>proj(disk?rotate(e.p,o,n,TAU*f):rz(t.earth(e),TAU*f).map(v=>v*1.55)));
    line(g,full,"#ffc27a90",1.6,[6,5]);
    const path=sample(180,f=>proj(pos(e,f)));
    if(disk&&e.rate===0) tag(g,[16,52],"Stationary · orbit guide only",gold);
    line(g,path,gold,3);
    path.forEach(p=>hits.push({p,id:s.selected}));
    for(let j=0;j<3;j++){
      const q=pos(e,j/2),p=proj(q),v=disk?ray(q,obs.pos):sky.at(j/2).earth(e);
      const dest=disk?p:proj(add(obs.pos,v,.8));
      if(v)line(g,[O,dest],[mint,white,gold][j],1.8,dot(v,obs.U)<0?[4,3]:[]);
      marker(g,p,j);
    }
    const p=proj(cur);
    if(disk)line(g,[O,p],gold,2.5);
    else arrow(g,O,proj(add(obs.pos,t.earth(e),.95)),gold);
    dotAt(g,p,disk&&cur[2]<0?"#ff7584":gold,6);
    tag(g,[clamp(p[0]+15,12,720),clamp(p[1]-12,26,465)],label(s.selected),gold,19);
  }else tag(g,[20,40],"No position · "+label(s.selected),gold);
  dotAt(g,O,mint,6);
  tag(g,[clamp(O[0]-32,10,735),clamp(O[1]+28,25,483)],siteName(s.site),mint);
  if(disk&&cur){
    const h=surface(c,hypot(cur[0],cur[1]));
    if(h===null||abs(h-cur[2])>1e-8)tag(g,[16,80],cur[2]<0?"Below ground · clipped":"Off initial surface",gold,19);
  }
  tag(g,[14,H-14],disk?"R = disk radius · x-ray view":"Stars on 1.55 R guide · rays parallel",muted,16);
  return hits;
}
function closeups(canvas,sky,s){
  const g=context(canvas),snaps=[snapshot(sky,s.site,0),snapshot(sky,s.site,s.f)];
  const panels=[];
  let span=4;
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
    const dirs=crux.map(id=>snaps[j].dir(id,i));
    const center=unit(dirs.filter(Boolean).reduce((v,u)=>add(v,u),[0,0,0]));
    const right=center&&(unit(cross(center,[0,0,1]))||[1,0,0]),up=center&&cross(right,center);
    const coords=dirs.map(v=>{
      if(!v||!center)return null;
      const a=angle(center,v),x=dot(v,right),y=dot(v,up),r=hypot(x,y);
      if(a>179.9999)return null;
      span=max(span,a*1.24);
      return r?[x*a/r,-y*a/r]:[0,0];
    });
    panels.push({coords,i,j,dirs});
  }
  const k=176/span;
  for(const {coords,i,j,dirs} of panels){
    const x=450*j,y=250*i;
    const pp=coords.map(p=>p?[x+225+p[0]*k/2,y+133+p[1]*k/2]:null);
    tag(g,[x+12,y+24],(i?"Globe":"Disk")+" · "+(j?"current":"start"),i?mint:gold,18);
    line(g,[pp[0],pp[1]],gold,3);line(g,[pp[2],pp[3]],mint,2);
    pp.forEach((p,n)=>{
      if(!p)return;
      const color=n<2?gold:mint;
      dotAt(g,p,dirs[n][2]<0?ink:color,6,color);
      if(n<2)tag(g,[p[0]+12,p[1]+(n?0:12)],label(crux[n]),color,17);
    });
    if(!pp[0]||!pp[1])tag(g,[x+15,y+231],"Incomplete · direction unavailable",muted,16);
  }
  line(g,[[450,0],[450,500]],"#38506a");line(g,[[0,250],[900,250]],"#38506a");
  tag(g,[14,482],(100/(k/2)).toFixed(1)+"° / 100 units",muted,14);
}
function plot(canvas,series,current){
  const g=context(canvas,870,300),all=[...series,current].flatMap(x=>x.angles).filter(Number.isFinite);
  if(!all.length){tag(g,[50,70],"No shared directions",muted);return}
  let lo=min(...all),hi=max(...all),gap=max(.00001,(hi-lo)*.15);
  lo=max(0,lo-gap);hi+=gap;
  const y=a=>250-(a-lo)/(hi-lo)*225,x=f=>135+f*694;
  for(let j=0;j<=4;j++){
    const v=lo+j*(hi-lo)/4,p=y(v);
    line(g,[[130,p],[840,p]],"#30465c");
    tag(g,[6,p+7],v.toFixed(hi-lo<.01?6:3)+"°",muted,19);
  }
  for(const f of [0,.5,1])tag(g,[x(f)-20,285],f*100+"%",muted,18);
  line(g,[[x(current.f),10],[x(current.f),255]],white,1.5);
  for(const i of [0,1]){
    const c=i?mint:gold;
    const pt=a=>a.angles[i]==null?null:[x(a.f),y(a.angles[i])];
    line(g,[...series,current].sort((a,b)=>a.f-b.f).map(pt),c,3,i?[9,4]:[]);
    dotAt(g,pt(current),c,6);
  }
}
