const $=id=>document.getElementById(id), all=(sel,node=document)=>[...node.querySelectorAll(sel)];
const icon=name=>`<svg aria-hidden="true" data-icon="${name}"><use href="#i-${name}"/></svg>`;
all('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i));
const number=(n,places=0)=>n.toLocaleString('en-US',{maximumFractionDigits:places});
const fixed=(n,digits=1)=>Number(n.toFixed(digits)).toFixed(digits);
const coords=({lat,lon},digits=1)=>`${fixed(Math.abs(lat),digits)}°${lat<0?'S':'N'}  ${lon===null?'—':fixed(Math.abs(lon),digits)+'°'+(lon<0?'W':'E')}`;
const clockText=seconds=>[Math.floor(seconds/3600),Math.floor(seconds/60)%60,Math.floor(seconds)%60].map(n=>String(n).padStart(2,'0')).join(':');
const clockSecs=()=>Math.floor((p.time%24)*3600+1e-7)%86400;
const compass=az=>az===null?'Zenith':`${fixed(az)%360===0?'0.0':fixed(az)}° ${['N','NE','E','SE','S','SW','W','NW'][Math.round(az/45)%8]}`;
const angular=v=>fixed(v.diameter,v.diameter<.1?4:2)+'°';
const pin=o=>`<span class="pin" style="--color:${o.color}"></span>`;
const colors=['#40e4f4','#ffb444','#bb8aff','#65e7a5'];
const cities={
  'Dallas':[32.7767,-96.7970], 'London':[51.5074,-.1278], 'Sydney':[-33.8688,151.2093],
  'Buenos Aires':[-34.6037,-58.3816], 'Cape Town':[-33.9249,18.4241], 'Perth':[-31.9523,115.8613],
  'Auckland':[-36.85,174.76], 'Anchorage':[61.2181,-149.9003], 'Bangkok':[13.7563,100.5018],
  'Beijing':[39.9042,116.4074], 'Berlin':[52.52,13.405], 'Cairo':[30.0444,31.2357],
  'Chicago':[41.8781,-87.6298], 'Delhi':[28.6139,77.2090], 'Dubai':[25.2048,55.2708],
  'Honolulu':[21.3099,-157.8581], 'Johannesburg':[-26.2041,28.0473], 'Lagos':[6.5244,3.3792],
  'Lima':[-12.0464,-77.0428], 'Los Angeles':[34.0522,-118.2437], 'Madrid':[40.4168,-3.7038],
  'Melbourne':[-37.8136,144.9631], 'Mexico City':[19.4326,-99.1332], 'Moscow':[55.7558,37.6173],
  'Nairobi':[-1.2921,36.8219], 'New York':[40.7128,-74.006], 'North Pole':[90,0],
  'Paris':[48.8566,2.3522], 'Reykjavík':[64.1466,-21.9426], 'Rio de Janeiro':[-22.9068,-43.1729],
  'Rome':[41.9028,12.4964], 'Santiago':[-33.4489,-70.6693], 'Singapore':[1.3521,103.8198],
  'Tokyo':[35.6762,139.6503], 'Toronto':[43.6532,-79.3832], 'Ushuaia':[-54.8019,-68.3030]
};
const named=name=>({name,lat:cities[name][0],lon:cities[name][1]});
const site=(id,o)=>({...o,id,color:colors[id]});
const customName=id=>'Observer '+(id+1);
const defaults=()=>({altitude:6000,diameter:2160,orbit:5000,period:24,mode:'sync',tilt:0,spin:15,time:12,speed:1});
const initialCamera=()=>({yaw:7*Model.DEG,pitch:null,zoom:1,panX:0,panY:0});
const initialOptions=()=>({lines:true,orbit:true,labels:true,drop:true,mapGrid:true,grid:false,landmarks:false,
  normalized:true,full:true,tab:'controls',drag:null,playing:false,caps:true,inspect:null});
let p=defaults(), cam=initialCamera(), ui=initialOptions();
let inspector={yaw:0,pitch:-.67};
const scenarios=[
  ['Dallas, London & Sydney','Compare three continents',()=>['Dallas','London','Sydney'].map(named)],
  ['Argentina, South Africa & Australia','Buenos Aires, Cape Town and Perth',()=>['Buenos Aires','Cape Town','Perth'].map(named)],
  ['Equal distances, opposite sides','Two sites 4,500 mi either side of the ground point',()=>[-1,1].map((s,i)=>({name:i?'East site':'West site',...Model.geo([4500*s,5000])}))],
  ['Directly beneath the Moon','Overhead and 8,000 mi away',()=>[{name:'Beneath',...Model.geo([0,5000])},{name:'Distant',...Model.geo([0,-3000])}]],
  ['Around the rim','Four sites spaced 90° apart on the outer edge',()=>[-75,15,105,-165].map((lon,i)=>({name:'Site '+(i+1),lat:-90,lon}))]
];
let observers=scenarios[0][2]().map((o,i)=>site(i,o));
function fillRange(el){
  el.style.setProperty('--fill',((+el.value-el.min)/(el.max-el.min)*100)+'%');
}
const params=[
  ['altitude','Moon altitude',500,20000,1,'mi','orbitParams'],
  ['diameter','Moon diameter',1,5000,1,'mi','orbitParams'],
  ['orbit','Orbital radius',0,Math.floor(Model.rim),1,'mi','orbitParams'],
  ['period','Orbital period',1,168,.1,'h','orbitParams'],
  ['tilt','Axial tilt',0,180,.1,'°','tiltControl'],
  ['spin','Rotation rate',-360,360,.1,'°/h','spinControl'],
  ['speed','Animation speed',.1,50,.1,'×','speedControl']
];
function updateParams() {
  $('mode').value=p.mode;
  $('spinControl').hidden=p.mode!=='custom';
  $('speedText').textContent=number(p.speed,1)+'×';
  $('diameterRange').title='Limited to less than twice the center altitude';
  for(const [key,label,min,high,step] of params) {
    const input=$(key+'Input'),range=$(key+'Range');
    const max=key==='diameter'?Math.min(high,2*p.altitude-1):high;
    range.max=max;
    range.value=p[key];
    fillRange(range);
    if(document.activeElement!==input)input.value=number(p[key],step<1?1:0);
    input.title=`${label} · ${number(min,1)} to ${number(max)}${key==='diameter'?' mi (must fit above plane)':''}`;
  }
}
function makeParams(){
  for(const [key,label,min,max,step,unit,group] of params) {
    $(group).insertAdjacentHTML('beforeend',`<div class="param">
      <label class="row" for="${key}Input">${label}<span class="value"><input id="${key}Input" inputmode="decimal" autocomplete="off" aria-label="${label} (${unit})">${unit}</span></label>
      <input id="${key}Range" aria-label="${label} slider" type="range" min="${min}" max="${max}" step="${step}"></div>`);
    const input=$(key+'Input'),range=$(key+'Range');
    const assign=v=>{
      p[key]=Number(Model.clamp(v,min,+range.max).toFixed(step<1?1:0));
      if(key==='altitude')p.diameter=Math.min(p.diameter,2*p.altitude-1);
      updateParams();invalidate();
    };
    range.oninput=()=>assign(+range.value);
    input.onfocus=()=>{input.value=p[key];input.select();};
    input.onkeydown=e=>{if(e.key==='Enter') input.blur();if(e.key==='Escape'){ input.value=p[key];input.blur(); }};
    input.onblur=()=>{
      const v=input.value.trim().replaceAll(',','');
      if(v && Number.isFinite(+v))assign(+v);
      input.value=number(p[key],1);
    };
  }
  $('mode').onchange=e=>{
    p.mode=e.target.value;updateParams();invalidate();
    if(p.mode==='custom')$('controls').scrollTop=$('controls').scrollHeight;
  };
  for(const value of [.5,1,5,10,50]){
    const b=document.createElement('button');
    b.textContent=value+'×';
    b.onclick=()=>{p.speed=value;updateParams();closePops();};
    $('speeds').append(b);
  }
}
function toggle(key,label) {
  return `<label class="toggle">${label}<input type="checkbox" data-setting="${key}" ${ui[key]?'checked':''}><span></span></label>`;
}
function setTab(tab){
  ui.tab=tab;
  all('[data-tab]').forEach(b=>{
    const active=tab===b.dataset.tab;
    b.setAttribute('aria-selected',active);$(b.dataset.tab).hidden=!active;
  });
  invalidate();
}
function refreshOptions() {
  all('[data-setting]').forEach(el=>el.checked=ui[el.dataset.setting]);
  $('full').checked=ui.full;
  $('normalized').setAttribute('aria-pressed',ui.normalized);
  $('actual').setAttribute('aria-pressed',!ui.normalized);
  invalidate();
}
function reset(index=0) {
  p=defaults();ui=initialOptions();cam=initialCamera();inspector={yaw:0,pitch:-.67};
  observers=scenarios[index][2]().map((o,i)=>site(i,o));
  closePops();setTab('controls');
  all('#controls details').forEach(el=>el.open=true);
  $('controls').scrollTop=0;
  setPlay(false);updateParams();makeObservers();refreshOptions();
}
function updateEditor(o) {
  const id=o.id;
  $('city'+id).value=cities[o.name]?o.name:'';
  for(const key of ['lat','lon']) {
    const field=$(key+id);
    if(document.activeElement!==field)field.value=+o[key].toFixed(6);
  }
  $('name'+id).textContent=o.name;
  $('loc'+id).textContent=coords(o);
  $('portrait'+id).parentNode.setAttribute('aria-label','Inspect view from '+o.name);
  $('expand'+id).setAttribute('aria-label','Expand view from '+o.name);
  invalidate();
}
function moveObserver(o,loc){
  Object.assign(o,loc,{name:customName(o.id)});updateEditor(o);
}
function makeObservers(){
  ui.pair=null;
  const cards=$('cards');
  cards.dataset.n=observers.length;
  cards.style.setProperty('--count',observers.length);
  cards.innerHTML='';$('editors').innerHTML='';
  for(const o of observers) {
    const id=o.id;
    const options=Object.keys(cities).sort().map(n=>`<option>${n}</option>`).join('');
    $('editors').insertAdjacentHTML('beforeend',`<div class="edit">
      <div class="row">${pin(o)}<span class="select"><select id="city${id}" aria-label="City for observer ${id+1}"><option value="">Custom location</option>${options}</select>${icon('down')}</span>
      <button id="remove${id}" class="square" title="Remove observer" aria-label="Remove observer ${id+1}" ${observers.length===1?'hidden':''}>${icon('close')}</button></div>
      <div class="row coord">${['lat','lon'].map((key,i)=>`<label>${i?'Longitude':'Latitude'} (°)<input aria-label="${i?'Longitude':'Latitude'} of observer ${id+1}" type="number" min="${i?-180:-90}" max="${i?180:90}" step="any" id="${key}${id}"></label>`).join('')}</div>
      </div>`);
    $('city'+id).onchange=e=>{
      Object.assign(o,e.target.value?named(e.target.value):{name:customName(id)});updateEditor(o);
    };
    $('remove'+id).onclick=()=>{observers=observers.filter(a=>a.id!==id);makeObservers();};
    for(const key of ['lat','lon']) {
      const field=$(key+id);
      field.onkeydown=e=>{if(e.key==='Enter')field.blur();};
      field.oninput=()=>{
        if(field.value!==''&&field.checkValidity())moveObserver(o,{[key]:+field.value});
      };
      field.onblur=()=>{
        if(field.value!=='') {
          const v=Model.clamp(+field.value,+field.min,+field.max);
          if(v!==+o[key].toFixed(6))moveObserver(o,{[key]:v});
        }
        field.value=+o[key].toFixed(6);
      };
    }
    cards.insertAdjacentHTML('beforeend',`<article class="panel observer">
      <div class="cardTitle"><div class="city">${pin(o)}<strong id="name${id}"></strong><small id="loc${id}"></small></div>
      <button class="square" id="expand${id}" title="Expand observation">${icon('expand')}</button></div>
      <div class="cardBody">
        <button class="portrait" title="Inspect lunar features"><canvas id="portrait${id}"></canvas></button>
        <dl>${[['d','Distance'],['el','Elevation'],['az','Azimuth'],['size','Angular size'],['face','Facing point']].map(([key,label])=>`<div class="${key}"><dt>${label}</dt><dd id="${key}${id}"></dd></div>`).join('')}</dl>
      </div></article>`);
    $('expand'+id).onclick=$('portrait'+id).parentNode.onclick=()=>openInspection(id);
    updateEditor(o);
  }
  $('add').hidden=observers.length===4;
  invalidate();
}
function closePops(){
  all('[data-pop]').forEach(b=>{b.setAttribute('aria-expanded','false');$(b.dataset.pop).hidden=true;});
}
function setPlay(on){
  ui.playing=on;
  $('play').innerHTML=$('inspectPlay').innerHTML=icon(on?'pause':'play');
  $('play').setAttribute('aria-label',on?'Pause':'Play');
  $('play').title=(on?'Pause':'Play')+' (Space)';
  invalidate();
}
function initControls() {
  makeParams();updateParams();makeObservers();
  $('layers').innerHTML=[['lines','Lines of sight'],['orbit','Orbital path'],['labels','Location labels'],['drop','Ground projection'],['mapGrid','Earth grid'],['grid','Lunar grid'],['landmarks','Lunar landmarks']].map(args=>toggle(...args)).join('');
  document.addEventListener('change',e=>{
    if(e.target.dataset.setting){ui[e.target.dataset.setting]=e.target.checked;refreshOptions();}
  });
  $('presetList').innerHTML=scenarios.map(([title,desc],i)=>`<button data-scenario="${i}">${title}<span>${desc}</span></button>`).join('');
  all('[data-scenario]').forEach(b=>b.onclick=()=>reset(+b.dataset.scenario));
  all('[data-tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
  all('[data-pop]').forEach(b=>{
    b.setAttribute('aria-expanded','false');
    b.setAttribute('aria-controls',b.dataset.pop);
    b.onclick=()=>{
      const pop=$(b.dataset.pop),open=pop.hidden;
      closePops();
      if(open) {
        b.setAttribute('aria-expanded','true');pop.hidden=false;
        if(pop.id==='timeEdit'){
          $('day').value=Math.floor(p.time/24)+1;$('setTime').value=clockText(clockSecs());
        }
      }
    };
  });
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.anchor'))closePops();});
  $('play').onclick=$('inspectPlay').onclick=()=>setPlay(!ui.playing);
  $('scrub').oninput=$('inspectTime').oninput=e=>{
    p.time=Math.floor(p.time/24)*24+(+e.target.value)/3600;invalidate();
  };
  $('applyTime').onclick=()=>{
    if(!$('setTime').value)return;
    const [h,m,s=0]=$('setTime').value.split(':').map(Number);
    p.time=24*(Model.clamp(Math.floor(+$('day').value)||1,1,100000)-1)+h+m/60+s/3600;
    closePops();invalidate();
  };
  $('reset').onclick=()=>reset();
  $('normalized').onclick=$('actual').onclick=e=>{ui.normalized=e.target.id==='normalized';refreshOptions();};
  $('full').onchange=e=>{ui.full=e.target.checked;refreshOptions();};
  $('add').onclick=()=>{
    const id=colors.findIndex((_,i)=>!observers.some(o=>o.id===i));
    if(id===-1)return;
    const city=['Cape Town','Tokyo','New York','Paris'].find(n=>!observers.some(o=>o.name===n));
    observers.push(site(id,named(city)));makeObservers();
    $('city'+id).focus();
  };
  $('pairs').onclick=e=>{
    const row=e.target.closest('[data-pair]');
    if(!row)return;
    choosePair(+row.dataset.pair);
  };
  $('expandInset').onclick=()=>openInspection('inset');
  $('info').onclick=$('calculations').onclick=e=>{
    const calc=e.currentTarget.id==='calculations';
    $('about').showModal();$('about').scrollTop=0;
    if(calc){$('live').open=true;$('live').scrollIntoView({block:'center'});}
    invalidate();
  };
  all('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
  all('dialog').forEach(d=>d.onclick=e=>{
    const r=d.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
  });
  $('inspection').onclose=()=>{ui.inspect=null;invalidate();};
  $('expandMap').onclick=()=>{
    const big=$('overview').classList.toggle('expanded');
    $('expandMap').innerHTML=icon(big?'contract':'expand');
    $('expandMap').setAttribute('aria-label',big?'Restore dashboard':'Expand orbital view');
    $('expandMap').title=big?'Restore dashboard':'Expand orbital view';
  };
  function presentation(on){
    document.body.classList.toggle('presentation',on);
    $('present').innerHTML=icon(on?'contract':'fullscreen');
    $('present').title=on?'Exit presentation (F)':'Fullscreen presentation (F)';
    $('present').setAttribute('aria-label',on?'Exit presentation':'Fullscreen presentation');
    if(on)window.scrollTo(0,0);
    invalidate();
  }
  $('present').onclick=async()=>{
    if(document.fullscreenElement)await document.exitFullscreen();
    else if(document.body.classList.contains('presentation'))presentation(false);
    else try{await document.documentElement.requestFullscreen();}
    catch{presentation(true);}
  };
  document.onfullscreenchange=()=>presentation(!!document.fullscreenElement);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!document.querySelector('dialog[open]')){
      if(document.querySelector('.popover:not([hidden])'))closePops();
      else if($('overview').classList.contains('expanded'))$('expandMap').click();
      else if(!document.fullscreenElement)presentation(false);
    }
    if(e.altKey||e.metaKey||e.ctrlKey||e.target.closest('input,select,button,summary')||$('about').open)return;
    if(e.code==='Space'){e.preventDefault();setPlay(!ui.playing);}
    if(e.code==='KeyF')$('present').click();
  });
}
