const $=id=>document.getElementById(id),findAll=q=>[...document.querySelectorAll(q)];
const iso=ms=>new Date(Math.round(ms)).toISOString(),clock=ms=>iso(ms).slice(11,23);
const siteName=site=>Object.keys(sites).find(k=>sites[k].every((v,j)=>v===site[j]))||"Custom site";
const nfmt=(a,d=2)=>Number.isFinite(a)?a.toFixed(d):"undefined";
const deg=(a,d=2)=>Number.isFinite(a)?nfmt(a,d)+"°":"undefined";
const signed=(a,d=3)=>a==null?"undefined":(a>0?"+":"")+deg(a,d);
const diff=(a,b)=>a==null||b==null?null:a-b;
const hms=(sec,precision=0)=>{
  const m=10**precision,t=Math.round(sec*m);
  const pad=n=>String(n).padStart(2,"0");
  return [pad(Math.floor(t/(3600*m))),pad(Math.floor(t/(60*m))%60),pad(Math.floor(t/m)%60)].join(":")+(precision?"."+String(t%m).padStart(precision,"0"):"");
};
const sidText=h=>hms(h*3600,3);
function table(head,rows){
  return "<table><thead><tr>"+head.map(x=>"<th>"+x+"</th>").join("")+"</tr></thead><tbody>"+
    rows.map(row=>"<tr>"+row.map(x=>"<td>"+x+"</td>").join("")+"</tr>").join("")+"</tbody></table>";
}
const modelName=i=>i?"Globe prediction":"Gleason disk";
const warning=msg=>{$("warning").textContent=msg;$("warning").hidden=!msg};
const stars=decode(Uint8Array.from(atob("{{catalog}}"),ch=>ch.charCodeAt(0)));
const catalogVersion="{{version}}";
const catalog=new Map(stars.map(star=>[star.id,star]));
const layerBoxes=findAll("#layers input"),views=findAll("nav button");
const cameraFields=["az","el","roll","sensor","focal","aperture","iso","limit","duration"];
const effects=["refraction","extinction","twinkle","noise","bloom","pollution","milky"];
const physics=["radius","height","tilt","node","x","y","z","speed","sign","groupSpeed","groupSign"];
const canvases=[$("disk"),$("globe")];
let state=initialState(),sky,exposures=[],multi=[],series=[],hits=[],orbitHits=[],playing=false,lastTime=0;
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const selectedStar=()=>catalog.get(state.selected);
function buildSky(){
  sky=createSky(stars,state);
  buildSeries();
}
function buildSeries(){
  series=sample(120,f=>measurements(sky,state,f));
}
function rebuildCameras(){
  const s=state;
  exposures=[0,1].map(i=>exposure(s,sky,s.site,i));
  multi=s.view==="Multi-observer"?cities.map(city=>[0,1].map(i=>exposure(s,sky,sites[city],i,true))):[];
}
function setPreset(p){
  const s=initialState(p);
  if(p==="Southern trails")s.limit=6.2;
  if(p==="Southern Cross")s.layers[2]=true;
  if(p==="Meridian crossing"){
    s.f=.7;s.pair=[58484,122];s.selected=58484;s.layers=[false,false,true,true];
  }
  if(p==="Challenge mode"){s.mode="Experimental";s.challenge=true;s.f=0;$("model").open=true}
  state=s;update("sky");
}
function update(kind="display"){
  pause();
  warning("");
  if(kind==="sky") buildSky();
  if(kind==="site"||kind==="pair") buildSeries();
  if(["sky","site","camera"].includes(kind)) rebuildCameras();
  sync();draw();
}
function sync(){
  const s=state,c=s.config,blocked=s.locked||s.baseline;
  views.forEach(b=>b.setAttribute("aria-pressed",b.textContent===s.view));
  $("site").value=siteName(s.site);
  $("lat").value=s.site[0];$("lon").value=s.site[1];$("radiusSite").value=90-s.site[0];
  for(const k of [...cameraFields,"preset","lens","mode","rate"])$(k).value=s[k];
  for(const k of [...effects,"challenge"])$(k).checked=s[k];
  $("start").value=iso(s.start).slice(0,-1);
  for(const k of [...physics,"shape","group"])$(k).value=c[k];
  $("variable").checked=c.variable;
  $("distance").value=c.distances[s.selected]??"";
  $("start").disabled=$("now").disabled=blocked;
  $("experiment").disabled=blocked||s.mode==="Conventional";
  $("experiment").hidden=s.mode==="Conventional";
  $("height").disabled=c.shape==="Hemisphere";
  $("node").disabled=c.tilt===0;
  $("groupSpeed").disabled=$("groupSign").disabled=!c.group.length;
  $("distance").disabled=$("setDistance").disabled=!c.variable;
  $("mode").disabled=$("match").disabled=blocked;
  $("discard").disabled=blocked||!s.fit;
  $("lock").textContent=s.locked?"Unlock configuration":"Lock configuration";
  $("returnFit").disabled=$("baseline").disabled=!s.fit;
  $("baseline").textContent=s.baseline?"Return to fitted model":"Compare uncalibrated preset";
  $("quickModel").textContent=s.locked?"Locked · view configuration":sky.fit?"Review fit":"Match & lock sky";
  $("task").textContent=s.challenge?(s.locked?"Inspect the other sites at this UTC. The sky is locked.":"Tune or match at this site, lock, then inspect all three sites."):"Lock to hold the epoch and physical parameters while testing another site.";
  const f=s.fit;
  $("fitInfo").textContent=(s.baseline?"Viewing the uncalibrated conventional preset. ":"")+(f?
    "Fit to globe prediction · "+siteName(f.site)+" ("+f.site.join(", ")+") · "+iso(f.start)+" · "+f.counts.matched+" matched of "+(stars.length-f.counts.below)+" above horizon · "+f.counts.miss+" misses · "+(f.counts.parallel+f.counts.contact+f.counts.undefined)+" degenerate · "+f.counts.below+" below at start. Unmatched IDs have no disk position.":
    "Uncalibrated. Match projects every above-horizon globe direction onto the chosen surface at the starting UTC, regardless of the camera or magnitude limit. This fits a prediction, never the photo.");
  $("curvature").textContent="Initial apex curvature magnitude · "+nfmt(isPlane(c)?0:height(c)*(c.shape==="Paraboloid"?2:1)/c.radius**2,4)+" / R. Radius and height set curvature. Below-ground stars are clipped. Coincident sightlines are undefined.";
  layerBoxes.forEach((box,j)=>{box.checked=s.layers[j];box.disabled=j===1&&!!sky.fit});
  $("restore").disabled=!s.restore;
  $("inset").hidden=!s.layers[0];$("cross").hidden=!s.layers[2];
  $("south").hidden=s.preset!=="Southern trails";
  $("southText").textContent=siteName(s.site)+" · "+deg(s.site[0],4)+" latitude · "+deg(s.site[1],4)+" longitude · mint tracks mark J1991.25 declinations ≤ −85°. Look for Sigma Octantis near the horizon.";
  $("heading").textContent=s.view==="Astrophotography"?(s.az===180?"Star trails looking south":"Star trails · "+siteName(s.site)):s.view;
  $("subtitle").textContent=siteName(s.site)+"   /   "+deg(s.el,1)+" elevation   /   "+(s.preset==="Cape Town sketch"&&abs(s.duration-SID/12)<.01?"2 sidereal hours":hms(s.duration,0)+" exposure")+"   /   Refraction "+(s.refraction?"on":"off");
  $("mode").title="Changing mode starts a fresh configuration";
  $("diskLabel").textContent=(sky.fit?"Matched":s.baseline?"Baseline":s.mode==="Conventional"?"Conventional dome":c.shape)+(s.locked?" · locked":"");
  $("globeLabel").textContent="Hipparcos · V ≤ "+s.limit;
  const note=[];
  if(sky.fit)note.push("Catalog grid unavailable for a discrete fit.");
  else if(s.layers[1])note.push("Grid at current time · 15° intervals, mean epoch, main group. At −90° RA is undefined. The disk has no unique southern endpoint.");
  if(s.layers[3])note.push("Arrows every quarter of elapsed time for bright and tracked stars.");
  if(abs(s.site[0])===90)note.push("True bearing undefined. Longitude fixes the reference meridian"+(s.site[0]<0?" and chooses one of many south rim points.":"."));
  if(s.restore)note.push("Clean photograph · markers hidden.");
  $("layerNote").hidden=!note.length;$("layerNote").textContent=note.join(" ");
  const help={"External 3D view":"Drag or press arrow keys to orbit either view. Use + / − or scroll for zoom. Transparent views show the tripod, frustum, axes and paths through the surface.",
    "Planetarium":"Drag or press arrow keys to pan. Scroll or use + / − to change focal length. Select a point to inspect its HIP record. The altitude grid uses 15° intervals.",
    "Multi-observer":"Three tripods, one UTC instant. Each row shows instantaneous directions. Separate local nights would have different UTC clocks and are not synchronized."};
  $("viewHelp").hidden=!help[s.view];$("viewHelp").textContent=help[s.view]||"";
  $("skies").classList.toggle("interactive",s.view!=="Astrophotography");
  $("skies").hidden=!!multi.length;$("multi").hidden=!multi.length;
  $("daylight").checked=s.daylight;
  $("lightMode").hidden=!s.daylight;
  const vfov=s.lens==="Rectilinear"?2*Math.atan(H/2/exposures[0].cam.k):min(PI,H/exposures[0].cam.k);
  $("optics").textContent="Vertical field "+deg(vfov/D,3)+" · effective sensor "+nfmt(s.sensor*s.crop*W/H,3)+" × "+nfmt(s.sensor*s.crop,3)+" mm · "+s.focal+" mm. Changing focal length or sensor resets the virtual crop. Both cameras share all settings.";
  $("orbitName").textContent=label(s.selected)+" · sightlines";
  $("pairTitle").textContent=s.pair.map(label).join(" ↔ ")+" · separation";
  const a=selectedStar(),field=x=>x==null?"unknown":x;
  $("record").innerHTML="<strong>"+label(a.id)+"</strong> · HIP "+a.id+" · V "+a.v+" · B−V "+(a.bv??"unknown (neutral)")+
    "<br>ICRS J1991.25 · RA "+deg(a.ra,8)+" · Dec "+deg(a.dec,8)+"<br>μα* "+field(a.pmRA)+" · μδ "+field(a.pmDE)+" mas/yr · parallax "+field(a.plx)+" mas";
  $("markers").innerHTML=table(["UTC","Disk altitude","Globe altitude"],[0,60,120].map((j,k)=>{
    const q=series[j];return [["<strong>■ Start</strong>","◆ Mid","<span class='gold'>● End</span>"][k]+" "+clock(q.ms),...[0,1].map(i=>{
      const u=q.snap.dir(a.id,i);return deg(horizontal(s.refraction?refract(u):u).alt,3);
    })];
  }))+(s.refraction?"Refracted where defined.":"Geometric elevations.");
  $("orbitChoices").replaceChildren(...crux.map(id=>{const b=document.createElement("button");b.textContent=label(id);b.onclick=()=>selectStar(id);return b}));
  $("meridianPanel").hidden=s.preset!=="Meridian crossing";
  if(!$("meridianPanel").hidden){
    $("transits").replaceChildren();
    for(const id of s.pair)for(const i of [0,1]){
      const button=document.createElement("button");
      const crossing=transit(sky,s.site,id,i);
      button.disabled=!crossing;
      button.textContent=label(id)+" · "+(i?"Globe":"Disk")+" · "+(crossing?clock(crossing.ms)+" UTC "+crossing.side:"no crossing");
      if(crossing)button.onclick=()=>{state.selected=id;state.f=crossing.f;update()};
      $("transits").append(button);
    }
  }
  $("siteFlag").textContent=siteName(s.site)==="La Silla"&&!multi.length?"Same site · independent exposure":"Different site · La Silla";
  mapView($("map"),s.site);
}
function draw(){
  const s=state,f=s.f,m=measurements(sky,s,f),t=m.snap.t;
  $("time").value=Math.round(f*10000);
  $("elapsed").textContent=hms(s.duration*f)+" / "+hms(s.duration);
  $("utc").textContent="UTC   "+iso(t.ms).replace("T"," ").slice(0,-1)+"   ·   "+(f===1?"Finished exposure":playing?"Advancing →":"Paused");
  $("interval").textContent="UTC interval   "+iso(s.start).replace("T"," ")+" → "+iso(s.start+s.duration*1000).replace("T"," ");
  $("lmst").textContent="Local mean sidereal   "+sidText(m.lmst)+"   ·   "+sidText(series[0].lmst)+" → "+sidText(series.at(-1).lmst);
  const dirs=[0,1].map(i=>m.snap.dir(s.selected,i));
  const visibility=dirs.map((u,i)=>status(s,sky,s.selected,u,exposures[i].cam));
  if(!multi.length)for(let i=0;i<2;i++){
    if(s.view==="External 3D view")hits[i]=external(canvases[i],sky,s,i);
    else paint(context(canvases[i]),exposures[i],s,f,!s.restore);
    const h=horizontal(dirs[i],m.snap.obs[i].polar);
    $(i?"globeRead":"diskRead").innerHTML="<span>"+label(s.selected)+" · "+visibility[i]+"</span><span>Alt "+deg(h.alt)+"　Az "+deg(h.az)+"</span>";
  }
  multi.forEach((pair,j)=>{
    const site=pair[0].site,alt=sunAltitude(t.ms,site);
    $("city"+j).textContent=cities[j]+" · Sun "+deg(alt,1)+" · "+(s.daylight?"twilight filter":"geometry only");
    for(const [i,ex] of pair.entries()){
      paint(context($("multi"+j+i)),ex,s,f,!s.restore,t);
      const v=t.local(sky.data.get(s.selected),ex.obs,!i);
      $("status"+j+i).textContent=modelName(i)+" · "+label(s.selected)+" · "+deg(horizontal(v).alt)+" · "+status(s,sky,s.selected,v,ex.cam);
    }
  });
  if(s.layers[0]) orbitHits=external($("orbit"),sky,s,0);
  if(s.layers[2]){
    closeups($("closeups"),sky,s);plot($("plot"),series,m);
    $("pairs").innerHTML=table(["Model","Start","Current","Change"],[0,1].map(i=>{
      const a=series[0].angles[i],b=m.angles[i];
      return [i?"┄ Globe":"━ Disk",deg(a,6),deg(b,6),signed(diff(b,a),6)];
    }));
    $("pairHelp").textContent="Geometric angles before optics. Open circles are below the horizon. "+s.pair.map(id=>label(id)+" · "+[0,1].map(i=>status(s,sky,id,m.snap.dir(id,i),exposures[i].cam)).join(" / ")).join("   |   ")+" (disk / globe).";
  }
  $("directions").innerHTML=table(["Model","Azimuth","Geometric","Refracted","Status"],dirs.map((u,i)=>{
    const h=horizontal(u,m.snap.obs[i].polar);
    return [i?"Globe":"Disk",deg(h.az),deg(h.alt),s.refraction?deg(horizontal(refract(u)).alt):"off",visibility[i]];
  }));
  $("meridian").innerHTML=s.preset==="Meridian crossing"?"Instantaneous motion · positive points toward increasing azimuth. Compare signs and visibility at upper and lower transit."+
    table(["HIP","Disk °/h","Globe °/h"],s.pair.map(id=>[id,...[0,1].map(i=>motionCell(s,sky,m,id,i,exposures[i].cam))])):"";
  if($("validation").open||$("model").open)validation(m);
}
function validation(m){
  const s=state,c=sky.c,primary=compare(sky,s.site,s.f,s.limit);
  $("surfaceInfo").textContent="At this instant · "+primary.off+" off initial surface · "+primary.below+" below ground · "+primary.undefinedCount+" coincident, through V "+s.limit+".";
  if(!$("validation").open)return;
  const residual=rotationResidual(sky,s.site,s.f,s.limit);
  const sameRate=!c.group.length||c.groupSign*c.groupSpeed===c.sign*c.speed;
  const onAxis=norm(cross(add(m.snap.obs[0].pos,sky.o,-1),sky.n))<1e-9;
  const pole=i=>{
    const o=m.snap.obs[i],n=i?[0,0,1]:sky.n;
    const u=o.local(n),dir=u[2]<0?-1:1;
    const h=horizontal(scale(u,dir),o.polar);
    const omega=(i?-1:c.speed*c.sign)*dir;
    if(!i&&(!onAxis||!sameRate||!omega))return "No unique apparent pole";
    return deg(h.alt)+" · az "+deg(h.az)+" · "+(omega<0?"counterclockwise":"clockwise")+(abs(u[2])<1e-9?" · both on horizon":"");
  };
  const list=[s.site,...cities.map(k=>sites[k]).filter(v=>siteName(v)!==siteName(s.site))];
  $("metrics").innerHTML="<p>Gleason disk vs Globe prediction · geometric sightlines through V "+s.limit+". RMS over IDs above both horizons. Missing and extra refer to disk visibility relative to the globe. These numbers do not score the photograph.</p>"+
    table(["Site","Angular RMS","Shared","Missing","Extra"],list.map((site,j)=>{
      const r=j?compare(sky,site,s.f,s.limit):primary;
      return [siteName(site),deg(r.rms,5),r.count,r.missing,r.extra];
    }))+table(["Model","Visible pole · upright view","Axis rate °/h","Star speed °/h","Pair drift"],[0,1].map(i=>[
      modelName(i),pole(i),nfmt((i?-1:sky.data.get(s.selected).rate)*360*3600/SID,5),
      nfmt(motion(sky,s.site,s.f,s.selected,i)?.speed,5),signed(diff(m.angles[i],series[0].angles[i]),6)]))+
    "<p>Axis rate uses the selected star’s group about +Z or the configured axis. Star speed is motion along the local sky. Pair · "+s.pair.map(label).join(" / ")+". Off-axis perspective, stationary stars or differing rates can prevent a single rigid sky rotation. "+$("surfaceInfo").textContent+"</p>"+
    "<p>Disk motion residual · "+nfmt(residual.rms,6)+" °/h RMS over "+residual.count+" above-horizon IDs. This measures how far their instantaneous angular velocities depart from uniform sky rotation at the main group rate around the configured axis.</p>";
}
function motionCell(s,sky,m,id,i,cam){
  const delta=motion(sky,s.site,m.f,id,i)?.horizontal;
  const indicator=delta==null||abs(delta)<1e-8?"":delta>0?"→ ":"← ";
  return indicator+signed(delta)+" · "+status(s,sky,id,m.snap.dir(id,i),cam);
}
