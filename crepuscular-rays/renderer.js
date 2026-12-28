'use strict';
const DEG=Math.PI/180;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const vMix=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
const norm=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)};
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const direction=(yaw,pitch)=>[-Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.sin(yaw)*Math.cos(pitch)];
const fromAngles=(p,yaw,pitch,fov=51)=>({p,d:direction(yaw*DEG,pitch*DEG),fov});
const lookAt=(p,at,fov)=>({p,d:norm(sub(at,p)),fov});
const groundPoint=[33.75,.066,-.17];
const cloudPoint=[0,4.65,-.9];
const groundCamera=()=>fromAngles(groundPoint,0,10.5,45);
const overhead=()=>lookAt([2,57,3],[2,0,.2],36);
const raf=()=>new Promise(requestAnimationFrame);

class Sky {
  constructor(canvas,record=false){
    this.canvas=canvas;
    const gl=this.gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:record,powerPreference:'high-performance'});
    if(!gl)throw Error('This viewer needs WebGL 2. Enable hardware acceleration or try Chrome or Edge.');
    this.grid=[352,144,424];
    this.gl.disable(gl.DITHER);
    this.textures=[];
  }
  program(source){
    const g=this.gl;
    const p=g.createProgram();
    for(const [type,src] of [[g.VERTEX_SHADER,vertexSource],[g.FRAGMENT_SHADER,source]]){
      const shader=g.createShader(type);
      g.shaderSource(shader,src);g.compileShader(shader);
      if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader));
      g.attachShader(p,shader);g.deleteShader(shader);
    }
    g.linkProgram(p);
    if(!g.getProgramParameter(p,g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p));
    const locations={};
    for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){
      const {name}=g.getActiveUniform(p,i);locations[name]=g.getUniformLocation(p,name);
    }
    g.useProgram(p);
    if(locations.noiseMap)g.uniform1i(locations.noiseMap,0);
    if(locations.field)g.uniform1i(locations.field,1);
    return {p,u:locations};
  }
  texture(unit,format,size,repeat=false,data=null){
    const g=this.gl,target=g.TEXTURE_3D;
    const tex=g.createTexture();
    g.activeTexture(g.TEXTURE0+unit);
    g.bindTexture(target,tex);
    g.texStorage3D(target,1,format,...size);
    g.texParameteri(target,g.TEXTURE_MAG_FILTER,g.LINEAR);
    g.texParameteri(target,g.TEXTURE_MIN_FILTER,g.LINEAR);
    for(const a of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T,g.TEXTURE_WRAP_R])g.texParameteri(target,a,repeat?g.REPEAT:g.CLAMP_TO_EDGE);
    if(data)g.texSubImage3D(target,0,0,0,0,...size,g.RGBA,g.UNSIGNED_BYTE,data);
    this.textures.push(tex);
    return tex;
  }
  async init(progress=()=>{}){
    const g=this.gl;
    let state=6724209;
    const noise=new Uint8Array(64**3*4);
    for(let i=0;i<noise.length;i++){
      state^=state<<13; state^=state>>>17; state^=state<<5;noise[i]=state&255;
    }
    this.texture(0,g.RGBA8,[64,64,64],true,noise);
    const density=this.texture(1,g.R8,this.grid);
    const volume=this.texture(2,g.RGBA8,this.grid);
    const framebuffer=g.createFramebuffer();
    g.bindFramebuffer(g.FRAMEBUFFER,framebuffer);
    const [w,h,l]=this.grid;
    g.viewport(0,0,w,h);
    for(const [pass,shader,tex] of [[0,shapeSource,density],[1,lightSource,volume]]){
      const {u,p}=this.program(shader);
      for(let i=0;i<l;i++){
        g.framebufferTextureLayer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,tex,0,i);
        if(i===0&&g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Could not prepare the cloud volume.');
        g.uniform1f(u.layer,(i+.5)/l);
        g.drawArrays(g.TRIANGLES,0,3);
        if(i%64===63){progress((pass+i/l)*.48);g.flush();await raf();}
      }
      g.deleteProgram(p);
    }
    g.bindFramebuffer(g.FRAMEBUFFER,null);
    g.deleteFramebuffer(framebuffer);g.deleteTexture(density);
    g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_3D,volume);
    this.main=this.program(skySource);
    this.ready=true;
    progress(1);
    return this;
  }
  draw(cam,w,h,detail=1.1,time=0,seed=0){
    const g=this.gl,c=this.canvas,u=this.main.u;
    w=Math.round(w);h=Math.round(h);
    if(c.width!==w||c.height!==h){c.width=w;c.height=h}
    const d=cam.d;
    const r=norm(cross(d,cam.up||[0,1,0]));
    const up=cross(r,d);
    g.viewport(0,0,w,h);
    g.uniform3fv(u.eye,cam.p);g.uniform3fv(u.forward,d);g.uniform3fv(u.rightAxis,r);
    g.uniform3fv(u.upAxis,up);g.uniform2f(u.size,w,h);g.uniform1f(u.lens,1/Math.tan(cam.fov*DEG/2));
    g.uniform1f(u.detail,detail);
    g.uniform1f(u.time,time);g.uniform1f(u.seed,seed);
    g.drawArrays(g.TRIANGLES,0,3);
  }
}
