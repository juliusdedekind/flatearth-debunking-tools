// Orthographic overview. The mapping and inverse use exactly the same camera.
const MapScene = (() => {
  const {DEG,rim,clamp,dot,geo,point,camera,mul,add}=Model;
  const tau=Math.PI*2;
  function viewFor(w,h,p,cam) {
    const yaw=cam.yaw, pitch=cam.pitch??clamp(Math.atan(h/w*.81),.25,.60);
    const sn=Math.sin(pitch), cs=Math.cos(pitch);
    // Fit the whole orbit, including the sphere, so motion alone never changes scale.
    const top=Math.max(sn*rim,p.altitude*cs+sn*p.orbit+p.diameter/2);
    const margin=w<600?20:30;
    const scale=Math.min((w-margin*2)/(2*Math.max(rim,p.orbit+p.diameter/2)),
                         (h-margin*2)/(top+rim*sn))*cam.zoom;
    const r=rim*scale;
    const cx=w/2+cam.panX*w,cy=h/2+(top-rim*sn)*scale/2+cam.panY*h;
    const basis=camera(yaw,pitch);
    function project(pos) {return [cx+dot(basis[0],pos)*scale,cy-dot(basis[1],pos)*scale];}
    function unproject(x,y) {
      const dx=(x-cx)/scale,dy=(cy-y)/scale/sn;
      return geo([dx*Math.cos(yaw)-dy*Math.sin(yaw),dx*Math.sin(yaw)+dy*Math.cos(yaw)]);
    }
    return {width:w,height:h,cx,cy,r,scale,yaw,pitch,basis,project,unproject};
  }
  function space(ctx,w,h) {
    // A seeded background, never used as an angular reference.
    let seed=11;
    const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
    ctx.fillStyle='#040810';ctx.fillRect(0,0,w,h);
    function cloud(x,y,r,color){
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color);g.addColorStop(1,'transparent');
      ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
    }
    ctx.globalCompositeOperation='lighter';
    cloud(.5*w,.5*h,w*.6,'#0a1b36');
    for(let i=0;i<150;i++){
      const x=rand(),y=(x*.76+.06)+(rand()+rand()-1)*.55;
      cloud(x*w,y*h,(.03+rand()*.16)*w,i%2?'#09173216':'#14244414');
    }
    for(let i=0;i<w*h/155;i++){
      const x=rand()*w,y=rand()*h,level=rand()**5;
      const a=rand()*.55+.12;
      ctx.globalAlpha=a;
      ctx.fillStyle=i%5?'#b5d4ff':'#fff2de';
      ctx.beginPath();ctx.arc(x,y,.26+level*.63,0,tau);ctx.fill();
      if(level>.96)cloud(x,y,3+rand()*4,'#86beff45');
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
  function path(ctx,a,b,color,width=1,dash=[]) {
    ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
  }
  function dotAt(ctx,x,y,r,fill,stroke='',width=1) {
    ctx.beginPath();ctx.arc(x,y,r,0,tau);
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  function marker(ctx,x,y,color,active=false) {
    dotAt(ctx,x,y,active?16:12,color+'32',color+'8c');
    ctx.shadowBlur=10;ctx.shadowColor=color;
    dotAt(ctx,x,y,6.1,color,'#f6fcff',1.65);
    ctx.shadowBlur=0;
  }
  function drawLabel(ctx,o,x,y,w,h,used,small) {
    ctx.font=`650 ${small?11:13}px Inter, sans-serif`;
    const width=Math.round(ctx.measureText(o.name).width)+(small?14:21), height=small?21:26;
    const left=x<w*.43;
    const candidates=[[left?-1:1,0],[left?1:-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1],[0,2],[0,-2]];
    let xx,yy;
    for (const [dir,side] of candidates){
      xx=clamp(x+(dir>0?15:dir<0?-width-15:-width/2),4,w-width-4);
      yy=clamp(y+side*(height+6)-height/2,5,h-height-5);
      if(used.every(([l,t,r,b])=>xx>r+3||xx+width<l-3||yy>b+3||yy+height<t-3))break;
    }
    const box=[xx,yy,xx+width,yy+height];
    used.push(box);
    ctx.beginPath();ctx.roundRect(xx,yy,width,height,6);
    ctx.fillStyle='#05101af0';ctx.fill();ctx.strokeStyle=o.color+'9e';ctx.lineWidth=1;ctx.stroke();
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=o.color;
    ctx.fillText(o.name,xx+width/2,yy+height/2+.5);
    return box;
  }
  function draw(ctx,view,sol,p,ui,gfx) {
    const {project,scale,width:w,height:h,cx,cy}=view;
    const {center,views,radius}=sol;
    const m=project(center), ground=project([center[0],center[1],0]), r=radius*scale;
    const points=views.map(o=>({o,p:project(o.pos)}));
    if(ui.orbit && p.orbit>0) {
      const [x,y]=project([0,0,p.altitude]);
      ctx.beginPath();ctx.ellipse(x,y,p.orbit*scale,p.orbit*scale*Math.sin(view.pitch),0,0,tau);
      ctx.lineWidth=1.35;ctx.strokeStyle='#bedfffbb';ctx.setLineDash([5,5]);ctx.stroke();ctx.setLineDash([]);
    }
    if(ui.drop){
      path(ctx,m,ground,'#e1e9f7bb',1.2,[4,5]);
      dotAt(ctx,...ground,4,'#0c1d2c','#e9f5ff',1.3);
    }
    if(ui.lines){
      for(const {p:[x,y],o} of points) {
        const end=[x,y];
        path(ctx,end,m,'#00061366',3);
        ctx.shadowColor=o.color;ctx.shadowBlur=5;
        path(ctx,end,m,o.color,1.85);ctx.shadowBlur=0;
        if(ui.tab==='analysis'){
          const a=Math.atan2(m[1]-y,m[0]-x);
          ctx.save();ctx.translate((x+m[0])*.5,(y+m[1])*.5);ctx.rotate(a);
          ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(-5,-4);ctx.lineTo(-5,4);
          ctx.fillStyle=o.color;ctx.fill();ctx.restore();
        }
      }
    }
    if(r>1){
      const g=ctx.createRadialGradient(...m,r*.86,...m,r*2.3);
      g.addColorStop(0,'#d1e6ff44');g.addColorStop(.35,'#aacfff12');g.addColorStop(1,'#aacfff00');
      dotAt(ctx,...m,r*2.3,g);
    }
    gfx.ball(ctx,...m,r,sol,view.basis,0,{lit:!ui.full,shade:true,grid:ui.grid});
    if(r<3) dotAt(ctx,...m,4,'','#cfe9ff');
    const used=points.map(({p:[x,y]})=>[x-9,y-9,x+9,y+9]);
    used.push([m[0]-r,m[1]-r,m[0]+r,m[1]+r]);
    for(const pt of points) {
      const {p:[x,y],o}=pt;
      marker(ctx,x,y,o.color,ui.drag===o.id);
      if(ui.labels && x>-8&&x<w+8&&y>-8&&y<h+8)
        pt.box=drawLabel(ctx,o,x,y,w,h,used,w<600);
    }
    return points;
  }
  return {viewFor,space,draw,dotAt,path};
})();
