import * as T from "./three.module.min.js";
const $ = (q) => document.querySelector(q),
  canvas = $("canvas"),
  r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true }),
  s = new T.Scene(),
  c = new T.PerspectiveCamera(55, 1, 0.1, 600),
  random = Math.random;
onresize = () => {
  r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  r.setSize(innerWidth, innerHeight);
  c.aspect = innerWidth / innerHeight;
  c.updateProjectionMatrix();
};
onresize();
s.fog = new T.FogExp2(0xffc296, 0.006);
s.add(new T.HemisphereLight(0xf1f6ff, 0xe99e86, 2));
const light = new T.DirectionalLight(0xffdeac, 3);
light.position.set(6, 4, -4);
s.add(light);
function mesh(parent, g, m, x = 0, y = 0, z = 0) {
  let o = new T.Mesh(
    g,
    m.isMaterial
      ? m
      : new T.MeshStandardMaterial({
          color: m,
          roughness: 0.43,
          metalness: 0.3,
        }),
  );
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
const box = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 24, 16),
  white = new T.MeshBasicMaterial({ color: 0xfffbd4 });
function glow(parent, color, w, h, x, y, z, opacity = 1) {
  let a = document.createElement("canvas");
  a.width = a.height = 128;
  let ctx = a.getContext("2d"),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "white");
  g.addColorStop(0.3, "#ffffff88");
  g.addColorStop(1, "#ffffff00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  let o = new T.Sprite(
    new T.SpriteMaterial({
      map: new T.CanvasTexture(a),
      color,
      opacity,
      depthWrite: false,
      fog: false,
    }),
  );
  o.scale.set(w, h, 1);
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
const plane = new T.Group();
s.add(plane);
const steel = 0x8298ae,
  dark = 0x172a43,
  orange = 0xff5815;
function tube(x, y, z, a, b, l, m) {
  let o = mesh(plane, new T.CylinderGeometry(a, b, l, 24), m, x, y, z);
  o.rotation.x = Math.PI / 2;
  return o;
}
tube(0, 0, -2.4, 0.63, 0.02, 3.6, steel);
tube(0, 0, 0.55, 0.48, 0.65, 2.5, steel);
mesh(plane, ball, dark, 0, 0.43, -1.17).scale.set(0.415, 0.42, 1.15);
function panel(points, y, color) {
  let path = new T.Shape(points.map(([x, z]) => new T.Vector2(x, z)));
  let o = mesh(
    plane,
    new T.ExtrudeGeometry(path, {
      depth: 0.09,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 1,
    }),
    color,
    0,
    y,
    0,
  );
  o.rotation.x = Math.PI / 2;
  return o;
}
for (let i of [-1, 1]) {
  panel(
    [
      [0.32 * i, -1.9],
      [3.75 * i, 1.05],
      [3.75 * i, 1.64],
      [0.35 * i, 1.13],
    ],
    0.05,
    steel,
  );
  panel(
    [
      [0.75 * i, -0.94],
      [3.7 * i, 1.12],
      [3.7 * i, 1.38],
      [0.75 * i, -0.46],
    ],
    0.09,
    dark,
  );
  panel(
    [
      [3 * i, 0.66],
      [3.66 * i, 1.13],
      [3.66 * i, 1.31],
      [3 * i, 0.85],
    ],
    0.13,
    orange,
  );
  panel(
    [
      [0.45 * i, 1.1],
      [1.94 * i, 2.32],
      [1.85 * i, 2.85],
      [0.35 * i, 2.43],
    ],
    0.06,
    steel,
  );
  for (let j of [0, 1]) {
    let fin = panel(
      [
        [0, 0.42 + j * 0.25],
        [i * (1.38 - j * 0.22), 1.72],
        [i * (1.38 - j * 0.22), 2.18],
        [0, 2.08],
      ],
      0.12,
      j ? orange : dark,
    );
    fin.position.x = i * (0.61 + j * 0.06);
    fin.rotateY(i * 1.22);
  }
  tube(i * 0.55, 0, 0.9, 0.38, 0.48, 3.1, steel);
  tube(i * 0.55, 0, 2.49, 0.32, 0.41, 0.55, dark);
  tube(i * 0.55, 0, 2.81, 0.27, 0.27, 0.12, white);
  tube(
    i * 0.55,
    0,
    3.8,
    0.01,
    0.27,
    2,
    new T.MeshBasicMaterial({
      color: 0xff9632,
      transparent: true,
      opacity: 0.8,
    }),
  );
  glow(plane, 0xff6015, 2, 2, i * 0.55, 0, 3);
  glow(plane, 0xffb755, 5, 0.16, i * 0.55, 0, 3);
  tube(i * 3.74, 0.04, 1.23, 0.06, 0.06, 1.34, dark);
  tube(i * 2, -0.14, 0.43, 0.09, 0.01, 1.7, 0xbac7ce);
}
const enemy = plane.clone();
s.add(enemy);
enemy.scale.setScalar(0.85);
const world = new T.Group();
s.add(world);
function batch(g, m, n, init) {
  let inst = new T.InstancedMesh(g, m, n),
    o = new T.Object3D();
  for (let i = 0; i < n; i++) {
    init(o, i, inst);
    o.updateMatrix();
    inst.setMatrixAt(i, o.matrix);
  }
  world.add(inst);
}
let rock = new T.CylinderGeometry(0.64, 1, 1, 17, 16),
  p = rock.attributes.position;
for (let i = 0; i < p.count; i++) {
  let k = 1;
  for (let j = 1; j <= 16; j *= 2)
    k +=
      (0.15 *
        Math.abs(Math.sin(j * (p.getX(i) * 3 + p.getY(i) * 2 + p.getZ(i))))) /
      Math.sqrt(j);
  p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
}
rock.computeVertexNormals();
batch(
  rock,
  new T.MeshStandardMaterial({ flatShading: true }),
  220,
  (o, i, a) => {
    let h = 14 + random() * 57;
    o.position.set(
      (i % 2 ? 1 : -1) * (54 + random() * 34),
      h / 2 - 3,
      45 - i * 4.7,
    );
    o.scale.set(23, h, 27);
    a.setColorAt(i, new T.Color().setHSL(0.04, 0.31, 0.23 + random() * 0.19));
  },
);
batch(
  new T.ConeGeometry(1, 4, 6),
  new T.MeshLambertMaterial(),
  4000,
  (o, i, a) => {
    o.position.set(
      (i % 2 ? 1 : -1) * (19 + random() * 22),
      1,
      20 - random() * 998,
    );
    o.scale.setScalar(0.4 + random());
    a.setColorAt(i, new T.Color().setHSL(0.21, 0.44, 0.09 + random() * 0.19));
  },
);
let tex = document.createElement("canvas");
tex.width = 128;
tex.height = 512;
let ctx = tex.getContext("2d");
ctx.fillStyle = "#253450";
ctx.fillRect(0, 0, 128, 512);
for (let x = 1; x < 128; x += 8)
  for (let y = 1; y < 512; y += 10) {
    ctx.fillStyle = random() < 0.18 ? "#ffce85" : "#49627a";
    ctx.fillRect(x, y, 6, 7);
  }
let map = new T.CanvasTexture(tex);
map.colorSpace = T.SRGBColorSpace;
batch(box, new T.MeshLambertMaterial({ map }), 220, (o, i) => {
  let h = 16 + random() * 85;
  o.scale.set(10, h, 11);
  o.position.set(
    (i % 2 ? 1 : -1) * (27 + random() * 26),
    h / 2,
    -1000 - i * 4.45,
  );
});
for (let z of [-1140, -1620]) {
  mesh(world, box, 0x993a24, 0, 29, z).scale.set(90, 1.5, 5);
  for (let i of [-1, 1])
    mesh(world, box, 0xa84120, 20 * i, 26, z).scale.set(2, 52, 3);
}
let cloud = glow(world, 0xffefe0, 45, 30, 0, 70, -80, 0.74);
for (let i = 0; i < 320; i++) {
  let o = cloud.clone();
  o.position.set(
    random() * 240 - 120,
    i < 180 ? 42 + random() * 32 : random() * 35,
    -(i < 180 ? random() * 3000 : 2950 + random() * 1240),
  );
  world.add(o);
}
let sea = mesh(
  s,
  new T.PlaneGeometry(550, 500, 120, 140),
  new T.MeshPhongMaterial({
    color: 0x23627b,
    specular: 0xffdba1,
    shininess: 24,
    flatShading: true,
  }),
  0,
  0,
  -210,
);
sea.rotation.x = -Math.PI / 2;
const clock = { value: 0 },
  travel = { value: 0 };
const reflection = new T.WebGLRenderTarget(512, 320);
sea.material = new T.ShaderMaterial({
  uniforms: { clock, travel, viewMap: { value: reflection.texture } },
  vertexShader: `
 uniform float clock,travel;
 varying vec4 clip;
 varying vec3 normalW;
 void main(){
 vec3 v=position;
 vec2 slope=vec2(0.);
 for(int i=0;i<30;i++){
 float n=float(i),k=.11*pow(1.103,n);
 vec2 dir=vec2(sin(n*2.4),cos(n*2.4));
 float a=dot(v.xy+vec2(0.,travel),dir)*k+clock*sqrt(k*9.8);
 v.z+=.024*sin(a)/k;
 slope+=.024*cos(a)*dir;
 }
 normalW=normalize(vec3(-slope.x,1.,slope.y));
 clip=projectionMatrix*modelViewMatrix*vec4(v,1.);
 gl_Position=clip;
 }`,
  fragmentShader: `
 uniform sampler2D viewMap;
 varying vec4 clip;
 varying vec3 normalW;
 void main(){
 vec2 uv=clip.xy/clip.w*.5+.5;
 vec2 reflectUV=vec2(uv.x,.94-uv.y)+normalW.xz*.09;
 vec3 sky=texture2D(viewMap,reflectUV).rgb;
 vec3 water=mix(vec3(.014,.13,.18),sky,.36);
 water+=vec3(1.,.63,.27)*pow(max(0.,dot(normalize(normalW),normalize(vec3(.08,1.,.1)))),240.)*.45;
 gl_FragColor=vec4(mix(water,vec3(1.,.57,.34),smoothstep(42.,260.,clip.w)),1.);
 #include <colorspace_fragment>
 }`,
});
glow(s, 0xffbf79, 140, 1.4, 28, 29, -150, 0.7);
for (let i = 0; i < 7; i++)
  glow(s, 0xffda98, 3 + i, 100, 18 - i * 6, 26, -120, 0.15).material.rotation =
    -0.3 - i * 0.06;
let mode = "menu",
  time = 0,
  d = 0,
  kills = 0,
  lives = 5,
  age = 0,
  lock = 0,
  x = 0,
  y = 12,
  tx = 0,
  ty = 12,
  drag,
  keys = {},
  enabled = true,
  audio;
const best = () =>
  ($("#best").textContent = "BEST  " + (localStorage.skyBest || 0) + " / 12");
best();
function beep(f, duration) {
  if (!enabled || !audio) return;
  let osc = audio.createOscillator(),
    gain = audio.createGain();
  osc.type = "sawtooth";
  osc.frequency.value = f;
  osc.frequency.exponentialRampToValueAtTime(35, audio.currentTime + duration);
  gain.gain.value = 0.07;
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + duration);
}
$("#sound").onclick = (e) => {
  enabled = !enabled;
  e.target.textContent = enabled ? "SOUND ON" : "SOUND OFF";
};
function menu(state) {
  mode = state;
  for (let el of document.querySelectorAll("main,header,footer,#shade"))
    el.hidden = state === "play";
  $("#hud").hidden = $("#aim").hidden = state !== "play";
  if (state === "play") return;
  $("h1").textContent =
    state === "pause" ? "Paused" : kills >= 12 ? "Victory" : "Jet down";
  $("p").textContent =
    kills + " of 12 jets intercepted   •   " + Math.floor(d) + " m flown";
  $("#start").textContent = state === "pause" ? "RESUME　▶" : "FLY AGAIN　▶";
  best();
}
$("#start").onclick = () => {
  audio ??= new AudioContext();
  audio.resume();
  if (mode !== "pause") {
    d = kills = age = lock = x = tx = 0;
    lives = 5;
    y = ty = 12;
    enemy.visible = true;
  }
  menu("play");
  beep(320, 0.36);
};
$("#pause").onclick = () => menu("pause");
onblur = () => {
  keys = {};
  drag = null;
  if (mode === "play") menu("pause");
};
onkeydown = (e) => {
  keys[e.key.toLowerCase()] = 1;
  if (!e.repeat && e.key === "Escape") {
    if (mode === "play") menu("pause");
    else if (mode === "pause") $("#start").click();
  }
};
onkeyup = (e) => (keys[e.key.toLowerCase()] = 0);
onpointerdown = (e) => {
  if (mode === "play") drag = [e.clientX, e.clientY, tx, ty];
};
onpointermove = (e) => {
  if (drag) {
    tx =
      drag[2] +
      ((e.clientX - drag[0]) * 40) / Math.min(innerWidth, innerHeight);
    ty = drag[3] - ((e.clientY - drag[1]) * 32) / innerHeight;
  }
};
onpointerup = onpointercancel = () => (drag = null);
let sparks = Array.from({ length: 42 }, (_, i) => {
  let o = mesh(
    s,
    ball,
    new T.MeshBasicMaterial({
      color: i % 3 ? 0xff8523 : 0x473a40,
      transparent: true,
    }),
  );
  o.visible = false;
  o.v = new T.Vector3(
    random() - 0.5,
    random() - 0.36,
    random() - 0.5,
  ).multiplyScalar(19);
  return o;
});
let beam = mesh(s, box, white);
beam.visible = false;
let vapor = mesh(
  plane,
  new T.BoxGeometry(9, 5, 4),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { amount: { value: 0 } },
    vertexShader: `varying vec3 v,eye;
 void main(){v=position;eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 v,eye;uniform float amount;
 void main(){
 vec3 dir=normalize(v-eye),p=v;
 float mist=0.;
 for(int i=0;i<24;i++){
 float radius=(p.z+2.)*.86;
 float dist=abs(length(p.xy*vec2(1.,1.5))-radius);
 mist+=exp(-dist*5.)*smoothstep(-2.,0.,p.z)*(1.-smoothstep(.5,2.,p.z));
 p+=dir*.18;
 }
 gl_FragColor=vec4(.85,.93,1.,min(.55,mist*amount));
 }`,
  }),
  0,
  0,
  0,
);
let prev = performance.now(),
  flash = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - prev) / 1000);
  prev = now;
  if (mode === "pause" || mode === "end") return;
  time += dt;
  let mobile = c.aspect < 0.9;
  if (mode === "menu") {
    plane.position.set(mobile ? 0 : 3.6, 12, 0);
    plane.rotation.set(0.14, 0.97 + 0.09 * Math.sin(time * 0.5), -0.36);
    c.position.set(0, mobile ? 19 : 16, mobile ? 18 : 10);
    c.lookAt(0, mobile ? 16 : 12, -2);
    enemy.position.set(8, 15, -23);
    enemy.rotation.y = 0.5;
    world.position.z = 60 + ((time * 4) % 520);
  } else {
    d += dt * 44;
    world.position.z = Math.min(3, Math.floor(kills / 3)) * 1000 + (d % 780);
    age += dt;
    const axis = (a, b) => +(!!keys[a] || !!keys[b]);
    tx = T.MathUtils.clamp(
      tx + dt * 16 * (axis("d", "arrowright") - axis("a", "arrowleft")),
      -14,
      14,
    );
    ty = T.MathUtils.clamp(
      ty + dt * 16 * (axis("w", "arrowup") - axis("s", "arrowdown")),
      4,
      23,
    );
    x += (tx - x) * dt * 8;
    y += (ty - y) * dt * 8;
    let bank = T.MathUtils.clamp((x - tx) * 0.32, -0.85, 0.85);
    plane.position.set(x, y, 0);
    plane.rotation.set((ty - y) * 0.08, bank * 0.24, bank);
    plane.scale.setScalar(mobile ? 0.54 : 0.84);
    vapor.material.uniforms.amount.value = Math.abs(bank) * 0.16;
    c.position.set(x * 0.78, y * 0.8 + 6, mobile ? 13 : 10);
    c.lookAt(x, y + 1, -22);
    c.updateMatrixWorld();
    let ex = 9 * Math.sin((kills + 5 - lives) * 2.4 + age * 0.59),
      ey = 13 + 6 * Math.sin((kills + 5 - lives) * 1.7 + age * 0.72);
    enemy.position.set(ex, ey, -54 + age * 7);
    enemy.rotation.z = -0.4 * Math.cos(age * 0.59 + kills * 2.4);
    let offset = Math.hypot(ex - x, ey - y),
      hit = offset < 3.6 && enemy.visible;
    let point = new T.Vector3(x, y, enemy.position.z).project(c),
      aim = $("#aim");
    aim.style.left = (1 + point.x) * 50 + "%";
    aim.style.top = (1 - point.y) * 50 + "%";
    aim.style.color = hit ? "#76ff8d" : "white";
    beam.visible = hit && Math.sin(time * 45) > 0;
    if (hit) {
      lock += dt;
      beam.position.lerpVectors(plane.position, enemy.position, 0.5);
      beam.lookAt(enemy.position);
      beam.scale.set(0.065, 0.065, plane.position.distanceTo(enemy.position));
      if (lock >= 0.32) {
        kills++;
        localStorage.skyBest = Math.max(kills, localStorage.skyBest || 0);
        flash = 0.85;
        sparks.forEach((o) => {
          o.position.copy(enemy.position);
          o.visible = true;
        });
        beep(155, 0.6);
        enemy.visible = false;
        age = -0.85;
        lock = 0;
      }
    } else lock = 0;
    if (age > 6.6) {
      lives--;
      age = 0;
      beep(87, 0.5);
      canvas.animate(
        [{ filter: "sepia(1) saturate(6)" }, { filter: "none" }],
        400,
      );
    }
    if (age >= 0) enemy.visible = true;
    flash -= dt;
    for (let o of sparks)
      if (o.visible) {
        o.position.addScaledVector(o.v, dt);
        o.position.z += dt * 32;
        o.scale.setScalar(0.22 + (0.85 - flash) * 0.85);
        o.material.opacity = Math.max(0, flash * 1.5);
        o.visible = flash > 0;
      }
    $("#zone").textContent = ["CANYON", "METRO", "OCEAN", "CLOUDS"][
      Math.min(3, Math.floor(kills / 3))
    ];
    $("#score").textContent = kills + " / 12 JETS";
    $("#hp").textContent = "♥ ".repeat(lives);
    if (!lives || (kills === 12 && age >= 0)) menu("end");
  }
  clock.value = time;
  travel.value = world.position.z;
  for (let o of world.children)
    if (o.isSprite) o.visible = Math.abs(o.position.z + world.position.z) < 220;
  if (mode === "play" && kills >= 3 && kills < 9) {
    sea.visible = plane.visible = false;
    r.setRenderTarget(reflection);
    r.render(s, c);
    r.setRenderTarget(null);
    sea.visible = plane.visible = true;
  }
  r.render(s, c);
}
requestAnimationFrame(frame);
