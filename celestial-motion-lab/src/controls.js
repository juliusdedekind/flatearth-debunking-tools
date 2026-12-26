function pause(){
  playing=false;
  $("play").textContent=state.f===0||state.f===1?"▶　Start exposure":"▶　Resume";
}
function tick(time){
  if(!playing)return;
  if(!lastTime)lastTime=time;
  if(time-lastTime>=(reduced.matches?180:30)){
    state.f=min(1,state.f+(time-lastTime)*state.rate/20000);lastTime=time;
    if(state.f===1)pause();
    draw();
  }
  if(playing)requestAnimationFrame(tick);
}
function scrub(f){
  state.f=clamp(f,0,1);pause();draw();
}
function selectStar(id){
  if(!catalog.has(id))return;
  state.selected=id;$("starMessage").textContent="";
  update();
}
function siteChange(site){
  state.site=[...site];update("site");
}
function changePhysics(){
  const cleared=!!state.fit;
  state.fit=null;state.baseline=false;
  update("sky");
  if(cleared)warning("Parameters changed. Fit cleared. Choose Match sky at start to refit.");
}
function readNumber(el){
  if(!el.value||!el.checkValidity()||!Number.isFinite(+el.value)){
    sync();warning("Check the range and increment for this value. Previous settings kept.");return null;
  }
  return +el.value;
}
function bind(){
  for(const [key,target] of [["quickModel","model"],["quickCamera","cameraPanel"]]){
    $(key).onclick=()=>{
      $(target).open=true;
      $(target).querySelector("summary").focus({preventScroll:true});
      $(target).scrollIntoView({block:"start"});
    };
  }
  const groups=Object.entries(siteGroups).map(([region,points])=>{
    const group=document.createElement("optgroup");
    group.label=region;
    group.append(...Object.keys(points).map(name=>new Option(name,name)));
    return group;
  });
  $("site").replaceChildren(...groups,new Option("Custom site","Custom site"));
  $("known").replaceChildren(...Object.values(names).map(k=>new Option(k,k)));
  $("multi").innerHTML='<label><input type="checkbox" id="daylight">Realistic visibility · approximate daylight</label><p>Geometric by default. Daylight fades stars between solar altitudes −18° and 0° using the same globe Sun for both skies. No weather or moonlight.</p>'+
    cities.map((city,j)=>'<h3 id="city'+j+'"></h3><div class="two">'+[0,1].map(i=>'<section><canvas class="multiSky" aria-label="'+city+' '+modelName(i)+'" id="multi'+j+i+'"></canvas><div class="caption" id="status'+j+i+'"></div></section>').join("")+'</div>').join("");
  $("daylight").onchange=e=>{state.daylight=e.target.checked;update()};
  $("lightOff").onclick=()=>{state.daylight=false;update()};
  $("preset").onchange=e=>setPreset(e.target.value);
  $("site").onchange=e=>{
    if(sites[e.target.value])siteChange(sites[e.target.value]);
    else{$("cameraPanel").open=true;$("lat").focus()}
  };
  $("lens").onchange=e=>{state.lens=e.target.value;update("camera")};
  $("rate").onchange=e=>{state.rate=+e.target.value};
  $("play").onclick=()=>{
    if(playing){pause();draw();return}
    if(state.f>=1)state.f=0;
    playing=true;lastTime=0;$("play").textContent="Ⅱ　Pause";draw();requestAnimationFrame(tick);
  };
  $("time").oninput=e=>scrub(+e.target.value/10000);
  $("reset").onclick=()=>scrub(0);
  $("prev").onclick=()=>scrub(state.f-.01);
  $("next").onclick=()=>scrub(state.f+.01);
  views.forEach(b=>b.onclick=()=>{state.view=b.textContent;update("camera")});
  layerBoxes.forEach((box,i)=>box.onchange=()=>{
    state.layers[i]=box.checked;state.restore=null;sync();draw();
  });
  $("clean").onclick=()=>{
    state.restore??=[...state.layers];state.layers.fill(false);sync();draw();
  };
  $("restore").onclick=()=>{state.layers=state.restore;state.restore=null;sync();draw()};
  $("search").onsubmit=e=>{
    e.preventDefault();
    const q=$("query").value.trim().toLowerCase().replace(/^hip\s*/,"");
    const id=Number(q)||Number(Object.keys(names).find(id=>names[id].toLowerCase()===q));
    if(!catalog.has(id))$("starMessage").textContent="Unknown name or HIP outside this extract.";
    else selectStar(id);
  };
  $("southernCross").onclick=$("crux").onclick=()=>{
    state.selected=60718;state.pair=[60718,61084];state.restore=null;state.layers[2]=true;update("pair");
  };
  ["usePair","useSecond"].forEach((key,i)=>$(key).onclick=()=>{state.pair[i]=state.selected;update("pair")});
  for(const k of cameraFields)$(k).onchange=e=>{
    const v=readNumber(e.target);if(v==null)return;
    if(k==="sensor"||k==="focal")state.crop=1;
    state[k]=v;update(k==="duration"?"sky":"camera");
  };
  function newStart(ms){
    if(ms>=Date.UTC(2017,0)&&ms<Date.UTC(2051,0)){state.start=ms;changePhysics()}
    else {sync();warning("Select a valid UTC date between 2017 and 2050.")}
  }
  $("start").onchange=e=>newStart(Date.parse(e.target.value+"Z"));
  $("now").onclick=()=>newStart(Date.now());
  for(const k of effects)$(k).onchange=e=>{state[k]=e.target.checked;update("camera")};
  $("geometry").onclick=()=>{for(const k of [...effects,"daylight"])state[k]=false;update("camera")};
  for(const k of ["lon","lat"])$(k).onchange=e=>{
    const v=readNumber(e.target);
    if(v!=null)siteChange(k==="lon"?[state.site[0],v]:[v,state.site[1]]);
  };
  $("radiusSite").oninput=e=>siteChange([90-e.target.value,state.site[1]]);
  $("map").onclick=e=>{
    const r=e.target.getBoundingClientRect();
    siteChange([90-180*(e.clientY-r.top)/r.height,360*(e.clientX-r.left)/r.width-180]);
  };
  $("challenge").onchange=e=>{state.challenge=e.target.checked;update()};
  $("mode").onchange=e=>{state.mode=e.target.value;state.config=defaults();changePhysics()};
  $("shape").onchange=e=>{state.config.shape=e.target.value;changePhysics()};
  for(const k of physics)$(k).onchange=e=>{
    const v=readNumber(e.target);if(v==null)return;
    state.config[k]=v;changePhysics();
  };
  $("variable").onchange=e=>{state.config.variable=e.target.checked;changePhysics()};
  $("setDistance").onclick=()=>{
    const v=readNumber($("distance"));if(v==null)return;
    state.config.distances[state.selected]=v;changePhysics();
  };
  $("group").onchange=e=>{
    const ids=e.target.value.trim()?e.target.value.split(",").map(Number):[];
    if(ids.some(id=>!catalog.has(id))){sync();warning("Every group member must be a bundled HIP number.");return}
    state.config.group=[...new Set(ids)];changePhysics();
  };
  $("resetConfig").onclick=()=>{state.config=defaults();changePhysics()};
  $("match").onclick=()=>{
    state.fit=calibrate(sky,state.site);state.f=0;state.layers[1]=false;
    update("sky");
  };
  $("discard").onclick=()=>{state.fit=null;update("sky")};
  $("returnFit").onclick=()=>{state.site=[...state.fit.site];state.f=0;state.baseline=false;update("sky")};
  $("baseline").onclick=()=>{state.baseline=!state.baseline;update("sky")};
  $("lock").onclick=()=>{
    state.locked=!state.locked;
    if(state.locked&&state.challenge){state.view="Multi-observer";update("camera")}
    else update();
  };
  for(const id of ["cameraPanel","model","validation"])$(id).ontoggle=()=>{if($(id).open){sync();draw()}};
  $("full").onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
    catch{warning("Fullscreen unavailable in this browser.")}
  };
  let photoURL=null;
  const original=$("photo").src;
  function photo(src,name){
    if(photoURL)URL.revokeObjectURL(photoURL);
    photoURL=name?src:null;
    $("photoZoom").disabled=!src;
    $("photo").hidden=!src;$("photoError").hidden=!!src;
    $("eso").hidden=$("siteFlag").hidden=src!==original;
    $("importNote").hidden=!name;
    $("importNote").textContent=name?"Local file · "+name+" · site, time, creator and settings unverified. Visual comparison only.":"";
    $("photo").alt=name?"Local comparison photograph":"Recorded star trails at La Silla";
    if(src)$("photo").src=src;
  }
  $("photoZoom").onclick=()=>{
    const box=document.querySelector(".photoWrap").cloneNode(true);
    for(const item of box.querySelectorAll("[id]"))item.removeAttribute("id");
    $("largePhoto").replaceChildren(box);
    $("viewer").showModal();
  };
  $("photoClose").onclick=()=>$("viewer").close();
  $("viewer").onclose=()=>$("largePhoto").replaceChildren();
  $("photo").onerror=()=>photo(null);
  if($("photo").complete&&!$("photo").naturalWidth)photo(null);
  $("photoReset").onclick=()=>photo(original);
  $("photoRemove").onclick=()=>photo(null);
  $("photoFile").onchange=e=>{
    const file=e.target.files[0];if(!file)return;
    if(["image/jpeg","image/png","image/webp"].includes(file.type))photo(URL.createObjectURL(file),file.name);
    else warning("Use a JPEG, PNG or WebP image.");
    e.target.value="";
  };
  window.addEventListener("resize",()=>{mapView($("map"),state.site);draw()});
  [...canvases,$("orbit")].forEach((node,i)=>gestures(node,i));
  cities.forEach((name,j)=>[0,1].forEach(i=>{
    const node=$("multi"+j+i);
    node.onclick=e=>{
      const [x,y]=pointOn(node,e);selectStar(pickTrail(multi[j][i],x,y,state.f));
    };
  }));
}
function pointOn(node,e){
  const r=node.getBoundingClientRect();
  return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height];
}
function gestures(node,i){
  let start=null,drag=false;
  const externalMode=()=>i===2||state.view==="External 3D view";
  function move(dx,dy,k){
    if(externalMode()){
      const p=i===1?state.earthOrbit:state.orbit;
      p[0]=wrap(p[0]+dx,360);p[1]=clamp(p[1]+dy,-89,89);p[2]=clamp(p[2]*k,.25,5);draw();
    }else if(state.view==="Planetarium"){
      state.az=wrap(state.az+dx,360);state.el=clamp(state.el+dy,-90,90);
      if(k!==1){state.focal=clamp(state.focal*k,14,200);state.crop=1}
      update("camera");
    }
  }
  node.onpointerdown=e=>{start=pointOn(node,e);drag=false;node.setPointerCapture(e.pointerId)};
  node.onpointermove=e=>{
    if(!start)return;
    const p=pointOn(node,e),dx=p[0]-start[0],dy=p[1]-start[1];
    if(hypot(dx,dy)>4){
      const k=externalMode()?.26:40/state.focal*.06;
      drag=true;move(-dx*k,dy*k,1);start=p;
    }
  };
  node.onpointercancel=()=>{start=null};
  node.onpointerup=e=>{
    if(!start)return;
    start=null;if(drag)return;
    const [x,y]=pointOn(node,e);
    if(externalMode()){
      let best=25,id;
      for(const h of (i===2?orbitHits:hits[i])){
        const d=hypot(h.p[0]-x,h.p[1]-y);
        if(d<best){best=d;id=h.id}
      }
      selectStar(id);
    }else selectStar(pickTrail(exposures[i],x,y,state.f));
  };
  node.onwheel=e=>{
    if(!externalMode()&&state.view!=="Planetarium")return;
    e.preventDefault();move(0,0,e.deltaY>0?.9:1.1);
  };
  node.onkeydown=e=>{
    const a={ArrowUp:[0,4,1],ArrowDown:[0,-4,1],ArrowLeft:[-5,0,1],ArrowRight:[5,0,1],"+":[0,0,1.1],"-":[0,0,.9]}[e.key];
    if(a&&(externalMode()||state.view==="Planetarium")){e.preventDefault();move(...a)}
    else if(e.key===" "){e.preventDefault();$("play").click()}
  };
}
