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
function massAtStep({min,max,mass},step,steps){
 if(min===max)return min;
 // Snap the nearest tick to the exact preset. Keep every other mass at full precision.
 const presetStep=Math.round(steps*Math.log(mass/min)/Math.log(max/min));
 return step===presetStep?mass:min*(max/min)**(step/steps);
}
function speedAtStep(step,steps){
 return .99*(step/steps)**3;
}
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
// Inward-looking rectilinear camera in the local static frame. All stellar
// presets have R > 1.5 rs, so the limiting ray grazes the surface.
const verticalFov=110*Math.PI/180;
function probeGeometry(s,rs){
 if(isVacuumExample(s))return {altitude:null,angularRadius:null};
 const R=examples[s.index].radius;
 if(R && (s.index!==1||s.r===R))return {altitude:s.r-R,angularRadius:Math.asin(R/s.r)};
 const impact=R?R/Math.sqrt(1-rs/R):1.5*Math.sqrt(3)*rs;
 const angle=Math.asin(Math.min(1,impact*Math.sqrt(1-rs/s.r)/s.r));
 return {altitude:R?s.r-R:null,angularRadius:s.r<1.5*rs?Math.PI-angle:angle};
}
function projectedRadius(angle,height){
 if(angle===null)return 0;
 // Beyond 90° from the optical axis the edge is behind the camera.
 if(angle>=Math.PI/2)return Infinity;
 return .5*height*Math.tan(angle)/Math.tan(verticalFov/2);
}
// Integrate the Schwarzschild null orbit from the observer to R once per
// emission angle. x = R/r' = 1 - (1-R/r)t² resolves the grazing-ray endpoint.
function starRays(R,r,rs){
 const table=new Float64Array(513),span=1-R/r,compact=rs/R;
 if(span===0)return table;
 for(let j=0;j<=512;j++){
  const b=Math.sqrt((1-(j/512)**2)/(1-compact));
  let angle=0;
  for(let k=0;k<64;k++){
   const t=(k+.5)/64,x=1-span*t*t;
   angle+=2*span*t*b/Math.sqrt(1-b*b*x*x*(1-compact*x));
  }
  table[j]=angle/64;
 }
 return table;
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
 const bounds=limits(s.index,mass);
 return {src,gm,u,weak:u<.001,slow:v2<.001,lapse,motion,gravityLag,speedLag,lag,aN,aGR,difference,dragHz, ...bounds, ...exteriorField(gm,r), ...probeGeometry(s,bounds.rs)};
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
if(typeof module!=='undefined')module.exports={c,G,examples,massAtStep,speedAtStep,limits,initialState,measure,exteriorField,interpolate,targetState,fluid,verticalFov,projectedRadius,starRays};
