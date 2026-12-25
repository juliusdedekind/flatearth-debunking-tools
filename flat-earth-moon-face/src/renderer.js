// Analytic WebGL 2 renderer. A full-screen triangle casts rays against the polar
// plane or lunar sphere. All views share one context and the same two textures.
const Graphics = (() => {
  const vertex = `#version 300 es
  out vec2 st;
  void main(){
    st = vec2((gl_VertexID<<1)&2, gl_VertexID&2);
    gl_Position = vec4(st*2.-1.,0.,1.);
  }`;
  const head = `#version 300 es
  precision highp float;
  in vec2 st;
  out vec4 color;
  const float PI=3.14159265359;
  uniform sampler2D tex;
  float line(float x,float width) {
    float d=abs(fract(x+0.5)-0.5);
    return 1.-smoothstep(0.,width,max(0.,d));
  }
  vec3 surface(vec2 p){
    // Use wrapped derivatives so mip selection is continuous across 180°.
    vec2 dx=dFdx(p), dy=dFdy(p);
    dx.x-=round(dx.x);dy.x-=round(dy.x);
    return textureGrad(tex,p,.55*dx,.55*dy).rgb;
  }
  `;
  const earth = head + `
  uniform vec2 pixels, center;
  uniform float radius, yaw, sine, grid;
  void main(){
    vec2 d = (st*pixels-center)/radius;
    vec2 p=vec2(d.x,d.y/sine);
    float r=length(p), lon=atan(p.x,-p.y)+yaw;
    float px=max(0.00001,fwidth(r)*.76);
    float dist=(r-1.)/px;
    if(dist>58.) {color=vec4(0.);return;}
    vec3 c=surface(vec2(.5+lon/(2.*PI),r));
    float blue=smoothstep(.01,.105,c.b-max(c.r,c.g)*.9);
    float ice=smoothstep(.62,.93,min(c.r,c.g));
    vec3 sea=vec3(.024,.092,.185)+vec3(.16,.39,.64)*c.b+vec3(.28,.54,.75)*c.g;
    vec3 land=c*vec3(1.14,1.22,1.12)+vec3(.028,.052,.066);
    c=mix(land,sea,blue*(1.-ice));
    c=mix(c,vec3(.44,.59,.73)*c,ice);
    c=mix(c,vec3(.12,.33,.56),smoothstep(.4,1.,r)*.09);
    float v=lon*12./PI;
    float m=line(v,.82*max(.0001,fwidth(v)))*smoothstep(0.,.08,r);
    float a=line(r*12.,px*14.);
    c=mix(c,vec3(.68,.85,1.),max(m,a)*grid*.30);
    c=mix(c,vec3(.84,.94,1.),line(r*2.,px*3.)*grid*.3);
    float edge=length(vec2(d.x,(d.y+min(.04,10./radius))/sine));
    float band=(1.-smoothstep(1.-px,1.+px,edge))*smoothstep(0.,1.5,dist);
    vec3 air=vec3(.13,.49,1.);
    vec3 rim=mix(vec3(.022,.083,.16),vec3(.16,.43,.68),exp(-abs(dist)*.48));
    rim+=vec3(.12,.27,.43)*exp(-abs(edge-1.)/px);
    float fog=.46*exp(-abs(dist)*.096)+.37*exp(-abs(dist)*.41);
    float alpha=max(fog,band);
    vec3 outC=mix(air,rim,band);
    float solid=1.-smoothstep(-.6,1.2,dist);
    c+=air*(.28*exp(-abs(dist)*.31)+.045*exp(-abs(dist)*.047));
    outC=mix(outC,c,solid);
    outC=mix(outC,vec3(.61,.88,1.),.9*exp(-abs(dist)*.8));
    color=vec4(outC,max(solid,alpha));
  }`;
  const moon = head + `
  uniform mat3 basis, body;
  uniform vec3 sun;
  uniform vec4 caps[4];
  uniform vec3 hues[4];
  uniform float k, lit, grid, shade, capCount, resolution;
  void main(){
    vec2 xy=st*2.-1.;
    float q=length(xy);
    float aa=1.25/resolution;
    if(q>1.+aa){color=vec4(0.);return;}
    // theta = off-axis ray angle. sin(theta)/k = sin(angle at the hit
    // between the outward surface normal and the ray towards the eye).
    float t=inversesqrt(1.-k*k+k*k*q*q);
    float s=q*t, c=sqrt(max(0.,1.-s*s)), z=sqrt(1.-k*k)*t;
    vec3 n=basis*vec3(xy*t*(z-k*c),c*z+k*s*s);
    vec3 b=transpose(body)*n;
    vec2 uv=vec2(.5+atan(b.y,b.x)/(2.*PI),.5-asin(clamp(b.z,-1.,1.))/PI);
    vec3 raw=surface(uv);
    float lum=dot(raw,vec3(.299,.587,.114));
    // Uniform contrast curve on the LRO color mosaic, independent of location.
    vec3 albedo=mix(vec3(lum),raw,.30)*1.72-.57;
    albedo=clamp(albedo+vec3(.0,.006,.015),.055,1.);
    float sunlight=pow(max(0.,dot(n,sun)),.454545);
    vec3 rgb=albedo*mix(1.,sunlight,lit);
    rgb*=1.-shade*(1.-lit)*(.19*q*q+.31*pow(q,8.));
    float u=uv.x*12., v=uv.y*6.;
    float lines=max(line(u,min(.18,fwidth(u)*1.2)),line(v,min(.18,fwidth(v)*1.2)));
    rgb=mix(rgb,vec3(.16,.78,1.),lines*grid*.7);
    vec3 tint=vec3(0.);
    int count=0;
    float outline=0.;
    vec3 ink=vec3(0.);
    for(int i=0;i<4;i++){
      if(float(i)>=capCount)break;
      float f=dot(caps[i].xyz,n)-caps[i].w;
      if(f>=0.){tint+=hues[i];count++;}
      float stroke=1.-smoothstep(0.,max(.0001,fwidth(f))*1.7,abs(f));
      if(stroke>outline){outline=stroke;ink=hues[i];}
    }
    if(capCount>0.){
      if(count==0) rgb*=.40;
      else rgb=mix(rgb,tint/float(count),.55);
      if(count>1) rgb=mix(rgb,vec3(1.),.45*step(.68,fract((gl_FragCoord.x+gl_FragCoord.y)/10.)));
      rgb=mix(rgb,ink,outline);
    }
    color=vec4(rgb,1.-smoothstep(1.-aa,1.+aa,q));
  }`;
  function start(images) {
    const canvas=document.createElement('canvas');
    const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:false,depth:false});
    if(!gl) throw Error('WebGL 2 is unavailable. Enable hardware acceleration or try a WebGL 2 browser.');
    function compile(code,type) {
      const obj=gl.createShader(type);
      gl.shaderSource(obj,code); gl.compileShader(obj);
      if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(obj));
      return obj;
    }
    function program(fragment,source) {
      const obj=gl.createProgram();
      gl.attachShader(obj,compile(vertex,gl.VERTEX_SHADER));
      gl.attachShader(obj,compile(fragment,gl.FRAGMENT_SHADER));
      gl.linkProgram(obj);
      if(!gl.getProgramParameter(obj,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(obj));
      const texture=gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D,texture);
      if(source.width>gl.getParameter(gl.MAX_TEXTURE_SIZE)){
        const small=document.createElement('canvas');
        small.width=4096; small.height=2048;
        small.getContext('2d').drawImage(source,0,0,4096,2048);
        source=small;
      }
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,source);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      const loc={}, uniform=name=>loc[name]??=gl.getUniformLocation(obj,name);
      return (width,height,values)=>{
        if(canvas.width<width) canvas.width=width;
        if(canvas.height<height) canvas.height=height;
        gl.useProgram(obj);
        gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.viewport(0,canvas.height-height,width,height);
        for(const [key,val] of Object.entries(values)){
          const at=uniform(key);
          if(typeof val==='number') gl.uniform1f(at,val);
          else if(key==='basis'||key==='body') gl.uniformMatrix3fv(at,false,val.flat());
          else if(key==='caps') gl.uniform4fv(at,val.flat());
          else if(key==='pixels'||key==='center') gl.uniform2fv(at,val);
          else gl.uniform3fv(at,val.flat());
        }
        // Clear the one-pixel gutter used by bilinear filtering during compositing.
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(0,Math.max(0,canvas.height-height-1),width+1,height+1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.SCISSOR_TEST);
        gl.drawArrays(gl.TRIANGLES,0,3);
      };
    }
    const plane=program(earth,images.earth), sphere=program(moon,images.moon);
    const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
    function disk(ctx,view,grid){
      const {width:w,height:h}=ctx.canvas;
      const s=w/view.width;
      plane(w,h,{pixels:[w,h],center:[view.cx*s,h-view.cy*s],radius:view.r*s,
        yaw:view.yaw,sine:Math.sin(view.pitch),grid:+grid});
      ctx.drawImage(canvas,0,0,w,h,0,0,view.width,view.height);
    }
    function ball(ctx,x,y,r,solution,basis,k,opts={}){
      const size=Math.max(8,Math.ceil(2*r*ctx.getTransform().a));
      const caps=opts.caps?solution.views:[];
      sphere(size,size,{basis,body:solution.frame,k,sun:Model.sun,lit:+!!opts.lit,
        grid:+!!opts.grid,shade:+!!opts.shade,resolution:size,capCount:caps.length,
        ...(caps.length?{caps:caps.map(o=>[...o.camera[2],o.k]),hues:caps.map(o=>rgb(o.color))}:{})});
      ctx.drawImage(canvas,0,0,size,size,x-r,y-r,2*r,2*r);
    }
    canvas.addEventListener('webglcontextrestored',()=>location.reload());
    return {disk,ball};
  }
  return {start};
})();
function canvasSpace(el, max=2) {
  const w=el.clientWidth,h=el.clientHeight;
  if(!w||!h) return null;
  const dpr=Math.min(max,Math.max(window.devicePixelRatio,1.35));
  const W=Math.round(w*dpr), H=Math.round(h*dpr);
  if(el.width!==W||el.height!==H){ el.width=W;el.height=H; }
  const ctx=el.getContext('2d');
  ctx.setTransform(W/w,0,0,H/h,0,0);
  ctx.clearRect(0,0,w,h);
  return {ctx,w,h};
}
