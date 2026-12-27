uniform bool clouds,ocean,wake;
uniform float upper;
uniform float tracks[3],beams[3],lengths[3],pitchPx;
uniform int quality;
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fb(vec2 p){
  float sum=0.,scale=.52;
  for(int i=0;i<6;i++){
    sum+=scale*noise(p);
    p=mat2(1.68,-1.31,1.31,1.68)*p+5.32;
    scale*=.5;
  }
  return sum;
}
vec3 sky(vec3 r){
  float u=max(0.,r.y-edge),sp=max(0.,dot(sun,r));
  vec3 base=mix(mist(r),vec3(.29,.58,.82),1.-exp(-u*13.));
  base=mix(base,vec3(.125,.325,.57),smoothstep(.12,1.35,u));
  if(clouds){
    vec2 p=r.xz/(.043+u)*1.85;
    p.y+=time*.0009;
    float cloud=fb(p);
    float density=smoothstep(.46,.75,cloud)*smoothstep(0.,.045,u);
    vec3 light=mix(vec3(1.,.973,.932),vec3(.69,.78,.84),smoothstep(.58,.94,cloud));
    base=mix(base,light,.68*density);
    base+=.068*smoothstep(.34,.7,fb(p*vec2(.39,1.31)+4.));
  }
  return base+vec3(1.,.86,.65)*(.35*pow(sp,32.)+.8*pow(sp,850.)+smoothstep(.99998,.999991,sp));
}
void main(){
  vec3 r=viewRay();
  float a=abs(r.y)<.04?r.y*(1.+r.y*r.y*(.16666667+.075*r.y*r.y)):asin(clamp(r.y,-1.,1.));
  // In a duct, compare both limiting Snell invariants. Long returning
  // rays are blended into airlight, never assigned a finite tangent.
  if(upper>0.&&a>edge){
    if(abs(a)<min(upper,-edge)){gl_FragColor=vec4(mist(r)*.88,1.);return;}
    if(a>=0.&&a<upper){gl_FragColor=vec4(mix(mist(r)*.88,mist(r),smoothstep(0.,upper,a)),1.);return;}
  }
  float depression=edge-a;
  vec2 dir=normalize(r.xz);
  if(depression<0.){
    gl_FragColor=vec4(sky(r),1.);
    return;
  }
  // Cosmetic slopes on the mean surface. Filter horizontal and vertical
  // frequencies separately as the grazing footprint grows.
  float down=max(1.e-6,-a);
  float z=2.*H/(down+sqrt(max(down*down-edge*edge,1.e-11)));
  vec2 p=z*dir;
  vec2 slope=vec2(0.);
  float swell=0.,crest=0.;
  float xx=z*pitchPx,yy=xx/max(.003,down);
  if(ocean){
    vec2 k=vec2(.46,.89);
    float f=.18,weight=.055;
    for(int j=0;j<14;j++){
      if(quality==0&&j==8)break;
      float band=1.-smoothstep(1.1,5.,f*(xx+.08*yy*abs(dot(k,dir))));
      float phase=dot(k,p)*f+float(j)*51.4-time*sqrt(9.81*f);
      float wave=sin(phase+swell*.43);
      slope+=k*cos(phase+swell*.43)*weight*(1.+.52*wave)*band;
      swell+=wave*band*.41;
      k=mat2(-.719,.695,-.695,-.719)*k;
      f*=1.52;weight*=.92;
    }
    // Unresolved facets approach a directional distribution near the horizon.
    float az=atan(dir.y,dir.x);
    vec2 projected=vec2(az*1340.,depression*4920.);
    float ripple=noise(projected+vec2(time*.55,0.))-.5;
    slope.y+=ripple*.075;
    slope.x+=(noise(projected*2.3-time*.4)-.5)*.08;
    slope*=wind/7.;
    crest=smoothstep(.83,1.64,swell)*smoothstep(.3,.87,noise(p*.58))*.68*wind/9.;
  }
  vec3 n=normalize(vec3(slope.x,1.,slope.y)),refl=reflect(r,n);
  float fr=.025+.975*pow(1.-clamp(dot(-r,n),0.,1.),5.);
  vec3 deep=mix(vec3(.016,.129,.18),vec3(.025,.34,.41),.45+.35*swell);
  vec3 surface=mix(deep,vec3(.37,.56,.67),fr*(.68+.23*refl.y));
  if(ocean){
    vec2 film=vec2(atan(dir.y,dir.x)*650.,depression*2500.);
    float ridges=fb(film+time*vec2(.43,-.3));
    surface*=.56+.74*ridges;
    surface+=vec3(.032,.056,.067)*smoothstep(.4,.7,ridges);
  }
  surface+=vec3(1.,.91,.77)*min(2.,pow(max(0.,dot(refl,sun)),480.)*1.9);
  surface*=.88+.085*swell;
  if(ocean)for(int i=0;i<3;i++){
    vec2 ax=vec2(sin(tracks[i]),cos(tracks[i]));
    float along=d-dot(p,ax)-lengths[i]*.5;
    float offset=abs(dot(p,vec2(ax.y,-ax.x)));
    float b=beams[i];
    float core=1.-smoothstep(.08,.42,offset/(b+max(along,0.)*.08));
    float wing=exp(-abs(offset-b*.43-along*.28)*5./b);
    float foam=clamp(core*.62+wing*.76,0.,1.)*exp(-abs(along)*.006)*smoothstep(-26.,16.,along);
    if(wake){
      surface*=1.-.54*(1.-smoothstep(.36,.58,offset/b))*exp(-abs(along)*.005);
      if(foam>.001)crest+=foam*(.62+.74*noise(p*.13-time*.32)+swell*.15);
    }
  }
  surface=mix(surface,vec3(.89,.95,.98),clamp(crest,0.,.96));
  surface=mix(mist(r),surface,exp(-fog*z*.000046));
  gl_FragColor=vec4(surface,1.);
}
