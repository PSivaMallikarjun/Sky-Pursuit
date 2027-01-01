import * as T from "./three.module.min.js";
export function makeAircraft(){
  const jet=new T.Group();
  const paintCanvas=document.createElement("canvas");paintCanvas.width=512;paintCanvas.height=512;
  const g=paintCanvas.getContext("2d");g.fillStyle="#aab8c5";g.fillRect(0,0,512,512);
  let seed=27;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<18000;i++){let v=130+Math.floor(rand()*65);g.fillStyle='rgba('+v+','+v+','+v+',.12)';g.fillRect(rand()*512,rand()*512,1,1);}
  g.strokeStyle="#657886";g.lineWidth=2;
  for(let i=0;i<=512;i+=64){g.beginPath();g.moveTo(i,0);g.lineTo(i,512);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(512,i);g.stroke();}
  for(let x=8;x<512;x+=64)for(let y=8;y<512;y+=64){g.fillStyle="#4c5e6c";g.beginPath();g.arc(x,y,2,0,Math.PI*2);g.fill();}
  const map=new T.CanvasTexture(paintCanvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
  const relief=map.clone();relief.colorSpace=T.NoColorSpace;relief.needsUpdate=true;
  const alloy=new T.MeshStandardMaterial({color:0xd4dee6,map,bumpMap:relief,bumpScale:.026,roughnessMap:relief,metalness:.68,roughness:.49,side:T.DoubleSide});
  alloy.userData.flightAlloy=true;
  const graphite=new T.MeshStandardMaterial({color:0x263544,metalness:.65,roughness:.32,side:T.DoubleSide});
  const trim=new T.MeshStandardMaterial({color:0xf27636,metalness:.35,roughness:.38,side:T.DoubleSide});
  const glass=new T.MeshPhysicalMaterial({color:0x254960,metalness:.58,roughness:.13,clearcoat:1,clearcoatRoughness:.1});
  function add(geo,mat,parent=jet){let m=new T.Mesh(geo,mat);parent.add(m);return m;}
  function hull(parent,sections,mat,offset=0){
    const pos=[],uv=[],idx=[],N=24;
    sections.forEach(([z,rx,ry,cy],j)=>{
      for(let i=0;i<=N;i++){let a=i/N*Math.PI*2;pos.push(offset+rx*Math.cos(a),cy+ry*Math.sin(a),z);uv.push(i/N,j/(sections.length-1));}
    });
    for(let j=0;j<sections.length-1;j++)for(let i=0;i<N;i++){let a=j*(N+1)+i,b=a+N+1;idx.push(a,b,a+1,b,b+1,a+1);}
    let geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();return add(geo,mat,parent);
  }
  hull(jet,[[-5.5,.025,.025,0],[-4.7,.25,.22,0],[-3.6,.49,.43,.02],[-2.5,.66,.58,.04],[-1,.8,.64,0],[.7,.85,.62,-.02],[2.2,.75,.48,-.03],[3.1,.49,.37,-.03]],alloy);
  const canopy=add(new T.SphereGeometry(1,28,18),glass);
  canopy.scale.set(.47,.48,1.45);canopy.position.set(0,.49,-2.25);
  const frame=add(new T.TorusGeometry(.46,.025,8,36),graphite);frame.position.set(0,.5,-2.8);frame.scale.y=.85;
  function plate(points,y,mat){
    let shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,z)));
    let geo=new T.ExtrudeGeometry(shape,{depth:.065,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.025,bevelThickness:.02});
    let m=add(geo,mat);m.rotation.x=Math.PI/2;m.position.y=y;return m;
  }
  function fin(sign){
    const pts=[[sign*.62,.18,.65],[sign*1.06,1.75,1.58],[sign*1.12,1.82,2.16],[sign*.7,.18,2.7]];
    let geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pts.flat(),3));geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();add(geo,alloy);
    let tip=new T.BufferGeometry();tip.setAttribute("position",new T.Float32BufferAttribute([[sign*1.02,1.56,1.48],[sign*1.06,1.75,1.58],[sign*1.12,1.82,2.16],[sign*1.06,1.58,2.25]].flat(),3));tip.setIndex([0,1,2,0,2,3]);tip.computeVertexNormals();add(tip,trim);
  }
  const exhaust=new T.MeshStandardMaterial({color:0x17212b,metalness:.8,roughness:.27,side:T.DoubleSide});
  const hot=new T.MeshBasicMaterial({color:0xff9d3d});
  for(let side of [-1,1]){
    const S=a=>a.map(([x,z])=>[x*side,z]);
    plate(S([[.47,-2.4],[1.18,-1.7],[4.15,.82],[4.22,1.35],[1.12,.95],[.55,.25]]),.03,alloy);
    plate(S([[3.35,.67],[4.15,.82],[4.22,1.35],[3.5,1.21]]),.07,trim);
    plate(S([[.52,1.15],[2.12,2.15],[2.18,2.72],[.52,2.4]]),.04,alloy);
    hull(jet,[[-.6,.37,.39,-.03],[.5,.44,.43,-.05],[2,.4,.4,-.04],[2.9,.34,.34,-.03]],alloy,side*.56);
    hull(jet,[[2.75,.37,.37,-.03],[3.15,.31,.31,-.03]],exhaust,side*.56);
    let ring=add(new T.TorusGeometry(.285,.045,8,24),graphite);ring.position.set(side*.56,-.03,3.16);
    let disc=add(new T.CircleGeometry(.26,24),hot);disc.position.set(side*.56,-.03,3.17);
    fin(side);
    // Wingtip rails, navigation lamps and segmented nozzle petals.
    const rail=add(new T.CylinderGeometry(.045,.065,1.28,10),graphite);
    rail.rotation.x=Math.PI/2;rail.position.set(side*4.13,.09,1);
    const lamp=add(new T.SphereGeometry(.074,8,6),new T.MeshBasicMaterial({color:side<0?0xff3322:0x35ff97}));
    lamp.position.set(side*4.13,.09,1.64);
    const petals=new T.InstancedMesh(new T.BoxGeometry(.108,.036,.33),graphite,16),dummy=new T.Object3D();
    for(let k=0;k<16;k++){
      let a=k*Math.PI/8;dummy.position.set(side*.56+.333*Math.sin(a),-.03+.333*Math.cos(a),2.99);
      dummy.rotation.set(.14,0,-a,"ZXY");dummy.updateMatrix();petals.setMatrixAt(k,dummy.matrix);
    }
    jet.add(petals);
    let lineGeo=new T.BufferGeometry().setFromPoints([[side*1.05,.11,-1.35],[side*3.65,.11,.95],[side*3.45,.11,1.13],[side*1.05,.11,.77]].map(p=>new T.Vector3(...p)));
    jet.add(new T.Line(lineGeo,new T.LineBasicMaterial({color:0x536674,transparent:true,opacity:.8})));
  }
  return jet;
}
