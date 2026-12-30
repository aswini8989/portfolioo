// Analytic sphere and ring intersections. All coordinates are in planet radii.
(() => {
'use strict';
const canvas = document.querySelector('#planet');
const sky = document.querySelector('#stars');
const scene = document.querySelector('#universe');
const poster = document.querySelector('#fallback');
const handle = document.querySelector('.globe-target');
const home = document.querySelector('#home');
const details = document.querySelector('dialog');
const sections = [...document.querySelectorAll('main>section')];
const motion = document.querySelector('.motion-control');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, a=0, b=1) => Math.max(a,Math.min(b,x));
const mix = (a,b,x) => a+(b-a)*x;
const smooth = x => (x=clamp(x), x*x*(3-2*x));
const TAU = Math.PI*2;
const vertex = `#version 300 es
void main(){
  vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  gl_Position = vec4(p,0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
uniform sampler2D clouds;
uniform vec2 center;
uniform float radius, angle, tilt, spin, seconds, camera;
uniform vec3 palette;
uniform float moon;
out vec4 pixel;

float sat(float x){ return clamp(x,0.,1.); }
float stripe(float r, float off, float width, float blur) {
  return 1.-smoothstep(width,width+blur,abs(r-off));
}
float rnd(vec2 uv){
  vec3 p=fract(vec3(uv.xyx)*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
vec3 grade(vec3 rgb) {
  float l=dot(rgb,vec3(.24,.58,.18));
  vec3 ice=mix(vec3(.035,.16,.39),vec3(.53,.93,1.),l)*l*1.75;
  vec3 amber=mix(vec3(.62,.08,.09),vec3(1.5,.91,.48),l)*l*1.45;
  return rgb*palette.x+ice*palette.y+amber*palette.z;
}
vec3 samplePlanet(vec3 n, vec3 pole, vec3 zaxis){
  vec2 uv=vec2(atan(n.x,dot(n,zaxis))*.15915494+.58+spin,
    asin(clamp(dot(n,pole),-.9999,.9999))*.31831+.5);
  uv.x+=.004*sin(23.*uv.y+seconds*.16)+.006*sin(9.*uv.y-seconds*.09);
  uv.y+=.004*sin(uv.x*37.7+seconds*.16);
  // Join the longitude seam by cross-fading slightly overlapping edges.
  float x=fract(uv.x)*.92;
  vec3 col=texture(clouds,vec2(x,uv.y)).rgb;
  if(x<.08) col=mix(texture(clouds,vec2(x+.92,uv.y)).rgb,col,smoothstep(0.,.08,x));
  return col;
}
void main(){
  vec2 p=(gl_FragCoord.xy-center)/radius;
  float c=cos(angle),s=sin(angle);
  vec2 q=mat2(c,-s,s,c)*p;
  vec3 origin=vec3(0.,0.,camera);
  vec3 dir=normalize(vec3(q,-sqrt(camera*camera-1.)));
  vec3 axis=vec3(0.,cos(tilt),sin(tilt));
  vec3 front=vec3(0.,-axis.z,axis.y);
  vec3 sun=normalize(vec3(mat2(c,-s,s,c)*vec2(-.89,.70),-.14));
  float dist=length(p);
  float b=dot(dir,origin);
  float hit=-b-sqrt(max(0.,b*b-dot(origin,origin)+1.));
  float aa=1./radius;
  float mask=1.-smoothstep(1.-aa,1.+aa,dist);
  vec3 lightCol=vec3(.62,.40,1.);
  vec3 radial=normalize(vec3(q,.001));
  float side=sat(dot(radial,sun)*.5+.5);
  float v=max(0.,dist-1.);
  float scatter=(.38*exp(-v*24.)+.11*exp(-v*4.)+.48*exp(-v*165.))*(.17+side*side*1.5);
  vec4 color=vec4(lightCol*scatter,scatter*.4);
  if (mask>0.){
    vec3 n=normalize(origin+dir*hit);
    float nl=dot(n,sun);
    float day=pow(sat(.22+.84*nl),.69);
    float view=sat(-dot(dir,n));
    vec3 map=samplePlanet(n,axis,front);
    if(moon>.5){
      vec3 detail=texture(clouds,fract(n.xy*.72+.3)).rgb;
      map=vec3(.88,.77,1.)*(.2+.55*map.r+.28*detail.b+.11*rnd(floor(n.xy*radius)));
    }
    vec3 alb=pow(map,vec3(1.42,1.48,1.3));
    vec3 surf=alb*(vec3(.048,.030,.14)+day*vec3(1.29,1.26,1.34));
    surf+=vec3(.035,.016,.059)*sat(1.-nl);
    // Thin atmosphere and sunlight grazing the limb.
    float rim=pow(1.-view,3.1);
    surf+=vec3(.58,.35,1.)*pow(1.-view,1.8)*(.12+.88*day);
    surf+=vec3(.94,.77,1.)*rim*(.32+side*1.45);
    surf+=vec3(.53,.31,.98)*exp(-abs(1.-dist)*85.)*(.13+side*.88);
    surf+=vec3(.39,.24,.65)*day*day*.23;
    if(moon<.5){
      float h=-dot(n,axis)/dot(sun,axis);
      float shadowR=length(n+h*sun);
      if(h>0.) surf*=1.-.48*stripe(shadowR,1.56,.23,.12);
    }
    color=mix(color,vec4(surf,1.),mask);
  }

  if(moon<.5){
    float t=-dot(origin,axis)/dot(dir,axis);
    vec3 pt=origin+dir*t;
    float r=length(pt);
    // Concentric dust bands, narrow gaps and ice threads in the orbital plane.
    if(t>0. && (mask<1. || t<hit) && r>1.06 && r<2.15){
      float frontMask=t<hit ? 1. : 1.-mask;
      float a=atan(dot(pt,front),pt.x);
      float density=.22*stripe(r,1.31,.095,.07)+.49*stripe(r,1.52,.114,.055)
                    +.54*stripe(r,1.68,.039,.022)+.17*stripe(r,1.79,.027,.07)
                    +.11*stripe(r,1.19,.005,.02);
      density+=.50*stripe(r,1.39,.003,.007)+.89*stripe(r,1.74,.003,.009)
              +.60*stripe(r,1.88,.002,.008)+.19*stripe(r,1.965,.002,.007);
      density*=1.-.91*stripe(r,1.615,.006,.008);
      float grooves=.70+.23*sin(190.*r)+.08*sin(432.*r)+.19*rnd(vec2(floor(r*580.),.2));
      float dust=rnd(floor(vec2(a*765.-seconds*14.,r*380.)));
      float spec=pow(dust,10.)*.51;
      float shadow=smoothstep(.84,1.1,length(pt-sun*max(dot(-pt,sun),0.)));
      float scattering=(.18+.82*shadow)*(.82+.32*sat(-pt.x));
      float strength=clamp(density*(grooves+spec)*scattering,0.,1.);
      vec3 tint=mix(vec3(.54,.34,.94),vec3(1.,.80,1.),.38+.36*sin(23.*r)+.25*spec);
      tint+=vec3(.41,.27,.51)*strength;
      color.rgb=color.rgb*(1.-strength*.72*frontMask)+tint*strength*1.10*frontMask;
      color.a+=strength*frontMask*(1.-color.a);
    }
    // Sun glint just above the edge of the planet.
    vec2 delta=p-vec2(-.886,.472);
    float l=length(delta);
    float flare=.45*exp(-l*17.)+.68*exp(-l*54.)+.065*exp(-l*6.);
    flare+=.33*exp(-abs(delta.y)*340.-abs(delta.x)*8.);
    color.rgb+=vec3(.95,.76,1.)*flare;
    color.a=max(color.a,flare*.42);
  }
  pixel=vec4(grade(color.rgb),color.a);
}`;

function createPlanetRenderer(){
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,powerPreference:'low-power'});
  if(!gl) return null;
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,src);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const loc={};
  for(const key of ['center','radius','angle','tilt','spin','seconds','camera','palette','moon'])
    loc[key]=gl.getUniformLocation(program,key);
  let ready=false;
  const image=new Image();
  image.onload=()=>{
    const tex=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    ready=true;
    requestFrame();
  };
  image.src='assets/world/jovian.webp';
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  return function draw(x,y,r,z,roll,tilt,turn,time,colors){
    if(!ready) return false;
    const w=canvas.width,h=canvas.height;
    gl.viewport(0,0,w,h);
    gl.disable(gl.SCISSOR_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
    gl.uniform3fv(loc.palette,colors);
    gl.uniform1f(loc.seconds,time);
    gl.uniform1f(loc.camera,z);
    function sphere(cx,cy,rad,moon,theta,u){
      let extent=moon?1.55:2.24;
      const rx=rad*extent, ry=moon?rx:rad*Math.min(extent,Math.max(1.6,1.0+2*Math.abs(Math.sin(theta))));
      const left=Math.floor(cx-rx), base=Math.floor(h-cy-ry);
      gl.scissor(left,base,Math.ceil(rx*2+2),Math.ceil(ry*2+2));
      gl.uniform2f(loc.center,cx,h-cy);
      gl.uniform1f(loc.radius,rad);
      gl.uniform1f(loc.angle,theta);
      gl.uniform1f(loc.tilt,tilt);
      gl.uniform1f(loc.spin,u);
      gl.uniform1f(loc.moon,moon);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    sphere(x-r*(1.29+.084*Math.sin(time*.085)),y-r*(.84+.09*Math.sin(time*.12)),r*.109,1,-.7,-turn*.65);
    sphere(x+r*(1.13+.09*Math.cos(time*.067)),y+r*(.69+.09*Math.sin(time*.105)),r*.159,1,.84,turn*.55);
    sphere(x,y,r,0,roll,turn);
    return true;
  };
}

const ctx=sky.getContext('2d',{alpha:true});
const worlds=[
  {name:'Amethyst',tilt:.205,angle:.34},
  {name:'Glacier',tilt:.34,angle:-.23},
  {name:'Ember',tilt:.135,angle:.56}
];
const stars=Array.from({length:580},()=>[Math.random(),Math.random(),Math.random(),Math.random()*TAU]);
const colors=[1,0,0];
let render,paused=reduce.matches, W,H,ratio,heroHeight,stops,requested=false;
let pointerX=0,pointerY=0,px=0,py=0,clock=0,last=0,drag=null;
let current=0,progress=1,turn=0,manual=0,lift=0,velocity=0;
let horizonX=0,horizonY=0;
let lastPosition='';
let slowFrames=0,quality=1,layerRadius,phone,origin,lastDraw=0;
// Render on a bounded square and let the compositor move it. Flying past a
// planet shouldn't balloon the GPU cost when most of it is off screen.
function resolution(){
  layerRadius=Math.ceil(Math.min(360,origin[2]*ratio)*(paused?1:quality));
  const side=Math.ceil(2.18*layerRadius)*2;
  if(canvas.width!==side || canvas.height!==side){
    lastDraw=0;
    canvas.width=canvas.height=side;
    canvas.style.width=canvas.style.height=side+'px';
  }
}
function size(){
  W=scene.clientWidth;H=scene.clientHeight;
  heroHeight=home.offsetHeight;
  ratio=Math.min(window.devicePixelRatio||1,1.8,Math.sqrt(2400000/(W*H)));
  phone=W<=740 || (W/H <= .94 && W<1150);
  origin=phone?[.5,.265,Math.min(.204*W,.139*heroHeight)]:[.722,.427,Math.min(.137*W,.233*heroHeight)];
  resolution();
  sky.width=Math.round(W*ratio);
  sky.height=Math.round(H*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);
  stops=sections.map(s=>Math.max(0,s.offsetTop-70));
  stops[4]=Math.max(stops[3]+1,Math.min(stops[4],document.documentElement.scrollHeight-innerHeight));
  requestFrame();
}
function requestFrame(){
  if(!requested && !document.hidden){requested=true;requestAnimationFrame(frame)}
}
function skyArt(t,travel,depth){
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle='#eee4ff';
  const drift=1+depth*.12;
  const cut=H*(.75+.26*travel);
  for(const [x,y,d,seed] of stars){
    const speed=.15+d*d;
    const sx=((x-.5)*drift+.5)*W + speed*px*25+Math.sin(t*.05+seed)*7;
    const sy=((y-.5)*drift+.5)*H+ speed*py*12+(d-.48)*depth*150;
    if(sy>cut || sx>W || sx<0) continue;
    const light=(.34+.29*Math.sin(seed+t*(.64+d)))*speed;
    ctx.globalAlpha=clamp(light*(1+travel*.48));
    const rad=.37+.87*d*d;
    ctx.beginPath();ctx.arc(sx,sy,rad,0,TAU);ctx.fill();
    if(d>.955){
      ctx.globalAlpha=clamp(light*.45);
      ctx.fillRect(sx-.44,sy-4,.88,8);ctx.fillRect(sx-4,sy-.44,8,.88);
    }
  }
  for(let i=0;i<3;i++){
    const u=((t+i*8.44+1.14)%22)/2.28;
    if(u>1)continue;
    const x=W*([.53,.94,.32][i]-u*.23), y=H*([.06,.2,.01][i]+u*.215);
    const g=ctx.createLinearGradient(x,y,x+W*.11,y-H*.104);
    g.addColorStop(0,'#f1dfff');g.addColorStop(.12,'#d8c1ff99');g.addColorStop(1,'#bfbcff00');
    ctx.globalAlpha=Math.sin(u*Math.PI)*.84;
    ctx.strokeStyle=g;
    ctx.lineWidth=1.2;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+W*.11,y-H*.104);ctx.stroke();
    ctx.beginPath();ctx.arc(x,y,1.5,0,TAU);ctx.fill();
  }
  ctx.globalAlpha=1;
}
function frame(ms){
  requested=false;
  if(details.open){last=0;return}
  const elapsed=last?ms-last:16;
  last=ms;
  const dt=clamp(elapsed/1000,0,.18);
  if(!paused && render && poster.hidden && quality>.55){
    slowFrames=elapsed>45 ? slowFrames+1 : Math.max(0,slowFrames-2);
    if(slowFrames>=10){
      quality=quality>.8 ? .76 : .55;
      slowFrames=0;
      resolution();
    }
  }
  const damp=1-Math.exp(-dt*5);
  if(!paused){
    clock+=dt;
    px=mix(px,pointerX,damp);py=mix(py,pointerY,damp);
    turn+=dt*.014;
    if(!drag){
      if(Math.abs(velocity)>.001){
        rotate(velocity*dt);
        velocity*=Math.exp(-dt*3.6);
      }
      lift*=Math.exp(-dt*1.7);
    }
  }
  progress=paused?1:clamp(progress+dt*.83);
  const pulse=Math.sin(Math.PI*progress);
  for(let i=0;i<3;i++) colors[i]=mix(colors[i],i===current?1:0,paused||progress===1?1:damp);
  const yScroll=clamp(scrollY,0,stops[4]);
  const phase=stops.slice(1).map((s,i)=>smooth((yScroll-stops[i])/(s-stops[i])));
  const [about,work,journey,contact]=phase;
  const flight=phase.reduce((a,b)=>a+b,0);
  const travel=about*(1-contact);
  const paths=phone?[
    origin,[.82,.22,W*.30],[.86,.18,W*.26],[-.1,.7,W*.49],[.5,.19,Math.min(W*.178,H*.106)]
  ]:[
    origin,[.09,.4,W*.34],[.93,.13,W*.18],[-.07,.84,W*.28],[.762,.405,Math.min(.124*W,.215*H)]
  ];
  let [rx,ry,r]=origin;
  phase.forEach((f,i)=>{
    rx=mix(rx,paths[i+1][0],f);ry=mix(ry,paths[i+1][1],f);r=mix(r,paths[i+1][2],f)
  });
  // Move the camera past each planet as the next section comes into view.
  const pathArc=Math.sin(Math.PI*flight);
  ry-=pathArc*pathArc*.31;
  rx-=.034*pulse;
  const zoom=1+.62*pathArc*pathArc-.24*pulse;
  const centerX=W*rx-px*12+Math.sin(clock*.22)*3;
  const centerY=mix(heroHeight,H,about)*ry-py*10+Math.sin(clock*.47)*5;
  r*=zoom;
  const roll=colors.reduce((a,v,i)=>a+v*worlds[i].angle,0)+.022*Math.sin(clock*.19)+px*.028+lift+flight*.56+pathArc*.3;
  const inclination=clamp(colors.reduce((a,v,i)=>a+v*worlds[i].tilt,0)+py*.029+.012*Math.sin(clock*.5)+.13*travel,.07,.52);
  const dist=9-2.6*pathArc*pathArc;
  scene.style.setProperty('--travel',travel);
  scene.style.setProperty('--closing',contact);
  horizonX=(Math.sin(clock*.085)*.14+px*.56).toFixed(3);
  horizonY=(py*.43).toFixed(3);
  scene.style.setProperty('--x',horizonX+'%');
  scene.style.setProperty('--y',horizonY+'%');
  const visible=1-.82*travel;
  canvas.style.opacity=visible;
  skyArt(clock,travel,flight);
  const half=canvas.width/2;
  canvas.style.transform='translate3d('+(centerX-half)+'px,'+(centerY-half)+'px,0) scale('+r/layerRadius+')';
  // Under sustained GPU pressure, reuse the previous planet briefly between
  // frames. The camera and stars keep moving independently of the shader.
  const idle=!drag && Math.abs(velocity)<.01 && progress===1;
  if(!idle || paused || quality>.55 || !lastDraw || ms-lastDraw>175 || !poster.hidden){
    poster.hidden=!!render?.(half,half,layerRadius,dist,roll,inclination,turn+manual+flight*.16+.18*pulse,clock,colors);
    lastDraw=ms;
  }
  if(!poster.hidden){
    poster.style.cssText='width:'+4.6*r+'px;height:'+3.2*r+'px;left:'+(centerX-2.3*r)+'px;top:'+(centerY-1.6*r)+'px;opacity:'+visible+';transform:rotate('+(worlds[0].angle-roll-manual*.75)+'rad)';
  }
  if(yScroll<heroHeight){
    const rect=[W*origin[0],heroHeight*origin[1],origin[2]];
    if(lastPosition!==rect.join()){
      const [x,y,d]=rect;
      handle.style.cssText='left:'+(x-d)+'px;top:'+(y-d)+'px;width:'+2*d+'px;height:'+2*d+'px';
      lastPosition=rect.join();
    }
  }
  if(!paused)requestFrame();
}
function changePlanet(step){
  current=(current+step+worlds.length)%worlds.length;
  document.body.dataset.world=String(current);
  document.querySelector('#current').textContent='0'+(current+1);
  document.querySelector('.track i').style.transform='translateX('+current*100+'%)';
  document.querySelector('#planet-status').textContent=worlds[current].name+' planet, '+(current+1)+' of 3';
  progress=0;
  requestFrame();
}
function setMotion(off){
  paused=off;
  if(paused)velocity=0;
  if(origin)resolution();
  document.documentElement.classList.toggle('paused',off);
  const title=paused?'Play animation':'Pause animation';
  motion.setAttribute('aria-label',title);
  motion.title=title;
  last=0;
  requestFrame();
}
function rotate(amount){
  manual+=amount;
  lastDraw=0;
  handle.setAttribute('aria-valuenow',Math.round(((manual%1)+1)%1*360));
  requestFrame();
}
handle.addEventListener('pointerdown',e=>{
  if(e.button!==0 || !e.isPrimary)return;
  drag={x:e.clientX,y:e.clientY,at:e.timeStamp,travel:0};
  velocity=0;
  handle.setPointerCapture(e.pointerId);
});
handle.addEventListener('pointermove',e=>{
  if(!drag || !handle.hasPointerCapture(e.pointerId))return;
  const dx=(e.clientX-drag.x)/handle.clientWidth*.66;
  const dy=(e.clientY-drag.y)/handle.clientWidth;
  velocity=clamp(dx*1000/Math.max(e.timeStamp-drag.at,9),-1.2,1.2);
  lift=clamp(lift-dy*.85,-.39,.39);
  rotate(dx);
  drag={x:e.clientX,y:e.clientY,at:e.timeStamp,travel:drag.travel+Math.abs(dx)+Math.abs(dy)};
});
handle.addEventListener('pointerup',e=>{
  if(!drag || !handle.hasPointerCapture(e.pointerId))return;
  if(drag.travel<.018){
    if(paused) rotate(1/12);
    else velocity=.64;
  }else if(e.timeStamp-drag.at>120) velocity=0;
});
handle.addEventListener('lostpointercapture',()=>{drag=null;});
handle.addEventListener('keydown',e=>{
  if(e.key===' '){e.preventDefault();setMotion(!paused)}
  if(e.key.startsWith('Arrow')){
    velocity=0;
    e.preventDefault();
    rotate(e.key==='ArrowRight'||e.key==='ArrowUp'?1/18:-1/18)
  }
});
document.querySelectorAll('.switcher button').forEach((el,i)=>el.addEventListener('click',()=>changePlanet(i===0?-1:1)));
motion.addEventListener('click',()=>setMotion(!paused));
reduce.addEventListener('change',e=>setMotion(e.matches));
window.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse')return;
  pointerX=e.clientX/W*2-1;
  pointerY=e.clientY/H*2-1;
});
window.addEventListener('scroll',requestFrame,{passive:true});
window.addEventListener('resize',size);
details.addEventListener('close',requestFrame);
document.addEventListener('visibilitychange',()=>{last=0;requestFrame()});
new ResizeObserver(size).observe(document.querySelector('main'));
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();render=null;requestFrame()});
canvas.addEventListener('webglcontextrestored',initialize);
function initialize(){
  try{render=createPlanetRenderer()}
  catch(error){console.warn('Using illustrated planet fallback.',error.message)}
  size();
}
setMotion(paused);
initialize();
})();
