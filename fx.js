import * as T from './three.module.min.js';
export function squad(scene,jet,texture){
 const fleet=Array.from({length:5},(_,i)=>{
  const o=jet.clone();scene.add(o);
  o.traverse(m=>{if(m.material?.userData.flightAlloy){m.material=m.material.clone();m.material.color.setHex(i<2?0x64cfff:0xee5341)}});
  const ring=new T.Mesh(new T.RingGeometry(4.8,4.98,48),new T.MeshBasicMaterial({color:0xff5233,side:T.DoubleSide}));
  if(i>=2)o.add(ring);
  return {o,ring}
 });
 const pool=Array.from({length:90},()=>{
  const p=new T.Sprite(new T.SpriteMaterial({map:texture,depthWrite:false,transparent:true}));scene.add(p);return p
 });
 return b=>{
  fleet.forEach(({o,ring},i)=>{
   let j=b?.jets[i];o.visible=!!j?.hp;if(!o.visible)return;
   o.position.set(j.x,j.y,j.z);o.rotation.z=j.bank;
   ring.material.color.setHex(j===b.target&&b.lock?0x67ffae:0xff6042);
  });
  let n=0;
  function puff(x,y,z,w,color,opacity){
   let p=pool[n++];if(!p)return;p.visible=true;p.position.set(x,y,z);p.scale.setScalar(w);p.material.color.setHex(color);p.material.opacity=opacity
  }
  for(let p of b?.shots||[])for(let k=0;k<5;k++){
   let a=Math.max(0,p.age/p.life-k*.022),v=new T.Vector3().lerpVectors(p.from,p.to,a);
   puff(v.x,v.y,v.z,2-k*.2,p.hostile?0xff3311:0xffffaa,1)
  }
  for(let p of b?.burst||[])for(let k=0;k<25;k++){
   let t=p.age,r=t*(k%7+3);
   puff(p.x+r*Math.cos(k*2.4),p.y+r*Math.sin(k*2.4)+t*5,p.z+t*20,(k%4===0?1:6+t*11),k%4===0?0xffcc65:t<.34?0xff6810:0x413f43,Math.max(0,1-t/1.25))
  }
  for(;n<pool.length;n++)pool[n].visible=false
 }
}
export function mist(parent,cloud){
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.BackSide,uniforms:{amount:{value:1},clock:{value:0}},
 vertexShader:`varying vec3 v,eye;void main(){v=position;eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}`,
 fragmentShader:`varying vec3 v,eye;uniform float amount,clock;
 float hash(vec3 p){return fract(sin(dot(p,vec3(17.1,91.7,43.1)))*4173.5);}
 float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=0.;
 for(int j=0;j<8;j++){vec3 m=mod(floor(float(j)/vec3(1.,2.,4.)),2.);vec3 w=mix(1.-f,f,m);n+=hash(i+m)*w.x*w.y*w.z;}return n;}
 void main(){vec3 d=normalize(v-eye);vec3 a=(-.5-eye)/d,b=(.5-eye)/d;
 vec3 lo=min(a,b);float start=max(0.,max(lo.x,max(lo.y,lo.z)));float stepLen=(length(v-eye)-start)/14.;float sum=0.;
 for(int i=0;i<14;i++){vec3 p=eye+d*(start+(float(i)+.5)*stepLen);
 ${cloud?'sum+=max(0.,noise(p*5.+clock*.025)+.4*noise(p*11.)-.48)*(1.-smoothstep(.23,.51,length(p)));':'sum+=(.7+.3*sin(56.*p.z-clock*19.))*exp(-35.*abs(length(p.xy)-(.5+p.z)*.5))*(1.-smoothstep(.15,.5,p.z));'}
 }gl_FragColor=vec4(mix(vec3(.26,.34,.47),vec3(1.,.94,.84),smoothstep(-.4,.32,v.y+.12*v.x)),min(.83,sum*amount*stepLen*3.));}`});
 let o=new T.Mesh(new T.BoxGeometry(),mat);parent.add(o);return o
}
export function ocean(){
 const uniforms={clock:{value:0},screen:{value:null},horizon:{value:.5}};
 return new T.ShaderMaterial({uniforms,vertexShader:`
 uniform float clock;varying vec4 clip;varying vec2 slope;
 void main(){vec3 p=position;slope=vec2(0.);
 for(int i=0;i<30;i++){float n=float(i),k=.06*pow(1.15,n);vec2 d=vec2(cos(n*2.4),sin(n*2.4));
 float phase=dot(d,p.xy)*k+clock*sqrt(k*9.81);
 p.z+=.018*sin(phase)/k;slope+=d*.018*cos(phase);}
 clip=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_Position=clip;}`,
 fragmentShader:`uniform sampler2D screen;uniform float horizon;varying vec4 clip;varying vec2 slope;
 void main(){vec2 uv=.5+.5*clip.xy/clip.w;vec2 q=vec2(uv.x,2.*horizon-uv.y)+slope*.12;
 vec4 sampleColor=texture2D(screen,clamp(q,.001,.999));
 vec3 reflected=mix(vec3(.38,.57,.76),sampleColor.rgb,sampleColor.a);
 float fresnel=pow(clamp(uv.y/max(.01,horizon),0.,1.),3.);
 vec3 col=mix(vec3(.012,.21,.25),reflected,.29+.56*fresnel)+vec3(1.,.66,.3)*pow(max(0.,1.-abs(uv.x-.73+slope.x)),38.);
 gl_FragColor=vec4(mix(col,vec3(.8,.56,.38),smoothstep(120.,530.,clip.w)),1.);
 #include <colorspace_fragment>
 }`})
}
