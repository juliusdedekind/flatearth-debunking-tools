// The environment is only a color layer. The Sun is evaluated independently
// of the panorama on the image plane of an ideal pinhole camera.
const vertexSource = `
attribute vec2 vertex;
void main() { gl_Position = vec4(vertex, 0., 1.); }
`;
const fragmentSource = `
precision highp float;
uniform vec2 viewport;
uniform float focal;
uniform mat3 camera;
uniform sampler2D ocean;
uniform sampler2D clouds;
uniform vec2 cloudStep;
uniform vec2 cloudRange;
uniform bool scenic;
uniform vec3 sun;    // East, up, north in the observer's frame
uniform vec3 light;  // Direct irradiance, horizontal irradiance, display warmth
uniform vec2 texel;
uniform vec4 disk;  // center in pixels and radial/tangential semiaxes
uniform vec2 axis;
const float PI = 3.141592653589793;
vec3 environment(vec3 ray, out vec2 uv) {
  uv = vec2(0.);
  float elevation = asin(clamp(ray.y, -1., 1.)) * 180. / PI;
  float sky = max(0., elevation);
  vec3 color = mix(vec3(.73,.87,.99),vec3(.07,.33,.67),1. - exp(-sky / 20.));
  if (elevation < 0.) color = mix(vec3(.32,.52,.7), vec3(.03,.14,.29),smoothstep(0.,22.,-elevation));
  if (!scenic) return color;
  // Two mirrored panoramic spans avoid a seam at the wrap.
  float u = .5 + (atan(ray.x,ray.z) / PI - 1./3.);
  u = 1. - abs(mod(u,2.)-1.);
  // Stretch the foreground water smoothly down to the nadir. Only the
  // decorative texture uses this lookup. Zero elevation stays at the horizon.
  float v = .7652 - sky / 60. + .2348 * log(1. + max(0., -elevation) / 4.) / log(16.);
  uv = vec2(u,clamp(v,0.,1.));
  vec3 photo = texture2D(ocean,uv).rgb;
  vec3 top = mix(vec3(.025,.255,.575),vec3(.018,.155,.37),smoothstep(40.,90.,elevation));
  vec3 base = elevation < 0. ? vec3(.025,.16,.34) : top;
  float blend = smoothstep(38.,46.,elevation) + smoothstep(42.,60.,-elevation);
  return mix(photo,base,blend);
}

// Soft occlusion from nearby lobes of the same cloud. Sample toward the Sun
// in the local tangent frame and compare relief with the rising light ray.
vec2 cloudBlocker(vec2 uv, vec3 dir, float h, float distance) {
  vec2 q = uv + vec2(dir.x,-dir.y)*distance*cloudStep;
  vec4 other = texture2D(clouds,vec2(1.-abs(mod(q.x,2.)-1.),q.y));
  float gap = other.b*76.-(h+dir.z*distance);
  float inside = other.a*smoothstep(-1.-.19*distance,2.+.19*distance,gap);
  return vec2(inside,other.a);
}
vec3 relightCloud(vec3 sky, vec3 ray, vec2 uv, vec3 tint, float diffuse) {
  vec2 q = vec2(uv.x,1.+(uv.y-cloudRange.x)/cloudRange.y);
  vec4 cloud = texture2D(clouds,q);
  if (cloud.a < .002) return sky;
  float horizontal = length(ray.xz);
  vec2 bearing = ray.xz / horizontal;
  // Right reverses on alternate mirrored spans of the panorama.
  float flip = ray.z+1.7320508*ray.x < 0. ? -1. : 1.;
  vec3 local = vec3(flip*dot(sun.xz,vec2(bearing.y,-bearing.x)),
                    sun.y*horizontal-ray.y*dot(sun.xz,bearing), -dot(sun,ray));
  vec2 n = 2.*cloud.rg-1.;
  vec3 normal = vec3(n,sqrt(max(0.,1.-dot(n,n))));
  float h = cloud.b*76.;
  vec2 shadow = .36*cloudBlocker(q,local,h,5.) + .31*cloudBlocker(q,local,h,15.)
              + .22*cloudBlocker(q,local,h,34.) + .11*cloudBlocker(q,local,h,65.);
  float incidence = smoothstep(-.32,1.,dot(normal,local));
  float side = smoothstep(-.22,.78,dot(n,local.xy));
  float rim = (1.-shadow.y)*(.4+.6*side)*max(0.,-local.z);
  float lit = (1.-.82*shadow.x)*(.73*incidence+.66*side)+1.4*rim;
  // Sky fill keeps shaded bases cool. Transmitted light outlines backlit edges.
  vec3 fill = diffuse*vec3(1.26,2.54,4.82)*(.86+.31*n.y);
  vec3 body = fill+light.x*tint*(.24+10.*lit);
  return mix(sky,body,.88*cloud.a);
}

// Illustrative sky and sea, evaluated in world space even with tracking off.
// The Sun itself is composited AFTER exposure, with its original tangent cone.
vec3 illuminate(vec3 ray, vec3 albedo, vec2 uv) {
  float beam = light.x, horizontal = light.y, warm = light.z;
  float diffuse = .45*beam + .55*horizontal;
  vec3 tint = vec3(1., .96-.39*warm, .84-.64*warm);
  vec3 radiance;
  if (ray.y >= 0.) {
    float separation = max(0., 1.-dot(ray,sun));
    float facing = exp(-4.*separation);
    float horizon = exp(-6.*ray.y);
    float low = warm*(.35+.65*facing)*horizon;
    // Broad gradients give the sunward sky a warmer tone without adding a limb or bloom.
    vec3 sky = albedo*albedo*vec3(1.+low, 1.-.14*low, 1.-.76*low);
    radiance = sky*diffuse*(4.2+3.*facing);
    radiance += diffuse*vec3(.014,.38,1.05)*(1.-horizon);
    radiance += beam*vec3(.47,.92,1.4)*(.22*facing+.84*exp(-16.*separation));
    radiance += beam*tint*facing*(1.+6.*warm)*horizon;
    if(scenic && ray.y < .56) radiance = relightCloud(radiance,ray,uv,tint,diffuse);
  } else {
    // A facet reflecting sunlight into this view has normal parallel to
    // sun - ray. Horizontal facets peak at the exact mirror elevation.
    vec3 n = sun - ray;
    float lateral = sun.x*ray.z-sun.z*ray.x;
    float slope2 = (dot(n.xz,n.xz)+1.4*lateral*lateral)/(n.y*n.y);
    float specular = exp(-24.*slope2);
    float glitter = .32;
    if (scenic) {
      // Derive bright wave crests from the panorama so they stay fixed as the camera turns.
      vec2 dy = vec2(0.,2.*texel.y);
      float local = .5*(texture2D(ocean,uv-dy).g+texture2D(ocean,uv+dy).g);
      float crest = smoothstep(.004,.19,albedo.g-local);
      vec2 waves = 1.-abs(mod(uv*vec2(5.,40.),2.)-1.);
      float ripple = texture2D(ocean,vec2(waves.x,.79+waves.y*.20)).g;
      float glint = smoothstep(.20,.68,ripple);
      float detail = 1.-smoothstep(.52,.86,-ray.y);
      glitter = mix(.32, .046 + 2.7*crest*crest*(.07+2.8*glint*glint), detail);
    }
    radiance = albedo*albedo*(4.1*diffuse);
    radiance += beam * tint * specular * (13.*glitter);
  }
  // Fixed tone curve and display gamma. No exposure adjustment by time or location.
  return sqrt(radiance/(.7+radiance));
}
// Integrate chords over the part of the pixel covered by the projected
// ellipse. Even a wholly subpixel disk contributes its area, with no size floor.
float coverage(vec2 p) {
  vec2 d = p - disk.xy;
  float a = disk.z, b = disk.w;
  if (a <= 0. || max(abs(d.x),abs(d.y)) > a+.71) return 0.;
  if (length(d) + .71 < b) return 1.;
  float xx = a*a*axis.x*axis.x + b*b*axis.y*axis.y;
  float halfWidth = sqrt(xx);
  float slope = (a*a-b*b)*axis.x*axis.y/xx;
  float halfHeight = a*b/halfWidth;
  float left = max(d.x-.5, -halfWidth);
  float stepX = (min(d.x+.5, halfWidth) - left)/16.;
  if (stepX <= 0.) return 0.;
  float area = 0.;
  for (int i=0; i<16; ++i) {
    float x = left + (float(i)+.5)*stepX;
    float h = halfHeight * sqrt(max(0.,1.-x*x/xx));
    float yc = slope*x;
    area += max(0., min(yc+h,d.y+.5)-max(yc-h,d.y-.5));
  }
  return clamp(area*stepX,0.,1.);
}
void main() {
  vec2 p = gl_FragCoord.xy - viewport*.5;
  vec3 ray = normalize(camera * vec3(p,focal));
  vec2 uv;
  vec3 color = environment(ray,uv);
  if (light.x > 0.) color = illuminate(ray,color,uv);
  gl_FragColor = vec4(mix(color,vec3(1.,1.,.94),coverage(p)),1.);
}`;

function makeWebGL(gl, texture) {
  const program = gl.createProgram();
  for (const [type,code] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const vertex = gl.getAttribLocation(program,'vertex');
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(vertex);
  gl.vertexAttribPointer(vertex,2,gl.FLOAT,false,0,0);
  const uniform = {};
  for (const name of ['camera','viewport','disk','axis','focal','scenic','sun','light','texel']) uniform[name] = gl.getUniformLocation(program,name);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for (const wrapMode of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,wrapMode,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  // WebGL 1 implementations may have a 2048 pixel limit.
  let source = texture;
  const limit = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  if (texture.naturalWidth > limit) {
    source = document.createElement('canvas');
    source.width = limit; source.height = Math.round(limit / 3);
    source.getContext('2d').drawImage(texture,0,0,source.width,source.height);
  }
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
  gl.uniform2f(uniform.texel,1/(source.naturalWidth||source.width),1/(source.naturalHeight||source.height));
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,CLOUD_W,CLOUD_H,0,gl.RGBA,gl.UNSIGNED_BYTE,cloudField(texture));
  gl.uniform1i(gl.getUniformLocation(program,'clouds'),1);
  gl.uniform2f(gl.getUniformLocation(program,'cloudStep'),1/CLOUD_W,1/CLOUD_H);
  gl.uniform2f(gl.getUniformLocation(program,'cloudRange'),CLOUD_BOTTOM,CLOUD_SPAN);
  gl.activeTexture(gl.TEXTURE0);
  return (w,h,frame,ellipse,scenic,light,f) => {
    gl.viewport(0,0,w,h);
    gl.uniform2f(uniform.viewport,w,h);
    gl.uniform1f(uniform.focal,f);
    gl.uniform1i(uniform.scenic,scenic);
    if (light) {
      gl.uniform3fv(uniform.sun,light.direction);
      gl.uniform3f(uniform.light,light.beam,light.ground,light.warmth);
    } else gl.uniform3f(uniform.light,0,0,0);
    gl.uniformMatrix3fv(uniform.camera,false,[...frame.right,...frame.up,...frame.forward]);
    if (ellipse) {
      const {cx,cy,major,minor,angle} = ellipse;
      gl.uniform4f(uniform.disk,cx,cy,major,minor);
      gl.uniform2f(uniform.axis,Math.cos(angle),Math.sin(angle));
    } else gl.uniform4f(uniform.disk,0,0,0,0);
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}

// Counterpart of the WebGL light pass for the software renderer. Light is
// evaluated on the sampled background, before drawing the full-resolution disk.
function smooth(a, b, x) {
  const t=clamp((x-a)/(b-a),0,1);
  return t*t*(3-2*t);
}
const displayLevel = x => 255*Math.sqrt(x/(.7+x));
function shadePixel(p,id,light,x,y,z,glitter,field,u,v) {
  const {direction:s,beam,ground,warmth:w}=light;
  const diffuse=.45*beam+.55*ground;
  const r=p[id]/255,g=p[id+1]/255,b=p[id+2]/255;
  let red, green, blue, direct;
  if(y>=0) {
    const separation=Math.max(0,1-(x*s[0]+y*s[1]+z*s[2]));
    const facing=Math.exp(-4*separation), horizon=Math.exp(-6*y);
    const low=w*(.35+.65*facing)*horizon;
    const sky=diffuse*(4.2+3*facing), upper=diffuse*(1-horizon);
    const sunward=beam*(.22*facing+.84*Math.exp(-16*separation));
    red=r*r*(1+low)*sky+.014*upper+.47*sunward;
    green=g*g*(1-.14*low)*sky+.38*upper+.92*sunward;
    blue=b*b*(1-.76*low)*sky+1.05*upper+1.4*sunward;
    direct=beam*facing*(1+6*w)*horizon;
    if(field && y<.56) {
      const cv=1+(v-CLOUD_BOTTOM)/CLOUD_SPAN;
      const i=cloudIndex(u,cv), amount=.88*field[i+3]/255;
      if(amount>0) {
        const lit=cloudIllumination(field,i,u,cv,x,y,z,s);
        const fill=diffuse*(.86+.31*(field[i+1]/127.5-1));
        red+=amount*(1.26*fill-red);
        green+=amount*(2.54*fill-green);
        blue+=amount*(4.82*fill-blue);
        direct+=amount*(beam*(.24+10*lit)-direct);
      }
    }
  } else {
    const lateral=s[0]*z-s[2]*x;
    const slope2=((s[0]-x)**2+(s[2]-z)**2+1.4*lateral*lateral)/(s[1]-y)**2;
    const water=4.1*diffuse;
    red=r*r*water;green=g*g*water;blue=b*b*water;
    direct=beam*Math.exp(-24*slope2)*13*glitter;
  }
  p[id]=displayLevel(red+direct);
  p[id+1]=displayLevel(green+direct*(.96-.39*w));
  p[id+2]=displayLevel(blue+direct*(.84-.64*w));
}

// Raster fallback for browsers with disabled WebGL. Use the same per-ray
// environment, caching it between camera movements. Keep the disk at native resolution.
function makeCanvasScene(canvas,texture) {
  const ctx = canvas.getContext('2d');
  const tex = document.createElement('canvas');
  tex.width=texture.naturalWidth; tex.height=texture.naturalHeight;
  const tc=tex.getContext('2d');
  tc.drawImage(texture,0,0);
  const pixels = tc.getImageData(0,0,tex.width,tex.height).data;
  const field=cloudField(texture);
  const bg = document.createElement('canvas'), c = bg.getContext('2d');
  let key;
  return (w,h,frame,ellipse,scenic,light,focal) => {
    const next=[w,h,focal,...frame.right,...frame.forward,scenic,light?.direction,light?.beam].join(',');
    if (next !== key) {
      key=next;
      const scale = Math.min(1,Math.sqrt((light?160000:210000)/(w*h)));
      const W=bg.width=Math.round(w*scale), H=bg.height=Math.round(h*scale);
      const image=c.createImageData(W,H), p=image.data, f=focal*H/h;
      const {forward:F, right:R, up:U}=frame;
      for(let j=0;j<H;j++) for(let i=0;i<W;i++){
        const x=(i+.5-W/2)*(w/W)*(H/h),y=H/2-j-.5;
        const length=Math.sqrt(f*f+x*x+y*y);
        const east=F[0]*f+x*R[0]+y*U[0],north=F[2]*f+x*R[2]+y*U[2];
        const up=clamp((F[1]*f+x*R[1]+y*U[1])/length,-1,1);
        const el=Math.asin(up)/RAD;
        const az=Math.atan2(east,north);
        const u=1-Math.abs(wrap(.5+az/Math.PI-1/3,2)-1);
        const v=.7652-Math.max(0,el)/60+.2348*Math.log1p(Math.max(0,-el)/4)/Math.log(16);
        const s=4*(Math.round((tex.width-1)*u)+Math.round((tex.height-1)*clamp(v,0,1))*tex.width);
        const id=4*(j*W+i), fade=scenic?clamp(Math.min((46-el)/8,(el+60)/18),0,1):0;
        const hue = scenic?0:Math.exp(-Math.abs(el)/16);
        p[id]=pixels[s]*fade+(1-fade)*(6+168*hue);
        p[id+1]=pixels[s+1]*fade+(1-fade)*(el>=0?65+152*hue:41+91*hue);
        p[id+2]=pixels[s+2]*fade+(1-fade)*(el>=0?147+103*hue:87+93*hue);
        p[id+3]=255;
        if(light) {
          let glitter=.32;
          if(scenic && up<0 && up>-.86) {
            const local=(pixels[s+1-8*tex.width]+pixels[s+1+8*tex.width])*.5;
            const crest=smooth(.004,.19,(p[id+1]-local)/255);
            const wu=1-Math.abs(wrap(u*5,2)-1),wv=1-Math.abs(wrap(v*40,2)-1);
            const waveIndex=4*(Math.floor(tex.width*wu)+Math.floor(tex.height*(.79+.2*wv))*tex.width);
            const glint=smooth(.20,.68,pixels[waveIndex+1]/255);
            const detail=1-smooth(.52,.86,-up);
            glitter+=(.046+2.7*crest*crest*(.07+2.8*glint*glint)-glitter)*detail;
          }
          shadePixel(p,id,light,east/length,up,north/length,glitter,scenic?field:null,u,v);
        }
      }
      c.putImageData(image,0,0);
    }
    ctx.drawImage(bg,0,0,w,h);
    if(ellipse){
      const {cx,cy,major,minor,angle}=ellipse;
      ctx.fillStyle='#ffffef';ctx.beginPath();
      ctx.ellipse(w/2+cx,h/2-cy,major,minor,-angle,0,Math.PI*2);ctx.fill();
    }
  };
}

function skyRenderer(canvas,texture,refresh) {
  const gl = canvas.getContext('webgl',{antialias:false,alpha:false,depth:false,stencil:false});
  let render;
  if (gl) {
    try {
      render=makeWebGL(gl,texture);
      canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
      canvas.addEventListener('webglcontextrestored',()=>{render=makeWebGL(gl,texture);refresh();});
    } catch (error) {
      console.warn('Using software renderer',error);
      const copy = canvas.cloneNode();
      canvas.replaceWith(copy);
      canvas = copy;
    }
  }
  if (!render) render=makeCanvasScene(canvas,texture);
  return (camera,data,model,light) => {
    const {width:w,height:h,scale} = sizeCanvas(canvas);
    const frame = cameraFrame(camera);
    const optics=cameraOptics(camera,w,h);
    const ellipse = silhouette(frame,data,model,optics.f,optics.w,optics.h);
    render(w,h,frame,ellipse,camera.scenic,light,optics.f);
    updateOptics(optics);
    drawHUD(camera,data,ellipse,scale,optics);
  };
}

// Draw matte outside the actual sensor, even with guide marks turned off.
function drawMask(c,w,h,fw,fh) {
  const dx=(w-fw)/2, dy=(h-fh)/2;
  c.fillStyle='#091728';
  if(dx>.01){c.fillRect(0,0,dx,h);c.fillRect(w-dx,0,dx,h)}
  if(dy>.01){c.fillRect(0,0,w,dy);c.fillRect(0,h-dy,w,dy)}
}
const tickInterval=minimum=>[.01,.02,.05,.1,.2,.5,1,2,5,10,15,30,45,90].find(n=>n>=minimum)||90;
function drawHUD(camera,data,ellipse,ratio,optics) {
  const {c,w,h}=surface('hud');
  const small=w<570, f=optics.f/ratio, fw=optics.w/ratio, fh=optics.h/ratio;
  if(camera.profile!=='viewer')drawMask(c,w,h,fw,fh);
  const visible=ellipse && Math.abs(ellipse.cx)<optics.w/2 && Math.abs(ellipse.cy)<optics.h/2;
  $('find').hidden=!!visible || camera.tracking;
  const inset=$('lens');
  inset.hidden=!camera.inset;
  if (visible && !inset.hidden) {
    const radius=ellipse.major/ratio;
    const overlaps = (x,y) => Math.hypot(Math.max(0,x-inset.offsetWidth-20),
      Math.max(0,h-inset.offsetHeight-20-y)) <= radius;
    const hit=overlaps(w/2+ellipse.cx/ratio,h/2-ellipse.cy/ratio);
    inset.style.visibility=hit?'hidden':'';
  } else inset.style.visibility='';
  if(!camera.guides) return;
  c.fillStyle=c.strokeStyle='white';
  c.textAlign='center'; c.textBaseline='middle';
  c.shadowColor='rgba(3,28,65,.68)';c.shadowBlur=3;c.shadowOffsetY=1;
  const radius=visible?ellipse.major/ratio:0;
  const cx=visible?w/2+ellipse.cx/ratio:w/2,cy=visible?h/2-ellipse.cy/ratio:h/2;
  const framed=camera.profile!=='viewer';
  const crowded=visible && (cy-radius<(framed?50:94) || cy+radius>h-88 ||
    Math.max(cx,w-cx)<radius+122);
  const clipped=visible && (Math.abs(ellipse.cx)+Math.hypot(ellipse.major*Math.cos(ellipse.angle),ellipse.minor*Math.sin(ellipse.angle))>optics.w/2 ||
                            Math.abs(ellipse.cy)+Math.hypot(ellipse.major*Math.sin(ellipse.angle),ellipse.minor*Math.cos(ellipse.angle))>optics.h/2);
  if(visible && radius<Math.min(fw,fh)*.32) {
    const x=w/2+ellipse.cx/ratio,y=h/2-ellipse.cy/ratio;
    c.save();
    c.translate(x,y);
    const gap=Math.max(8,ellipse.major/ratio+5);
    c.lineWidth=1.4;
    for(let i=0;i<4;i++) {
      c.beginPath();c.moveTo(gap,0);c.lineTo(gap+10,0);c.stroke();
      c.lineWidth=1.1;c.beginPath();c.arc(0,0,gap+6,.31,1.26);c.stroke();
      c.rotate(Math.PI/2);
    }
    if(!crowded && !clipped) {
      const sign=x>w-118-gap?-1:1;
      const dx=sign*(gap+19),dy=-(gap+19);
      c.beginPath();c.moveTo(sign*(gap+9)*.71,-(gap+9)*.71);
      c.lineTo(dx,dy);c.lineTo(dx+sign*14,dy);c.stroke();
      c.textAlign=sign===1?'left':'right';
      c.font='600 '+(small?13:15)+'px Inter, sans-serif';
      c.fillText(formatAngle(data.angle),dx+sign*20,dy-.6);
    }
    c.restore();
  }
  if(visible && (crowded || clipped || radius>=Math.min(fw,fh)*.32)) {
    c.save();
    const text=formatAngle(data.angle)+(clipped?' · Cropped':'');
    c.font='600 13px Inter,sans-serif';
    const boxWidth=c.measureText(text).width+18;
    const x=small?12:18,y=(framed?10:small?53:61)+(camera.lighting?22:0);
    c.fillStyle='#132844df';
    c.beginPath();c.roundRect(x,y,boxWidth,25,6);c.fill();
    c.fillStyle='white';c.fillText(text,x+boxWidth/2,y+13);
    c.restore();
  }
  // Elevation scale for the central meridian. Hide it when the camera is rolled.
  if(Math.abs(camera.roll)<.01 && w>425) {
    const edge=w-15;
    c.textAlign='right'; c.font='500 11px Inter, sans-serif';
    const interval=tickInterval(optics.vertical/7),minor=interval/5;
    const start=Math.floor((camera.pitch-optics.vertical/2)/minor);
    const end=Math.ceil((camera.pitch+optics.vertical/2)/minor);
    for(let i=start;i<=end;i++) {
      const step=Number((i*minor).toFixed(4));
      if(Math.abs(step)>90||Math.abs(step-camera.pitch)>optics.vertical/2)continue;
      const yy=h/2-f*Math.tan((step-camera.pitch)*RAD);
      if(yy<71 || yy>h-56)continue;
      const major=i%5===0;
      c.globalAlpha=major?.97:.56;
      c.beginPath();c.moveTo(edge,yy);c.lineTo(edge-(major?13:6),yy);c.stroke();
      if(major)c.fillText(step+'°',edge-19,yy);
    }
    c.globalAlpha=1;
  }
  const left=inset.hidden || inset.style.visibility==='hidden' ? 12 : inset.offsetWidth+35;
  const original=camera.profile==='viewer'&&camera.lens===1;
  const mid=w/2,s=original?(small?2.45:3.6):Math.max(2.5,f*RAD*Math.cos(camera.pitch*RAD));
  const bottom=h-17;
  if(visible && cy+radius>h-52)return;
  if(camera.lighting && (!visible || (ellipse.cy-ellipse.major)/ratio > 70-h/2)) {
    c.save();
    const shade=c.createLinearGradient(0,h-70,0,h);
    shade.addColorStop(0,'rgba(2,18,41,0)');
    shade.addColorStop(.25,'rgba(2,18,41,.04)');
    shade.addColorStop(.65,'rgba(2,18,41,.27)');
    shade.addColorStop(1,'rgba(2,18,41,.32)');
    c.shadowBlur=0;c.fillStyle=shade;c.fillRect(0,h-70,w,70);
    c.restore();
  }
  c.textAlign='center';c.font='510 11px Inter,sans-serif';
  const labelStep=original?15:tickInterval(54/s);
  const pitchStep=labelStep/6, span=Math.min(56,w*.48/s,230/s);
  for(let i=-48;i<=48;i++) {
    const tickIndex=Math.round(camera.yaw/pitchStep)+i;
    const tick=tickIndex*pitchStep, delta=tick-camera.yaw;
    const x=mid+delta*s;
    if(x<left||x>w-68||Math.abs(delta)>span)continue;
    const label=tickIndex%6===0;
    c.globalAlpha=clamp((span-Math.abs(delta))*s/38,0,1);
    if(label && x>left+10 && x<w-77) {
      const bearing=wrap(Number(tick.toFixed(2)),360);
      const card=bearing%45===0;
      c.font=(card?'700 12':'500 11')+'px Inter, sans-serif';
      c.fillText(card?compass(bearing):Number(bearing.toFixed(2))+'°',x,bottom-23);
    }
    c.globalAlpha*=label?.98:.64;
    c.fillRect(x-.55,bottom-(label?12:6),label?1.4:1,label?12:6);
  }
  c.globalAlpha=1;
  c.fillStyle='#ffca4a'; c.beginPath();c.moveTo(mid,bottom-8);
  c.lineTo(mid-4.4,bottom+1);c.lineTo(mid+4.4,bottom+1);c.fill();
}
