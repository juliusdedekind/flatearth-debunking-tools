const rowsFor=(s,series,sky)=>{
  const rows=series.slice();
  if(!rows.some(row=>row.f===s.f))rows.push(measurements(sky,s,s.f));
  return rows.sort((a,b)=>a.f-b.f);
};
function csvText(s,sky,series){
  const fields=["fraction","UTC","LMST_hours","lat_deg","lon_deg","HIP","pair_HIP_1","pair_HIP_2"];
  for(let i=0;i<2;i++)for(const k of ["geometric_alt_deg","az_deg","refracted_alt_deg","separation_deg","change_deg","visible_1","visible_2"])
    fields.push(modelName(i)+" "+k);
  const rows=rowsFor(s,series,sky).map(row=>{
    const values=[row.f,iso(row.ms),row.lmst,...s.site,s.selected,...s.pair];
    for(let i=0;i<2;i++){
      const u=row.snap.dir(s.selected,i),h=horizontal(u,row.snap.obs[i].polar);
      values.push(h.alt,h.az,s.refraction?horizontal(refract(u)).alt:null,row.angles[i],diff(row.angles[i],series[0].angles[i]),
        ...s.pair.map(id=>{const v=row.snap.dir(id,i);return v?v[2]>=0:null}));
    }
    return values.join(",");
  });
  return [fields.join(","),...rows].join("\r\n")+"\r\n";
}
function serialize(){
  const s=state;
  return JSON.stringify({format:"Celestial Motion Lab 1",catalogVersion,models:[modelName(0),modelName(1)],
    utc:[iso(s.start),iso(s.start+1000*s.duration)],lmstHours:[series[0].lmst,series.at(-1).lmst],state:s});
}
function readExperiment(text){
  const doc=JSON.parse(text),s=doc.state;
  const check=x=>{if(!x)throw Error("Invalid or incompatible experiment. Current settings kept.")};
  check(doc.format==="Celestial Motion Lab 1"&&doc.catalogVersion===catalogVersion&&s&&s.config);
  function shape(value,model){
    check(Object.keys(value).length===Object.keys(model).length);
    for(const [key,ex] of Object.entries(model)){
      const v=value[key];
      check(typeof v===typeof ex);
      if(Array.isArray(ex))check(Array.isArray(v));
      if(typeof v==="number") check(Number.isFinite(v));
    }
  }
  shape(s,initialState());shape(s.config,defaults());
  const c=s.config,between=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
  const validSite=a=>Array.isArray(a)&&a.length===2&&between(a[0],-90,90)&&between(a[1],-180,180);
  const layers=a=>Array.isArray(a)&&a.length===4&&a.every(v=>typeof v==="boolean");
  const option=(k,v)=>[...$(k).options].some(o=>o.value===String(v));
  for(const k of ["lens","rate","mode","preset"])check(option(k,s[k]));
  check(option("shape",c.shape)&&views.some(b=>b.textContent===s.view));
  check(validSite(s.site)&&between(s.f,0,1)&&between(s.start,Date.UTC(2017,0),Date.UTC(2051,0)-1));
  check(layers(s.layers)&&(s.restore===null||layers(s.restore))&&between(s.crop,1,1.1));
  check(catalog.has(s.selected)&&s.pair.length===2&&[...s.pair,...c.group].every(id=>catalog.has(id)));
  for(const [k,v] of Object.entries(c.distances))check(catalog.has(+k)&&between(v,.01,10));
  for(const k of [...physics,...cameraFields]){
    const el=$(k),v=(physics.includes(k)?c:s)[k];
    check(el.tagName==="SELECT"?option(k,v):between(v,+el.min,+el.max));
  }
  if(s.mode==="Conventional")check(JSON.stringify(c)===JSON.stringify(defaults()));
  for(const a of [s.orbit,s.earthOrbit])check(a.length===3&&a.every(Number.isFinite)&&between(a[1],-89,89)&&between(a[2],.25,5));
  check(!s.baseline||s.fit);
  check(!s.restore||!s.layers.some(Boolean));
  if(s.fit){
    check(validSite(s.fit.site)&&s.fit.start===s.start);
    const checkSky=createSky(stars,{...s,fit:null,baseline:false}),expected=calibrate(checkSky,s.fit.site);
    for(const star of stars){
      const id=star.id,p=s.fit.points[id],q=expected.points[id];
      check(q?Array.isArray(p)&&p.length===3&&p.every((x,j)=>Number.isFinite(x)&&abs(x-q[j])<1e-8):
        p==null&&s.fit.missing[id]===expected.missing[id]);
    }
    s.fit.counts=expected.counts;
  }
  return s;
}
function save(blob,name){
  const a=document.createElement("a");a.download=name;a.href=URL.createObjectURL(blob);a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function frame(exps,s,f,width){
  const node=blank(width,Math.round(width/1800*560)),g=node.getContext("2d");
  g.scale(width/1800,width/1800);g.fillStyle=ink;g.fillRect(0,0,1800,560);
  for(const i of [0,1]){
    g.save();g.translate(i*W,0);g.beginPath();g.rect(0,0,W,H);g.clip();
    paint(g,exps[i],s,f,!s.restore);g.restore();
    tag(g,[i*W+20,538],modelName(i)+"   /   "+siteName(s.site)+"   /   "+iso(s.start+f*s.duration*1000),i?mint:gold,21);
  }
  return new Promise((resolve,reject)=>node.toBlob(b=>b?resolve(b):reject(Error("PNG unavailable"))));
}
// Store PNGs uncompressed in a standard ZIP32 container. No external codec.
function zip(files){
  const table=Uint32Array.from({length:256},(_,v)=>{
    for(let j=0;j<8;j++)v=v&1?0xedb88320^(v>>>1):v>>>1;
    return v;
  });
  const word=n=>[n&255,(n>>>8)&255],long=n=>[...word(n),...word(n>>>16)];
  const parts=[],central=[];let offset=0;
  for(const [name,data] of files){
    let crc=-1;for(const v of data)crc=table[(crc^v)&255]^(crc>>>8);
    const path=new TextEncoder().encode(name);
    const info=[...word(20),0,0,0,0,0,0,33,0,...long(~crc),...long(data.length),...long(data.length),...word(path.length),0,0];
    const header=Uint8Array.from([80,75,3,4,...info,...path]);
    parts.push(header,data);central.push(80,75,1,2,20,0,...info,...new Array(10).fill(0),...long(offset),...path);
    offset+=header.length+data.length;
  }
  return new Blob([...parts,Uint8Array.from(central),Uint8Array.from([80,75,5,6,0,0,0,0,...word(files.length),...word(files.length),...long(central.length),...long(offset),0,0])],{type:"application/zip"});
}
function files(){
  $("exports").onclick=()=>{pause();draw();$("io").showModal()};
  $("close").onclick=()=>$("io").close();
  $("csv").onclick=()=>save(new Blob([csvText(state,sky,series)],{type:"text/csv"}),"celestial.csv");
  $("json").onclick=()=>save(new Blob([serialize()],{type:"application/json"}),"celestial.json");
  $("load").onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      state=readExperiment(await file.text());update("sky");$("io").close();
    }catch{$("progress").textContent="Invalid or incompatible experiment. Select a lab JSON file."}
    e.target.value="";
  };
  for(const k of ["frames","png"])$(k).onclick=async()=>{
    const progress=$("progress");
    $(k).disabled=true;
    try{
      const s={...state,view:"Astrophotography"};
      const exps=state.view==="Planetarium"?[0,1].map(i=>exposure(s,sky,s.site,i)):exposures;
      if(k==="png")save(await frame(exps,s,s.f,3840),"celestial.png");
      else{
        const files=[];
        for(let j=0;j<24;j++){
          progress.textContent="Rendering frame "+(j+1)+" / 24";
          const image=await frame(exps,s,(j+1)/24,1800);
          files.push(["frame-"+String(j+1).padStart(2,"0")+".png",new Uint8Array(await image.arrayBuffer())]);
        }
        save(zip(files),"celestial-frames.zip");
      }
      progress.textContent="Export ready.";
    }catch(err){progress.textContent="Could not create images. "+err.message}
    finally{$(k).disabled=false}
  };
}
function boot(){
  if(!document.createElement("canvas").getContext("2d")){
    warning("This browser lacks Canvas 2D. Use a browser with canvas support. WebGL is optional.");return;
  }
  texture.onload=()=>{readMap();mapView($("map"),state.site);draw()};
  texture.onerror=()=>warning("Relief unavailable. Coordinate controls still work.");
  texture.src="data:image/jpeg;base64,{{map}}";
  bind();files();update("sky");
}
boot();
