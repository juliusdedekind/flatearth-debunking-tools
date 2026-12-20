'use strict';
const fmt = (n,digits=0) => (n<0 && Number(Math.abs(n).toFixed(digits))?'−':'')+
  Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:digits,maximumFractionDigits:digits});
const signed = n => (n>=.5?'+':'')+fmt(n);
const teal='#65f2dc', gold='#ffd265', ink='#061320';
function renderer(canvas,texture){
  const c=canvas.getContext('2d'),paint=reliefCache(texture);
  const palette=getComputedStyle(canvas);
  const orange=palette.getPropertyValue('--delta-orange').trim(),purple=palette.getPropertyValue('--chord').trim();
  const {clamp,add,radial,along,cities}=Geo;
  const {hypot,min,max,cos,sin,abs,PI}=Math;
  let sky,skyKey='',boxes=[],paths=[],last={};
  function line(a,b,color,lw=1){
    c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);
    c.strokeStyle=color;c.lineWidth=lw;c.stroke();
  }
  function node(p,r,fill,edge,lw=1.5){
    c.beginPath();c.arc(p[0],p[1],r,0,PI*2);
    c.fillStyle=fill;c.fill();c.strokeStyle=edge;c.lineWidth=lw;c.stroke();
  }
  function drawPath(pts,color,width,back=false,under=false,dashes=[]){
    c.beginPath();let started=false;
    for(const p of pts){
      if(p[3]!==back){started=false;continue}
      if(started)c.lineTo(p[0],p[1]);else c.moveTo(p[0],p[1]);
      started=true;
    }
    c.setLineDash(back?[4,6]:dashes);
    if(under){c.strokeStyle='#021322cf';c.lineWidth=width+2.8;c.stroke()}
    c.strokeStyle=color;c.lineWidth=width;c.stroke();c.setLineDash([]);
  }
  function poly(cam,fn,N=88){
    const pts=[];
    for(let j=0;j<=N;j++){
      const p=cam.project(fn(j/N));p.push(cam.hidden(p));pts.push(p);
    }
    return pts;
  }
  function grid(cam,model){
    const k=model.k;
    const curve=(fn,lw=1,col='#d7f1ff35')=>drawPath(poly(cam,fn,144),col,lw);
    const cap=(r,l)=>radial(PI*Geo.R*r,l,k);
    if(!k&&model.mode==='fixed'){
      // A regular kilometre grid gives the flat construction its own scale.
      const h=120000;
      for(let t=-h;t<=h;t+=2000){
        for(const swap of [true,false]){
          const p=swap?[t,h,0]:[h,t,0],q=swap?[t,-h,0]:[-h,t,0];
          line(cam.project(p),cam.project(q),t?'#a7cde51c':'#b6d7ea4a',1);
        }
      }
    }else{
      const geoGrid=model.mode==='fixed'&&k===1;
      const local=p=>geoGrid ? model.frame.map(v=>Geo.dot(p,v)) : p;
      for(let i=0;i<12;i++)curve(t=>local(cap(t,i*PI/6)),.82);
      for(let i=1;i<6;i++)curve(t=>local(cap(i/6,t*PI*2)),i===3?1.2:.82);
    }
    if(k!==1&&(k||model.mode==='map'))curve(t=>cap(1,2*PI*t),1.35,'#b7e3fbac');
  }
  function draw(canvasWidth,canvasHeight,dpr,m,view,moving){
    const w=canvasWidth,h=canvasHeight,key=[w,h,dpr].join('_');
    if(skyKey!==key){
      skyKey=key;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      sky=paintSpace(w,h,dpr); last={};
    }
    const cam=Camera.camera(m,w,h,view);
    c.setTransform(dpr,0,0,dpr,0,0);c.drawImage(sky,0,0,w,h);
    c.lineCap='round';c.lineJoin='round';
    paint(c,cam,dpr,moving);
    if(view.grid)grid(cam,m);
    const points=m.points.map(p=>cam.project(p)),small=w<520||h<385;
    const highlight=m.routes[view.selected];
    const compact=w<420;
    const other=m.other;
    if(other){
      const p=cam.project(other.point);
      points.push(p);
      if(view.circles)for(let i=0;i<3;i++){
        const circle=poly(cam,t=>add(m.points[i],radial(Geo.targets[i+3],2*PI*t,0)),220);
        drawPath(circle,i===2?'#ffc979c9':'#a3ede3a3',1.35,false,false,[3,5]);
      }
      for(const j of [0,1,2]){
        const a=points[j];
        c.setLineDash([5,6]);line(p,a,j===2?'#ffd26e99':'#9bf4ec88',1.7);c.setLineDash([]);
      }
    }
    paths=m.routes.map(r=>poly(cam,t=>along(r,t),m.k?100:50));
    const order=m.routes.filter(r=>r!==highlight).concat(highlight);
    for(const back of [true,false])for(const r of order){
      const selected=r===highlight,lw=selected?(small?3.3:4.1):(small?1.85:2.35);
      drawPath(paths[r.id],selected?(back?'#ffdb93bd':gold):(back?'#8ce2df9f':teal),back?lw*.73:lw,back,true);
    }
    // Orthographic projection preserves straight segments. Show the chord
    // through the surface, even when the globe would normally hide it.
    const a=points[highlight.i],b=points[highlight.j];
    const chordPoint=t=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
    if(view.debug){
      c.setLineDash([.6,small?6:8]);
      line(a,b,'#160928',small?4.5:5.5);
      line(a,b,purple,small?2.6:3.3);
      c.setLineDash([]);
    }
    // Place the name tags before route badges. Rank candidates against already
    // placed labels, nearby nodes and sampled route points, as in Facing South.
    const obstacles=paths.flatMap(p=>p.filter((x,i)=>i%5===0));
    if(view.debug)for(let i=1;i<20;i++)obstacles.push(chordPoint(i/20));
    boxes=[];
    const labels=[];
    const font=(px,weight=600)=>weight+' '+px+'px "Segoe UI",Arial,sans-serif';
    const inside=(p,extra=2)=>p[0]>-extra&&p[1]>-extra&&p[0]<w+extra&&p[1]<h+extra;
    function choose(id,bw,bh,opts,extra){
      let best=Infinity,box;
      for(let i=0;i<opts.length;i++){
        const [p,dx,dy,cost]=opts[i];
        if(!inside(p))continue;
        const x=clamp(p[0]+dx,5+bw/2,w-5-bw/2),y=clamp(p[1]+dy,6+bh/2,h-6-bh/2);
        let score=cost+Math.abs(x-p[0]-dx)+Math.abs(y-p[1]-dy);
        if(last[id]===i)score-=6;
        for(const b of boxes)if(abs(x-b.x)<(bw+b.w)/2+4&&abs(y-b.y)<(bh+b.h)/2+4)score+=5000;
        for(const q of points)if(abs(x-q[0])<bw/2+8&&abs(y-q[1])<bh/2+8)score+=850;
        for(const q of obstacles)if(abs(x-q[0])<bw/2+1&&abs(y-q[1])<bh/2+1)score+=extra;
        // Allow space for the overlaid zoom and reset controls.
        if(x+bw/2>w-(small?48:56)&&y+bh/2>h-(small?109:128))score+=1800;
        if(score<best){best=score;box={x,y,w:bw,h:bh,p,i}}
      }
      // When the projected routes converge, move the label farther away
      // with a leader line instead of hiding it behind another badge.
      if(box && best>=850){
        const anchor=box.p;
        for(let y=bh/2+7;y<=h-bh/2-5;y+=9)for(let x=bw/2+6;x<=w-bw/2-5;x+=10){
          const cost=hypot(x-anchor[0],y-anchor[1]);
          if(cost>=best||x+bw/2>w-54&&y+bh/2>h-130)continue;
          if(boxes.some(b=>abs(x-b.x)<(bw+b.w)/2+4&&abs(y-b.y)<(bh+b.h)/2+4))continue;
          if(points.some(q=>abs(x-q[0])<bw/2+8&&abs(y-q[1])<bh/2+8))continue;
          best=cost;box={x,y,w:bw,h:bh,p:anchor,i:-1};
        }
      }
      if(!box||best>=4900)return null;
      last[id]=box.i;boxes.push(box);return box;
    }
    for(let i=0;i<points.length;i++){
      const p=points[i],alt=i===4,sel=i===highlight.i||i===highlight.j;
      if(!inside(p))continue;
      const title=alt?'Other location':(compact&&view.labels?cities[i].code:cities[i].name);
      const prefix=alt?fmt(other.length)+' km   ':'',sub=alt?'Δ '+signed(other.delta):'';
      const style=font(small?11.5:13.5,650),style2=font(11);
      c.font=style2;const nameWidth=alt?c.measureText(prefix).width:0,subWidth=alt?c.measureText(sub).width:0;
      c.font=style;const bw=max(c.measureText(title).width,nameWidth+subWidth)+(small?13:18),bh=alt?40:small?22:26;
      const opts=[],sign=p[0]<w/2?-1:1,dy=p[1]<h/2?-1:1;
      for(let d=0;d<=2;d++)for(const side of [sign,0,-sign])for(const dir of [dy,0,-dy]){
        if(!dir&&!side)continue;
        opts.push([p,side*(bw/2+10+d*11),dir*(bh/2+10+d*11),d*16+(side===0?0:6)+(dir===dy?0:4)]);
      }
      const box=choose('p'+i,bw,bh,opts,9);
      if(box)labels.push(Object.assign(box,{title,style,style2,prefix,sub,nameWidth,subWidth,city:true,sel,alt,back:cam.hidden(p)}));
    }
    for(const r of order.slice().reverse()){
      const sel=r===highlight;
      if(!view.labels&&!sel)continue;
      const title=fmt(r.length)+' km',sub='Δ '+signed(r.delta);
      const style=font(small?11:12.5,600),style2=font(small?10.5:12,600);
      c.font=style;const nameWidth=c.measureText(title).width;
      c.font=style2;const subWidth=c.measureText(sub).width;
      const stack=small||Math.abs(r.delta)>=1000;
      const bw=stack?Math.max(nameWidth,subWidth)+14:nameWidth+subWidth+23,bh=stack?(small?33:39):(small?21:26);
      const pts=paths[r.id],opts=[];
      for(const t of [.5,.41,.59,.32,.68,.23,.77,.14,.86,.06,.94]){
        const i=Math.round((pts.length-1)*t),p=pts[i],next=pts[i+1];
        const angle=Math.atan2(next[1]-p[1],next[0]-p[0]);
        for(const z of [0,1,-1,2,-2,3,-3]){
          opts.push([p,-sin(angle)*z*(bw/2+6),cos(angle)*z*(bh/2+6),
            abs(t-.5)*90+abs(z)*18+(p[3]?12:0)]);
        }
      }
      const box=choose('r'+r.id,bw,bh,opts,1);
      if(box)labels.push(Object.assign(box,{route:r.id,title,style,style2,sub,sel,stack,nameWidth,subWidth,back:box.p[3]}));
      if(sel&&view.debug){
        const title='3D · '+fmt(r.chord)+' km',opts=[];
        c.font=style;
        const width=c.measureText(title).width+14,height=small?22:26;
        const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
        for(const t of [.5,.38,.62,.26,.74,.14,.86]){
          const p=chordPoint(t);
          for(const z of [0,1,-1,2,-2]){
            opts.push([p,-sin(angle)*z*(width/2+4),cos(angle)*z*(height/2+4),
              abs(t-.5)*90+abs(z)*16]);
          }
        }
        const box=choose('chord',width,height,opts,1);
        if(box)labels.push(Object.assign(box,{route:r.id,title,style,chord:true}));
      }
    }
    for(const {x,y,w:bw,h:bh,p,sel,chord} of labels){
      const q=[clamp(p[0],x-bw/2+3,x+bw/2-3),clamp(p[1],y-bh/2+3,y+bh/2-3)];
      if(hypot(p[0]-q[0],p[1]-q[1])>4){
        line(p,q,'#021120ce',3);line(p,q,chord?purple:sel?gold:'#bdd8ec',1);
      }
    }
    for(let i=0;i<points.length;i++){
      const p=points[i],alt=i===4,sel=i===highlight.i||i===highlight.j;
      const tone=sel?gold:teal;
      if(sel)node(p,small?9:11,'#ffdd6a38','#ffe69e6b',1);
      node(p,small?4.8:6,alt?ink:tone,alt?teal:ink,2);
    }
    c.textAlign='center';c.textBaseline='middle';
    for(const tag of labels){
      const {x,y,w:bw,h:bh,sel,city,title,sub,alt,stack,style,style2,back,chord}=tag;
      c.beginPath();c.roundRect(x-bw/2,y-bh/2,bw,bh,city?6:5);
      if(chord){
        c.fillStyle='#211533';c.fill();
        c.strokeStyle=purple;c.lineWidth=1.2;c.stroke();
        c.font=style;c.fillStyle=purple;c.fillText(title,x,y+.5);
        continue;
      }
      c.fillStyle=city?'#071421f5':sel?'#342a17fa':'#061624ee';c.fill();
      c.strokeStyle=sel?gold:city?'#a3c3d5bd':'#61dccf7a';c.lineWidth=sel?1.3:1;
      if(back)c.setLineDash([3,3]);c.stroke();c.setLineDash([]);
      c.font=style;c.fillStyle=city?(back?'#c1d5e3':'#fff'):sel?gold:'#edfafa';
      c.fillText(title,x-(city||stack?0:tag.subWidth/2+4),y+.5-(alt||stack?bh*.215:0));
      if(sub){
        const baseline=y+.5+(alt||stack?bh*.215:0);
        c.font=style2;
        if(alt)c.fillText(tag.prefix,x-tag.subWidth/2,baseline);
        c.fillStyle=orange;
        c.fillText(sub,x+(stack?0:tag.nameWidth/2+(alt?0:4)),baseline);
      }
    }
  }
  function pick(x,y){
    for(const b of boxes)if(abs(x-b.x)<b.w/2+3&&abs(y-b.y)<b.h/2+3)return b.route??-1;
    let found=-1,minDist=12;
    paths.forEach((pts,id)=>{
      for(let j=1;j<pts.length;j++){
        const a=pts[j-1],b=pts[j],dx=b[0]-a[0],dy=b[1]-a[1];
        const f=Geo.clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);
        const d=Math.hypot(x-a[0]-dx*f,y-a[1]-dy*f);
        if(d<minDist){found=id;minDist=d}
      }
    });
    return found;
  }
  return {draw,pick};
}
