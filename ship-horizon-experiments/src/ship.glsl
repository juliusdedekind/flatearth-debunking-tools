uniform BVH tree;
uniform sampler2D paint,lettering;
uniform float deck,kind;
uniform vec3 dimensions;
uniform float course,heading,curve,nearSea;
uniform vec2 relative;
uniform float shade;
uniform sampler2D shadow;
uniform vec2 shadowScale;
vec3 local(vec3 r,float angle){
  float s=sin(angle),c=cos(angle);
  return vec3(c*r.x-s*r.z,r.y,s*r.x+c*r.z);
}
void main(){
  vec3 v=viewRay(relative);
  vec2 dir=normalize(v.xz);
  float radius=length(dimensions.xz)*.5+1.;
  if(dir.y<=0.||abs(dir.x)*d>radius)discard;
  float el=abs(v.y)<.04?v.y*(1.+v.y*v.y*(.16666667+.075*v.y*v.y)):asin(v.y);
  float theta=d*curve,sa=sin(theta),ca=cos(theta);
  float h,a,cutoff=d+500.;
  if(count>0){
    vec4 p=lookup(el);
    if(p.w<0.)discard;
    h=p.y;a=p.z;cutoff=p.w;
  }else{
    a=el+theta;
    float drop=.5*d*theta*(1.-theta*theta/12.);
    // v.y already is sin(el). Re-evaluating small angles with native
    // shader trig can shift a distant target by pixels on software GPUs.
    float level=length(v.xz);
    h=((H+drop)*level+d*(1.-theta*theta/6.)*v.y)/(level*ca-v.y*sa);
    if(el<edge&&d-radius>nearSea)discard;
  }
  float delta=-dir.x*dir.x/(1.+dir.y);
  float along=d*(1.+h*curve)*(1.-theta*theta/6.);
  vec3 pos=vec3(along*dir.x,h+along*sa*delta,along*ca*delta);
  vec3 rd=vec3(cos(a-theta)*dir.x,sin(a)+cos(a-theta)*sa*delta,cos(a)+cos(a-theta)*ca*delta);
  vec3 ori=local(pos,heading);
  rd=local(rd,heading);
  // Rebase in a ship-sized frame before traversal. No 60 km float depth subtraction.
  float originShift=dot(ori,rd)+length(vec2(radius,dimensions.y))+2.;
  vec3 from=ori-rd*originShift;
  uvec4 ids;vec3 n,bary;float side,t;
  if(!bvhIntersectFirstHit(tree,from,rd,ids,n,bary,side,t))discard;
  vec3 point=from+t*rd;
  float at=d+(t-originShift)*cos(a);
  if(point.y<0.||at>cutoff|| (count==0&&el<edge&&at>nearSea))discard;
  vec4 surface=texelFetch1D(paint,ids.x);
  if(point.z<-.499*dimensions.z&&point.y<deck){
    float u=.5+point.x/(dimensions.x*.34),v=(point.y/deck-.715)/.107+.5;
    if(u>0.&&u<1.&&v>0.&&v<1.){
      float mask=textureLod(lettering,vec2(u,(5.-kind+v)/6.),1.).a;
      surface.rgb=mix(surface.rgb,vec3(.88),mask);
    }
    float runoff=fract(sin(floor(point.x*6.)*34.65)*4525.);
    surface.rgb=mix(surface.rgb,vec3(.23,.07,.03),.25*pow(runoff,10.)*smoothstep(.1,.9,point.y/deck));
  }
  vec3 l=local(sun,course+heading),halfV=normalize(l-rd);
  float nl=max(dot(l,n),0.),nv=max(dot(-rd,n),.001);
  if(shade>.5){
    vec2 axis=normalize(l.xz);
    vec3 p=point+vec3(0.,-shadowScale.x,0.);
    vec2 uv=vec2(dot(p.xz,vec2(axis.y,-axis.x)),.923*p.y-.385*dot(p.xz,axis))/shadowScale.y+.5;
    if(texelFetch(shadow,ivec2(uv*768.),0).r>dot(p,l)+shadowScale.y*.0019)nl*=.1;
  }
  // Rough dielectric GGX microfacets and diffuse skylight.
  float k=pow(surface.w+1.,2.)*.125;
  float q=pow(surface.w,4.),nh=max(dot(n,halfV),0.);
  float dist=q/(3.14159*pow(nh*nh*(q-1.)+1.,2.));
  float F=.04+.96*pow(1.-max(dot(halfV,l),0.),5.);
  float spec=F*dist/(4.*mix(nv,1.,k)*mix(nl,1.,k));
  float ao=.68+.32*smoothstep(0.,dimensions.y*.31,point.y);
  vec3 rgb=surface.rgb*vec3(.38,.49,.6)*(.93+.42*n.y)*ao;
  rgb+=vec3(1.24,1.09,.88)*nl*(surface.rgb+spec*1.8);
  // Painted plate seams and vertical streaking near fittings.
  float grain=fract(sin(dot(floor(point.xz*vec2(3.1,1.4)),vec2(17.1,27.3)))*5831.3);
  rgb*=.92+.14*grain;
  rgb*=.945+.055*fract(point.y*.38);
  rgb*=.96+.04*fract(sin(dot(floor(point*vec3(2.,.1,2.)),vec3(23.,76.,117.)))*1245.);
  rgb=pow(rgb/(1.+.24*rgb),vec3(.45455));
  rgb=mix(mist(viewRay(aim)),rgb,exp(-fog*d*.000046));
  gl_FragColor=vec4(rgb,1.);
  gl_FragDepth=clamp(at/70000.,0.,1.);
}
