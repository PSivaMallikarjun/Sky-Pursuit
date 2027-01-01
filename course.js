import * as T from "./three.module.min.js";
export function makeCourse(scene){
  const group=new T.Group();scene.add(group);
  const ringMat=new T.MeshStandardMaterial({color:0xffa654,emissive:0xe66b21,emissiveIntensity:1.2,metalness:.35,roughness:.3});
  const haloMat=new T.MeshBasicMaterial({color:0xffc27d,transparent:true,opacity:.2,depthWrite:false});
  const gates=[];
  for(let i=0;i<8;i++){
    let g=new T.Group();
    let ring=new T.Mesh(new T.TorusGeometry(7,.22,8,48),ringMat);g.add(ring);
    g.add(new T.Mesh(new T.TorusGeometry(7,.7,6,48),haloMat));
    for(let j=0;j<4;j++){
      let a=j*Math.PI/2,marker=new T.Mesh(new T.BoxGeometry(.7,.7,.7),ringMat);
      marker.position.set(Math.cos(a)*7,Math.sin(a)*7,0);g.add(marker);
    }
    group.add(g);gates.push(g);
  }
  return {update(course,distance){
    group.visible=!!course;if(!course)return;
    gates.forEach((g,i)=>{
      let p=course.gates[i];g.visible=i>=course.index;
      g.position.set(p.x,p.y,-(p.distance-distance));g.scale.setScalar(course.precision?5/7:1);
    });
  }};
}
export function createTrial(start,day,precision=false){
  let seed=(day*2654435761)>>>0;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  let gates=Array.from({length:8},(_,i)=>({
    distance:start+100+i*95,x:i===0?0:Math.round((rand()-.5)*36),y:Math.round(19+rand()*22)
  }));
  return {samples:[],gates,index:0,hits:0,penalty:0,elapsed:0,start,day,precision};
}
export function advanceTrial(trial,state){
  if(!trial)return false;
  while(trial.index<trial.gates.length && state.distance>=trial.gates[trial.index].distance){
    let g=trial.gates[trial.index];
    if(Math.hypot(state.x-g.x,state.y-g.y)<=(trial.precision?5:7))trial.hits++;else trial.penalty+=3;
    trial.samples.push({ms:Math.round(trial.elapsed*1000),x:state.x,y:state.y});
    trial.index++;
  }
  return trial.index===trial.gates.length;
}
