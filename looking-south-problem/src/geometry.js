const TAU=Math.PI*2, D=Math.PI/180, PI=Math.PI, {cos,sin,sqrt,abs,atan2,max,min,hypot}=Math;
const clamp=(x,l,h)=>max(l,min(h,x)), dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], scale=(a,t)=>a.map(x=>x*t), add=(a,b,t=1)=>a.map((x,i)=>x+t*b[i]);
const cities=[
 {name:'Cape Town',abbr:'CPT',place:'South Africa',lat:-33.92584,lon:18.42322},
 {name:'Ushuaia',abbr:'USH',place:'Argentina',lat:-54.81084,lon:-68.31591},
 {name:'Sydney',abbr:'SYD',place:'Australia',lat:-33.86785,lon:151.20732}
];
const RA=(21+8/60+46.864/3600)*15*D, DEC=-(88+57/60+23.398/3600)*D;
const gold='#FFDA45',ice='#67F4E3',paper='#F2F7FC',navy='#08121f';
const state={k:0,spin:3*D,view:0,tilt:0,rate:6,play:true,lock:true,grid:true,labels:true,zoom:1,focus:-1,pose:'auto',showBoth:false};
function orientation(s){
 const k=s.k,a=sin(PI*min(.5,k)),b=cos(PI*k/2)**2;
 const auto=(52-98*(k*k*(3-2*k)))*D;
 const B=clamp(s.pose==='auto'?auto:s.tilt,-PI*.5,PI*.5);
 return {k,a,b,cb:cos(B),sb:sin(B),B,height:k?(1-b)/a:0,lon:s.spin-s.view,
 star:[cos(DEC)*sin(RA-s.view),sin(DEC),cos(DEC)*cos(RA-s.view)]};
}
function site(c,o,i){
 const t=(90-c.lat)*D,l=c.lon*D+o.lon,x=sin(l),z=cos(l),w=o.k*t,
 rho=o.k?sin(w)/o.a:t/PI, pos=[rho*x,o.k?(cos(w)-o.b)/o.a:0,rho*z],
 U=[sin(w)*x,cos(w),sin(w)*z],S=[cos(w)*x,-sin(w),cos(w)*z],E=[z,0,-x],
 up=[sin(t)*x,cos(t),sin(t)*z],south=[cos(t)*x,-sin(t),cos(t)*z],
 u=dot(up,o.star),v=dot(south,o.star),e=dot(E,o.star),
 carry=add(add(scale(U,u),S,v),E,e),
 alt=Math.asin(clamp(dot(o.star,U),-1,1))/D,az=(atan2(e,-dot(o.star,S))/D+360)%360,
 obsAlt=Math.asin(u)/D,obsAz=(atan2(e,-v)/D+360)%360;
 return {i,c,pos,U,S,E,carry,alt,az,obsAlt,obsAz};
}
function projection(o,p){return [p[0],o.sb*p[2]-o.cb*p[1],o.sb*p[1]+o.cb*p[2]]}
function sceneGeometry(w,h,s){
 const o=orientation(s), small=w<530;
 const size=min(w*(small?.399:.397),h*(.45-.09*s.k))*s.zoom;
 const X=w*.5,Y=h*(.485-.076*s.k);
 function proj(p){let [x,y,t]=projection(o,p);return [X+size*x,Y+size*y,t]}
 const sites=cities.map((c,i)=>site(c,o,i));
 return {o,size,X,Y,sites,w,h,proj,small}
}
