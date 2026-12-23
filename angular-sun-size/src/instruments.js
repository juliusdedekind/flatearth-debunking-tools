const $ = id => document.getElementById(id);
const BLUE = '#2462e9', GOLD = '#f5a313', GRID = '#dfe6f0', NAVY = '#152842';
const TAU=2*Math.PI;
const fixed = (v,n) => v.toFixed(n);
const formatAngle = a => fixed(a,a<.01?5:a<.1?4:3)+'°';
const compass = az => ['N','NE','E','SE','S','SW','W','NW'][wrap(Math.round(az/45),8)];
const miles = d => d.toLocaleString('en-US',{maximumFractionDigits:1,minimumFractionDigits:1})+' mi';
function clockText(hour,seconds=true) {
  const t=Math.floor(hour*3600+1e-6);
  const pad=n=>String(n).padStart(2,'0');
  return pad(Math.floor(t/3600))+':'+pad(Math.floor(t/60)%60)+(seconds?':'+pad(t%60):'');
}
function sizeCanvas(el) {
  const rect=el.getBoundingClientRect();
  const dpr=clamp(window.devicePixelRatio||1,1,3);
  const w=rect.width,h=rect.height;
  const width=Math.max(1,Math.round(w*dpr)),height=Math.max(1,Math.round(h*dpr));
  if(el.width!==width) el.width=width;
  if(el.height!==height) el.height=height;
  return {w,h,width,height,scale:height/h};
}
function surface(id) {
  const canvas=$(id);
  const {w,h,width,height}=sizeCanvas(canvas);
  const c=canvas.getContext('2d');
  c.setTransform(width/w,0,0,height/h,0,0);
  c.clearRect(0,0,w,h);
  return {c,w,h};
}
function circle(c,x,y,r,fill,stroke,width=1) {
  c.beginPath();c.arc(x,y,r,0,TAU);
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function line(c,x,y,u,v,color,width=1) {
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}

// Inverse projection samples the equirectangular relief image once at startup.
function globeTexture(img) {
  const temp = document.createElement('canvas');
  const W=temp.width=img.naturalWidth,H=temp.height=img.naturalHeight;
  const src=temp.getContext('2d');
  src.drawImage(img,0,0);
  const data=new Uint32Array(src.getImageData(0,0,W,H).data.buffer);
  const n=1600, r=n/2;
  temp.width=temp.height=n;
  const pixels=src.createImageData(n,n), dest=new Uint32Array(pixels.data.buffer);
  for(let j=0;j<n;j++){
    const y=(j+.5-r)/r;
    for(let i=0;i<n;i++){
      const x=(i+.5-r)/r;
      const t=Math.sqrt(x*x+y*y);
      if(t>1)continue;
      const row=Math.min(H-1,Math.floor(t*H));
      const col=Math.floor((Math.atan2(x,y)/TAU+.5)*W)%W;
      dest[j*n+i]=data[row*W+col];
    }
  }
  src.putImageData(pixels,0,0);
  return temp;
}
function mapBounds(w,h) {
  return {x:w/2,y:h/2,r:Math.min(w/2-49,h/2-8)};
}
function drawMap(texture,m,d,cam) {
  const {c,w,h}=surface('map');
  const {x,y,r}=mapBounds(w,h),scale=r/RIM;
  const big=r>195;
  c.save();c.translate(x,y);
  c.shadowColor='#12316728';c.shadowBlur=9;c.shadowOffsetY=3;
  circle(c,0,0,r,'#8ab5d9');c.shadowColor='transparent';
  c.imageSmoothingQuality='high';
  c.drawImage(texture,-r,-r,2*r,2*r);
  const ox=d.observer.x*scale,oy=d.observer.y*scale,sx=d.sun.x*scale,sy=d.sun.y*scale;
  if(cam.lighting) {
    // Sample horizontal irradiance radially about the subsolar point.
    // Compress the range so the dimmer parts of the disk remain legible.
    const extent=RIM+radiusAt(m.orbit);
    const shade=c.createRadialGradient(sx,sy,0,sx,sy,extent*scale);
    for(let j=0;j<=40;j++) {
      const t=j/40, dist=Math.hypot(m.height,t*extent);
      const alpha=.81*(1-planeLight(m.height,dist)**.32);
      shade.addColorStop(t,'rgba(4,13,40,'+alpha+')');
    }
    circle(c,0,0,r,shade);
  }
  circle(c,0,0,r,null,'#8299b5',.9);
  for(let a=0;a<360;a+=15){
    const u=Math.sin(a*RAD),v=Math.cos(a*RAD);
    line(c,0,0,r*u,r*v,'#102d5390',a%45?.38:.6);
  }
  for(let i=1;i<12;i++)circle(c,0,0,r*i/12,null,'#162f5480',i===6?1:.5);
  // The north/south pole axis is perpendicular to the disk. Labels are meridians.
  c.fillStyle='#63758b';c.textBaseline='middle';c.font='500 '+(big?13:11)+'px Inter, sans-serif';
  for(const a of [-120,-90,-60,60,90,120]){
    const u=Math.sin(a*RAD),v=Math.cos(a*RAD);
    c.textAlign=a<0?'right':'left';
    c.fillText(Math.abs(a)+'°'+(a>0?'E':'W'),(r+9)*u,(r+9)*v);
  }
  const orbit=radiusAt(m.orbit)*scale;
  c.setLineDash([5,4]);
  circle(c,0,0,orbit,null,'#fff9',3.9);
  circle(c,0,0,orbit,null,'#f59b0c',2.3);
  c.setLineDash([]);
  circle(c,0,0,2.3,'#183556','#fff',1);
  // Camera heading in the map's coordinate system, relative to local north.
  c.save();c.translate(ox,oy);c.rotate((cam.yaw-m.lon)*RAD);
  const length=clamp(r*.32,32,90);
  const spread=20*RAD;
  c.beginPath();c.moveTo(0,0);c.arc(0,0,length,-Math.PI/2-spread,-Math.PI/2+spread);c.closePath();
  c.fillStyle='#1662ff70';c.fill();
  c.strokeStyle='#1655eea6';c.lineWidth=1.15;c.stroke();
  c.restore();
  line(c,ox,oy,sx,sy,'#fffe',4);
  line(c,ox,oy,sx,sy,NAVY,2);
  const sunSize=big?9:7.2;
  c.shadowColor='#a85c0080';c.shadowBlur=6;
  circle(c,sx,sy,sunSize+4,'#ffb40955');
  circle(c,sx,sy,sunSize,'#ffaf08','white',2);
  c.shadowColor='transparent';
  c.save();c.translate(ox,oy);c.rotate((cam.yaw-m.lon)*RAD);
  c.fillStyle=BLUE;c.strokeStyle='white';c.lineWidth=1.7;c.lineJoin='round';
  c.beginPath();c.moveTo(0,-18);c.lineTo(5.8,-5);c.lineTo(-5.8,-5);c.closePath();c.fill();c.stroke();
  c.restore();
  if(Math.hypot(sx-ox,sy-oy)<8)circle(c,ox,oy,11,null,GOLD,3);
  c.shadowColor='#0b337968';c.shadowBlur=4;
  circle(c,ox,oy,big?8:6.6,BLUE,'white',2.3);
  c.restore();
}

function drawInset(d) {
  const {w,h,c}=surface('disk');
  if(!w||!h)return;
  const unit=h/.8;
  const cx=w/2,cy=h/2;
  const overflow=d.angle>.8;
  $('lens').classList.toggle('overflow',overflow);
  setText('lensLabel',overflow?'Disk exceeds grid':'Solar disk');
  for(let i=-Math.ceil(w/.2/unit);i<=Math.ceil(w/.2/unit);i++){
    const offset=i*.1*unit;
    const stroke=i?'#abc8fa30':'#d7e7ff66';
    line(c,cx+offset,0,cx+offset,h,stroke,.85);
    line(c,0,cy+offset,w,cy+offset,stroke,.85);
  }
  const r=d.angle*unit/2;
  // The fill changes color only within the measured limb.
  const disk=c.createRadialGradient(cx-r*.17,cy-r*.2,0,cx,cy,r);
  disk.addColorStop(0,'#fff4ae');disk.addColorStop(.65,'#ffce47');disk.addColorStop(1,'#ffab18');
  circle(c,cx,cy,r,disk);
  c.setLineDash([4,3]);
  circle(c,cx,cy,REFERENCE*unit/2,null,'#06214770',2.8);
  circle(c,cx,cy,REFERENCE*unit/2,null,'white',1.35);
  c.setLineDash([]);
  // A scale bar spanning one square, also visible on narrow displays.
  const x=w>130?8:4,y=h-(w>130?9:6);
  c.shadowColor='#081c38';c.shadowBlur=2;
  line(c,x,y,x+unit*.1,y,'#ebf3ff',1);
  for(const u of [x,x+.1*unit])line(c,u,y-2,u,y+2,'#ebf3ff',1);
  c.font='500 '+(w>130?9:8)+'px Inter,sans-serif';c.fillStyle='white';c.textAlign='left';c.fillText('0.1°',x-1,y-5);
  c.shadowBlur=0;
}
function axisTop(maxValue) {
  const target=Math.max(maxValue,REFERENCE);
  if(target<=.585) return {top:.6,divs:3};
  const step=10**Math.floor(Math.log10(target/3));
  for(const d of [1,2,2.5,3,4,5,6,8,10]) {
    const n=Math.ceil(target*1.04/(d*step));
    if(n<=4)return {top:n*d*step,divs:n};
  }
  return {top:target*1.1,divs:4};
}
function chartBounds(w,h) {
  return {x:44,y:15,width:w-65,height:h-45};
}
function tooltip(c,x,y,text,bg,fg) {
  c.font='600 11px Inter,sans-serif';
  const w=c.measureText(text).width+15;
  c.fillStyle=bg;c.beginPath();c.roundRect(x-w/2,y-10,w,21,5);c.fill();
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=fg;c.fillText(text,x,y+1);
}
let graphKey='',graphCache=null;
function drawGraph(m,d,hover) {
  const {w,h,c}=surface('graph');
  const {x:left,y:top,width:W,height:H}=chartBounds(w,h);
  const right=left+W,bottom=top+H;
  const {top:limit,divs}=axisTop(d.max);
  const x=t=>left+t*W/24,y=a=>bottom-a*H/limit;
  const key=[m.height,m.orbit,m.lat,m.diameter,w,h,c.canvas.width,c.canvas.height].join(',');
  if(graphKey!==key){
    graphCache=document.createElement('canvas');
    graphCache.width=c.canvas.width;graphCache.height=c.canvas.height;
    const b=graphCache.getContext('2d');
    b.setTransform(c.getTransform());
    b.font='460 11px Inter, sans-serif';b.fillStyle='#65768d';b.textBaseline='middle';b.textAlign='right';
    for(let i=0;i<=divs;i++) {
      const a=i*limit/divs,py=y(a);
      line(b,left,py,right,py,GRID);
      b.fillText(Number(a.toFixed(3))+'°',left-9,py);
    }
    b.textAlign='center';
    for(let i=0;i<=24;i+=w>520?3:6){
      const px=x(i);
      line(b,px,top,px,bottom,'#e8edf5');
      b.fillText(clockText(i,false),px,bottom+16);
    }
    const path=new Path2D();
    for(let i=0;i<=480;i++){
      const t=i*.05,a=measure(m,t).angle;
      if(!i)path.moveTo(x(t),y(a));else path.lineTo(x(t),y(a));
    }
    const fill=new Path2D(path);
    fill.lineTo(right,bottom);fill.lineTo(left,bottom);fill.closePath();
    const gradient=b.createLinearGradient(0,top,0,bottom);
    gradient.addColorStop(0,'#3174ff42');gradient.addColorStop(1,'#3174ff07');
    b.fillStyle=gradient;b.fill(fill);
    b.setLineDash([6,5]);
    line(b,left,y(REFERENCE),right,y(REFERENCE),GOLD,1.8);
    b.setLineDash([]);
    b.strokeStyle=BLUE;b.lineWidth=2.65;b.lineJoin='round';b.stroke(path);
    graphKey=key;
  }
  c.drawImage(graphCache,0,0,w,h);
  const px=x(d.time),py=y(d.angle);
  line(c,px,top,px,bottom,'#255dd9ad',1.45);
  circle(c,px,py,9,'#2462e924');circle(c,px,py,5.5,BLUE,'#fff',2.2);
  const ty=py<top+31?bottom-16:top+1;
  tooltip(c,clamp(px,left+6,right-6),ty,clockText(d.time,false),BLUE,'#fff');
  if(hover!=null){
    const val=measure(m,hover);
    const hx=x(hover),hy=y(val.angle);
    c.setLineDash([3,3]);line(c,hx,top,hx,bottom,'#15284290');c.setLineDash([]);
    circle(c,hx,hy,4.7,NAVY,'white',1.75);
    tooltip(c,clamp(hx,68,w-68),hy>top+23?hy-20:hy+21,clockText(hover,false)+'   '+formatAngle(val.angle),NAVY,'white');
  }
}
