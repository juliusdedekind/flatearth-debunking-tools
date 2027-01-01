'use strict';
const Visuals = (() => {
  const {R,rad,basis,horizonY}=Dip;
  const {abs,min,max,sin,cos,tan,PI,sqrt,round,floor}=Math;
  const tau=2*PI, amber='#ffb351', mint='#5ce0bd', white='#f4f9ff', grey='#acc0d7';
  const clamp=(x,a,b)=>max(a,min(b,x));
  const signed=(x,n=1)=>(abs(x)<.5*10**-n?'':x<0?'−':'+')+abs(x).toFixed(n)+'°';
  const fmt=x=>x.toLocaleString('en-US');
  function setup(canvas) {
    const {width:w,height:h}=canvas.getBoundingClientRect();
    const d=min(2,window.devicePixelRatio||1);
    const x=round(w*d),y=round(h*d);
    if(x!==canvas.width||y!==canvas.height){canvas.width=x;canvas.height=y}
    const c=canvas.getContext('2d');
    if(w&&h)c.setTransform(x/w,0,0,y/h,0,0);
    c.clearRect(0,0,w,h);
    return {c,w,h,d};
  }
  function line(c,x,y,X,Y,color,width=1,dash=[]){
    c.beginPath();c.setLineDash(dash);c.strokeStyle=color;c.lineWidth=width;c.moveTo(x,y);c.lineTo(X,Y);c.stroke();c.setLineDash([]);
  }
  function dot(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
  function label(c,text,x,y,size=12,color=white,align='left',weight=500){
    c.fillStyle=color;c.font=weight+' '+size+'px Inter,Arial,sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(text,x,y);
  }
  function jet(c,x,y,s=1,dir=-1) {
    c.save();c.translate(x,y);c.scale(s*dir,s);c.lineJoin='round';
    const shape=new Path2D('M-17 2 L-21 -8 L-17 -8 L-10 -2 L9 -2 Q16 -2 20 1 Q22 4 12 4 L3 4 L-5 9 L-10 9 L-6 4 L-14 4 Z M-3 -2 L-12 -7 L-7 -7 L5 -2 Z');
    c.lineWidth=2;c.strokeStyle='#071224';c.fillStyle=white;c.stroke(shape);c.fill(shape);
    c.fillStyle='#142a48'; c.fillRect(11,0,4,1.6);c.restore();
  }
  function random(seed) {return ()=> (seed=seed*16807%2147483647)/2147483647}
  function atmosphere(c,w,h,x,top,r,z){
    // Fade over four zoom doublings as the view closes in on the aircraft.
    const daylight=smooth(Math.log2(z/4)/4);
    if(daylight<1){
      c.fillStyle='#050c18';c.fillRect(0,0,w,h);
      const rnd=random(1337);
      for(let i=0;i<w*h/475;i++){
        const X=rnd()*w,Y=rnd()*h;
        c.globalAlpha=.18+.6*rnd();dot(c,X,Y,.25+.85*rnd()**4,'#b8d4f5');
      }
      const shade=c.createRadialGradient(x,top+r,r,x,top+r,r+max(45,r*.42));
      shade.addColorStop(0,'#4282bc45');shade.addColorStop(1,'#122a4900');
      c.globalAlpha=1;c.fillStyle=shade;c.fillRect(0,0,w,h);
    }
    if(daylight>0){
      const sky=c.createLinearGradient(0,0,0,top);
      sky.addColorStop(0,'#10477f');
      sky.addColorStop(.58,'#3689c4');
      sky.addColorStop(1,'#a5dcf6');
      c.save();c.globalAlpha=daylight;c.fillStyle=sky;c.fillRect(0,0,w,h);c.restore();
    }
  }

  // Low-amplitude, deterministic cloud detail for the illustrative globe.
  function clouds(){
    const size=512,rnd=random(737),map=Float32Array.from({length:size*size},rnd);
    function noise(x,y) {
      const i=floor(x),j=floor(y),p=i&511,q=(i+1)&511,t=(j&511)*512,u=((j+1)&511)*512;
      const fx=x-i,fy=y-j,a=fx*fx*(3-2*fx),b=fy*fy*(3-2*fy);
      return (map[t+p]*(1-a)+map[t+q]*a)*(1-b)+(map[u+p]*(1-a)+map[u+q]*a)*b;
    }
    const ret=new Uint8Array(2048*1024);
    for(let i=0;i<ret.length;i++){
      const x=(i%2048)/32,y=(i>>11)/22;
      const u=x+1.6*noise(x*.5,y*.44)+.24*noise(x*2,y*2);
      const v=y+1.7*noise(x*.31,y*.4)+.33*noise(x*1.1,y*1.6);
      const n=.34*noise(u,v)+.25*noise(u*2,v*2)+.18*noise(u*4,v*4)+.13*noise(u*8,v*8)+.1*noise(u*16,v*16);
      ret[i]=clamp((n-.522)*824,0,182);
    }
    return ret;
  }
  function makeEarth(img){
    const cv=document.createElement('canvas'),ctx=cv.getContext('2d',{willReadFrequently:true});
    cv.width=4096;cv.height=2048;ctx.drawImage(img,0,0,4096,2048);
    // Downsample before projecting to suppress speckle at planetary scale.
    const maps=[ctx.getImageData(0,0,4096,2048).data];
    for(const size of [2048,1024]){
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(img,0,0,size,size/2);
      maps.push(ctx.getImageData(0,0,size,size/2).data);
    }
    const haze=clouds();cv.width=cv.height=1;
    const layer=document.createElement('canvas'),lc=layer.getContext('2d');
    let key='';
    // Project the visible portion only. A large zoom never allocates a planet-sized bitmap.
    return function paint(c,w,h,x,y,r,s,quick){
      const scale=quick?min(1,375/h):min(2,max(r<240?1.5:1,devicePixelRatio||1));
      const W=round(w*scale),H=round(h*scale);
      const next=[W,H,round(x*100),round((y-r)*100),round(r),s.lat,s.lon,s.az].join();
      if(next!==key){
        key=next;
        if(layer.width!==W||layer.height!==H){layer.width=W;layer.height=H}
        const pixels=lc.createImageData(W,H),out=pixels.data;
        const [a,b,f]=basis(s),mip=r<240?2:r<475?1:0,tex=maps[mip];
        for(let j=0;j<H;j++){
          const v=(y-(j+.5)/scale)/r;
          if(abs(v)>=1)continue;
          const half=sqrt(1-v*v)*r,stop=min(W,Math.ceil((x+half)*scale));
          for(let i=max(0,floor((x-half)*scale));i<stop;i++){
            const u=((i+.5)/scale-x)/r,z=sqrt(max(0,1-v*v-u*u));
            const gx=u*a[0]+v*b[0]+z*f[0],gy=u*a[1]+v*b[1]+z*f[1],gz=u*a[2]+v*b[2]+z*f[2];
            const tx=(2048+Math.atan2(gy,gx)*(2048/PI))&4095;
            const ty=clamp(floor(1024-Math.asin(clamp(gz,-1,1))*(2048/PI)),0,2047);
            const k=4*((tx>>mip)+(ty>>mip)*(4096>>mip)),p=(i+j*W)*4;
            const water=clamp((tex[k+2]-tex[k]-6)/46,0,1);
            const l=clamp(.17+.92*(z*.78+v*.54-u*.33),.10,1.07);
            const fog=haze[(ty>>1)*2048+(tx>>1)]/255;
            const edge=(1-z)**3;
            const tr=tex[k]*(.73-.46*water);
            const tg=tex[k+1]*(.81-.18*water);
            const tb=tex[k+2]*(.78+.08*water);
            out[p]=(tr+(246-tr)*fog)*l+edge*43+3;
            out[p+1]=(tg+(251-tg)*fog)*l+edge*92+9;
            out[p+2]=(tb+(255-tb)*fog)*l+edge*148+19;
            out[p+3]=255;
          }
        }
        lc.putImageData(pixels,0,0);
      }
      c.drawImage(layer,0,0,w,h);
    }
  }
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
  function curve(c,x,y,r,w,offset=0){
    // y is the surface at the observer. Stable sagitta avoids cancellation.
    c.beginPath();
    for(let i=-2;i<=w+2;i+=2){
      const dx=i-x;
      const sag=dx*dx/(r+sqrt(max(0,r*r-dx*dx)));
      c.lineTo(i,y+offset+sag);
    }
  }
  function globe(canvas,paint,s,geo,progress,quick){
    const {c,w,h}=setup(canvas);
    if(!w||h<90)return;
    const r0=min((h-73)/2,w*.33),zMax=max(2,h*.34*R/((geo.h||.08)*r0));
    const z=zMax**progress,r=r0*z,gap=r*(geo.h/R);
    const tr=smooth((z-1)/1.9);
    const x=w*(.535+.105*tr),oy=42+(h*.32-42)*tr;
    const top=oy+gap,y=top+r;
    const small=w<420;
    atmosphere(c,w,h,x,top,r,z);
    if(z<14)paint(c,w,h,x,y,r,s,quick);
    if(z>7){
      // At close range the orthographic limb is viewed edge-on. Fade relief
      // into a smooth sea-level section, with no displacement of the surface.
      c.save();c.globalAlpha=smooth((z-7)/7);
      curve(c,x,top,r,w);c.lineTo(w+2,h+3);c.lineTo(-2,h+3);c.closePath();
      const sea=c.createLinearGradient(0,top,0,h);
      sea.addColorStop(0,'#277dab');sea.addColorStop(.12,'#16547d');sea.addColorStop(1,'#081a33');
      c.fillStyle=sea;c.fill();c.restore();
    }
    c.save();
    if(z<7){c.beginPath();c.arc(x,y,r,0,tau)}
    else curve(c,x,top,r,w);
    c.shadowColor='#48adff';c.shadowBlur=13;c.lineWidth=2.2;c.strokeStyle='#6cc5ffb0';c.stroke();
    c.lineWidth=.85;c.strokeStyle='#c2eeff';c.stroke();c.restore();
    const hx=x-r*geo.span/R, hy=oy+geo.drop*r/R, end=small?14:24;
    c.save();c.shadowColor='#021025';c.shadowBlur=4;
    line(c,x,min(y,h),x,oy,'#02102395',2.6,[4,3]);
    line(c,x,min(y,h),x,oy,white,1.15,[4,3]);
    if(hx>=0){
      const low=min(y,h),lx=hx+(x-hx)*(low-hy)/(y-hy);
      line(c,lx,low,hx,hy,'#80f4cdcd',1.1);
    }
    if(y<h-14){
      dot(c,x,y,3.1,white);
      c.shadowBlur=2;c.shadowOffsetY=1;
      label(c,'Center',x+10,y+1,12,white,'left',650);
      label(c,'R',x+10,(oy+y)*.5,14,white,'left',650);
      c.shadowBlur=4;c.shadowOffsetY=0;
    }
    line(c,end,oy,x+min(60,w*.12),oy,'#e7f3ffde',1.2,[5,4]);
    line(c,x,oy,end,oy+(x-end)*tan(geo.dip*rad),mint,2.2);
    line(c,x,oy,end,oy-(x-end)*tan(s.el*rad),amber,2,[7,4]);
    if(x-hx>24&&hx>25){
      dot(c,hx,hy,4,mint);
      label(c,'Tangent',hx,hy+17,11,mint,'center',600);
    }
    if(gap>24){
      line(c,x-6,top,x+7,top,white,1.4);
      const height=geo.h<1?(geo.h*1000).toFixed(2)+' m':geo.h.toFixed(3)+' km';
      label(c,gap>46?'h = '+height:'h',x-10,oy+gap/2,13,white,'right',600);
      label(c,'Sea level',x+10,top+13,11,white);
    }
    jet(c,x,oy,progress>.85?1.2:.82);
    const tx=min(x+26,w-78),ty=oy-17;
    label(c,fmt(s.ft)+' ft',tx,ty,small?11:12,white,'left',650);
    if(w>400&&progress<.1)label(c,'R = 6,371 km',w-18,h-20,12,grey,'right');
    if(progress>=.1){
      const km=R*w*.19/r,order=10**floor(Math.log10(km));
      const unit=order*(km/order>=5?5:km/order>=2?2:1),len=unit*r/R;
      const right=w-16,left=right-len,bottom=h-16;
      line(c,left,bottom,right,bottom,white,1.25);
      for(const a of [left,right])line(c,a,bottom-4,a,bottom+2,white,1.25);
      label(c,unit<1?fmt(unit*1000)+' m':fmt(unit)+' km',(left+right)/2,bottom-13,11,white,'center');
    }
    c.restore();
    return {x,y:oy,zoom:z,max:zMax};
  }

  // The horizontal scale fits the tangent. Use a separate, explicitly
  // indicated vertical scale to resolve the two nearly parallel rays.
  function inset(canvas,s,geo,sim,clip){
    const {c,w,h}=setup(canvas);
    if(!w||!h)return;
    const small=w<430,x=w-(small?31:48),start=small?12:19;
    const edge=small?118:144,left=edge+(small?17:27),L=x-left;
    const el=tan(s.el*rad),dip=tan(geo.dip*rad);
    // Hold the frame steady across both stills, all recorded video frames
    // or the full simulated climb. Widen it for large manual camera tilts.
    const up=max(tan((clip?2.1:1.1)*rad),el);
    const down=max(tan((clip?5.6:sim?4.6:3.65)*rad),-el);
    const G=max(.1,min(12,floor(10*(h-40)/(L*(up+down)))/10));
    const space=h-L*G*(up+down),y=space*.45+L*G*up;
    const cy=y-L*G*el,hy=y+L*G*dip;
    const k=.84*L/Dip.geometry(clip?26575:sim?65000:40009).span;
    function seaY(dx){
      const t=dx/k;
      return y+G*k*(geo.h+t*t/(R+sqrt(max(0,R*R-t*t))));
    }
    const sea=c.createLinearGradient(0,y,0,h);
    sea.addColorStop(0,'#1e5077');sea.addColorStop(1,'#102b48');
    c.beginPath();
    for(let i=left;i<=w+1;i++)c.lineTo(i,seaY(i-x));
    c.strokeStyle='#4891bd';c.lineWidth=1.1;c.stroke();
    c.lineTo(w,h);c.lineTo(left,h);c.closePath();c.fillStyle=sea;c.fill();
    const gap=seaY(0)-y;
    if(gap>9){
      line(c,x,y,x,y+gap,grey,1,[3,3]);
      line(c,x-5,y+gap,x+5,y+gap,grey);
      if(gap>23)label(c,'h',x+8,y+.57*gap,12,grey);
    }
    line(c,x+20,y,left,y,'#e3eeffcc',1.3,[5,4]);
    line(c,x,y,left,hy,mint,2.8);
    line(c,x,y,left,cy,amber,1.9,[6,5]);
    const hx=x-geo.span*k;
    if(geo.h>0){
      dot(c,hx,seaY(geo.span*k),4,mint);
      dot(c,hx,seaY(geo.span*k),1.6,'#0c2538');
    }
    const a=Math.atan(G*dip),radius=min(68,L*.42);
    if(radius*a>10){
      c.beginPath();c.arc(x,y,radius,PI-a,PI);c.strokeStyle=mint;c.lineWidth=1.3;c.stroke();
      const rr=radius+12;
      label(c,'δ',x-rr*cos(a*.5),y+rr*sin(a*.5),14,mint,'center',600);
    }
    jet(c,x,y,small?.78:1);
    // Sort label endpoints independently to prevent collisions at alignment.
    const rows=[
      {y,t:'Eye level',n:'0°',color:white},
      {y:hy,t:'Horizon',n:signed(-geo.dip,2),color:mint},
      {y:cy,t:'Camera',n:signed(s.el,sim?2:1),color:amber}
    ].sort((a,b)=>a.y-b.y);
    const dy=min(24,(h-26)/2);
    let last=-20;
    for(const row of rows)last=row.pos=max(14,last+dy,row.y);
    last=h-14+dy;
    for(const row of rows.reverse()){
      last=row.pos=min(last-dy,row.pos);
      line(c,left,row.y,edge+7,row.pos,row.color,1.1);
      label(c,row.t,start,row.pos,small?11:12,row.color);
      label(c,row.n,edge,row.pos,small?11:12,row.color,'right',650);
    }
    return G;
  }

  const focal=w=>w/(2*tan(33*rad));
  let paintWater;
  function sky(canvas,img,s,geo){
    const {c,w,h,d}=setup(canvas);
    if(!w||!h||!img.naturalWidth)return;
    const x=w/2,y=h/2,f=focal(w),p=s.el*rad;
    const seam=.7652*img.naturalHeight;
    const horizon=X=>y-f*horizonY((X-x)/f,s.el,geo.dip);
    const fieldW=img.naturalWidth*.67,step=1/d;
    const top=horizon(x),base=horizon(w);
    // Retain the original surface photo only at low viewing heights.
    // Crossfade over three doublings from 10 ft to 80 ft.
    const blend=smooth(Math.log2(max(10,s.ft)/10)/3);
    const sy=max(w/fieldW,(base+2)/seam);
    const wy=max(w/fieldW,(h-top+3)/(img.naturalHeight-seam));
    for(let i=0;i<w;i+=step){
      const b=horizon(i+step/2),sx=(img.naturalWidth-fieldW)*.5+i*fieldW/w;
      const sw=(step+.35)*fieldW/w;
      c.drawImage(img,sx,0,sw,seam,i,b-sy*seam,step+.35,sy*seam+.5);
      if(blend<1)c.drawImage(img,sx,seam,sw,img.naturalHeight-seam,i,b,step+.35,(img.naturalHeight-seam)*wy);
    }
    if(blend>0){
      if(!paintWater)paintWater=makeWater();
      paintWater(c,w,h,f,p,geo,horizon,blend);
    }
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#061a3f83');g.addColorStop(.45,'#13325713');g.addColorStop(1,'#01112777');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    c.save();c.shadowColor='#021025c9';c.shadowBlur=4;
    const small=w<460,font=clamp(w*.024,11,18),unit=font/13;
    const level=y+f*tan(p);
    line(c,0,level,w,level,'#fff',1.3,[6,5]);
    const tx=16*unit;
    label(c,'0°  Level',tx,level+(level>y?13:-13)*unit,font,white,'left',650);
    c.beginPath();
    for(let i=0;i<=w;i+=2)c.lineTo(i,horizon(i));
    c.strokeStyle=mint;c.lineWidth=1.65;c.stroke();
    line(c,0,y,w,y,'#ffffffe3',.85);
    line(c,x,y-h*.092,x,y+h*.092,white,1);
    dot(c,x,y,3,amber);
    label(c,'SIMULATION',tx,22*unit,font*.83,white,'left',650);
    label(c,'Alt  '+fmt(s.ft)+' ft MSL',tx,40*unit,font,white,'left',600);
    const bw=39*unit,m=w-13*unit-bw,dh=min(h*.29,94*unit);
    c.fillStyle='#09172966';c.fillRect(m,y-dh,bw,dh*2);
    // Like the recorded instrument, the elevation tape moves behind
    // a fixed orange index. The dashed eye-level line belongs to the scene.
    const stepY=dh/22.5;
    for(let i=-35;i<=35;i+=5){
      const iy=y+(i-s.el)*stepY;
      if(abs(iy-y)>dh-6)continue;
      if(i%15)line(c,m+bw*.22,iy,m+bw*.78,iy,white,1);
      else label(c,signed(i,0),m+bw/2,iy,font*.9,white,'center',600);
    }
    line(c,m,y,m+bw,y,amber,2.8);
    c.fillStyle='#0817289c';c.fillRect(m-unit*61,y-13*unit,61*unit,26*unit);
    label(c,signed(s.el,2),m-5*unit,y,font*1.06,white,'right',650);
    if(!small&&h>310){
      label(c,'Azimuth',x,h*.19,font*.87,white,'center',500);
      label(c,s.az+'°',x,h*.19+20*unit,font*1.35,white,'center',600);
      const bottom=h-83*unit;
      c.fillStyle='#07162e59';c.fillRect(x-104*unit,bottom-13*unit,208*unit,26*unit);
      for(let i=90;i<=140;i+=5){
        const bx=x+(i-s.az)*3.8*unit;
        if(i===90||i===135)label(c,i===90?'E':'SE',bx,bottom,font,white,'center');
        else line(c,bx,bottom-6*unit,bx,bottom+6*unit,white);
      }
      line(c,x,bottom-13*unit,x,bottom+13*unit,amber,2.5);
    }
    c.restore();
  }
  return {makeEarth,globe,inset,sky,focal,signed,fmt,clamp};
})();
