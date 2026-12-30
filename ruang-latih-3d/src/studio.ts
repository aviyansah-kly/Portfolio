import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

export async function loadFigure(){
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/atlas.glb')
  const material=new T.ShaderMaterial({
    uniforms:{picked:{value:1},hover:{value:-1},passId:{value:0}},
    vertexShader:`
      attribute vec4 color;
      varying vec3 vN,vP;
      varying vec4 vMask;
      uniform float picked,hover,passId;
      void main(){
        float group=floor(color.r*255.0+0.5);
        vN=normalMatrix*normal;
        vP=position * 8.596 + vec3(0.,.352,.496);
        vMask=vec4((group==picked||picked==8.)?color.g:0.,group==hover?color.g:0.,color.b,group);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 vN,vP;
      varying vec4 vMask;
      uniform float passId,picked;
      float sat(float a){return clamp(a,0.,1.);}
      void main(){
        vec3 n=normalize(vN);
        float k=sat(dot(n,normalize(vec3(-.56,.81,.54))));
        float f=sat(dot(n,normalize(vec3(.87,.5,.22))));
        float r=sat(dot(n,normalize(vec3(.96,.32,-.3))));
        float l=sat(dot(n,normalize(vec3(-1.,.25,-.38))));
        float rim=pow(1.-sat(n.z),3.);
        float spec=pow(sat(dot(n,normalize(vec3(-.44,.7,.68)))),13.);
        float soft=.18+.54*k+.17*f+.18*spec+.16*n.y+.14*k*k;
        vec3 gray=vec3(.84,.85,.874)*(soft*.96+.048)*vMask.b;
        vec3 q=vec3(abs(vP.x),vP.yz);
        // Fibres using model space so the grain turns with the figure.
        float group=floor(vMask.w+.5);
        float band=q.x+q.z*.31;
        if(group==1.) band=(q.y-5.34)/max(.48,2.82-q.x)+q.z*.1;
        if(group==2.) band=q.x*.78-q.y*.47+.2*q.z;
        if(group==3.||group==4.) band=q.x+.32*q.y-.17*q.z;
        float a=band*101.;
        float m=1.-smoothstep(1.85,5.,fwidth(a));
        float grain=.21*sin(a*.351)+.44*sin(a)+.34*cos(a*1.31+q.y*2.1);
        float textureDetail=m*.062*grain+.031*sin(a*.236)*(.5+.5*sin(q.x*2.+q.y));
        
        float sel=smoothstep(.25,.75,vMask.x);
        vec3 copper=vec3(.728,.137,.083)+vec3(.398,.29,.194)*(soft-.325)*1.28+textureDetail;
        gray+=textureDetail*.215*step(.8,vMask.w);
        // Knitted waistband and edge of the training shorts
        if(q.x<2.2&&q.y<2.06&&q.y>-.72){
          float top=1.815+.066*q.x-q.y;
          float bot=q.y+.54-.095*q.x;
          float shortMask=smoothstep(-.02,.02,min(top,bot));
          gray*=mix(1.0,.72,shortMask);
          gray+=vec3(.046)*shortMask*(1.-smoothstep(.16,.2,top));
          gray+=vec3(.09)*(1.-smoothstep(.007,.028,abs(min(top-.19,bot-.08))));
        }
        gray*=.82+.18*smoothstep(-8.,-5.1,q.y);
        gray*=1.-.45*exp(-pow(abs(q.y-7.797)*11.,2.))*smoothstep(.83,1.28,q.z);
        vec3 surface=mix(gray,copper,sel);
        
        surface+=vec3(.96,.97,1.)*(.42*r*r+.42*l*l+.16*rim)*(.7+.3*vMask.b);
        surface*=1.-.62*exp(-pow(abs(q.y-7.78)*14.,2.))*smoothstep(1.15,1.43,q.z);
        surface+=vec3(.18,.105,.075)*vMask.y*(1.-sel);
        gl_FragColor=vec4(surface,1.);
        if(passId>0.)gl_FragColor=vec4(vec3(sel>.49?group/255.:0.),1.);
      }`
  })
  let mesh!:T.Mesh
  scene.traverse(obj=>{if(obj instanceof T.Mesh){mesh=obj;mesh.material=material}})
  return {scene,mesh,material}
}
