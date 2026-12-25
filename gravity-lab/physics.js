'use strict';
const c = 299792458, G = 6.67430e-11;
const solarGM = 1.3271244004127942e20, earthGM = 3.98600435507e14, moonGM = 4.902800118e12;
const examples = [
 {name:'Black hole',id:'bh',label:'Stellar mass · Nonrotating',gm:solarGM,mass:10,min:3,max:100,unit:'M☉',v:.35},
 {name:'Neutron star',id:'ns',label:'Spinning neutron star',gm:solarGM,mass:1.4,min:1,max:2.2,unit:'M☉',radius:12000,v:.2,spin:300},
 {name:'Sun',id:'sun',label:'Main-sequence star',gm:solarGM,mass:1,min:.5,max:1.5,unit:'M☉',radius:695700000,v:0},
 {name:'Earth',id:'earth',label:'Rocky planet',gm:earthGM,mass:1,min:.15,max:3,unit:'M⊕',radius:6371000,v:0},
 {name:'Moon',id:'moon',label:'Natural satellite',gm:moonGM,mass:1,min:.1,max:3,unit:'M☾',radius:1737400,v:0},
 {name:'Empty space',id:'space',label:'No source · Flat spacetime',gm:0,mass:0,min:0,max:0,unit:'kg',radius:1,v:0}
];
const isVacuumExample = s => s.index === 5;
function limits(i, mass){
 const src=examples[i],rs = 2*src.gm*mass/(c*c);
 const lower = src.radius || 1.05*rs;
 return {lower,upper:lower*1e6,rs};
}
function initialState(index){
 const source=examples[index],mass=source.mass;
 const {rs,lower}=limits(index,mass);
 return {index,mass,r:index===0 ? 3*rs : lower,b:source.v,f:source.spin||0};
}
// Schwarzschild exterior. Tidal eigenvalues are relative accelerations
// per metre in an orthonormal frame falling radially (s⁻²).
function exteriorField(gm,r){
 const q=gm/r**3;
 return {kretschmann:48*(q/(c*c))**2,radialTide:2*q,transverseTide:-q};
}
function measure(s){
 const src=examples[s.index],{r,b,mass,f}=s,gm=mass*src.gm;
 const u=gm/(r*c*c), v2=b*b, lapse=Math.sqrt(1-2*u), motion=Math.sqrt(1-v2);
 const aN=gm/(r*r), aGR=aN/lapse;
 // Rationalized differences retain the tiny corrections even in weak fields.
 const gravityLag=(2*u)/(1+lapse), speedLag=v2/(1+motion);
 const lag=gravityLag + lapse*speedLag;
 const difference=gm ? gravityLag/lapse : null;
 const I=.35*(gm/G)*Math.pow(src.radius||0,2);
 const dragHz=(2*G*I*f)/(c*c*r**3);
 return {src,gm,u,weak:u<.001,slow:v2<.001,lapse,motion,gravityLag,speedLag,lag,aN,aGR,difference,dragHz, ...limits(s.index,mass), ...exteriorField(gm,r)};
}
function fluid(rho,w){
 const energy=rho*c*c;
 const curvature=4*Math.PI*G*rho/(c*c)*(1+3*w);
 return {energy,pressure:energy*w,curvature};
}
function targetState(s){
 const x=measure(s);
 if(isVacuumExample(s))return {...s,b:x.slow ? .9:0};
 // Travel at least a factor of 100 farther, and to u <= 10^-5.
 return {...s,r:Math.min(x.upper,Math.max(s.r*100,x.gm/(c*c*1e-5))),b:0};
}
function interpolate(a,b,t){
 const k=t*t*(3-2*t);
 return {...a,r:a.r*Math.pow(b.r/a.r,k),b:a.b+(b.b-a.b)*k};
}
if(typeof module!=='undefined')module.exports={c,G,examples,limits,initialState,measure,exteriorField,interpolate,targetState,fluid};
