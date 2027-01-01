const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict");
(async()=>{
 const elements={},events={},frames=[],renders=[];
 function el(id){return elements[id]??=( {hidden:false,disabled:false,textContent:"",value:340,dataset:{},setAttribute(){},addEventListener(){},click(){return this.onclick?.({target:this})},replaceWith(){},setPointerCapture(){}});}
 const zones=Array.from({length:5},(_,i)=>({...el("zone"+i),dataset:{zone:String(i)}}));
 const document={body:{dataset:{}},getElementById:el,querySelectorAll:()=>zones,createElement:()=>el("replacement")};
 const window={addEventListener:(k,f)=>events[k]=f};
 const context=vm.createContext({window,document,console,innerWidth:900,innerHeight:600,requestAnimationFrame:f=>frames.push(f),setTimeout,clearTimeout});
 const compat=new vm.SyntheticModule(["createCompat"],function(){this.setExport("createCompat",()=>({render:s=>renders.push({...s}),zone:()=>"CANYON",dispose(){}}))},{context});
 const scene=new vm.SyntheticModule(["createScene"],function(){this.setExport("createScene",()=>({render:s=>renders.push({...s}),zone:()=>"CANYON",dispose(){}}))},{context});
 await scene.link(()=>{});await scene.evaluate();
 const course=new vm.SyntheticModule(["createTrial","advanceTrial"],function(){
   this.setExport("createTrial",()=>({gates:[],index:0,hits:0,penalty:0,elapsed:0}));
   this.setExport("advanceTrial",()=>false);
 },{context});
 const boot=new vm.SourceTextModule(fs.readFileSync("boot.js","utf8"),{context,importModuleDynamically:()=>scene});
 const squad=new vm.SourceTextModule(fs.readFileSync("squad.js","utf8"),{context});await boot.link(s=>s.includes("squad")?squad:s.includes("course")?course:compat);await boot.evaluate();
 await el("start").click();assert.equal(document.body.dataset.mode,"menu");
 el("single").click();zones[4].onclick();await el("start").click();assert.equal(document.body.dataset.mode,"play");
 events.keydown({key:"d",repeat:false});frames.shift()(16);frames.shift()(32);
 assert.equal(renders.at(-1).fixed,4);assert.ok(renders.at(-1).distance>3120);assert.ok(renders.at(-1).x>0);
 el("camera").click();frames.shift()(48);assert.equal(renders.at(-1).view,1);
 el("throttle").oninput({target:{value:500}});frames.shift()(64);assert.ok(renders.at(-1).speed>340 && renders.at(-1).speed<500);
 el("pause").click();assert.equal(document.body.dataset.mode,"pause");
 await el("start").click();assert.equal(document.body.dataset.mode,"play");
 el("compat").click();assert.equal(document.body.dataset.mode,"play");
 console.log("Flight controls, throttle, camera, pause and compatibility passed (simulated DOM).");
})().catch(e=>{console.error(e);process.exitCode=1});
