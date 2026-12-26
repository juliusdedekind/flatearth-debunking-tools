const defaults=()=>({shape:"Hemisphere",radius:1,height:1,tilt:0,node:0,x:0,y:0,z:0,speed:1,sign:-1,
  group:[],groupSpeed:1,groupSign:1,variable:false,distances:{}});
function initialState(preset="Opening"){
  const sketch=preset==="Cape Town sketch",site=sites["Cape Town"];
  const start=preset==="Southern trails"?Date.UTC(2026,8,21,18,30):sketch?siderealInstant(Date.UTC(2026,2,21),site[1],12):Date.UTC(2026,2,21,20);
  const end=sketch?siderealInstant(start,site[1],14):start+14400000;
  return {preset,site,start,duration:(end-start)/1000,f:1,rate:1,limit:5.6,
    selected:preset==="Southern trails"?104382:60718,pair:[60718,61084],
    mode:"Conventional",config:defaults(),locked:false,challenge:false,fit:null,baseline:false,
    view:"Astrophotography",layers:[sketch,false,false,false],restore:null,
    lens:"Rectilinear",az:180,el:34,roll:0,sensor:24,focal:14,
    crop:sketch?2*14*tan(42*D)/24:1,iso:800,aperture:2.8,
    refraction:false,extinction:false,bloom:true,noise:false,twinkle:false,pollution:false,
    milky:true,daylight:false,seed:1642,orbit:[48,24,1],earthOrbit:[-36,-24,1]};
}
const isPlane=c=>c.shape==="Plane";
const height=c=>c.shape==="Hemisphere"?c.radius:c.height;
function surface(c,r){
  const x=r/c.radius;
  if(x>1+1e-10) return null;
  if(isPlane(c)) return c.height;
  return height(c)*(c.shape==="Paraboloid"?1-x*x:sqrt(max(0,1-x*x)));
}
function place(c,ra,dec,gm){
  if(dec<=-PI/2+1e-12) return null; // southern RA singularity
  const t=(PI/2-dec)/2,r=c.radius*sin(t),a=ra-gm;
  return [r*cos(a),r*sin(a),surface(c,r)];
}
const axis=c=>polar(c.node*D,(90-c.tilt)*D);
const pivot=c=>[c.x,c.y,c.z];
function rotate(p,o,n,a){
  const v=add(p,o,-1),k=cos(a);
  return add(add(add(o,v,k),cross(n,v),sin(a)),n,dot(n,v)*(1-k));
}
const ray=(p,o)=>p?unit(add(p,o,-1)):null;
function quadratic(a,b,c){
  if(abs(a)<1e-14) return abs(b)<1e-14?[]:[-c/b];
  const disc=b*b-4*a*c;
  if(disc < -1e-13) return [];
  if(disc<=1e-13) return [-b/(2*a)];
  const q=-.5*(b+Math.sign(b||1)*sqrt(disc));
  return [q/a,c/q].sort((x,y)=>x-y);
}
function hit(c,o,u){
  if(!u) return {reason:"undefined"};
  const [x,y,z]=o,[dx,dy,dz]=u,k=1/c.radius**2,h=height(c);
  let roots;
  if(isPlane(c)){
    if(abs(dz)<1e-14) return {reason:"parallel"};
    roots=[(h-z)/dz];
  }else{
    const parab=c.shape==="Paraboloid";
    roots=quadratic(k*(dx*dx+dy*dy)+(parab?0:(dz/h)**2),
      2*k*(x*dx+y*dy)+(parab?dz/h:2*z*dz/(h*h)),
      k*(x*x+y*y)+(parab?z/h:(z/h)**2)-1);
  }
  for(const t of roots){
    if(t<=1e-10) continue;
    const p=add(o,u,t);
    if(p[2]>=-1e-10&&hypot(p[0],p[1])<=c.radius+1e-10) return {p};
  }
  return {reason:roots.some(t=>abs(t)<1e-10)?"contact":"miss"};
}
function createSky(stars,state){
  const {start,duration}=state,first=epoch(start),last=epoch(start+duration*1000);
  const c=state.baseline?defaults():state.config,n=axis(c),o=pivot(c),members=new Set(c.group);
  const fit=state.baseline?null:state.fit, data=new Map();
  function entry(s){
    const mean=first.precess(s),ra=atan2(mean[1],mean[0]),dec=asin(clamp(mean[2],-1,1));
    let p=fit?fit.points[s.id]??null:place(c,ra,dec,first.gmst);
    if(!fit&&c.variable&&p&&c.distances[s.id]!=null) p=scale(p,c.distances[s.id]/norm(p));
    const g=first.apparent(mean,s),end=last.apparent(last.precess(s),s);
    const rate=members.has(s.id)?c.groupSpeed*c.groupSign:c.speed*c.sign;
    return {s,p,g,dg:add(end,g,-1),rate,ra,dec};
  }
  for(const s of stars) data.set(s.id,entry(s));
  function at(f,share=false){
    const ms=start+duration*f*1000,theta=-gmst(ms)-first.eq-(last.eq-first.eq)*f;
    const a=TAU*f*duration/SID;
    // Multi-observer frames reuse the world point for every tripod.
    function once(compute){
      if(!share)return compute;
      const cache=new Map();
      return e=>{
        if(!cache.has(e))cache.set(e,compute(e));
        return cache.get(e);
      };
    }
    const world=once(e=>e?.p?rotate(e.p,o,n,a*e.rate):null);
    const earth=once(e=>e?rz(unit(add(e.g,e.dg,f)),theta):null);
    const local=(e,obs,disk)=>disk?obs.local(ray(world(e),obs.pos)):obs.local(earth(e));
    return {ms,theta,world,earth,local,a};
  }
  return {at,data,c,n,o,first,fit,duration,start,entry};
}
function calibrate(sky,site){
  const a=observer(site,true),b=observer(site,false),t=sky.at(0);
  const fit={site:[...site],start:sky.start,points:{},missing:{},counts:{matched:0,below:0,miss:0,parallel:0,contact:0,undefined:0}};
  for(const [id,e] of sky.data){
    const v=t.local(e,b,false);
    const res=v[2]<0?{reason:"below"}:hit(sky.c,a.pos,a.world(v));
    if(res.p){
      fit.points[id]=res.p;
      fit.counts.matched++;
    }else{
      fit.missing[id]=res.reason;
      fit.counts[res.reason]++;
    }
  }
  return fit;
}
function snapshot(sky,site,f,share=false){
  const obs=[observer(site,true),observer(site,false)],t=sky.at(f,share);
  const dir=(id,i)=>t.local(sky.data.get(id),obs[i],!i);
  return {obs,t,dir,pair:(ids,i)=>angle(dir(ids[0],i),dir(ids[1],i))};
}
function measurements(sky,s,f){
  const snap=snapshot(sky,s.site,f,s.view==="Multi-observer");
  return {ms:snap.t.ms,f,lmst:lmst(snap.t.ms,s.site[1]),angles:[0,1].map(i=>snap.pair(s.pair,i)),snap};
}
function compare(sky,site,f,limit){
  const snap=snapshot(sky,site,f);
  let sum=0,count=0,missing=0,extra=0,off=0,below=0,undefinedCount=0;
  for(const [id,e] of sky.data){
    if(e.s.v>limit) break;
    const p=snap.t.world(e),a=snap.obs[0].local(ray(p,snap.obs[0].pos)),b=snap.dir(id,1);
    if(p){
      const h=surface(sky.c,hypot(p[0],p[1]));
      if(h==null||abs(h-p[2])>1e-8) off++;
      if(p[2]<0) below++;
      if(!a) undefinedCount++;
    }
    if(a&&a[2]>=0){
      if(b[2]>=0){sum+=angle(a,b)**2;count++}
      else extra++;
    }else if(b[2]>=0) missing++;
  }
  return {rms:count?sqrt(sum/count):null,count,missing,extra,off,below,undefinedCount};
}
// Test the proposed rigid rotation of the *directions*. Differentiate
// u=(p-o)/|p-o|, removing its radial velocity component before comparing.
function rotationResidual(sky,site,f,limit){
  const obs=observer(site,true),t=sky.at(f),nominal=sky.c.sign*sky.c.speed;
  let count=0,sum=0;
  for(const e of sky.data.values()){
    if(e.s.v>limit)break;
    const p=t.world(e);
    if(!p||p[2]<0)continue;
    const v=add(p,obs.pos,-1),u=unit(v);
    if(!u)continue;
    const velocity=scale(cross(sky.n,add(p,sky.o,-1)),e.rate);
    const du=scale(add(velocity,u,-dot(velocity,u)),1/norm(v));
    const err=add(du,cross(sky.n,u),-nominal);
    sum+=dot(err,err);count++;
  }
  return {count,rms:count?sqrt(sum/count)*360*3600/SID:null};
}
function motion(sky,site,f,id,i){
  const a=snapshot(sky,site,f-.5/sky.duration).dir(id,i),b=snapshot(sky,site,f+.5/sky.duration).dir(id,i);
  const delta=angle(a,b);
  if(delta==null) return null;
  const v=add(b,a,-1),cur=snapshot(sky,site,f).dir(id,i);
  if(!cur) return null;
  const east=unit([cur[1],-cur[0],0]),up=east&&cross(east,cur);
  return {speed:delta*3600,horizontal:east?dot(east,v)/D*3600:null,vertical:up?dot(up,v)/D*3600:null};
}
function camera(s,w,h){
  const a=s.az*D,b=s.el*D,r=s.roll*D,forward=polar(PI/2-a,b),right=[cos(a),-sin(a),0],up=cross(right,forward);
  const X=add(scale(right,cos(r)),up,sin(r)),Y=add(scale(up,cos(r)),right,-sin(r));
  const fish=s.lens!=="Rectilinear",k=h*s.focal/(s.sensor*s.crop);
  const project=(u,all=false)=>{
    if(!u||(!all&&u[2]<0)) return null;
    if(!all&&s.refraction) u=refract(u);
    const z=dot(forward,u),x=dot(X,u),y=dot(Y,u);
    if(z<(fish?-1e-10:1e-6)) return null;
    const q=sqrt(x*x+y*y),factor=fish?(q>1e-10?k*atan2(q,z)/q:k):k/z;
    return [w/2+factor*x,h/2-factor*y];
  };
  const inverse=(x,y)=>{
    const dx=(x-w/2)/k,dy=(h/2-y)/k,d=hypot(dx,dy);
    if(fish&&d>PI/2) return null;
    const v=add(scale(X,dx),Y,dy);
    return fish?add(scale(forward,cos(d)),v,d?sin(d)/d:1):unit(add(forward,v));
  };
  return {project,inverse,w,h,k,forward,X,Y,fish,inside:p=>p&&p[0]>=0&&p[1]>=0&&p[0]<=w&&p[1]<=h};
}
function status(s,sky,id,u,cam){
  if(!u) return sky.fit?.missing[id]?"unmatched · "+sky.fit.missing[id]:"undefined direction";
  if(u[2]<0) return "below horizon";
  if(!cam.inside(cam.project(u))) return "outside frame";
  if(sky.data.get(id).s.v>s.limit) return "fainter than limit";
  return "in frame";
}
// A meridian transit changes the sign of the local east component. Resolve
// the first crossing during the exposure, rejecting coincident and polar cases.
function transit(sky,site,id,i){
  if(abs(site[0])===90)return null;
  const o=observer(site,!i),e=sky.data.get(id);
  const dir=f=>sky.at(f).local(e,o,!i);
  let a=dir(0);
  if(!a||(!i&&!e.rate))return null;
  for(let j=1;j<=240;j++){
    const b=dir(j/240);
    if(a&&b&&a[0]*b[0]<=0&&a[0]!==b[0]){
      let lo=(j-1)/240,hi=j/240;
      for(let k=0;k<36;k++){
        const f=(lo+hi)/2,v=dir(f);
        if(!v)return null;
        if(v[0]*a[0]>0)lo=f;
        else hi=f;
      }
      const f=(lo+hi)/2,v=dir(f);
      if(v&&abs(v[0])<1e-7&&abs(v[1])>1e-9)return {f,ms:sky.start+f*sky.duration*1000,side:v[1]<0?"S":"N"};
    }
    a=b;
  }
  return null;
}
