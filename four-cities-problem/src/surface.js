'use strict';
// Orthographic software rendering adapted from Facing South. The full-size
// relief is decoded once. Only changes to the camera or surface rerasterize it.
function canvasFor(w,h) {
  const el=document.createElement('canvas');el.width=w;el.height=h;return el;
}
function readTexture(image){
  const w=image.naturalWidth,h=image.naturalHeight, c=canvasFor(w,h);
  const context=c.getContext('2d',{willReadFrequently:true});
  context.drawImage(image,0,0);
  const pixels=context.getImageData(0,0,w,h).data;
  c.width=c.height=1;
  return {w,h,pixels};
}
function paintSpace(w,h,dpr) {
  const el=canvasFor(Math.round(w*dpr),Math.round(h*dpr)),c=el.getContext('2d');
  c.scale(dpr,dpr);
  let seed=8623;
  function rand(){seed=seed*16807%2147483647;return seed/2147483647}
  const g=c.createRadialGradient(w*.51,h*.5,0,w*.51,h*.5,Math.max(w,h)*.66);
  g.addColorStop(0,'#132e46');g.addColorStop(.66,'#08182a');g.addColorStop(1,'#050e1a');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<w*h/460;i++){
    const x=rand()*w,y=rand()*h,r=.25+.91*rand()**5;
    c.globalAlpha=.18+rand()*.55;
    c.fillStyle=['#bcddff','#ebfaff','#80adce','#f9e6c1'][i%4];
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    if(i%79===0){c.globalAlpha=.24;c.fillRect(x-2.5,y-.3,5,.6);c.fillRect(x-.3,y-2.5,.6,5)}
  }
  c.globalAlpha=1;
  const edge=c.createLinearGradient(0,0,0,h);
  edge.addColorStop(0,'#06101d');edge.addColorStop(.14,'#06101d00');
  edge.addColorStop(.86,'#06101d00');edge.addColorStop(1,'#06101d');
  c.fillStyle=edge;c.fillRect(0,0,w,h);
  return el;
}
function reliefCache(texture){
  const {PI,min,max,sqrt,atan2,asin,floor}=Math;
  const {clamp}=Geo;
  let oldKey='',image,ox,oy,dw,dh;
  const surface=canvasFor(1,1), pen=surface.getContext('2d');
  return function paint(c,cam,dpr,moving){
    const {w,h,X,Y,size,k,mode,frame,right,up,hit}=cam;
    const key=[w,h,X,Y,size,k,mode,...right,...up,dpr,moving].join(',');
    const fade=mode==='map'?1:clamp((k-.98)/.02,0,1);
    const tex=texture ? fade : 0;
    if(key!==oldKey) {
      oldKey=key;
      const scale=min(dpr,(moving?396:1536)/min(2*size,max(w,h)));
      const plane=mode==='fixed'&&!k;
      const extent=cam.extent;
      ox=plane?0:max(0,Math.floor(X-extent-2));oy=plane?0:max(0,Math.floor(Y-extent-2));
      dw=plane?w:max(1,min(w,Math.ceil(X+extent+2))-ox);
      dh=plane?h:max(1,min(h,Math.ceil(Y+extent+2))-oy);
      const nx=Math.ceil(dw*scale),ny=Math.ceil(dh*scale);
      if(surface.width!==nx||surface.height!==ny){
        surface.width=nx;surface.height=ny; image=pen.createImageData(nx,ny);
      }
      const data=image.data,p=new Float64Array(6);
      const dx=dw/(nx*size),dy=dh/(ny*size);
      const raw=texture?.pixels,tw=texture?.w,th=texture?.h,fx=tw/(2*PI),fy=th/PI;
      const [ex,ey,ez]=frame;
      for(let j=0;j<ny;j++){
        const y=(Y-oy)/size-(j+.5)*dy;
        for(let i=0;i<nx;i++){
          const x=(ox-X)/size+(i+.5)*dx,idx=(j*nx+i)*4;
          if(!hit(x,y,p)){data[idx+3]=0;continue}
          const back=p[4],vis=p[5],rim=k*(1-vis)**3;
          const light=clamp(.64+.46*(-.36*x+.48*y+.78*vis),.48,1.07);
          const sh=(back?.62:1)*(1+k*(light-1));
          let r=10+7*vis,g=27+12*vis,b=44+16*vis;
          if(tex>0) {
            let lon,lat;
            if(mode==='map'){
              lon=atan2(p[1],p[0]);
              const rho=sqrt(p[0]*p[0]+p[1]*p[1]);
              lat=PI/2-(k?atan2(rho,p[2])/k:rho*PI);
            }else{
              const u=p[0],v=p[1],z=p[2];
              lon=atan2(u*ex[1]+v*ey[1]+z*ez[1],u*ex[0]+v*ey[0]+z*ez[0]);
              lat=asin(clamp(u*ex[2]+v*ey[2]+z*ez[2],-1,1));
            }
            const tx=(lon+PI)*fx-.5,ty=clamp((PI/2-lat)*fy-.5,0,th-1);
            const col=floor(tx),row=floor(ty),ax=tx-col,ay=ty-row;
            const a=(row*tw+((col+tw)%tw))*4, b1=(row*tw+((col+1)%tw))*4;
            const jump=row<th-1?tw*4:0;
            const w0=(1-ax)*(1-ay),w1=ax*(1-ay),w2=(1-ax)*ay,w3=ax*ay;
            const red=raw[a]*w0+raw[b1]*w1+raw[a+jump]*w2+raw[b1+jump]*w3;
            const green=raw[a+1]*w0+raw[b1+1]*w1+raw[a+jump+1]*w2+raw[b1+jump+1]*w3;
            const blue=raw[a+2]*w0+raw[b1+2]*w1+raw[a+jump+2]*w2+raw[b1+jump+2]*w3;
            r+=(red*.86-r)*tex;g+=(green*.93-g)*tex;b+=(blue+6-b)*tex;
          }
          data[idx]=r*sh+44*rim;data[idx+1]=g*sh+94*rim;data[idx+2]=b*sh+145*rim;data[idx+3]=255;
        }
      }
      pen.putImageData(image,0,0);
    }
    if(k>.87) {
      c.save();c.globalAlpha=(k-.87)/.13;
      const glow=c.createRadialGradient(X,Y,size*.97,X,Y,size*1.16);
      glow.addColorStop(0,'#65c9ffae');glow.addColorStop(.23,'#469df54d');glow.addColorStop(1,'#226dc000');
      c.fillStyle=glow;c.fillRect(0,0,w,h);c.restore();
    }
    c.drawImage(surface,ox,oy,dw,dh);
  };
}
