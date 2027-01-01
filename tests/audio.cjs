const vm=require("node:vm"),assert=require("node:assert/strict"),fs=require("node:fs");
let starts=0;
function param(){return {setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(v){assert(v>0)}}}
function node(){return {connect:n=>n,gain:param(),frequency:param(),pan:param(),threshold:param(),ratio:param(),attack:param(),start(){starts++},stop(){}}}
const ctx={currentTime:0,sampleRate:48000,createGain:node,createDynamicsCompressor:node,createBiquadFilter:node,createBufferSource:node,createOscillator:node,createStereoPanner:node,createBuffer:()=>({getChannelData:()=>new Float32Array(144000)})};
const b={shots:[],burst:[],hp:100};
const env={mode:"play",muted:false,state:{x:0,bank:0,speed:340,battle:b},clamp:(n,a,c)=>Math.max(a,Math.min(n,c)),ctx};
const code=fs.readFileSync("boot.js","utf8");
const mix=vm.runInNewContext(code.slice(code.indexOf("function createMix"),code.indexOf("let mixAudio"))+";createMix(ctx)",env);
mix();assert.equal(starts,5);
b.shots.push({to:{x:1}},{hostile:true,from:{x:-9}});b.lock=true;b.hp=75;b.burst.push({x:5});env.state.boost=true;
mix();assert.equal(starts,25);mix();assert.equal(starts,25);
env.muted=true;b.shots.push({to:{x:3}});mix();assert.equal(starts,25);
console.log("Audio scheduling, deduplication and mute passed (simulated audio nodes)");
