// A compact WebGL 2 relief. All the buildings share a mesh, including when the
// camera is close enough for the individual frontage and floor lines to appear.
import buildings from './buildings.js';

const clamp = x => Math.max(0,Math.min(1,x));
const mix = (a,b,t) => a+(b-a)*t;
const smooth = (a,b,x) => {const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const rad = a => a*Math.PI/180;
const origin = [-137,46,27];
const views = [
  {at:[0,0,0],az:38,tilt:29,span:2160,x:.518,y:.47},
  {at:[0,32,8],az:24,tilt:56,span:1135,x:.505,y:.444},
  {at:origin,az:42,tilt:23,span:261,x:.365,y:.534}
];

function camera(progress,aspect,hoverX,hoverY,clock){
  const from=progress<1?0:1, a=views[from],b=views[from+1];
  const t=progress-from;
  const span=a.span*(b.span/a.span)**t;
  const u=(a.span-span)/(a.span-b.span);
  const at=a.at.map((v,i)=>mix(v,b.at[i],u));
  const steady=1-smooth(.14,.95,progress);
  const azimuth=mix(a.az,b.az,t)+steady*(hoverX*4+Math.sin(clock*.26)*1.8);
  const elevation=mix(a.tilt,b.tilt,t)+steady*(hoverY*2.6+Math.sin(clock*.36)*.8);
  const angle=rad(azimuth),tilt=rad(elevation);
  const right=[Math.cos(angle),Math.sin(angle),0];
  const up=[-Math.sin(angle)*Math.sin(tilt),Math.cos(angle)*Math.sin(tilt),Math.cos(tilt)];
  const front=[Math.sin(angle)*Math.cos(tilt),-Math.cos(angle)*Math.cos(tilt),Math.sin(tilt)];
  const x=mix(a.x,b.x,t),y=mix(a.y,b.y,t);
  const field=span*mix(1, Math.max(1,aspect/1.85),steady);
  return {at,right,up,front,x,y,field};
}

// A unit box with duplicated face vertices so even the narrowest columns keep
// a sharp silhouette. The underside is always hidden from this camera path.
function box(){
  const out=[];
  const face=(normal,a,b,c,d)=>{
    for(const p of [a,b,c,a,c,d])out.push(...p,...normal);
  };
  const a=[-1,-1,0],b=[1,-1,0],c=[1,1,0],d=[-1,1,0];
  const A=[-1,-1,1],B=[1,-1,1],C=[1,1,1],D=[-1,1,1];
  face([0,0,1],A,B,C,D);
  face([0,-1,0],a,b,B,A);
  face([1,0,0],b,c,C,B);
  face([0,1,0],c,d,D,C);
  face([-1,0,0],d,a,A,D);
  return new Float32Array(out);
}
function instances(){
  const out=[];
  let seed=618;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  // Local coordinates are kept straight until the last stage of projection.
  // That way the bridge and the blocks follow the same bend in the river.
  const add=(x,y,w,d,h,zone,type,base=0,identity=random())=>{
    out.push(x,y,w,d,h,zone,type,base,identity);
  };
  for (const [x,y,w,d,h,zone] of buildings){
    const nx=Math.max(1,Math.round(w/12)),ny=Math.max(1,Math.round(d/12));
    const dx=w/nx,dy=d/ny,id=random();
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)
      add(x+dx*(i+.5-nx/2),y+dy*(j+.5-ny/2),dx,dy,h,zone,1,0,id);
    if(zone===5){
      for(let i=0;i<5;i++){
        add(x+w/2+.9,y+(i-2)*d/5,2.3,d/6,.34,zone,6,4.6);
        add(x+(i-2)*w/5,y-d/2-.9,w/6,2.3,.34,zone,6,4.6);
      }
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<40;i++)for(let j=0;j<96;j++){
      const x=s*(76+(i+.5)*11.05),y=(j-47.5)*11.5;
      const street=i<3 || Math.abs(((Math.abs(x)-109+1020+51)%102)-51)<7 || j%8===0;
      add(x,y,11.05,11.5,street?.4:1.2,0,street?3:2);
    }
    for(let j=-55;j<55;j++) {
      add(s*76.65,10*j+5,1.35,9.9,1.9,0,4);
      if(Math.abs(j*10+5)>10) add(s*86,10*j+5,4.1,4.1,3+random()*3,0,7);
    }
  }
  for(let j=-55;j<55;j++)for(let i=-7;i<7;i++)
    add((i+.5)*76/7,10*j+5,76/7,10,-3,0,0);
  for(const y of [-368,0,368]){
    for(let i=-11;i<11;i++){
      const x=i*10+5;
      add(x,y,9.92,16,2.3,0,5);
      for(const s of [-1,1])add(x,y+s*7.7,10,.7,1.3,0,4,2.3);
    }
    for(const x of [-72,-36,36,72])add(x,y,5,15,6,0,7,-4);
  }
  for(const s of [-1,1])for(let i=-41;i<41;i++){
    const h=14*(1-i*i/1681);
    add(i+.5,s*7.7,1.4,1.1,1.3,0,4,2.6+h);
    if(i%4===0)add(i,s*7.7,.48,.48,h,0,4,2.6);
  }
  return new Float32Array(out);
}

const vertexSource=`#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 footprint;
layout(location=3) in vec4 info;
layout(location=4) in float id;
uniform vec3 right,up,front,at;
uniform vec4 screen;
uniform float clock,progress;
uniform vec2 cursor;
out vec3 vLocal;
out vec3 vWorld;
flat out vec3 vNormal;
flat out vec4 vInfo;
flat out vec4 vTint;
float warp(float x,float y){
  float t=1.-smoothstep(40.,780.,abs(x));
  return (72.*sin(y*.0054+.2)+40.*sin(y*.0029-.5))*(.32+.68*t)
    +clamp(x/60.,-1.,1.)*10.*cos(y*.008+1.2)*t;
}
void main(){
  float h=info.x,zone=info.y,kind=info.z,bottom=info.w;
  float first=1.-smoothstep(.0,1.,progress);
  float detail=smoothstep(1.25,1.96,progress);
  vec2 xy=footprint.xy;
  float radius=length(xy*vec2(1.,.92));
  float wave=sin(xy.x*.013+xy.y*.009-clock*.98);
  float sweep=pow(.5+.5*cos(xy.x*.006-xy.y*.004-clock*.91),9.);
  float ridge=sin(xy.y*.011+xy.x*.005+1.8)+.65*sin(xy.x*.013-xy.y*.008+1.3);
  float bed=first*(31.+ridge*11.+4.*wave)+2.*(1.-first);

  float gap=kind==1.?mix(.115,.012,detail):.18;
  float z=bottom+h*point.z;
  if(kind<3.5||kind==5.) {
    float roof=kind==1.?h*(1.+.51*first)+first*(8.*wave+12.*sweep):h;
    if(kind==2.)roof+=first*(4.+7.*id);
    if(kind==3.)roof-=3.5*first;
    if(kind==0.)roof-=first*(5.+10.*id);
    if(kind==5.)roof+=first*2.;
    z=mix(-6.-first*144.,roof,point.z);
  }
  if(kind==0.||kind==2.||kind==3.||kind==5.)gap=mix(gap,.005,detail);
  if(kind==0.)gap=mix(.35,.0,detail);
  vec2 p=xy+.5*point.xy*footprint.zw*(1.-gap);
  p.x+=warp(p.x,p.y);
  p.y+=max(0.,p.x-200.)*.105;
  z+=bed;
  vec3 world=vec3(p,z);
  vec3 pos=world-at;
  vec2 projected=vec2(dot(pos,right),dot(pos,up))*screen.zw;
  float cursorLight=exp(-9.*dot(projected-cursor,projected-cursor));
  vLocal=point;vWorld=world;vNormal=normal;vInfo=info;
  vTint=vec4(id,sweep,cursorLight,smoothstep(430.,745.,radius));
  gl_Position=vec4(screen.xy+projected,-dot(pos,front)/1700.,1.);
}`;
const fragmentSource=`#version 300 es
precision highp float;
in vec3 vLocal;
in vec3 vWorld;
flat in vec3 vNormal;
flat in vec4 vInfo;
flat in vec4 vTint;
uniform float progress,clock;
out vec4 color;
void main(){
  float kind=vInfo.z,zone=vInfo.y,h=vInfo.x;
  float id=vTint.x;
  float first=1.-smoothstep(0.,.96,progress);
  float detail=smoothstep(1.28,1.96,progress);
  float pulse=vTint.y;
  float hover=vTint.z;
  float highlight=smoothstep(.45,.93,progress)*(1.-smoothstep(1.1,1.72,progress));
  float north=(zone==1.||zone==5.)?1.:0.;
  float east=zone==2.?1.:0.;
  float amber=max(north*highlight,zone==5.?smoothstep(1.20,1.7,progress):0.);
  float selected=max(max(north,east)*highlight,amber);
  float height=smoothstep(0.,115.,h);
  float luminous=.09*id+.24*height+.11*hover+.19*pulse*first;
  vec3 roof=mix(vec3(.17,.30,.97),vec3(.96,.99,1.),luminous+.29);
  vec3 key=mix(vec3(.06,.135,.9),vec3(.36,.55,1.),luminous);
  vec3 shade=vec3(.038,.067,.51)+vec3(.09,.12,.39)*luminous;
  if(kind==0.){
    roof=mix(vec3(.024,.052,.19),vec3(.17,.42,.97),.15*id+.08*pulse);
    key=vec3(.02,.033,.16);shade=key;
  }
  if(kind==2.||kind==3.){
    roof=mix(vec3(.05,.1,.46),vec3(.31,.48,1.),.27*id+.19*pulse);
    if(kind==3.)roof*=.61;
    key*=.7;shade*=.57;
  }
  if(kind==5.||kind==4.){
    roof=vec3(.55,.74,1.);key=vec3(.28,.44,.98);shade=vec3(.1,.18,.62);
    if(kind==4.)roof=vec3(.8,.89,1.);
  }
  if(kind==7.)roof=vec3(.24,.40,.84);
  if(kind==6.)roof=vec3(1.,.91,.7);
  if(kind==1.){
    roof=mix(roof,vec3(.82,.94,1.),highlight*east);
    key=mix(key,vec3(.38,.65,1.),highlight*east);
    roof=mix(roof,vec3(1.,.80+.1*id,.48),amber);
    key=mix(key,vec3(.96,.52,.124),amber);
    shade=mix(shade,vec3(.54,.216,.045),amber);
  }
  float facing=clamp(-vNormal.y*.92+vNormal.x*.06,0.,1.);
  float down=1.-vLocal.z;
  vec3 side=mix(shade,key,facing);
  float profile=smoothstep(-143.,48.,vWorld.z);
  float lit=mix(.36+.64*profile,.46+.54*vLocal.z,1.-first);
  side*=lit;
  side+=.39*roof*exp(-down*10.);
  float sideU=vNormal.x==0.?vLocal.x:vLocal.y;
  float corner=pow(abs(sideU),14.);
  side+=.115*corner*roof;
  vec3 c=vNormal.z>0.?roof:side;
  if(vNormal.z>0. && kind==1.){
    float edge=max(abs(vLocal.x),abs(vLocal.y));
    c+=.17*pow(edge,9.)*(1.-detail);
  }
  if(vNormal.z<.5 && kind==1. && detail>0.){
    float floorZ=fract((vWorld.z-1.5)*.243);
    float rib=smoothstep(.05,.065,floorZ)*(1.-smoothstep(.17,.20,floorZ));
    float pane=smoothstep(.19,.24,floorZ)*(1.-smoothstep(.80,.83,floorZ));
    float col=fract((sideU+.97)*1.5);
    float frame=smoothstep(.05,.09,col)*(1.-smoothstep(.88,.95,col));
    c+=detail*(rib*roof*.29-pane*frame*side*.42);
    if(vWorld.z<6.6)c=mix(c,vec3(.1,.084,.15)+.35*shade,frame*.92*detail);
  }
  if(kind==5. && vNormal.z>.5){
    float position=mod(vWorld.x+400.-clock*23.*sign(vLocal.y),125.);
    float lamps=(1.-smoothstep(0.,6.,abs(position-62.5)))*(1.-smoothstep(.125,.22,abs(abs(vLocal.y)-.52)));
    c=mix(c,vec3(1.,.80,.36),lamps);
  }
  float quiet=1.-(.58*highlight+.3*detail)*(1.-selected);
  c*=quiet;
  c*=1.-.24*vTint.w*first;
  c=mix(c,vec3(.025,.047,.13),.89*first*(1.-smoothstep(-140.,-8.,vWorld.z)));
  c=mix(c,vec3(.025,.047,.13),.8*detail*smoothstep(60.,255.,vWorld.y));
  color=vec4(c,1.);
}`;

export function createCity(canvas){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,powerPreference:'low-power'});
  if(!gl)throw Error('The static plates are available instead.');
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const vertex=box(),scene=instances();
  const buffers=[];
  function array(data,attributes,step) {
    const buffer=gl.createBuffer();
    buffers.push(buffer);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    const stride=attributes.reduce((n,p)=>n+p[1],0);
    let offset=0;
    for(const [index,size] of attributes){
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index,size,gl.FLOAT,false,stride*4,offset*4);
      gl.vertexAttribDivisor(index,step);
      offset+=size;
    }
  }
  array(vertex,[[0,3],[1,3]],0);
  array(scene,[[2,4],[3,4],[4,1]],1);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.clearColor(6/255,11/255,33/255,1);
  const u=Object.fromEntries(['right','up','front','at','screen','progress','cursor','clock'].map(k=>[k,gl.getUniformLocation(program,k)]));
  function draw(progress,clock=0,x=0,y=0) {
    const aspect=canvas.width/canvas.height;
    const cam=camera(progress,aspect,x,y,clock);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    for(const key of ['right','up','front','at'])gl.uniform3fv(u[key],cam[key]);
    gl.uniform4f(u.screen,2*cam.x-1,1-2*cam.y,2/cam.field,2*aspect/cam.field);
    gl.uniform1f(u.progress,progress);gl.uniform1f(u.clock,clock);
    gl.uniform2f(u.cursor,x,-y);
    gl.drawArraysInstanced(gl.TRIANGLES,0,vertex.length/6,scene.length/9);
  }
  return {draw,dispose(){for(const b of buffers)gl.deleteBuffer(b);gl.deleteProgram(program);}};
}
