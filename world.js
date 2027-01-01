import {ocean} from "./fx.js";
import * as T from "./three.module.min.js";
export function createWorld(scene){
  let seed=153;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const mix=(a,b,t)=>a+(b-a)*t, smooth=t=>t*t*(3-2*t);
  function hash(x,y){let a=Math.sin(x*127.1+y*311.7)*43758.5453;return a-Math.floor(a);}
  function noise(x,y){
    let a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b);
    return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v);
  }
  function fb(x,y){let n=0,a=.56;for(let i=0;i<4;i++){n+=a*(1-Math.abs(noise(x,y)*2-1));x=x*2.07+13;y=y*2.07+7;a*=.48;}return n;}
  const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.8,...extra});
  const box=new T.BoxGeometry(1,1,1);
  function mesh(parent,geo,material){let m=new T.Mesh(geo,material);parent.add(m);return m;}
  function instances(parent,geo,material,items){
    if(!items.length)return;
    let m=new T.InstancedMesh(geo,material,items.length),o=new T.Object3D();
    items.forEach(([x,y,z,a,b,c,color,rot=0],i)=>{o.position.set(x,y,z);o.scale.set(a,b,c);o.rotation.y=rot;o.updateMatrix();m.setMatrixAt(i,o.matrix);if(color!==undefined)m.setColorAt(i,new T.Color(color));});
    parent.add(m);return m;
  }
  function canvasTexture(size,paint){
    let c=document.createElement("canvas");c.width=c.height=size;paint(c.getContext("2d"),size);
    let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
  }
  const cloudMap=canvasTexture(128,(g,n)=>{
    let im=g.createImageData(n,n);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      let dx=(x-n/2)/(n/2),dy=(y-n/2)/(n/2),edge=Math.max(0,1-Math.hypot(dx,dy));
      let a=Math.max(0,Math.min(1,(fb(x/25,y/25)-.27)*3))*Math.pow(edge,.65);
      let k=(y*n+x)*4;im.data.set([255,244,225,a*220],k);
    }g.putImageData(im,0,0);
  });
  const windowMap=canvasTexture(128,(g,n)=>{
    g.fillStyle="#253949";g.fillRect(0,0,n,n);
    for(let x=2;x<n;x+=16)for(let y=2;y<n;y+=12){
      let lit=random()>.58;g.fillStyle=lit?"#eab97e":"#7894a6";g.fillRect(x,y,12,8);
      g.fillStyle=lit?"#9b775b":"#465f73";g.fillRect(x+2,y+5,7,2);
      g.fillStyle="#aec1cb";g.fillRect(x,y,1,7);
    }
  });
  windowMap.wrapS=windowMap.wrapT=T.RepeatWrapping;windowMap.repeat.set(2,5);
  const waterMat=ocean(),waters=[];
  const rockMat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
  const treeMat=mat(0xffffff), cityMat=mat(0xffffff,{map:windowMap,metalness:.25,roughness:.42});
  const cloudMat=new T.SpriteMaterial({map:cloudMap,transparent:true,depthWrite:false,opacity:.88});
  const chunks=[],traffic=[],length=260,count=15;
  const zones=["CANYON","CITY","OCEAN","CLOUDS","FOREST"];
  for(let i=0;i<count;i++){
    let group=new T.Group();scene.add(group);let zone=Math.floor(i/3);
    let water=mesh(group,new T.PlaneGeometry(600,260,72,48),waterMat);waters.push(water);
    water.rotation.x=-Math.PI/2;water.position.y=-13;
    if(zone!==2){
      let geo=new T.PlaneGeometry(360,length+2,80,54);geo.rotateX(-Math.PI/2);
      let p=geo.attributes.position,cols=[];
      for(let j=0;j<p.count;j++){
        let x=p.getX(j),z=p.getZ(j),side=Math.abs(x);
        let n=fb(x/28+i*19,z/32+i*4);
        let rise=Math.max(0,Math.min(1,(side-30)/62));
        let y=-18+rise*(28+75*n)+Math.max(0,side-120)*.12;
        if(zone===1)y=-15+rise*8+n*2;
        if(zone===3)y=-21+rise*(18+42*n);
        if(zone===0)y+=rise*3*Math.sin(y*.95+x*.12);
        if(zone===4)y=-9+n*12+rise*14;
        p.setY(j,y);
        let col=zone===4?new T.Color(0x376345):zone===1?new T.Color(0x59616a):new T.Color().setHSL(.045+n*.025,.43,.23+n*.2+Math.sin(y*.9)*.055+.026*Math.sin(y*3.1));
        cols.push(col.r,col.g,col.b);
      }
      geo.setAttribute("color",new T.Float32BufferAttribute(cols,3));geo.computeVertexNormals();mesh(group,geo,rockMat);
    }
    if(zone===0||zone===4){
      let trees=[];
      for(let j=0;j<(zone===4?2150:320);j++){
        let x=(random()<.5?-1:1)*(zone===4?9+random()*122:30+random()*33),z=(random()-.5)*length;
        let rise=Math.max(0,Math.min(1,(Math.abs(x)-30)/62)),n=fb(x/28+i*19,z/32+i*4);
        let y=-18+rise*(28+75*n)+Math.max(0,Math.abs(x)-120)*.12;
        if(zone===4)y=-9+n*12+rise*14;let h=zone===4?3+random()*6:1+random()*2.4;trees.push([x,y+h*.65,z,h*.45,h*1.8,h*.45,random()<.5?0x315b3b:0x47734d]);
      }
      const profile=[[0,-.55],[1,-.43],[.52,-.17],[.81,-.2],[.39,.07],[.61,.04],[0,.53]];
      instances(group,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),6),treeMat,trees);
    }
    if(zone===1){
      let buildings=[],cars=[];
      for(let side of [-1,1])for(let j=0;j<24;j++){
        let x=side*(37+(j%3)*14+random()*4),z=-length/2+Math.floor(j/3)*32+random()*4,h=15+random()*48;
        buildings.push([x,-14+h/2,z,9+random()*4,h,12+random()*6,0xb2c1c9]);
      }
      instances(group,box,cityMat,buildings);
      for(let side of [-1,1]){let road=mesh(group,box,mat(0x414d57));road.position.set(side*24,-12,0);road.scale.set(15,.4,length);}
      for(let j=0;j<50;j++)cars.push([(random()<.5?-1:1)*(18+random()*12),-11.4,(random()-.5)*length,1,.65,2,random()<.5?0xffbd72:0xbac8d1]);
      let carMesh=instances(group,box,mat(0xffffff),cars);
      traffic.push({mesh:carMesh,items:cars});
    }
    if(zone===2){
      let islands=[];
      for(let j=0;j<20;j++){let x=(random()<.5?-1:1)*(45+random()*110);islands.push([x,-14,(random()-.5)*length,12+random()*20,4+random()*16,12+random()*19,0x876950]);}
      instances(group,new T.ConeGeometry(1,1,9),treeMat,islands);
    }
    for(let j=0;j<(zone===3?22:7);j++){
      let cl=new T.Sprite(cloudMat.clone());cl.position.set((random()-.5)*230,18+random()*75,(random()-.5)*length);
      let w=22+random()*40;cl.scale.set(w,w*.38,1);group.add(cl);
    }
    if(zone===3)for(let k=0;k<6;k++){
      let ray=new T.Sprite(new T.SpriteMaterial({map:cloudMap,rotation:-.52,opacity:.13,depthWrite:false,blending:T.AdditiveBlending}));
      ray.position.set(24-k*9,42,-80+k*4);ray.scale.set(8+k,155,1);group.add(ray)
    }
    chunks.push({group,zone});
  }
  const sunCanvas=document.createElement("canvas");sunCanvas.width=sunCanvas.height=128;
  const sg=sunCanvas.getContext("2d"),gr=sg.createRadialGradient(64,64,0,64,64,64);
  gr.addColorStop(0,"#fff8df");gr.addColorStop(.08,"#fff2c6");gr.addColorStop(.25,"#ffbe6e77");gr.addColorStop(1,"#ff9c4a00");
  sg.fillStyle=gr;sg.fillRect(0,0,128,128);
  const sun=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(sunCanvas),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  sun.position.set(90,75,-350);sun.scale.set(75,75,1);scene.add(sun);
  return {zones,waters,waterMat,update(distance,time,fixed){
    const span=fixed==null?length*count:780;
    chunks.forEach(({group},i)=>{
      group.visible=fixed==null||chunks[i].zone===fixed;
      let z=distance-(i+.5)*length;
      z=((z+span-length/2)%span+span)%span-span+length/2;
      group.position.z=z;
    });
    waterMat.uniforms.clock.value=time;
    const dummy=new T.Object3D();
    for(const {mesh,items} of traffic){
      items.forEach(([x,y,z,a,b,c],i)=>{
        dummy.position.set(x,y,((z+time*(x>0?8:-8)+length/2)%length+length)%length-length/2);
        dummy.scale.set(a,b,c);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
      });mesh.instanceMatrix.needsUpdate=true;
    }
  },zone(distance){return zones[Math.floor(distance/length/3)%5];}};
}
