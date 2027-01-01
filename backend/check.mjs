import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync("course.js","utf8").replace(/^import .*;/,"");
const {createTrial,advanceTrial}=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
const url=process.env.BASE_URL||"http://localhost:8080";
assert.match(await (await fetch(url)).text(),/<html data-scores/);
const day=Math.floor(Date.now()/86400000);
const post=body=>fetch(url+"/api/trials",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
for(let zone=0;zone<5;zone++)for(const precision of [true,false]){
 const run=createTrial(zone*780,day+zone*31+(precision?10000:0),precision);
 for(const g of run.gates){
  run.elapsed=(g.distance-run.start)/60;
  advanceTrial(run,{distance:g.distance,x:0,y:24});
 }
 const payload={day,zone,precision,gates:run.samples};
 const response=await post(payload);assert.equal(response.status,200);
 const result=await response.json();
 assert.equal(result.hits,run.hits);assert.equal(result.ms,12750+run.penalty*1000);
 assert.deepEqual((await (await post(payload)).json()).top,result.top);
 payload.gates[0].ms=10;assert.equal((await post(payload)).status,422);
 assert.equal((await post({...payload,day:day-1})).status,400);
}
console.log("10 boards passed, client and server agree, duplicates, impossible times and stale dates checked");
