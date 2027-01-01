import * as T from 'three'
import { print } from './art'

export type Light = ReturnType<typeof lighting>
export function lighting() {
  return {
    sweep: { value: 0 },
    tint: { value: new T.Vector3() },
    side: { value: 0 },
    time: { value: 0 },
    fill: { value: 0.68 },
  }
}
const vertex = `
  varying vec3 N, P, V;
  varying vec2 tex;
  void main(){
    P=position; N=normalMatrix*normal;tex=uv;
    vec4 pos=modelViewMatrix*vec4(position,1.);
    V=-pos.xyz;
    gl_Position=projectionMatrix*pos;
  }
`
const common = `
  varying vec3 N, P, V;
  varying vec2 tex;
  uniform vec3 tint;
  uniform float sweep, side, time, fill;
  float sq(float x){return x*x;}
  float shine(float x,float width){return exp(-sq(x/width));}
  float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float band(float x,float a,float b,float e){
    return smoothstep(a-e,a+e,x)*(1.-smoothstep(b-e,b+e,x));
  }
`
// Colours below are display-referred studio swatches. The shader computes the
// inner meniscus and the outer highlights in a single pass, avoiding alpha sorting.
export function glass(i: number, light: Light) {
  return new T.ShaderMaterial({
    uniforms: { ...light, flavour: { value: i } },
    vertexShader: vertex,
    fragmentShader:
      common +
      `
    uniform int flavour;
    void main(){
      vec3 n=normalize(N), v=normalize(V);
      float facing=clamp(dot(n,v),0.,1.);
      vec3 ref=reflect(-v,n);
      float sideN=dot(n,normalize(cross(vec3(0.,1.,0.),v)));
      float x=sideN, a=abs(x), y=P.y;
      float radial=length(P.xz);
      float neck=smoothstep(4.2,5.28,y);
      float base=1.-smoothstep(.10,.41,y);
      float wave=.015*sin(4.*P.x+time*.56+fill*9.)+.022*sin(P.z*4.-P.x*6.+fill*5.);
      float level=fill-y+wave;
      float inner=smoothstep(.07,.27,facing)*smoothstep(.145,.225,y+.028*cos(6.*x));
      float foam=shine(level-.07,.08)*smoothstep(4.3,4.65,fill)*(1.-smoothstep(5.93,6.06,fill));
      float wet=smoothstep(-.027,.005,level+.04*a)*inner;
      float sc=1.-sq(a);
      float depth=clamp(.24+.76*sqrt(max(sc,0.))+.07*cos(9.*x)-.14*neck,.0,1.);
      float glow=clamp(.2+.45*(1.-depth)+.44*shine(x-.46,.43)+.25*shine(x+.55,.23)+.08*sin(y*2.),0.,1.);
      vec3 dark=flavour==0?vec3(.29,.008,.024):flavour==1?vec3(.24,.30,.045):vec3(.33,.082,.008);
      vec3 bright=flavour==0?vec3(1.,.118,.072):flavour==1?vec3(.98,.937,.33):vec3(1.,.57,.052);
      vec3 liquid=mix(dark,bright,glow);
      liquid+=vec3(1.,.43,.085)*(.4*shine(x-.69,.096)+.2*shine(x+.61,.11)+.52*shine(y-.36,.19)*shine(x-.22,.43));
      liquid*=.72+.28*smoothstep(.2,.55,y);
      liquid+=vec3(.47,.27,.05)*shine(y-.31,.033)*sc;
      liquid*=1.-.44*shine(level-.04,.043);
      liquid+=foam*vec3(.52,.28,.09)*hash(floor(vec2(P.x*62.,y*60.)));
      liquid+=vec3(.91,.69,.45)*(.6*shine(level,.016)+.32*shine(level-.08,.018));
      // Deeply tinted, empty glass above the liquid.
      vec3 dry=mix(tint,mix(dark,bright,.38),.29+.435*sc);
      dry*=.79+.15*x+.18*cos(x*7.)+.15*cos(x*13.);
      dry+=.34*shine(x-.12,.31)*vec3(1.,.76,.6);
      dry*=1.-.41*shine(a-.73,.08);
      vec3 col=mix(dry,liquid,wet);
      float rings=sin(77.*y+3.*cos(4.*x))*cos(34.*y-8.*x);
      float ridges=.6+.15*rings+.16*cos(46.*y+cos(9.*x));
      vec3 foot=mix(dark,tint,ridges);
      foot*=.68+.27*cos(67.*y+4.*sc)+.27*cos(20.*x+sin(y*78.));
      foot+=.32*shine(y-.082+.04*sc,.024);
      col=mix(col,foot,(1.-smoothstep(.14,.235,y+.03*cos(6.*x))));
      col*=1.-.64*shine(facing-.31,.095)-.26*shine(facing-.08,.07);
      col+=.45*shine(facing-.18,.045)*vec3(.97,.9,.71);
      float f=pow(1.-facing,4.);
      col=mix(col,vec3(.11,.055,.042),f*.77);
      // Reflected softboxes, narrow bright cards, and moving key light.
      float xr=x+n.y*.065+sin(P.y*4.)*.006;
      float boxes=band(xr,-.82,-.41,.028)*(.09+.12*shine(xr+.69,.24))
        +.67*band(xr,-.768,-.711,.012)+.28*band(xr,-.626,-.593,.012)
        +.31*band(xr,.76,.84,.011)+.6*band(xr,.84,.875,.009)
        +.34*shine(xr-.94,.018)+.64*shine(xr+.889,.018);
      boxes*=1.-.76*smoothstep(.12,.6,abs(n.y));
      boxes*=.7+.25*sin(y*1.91+.28*x)+.15*neck;
      boxes+=.16*shine(x+.52,.22)+.17*shine(x-.63,.094)*(1.+side);
      boxes+=.12*shine(ref.y-.69,.11)+.54*shine(ref.y-.86,.08)*shine(x+.51,.265);
      boxes+=.58*shine(ref.y+.69,.085)*shine(x-.2,.6);
      boxes+=.38*shine(x-sweep*2.6+1.3,.14)*sin(3.14159*sweep);
      col=mix(col,vec3(1.,.973,.916),clamp(boxes,0.,.99));
      col+=.13*vec3(1.,.93,.84)*shine(x-.92,.057);
      col*=1.-.34*shine(y-6.47,.088);
      // Random carbonation cells and specular dew are in object space.
      vec2 uv=vec2(atan(P.x,P.z)*mix(.96,.41,neck),y);
      for(int j=0;j<3;j++){
        float scale=j==0?8.:(j==1?17.:30.);
        vec2 q=uv*scale+float(j)*37.;
        if(j==2)q.y-=time*.18+fill*5.;
        vec2 id=floor(q);
        float h=hash(id);
        if(h<.47)continue;
        vec2 d=(fract(q)-.5+.43*(vec2(hash(id+3.),hash(id-1.))-.5))/(.038+.19*pow(h,4.));
        float t=length(d);
        float aa=clamp(.5*fwidth(t),.1,.5);
        float mask=1.-smoothstep(1.-aa,1.+aa,t);
        if(j==2)mask*=wet*.61;
        vec3 bead=col*(.63+.44*d.y);
        bead+=vec3(1.,.94,.82)*(1.17*shine(length(d-vec2(-.35,.38)),.255)+.7*shine(t-.8,.18)*max(-d.y,0.));
        col=mix(col,bead,mask*.89);
      }
      col+=.018*(hash(gl_FragCoord.xy)-.5);
      gl_FragColor=vec4(col,1.);
    }`,
  })
}
export function paper(i: number, light: Light, logo: HTMLImageElement) {
  return new T.ShaderMaterial({
    uniforms: { ...light, art: { value: print(i, logo) } },
    vertexShader: vertex,
    fragmentShader:
      common +
      `
    uniform sampler2D art;
    void main(){
      vec3 n=normalize(N),v=normalize(V);
      float ndv=max(0.,dot(n,v));
      float x=dot(n,normalize(cross(vec3(0.,1.,0.),v)));
      vec3 col=texture2D(art,tex).rgb;
      float diffuse=.77+.23*ndv-.106*x-.2*pow(abs(x),7.)+.076*shine(x-.91,.071);
      diffuse+=.044*shine(x-sweep*2.6+1.3,.3)*sin(3.14159*sweep);
      col=col*diffuse*vec3(1.,.998,.986);
      col+=.048*(hash(gl_FragCoord.xy)-.5);
      col+=.04*shine(x+.5,.25);
      gl_FragColor=vec4(col,1.);
    }`,
  })
}
export function metal(i: number, light: Light) {
  return new T.ShaderMaterial({
    uniforms: { ...light, flavour: { value: i } },
    vertexShader: vertex,
    fragmentShader:
      common +
      `
    uniform int flavour;
    void main(){
      vec3 n=normalize(N), v=normalize(V),ref=reflect(-v,n);
      float x=ref.x, y=P.y;
      vec3 colour=flavour==0?vec3(.72,.045,.068):flavour==1?vec3(.29,.4,.075):vec3(.84,.39,.059);
      float edge=1.-max(dot(n,v),0.);
      if(y<.029||abs(y-.177)<.009)colour=vec3(.95,.70,.38);
      float light=.45+.36*max(dot(n,normalize(vec3(-.5,.68,.42))),0.)+.3*abs(x);
      vec3 col=colour*light;
      col+=vec3(.91,.81,.72)*(.39*shine(x+.81,.17)+.61*shine(x-.79,.1)+.18*shine(x+.35,.32)
        +.48*shine(ref.y-.62,.25)+.47*shine(ref.y+.43,.12)+.21*pow(edge,3.));
      gl_FragColor=vec4(col,1.);
    }`,
  })
}
