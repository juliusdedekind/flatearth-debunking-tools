// Radians internally except for named degree quantities. All UTC instants are Unix ms.
const {PI,sin,cos,tan,atan2,asin,acos,sqrt,abs,min,max,hypot}=Math;
const D=PI/180, TAU=2*PI, AS=D/3600, DAY=86400000, SID=86164.0905;
const wrap=(x,m=TAU)=>((x%m)+m)%m, clamp=(x,a,b)=>max(a,min(b,x));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const add=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]];
const scale=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>sqrt(dot(a,a));
function unit(a){const n=norm(a);return n>1e-12?scale(a,1/n):null}
function angle(a,b){return a&&b?atan2(norm(cross(a,b)),dot(a,b))/D:null}
function polar(a,d){return [cos(a)*cos(d),sin(a)*cos(d),sin(d)]}
function rz(v,a){return [cos(a)*v[0]-sin(a)*v[1],sin(a)*v[0]+cos(a)*v[1],v[2]]}
function rx(v,a){return [v[0],cos(a)*v[1]-sin(a)*v[2],sin(a)*v[1]+cos(a)*v[2]]}
const names={11767:"Polaris",104382:"Sigma Octantis",60718:"Acrux",61084:"Gacrux",62434:"Mimosa",59747:"Imai",
  60260:"Ginan",32349:"Sirius",24436:"Rigel",27989:"Betelgeuse",25930:"Mintaka",26311:"Alnilam",
  26727:"Alnitak",30438:"Canopus",71683:"Rigil Kentaurus",91262:"Vega",21421:"Aldebaran",7588:"Achernar",37279:"Procyon"};
const label=id=>names[id]||"HIP "+id;
// [latitude north, longitude east] in degrees. GeoNames cities and ESO La Silla (see README).
const siteGroups={
  Africa:{Cairo:[30.06263,31.24967],"Cape Town":[-33.92584,18.42322],Nairobi:[-1.28333,36.81667]},
  Asia:{Beijing:[39.9075,116.39723],Mumbai:[19.07283,72.88261],Singapore:[1.28967,103.85007],Tokyo:[35.6895,139.69171]},
  Europe:{London:[51.50853,-0.12574],"Reykjavík":[64.13548,-21.89541]},
  "North America":{"Los Angeles":[34.05223,-118.24368],"Mexico City":[19.42847,-99.12766],"New York City":[40.71427,-74.00597]},
  Oceania:{Auckland:[-36.84853,174.76349],Sydney:[-33.86785,151.20732]},
  "South America":{"La Silla":[-29.25,-70-44/60],Quito:[-0.22985,-78.52495],"Rio de Janeiro":[-22.90642,-43.18223],Ushuaia:[-54.81084,-68.31591]},
  "Reference points":{Equator:[0,0],"North Pole":[90,0],"South Pole":[-90,0]}
};
const sites=Object.assign({},...Object.values(siteGroups));
const cities=["Cape Town","Sydney","Ushuaia"];
function decode(bytes){
  if(bytes.byteLength%36) throw Error("Incomplete Hipparcos records");
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength), stars=[];
  for(let i=0;i<bytes.length;i+=36){
    const motion=j=>{const m=data.getInt32(i+j,true);return m===-2147483648?null:m/100};
    const id=data.getUint32(i,true),ra=data.getFloat64(i+4,true),dec=data.getFloat64(i+12,true),
      pmRA=motion(20),pmDE=motion(24),plx=motion(28),v=data.getInt16(i+32,true)/100,color=data.getInt16(i+34,true);
    const r=ra*D,d=dec*D,base=polar(r,d),east=[-sin(r),cos(r),0];
    const pm=scale(add(scale(east,pmRA??0),cross(base,east),pmDE??0),AS/1000);
    stars.push({id,ra,dec,pmRA,pmDE,plx,v,bv:color===-32768?null:color/1000,base,pm,flux:10**(-.4*v)});
  }
  return stars;
}

// Polynomial coefficients and 2000B terms adapted from ERFA 2.0.1 (see bundled license).
const utcDays=ms=>ms/DAY-10957.5, ttDays=ms=>utcDays(ms)+69.184/86400;
const poly=(t,...a)=>a.reduceRight((v,x)=>v*t+x,0)*AS;
function gmst(ms){
  const u=utcDays(ms),t=ttDays(ms)/36525;
  return wrap(TAU*(.779057273264+1.00273781191135448*u)+
    poly(t,.014506,4612.156534,1.3915817,-.00000044,-.000029956,-.0000000368));
}
const lmst=(ms,lon)=>wrap(gmst(ms)+lon*D)*12/PI;
function siderealInstant(from,lon,hour){
  let ms=from+wrap(hour-lmst(from,lon),24)*SID*1000/24;
  for(let i=0;i<3;i++) ms+=(wrap(hour-lmst(ms,lon)+12,24)-12)*SID*1000/24;
  return Math.round(ms);
}
function nutation(t){
  const args=[485868.249036+1717915923.2178*t,1287104.79305+129596581.0481*t,
    335779.526232+1739527262.8478*t,1072260.70369+1602961601.2090*t,450160.398036-6962890.5431*t];
  let dp=0,de=0;
  for(const row of nutTerms){
    let a=0;
    for(let j=0;j<5;j++) a+=row[j]*args[j]*AS;
    dp+=(row[5]+row[6]*t)*sin(a)+row[7]*cos(a);
    de+=(row[8]+row[9]*t)*cos(a)+row[10]*sin(a);
  }
  return [(dp/1e7-.000135)*AS,(de/1e7+.000388)*AS];
}
// USNO approximate geocentric Sun. Also supplies the direction of annual aberration.
function sun(ms){
  const d=ttDays(ms),g=(357.529+.98560028*d)*D;
  const l=(280.459+.98564736*d+1.915*sin(g)+.020*sin(2*g))*D;
  const e=(23.439-.00000036*d)*D;
  return {direction:rx(polar(l,0),e),velocity:scale(rx(polar(l-PI/2,0),e),20.5*AS)};
}
function epoch(ms){
  const t=ttDays(ms)/36525,years=t*100+8.75;
  const gamma=poly(t,-.052928,10.556378,.4932044,-.00031238,-.000002788,.000000026),
    phi=poly(t,84381.412819,-46.811016,.0511268,.00053289,-.000000440,-.0000000176),
    psi=poly(t,-.041775,5038.481484,1.5584175,-.00018522,-.000026452,-.0000000148),
    eps=poly(t,84381.406,-46.836769,-.0001831,.0020034,-.000000576,-.0000000434);
  const [dp,de]=nutation(t), {direction,velocity}=sun(ms);
  const precess=s=>rx(rz(rx(rz(unit(add(s.base,s.pm,years)),-gamma),-phi),psi),eps);
  const apparent=(v,s)=>{
    const parallax=max(0,s.plx??0)*AS/1000;
    const p=unit(add(add(v,velocity),direction,parallax));
    return rx(rz(rx(p,-eps),dp),eps+de);
  };
  return {precess,apparent,eq:dp*cos(eps),gmst:gmst(ms)};
}
function observer([lat,lon],disk){
  const l=lon*D,p=lat*D,E=[-sin(l),cos(l),0],U=disk?[0,0,1]:polar(l,p),N=cross(U,E);
  const pos=disk?scale(N,(lat-90)/180):U;
  const local=v=>v?[dot(v,E),dot(v,N),dot(v,U)]:null;
  const world=v=>add(add(scale(E,v[0]),N,v[1]),U,v[2]);
  return {E,N,U,pos,local,world,lat,lon,polar:abs(lat)===90};
}
const sunAltitude=(ms,site)=>asin(observer(site,false).local(rz(sun(ms).direction,-gmst(ms)))[2])/D;
function horizontal(u,pole=false){
  if(!u) return {alt:null,az:null};
  const r=hypot(u[0],u[1]);
  return {alt:atan2(u[2],r)/D,az:pole||r<1e-11?null:wrap(atan2(u[0],u[1])/D,360)};
}
// Illustrative plane-parallel approximation with softened horizon, only for h >= 0.
function refract(u){
  if(!u||u[2]<0) return null;
  const h=asin(min(1,u[2])),r=cos(h);
  if(r<1e-10) return u;
  const a=h+(1/60)*D*r/(sin(h)+1/34);
  return [u[0]*cos(a)/r,u[1]*cos(a)/r,sin(a)];
}
