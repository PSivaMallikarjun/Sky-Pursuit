export function sortie(level=0){
 return {level,wave:1,waves:level>=2?2:1,hp:100,cool:0,next:4,shots:[],jets:[-1,1,0,-1,1].map((side,i)=>({side,ally:i<2,hp:3,x:side*12,y:25,z:-20,bank:0})),burst:[],notice:"",until:0}
}
export function update(s,dt,fire){
 const b=s.battle,t=s.time;
 if(!b)return;
 const tell=msg=>{b.notice=msg;b.until=t+.8};
 let best=Infinity;
 b.target=null;
 b.jets.forEach((j,i)=>{
  if(!j.hp)return;
  const a=t*.66+i*2.1;
  if(j.ally){
   j.x=s.x*.65+j.side*(9+Math.sin(a)*2);j.y=s.y*.8+5+Math.cos(a)*2;j.z=-10-4*Math.sin(a*.5);j.bank=s.bank*.6+.15*Math.cos(a);return;
  }
  // Alternate pursuit and flank runs. A hit triggers a short break.
  const chase=(Math.floor(t/5)+i)%3===0,evade=t<(j.breakUntil||0);
  const goalX=chase?s.x+3*Math.sin(a):s.x*.32+j.side*13+5*Math.sin(a);
  const goalY=chase?s.y+2*Math.cos(a):s.y*.36+17+j.side*5+4*Math.sin(a*.85);
  const dx=Math.max(-22,Math.min(22,goalX+(evade?(j.side||1)*9:0)))-j.x;
  j.x+=dx*Math.min(1,dt*1.6);j.y+=(goalY-j.y)*Math.min(1,dt*1.4);
  j.z+=((chase?-24:-34-(i-2)*8)+5*Math.cos(a*.6)-j.z)*Math.min(1,dt);
  j.bank=-.55*Math.tanh(dx*.22);
  let d=Math.hypot(j.x-s.x,j.y-s.y);
  if(d<best){best=d;b.target=j}
 });
 b.lock=best<6;
 b.cool-=dt;
 const enemies=b.jets.filter(j=>!j.ally&&j.hp);
 if(!enemies.length){
  b.left=0;b.guide="SECTOR CLEAR";b.shots=[];b.burst.forEach(p=>p.age+=dt);
  if(b.burst.some(p=>p.age<1))return;
  if(b.wave===b.waves)return "Squadron clear";
  b.wave++;b.jets=sortie(b.level).jets;b.burst=[];b.next=t+2.5;tell("Reinforcements");return;
 }
 if(t>=b.next){
  let j=b.target;
  b.shots.push({from:{...j},to:{x:s.x,y:s.y,z:0},age:0,life:1.45,hostile:true});
  b.next=t+3.8-.36*b.level;
 }
 if(fire&&b.cool<=0){
  b.cool=.19;
  let j=b.target;
  b.shots.push({from:{x:s.x,y:s.y,z:-2},to:b.lock?{...j}:{x:s.x,y:s.y,z:-70},age:0,life:.16});
  if(b.lock)j.breakUntil=t+.52;
  if(b.lock&&!--j.hp){
   b.burst.push({...j,age:0});tell("Rival down");
  }
 }
 b.shots=b.shots.filter(p=>{
  p.age+=dt;if(p.age<p.life)return true;
  if(p.hostile){
   if(Math.hypot(s.x-p.to.x,s.y-p.to.y)<4){b.hp-=25;tell("Hit · −25 hull")}else tell("Evaded");
  }return false
 });
 b.burst=b.burst.filter(p=>(p.age+=dt)<1.25);
 if(b.hp<=0)return "Jet down";
 b.left=enemies.length;
 b.guide=b.shots.some(p=>p.hostile)?"INCOMING · BANK NOW":t<b.until?b.notice:b.lock?"LOCKED · HOLD FIRE":(Math.abs(b.target.x-s.x)>4?(b.target.x>s.x?"RIGHT ":"LEFT "):"")+(Math.abs(b.target.y-s.y)>4?(b.target.y>s.y?"CLIMB":"DIVE"):"");
}
