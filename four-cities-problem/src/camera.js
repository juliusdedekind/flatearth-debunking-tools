'use strict';
// Camera rows point right, up and toward the viewer in the cap's local frame.
// Only this layer translates and rescales the physical surface to fit the canvas.
const Camera=((Geo)=>{
  const {sin,cos,PI,sqrt}=Math;
  const {scale,add,dot,cross,deg}=Geo;
  function turn(a,b,t){return add(scale(a,cos(t)),b,sin(t))}
  const globeTilt=77*deg;
  // Begin with north up. Compute the roll from the same city basis used by
  // the constraints so changing modes at the globe leaves the view unchanged.
  const halfBase=Geo.targets[0]/(2*Geo.R);
  const north=Geo.fixedFrame.map(axis=>axis[2]);
  const globeRoll=-Math.atan2(dot(north,[cos(halfBase),0,-sin(halfBase)]),
    dot(north,[-sin(halfBase)*sin(globeTilt),cos(globeTilt),-cos(halfBase)*sin(globeTilt)]));
  const initialPole=Geo.combine(Geo.fixedFrame,
    [sin(halfBase)*cos(globeTilt),sin(globeTilt),cos(halfBase)*cos(globeTilt)]);
  function axes(mode,k,view){
    let right,up;
    if(mode==='fixed'){
      const beta=halfBase*k, tilt=globeTilt*k*k;
      const r=[cos(beta),0,-sin(beta)];
      const u=[-sin(beta)*sin(tilt),cos(tilt),-cos(beta)*sin(tilt)];
      const roll=globeRoll*k*k*(3-2*k);
      right=turn(r,u,roll); up=turn(u,r,-roll);
    }else{
      const lon=Math.atan2(initialPole[1],initialPole[0]);
      const polar=Math.acos(initialPole[2])*k*k*k;
      const f=[sin(polar)*cos(lon),sin(polar)*sin(lon),cos(polar)];
      right=[-sin(lon),cos(lon),0];up=cross(f,right);
    }
    // Orbit about the vertical and horizontal axes of the screen.
    const forward=cross(right,up);
    right=turn(right,forward,view.yaw);
    up=turn(up,cross(right,up),view.pitch);
    return [right,up,cross(right,up)];
  }
  function camera(m,w,h,view){
    const {k,mode}=m;
    const [right,up,front]=axes(mode,k,view);
    const a=k ? sin(PI*Math.min(.5,k)) : PI*Geo.R;
    const b=k ? cos(PI*k/2)**2 : 0;
    const fixed=mode==='fixed';
    const t=fixed ? (1-k)**2*(1+2*k) : 0;
    const normal=Math.min(w*.396,h*.413);
    const fit=Math.min(w*.84,h*.98);
    const size=(normal+(fit-normal)*t*t)*view.zoom;
    const shift=scale([.424,.057,0],t);
    const X=w*.5-size*dot(right,shift),Y=h*.50+size*dot(up,shift);
    function project(p){
      const v=[p[0]/a,p[1]/a,(p[2]-b)/a];
      return [X+size*dot(v,right),Y-size*dot(v,up),dot(v,front)];
    }
    // Ray/cap intersection, including a view of the inside through the opening.
    // This is also used for occlusion, so far-side lines follow the same rim.
    const edge=cos(PI*k);
    // The surface is translated by b along its axis before scaling. The
    // maximum displacement from the display origin occurs on the cap rim.
    const extent=size*(k?Math.hypot(sin(PI*k),1-b)/a:1);
    function hit(x,y,out) {
      if(!k){
        if(Math.abs(front[2])<1e-8)return false;
        const depth=-(right[2]*x+up[2]*y)/front[2];
        const px=x*right[0]+y*up[0]+depth*front[0];
        const py=x*right[1]+y*up[1]+depth*front[1];
        if(!fixed && px*px+py*py>1)return false;
        out[0]=px;out[1]=py;out[2]=0;out[3]=depth;out[4]=false;out[5]=1;
        return true;
      }
      const u=a*x+b*right[2],v=a*y+b*up[2],disc=1-u*u-v*v;
      if(disc<0)return false;
      let f=sqrt(disc),z=u*right[2]+v*up[2]+f*front[2];
      if(z<edge-1e-12){
        f=-f;z=u*right[2]+v*up[2]+f*front[2];
        if(z<edge-1e-12)return false;
      }
      out[0]=u*right[0]+v*up[0]+f*front[0];
      out[1]=u*right[1]+v*up[1]+f*front[1];
      out[2]=z;out[3]=(f-b*front[2])/a;out[4]=f<0;out[5]=Math.abs(f);
      return true;
    }
    const sample=[];
    function hidden(p){
      return hit((p[0]-X)/size,(Y-p[1])/size,sample) && p[2]<sample[3]-.003;
    }
    return {a,b,k,mode,frame:m.frame,right,up,front,w,h,size,extent,X,Y,hit,project,hidden};
  }
  return {camera,axes};
})(typeof module!=='undefined' && module.exports ? require('./geometry.js') : Geo);
if(typeof module!=='undefined' && module.exports) module.exports=Camera;
