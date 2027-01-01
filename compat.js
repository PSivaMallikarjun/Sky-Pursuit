export function createCompat(canvas){
  const g=canvas.getContext("2d");if(!g)throw Error("Canvas unavailable");
  let w=0,h=0;
  const rand=n=>{let a=Math.sin(n*78.233)*43758.5453;return a-Math.floor(a);};
  function poly(p,c){g.fillStyle=c;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();}
  function render(s){
    if(w!==innerWidth||h!==innerHeight){w=innerWidth;h=innerHeight;let r=Math.min(devicePixelRatio||1,1.3);canvas.width=w*r;canvas.height=h*r;g.setTransform(r,0,0,r,0,0);}
    let horizon=h*(.43+s.pitch*.13),zone=s.fixed??Math.floor(s.distance/780)%5;
    let sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,"#23436b");sky.addColorStop(.44,"#ffc78d");sky.addColorStop(1,"#316378");
    g.fillStyle=sky;g.fillRect(0,0,w,h);
    let sun=g.createRadialGradient(w*.77,horizon-h*.15,0,w*.77,horizon-h*.15,h*.28);
    sun.addColorStop(0,"#fff9df");sun.addColorStop(.09,"#ffd79e");sun.addColorStop(1,"#ffb46a00");g.fillStyle=sun;g.fillRect(0,0,w,h);
    for(let i=0;i<24;i++){let x=rand(i+30)*w,y=horizon-rand(i+50)*h*.38;
      g.fillStyle="#ffe6c24d";g.beginPath();g.ellipse(x,y,w*(.02+rand(i)*.08),h*.014,0,0,Math.PI*2);g.fill();}
    g.save();g.translate(-s.x*w*.006,0);
    for(let i=0;i<36;i++){
      let z=(i/36+(s.distance/1000)%1)%1,q=z*z,base=horizon+h*(.03+q*.83);
      for(let side of [-1,1]){
        let x=w*.5+side*w*(.09+q*.66),a=w*(.008+q*.14),b=h*(.01+q*(.16+rand(i+7)*.27));
        if(zone===4){for(let k=0;k<9;k++){let u=x+side*a*(k-4)*.35,v=base+rand(i+k)*a*.35;poly([[u-a*.18,v],[u,v-b*.65],[u+a*.18,v]],k%2?"#215746":"#398062")}}
        else if(zone===1){poly([[x-a,base],[x-a,base-b],[x+a,base-b],[x+a,base]],"#596d82");
          g.fillStyle="#ffd49a";for(let k=1;k<6;k++)g.fillRect(x-a*.7,base-b*k/6,a*1.4,Math.max(1,q*2));}
        else if(zone!==2){poly([[x-a,base],[x-a*.6,base-b*.7],[x,base-b],[x+a*.8,base-b*.6],[x+a,base]],"#a96749");
          poly([[x,base-b],[x+a*.8,base-b*.6],[x+a,base],[x,base]],"#754532");}
        else{g.fillStyle="#ffd59555";g.fillRect(x,base,a*2,Math.max(1,q*3));}
      }
    }g.restore();
    if(s.battle){
      const project=p=>[w*.5+(p.x-s.x)*h/(13-p.z),h*.46-(p.y-s.y-3)*h/(13-p.z)];
      for(const j of s.battle.jets)if(j.hp){
        let [a,b]=project(j),r=h*3.6/(13-j.z);g.save();g.translate(a,b);g.rotate(-j.bank);
        for(let sign of [-1,1]){
          poly([[0,-.6*r],[sign*r,.12*r],[sign*.22*r,.05*r],[sign*.5*r,.3*r],[0,.26*r]],j.ally?"#69b5dc":"#983c32");
          poly([[sign*.13*r,.2*r],[sign*.27*r,-.5*r],[sign*.32*r,.17*r]],"#2a384b");
          g.fillStyle="#ffc165";g.beginPath();g.arc(sign*.12*r,.22*r,.06*r,0,7);g.fill()
        }
        poly([[-r,0],[0,-r*.4],[r,0],[0,r*.17]],j.ally?"#59dcff":"#e63625");
        g.strokeStyle=j===s.battle.target&&s.battle.lock?"#64ffad":"#ff623c";
        if(!j.ally){g.beginPath();g.arc(0,0,r*1.2,0,Math.PI*2);g.stroke()}g.restore()
      }
      for(const p of s.battle.burst){let [a,b]=project(p);for(let i=0;i<20;i++){g.fillStyle=i%3?"#ff8c28aa":"#463a38aa";g.beginPath();g.arc(a+Math.cos(i)*p.age*70,b+Math.sin(i)*p.age*70-p.age*30,18*(1-p.age),0,7);g.fill()}}
      for(const p of s.battle.shots){let a=p.age/p.life,v={};for(const k of ["x","y","z"])v[k]=p.from[k]*(1-a)+p.to[k]*a;
        let [u,b]=project(v);g.fillStyle=p.hostile?"red":"yellow";g.fillRect(u,b,6,9)}
    }
    if(s.trial){
      for(const gate of s.trial.gates.slice(s.trial.index,s.trial.index+3).reverse()){
        let depth=gate.distance-s.distance;if(depth<0||depth>180)continue;
        let scale=h*.9/(depth+13),cx=w*.5+(gate.x-s.x)*scale,cy=h*.43-(gate.y-s.y)*scale;
        g.strokeStyle="#ffc074";g.lineWidth=Math.max(2,scale*.28);
        g.beginPath();g.ellipse(cx,cy,(s.trial.precision?5:7)*scale,(s.trial.precision?5:7)*scale,0,0,Math.PI*2);g.stroke();
      }
    }
    if(s.view!==3){
      g.save();g.translate(w*.54+s.x*w*.004,h*.69);g.rotate(s.bank*.65);
      let k=Math.min(w,h)*(s.view===2?.18:.14);g.scale(k,k);
      let metal=g.createLinearGradient(-1,-1,1,1);metal.addColorStop(0,"#d6e4ed");metal.addColorStop(.48,"#718da4");metal.addColorStop(1,"#293c53");
      poly([[-.1,-1],[.1,-1],[.24,-.25],[1,.5],[.94,.7],[.2,.4],[.32,.83],[-.32,.83],[-.2,.4],[-.94,.7],[-1,.5],[-.24,-.25]],metal);
      poly([[-.1,-.6],[0,-.88],[.1,-.6],[.14,-.27],[-.14,-.27]],"#213d55");
      for(let side of [-1,1]){poly([[side*.15,.68],[side*.34,.25],[side*.1,.56]],"#e87939");g.fillStyle="#ffad4c";g.fillRect(side*.18,.78,.09,.15);}
      g.restore();
    }
  }
  return {render,zone:d=>["CANYON","CITY","OCEAN","CLOUDS","FOREST"][Math.floor(d/260/3)%5],dispose(){}};
}
