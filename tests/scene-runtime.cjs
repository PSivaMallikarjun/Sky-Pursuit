const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict");
(async()=>{
 const three=await import("data:text/javascript;base64,"+fs.readFileSync("three.module.min.js").toString("base64"));
 let renders=0;
 class Renderer{setPixelRatio(){}setSize(){}render(){renders++}getContext(){return {isContextLost:()=>false}}dispose(){}}
 const grad={addColorStop(){}};
 const ctx=new Proxy({}, {get:(o,k)=>o[k]??(k==="createImageData"?((w,h)=>({data:new Uint8ClampedArray(w*h*4)})):k==="createLinearGradient"||k==="createRadialGradient"?()=>grad:()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 const context=vm.createContext({console,document:{createElement:()=>({getContext:()=>ctx})},innerWidth:1200,innerHeight:800,devicePixelRatio:1});
 const exports={...three,WebGLRenderer:Renderer};
 const lib=new vm.SyntheticModule(Object.keys(exports),function(){for(const [k,v] of Object.entries(exports))this.setExport(k,v)},{context});
 const modules={};
 for(const n of ["scene","aircraft","world","course","fx"])modules[n]=new vm.SourceTextModule(fs.readFileSync(""+n+".js","utf8"),{context,identifier:n});
 await modules.scene.link(s=>s.includes("three.module")?lib:modules[s.split("/").at(-1).replace(".js","")]);
 await modules.scene.evaluate();
 const scene=modules.scene.namespace.createScene({});
 for(let zone=0;zone<5;zone++)for(let view=0;view<4;view++){
   let distance=zone*780+10;
   scene.render({x:2,y:24,bank:.2,pitch:0,distance,time:1,view,speed:340},.016);
   assert.equal(scene.zone(distance),["CANYON","CITY","OCEAN","CLOUDS","FOREST"][zone]);
 }
 assert.equal(renders,20);scene.dispose();
 const {createTrial,advanceTrial}=modules.course.namespace;
 const trial=createTrial(0,20000,true);
 assert.equal(trial.precision,true);
 for(const gate of trial.gates)advanceTrial(trial,{distance:gate.distance,x:gate.x,y:gate.y});
 assert.equal(trial.hits,8);assert.equal(trial.penalty,0);
 const missed=createTrial(0,20000);
 advanceTrial(missed,{distance:100,x:100,y:100});
 assert.equal(missed.penalty,3);assert.equal(missed.index,1);
 const html=fs.readFileSync("index.html","utf8"),boot=fs.readFileSync("boot.js","utf8");
 for(const [,id] of boot.matchAll(/\$\("([A-Za-z]+)"\)/g))assert.ok(html.includes('id="'+id+'"'),"Missing UI element "+id);
 console.log("Scene construction, all regions, cameras and UI bindings passed (simulated renderer).");
})().catch(e=>{console.error(e);process.exitCode=1});
