const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const {sortie,update}=await import('data:text/javascript;base64,'+fs.readFileSync('squad.js').toString('base64'));
 for(let level=0;level<5;level++){
  const battle=sortie(level),s={time:0,battle,x:0,y:24,bank:0};
  let result;
  for(let i=0;i<3600&&!result;i++){
   const j=battle.target;
   if(j){
    s.x+=Math.sign(j.x-s.x)*Math.min(14/60,Math.abs(j.x-s.x));
    s.y+=Math.sign(j.y-s.y)*Math.min(12/60,Math.abs(j.y-s.y));
   }
   s.time+=1/60;result=update(s,1/60,true);
  }
  assert.equal(result,'Squadron clear');assert.equal(battle.wave,level>=2?2:1);
 }
 const s={time:0,battle:sortie(),x:0,y:24,bank:0};
 let result;
 for(let i=0;i<1800&&!result;i++){s.time+=1/60;result=update(s,1/60,false)}
 assert.equal(result,'Jet down');console.log("Five sector victories and hull loss passed");
})();
