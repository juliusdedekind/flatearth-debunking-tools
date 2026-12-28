// Coordinates are in km. Sunlight travels toward +X and down, so h = y + slope*x
// is constant on a light ray. Each horizontal row of the volume is a light path.
const vertexSource = `#version 300 es
out vec2 uv;
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=p;
  gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const common = `#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 uv;
out vec4 frag;
uniform sampler3D noiseMap;
uniform sampler3D field;
uniform float layer;
const float slope=0.12278456;
const vec3 sun=vec3(-0.99254615,0.12186934,0.);
const vec3 span=vec3(40.,14.,48.);
const vec3 origin=vec3(-20.,-2.,-24.);
vec3 aligned(vec3 p){return vec3(p.x,p.y+slope*p.x,p.z);}
float n(vec3 p){return texture(noiseMap,p/64.).r;}
float f(vec3 p){
  return n(p)*.51+n(p*2.08+4.)*.255+n(p*4.25-8.)*.135+n(p*8.75+5.)*.067+n(p*18.2)*.033;
}
float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
`;

const shapeSource = common + `
float body(vec3 q, vec3 radius){
  vec3 v=q/radius;
  return (1.-dot(v,v))*min(radius.x,min(radius.y,radius.z))*.55;
}
void main(){
  vec3 p=vec3(uv,layer)*span+origin;
  p.y-=slope*p.x;
  if(p.y<.68||p.y>10.8){frag=vec4(0);return;}
  // Billows grouped to reproduce the two large towers and the smaller trailing cells.
  vec3 w=texture(noiseMap,p*.30/64.+.15).rgb-.5;
  vec3 q=p+w*vec3(1.65,1.55,1.55);
  float d=body(q-vec3(-7.,4.5,-4.4),vec3(4.15,3.8,3.2));
  d=max(d,body(q-vec3(-5.,6.9,-3.6),vec3(2.5,2.65,2.25)));
  d=max(d,body(q-vec3(-2.5,5.65,-3.9),vec3(2.7,2.3,2.25)));
  d=max(d,body(q-vec3(-.6,5.7,-4.4),vec3(3.25,1.75,2.1)));
  d=max(d,body(q-vec3(1.9,6.65,-4.85),vec3(2.15,1.45,1.35)));
  d=max(d,body(q-vec3(-3.2,2.55,-3.65),vec3(4.9,1.32,2.4)));
  d=max(d,body(q-vec3(-7.2,3.45,.9),vec3(2.55,2.45,1.9)));
  d=max(d,body(q-vec3(-5.2,2.7,2.1),vec3(2.2,1.4,1.28)));
  d=max(d,body(q-vec3(-1.2,4.3,-.85),vec3(2.1,1.8,1.6)));
  d=max(d,body(q-vec3(2.5,5.45,.95),vec3(1.6,1.9,1.5)));
  d=max(d,body(q-vec3(6.2,4.25,1.55),vec3(3.75,3.35,2.85)));
  d=max(d,body(q-vec3(7.45,6.6,1.25),vec3(2.45,2.45,1.85)));
  d=max(d,body(q-vec3(5.6,6.7,2.95),vec3(1.9,1.8,1.55)));
  d=max(d,body(q-vec3(3.65,3.35,2.4),vec3(2.8,1.65,1.75)));
  d=max(d,body(q-vec3(-7.4,2.3,5.65),vec3(2.7,1.3,1.4)));
  d=max(d,body(q-vec3(-3.,1.85,4.05),vec3(1.8,.78,1.05)));
  d=max(d,body(q-vec3(-2.,2.,7.),vec3(2.2,.95,1.3)));
  d=max(d,body(q-vec3(-2.3,2.4,-16.),vec3(.85,1.1,1.)));
  vec3 streak=q-vec3(13.,4.5,5.1);streak.z+=streak.x*.78;
  d=max(d,body(streak,vec3(4.2,.76,1.15))*.65);
  float clump=f(p*.7);
  float ragged=(.49-clump)*3.6+(f(p*2.1-12.)-.51)*2.15;
  float density=smoothstep(-.36,.63,d+ragged);
  // Thin lower fragments between and around the main banks.
  float tufts=f(p*vec3(.26,.85,.25)+13.);
  float bank=smoothstep(.61,.785,tufts+.24*(clump-.5)-.074*abs(p.y-1.9));
  bank*=smoothstep(4.,10.,length(p.xz))*smoothstep(0.,4.,min(20.-abs(p.x),24.-abs(p.z)));
  density=max(density,bank*.62);
  // Passageways between billows. The slow variation along the wind keeps
  // adjacent cells separated while leaving wisps and smaller edges intact.
  float altitude=p.y+.108*p.x+.57*w.y+.61*(f(p*.83+2.)-.5);
  float rift=p.z+.54*(n(p*.79)-.5)+.78*(n(vec3(p.zy*.97,p.x*.13))-.5);
  float edge=rift+1.28+.072*(altitude-3.);
  float breaks=abs(edge)-(.19+.12*cos(altitude*3.));
  breaks=min(breaks,abs(rift+3.1+.67*(altitude-5.)+.34*sin(2.*altitude))-.17);
  breaks=min(breaks,abs(rift-.28-.69*(altitude-5.)+.2*cos(altitude*3.))-.195);
  breaks=min(breaks,abs(altitude-4.5-.22*rift-.22*cos(rift*2.7)-.25*w.x)-.23);
  breaks=min(breaks,abs(altitude-3.05+.24*rift-.23*sin(rift*1.78)-.27*w.y)-.115);
  float rough=f(vec3(p.zy*2.7,p.x*1.1))-.5;
  density*=smoothstep(-.13,.53,breaks+1.4*(clump-.5)+1.54*rough+.135);
  // Irregular small breaks through the lower decks.
  vec3 wind=vec3(p.x*.016,(p.y+p.x*slope)*1.05,p.z*1.54);
  float weather=texture(noiseMap,wind/64.+.34).g+.22*n(wind*1.8)+.13*n(wind*4.);
  density*=smoothstep(.41,.67,weather);
  density*=smoothstep(.75,1.54,p.y);
  frag=vec4(density,0.,0.,1.);
}`;

// Precompute illumination once. The last X slice also holds the exit transmittance
// of each sunlight path. The atmosphere beyond the field samples that same slice.
const lightSource=common+`
void main(){
  vec3 p=vec3(uv,layer);
  float d=texture(field,p).r;
  float depth=0.;
  float stepLen=.092;
  float s=.051;
  for(int i=0;i<44;i++){
    if(s>p.x*40.||depth>6.)break;
    depth+=texture(field,p-vec3(s/40.,0.,0.)).r*stepLen;
    stepLen=min(stepLen*1.085,.66);s+=stepLen;
  }
  float sky=0.;
  if(d>.001){
    for(int i=1;i<=8;i++)sky+=texture(field,p+vec3(0.,float(i)*.027,0.)).r*.38;
  }
  frag=vec4(d,exp(-depth*2.4),exp(-sky*.75),exp(-depth*.52));
}`;
