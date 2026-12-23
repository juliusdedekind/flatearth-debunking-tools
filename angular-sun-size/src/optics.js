// Rectilinear framing. Lens values are viewer magnification, actual focal
// length on a specified sensor, or diagonal 35 mm equivalents on a 4:3 frame.
const FULL_DIAGONAL = Math.hypot(36,24);
const opticsPresets = {
  viewer: {name:'Original viewer', initial:1, stops:[1,2,5,10,20,50,100,125,200]},
  phone: {name:'iPhone 16 Pro', initial:24, base:24, stops:[13,24,48,120]},
  full: {name:'Full frame', sensor:[36,24], initial:50,
    stops:[14,24,35,50,85,135,200,300,400,600,800,1200,2000,3000]},
  aps: {name:'Sony α6700', sensor:[23.3,15.5], initial:50,
    stops:[10,16,24,35,50,85,135,200,300,400,600,800,1200]},
  canon: {name:'Canon SX740 HS', initial:24, base:24, stops:[24,48,120,240,480,720,960]},
  p900: {name:'Nikon P900', initial:24, base:24, stops:[24,48,120,240,480,960,1440,2000]},
  p1000: {name:'Nikon P1000', initial:24, base:24, stops:[24,48,120,240,480,960,1440,2000,2400,3000]},
  p1100: {name:'Nikon P1100', initial:24, base:24, stops:[24,48,120,240,480,960,1440,2000,2400,3000]}
};

function cameraOptics({profile='viewer',lens=1}, width, height) {
  let w=width, h=height, f;
  if(profile==='viewer') {
    f=focalLength(height)*lens;
  } else {
    const [sw,sh]=opticsPresets[profile].sensor || [FULL_DIAGONAL*.8,FULL_DIAGONAL*.6];
    // Fit the entire still frame into the panel with square pixels.
    const scale=Math.min(width/sw,height/sh);
    w=sw*scale;h=sh*scale;f=lens*scale;
  }
  const field=span=>2*Math.atan(span/(2*f))/RAD;
  return {w,h,f,horizontal:field(w),vertical:field(h)};
}

// Logarithmic travel gives fine control at both ends of a long zoom range.
function lensPosition(profile,value) {
  const {stops}=opticsPresets[profile];
  return 1000*Math.log(value/stops[0])/Math.log(stops.at(-1)/stops[0]);
}
function lensAt(profile,position) {
  const {stops}=opticsPresets[profile];
  const value=stops[0]*(stops.at(-1)/stops[0])**(position/1000);
  return +value.toFixed(profile==='viewer'?2:1);
}
function nextLens(profile,value,step) {
  const {stops}=opticsPresets[profile];
  return step>0 ? stops.find(v=>v>value) ?? stops.at(-1)
                : [...stops].reverse().find(v=>v<value) ?? stops[0];
}
