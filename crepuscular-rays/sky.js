const skySource=common+`
uniform vec3 eye;
uniform vec3 forward;
uniform vec3 rightAxis;
uniform vec3 upAxis;
uniform vec2 size;
uniform float lens;
uniform float detail;
uniform float seed;
uniform float time;
const vec3 gold=vec3(1.,.62,.295);
const vec3 peach=vec3(1.,.49,.235);
const vec3 blue=vec3(.17,.38,.65);
const vec3 dusk=vec3(.34,.455,.65);
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
vec4 sampleCloud(vec3 p){
  vec3 v=(p-origin)/span;
  if(min(v.x,min(v.y,v.z))<0.||max(v.y,v.z)>1.)return vec4(0,1,1,1);
  return texture(field,v);
}
float hazeLight(vec3 p){
  vec2 v=vec2(p.y+2.,p.z+24.)/vec2(14.,48.);
  if(p.x< -20.||min(v.x,v.y)<0.||max(v.x,v.y)>1.)return 1.;
  return texture(field,vec3((p.x+20.)/40.,v)).g;
}
float lineNoise(vec2 q){return texture(noiseMap,vec3(q,21.5)/64.).r;}
// A low, inland horizon. The photograph has no identified ground viewpoint,
// so these field parcels and shallow ridges are illustrative, not a DEM.
vec2 landscape(vec3 rd,float h,float band){
  vec2 v=normalize(rd.xz);
  vec2 q=v*vec2(4.5,6.3)+vec2(13.4,2.2)*band+eye.xz*.039;
  float hill=lineNoise(q)*.51+lineNoise(q*2.43)*.23+lineNoise(q*6.1)*.12+
    lineNoise(q*16.2)*.063+lineNoise(q*39.)*.032+lineNoise(q*90.)*.017+lineNoise(q*222.)*.008;
  float height=(max(0.,hill-.27)*(.037+.014*band)+.0029*band)*(1.-smoothstep(.22,2.4,h));
  float depth=4.+band*8.8+(hill-.5)*1.3;
  return vec2(height-h/depth,depth);
}
float treeLine(vec2 p){
  return lineNoise(p*.92)*.47+lineNoise(p*3.)*.27+lineNoise(p*9.)*.16+lineNoise(p*25.)*.10;
}
vec3 earth(vec3 rd,vec3 point,float mu,float h,float groundDist){
  vec2 p=point.xz;
  float day=hazeLight(aligned(point+vec3(0.,.02,0.)));
  float pixel=groundDist/max(.006,-rd.y)/size.y;
  vec2 q=mat2(.94,.342,-.342,.94)*p;
  float lump=treeLine(p);
  float near=1.-smoothstep(.005,.14,pixel);
  float wood=smoothstep(.54,.635,lump+(lineNoise(q*64.)-.5)*near*.087);
  vec2 st=q*vec2(9.,5.)+vec2(.17,.12)*lineNoise(p*3.2)+lineNoise(floor(p*.76))*.4;
  st+=floor(st.y)*vec2(.415,0.);
  float fieldTone=lineNoise(floor(st)+.5);
  vec2 edge=abs(fract(st)-.5);
  float row=smoothstep(.463,.49,max(edge.x,edge.y));
  fieldTone=mix(.54,fieldTone,near);
  float furrows=lineNoise(q*vec2(245.,22.))-.5;
  float tree=texture(noiseMap,vec3(p*208.,2.)/64.).g;
  float grain=mix(.5,tree,.75*near+.25);
  float crown=smoothstep(.3,.69,grain+furrows*.37);
  float border=smoothstep(.58,.76,lineNoise(q*14.)+.23*grain);
  wood=max(wood,near*max(row*.74,border*.92));
  float relief=(treeLine(p+vec2(.037,0.))-lump)*3.;
  float sparkle=smoothstep(.83,.996,grain)*smoothstep(.57,.81,lineNoise(q*43.));
  vec3 leaf=mix(vec3(.017,.033,.046),vec3(.085,.079,.043),crown);
  vec3 fieldColor=mix(vec3(.064,.086,.061),vec3(.303,.192,.071),fieldTone);
  fieldColor*=.73+.45*grain+.21*furrows;
  vec3 land=mix(fieldColor,leaf,wood);
  land*=clamp(.78+relief,.28,1.28)*(.69+.62*lineNoise(q*.37));
  land=land*(vec3(.16,.22,.35)+day*vec3(1.,.66,.36))+vec3(.012,.019,.031);
  land+=vec3(1.,.68,.33)*near*sparkle*(.2+.8*day);
  return mix(land,vec3(.036,.067,.095)*(.42+.61*day+.37*lump),smoothstep(2.,18.,h));
}
vec3 background(vec3 rd,float mu,float h){
  float a=max(rd.y,0.);
  float k=exp(-a*5.6);
  vec3 base=mix(vec3(.023,.079,.207),vec3(.32,.50,.74),exp(-a*3.7));
  vec3 rim=mix(vec3(.89,.395,.297),vec3(1.68,.635,.242),smoothstep(-.45,1.,mu));
  base=mix(base,rim,k);
  float ds=length(rd-sun);
  if(rd.y>.009){
    vec3 q=vec3(rd.xz/max(.014,rd.y)*vec2(.7,1.2),12.)+vec3(eye.xz*.07,0.);
    float cirrus=smoothstep(.535,.77,f(q+f(q*3.)*.5)+.09*n(q*25.));
    base=mix(base,vec3(1.04,.8,.626),.34*cirrus*smoothstep(.02,.24,a));
  }
  base+=vec3(1.,.67,.304)*(.044/(.035+ds*ds)+1.16*exp(-ds*22.));
  base+=vec3(55.,43.,33.)*(1.-smoothstep(.0039,.0054,ds));
  return base*exp(-max(0.,h-4.)*.085);
}
vec3 tonemap(vec3 v){
  v=max(vec3(0.),v);
  vec3 t= (v*(2.51*v+.03))/(v*(2.43*v+.59)+.14);
  return pow(clamp(t,0.,1.),vec3(.49));
}
void main(){
  vec2 pix=gl_FragCoord.xy;
  float jit=fract(hash(pix+seed*2.721)+.124);
  vec2 v=(uv-.5)*2.*vec2(size.x/size.y,1.);
  vec3 rd=normalize(forward*lens+rightAxis*v.x+upAxis*v.y);
  float mu=dot(rd,sun);
  float h=eye.y;
  float high=smoothstep(2.,18.,h);
  float top=smoothstep(10.,34.,h);
  float ds=length(rd-sun);
  float glint=exp(-ds*5.);

  float farPlane=115.+max(0.,h);
  float dist=farPlane;
  bool ground=rd.y<-.0001;
  vec3 bg;
  if(ground)dist=min(dist,-h/rd.y);
  if(ground&&dist<farPlane)bg=mix(earth(rd,eye+rd*dist,mu,h,dist),background(rd,mu,h),smoothstep(farPlane*.65,farPlane,dist)*smoothstep(-.37,-.13,rd.y));
  else bg=background(rd,mu,h);
  if(rd.y<.16&&rd.y>-.85&&h<6.){
    for(int i=2;i>=0;i--){
      float fi=float(i);
      vec2 ridge=landscape(rd,h,fi);
      if(rd.y<ridge.x&&ridge.y<dist){
        vec2 q=(eye.xz+rd.xz*ridge.y)*1.73;
        float rough=lineNoise(q)+lineNoise(q*5.6)*.35;
        bg=vec3(.029,.042,.063)*(.64+.52*rough)+(.041+.032*fi)*vec3(.64,.33,.39)*fi;
        dist=ridge.y;
      }
    }
  }

  vec3 ro=aligned(eye);
  vec3 dir=aligned(rd);
  vec3 inv=1./(dir+vec3(1.e-7));
  vec3 da=(origin-ro)*inv, db=(origin+span-ro)*inv;
  vec3 near3=min(da,db), far3=max(da,db);
  float entry=max(max(near3.x,near3.y),max(0.,near3.z));
  float leave=min(min(far3.x,far3.y),min(dist,far3.z));
  float t=0.;
  if(h>15.&&rd.y<-.00001)t=max(0.,(h-15.)/-rd.y);
  vec3 rgb=vec3(0.);
  float tr=1.;

  float sunScatter=.098/(.095+1.-mu);
  vec3 lit=mix(vec3(1.,.565,.249),vec3(1.,.875,.66),high);
  // A crosswind view can pass through tens of km of foreground haze.
  // Keep the air clearer outside the bank and concentrate the visible
  // scattering near the towers, using the same light paths as the ground view.
  float crosswind=smoothstep(4.,23.,abs(eye.z))*(1.-smoothstep(20.,52.,h));
  float visibility=mix(1.,.23,smoothstep(4.,48.,abs(eye.z)));
  // Combine cloud extinction and illuminated haze in a single front-to-back integral.
  for(int i=0;i<680;i++){
    if(t>=dist||tr<.005)break;
    float y=eye.y+t*rd.y;
    if(y>15.01&&rd.y>=0.)break;
    vec3 q=ro+dir*t;
    bool inField=t>=entry&&t<leave;
    float dt;
    if(inField){
      dt=detail*(.097+.068*smoothstep(0.,15.,t));
      if(y<.61||y>10.7)dt*=3.;
    }else{
      dt=detail*(.345+min(t*.026,1.85));
      if(crosswind>0.&&abs(q.z-1.49)<4.5&&q.x>17.&&q.y<18.)dt=min(dt,.145*detail);
      if(entry>t&&entry<leave)dt=min(dt,entry-t+.0005);
    }
    dt=min(dist-t,dt);
    float offset=dt*jit;
    q+=dir*offset;
    float alt=max(.0,y+rd.y*offset);
    vec4 cl=inField?sampleCloud(q):vec4(0,1,1,1);
    float light=inField?cl.g:hazeLight(q);
    vec3 pos=eye+rd*(t+offset);
    float air=exp(-alt*.324);
    float aerosols=(.092+.058*high)*air;
    float airDepth=(aerosols+.008*exp(-alt/7.))*dt*(1.-smoothstep(10.8,15.,alt));
    float plume=0.;
    if(crosswind>0.){
      airDepth*=mix(1.,visibility,crosswind*smoothstep(.05,.69,alt));
      plume=crosswind*smoothstep(-4.,11.,q.x)*(1.-smoothstep(24.,63.,q.x))
        *exp(-sq((q.z-1.49)*1.9))*smoothstep(.2,1.25,alt)*(1.-smoothstep(7.,10.,alt));
      plume*=.88+.22*n(pos*.46);
      airDepth+=plume*.40*dt;
    }
    float airAlpha=1.-exp(-airDepth);
    float direct=pow(light,1.14);
    vec3 shadow=mix(vec3(.025,.055,.128),vec3(.014,.066,.135),high);
    vec3 rays=mix(vec3(.97,.468,.173),vec3(.10,.158,.19),high);
    vec3 haze=shadow+direct*rays*(.43+sunScatter*1.36)*(.92+.08*mu*mu);
    haze=mix(haze,vec3(.087,.212,.425)*(.66+.42*light),smoothstep(2.6,7.,alt)*.67);
    haze+=plume*direct*vec3(1.62,.97,.54);
    float den=cl.r;
    if(den>.002){
      vec3 detailP=pos*4.;
      float edge=texture(noiseMap,detailP/64.).r*.55+n(detailP*2.26)*.27+n(detailP*5.72)*.18;
      den=sat(den*1.24+(edge-.563)*min(den*5.,1.)*1.38-.029);
    }
    float extinction=den*dt*3.86;
    float cloudAlpha=1.-exp(-extinction);
    if(den>.001){
      float skylight=cl.b;
      vec3 ambient=mix(vec3(.027,.046,.079),vec3(.49,.605,.751),skylight*skylight);
      ambient+=vec3(.083,.053,.031)*(1.-skylight);
      float multiple=cl.a;
      vec3 scatter=lit*(cl.g*(1.45+sunScatter*4.4)+multiple*.63);
      vec3 matter=ambient+scatter*(.87+.24*high);
      rgb+=tr*cloudAlpha*matter;
      tr*=1.-cloudAlpha;
    }
    rgb+=tr*airAlpha*haze;
    tr*=1.-airAlpha;

    t+=dt;
  }
  rgb+=bg*tr;
  // At grazing angles, the long atmospheric path hides the far edge
  // of the terrain. Fade it without obscuring foreground towers.
  float rimFog=smoothstep(3.,14.,h)*(1.-smoothstep(18.,32.,h))*(1.-smoothstep(.01,.17,abs(rd.y+.005*h)));
  vec3 distant=mix(vec3(.66,.342,.25),vec3(.18,.28,.436),smoothstep(7.,20.,h));
  rgb=mix(rgb,distant,rimFog*.63*clamp((dist-42.)/40.,0.,1.)*smoothstep(.005,.21,tr));
  rgb+=mix(vec3(1.,.58,.25),vec3(1.,.85,.62),high)*(.054*glint+.012*exp(-ds*2.))*(1.-top);
  // Film response and slight grain break up color banding in the sunset.
  float exposure=mix(.665,.69,high);
  vec3 c=tonemap(rgb*exposure);
  c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.19);
  c=(c-.5)*1.12+.467;
  frag=vec4(c+(hash(pix.yx+4.)-.5)*.009,1.);
}`;
