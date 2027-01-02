import * as T from 'three'
import type { Home } from './homes'
import type { LayoutMesh } from './studio'
import { rng } from './world'

// Packed procedural detail. Each channel has a different physical scale so
// upholstery, limewash and wood can share a single small sampler.
let map: T.DataTexture | null = null
function details() {
  if (map) return map
  const n = 512,
    data = new Uint8Array(n * n * 4),
    random = rng(2097)
  const field = Float32Array.from({ length: n * n }, () => random() - 0.5)
  const at = (x: number, y: number) => field[(x & 511) + ((y & 511) << 9)]
  const noise = (x: number, y: number) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      a = x - i,
      b = y - j
    return (
      (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) +
      (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
    )
  }
  const value = (d: number) => Math.max(0, Math.min(255, Math.round(127 + d)))
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const pixel = (y * n + x) * 4
      const base = noise(x / 61, y / 42)
      const grain = y + 6 * noise(x / 68, y / 33) + 3 * Math.sin(x * 0.022 + y * 0.038) + 12 * base
      const broad = noise(x * 0.018, grain * 0.11)
      const growth = Math.sin(grain * 0.76 + 3 * broad)
      data[pixel] = value(
        59 * noise(x * 0.081, grain) +
          53 * broad +
          18 * growth +
          28 * at(x, y) -
          49 * Math.pow(Math.abs(growth), 11),
      )
      data[pixel + 1] = value(
        71 * base +
          43 * noise(x / 8, y / 8) +
          27 * noise(x / 2, y / 2) +
          59 * at(x, y) -
          65 * Math.pow(Math.abs(Math.sin(31 * base + noise(x / 17, y / 15) + 0.08 * x)), 30),
      )
      data[pixel + 2] = value(
        137 * at(x, y) + 43 * Math.sin(1.54 * x) + 33 * Math.sin(1.54 * y) + 43 * noise(x * 0.25, y * 0.25),
      )
      data[pixel + 3] = value(160 * at(x, y) + 65 * noise(x * 0.092, y * 0.088))
    }
  map = new T.DataTexture(data, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}
export function paths(u: Home, cut: boolean, night: boolean) {
  const hour = night ? 'night' : 'day'
  return [
    '/light/' + u.code + (cut ? '-cut-' : '-inside-') + hour + '.webp',
    '/images/horizon-' + hour + '.webp',
  ]
}
const scenery = `
uniform sampler2D horizon;
uniform float level;
uniform float dusk;
vec3 distant(vec3 r){
  float az=atan(-r.x,r.z);
  float u=.5+(az-.87)*.284;
  u=1.-abs(1.-mod(u,2.));
  float y=.46+atan(r.y,length(r.xz))*.84-(level-25.)*.0027;
  if(y<.118)y=.118*exp((y-.118)/.118);
  return texture2D(horizon, vec2(u,clamp(y,.003,.998))).rgb;
}`
const vertexShader = `
attribute vec2 texel;
attribute vec3 tint;
attribute float finish;
varying vec3 P, N, base;
varying vec2 st, lightUV;
varying float kind;
void main() {
  P=position; N=normal; base=tint; st=texel; lightUV=uv; kind=finish;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader = `
uniform sampler2D irradiance;
uniform sampler2D grain;
uniform vec3 dimensions;
uniform float opened;
varying vec3 P, N, base;
varying vec2 st, lightUV;
varying float kind;
${scenery}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
void main() {
  vec3 n=normalize(N),v=normalize(cameraPosition-P);
  if(dot(n,v)<0.) n=-n;
  vec3 ref=reflect(-v,n);
  float fres=pow(1.-max(dot(n,v),0.),4.);
  vec3 rgb=base;
  float spec=.017;
  vec4 fibre=texture2D(grain,st*1.43);
  vec3 energy=texture2D(irradiance,lightUV).rgb;
  energy*=energy;
  energy=energy/max(1.-energy,vec3(.035));
  float k=floor(kind+.5);
  if(k==1.){
    vec2 mineral=abs(n.y)>.7 ? P.xz : st;
    vec4 t=texture2D(grain,mineral*.64);
    // Pores and fine veins break up table edges and the limestone planters.
    float pore=smoothstep(.13,.32,fibre.a);
    float vein=abs(texture2D(grain,mineral*vec2(.41,.67)+.025*t.r).g-.42);
    rgb*=(.838+.267*t.g+.089*(fibre.a-.5))*(.902+.098*pore);
    if(P.y<1.01)rgb*=.917+.112*smoothstep(.005,.065,vein)+.06*(fibre.b-.5);
    spec=.021;
  }
  if(k==2.){
    vec2 xy=st;
    float variation=.99;
    if(P.y<.008 && n.y>.9){
      float pitch=P.z>dimensions.y?.137:.187;
      vec2 tile=P.xz/vec2(2.03,pitch);
      tile.x+=fract(.384*floor(tile.y));
      vec2 uv=fract(tile);
      vec2 gap=min(uv,1.-uv)*vec2(2.03,pitch);
      variation=(.89+hash(floor(tile))*.156)*(.65+.35*smoothstep(.0,.0023,min(gap.x,gap.y)));
      xy=(vec2(tile.x, P.z)+hash(floor(tile))*2.)*vec2(.53,1.59);
      spec=.051;
    } else if(abs(n.y)<.1 && P.y>.095)xy=st.yx;
    float oak=texture2D(grain,xy*vec2(.78,1.34)).r;
    float figure=texture2D(grain,xy*vec2(.14,.42)).r;
    rgb*=variation*(.502+.73*oak+.301*figure);
    spec+=.015*oak;
  }
  if(k==3. || k==7. || k==8.){
    float weave=texture2D(grain,st*(k==7.?1.37:2.58)).b;
    float slub=texture2D(grain,st*vec2(.29,.48)).b;
    rgb*=.666+.662*weave+.24*(fibre.g-.5)+.235*(slub-.5);
    rgb*=vec3(1.)-.076*(1.-smoothstep(.05,.41,fibre.a));
    float rim=pow(1.-abs(dot(v,n)),2.);
    rgb+=vec3(.062,.051,.046)*rim;
    spec=.004;
    if(k==7.){
      vec2 loom=st*vec2(175.,286.);
      float band=cos(loom.x+.64*sin(loom.y*.48));
      float row=sin(loom.y+1.1*sin(loom.x*.5));
      float fade=1.-smoothstep(1.75,4.,max(fwidth(loom.x),fwidth(loom.y)));
      rgb*=.97+(.129*band+.094*row)*fade+.242*(texture2D(grain,st*.23).b-.5);
      if(P.y<.06)rgb*=.951+.08*smoothstep(.05,.36,abs(sin(62.*P.z)));
    }
    if(k==8.)energy+=mix(vec3(.206,.197,.17),vec3(.028,.038,.065),dusk);
  }
  if(k==4.){
    spec=.18;
    rgb*=.85+.24*fibre.a;
  }
  if(k==6.){
    float d=abs(st.x-.5);
    float ribs=sin(59.*st.y-12.*d);
    float edge=1.-smoothstep(.006,.028,d);
    float veins=.076*ribs+.198*edge;
    rgb*=(.64+.52*st.y+veins+.23*(fibre.g-.5)+.13*(fibre.a-.5));
    rgb+=vec3(.027,.039,.012)*edge;
    energy+=mix(vec3(.142,.174,.092),vec3(.026,.029,.035),dusk);
    spec=.026;
  }
  if(k==10.){
    vec2 p=vec2((P.z-dimensions.z)/1.235+.5,(P.y-1.975)/.801+.5);
    float d=distance(p*vec2(1.55,1.),vec2(.865,.625));
    rgb=mix(rgb,vec3(.57,.203,.086),1.-smoothstep(.192,.196,d));
    float m=sin(p.x*6.)*.13+sin(p.x*15.)*.025+.062*fibre.g;
    if(p.y<.391+m)rgb=vec3(.31,.245,.127);
    if(p.y<.235-.11*cos(p.x*5.)+.026*fibre.g)rgb=vec3(.085,.106,.06);
    rgb*=.69+.58*fibre.a;
  }
  if(k==11.){
    spec=.119;
    rgb*=.947+.092*fibre.g-.215*(1.-smoothstep(.08,.195,fibre.a));
  }
  // Reflections are evaluated for the viewer's current position, even when stationary lights are baked.
  vec3 env=distant(ref);
  float glint=pow(max(dot(ref,normalize(vec3(-.55,.5,.85))),0.),k==4.?48.:19.);
  vec3 skylight=env*mix(1.09,.64,dusk);
  float ao=clamp(dot(energy,vec3(.45)),.07,1.);
  vec3 result=energy*rgb;
  result+=spec*(skylight*(.29+fres*2.48)+vec3(1.,.925,.76)*glint*1.44*(1.-dusk))*ao;
  if(k==5.){
    float pleats=.95+.05*cos(st.x*370.);
    result=mix(vec3(1.12,.967,.687),vec3(3.7,1.97,.706),dusk)*(.79+.21*fibre.b+.13*n.y)*pleats;
  }
  float opacity=1.;
  if(k==12.){
    opacity=mix(.066,.395,fres)*(opened>.5?1.72:1.);
    result=env*mix(.84,.62,dusk)+vec3(.006,.016,.024);
  }
  gl_FragColor=vec4(result,opacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(hash(gl_FragCoord.xy)-.5)*.014;
}`
export function shadeLayout(s: LayoutMesh, u: Home, cut: boolean, night: boolean, textures: T.Texture[]) {
  const [irradiance, horizon] = textures
  irradiance.flipY = false
  irradiance.generateMipmaps = false
  irradiance.minFilter = T.LinearFilter
  horizon.colorSpace = T.SRGBColorSpace
  const primary = u.rooms.find((r) => r.id === 'bed1')!
  const uniforms = {
    irradiance: { value: irradiance },
    horizon: { value: horizon },
    grain: { value: details() },
    dimensions: { value: new T.Vector3(u.width, u.depth, primary.z + 0.55 * primary.d) },
    level: { value: u.level },
    dusk: { value: night ? 1 : 0 },
    opened: { value: cut ? 1 : 0 },
  }
  const group = new T.Group()
  const buffer = new T.InterleavedBuffer(s.data, s.stride)
  const geometry = new T.BufferGeometry()
  for (const [name, n, i] of [
    ['position', 3, 0],
    ['normal', 3, 3],
    ['uv', 2, 6],
    ['texel', 2, 8],
    ['tint', 3, 10],
    ['finish', 1, 13],
  ] as const)
    geometry.setAttribute(name, new T.InterleavedBufferAttribute(buffer, n, i))
  geometry.addGroup(0, s.solid, 0)
  geometry.addGroup(s.solid, s.size - s.solid, 1)
  const shader = { vertexShader, fragmentShader, uniforms }
  const opaque = new T.ShaderMaterial({ ...shader, side: T.DoubleSide })
  const glass = new T.ShaderMaterial({ ...shader, transparent: true, depthWrite: false })
  group.add(new T.Mesh(geometry, [opaque, glass]))
  if (!cut) {
    const panorama = new T.Mesh(
      new T.SphereGeometry(165, 40, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms,
        vertexShader: `varying vec3 P;void main(){P=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `
        varying vec3 P;
        ${scenery}
        void main(){
          vec3 ray=normalize(P-cameraPosition);
          vec3 sky=distant(ray)*mix(1.84,.907,dusk);
          gl_FragColor=vec4(sky,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      }),
    )
    panorama.renderOrder = -1
    group.add(panorama)
  }
  return group
}
