'use strict';
// Unnormalized pinhole rays use a forward component of one. This is the
// near intersection with the sea surface in metres along that ray.
// The factored solution keeps its precision near sea level.
function waterDepth(b,discriminant,c) {
  return c/(b+Math.sqrt(Math.max(0,discriminant)));
}
function visibility(footprint,scale){
  const ratio=footprint/scale;
  return ratio>=1?0:(1-ratio*ratio)**2;
}
if(typeof module!=='undefined' && module.exports)module.exports={waterDepth,visibility};

function makeWater(){
  const layer=document.createElement('canvas'),ctx=layer.getContext('2d');
  const {min,max,sin,cos,exp,sqrt,floor,ceil}=Math;
  // A continuous, repeatable field sampled in surface coordinates. The
  // pattern stays in place as the camera tilts or the aircraft climbs.
  let seed=4192;
  const table=Float32Array.from({length:512*512},()=>{
    seed=seed*16807%2147483647;
    return seed/1073741824-1;
  });
  function field(x,y){
    const i=floor(x),j=floor(y),l=i&511,r=(i+1)&511,a=(j&511)*512,b=((j+1)&511)*512;
    let u=x-i,v=y-j;
    u=u*u*(3-2*u);v=v*v*(3-2*v);
    return (table[a+l]*(1-u)+table[a+r]*u)*(1-v)+(table[b+l]*(1-u)+table[b+r]*u)*v;
  }
  function waves(x,z,footprint){
    // Suppress a wave band before it becomes smaller than a screen pixel.
    // Deeper into the frame, near-grazing rays cover more water per pixel.
    if(footprint>=5)return 0;
    const a=z+.19*x, b=x-.19*z;
    let value=visibility(footprint,5)*field(b/14,a/5)*9;
    if(footprint<1.5)value+=visibility(footprint,1.5)*field((x+z*.32)/5,(z-.12*x)/1.8)*15;
    if(footprint<.55)value+=visibility(footprint,.55)*field(b/2.1,a/.65)*22;
    if(footprint<.22)value+=visibility(footprint,.22)*field(x/.76,(z+.03*x)/.27)*20;
    if(footprint<.075)value+=visibility(footprint,.075)*field(x/.35,(z-.15*x)/.11)*18;
    // A few bright facets catch the sky between the darker troughs.
    return value+max(0,value-8)*.75;
  }
  let buffer;
  return function water(c,w,h,f,p,geo,horizon,blend){
    const start=max(0,floor(horizon(w/2))-2);
    if(start>=h||blend<=0)return;
    const height=geo.h*1000,r=1000*Dip.R,cross=height*(2*r+height);
    // The far sea varies over kilometres, so a coarser shading grid works
    // there. The horizon clip and the projected footprint remain exact.
    const scale=min(1,1050/w,max(.75,1300/height));
    const W=ceil(w*scale),H=ceil((h-start)*scale);
    if(!buffer||W!==layer.width||H!==layer.height){
      layer.width=W;layer.height=H;buffer=ctx.createImageData(W,H);
    }
    const data=buffer.data,sp=sin(p),cp=cos(p);
    const aerial=height/(height+1600);
    for(let j=0,index=0;j<H;j++){
      const v=(h/2-start-(j+.5)*(h-start)/H)/f;
      const dy=-sp-v*cp,dz=cp-v*sp;
      const b=(r+height)*max(dy,0);
      for(let i=0;i<W;i++,index+=4){
        const u=((i+.5)/W-.5)*w/f, len2=1+u*u+v*v;
        const disc=b*b-len2*cross;
        const depth=disc<=0?sqrt(cross/len2):waterDepth(b,disc,cross);
        const incidence=sqrt(max(0,disc)/len2)/r;
        const mpp=depth/(f*sqrt(max(.035,incidence)));
        const x=u*depth,z=dz*depth,distance=depth*sqrt(len2);
        const detail=waves(x,z,mpp);
        // Broad wind patches, reflected sky, haze and a soft sun reflection
        // replace the texture of nearby crests at cruising altitudes.
        const a=x/3700,t=z/3700;
        const wind=field(a*.48,t*.6)*.48+field(a+t*.31,t*1.8)*.26+
          field(a*3.1,t*4.6-a*.3)*.17+field(a*7.4,t*10)*.09;
        const patches=wind+.14*visibility(mpp,310)*field(a*11+t*3,t*9+wind*2)+
          .12*visibility(mpp,145)*field(a*22,t*24-a*6+wind*2);
        const horizonLight=exp(-incidence*7.2);
        const haze=1-exp(-distance/158000);
        const q=u-.345*dz+.009*patches,vSun=dy-.39*dz;
        const glint=aerial*exp(-vSun*vSun*8)*
          (.43*exp(-q*q*13)+.69*exp(-q*q*73))*(1+.39*patches);
        const tone=detail*(.94+glint)+patches*17*aerial;
        const red=9+42*horizonLight+glint*161+tone;
        const green=63+65*horizonLight+glint*129+tone*1.25;
        const blue=108+75*horizonLight+glint*81+tone*1.37;
        data[index]=red+(177-red)*haze;
        data[index+1]=green+(201-green)*haze;
        data[index+2]=blue+(217-blue)*haze;
        data[index+3]=255;
      }
    }
    ctx.putImageData(buffer,0,0);
    c.save();
    c.beginPath();c.moveTo(0,h);
    for(let i=0;i<w;i+=2)c.lineTo(i,horizon(i)-.25);
    c.lineTo(w,horizon(w)-.25);c.lineTo(w,h);c.closePath();c.clip();
    c.globalAlpha=blend;
    c.drawImage(layer,0,start,w,h-start);
    c.restore();
  };
}
