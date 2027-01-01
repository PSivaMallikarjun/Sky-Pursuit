import {squad,mist} from "./fx.js";
import * as T from "./three.module.min.js";
import {makeAircraft} from "./aircraft.js";
import {createWorld} from "./world.js";
import {makeCourse} from "./course.js";
export function createScene(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:true,powerPreference:"low-power"});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25));
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.3;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.2,950);
  scene.fog=new T.FogExp2(0xe5bb9c,.0025);
  // A panoramic sky supplies warm horizon reflections to metallic surfaces.
  const skyCanvas=document.createElement("canvas");skyCanvas.width=256;skyCanvas.height=128;
  const skyCtx=skyCanvas.getContext("2d"),gradient=skyCtx.createLinearGradient(0,0,0,128);
  [[0,"#345987"],[.38,"#a6c8df"],[.49,"#ffe0aa"],[.53,"#c68d6a"],[1,"#31485e"]].forEach(([p,c])=>gradient.addColorStop(p,c));
  skyCtx.fillStyle=gradient;skyCtx.fillRect(0,0,256,128);
  const environment=new T.CanvasTexture(skyCanvas);environment.mapping=T.EquirectangularReflectionMapping;
  environment.colorSpace=T.SRGBColorSpace;scene.environment=environment;
  scene.add(new T.HemisphereLight(0xd4eaff,0xa86d51,2.3));
  const sun=new T.DirectionalLight(0xffd5a0,3.3);sun.position.set(75,90,-65);scene.add(sun,sun.target);
  if(renderer.shadowMap){
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
    sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-72,right:72,top:72,bottom:-72,near:1,far:310});
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.075;
  }
  const flash=new T.PointLight(0xff6820,0,52);scene.add(flash);
  const dusk=new T.Color(0xe5bb9c),storm=new T.Color(0x687e99);
  let weather=0;
  const rim=new T.DirectionalLight(0x80baff,1);rim.position.set(-50,30,55);scene.add(rim);
  const jet=makeAircraft();scene.add(jet);
  // Soft engine bloom and twin condensation trails follow the aircraft.
  const glowCanvas=document.createElement("canvas");glowCanvas.width=glowCanvas.height=64;
  const gg=glowCanvas.getContext("2d"),rg=gg.createRadialGradient(32,32,0,32,32,32);
  rg.addColorStop(0,"#fff2c5");rg.addColorStop(.17,"#ffac52bb");rg.addColorStop(1,"#ff682000");
  gg.fillStyle=rg;gg.fillRect(0,0,64,64);
  const glowMap=new T.CanvasTexture(glowCanvas);
  for(let side of [-1,1]){
    let glow=new T.Sprite(new T.SpriteMaterial({map:glowMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    glow.position.set(side*.56,-.03,3.25);glow.scale.set(1.7,1.7,1);jet.add(glow);
    let trail=new T.Mesh(new T.CylinderGeometry(.015,.12,11,8,1,true),
      new T.MeshBasicMaterial({color:0xe6eff5,transparent:true,opacity:.17,depthWrite:false}));
    trail.rotation.x=Math.PI/2;trail.position.set(side*4,0,6.6);jet.add(trail);
  }
  // A soft horizontal flare at the sun.
  const flare=new T.Sprite(new T.SpriteMaterial({map:glowMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.38}));
  flare.position.set(90,75,-350);flare.scale.set(120,3,1);scene.add(flare);
  const fleet=squad(scene,jet,glowMap),cone=mist(jet,false);
  cone.scale.set(9,6,5);
  const clouds=[-1,1,0].map(()=>mist(scene,true));
  const world=createWorld(scene),courseScene=makeCourse(scene);
  scene.traverse(o=>{
    if(o.isMesh&&o.material?.isMeshStandardMaterial||o.material?.isMeshLambertMaterial){
      o.receiveShadow=true;o.castShadow=true;
    }
  });
  const capture=new T.WebGLRenderTarget(384,216);
  world.waterMat.uniforms.screen.value=capture.texture;
  let painted=false;
  let width=0,height=0,camPosition=new T.Vector3(),look=new T.Vector3();
  function resize(){
    let w=innerWidth,h=innerHeight;if(w===width&&h===height)return;
    width=w;height=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  function render(state,dt){
    resize();
    const {x,y,bank,pitch,distance,time,view}=state;
    courseScene.update(state.trial,distance);
    if(painted!==!!state.pass){
      painted=!!state.pass;
      jet.traverse(o=>{if(o.material?.userData?.flightAlloy)o.material.color.setHex(painted?0xffb86b:0xd4dee6);});
    }
    jet.position.set(x,y,0);jet.rotation.set(pitch,0,bank);jet.visible=view!==3;
    const region=state.fixed??Math.floor(distance/780)%5;
    weather+=((region===3?1:0)-weather)*Math.min(1,dt*3);
    scene.fog.color.copy(dusk).lerp(storm,weather);
    scene.fog.density=.0025+weather*.006;
    sun.position.set(75+24*Math.sin(time*.08),90,-85);
    sun.target.position.set(x*.5,10,-35);
    sun.intensity=3.4-2.25*weather;
    rim.intensity=1+weather*(.4+4*Math.pow(Math.max(0,Math.cos(time*.86)),180));
    const blast=state.battle?.burst.at(-1);
    flash.intensity=blast?1700*Math.exp(-blast.age*7):0;
    if(blast)flash.position.set(blast.x,blast.y,blast.z+blast.age*20);
    fleet(state.battle);
    cone.material.uniforms.clock.value=time;
    cone.visible=!!state.boost||Math.abs(bank)>.24;
    cone.material.uniforms.amount.value=state.boost?.85:.38;
    clouds.forEach((o,i)=>{
      o.visible=(state.fixed??Math.floor(distance/780)%5)===3;
      o.position.set((i-1)*25,31,50-((300-distance%300+i*100)%300));
      o.scale.set(94,43,76);o.material.uniforms.clock.value=time;
    });
    world.update(distance,time,state.fixed);
    if(view===0){camPosition.set(x*.82,y+3.2,13);look.set(x*.95,y,-25);}
    else if(view===1){camPosition.set(x+9*Math.cos(time*.25),y+3.4,10+3*Math.sin(time*.25));look.set(x,y,-2);}
    else if(view===2){camPosition.set(x+5,y+1.5,5.8);look.set(x,y,-3);}
    else{camPosition.set(x,y+.7,-3.8);look.set(x+bank*2,y+pitch*2,-35);}
    camera.fov=58+(state.boost?9:0);camera.updateProjectionMatrix();
    camera.position.copy(camPosition);camera.up.set(0,1,0);camera.lookAt(look);
    camera.rotateZ(-bank*(view===3?.35:.12));
    if(renderer.setRenderTarget&&region!==4&&region!==3){
      camera.updateMatrixWorld();
      world.waterMat.uniforms.horizon.value=.5+.5*new T.Vector3(x,-13,-190).project(camera).y;
      world.waters.forEach(o=>o.visible=false);
      renderer.setRenderTarget(capture);renderer.render(scene,camera);renderer.setRenderTarget(null);if(renderer.shadowMap)renderer.shadowMap.autoUpdate=false;
      world.waters.forEach(o=>o.visible=true);
    }
    renderer.render(scene,camera);
    if(renderer.shadowMap)renderer.shadowMap.autoUpdate=true;
    if(renderer.getContext().isContextLost())throw Error("Graphics context lost");
  }
  return {render,zone:d=>world.zone(d),dispose(){capture.dispose();renderer.dispose();}};
}
