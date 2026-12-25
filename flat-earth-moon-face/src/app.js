let gfx, solution, view, hits=[], lastBase='', needsDraw=true, pointer=null, detailImage;
const {DEG,clamp,transform,world,normalToImage,rayNormal}=Model;
const {path,dotAt}=MapScene;
const landmarks=[
  ['Tycho',-43.30,-11.22],['Copernicus',9.62,-20.08],['M. Crisium',16.18,59.10],
  ['Korolev',-4.19,-157.41],['Tsiolkovskiy',-20.38,128.97],['Plato',51.62,-9.38],
  ['Clavius',-58.78,-14.19],['Orientale',-19.4,-92.8],['Apollo',-35.69,-151.48]
].map(([name,lat,lon])=>({name,n:Model.normal(lat,lon)}));
function invalidate(){needsDraw=true;}
function textAt(id,s){if($(id).textContent!==s)$(id).textContent=s;}
function drawMap() {
  const area=canvasSpace($('map'));
  if(!area)return;
  const {w,h,ctx}=area;
  view=MapScene.viewFor(w,h,p,cam);
  const key=[w,h,view.r,view.cx,view.cy,view.pitch,view.yaw,ui.mapGrid,window.devicePixelRatio].join(',');
  if(lastBase!==key) {
    const base=canvasSpace($('mapBase'));
    MapScene.space(base.ctx,w,h);
    gfx.disk(base.ctx,view,ui.mapGrid);lastBase=key;
  }
  hits=MapScene.draw(ctx,view,solution,p,ui,gfx);
}
function labels(ctx,x,y,r,basis,k,large) {
  if(!ui.landmarks||r<20)return;
  const placed=[];
  for(const {name,n} of landmarks){
    const hit=normalToImage(transform(basis,world(solution.frame,n)),k);
    if(!hit)continue;
    const px=x+r*hit[0],py=y-r*hit[1];
    dotAt(ctx,px,py,large?3:2,'#5dfaff','#05121a',1.25);
    const font=large?12:9;
    ctx.font=`600 ${font}px Inter,sans-serif`;
    const width=ctx.measureText(name).width;
    const tx=px+(px>x?-width-5:5),ty=py-5;
    if(placed.some(([xx,yy,ww])=>Math.abs(yy-ty)<font+3 && xx<tx+width && xx+ww>tx))continue;
    placed.push([tx,ty,width]);
    ctx.lineWidth=2.8;ctx.strokeStyle='#02101cea';ctx.fillStyle='#efffff';
    ctx.textAlign='left';ctx.strokeText(name,tx,ty);ctx.fillText(name,tx,ty);
  }
}
function observerImage(canvas,v,large=false){
  const area=canvasSpace(canvas);
  if(!area)return;
  const {w,h,ctx}=area;
  const x=w/2,y=h/2,edge=Math.min(w,h-(large?45:0))/2;
  const r=edge*scaling.fraction(v), basis=v.camera;
  const d=edge*.98, tick=Math.min(9,edge*.07);
  for(let i=0;i<4;i++){
    ctx.save();ctx.translate(x,y);ctx.rotate(i*Math.PI/2);
    path(ctx,[d-tick,0],[d,0],'#526375',1.2);
    ctx.restore();
  }
  gfx.ball(ctx,x,y,r,solution,basis,v.k,{lit:!ui.full,grid:ui.grid});
  labels(ctx,x,y,r,basis,v.k,large);
  if(large)detailImage={x,y,r,basis,k:v.k};
}
function choosePair(i) {
  ui.pair=ui.pair===i?null:i;
  if(ui.pair!==null) {
    // Center the selected great-circle arc in the inspector, leaving body orientation alone.
    const {a,b}=solution.pairs[ui.pair];
    const n=Model.unit(Model.add(a.camera[2],b.camera[2]));
    inspector={yaw:Math.atan2(n[0],-n[1]),pitch:Math.asin(clamp(n[2],-1,1))};
  }
  invalidate();
}
function insetImage(canvas,large=false) {
  const area=canvasSpace(canvas);
  if(!area)return;
  const {w,h,ctx}=area, x=w/2,y=h/2,r=Math.min(w,h)*.398;
  const basis=Model.camera(inspector.yaw,inspector.pitch);
  const pair=solution.pairs[ui.pair];
  const visible=pair?[pair.a,pair.b]:solution.views;
  const pointers=visible.map(o=>{
    const [a,b,c]=transform(basis,o.camera[2]);
    const f=1.25;
    const end=[x+a*r*f,y-b*r*f];
    return {a,b,c,o,end};
  });
  for(const {c,end,o} of pointers)if(c<0)path(ctx,[x,y],end,o.color,2,[3,3]);
  gfx.ball(ctx,x,y,r,{...solution,views:visible},basis,0,{caps:ui.caps,grid:ui.grid,shade:true});
  if(pair){
    const [a,b]=visible.map(o=>o.camera[2]);
    let prev=null;
    ctx.beginPath();
    for(let i=0;i<=80;i++){
      const n=Model.unit(Model.add(Model.mul(a,80-i),Model.mul(b,i)));
      const [u,v,z]=transform(basis,n);
      if(z<0){prev=null;continue;}
      const point=[x+r*u,y-r*v];
      if(prev)ctx.lineTo(...point);else ctx.moveTo(...point);
      prev=point;
    }
    ctx.strokeStyle='#06131f';ctx.lineWidth=3;ctx.stroke();
    ctx.strokeStyle='#fff';ctx.lineWidth=1.4;ctx.stroke();
  }
  labels(ctx,x,y,r,basis,0,large);
  for(const {a,b,c,o,end} of pointers) {
    if(c<0)continue;
    const dot=[x+r*a,y-r*b];
    path(ctx,dot,end,o.color,2.1);
    dotAt(ctx,...dot,large?5:3.7,o.color,'#061119',1.4);
    if(large){
      ctx.font='600 12px Inter,sans-serif';ctx.textAlign=a>0?'right':'left';
      ctx.strokeStyle='#07101c';ctx.lineWidth=3;ctx.fillStyle=o.color;
      ctx.strokeText(o.name,end[0],end[1]-4);ctx.fillText(o.name,end[0],end[1]-4);
    }
  }
  if(large) detailImage={x,y,r,basis,k:0};
}
let scaling;
function drawCards() {
  for(const v of solution.views) {
    const id=v.id;
    textAt('d'+id,number(v.d)+' mi');
    textAt('el'+id,fixed(v.el)+'°');
    textAt('az'+id,compass(v.az));
    textAt('size'+id,angular(v));
    textAt('face'+id,coords(v.center));
    observerImage($('portrait'+id),v);
  }
  $('scaleNote').hidden=ui.normalized&&ui.full;
  textAt('scaleNote',[!ui.normalized&&`${fixed(scaling.fov)}° field`,!ui.full&&'Directional sunlight'].filter(Boolean).join('  ·  '));
}
function drawPairs() {
  const pairs=solution.pairs;
  const key=solution.views.map(o=>o.name+o.id).join();
  if($('pairs').dataset.key!==key) {
    $('pairs').dataset.key=key;
    $('pairs').innerHTML=pairs.length?`<div class="pair"><span>Select a pair</span><span>Separation</span><span title="Fraction of the entire Moon visible to both">Shared*</span></div>`+
      pairs.map(({a,b},i)=>`<button class="pair" data-pair="${i}" title="Isolate ${a.name} and ${b.name}"><span>${pin(a)}${a.name} · ${pin(b)}${b.name}</span><span id="separation${i}"></span><span id="shared${i}"></span></button>`).join('')+
      '<div class="help">* Percentage of the entire lunar surface.</div>':'<p class="help">Add an observer to compare sightlines.</p>';
  }
  all('[data-pair]').forEach(row=>row.setAttribute('aria-pressed',+row.dataset.pair===ui.pair));
  pairs.forEach(({separation,percent},i)=>{
    textAt('separation'+i,fixed(separation,2)+'°');
    textAt('shared'+i,fixed(percent,2)+'%');
  });
}
function readSurface() {
  const data=detailImage;
  let msg=ui.inspect==='inset'?'Drag to rotate · Point to identify terrain':'Point to identify terrain';
  if(data && pointer) {
    const n=rayNormal((pointer.x-data.x)/data.r,(data.y-pointer.y)/data.r,data.k);
    if(n){
      const dir=world(data.basis,n);
      const face=transform(solution.frame,dir);
      const pair=ui.inspect==='inset'&&solution.pairs[ui.pair];
      const observers=(pair?[pair.a,pair.b]:solution.views).filter(o=>Model.dot(o.camera[2],dir)>=o.k).map(o=>o.name);
      msg=coords(Model.selenographic(face),2)+' · Visible to '+(observers.join(', ')||'no observers');
    }
  }
  textAt('readout',msg);
}
function openInspection(id) {
  ui.inspect=id;const inset=id==='inset';
  const v=solution.views.find(o=>o.id===id);
  $('inspectTitle').innerHTML=inset?icon('moon')+'Moon inspector':pin(v)+v.name+' view';
  $('inspectSettings').innerHTML=`<div class="row">${toggle('grid','Lunar grid')}${toggle('landmarks','Landmarks')}${inset?toggle('caps','Visibility'):toggle('full','Full illumination')+toggle('normalized','Normalized')}</div><p id="inspectNote"></p>`;
  $('detail').style.cursor=inset?'grab':'crosshair';
  $('detail').setAttribute('aria-label',inset?'Rotate Moon with pointer or arrow keys':v.name+' lunar view');
  pointer=null;detailImage=null;
  $('inspection').showModal();invalidate();
}
function drawDetail() {
  if(ui.inspect==='inset') {
    insetImage($('detail'),true);
    const pair=solution.pairs[ui.pair];
    textAt('inspectNote',pair?`${pair.a.name} / ${pair.b.name} · ${fixed(pair.separation,2)}° apart · ${fixed(pair.percent,2)}% of the Moon shared`:ui.caps?'Colors show visible regions. Hatching marks areas shared by two or more observers. Dots mark facing points.':'Colored dots mark facing points. Drag to see the opposite side.');
  } else {
    const v=solution.views.find(o=>o.id===ui.inspect);
    observerImage($('detail'),v,true);
    textAt('inspectNote',`${coords(v.center,2)} · ${angular(v)} · ${v.roll===null?'Pole on axis':'North '+fixed(v.roll)+'° from up'} · ${ui.normalized?'Normalized':fixed(scaling.fov)+'° field'}`);
  }
  readSurface();
}
function snapshot(){
  const s=Model.solve(p,observers);
  const scale=Model.sizeScale(s.views,ui.normalized);
  const data={
    model:'Lunar Parallax 1.0',
    units:{distance:'mi',time:'h since day 1 at 00:00:00',angle:'deg',rate:'deg/h',longitude:'positive east'},
    parameters:p, earthRadius:Model.R, observers,
    lighting:ui.full?'uniform albedo':'directional', sunDirection:Model.sun,
    normalized:ui.normalized, sharedFov:ui.normalized?null:scale.fov,
    moon:{center:s.center, radius:s.radius, phase:s.phase/DEG, axisRate:Model.rate(p), bodyAxes:s.frame},
    observations:s.views.map(v=>({
      id:v.id, name:v.name, position:v.pos, toMoon:v.line, distance:v.d,
      azimuth:v.az, elevation:v.el, angularDiameter:v.diameter,
      lunarFacingPoint:v.center, northClockwise:v.roll, cameraAxes:v.camera,
      visibleFraction:(1-v.k)/2, imageDiameterFraction:scale.fraction(v)
    })),
    pairs:s.pairs.map(({a,b,separation,percent})=>({
      observerIds:[a.id,b.id], separation, sharedFractionOfWholeSphere:percent/100
    }))
  };
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const link=document.createElement('a');
  link.href=url;link.download='lunar-parallax-day-'+(1+Math.floor(p.time/24))+'-'+clockText(clockSecs()).replaceAll(':','')+'.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function updateMath(){
  const vec=v=>'('+v.map(n=>fixed(n,2)).join(', ')+')';
  let lines=[`Day ${Math.floor(p.time/24)+1} · ${clockText(clockSecs())} · ${fixed(p.time,5)} h`,
   `Moon M = ${vec(solution.center)} mi`,
   `θ = ${fixed(solution.phase/DEG,2)}°   ω = ${fixed(Model.rate(p),3)}°/h`];
  for(const o of solution.views){
    lines.push(`\n${o.name}   ${coords(o,4)}`,`O = ${vec(o.pos)} mi`,
      `M − O = ${vec(o.line)} mi`,`d = ${fixed(o.d,3)} mi   h/d = ${fixed(p.altitude/o.d,5)}`,
      `Elevation ${fixed(o.el,3)}°   Bearing ${compass(o.az)}`,
      `2 asin(${solution.radius}/${fixed(o.d,2)}) = ${fixed(o.diameter,5)}°`,
      `Center ${coords(o.center,3)}   North ${o.roll==null?'undefined':fixed(o.roll,2)+'°'}`,
      `Visible surface ${fixed((1-o.k)*50,3)}%`);
  }
  lines.push('');
  for(const {a,b,separation,percent} of solution.pairs)lines.push(`${a.name} / ${b.name} · ${fixed(separation,3)}° · ${fixed(percent,2)}% shared`);
  textAt('numbers',lines.join('\n'));
}
function draw() {
  solution=Model.solve(p,observers);
  scaling=Model.sizeScale(solution.views,ui.normalized);
  const secs=clockSecs();
  for(const name of ['scrub','inspectTime']) {
    $(name).value=secs;fillRange($(name));
  }
  textAt('clock',clockText(secs));textAt('inspectClock',clockText(secs));
  $('clock').title='Day '+(1+Math.floor(p.time/24));
  drawMap();
  if(!$('overview').classList.contains('expanded')){
    drawCards();
    if(ui.tab==='analysis'){insetImage($('inset'));drawPairs();}
  }
  if($('about').open)updateMath();
  if($('inspection').open)drawDetail();
}
function locationOn(e,el) {
  const b=el.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top};
}
function zoom(factor,x=view.width/2,y=view.height/2){
  const next=clamp(cam.zoom*factor,.45,5),ratio=next/cam.zoom;
  cam.panX=clamp(cam.panX+(x-view.cx)*(1-ratio)/view.width,-2,2);
  cam.panY=clamp(cam.panY+(y-view.cy)*(1-ratio)/view.height,-2,2);
  cam.zoom=next;invalidate();
}
function initMap() {
  const el=$('map'), points=new Map();
  let drag, pinch=0;
  function hitAt(x,y){
    return hits.find(({p})=>Math.hypot(x-p[0],y-p[1])<16)||
      hits.find(({box:b})=>b&&x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3]);
  }
  function spread(){
    const [a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y);
  }
  function orbit(dx,dy) {
    cam.yaw-=dx;cam.pitch=clamp((cam.pitch??view.pitch)+dy,5*DEG,Math.PI/2);invalidate();
  }
  el.oncontextmenu=e=>e.preventDefault();
  el.onpointerdown=e=>{
    if(!view)return;
    const pt=locationOn(e,el);
    el.setPointerCapture(e.pointerId);
    points.set(e.pointerId,pt);
    if(points.size>1){pinch=spread();drag=null;ui.drag=null;return;}
    const hit=hitAt(pt.x,pt.y);
    const observer=hit&&observers.find(o=>o.id===hit.o.id);
    drag={...pt,observer,dx:hit?hit.p[0]-pt.x:0,dy:hit?hit.p[1]-pt.y:0,
      pan:e.shiftKey||e.button!==0};
    ui.drag=observer?.id??null;invalidate();
  };
  el.onpointermove=e=>{
    const pt=locationOn(e,el);
    if(!points.has(e.pointerId)){el.style.cursor=hitAt(pt.x,pt.y)?'move':'grab';return;}
    points.set(e.pointerId,pt);
    if(points.size>1){
      const d=spread();
      if(d>0&&pinch>0)zoom(d/pinch);
      pinch=d;return;
    }
    if(!drag)return;
    const dx=pt.x-drag.x,dy=pt.y-drag.y;
    if(drag.observer)moveObserver(drag.observer,view.unproject(pt.x+drag.dx,pt.y+drag.dy));
    else if(drag.pan){
      cam.panX=clamp(cam.panX+dx/view.width,-2,2);cam.panY=clamp(cam.panY+dy/view.height,-2,2);
    } else orbit(dx*.008,dy*.006);
    drag.x=pt.x;drag.y=pt.y;invalidate();
  };
  el.onlostpointercapture=e=>{points.delete(e.pointerId);drag=null;ui.drag=null;invalidate();};
  el.addEventListener('wheel',e=>{
    if(!view)return;
    e.preventDefault();const {x,y}=locationOn(e,el);zoom(Math.exp(-e.deltaY*.0012),x,y);
  },{passive:false});
  $('zoomIn').onclick=()=>zoom(1.22);$('zoomOut').onclick=()=>zoom(1/1.22);
  $('home').onclick=()=>{cam=initialCamera();invalidate();};
  el.onkeydown=e=>{
    if(e.key==='Home')$('home').click();
    if(e.key==='+'||e.key==='=')zoom(1.2);
    if(e.key==='-')zoom(1/1.2);
    if(e.key.startsWith('Arrow')){
      e.preventDefault();orbit((e.key==='ArrowRight')*.1-(e.key==='ArrowLeft')*.1,(e.key==='ArrowUp')*.08-(e.key==='ArrowDown')*.08);
    }
  };
  for(const canvas of [$('inset'),$('detail')]) {
    let origin;
    const rotate=(dx,dy)=>{
      inspector.yaw-=dx;inspector.pitch=clamp(inspector.pitch+dy,-Math.PI/2,Math.PI/2);invalidate();
    };
    canvas.onpointerdown=e=>{
      canvas.setPointerCapture(e.pointerId);origin=locationOn(e,canvas);
    };
    canvas.onpointermove=e=>{
      const pt=locationOn(e,canvas);
      if(canvas.id==='detail'){pointer=pt;readSurface();}
      if(!origin||(canvas.id==='detail'&&ui.inspect!=='inset'))return;
      rotate((pt.x-origin.x)*.014,(pt.y-origin.y)*.014);origin=pt;
    };
    canvas.onpointerleave=()=>{pointer=null;readSurface();};
    canvas.onlostpointercapture=()=>origin=null;
    canvas.onkeydown=e=>{
      if(e.key.startsWith('Arrow')&&(canvas.id==='inset'||ui.inspect==='inset')){
        e.preventDefault();rotate((e.key==='ArrowRight')*.15-(e.key==='ArrowLeft')*.15,(e.key==='ArrowUp')*.15-(e.key==='ArrowDown')*.15);
      }
    };
  }
}
let lastTime;
function tick(time){
  if(lastTime!==undefined && ui.playing && !document.hidden){
    p.time+=Math.min(time-lastTime,500)*p.speed/10000;
    needsDraw=true;
  }
  lastTime=time;
  if(needsDraw){needsDraw=false;draw();}
  requestAnimationFrame(tick);
}
async function start(){
  const images={};
  await Promise.all(Object.entries(assets).map(async ([key,url])=>{
    const img=new Image();img.src=url;await img.decode();images[key]=img;
  }));
  gfx=Graphics.start(images);
  initControls();initMap();$('snapshot').onclick=snapshot;
  const ro=new ResizeObserver(invalidate);
  for(const el of [$('overview'),$('cards'),$('inset'),$('detail')])ro.observe(el);
  document.fonts.ready.then(invalidate);
  document.addEventListener('visibilitychange',()=>{lastTime=undefined;invalidate();});
  window.addEventListener('resize',invalidate);
  draw();
  $('loading').hidden=true;
  requestAnimationFrame(tick);
}
start().catch(error=>{console.error(error);$('loading').textContent=error.message;});
