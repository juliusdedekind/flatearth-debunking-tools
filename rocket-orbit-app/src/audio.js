import {clamp} from './flight.js'
// Procedural engine and transient effects. Speech uses a local voice when available.
export function soundSystem(prefs) {
  let ctx,engine,low,master,buffer,lastTime=-11,voice
  const speech=window.speechSynthesis
  function start() {
    if(!prefs.sound||!window.AudioContext)return
    if(ctx){ctx.resume();return}
    ctx=new AudioContext()
    master=ctx.createGain();master.connect(ctx.destination)
    buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
    const a=buffer.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
    const source=ctx.createBufferSource()
    source.buffer=buffer;source.loop=true
    low=ctx.createBiquadFilter();low.frequency.value=110
    engine=ctx.createGain();engine.gain.value=0
    source.connect(low).connect(engine).connect(master);source.start()
    voice=speech?.getVoices().find(v=>v.localService&&v.lang.startsWith('en'))
  }
  function burst(freq,amount,duration,tone=false) {
    const src=tone?ctx.createOscillator():ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter()
    if(tone) src.frequency.value=freq
    else {src.buffer=buffer;filter.frequency.value=freq}
    const time=ctx.currentTime
    gain.gain.setValueAtTime(amount*prefs.fx/100,time)
    gain.gain.exponentialRampToValueAtTime(.0001,time+duration)
    src.connect(filter).connect(gain).connect(master)
    src.start();src.stop(time+duration)
  }
  function say(phrase){
    if(!speech||!prefs.radio)return
    voice??=speech.getVoices().find(v=>v.localService&&v.lang.startsWith('en'))
    if(!voice)return
    const line=new SpeechSynthesisUtterance(phrase)
    line.voice=voice;line.volume=prefs.radio/100;line.rate=1.12
    speech.cancel();speech.speak(line)
  }
  function stop() {
    if(ctx) {engine.gain.setTargetAtTime(0,ctx.currentTime,.025);master.gain.setTargetAtTime(0,ctx.currentTime,.03)}
    speech?.cancel()
    lastTime=-11
  }
  function update(p,s) {
    if(!ctx||!prefs.sound)return
    const t=s.t,now=ctx.currentTime
    const air=p.m.globe?clamp(Math.sqrt(s.rho/1.225)*1.8):1
    const force=clamp(s.thrust/6000000)
    const volume=(force*1.65+clamp(s.speed/500)*.16)*air*prefs.engine/100
    master.gain.setTargetAtTime(1,now,.03)
    engine.gain.setTargetAtTime(!p.play?0:volume,now,.042)
    low.frequency.setTargetAtTime(110+force*65+Math.sin(t*31)*22,now,.05)
    if(p.play && lastTime<t && !p.seeking) {
      if(t<0 && Math.floor(lastTime)<Math.floor(t)) {
        burst(840,.16,.135,true)
        if(p.rate<=1)say(String(-Math.floor(t)))
      }
      const e=p.m.events.findLast(e=>e[0]>lastTime && e[0]<=t)
      if(e && e[0]>=0) {
        if(e[0]===p.m.impact?.t){
          burst(5200,.72,.94);burst(690,1.4,1.3)
          if(!p.m.straight)burst(135,4.1,2.9)
        }else if([0,152,155,163,187].includes(e[0]))burst(270,1.6*air,1.2)
        if(p.rate<=5||e[0]===p.m.insertion?.t)say(e[1])
      }
    }
    lastTime=t
  }
  return {start,stop,update}
}
