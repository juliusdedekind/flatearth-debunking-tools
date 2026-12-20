'use strict';
// Positions are in a local orthonormal frame. Curved positions are unit
// directions from the current sphere centre. Flat positions are kilometres.
const Geo = (() => {
  const {sin, cos, atan2, hypot, sqrt, PI} = Math;
  const R = 6378.137, deg = PI/180;
  const cities = [
    {name:'Sydney', code:'SYD', lat:-33.86785, lon:151.20732},
    {name:'London', code:'LON', lat:51.50853, lon:-0.12574},
    {name:'Buenos Aires', code:'BUE', lat:-34.61315, lon:-58.37723},
    {name:'Johannesburg', code:'JNB', lat:-26.20227, lon:28.04363}
  ];
  const pairs = [[0,1],[0,2],[1,2],[0,3],[1,3],[2,3]];
  const clamp = (x,lo,hi) => Math.max(lo,Math.min(hi,x));
  const scale = (v,k) => [v[0]*k,v[1]*k,v[2]*k];
  const add = (a,b,k=1) => [a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]];
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit = v => scale(v, 1/hypot(...v));
  const angle = (a,b) => atan2(hypot(...cross(a,b)),dot(a,b));
  const combine = (axes,v) => add(add(scale(axes[0],v[0]),axes[1],v[1]),axes[2],v[2]);
  const xyz = cities.map(c => {
    const f=c.lat*deg, l=c.lon*deg;
    return [cos(f)*cos(l),cos(f)*sin(l),sin(f)];
  });
  const targets = pairs.map(([i,j]) => R*angle(xyz[i],xyz[j]));
  const normal = unit(cross(xyz[0],xyz[1]));
  // Local positive X points toward London from Sydney. Positive Y is
  // the side of this great circle containing both other cities.
  const fixedFrame = [cross(normal,xyz[0]),normal,xyz[0]];
  const polarFrame = [[1,0,0],[0,1,0],[0,0,1]];

  function radial(distance,bearing,k) {
    const t = distance*k/R, r = k ? sin(t) : distance;
    return [r*cos(bearing), r*sin(bearing), k ? cos(t) : 0];
  }
  // Half-angle rule for the triangle at Sydney. Avoid subtracting nearly
  // equal cosines when the sphere radius grows close to the flat limit.
  function bearing(fromSydney,fromLondon,k) {
    const c=targets[0], b=fromSydney, a=fromLondon;
    const s=x=>k ? sin(k*x/R) : x;
    const half=s((a+b-c)/2)*s((a-b+c)/2)/(s(b)*s(c));
    return 2*Math.asin(sqrt(clamp(half,0,1)));
  }
  function positions(mode,k) {
    if(mode==='map') return cities.map(c=>radial((90-c.lat)*deg*R,c.lon*deg,k));
    const [sl,sb,lb,sj,lj]=targets;
    return [radial(0,0,k),radial(sl,0,k),
      radial(sb,bearing(sb,lb,k),k),radial(sj,bearing(sj,lj,k),k)];
  }
  function model(mode,k) {
    k=clamp(k,0,1);
    const frame=mode==='map' ? polarFrame : fixedFrame;
    const radius=k ? R/k : null;
    const points=positions(mode,k);
    const coords=points.map(v=>k ? scale(combine(frame,v),radius) : v);
    const routes=pairs.map(([i,j],id)=>{
      const p=points[i], q=points[j], theta=k ? angle(p,q) : 0;
      // Use the current physical XYZ coordinates in km, before camera projection.
      const chord=hypot(...add(coords[j],coords[i],-1));
      const length=k ? radius*theta : chord;
      const target=targets[id], difference=length-target;
      const delta=Math.abs(difference)<1e-7 ? 0 : difference;
      return {id,i,j,p,q,theta,length,target,delta,chord};
    });
    let other=null;
    if(!k && mode==='fixed'){
      const [x,y]=points[3], point=[x,-y,0];
      const length=hypot(...add(point,points[2],-1));
      other={point,length,delta:length-targets[5]};
    }
    return {mode,k,radius,frame,points,coords,routes,other};
  }
  function along(route,t) {
    const {p,q,theta}=route;
    if(!theta) return add(scale(p,1-t),q,t);
    const s=sin(theta);
    return add(scale(p,sin((1-t)*theta)/s),q,sin(t*theta)/s);
  }
  return {model,along,radial,angle,scale,add,dot,cross,unit,combine,clamp,
    cities,pairs,targets,xyz,fixedFrame,polarFrame,R,deg};
})();
if (typeof module!=='undefined' && module.exports) module.exports=Geo;
