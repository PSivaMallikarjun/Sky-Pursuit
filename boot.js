import {sortie,update} from "./squad.js";
import {createCompat} from "./compat.js";
import {createTrial,advanceTrial} from "./course.js";
const $=id=>document.getElementById(id);
let canvas=$("flightCanvas"),renderer=null,mode="menu",view=0,zone=0,last=0,attempt=0;
let state={x:0,y:24,bank:0,pitch:0,distance:0,time:0,view:0,speed:340};
let keys={},pointer=null,muted=false,audio,trialMode=false,precision=false,passOwned=false,trial=null,boostHeld=false,result=null;
const day=()=>Math.floor(Date.now()/86400000);
function bestKey(){return "sky-pursuit-best-"+day()+"-"+zone+"-"+precision;}
function getBest(){try{return Number(localStorage.getItem(bestKey()))||0;}catch{return 0;}}
function saveBest(v){try{if(!getBest()||v<getBest())localStorage.setItem(bestKey(),String(v));}catch{}}
const names=["CANYON","CITY","OCEAN","CLOUDS","FOREST"],views=["CHASE","CINEMATIC","CLOSE","COCKPIT"];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Procedural stereo effects. All voices share a compressor and mute bus.
function createMix(ctx){
  const master=ctx.createGain(),limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-16;limiter.ratio.value=6;limiter.attack.value=.003;
  master.gain.value=0;limiter.connect(master).connect(ctx.destination);
  const noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  function voice(type,hz,pan=0){
    const amp=ctx.createGain(),filter=ctx.createBiquadFilter();
    const stochastic=type==="lowpass"||type==="bandpass";
    const src=stochastic?ctx.createBufferSource():ctx.createOscillator();
    if(stochastic){src.buffer=noise;src.loop=true;filter.type=type;src.connect(filter).connect(amp)}
    else{src.type=type;src.connect(amp)}
    const freq=stochastic?filter.frequency:src.frequency;
    freq.value=hz;amp.gain.value=0;
    if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan;amp.connect(p).connect(limiter)}
    else amp.connect(limiter);
    return {src,freq,vol:amp.gain,offset:stochastic?Math.random()*2:0};
  }
  const bed=[voice("lowpass",260),voice("bandpass",800,-.65),voice("bandpass",830,.65),voice("sine",90),voice("sine",440)];
  bed.forEach(v=>v.src.start(0,v.offset));
  function hit(type,a,b,volume,duration,pan=0,delay=0,attack=.006){
    const t=ctx.currentTime+delay,v=voice(type,a,pan);
    v.freq.setValueAtTime(a,t);v.freq.exponentialRampToValueAtTime(b,t+duration);
    v.vol.setValueAtTime(0,t);v.vol.linearRampToValueAtTime(volume,t+attack);
    v.vol.exponentialRampToValueAtTime(.0001,t+duration);
    v.src.start(t,v.offset);v.src.stop(t+duration+.01);
  }
  let active=false,boost=false,lock=false,previous,seen=new WeakSet(),hp=100,gate=0,hits=0;
  function mix(){
    const live=!muted&&mode==="play";
    if(active!==live){master.gain.setTargetAtTime(live?.73:0,ctx.currentTime,.018);active=live}
    if(!live)return;
    const speed=state.speed/850,power=state.boost?1.5:1;
    const set=(i,hz,vol)=>{
      bed[i].freq.setTargetAtTime(hz,ctx.currentTime,.14);
      bed[i].vol.setTargetAtTime(vol*power,ctx.currentTime,.09);
    };
    set(0,180+speed*450,.48+speed*.34);
    set(1,440+speed*1100,.09+speed*.19+Math.max(0,state.bank)*.2);
    set(2,460+speed*1100,.09+speed*.19+Math.max(0,-state.bank)*.2);
    set(3,55+speed*71,.058);set(4,310+speed*830,.014);
    if(state.boost&&!boost)hit("bandpass",170,1700,.8,1.2,0,0,.12);
    boost=state.boost;
    if(previous!==state){previous=state;hp=100;lock=false;gate=hits=0}
    if(state.trial?.index>gate){
      const ok=state.trial.hits>hits;hit("sine",ok?690:240,ok?1200:100,.12,.25);
      gate=state.trial.index;hits=state.trial.hits;
    }
    const b=state.battle;if(!b)return;
    if(b.lock&&!lock)hit("sine",1280,1450,.09,.11);
    lock=b.lock;
    if(hp>b.hp){hit("triangle",220,44,.47,.48);hit("bandpass",3700,330,.85,.42)}
    hp=b.hp;
    for(const p of b.shots){
      if(seen.has(p))continue;seen.add(p);
      const x=clamp(((p.hostile?p.from:p.to).x-state.x)/22,-.92,.92);
      if(p.hostile){
        hit("lowpass",1200,110,.94,.45,x);
        hit("sine",890,610,.11,.18,x,.14);
        hit("bandpass",2700,190,.65,.62,x,.98,.22);
      }else{
        hit("triangle",185+Math.random()*45,48,.36,.15);
        hit("bandpass",3400,510,.75,.14,x*.3);
        hit("lowpass",860,100,.46,.26,-x,.055);
        if(b.lock)hit("bandpass",5300,1800,.29,.14,x,.13);
      }
    }
    for(const p of b.burst){
      if(seen.has(p))continue;seen.add(p);
      const x=clamp((p.x-state.x)/20,-.9,.9);
      hit("lowpass",4800,105,1.25,1.6,x);
      hit("sine",116,34,.48,1.1,x,.018);
      hit("lowpass",650,65,.87,2,-x,.16,.11);
      for(let i=0;i<6;i++)hit("bandpass",3200,500,.23,.19,x,.09+Math.random()*.52);
    }
  }
  return mix;
}
let mixAudio;
function audioUpdate(){if(mixAudio)mixAudio()}
function initAudio(){
  try{
    if(!audio){audio=new AudioContext();mixAudio=createMix(audio)}
    audio.resume().catch(()=>{});audioUpdate();
  }catch{audio=null;mixAudio=null}
}
let mixed=false,chosen=false;
function step(id){
  for(const name of ["choose","regions","setup"])$(name).hidden=name!==id;
  chosen=id==="setup";
  $("routeName").textContent=mixed?"ALL LEVELS · 5 ENVIRONMENTS":names[zone]+" ONLY";
}
$("all").onclick=()=>{mixed=true;zone=0;step("setup")};
$("single").onclick=()=>{mixed=false;step("regions")};
$("back").onclick=()=>step("choose");
$("change").onclick=()=>step(mixed?"choose":"regions");
step("choose");
let battle=true,firing=false;
$("battleMode").onclick=()=>{setTrial(false);battle=true;$("battleMode").setAttribute("aria-pressed","true");$("freeMode").setAttribute("aria-pressed","false");document.querySelector(".desc").textContent="Fly with two wingmen. Follow the steering cues, hold Fire when locked, and dodge incoming shots."};
$("home").onclick=()=>{setMode("menu");step("choose");$("message").textContent=""};
$("fire").addEventListener("pointerdown",e=>{firing=true;e.target.setPointerCapture(e.pointerId)});
for(const k of ["pointerup","lostpointercapture","pointercancel"])$("fire").addEventListener(k,()=>firing=false);
function setMode(m){
  $("submitRun").hidden=true;
  firing=false;boostHeld=false;
  $("home").hidden=!["pause","result"].includes(m);
  $("fire").hidden=!battle;$("combat").hidden=!battle||m!=="play";
  mode=m;document.body.dataset.mode=m;
  $("menu").hidden=m==="play";$("hud").hidden=m!=="play";$("controls").hidden=m!=="play";
  $("pauseTitle").hidden=m!=="pause"&&m!=="result";$("pauseTitle").textContent=m==="result"?"Trial complete":"Flight paused";
  $("reticle").hidden=m!=="play";$("share").hidden=m!=="result";$("resultText").hidden=m!=="result";
  $("trialHud").hidden=!trial||m!=="play";
  $("start").textContent=m==="pause"?"RESUME FLIGHT":"START FLIGHT";
  audioUpdate();
}
function reset(){
  state={x:0,y:24,bank:0,pitch:0,distance:zone*780,time:0,view:0,speed:340};
  trial=trialMode?createTrial(state.distance,day()+zone*31+(precision?10000:0),precision):null;
  state.fixed=mixed&&!battle&&!trialMode?null:zone;state.origin=zone*780;state.battle=battle?sortie(zone):null;state.trial=trial;state.pass=passOwned;state.boost=false;boostHeld=false;throttle=340;
  view=0;keys={};pointer=null;$("camera").textContent="CHASE";$("throttle").value=340;
}
$("freeMode").onclick=()=>setTrial(false);
$("trialMode").onclick=()=>setTrial(true);
window.addEventListener("sky-pass",e=>{
  const p=e.detail;passOwned=!!p.owned;
  $("passControls").hidden=!p.available&&!passOwned;
  $("passButton").textContent=passOwned?"MANAGE FLIGHT PASS":"FLIGHT PASS · "+p.price+" / MONTH";
  $("precision").hidden=!passOwned;
  if(!passOwned&&precision){precision=false;setTrial(false);}
});
$("passButton").onclick=()=>{if(passOwned)window.SkyNative?.managePass();else window.SkyNative?.subscribe();};
$("precision").onclick=()=>{
  if(!passOwned)return;
  setTrial(true);precision=true;$("precision").setAttribute("aria-pressed","true");
};
window.SkyNative?.refreshPass();
function setTrial(value){
  battle=false;$("battleMode").setAttribute("aria-pressed","false");
  document.querySelector(".desc").textContent=value?"Fly through eight rings. Each missed gate adds three seconds.":"Explore the four regions at your own pace.";
  precision=false;$("precision").setAttribute("aria-pressed","false");
  trialMode=value;$("freeMode").setAttribute("aria-pressed",String(!value));
  $("trialMode").setAttribute("aria-pressed",String(value));
}
document.querySelectorAll("[data-zone]").forEach(b=>b.onclick=()=>{
  zone=Number(b.dataset.zone);mixed=false;step("setup");document.querySelectorAll("[data-zone]").forEach(e=>e.setAttribute("aria-pressed",String(e===b)));
});
function compatibility(){
  if(renderer){try{renderer.dispose();}catch{}}
  const next=document.createElement("canvas");next.id="flightCanvas";canvas.replaceWith(next);canvas=next;
  renderer=createCompat(canvas);$("quality").textContent="COMPATIBILITY";
}
$("start").onclick=async()=>{
  if(!chosen)return;
  if(mode==="pause"){setMode("play");last=0;initAudio();return;}
  if(mode==="loading")return;
  if(mode==="result"&&mixed)zone=0;
  const current=++attempt;
  setMode("loading");$("start").disabled=true;$("message").textContent="Preparing flight…";
  initAudio();
  if(!renderer){
    try{
      let timer;
      const scene=await Promise.race([
        import("./scene.js"),
        new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Renderer loading timed out")),8000);})
      ]).finally(()=>clearTimeout(timer));
      if(current!==attempt)return;
      renderer=scene.createScene(canvas);$("quality").textContent="3D RENDERER";
    }catch(e){if(current!==attempt)return;console.warn("Using compatibility renderer",e);compatibility();}
  }
  if(current!==attempt)return;
  reset();setMode("play");$("start").disabled=false;$("message").textContent="";
  last=0;
};
$("compat").onclick=()=>{
  ++attempt;$("start").disabled=false;$("message").textContent="";
  compatibility();reset();setMode("play");initAudio();last=0;
};
$("pause").onclick=()=>{keys={};pointer=null;setMode("pause");};
$("restart").onclick=()=>{reset();};
function nextCamera(){view=(view+1)%4;state.view=view;$("camera").textContent=views[view];}
$("camera").onclick=nextCamera;
function toggleSound(){muted=!muted;initAudio();$("flightSound").textContent=$("sound").textContent=muted?"SOUND OFF":"SOUND ON";audioUpdate();}
$("sound").onclick=toggleSound;$("flightSound").onclick=()=>{$("sound").click();$("flightSound").textContent=muted?"SOUND OFF":"SOUND ON";};
let throttle=340;
$("throttle").oninput=e=>{throttle=Number(e.target.value);audioUpdate();};
$("boost").setAttribute("aria-pressed","false");
$("boost").addEventListener("pointerdown",e=>{boostHeld=true;$("boost").setPointerCapture(e.pointerId);});
for(const event of ["pointerup","pointercancel","lostpointercapture"])
  $("boost").addEventListener(event,()=>boostHeld=false);
async function shareResult(){
  if(!result)return;
  const text="Sky Pursuit • "+result.zone+" daily trial: "+result.hits+"/8 gates, "+result.total.toFixed(2)+" s.";
  try{
    if(window.SkyNative?.shareResult){window.SkyNative.shareResult(text);return;}
    if(navigator.share){await navigator.share({title:"Sky Pursuit",text});return;}
    await navigator.clipboard.writeText(text);$("message").textContent="Result copied.";
  }catch(e){if(e.name!=="AbortError")$("message").textContent=text;}
}
$("share").onclick=shareResult;
window.addEventListener("keydown",e=>{
  const k=e.key.toLowerCase();
  if(mode!=="play"){if(k==="escape"&&mode==="pause")setMode("play");return;}
  if(["arrowup","arrowdown","arrowleft","arrowright"," ","control","shift"].includes(k) && e.target?.tagName!=="INPUT")e.preventDefault();
  keys[k]=true;if(e.repeat)return;
  if(k==="escape")$("pause").click();if(k==="c")nextCamera();
});
window.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
window.addEventListener("blur",()=>{keys={};pointer=null;boostHeld=false;if(mode==="play")setMode("pause");});
window.addEventListener("pointerdown",e=>{if(mode==="play"&&e.target===canvas){pointer={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};canvas.setPointerCapture(e.pointerId);}});
window.addEventListener("pointermove",e=>{if(pointer&&pointer.id===e.pointerId){pointer.dx=clamp((e.clientX-pointer.x)/100,-1,1);pointer.dy=clamp((e.clientY-pointer.y)/100,-1,1);}});
window.addEventListener("pointerup",e=>{if(e.pointerId===pointer?.id)pointer=null});window.addEventListener("pointercancel",e=>{if(e.pointerId===pointer?.id)pointer=null});
const profiling=window.location?.search.includes("stats=1");
let sampleStart=0,frameCount=0;
function loop(now){
  requestAnimationFrame(loop);
  let dt=last?clamp((now-last)/1000,0,.05):0;last=now;
  if(mode!=="play"||!renderer){sampleStart=frameCount=0;return;}
  if(profiling){
    if(!sampleStart)sampleStart=now;
    else if(++frameCount&&now-sampleStart>=1000){
      $("stats").textContent=Math.round(frameCount*1000/(now-sampleStart))+" FPS · "+$("quality").textContent;
      sampleStart=now;frameCount=0;
    }
  }
  let axis=(a,b)=>Number(!!(keys[a]||keys[b]));
  let roll=clamp(axis("d","arrowright")-axis("a","arrowleft")+(pointer?.dx||0),-1,1);
  let lift=clamp(axis("w","arrowup")-axis("s","arrowdown")-(pointer?.dy||0),-1,1);
  state.bank+=( -roll*.65-state.bank)*Math.min(1,dt*5);
  state.pitch+=(-lift*.15-state.pitch)*Math.min(1,dt*5);
  let yaw=Number(!!keys.e)-Number(!!keys.q);
  if(keys.shift)throttle=clamp(throttle+dt*150,180,650);
  if(keys.control)throttle=clamp(throttle-dt*150,180,650);
  $("throttle").value=throttle;
  state.boost=!!keys[" "]||boostHeld;$("boost").setAttribute("aria-pressed",String(state.boost));
  let targetSpeed=throttle+(state.boost?200:0);
  state.speed+=(targetSpeed-state.speed)*Math.min(1,dt*2);
  state.x=clamp(state.x+(roll*14+yaw*9)*dt,-27,27);state.y=clamp(state.y+lift*dt*12,12,62);
  state.time+=dt;state.distance+=dt*state.speed*.16;state.view=view;
  $("zoneName").textContent=(mixed?"ALL · ":"")+(state.fixed==null?renderer.zone(state.distance):names[zone]);
  $("speed").textContent=Math.round(state.speed);$("altitude").textContent=Math.round(state.y*20);
  $("distance").textContent=((state.distance-state.origin)/1000).toFixed(1);
  if(state.battle){
    const b=state.battle,end=update(state,dt,firing||keys.f);
    $("combat").textContent="WAVE "+b.wave+"/"+b.waves+" · HULL "+b.hp+"  ·  "+b.left+" HOSTILE  ·  "+b.guide;
    if(end==="Squadron clear"&&mixed&&zone<4){zone++;reset();return}
    if(end){setMode("result");$("pauseTitle").textContent=end;$("share").hidden=true;$("resultText").textContent=names[zone]+" · "+state.time.toFixed(1)+" s · Hull "+b.hp+"%";$("start").textContent="FLY AGAIN";return}
  }
  if(trial){
    trial.elapsed+=dt;
    const finished=advanceTrial(trial,state);
    $("trialHud").textContent="GATES "+trial.hits+"/8 · "+(trial.elapsed+trial.penalty).toFixed(1)+"s";
    if(finished){
      const total=trial.elapsed+trial.penalty,previous=getBest();saveBest(total);
      if(mixed&&zone<4){zone++;reset();return}
      result={zone:names[zone],hits:trial.hits,total};
      setMode("result");$("start").textContent="FLY AGAIN";
      $("resultText").textContent=trial.hits+"/8 gates · "+total.toFixed(2)+" s (including "+trial.penalty+" s penalty) · Best "+getBest().toFixed(2)+" s";
      $("message").textContent=previous&&total>=previous?"":"New personal best";
      $("share").hidden=false;
      if(document.documentElement?.hasAttribute("data-scores")){
        const current=result;
        const payload={day:trial.day-zone*31-(precision?10000:0),zone,precision,gates:trial.samples};
        const button=$("submitRun");
        button.hidden=false;button.disabled=false;
        button.onclick=async()=>{
          button.disabled=true;
          try{
            const response=await fetch("/api/trials",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),signal:AbortSignal.timeout(8000)});
            if(!response.ok)throw Error();
            const {ms,top}=await response.json();
            if(current!==result||mode!=="result")return;
            const rank=top.indexOf(ms);
            $("message").textContent=(rank<0?"Outside top 10":"Daily #"+(rank+1))+" · Fastest "+(top[0]/1000).toFixed(3)+" s";
            button.hidden=true;
          }catch{
            if(current!==result||mode!=="result")return;
            button.disabled=false;$("message").textContent="Time not posted. Check connection and trial date.";
          }
        };
      }
    }
  }
  audioUpdate();
  try{renderer.render(state,dt);}catch(e){console.warn("Graphics recovery",e);compatibility();}
}
window.addEventListener("webglcontextlost",e=>{e.preventDefault();if(mode==="play")compatibility();},true);
window.addEventListener("sky-render-error",()=>{if(mode==="play")compatibility();});
setMode("menu");requestAnimationFrame(loop);
