uniform bool clouds,ocean,wake;
uniform float upper;
uniform float tracks[3],beams[3],lengths[3],pitchPx;
uniform int quality;
// Compute each lattice corner in integer arithmetic. Adjacent cells must
// return exactly the same value even on GPUs that fuse float operations.
float hash(ivec2 p){
  uint h=uint(p.x)*0x9e3779b9u+uint(p.y)*0x85ebca6bu;
  h=(h^(h>>16))*0x7feb352du;
  h=(h^(h>>15))*0x846ca68bu;
  return float(h^(h>>16))*(1./4294967296.);
}
float noise(vec2 p){
  ivec2 i=ivec2(floor(p));
  vec2 f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+ivec2(1,0)),f.x),mix(hash(i+ivec2(0,1)),hash(i+1),f.x),f.y);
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
  vec3 r=viewRay(aim);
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
  // Only shade the background. Approximate a surface footprint for the
  // texture, independently of the water contact used by the ship shader.
  float down=max(1.e-6,-a);
  float incidence=sqrt(max(down*down-edge*edge,1.e-12));
  float z=min(200000.,2.*H/(down+incidence));
  vec2 p=z*dir;
  float across=z*pitchPx,alongPx=across/incidence;
  float breeze=ocean?sqrt(max(0.,wind)/6.):0.;
  vec2 slope=vec2(0.);
  float swell=0.,crest=0.,ridges=0.,facets=0.;
  float nearWeight=smoothstep(.008,.042,incidence);
  if(breeze>0.){
    // Smoothly bend the wave fronts in world space. The two travelling
    // envelopes use different scales and speeds, shared by all cameras.
    float warp=(noise(p*.043-time*vec2(.054,.081))-.5)*2.2*(1.-smoothstep(3.,17.,alongPx));
    float gust=noise(p*.012+time*vec2(.016,-.028))-.5;
    gust*=1.-smoothstep(16.,64.,alongPx);
    vec2 k=vec2(.558,.83);
    float f=.126,weight=.046;
    for(int j=0;j<16;j++){
      if(quality==0&&j==9)break;
      float span=f*(across+alongPx*(.045+abs(dot(k,dir))));
      float band=1.-smoothstep(.75,3.1,span);
      if(band>0.){
        float phase=dot(k,p)*f+float(j)*27.46-time*sqrt(9.80665*f);
        phase+=warp+1.3*swell;
        float wave=sin(phase);
        slope+=k*cos(phase)*weight*(1.+.47*wave)*band;
        swell+=wave*band*weight*5.;
      }
      k=mat2(-.7374,.6755,-.6755,-.7374)*k;
      f*=1.47;
      weight*=.937;
    }
    slope*=breeze*(1.+.55*gust)*mix(.14,1.,nearWeight);
    swell*=mix(.16,1.,nearWeight);

    // Unresolved wavelets. Map direction onto concentric circles, never
    // a wrapped angle. The radial compression gives foreshortened ripples.
    // Filter each octave by its projected width before approaching the mean.
    float radius=78./(1.+8.*depression);
    vec2 q=mat2(.84,.54,-.54,.84)*dir*radius;
    float footprint=radius*pitchPx*8./(1.+8.*depression);
    float amp=.24;
    float detail=0.;
    for(int j=0;j<11;j++){
      if(footprint>1.35||(quality==0&&j==6))break;
      float n=noise(q+time*vec2(.21,-.33)+detail*.49)-.5;
      detail=n*(1.-smoothstep(.42,1.35,footprint));
      ridges+=amp*detail;
      facets+=smoothstep(.10,.45,footprint)*detail;
      q=mat2(1.73,-1.38,1.38,1.73)*q+vec2(13.,29.);
      footprint*=2.213;
      amp=j<2?amp*1.5:amp*.96;
    }
    ridges*=breeze*mix(.86,.45,nearWeight);
    facets*=breeze;
    float lace=mix(noise(p*.68-time*.82),.5,smoothstep(.25,1.2,alongPx));
    crest=smoothstep(.53,.96,swell+.27*gust)*smoothstep(.25,.76,lace)*.53*breeze;
  }
  vec3 n=normalize(vec3(slope.x,1.,slope.y)),refl=reflect(r,n);
  float fr=.022+.978*pow(1.-clamp(dot(-r,n),0.,1.),5.);
  float face=smoothstep(-.072,.126,-dot(slope,dir)+.2*ridges+.09*facets);
  vec3 deep=mix(vec3(.018,.109,.159),vec3(.048,.33,.38),clamp(.42+.42*swell,0.,1.));
  // Broad sky reflection, a low sun track and sharper resolved glints.
  vec3 skyLight=mix(mist(refl),vec3(.23,.51,.75),1.-exp(-max(0.,refl.y)*7.));
  vec3 surface=mix(deep,skyLight,fr*(.19+.39*face));
  surface*=.87+.15*swell+.24*ridges;
  float glint=pow(clamp(dot(refl,sun),0.,1.),370.);
  float track=pow(max(0.,dot(dir,normalize(sun.xz))),70.);
  surface+=vec3(.28,.34,.36)*(.46+.54*track)*smoothstep(.29,.69,facets+.42*ridges);
  surface+=vec3(1.,.91,.77)*(1.45*glint+track*breeze*(.08+.64*smoothstep(.15,.52,ridges)));
  if(ocean&&wake)for(int i=0;i<3;i++){
    vec2 ax=vec2(sin(tracks[i]),cos(tracks[i]));
    float along=d-dot(p,ax)-lengths[i]*.5;
    float offset=abs(dot(p,vec2(ax.y,-ax.x)));
    float b=beams[i];
    float core=1.-smoothstep(.08,.42,offset/(b+max(along,0.)*.08));
    float wing=exp(-abs(offset-b*.43-along*.28)*5./b);
    float foam=clamp(core*.62+wing*.76,0.,1.)*exp(-abs(along)*.006)*smoothstep(-26.,16.,along);
    surface*=1.-.54*(1.-smoothstep(.36,.58,offset/b))*exp(-abs(along)*.005);
    float breakup=mix(noise(p*.13-time*.32),.5,smoothstep(1.,6.,alongPx));
    crest+=foam*(.62+.74*breakup+swell*.15);
  }
  surface=mix(surface,vec3(.89,.95,.98),clamp(crest,0.,.96));
  surface=mix(mist(r),surface,exp(-fog*z*.000046));
  gl_FragColor=vec4(surface,1.);
}
