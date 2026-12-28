// Camera track. Stored as a target, azimuth and distance to keep the towers in
// view and prevent a roll singularity as the flight leaves its overhead view.
const movieSeconds=32;
const lookSeconds=5, turnSeconds=13, holdSeconds=4;
const tourLength=movieSeconds+lookSeconds+turnSeconds+holdSeconds;
const filmEndAngle=Math.atan2(groundPoint[2],groundPoint[0])/DEG;
const endRange=Math.hypot(groundPoint[0],groundPoint[2]);
const aimHeight=groundPoint[1]+groundPoint[0]*Math.tan(10.5*DEG);
// seconds, target x / y / z, orbit azimuth, horizontal range, altitude, FOV
const track=[
 [0, 14.4,1.6,1.15,90,6,374,5.57],
 [3, 13.2,1.8,1.07,90,6,325,6.04],
 [6, 9.1,2.75,.7,92,5.4,141,12.04],
 [9, 4.5,3.45,.45,104,8.7,59,25.8],
 [12, 1.0,3.9,.24,115,18.4,33,36.4],
 [15, -.3,4,.1,103,26.,21.4,40],
 [19, -.1,4,.0,76,30.,13.,40.7],
 [23, .1,4.1,-.08,44,31.4,7.9,41.8],
 [27, 0,4.96,-.11,14,33.2,2.5,44],
 [31, 0,aimHeight,0,filmEndAngle,endRange,groundPoint[1],45],
 [32, 0,aimHeight,0,filmEndAngle,endRange,groundPoint[1],45]
];
// Monotone cubic interpolation leaves the last frame perfectly still. Height
// and focal length change in log space during the long orbital approach.
function flightCamera(time){
  const t=clamp(time,0,movieSeconds);
  if(t>=31)return groundCamera();
  let i=0;
  while(track[i+1][0]<t)i++;
  const gap=track[i+1][0]-track[i][0], u=(t-track[i][0])/gap;
  function key(k){
    const log=(k===6||k===7);
    const at=j=>log?Math.log(track[j][k]):track[j][k];
    const sec=j=>(at(j+1)-at(j))/(track[j+1][0]-track[j][0]);
    function tangent(j){
      if(j===0||j===track.length-1)return 0;
      let a=sec(j-1),b=sec(j);
      return a*b<=0?0:(2*a*b/(a+b));
    }
    const value=mix(at(i),at(i+1),ease(u))+gap*u*(1-u)*((1-u)*tangent(i)-u*tangent(i+1));
    return log?Math.exp(value):value;
  }
  const a=key(4)*DEG,r=key(5),x=key(1),z=key(3);
  return lookAt([x+r*Math.cos(a),key(6),z+r*Math.sin(a)],[x,key(2),z],key(7));
}
function demoCamera(seconds){
  const t=ease((seconds-movieSeconds-lookSeconds)/turnSeconds);
  const arc=Math.sin(t*Math.PI);
  return fromAngles(groundPoint,180*t,10.5+.5*t+22*arc,45+5*t+14*arc);
}
