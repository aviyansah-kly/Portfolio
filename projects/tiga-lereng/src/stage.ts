import * as T from 'three'
import { gobo, rng } from './art'
import { lighting } from './finish'
import { makeBottle, makeSpecimen, seaSalt } from './model'
import { step, score, crystals, bottles, sample, props, type Subject } from './score'

const rad = Math.PI / 180
const img = (path: string) => {
  const el = new Image()
  el.src = path
  return el.decode().then(() => el)
}
function backdrop(light: ReturnType<typeof lighting>) {
  const mat = new T.ShaderMaterial({
    uniforms: {
      ...light,
      shadow: { value: gobo() },
      pan: { value: 0 },
      size: { value: new T.Vector2() },
      mobile: { value: 0 },
    },
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader: `
      uniform float pan,side,time,mobile;
      uniform vec3 tint;
      uniform vec2 size;
      uniform sampler2D shadow;
      varying vec2 st;
      float noise(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      void main(){
        vec2 uv=st;
        float d=uv.y-.42*uv.x;
        // Window light, floor bounce and a diffused shadow from outside the frame.
        vec2 cookie=uv*vec2(.9,.93)+vec2(.047,.048)+vec2(sin(pan*3.)*.031,.012*cos(pan*5.));
        float shadowTone=texture2D(shadow,cookie).r;
        // Keep the botanical shadow optically soft when the light cookie is
        // squeezed into a narrow portrait frame. Never filter the 3D scene.
        if (mobile>.5) {
          vec2 dx=vec2(clamp(17./size.x,.015,.057),0.);
          shadowTone=.32*shadowTone
            +.23*(texture2D(shadow,cookie-dx).r+texture2D(shadow,cookie+dx).r)
            +.11*(texture2D(shadow,cookie-2.*dx).r+texture2D(shadow,cookie+2.*dx).r);
        }
        float occlusion=1.-shadowTone;
        vec2 focal=vec2(mix(.65,.5,mobile),mix(.55,.64,mobile));
        float key=1.-smoothstep(.04,.53,length((uv-focal)*vec2(1.,.83)));
        float beam=smoothstep(-.38,-.03,d)*(1.-smoothstep(.3,.77,d));
        float fold=smoothstep(-.21,-.04,d)*(1.-smoothstep(.01,.08,d));
        if (mobile>.5) {
          fold=smoothstep(-.24,-.07,d)*(1.-smoothstep(.035,.15,d));
          fold*=.67;
        }
        float grain=(noise(gl_FragCoord.xy)+noise(gl_FragCoord.xy*.79)-1.);
        vec3 col=tint+vec3(.04,.042,.044)*key+vec3(.014,.017,.019)*beam;
        col-=vec3(.074,.087,.097)*(1.-beam)*(.88+.47*side);
        col-=vec3(.10,.13,.12)*occlusion*(.89+.35*side);
        col-=vec3(.027,.039,.044)*fold;
        col+=vec3(.02,.026,.036)*smoothstep(.78,1.,uv.y);
        col+=mix(.018,.012,mobile)*grain;
        gl_FragColor=vec4(col,1.);
      }`,
  })
  const panel = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  panel.frustumCulled = false
  panel.renderOrder = -999
  return panel
}

function contact() {
  const m = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { weight: { value: 0 } },
      vertexShader: `varying vec2 st;void main(){st=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
      varying vec2 st;uniform float weight;
      void main(){
        vec2 q=st*2.;
        float wide=exp(-6.*dot(q,q));
        float tight=exp(-dot(q*vec2(4.,7.),q*vec2(4.,7.)));
        float footprint=1.-smoothstep(.67,1.,length(q*vec2(3.27,4.4)));
        vec2 p=vec2(q.x-.24,q.y-q.x*.35);
        float castShade=exp(-dot(p*vec2(2.87,4.5),p*vec2(2.87,4.5)));
        gl_FragColor=vec4(.226,.083,.027,.24*wide+weight*(.43*tight+.25*footprint+.215*castShade));
      }`,
    }),
  )
  return m
}

function dew() {
  const group = new T.InstancedMesh(
    new T.SphereGeometry(1, 16, 10),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec3 n;
      void main(){
        n=normal;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec3 n;
      void main(){
        vec3 a=normalize(n);
        float rim=pow(1.-a.z,1.37);
        float point=1.-smoothstep(.13,.33,length(a.xy-vec2(-.36,.47)));
        float glow=pow(max(0.,dot(a,normalize(vec3(.44,-.68,.38)))),9.);
        vec3 c=mix(vec3(.54,.24,.089),vec3(1.,1.,.95),clamp(point*2.+glow*1.7,0.,1.));
        gl_FragColor=vec4(c,clamp(.115+.57*rim+.17*max(a.y,0.)+point+.71*glow,0.,1.));
      }`,
    }),
    42,
  )
  group.frustumCulled = false
  return group
}
export type Studio = Awaited<ReturnType<typeof start>>

export async function start(host: HTMLElement, fail: () => void, context?: WebGL2RenderingContext) {
  const renderer = new T.WebGLRenderer({
    context,
    canvas: context?.canvas as HTMLCanvasElement | undefined,
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
  })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(26, 1, 0.1, 80)
  host.append(renderer.domElement)
  const state = lighting(),
    screen = backdrop(state)
  const spots = dew(),
    salt = seaSalt()
  const seeds = rng(142)
  const drops = Array.from({ length: spots.count }, () => [
    seeds() * Math.PI * 2,
    seeds(),
    seeds(),
    seeds(),
  ])
  const dummy = new T.Object3D()
  scene.add(screen, spots, salt)
  const photos = new Map<Subject, Promise<T.Group>>()
  let dead = false
  const load = async (name: Subject) => {
    if (!photos.has(name)) {
      photos.set(
        name,
        img('/buah/' + name + '.webp').then((image) => {
          const t = new T.Texture(image)
          t.anisotropy = 4
          t.needsUpdate = true
          return makeSpecimen(t, name)
        }),
      )
    }
    const g = (await photos.get(name)!).clone()
    if (!dead) scene.add(g)
    return g
  }
  const ingredients = props.map(([name, keys]) => ({ name, keys, obj: null as T.Group | null }))
  async function fetchProps(first: boolean) {
    await Promise.all(
      ingredients
        .filter((f) => (f.keys[0][0] === 0) === first)
        .map(async (f) => {
          f.obj = await load(f.name)
        }),
    )
  }
  const [logo] = await Promise.all([
    img('/lereng.svg'),
    fetchProps(true),
    document.fonts.load('800 144px Fraunces'),
    document.fonts.load('italic 630 82px Fraunces'),
    document.fonts.load('700 33px "DM Sans"'),
  ])
  function bottle(i: number) {
    const b = makeBottle(i, state, logo),
      shadow = contact()
    scene.add(b.root, shadow)
    return { ...b, shadow }
  }
  const models = [bottle(0)]
  let width = 0,
    height = 0,
    portrait = false,
    aspect = 1
  function resize() {
    width = host.clientWidth
    height = host.clientHeight
    aspect = width / height
    portrait = aspect < 1.1
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, portrait ? 1.55 : 1.8, Math.sqrt(3200000 / (width * height))),
    )
    renderer.setSize(width, height, false)
    screen.material.uniforms.mobile.value = portrait ? 1 : 0
    screen.material.uniforms.size.value.set(width, height)
  }
  resize()

  let more: Promise<void> | undefined
  const prepare = () =>
    (more ??= (async () => {
      const pending = fetchProps(false)
      for (let i = 1; i <= 2; i++) {
        await new Promise(requestAnimationFrame)
        if (dead) return
        models.push(bottle(i))
      }
      await pending
    })())
  const span = (z: number) => 2 * (camera.position.z - z) * Math.tan((camera.fov * rad) / 2)
  function place(o: T.Object3D, x: number, y: number, z: number, size: number) {
    const h = span(z)
    o.position.set((x - 0.5) * h * aspect, (0.5 - y) * h, z)
    o.scale.setScalar(h * size)
  }
  function draw(p: number, seconds: number) {
    if (dead) return
    const { rgb, cap, fill, sweep, side, retreat, focus, rest } = score(p)
    camera.position.z = 16 + retreat * 4.6
    state.tint.value.fromArray(rgb).multiplyScalar(1 / 255)
    state.sweep.value = sweep
    state.side.value = side
    state.fill.value = fill
    state.time.value = seconds
    screen.material.uniforms.pan.value = p / 100
    const centre = 0.69 - 0.38 * focus
    const targetY = portrait ? (height <= 650 ? 0.316 : 0.335) : 0.5
    const size = portrait
      ? Math.min(height <= 650 ? 0.524 : 0.59, aspect * 1.32)
      : Math.min(1, aspect * 0.73)
    const focusX = portrait ? 0.5 : centre
    const gathering = step(80, 89, p)
    const groupScale = portrait ? Math.min(0.68, aspect * 1.48) : Math.min(1.09, aspect * 0.93)
    const stageScale = size + (groupScale - size) * gathering
    // Expand travel at the edges on panoramic monitors without spreading the still life.
    const resolveX = (x: number) => {
      const move = (1.6 * size) / aspect,
        away = step(0.2, 0.49, Math.abs(x - centre))
      return focusX + (x - centre) * (move + Math.max(0, 1 - move) * away)
    }
    const resolveY = (y: number) => {
      const exit = portrait ? step(0.38, 0.82, Math.abs(y - 0.5)) : 0
      return targetY + (y - 0.5) * (size + (1 - size) * exit)
    }
    const tilt = (roll: number, yaw: number, pitch: number, o: T.Object3D) => {
      o.lookAt(camera.position)
      o.rotateZ(roll * rad)
      o.rotateY(yaw * rad)
      o.rotateX(pitch * rad)
    }
    models.forEach(({ root, cap: top, mat, shadow }, i) => {
      const [x, y, h, roll, yaw, z, pitch] = sample(bottles[i], p)
      const centreX = portrait ? 0.5 : 0.704
      const lineGap = portrait ? Math.min(0.31, 0.215 / aspect) : Math.min(0.185, 0.215 / aspect)
      const settled = centreX + (1 - i) * lineGap
      const X = resolveX(x) + (settled - resolveX(bottles[i].at(-1)![1])) * gathering
      const H = h * stageScale
      const bob = 0.006 * (1 - rest) * Math.sin(seconds * 0.98 + i)
      const Y = resolveY(y) + bob
      const show = h > 0.003 && X > -0.2 - (H * 0.25) / aspect && X < 1.2 + (H * 0.25) / aspect
      root.visible = shadow.visible = show
      if (!show) return
      place(root, X, Y, z, H / 6.65)
      tilt(roll + (1 - rest) * Math.sin(seconds * 0.86) * 0.55, yaw, pitch, root)
      if (i === 0) {
        top.position.set(cap[2], 6.44 + cap[0], 0)
        top.rotation.z = cap[1] * rad
      } else mat.uniforms.fill = { value: 6 }
      const groundY = targetY + (0.439 - 0.061 * gathering) * size
      const heel = Y + 0.504 * H + (Y - 0.5) * 0.036
      const posY = groundY + (heel - groundY) * rest
      const posX = X + (Math.sin(roll * rad) * H * 0.4) / aspect
      place(shadow, posX, posY, z - 0.25, H * 0.985)
      shadow.scale.y *= 0.114 + 0.064 * (1 - rest)
      shadow.material.uniforms.weight.value = Math.pow(rest, 3)
      shadow.visible = show && posY < 0.98 && h > 0.25 && Y < 0.9
    })

    ingredients.forEach(({ keys, obj }, i) => {
      if (!obj) return
      obj.visible = p >= keys[0][0] && p <= keys.at(-1)![0]
      if (!obj.visible) return
      const [x, y, h, roll, yaw, z, pitch] = sample(keys, p)
      const float = Math.sin(seconds * 0.91 + i * 2.41)
      const Y = resolveY(y) + size * 0.009 * float
      place(obj, resolveX(x) + size * 0.004 * Math.cos(seconds * 0.82 + i * 3.1), Y, z, h * size)
      tilt(roll + 3.1 * float, yaw + 3.5 * Math.sin(seconds + i * 1.9), pitch, obj)
    })
    salt.visible = p > 51 && p < 67
    if (salt.visible) {
      const [x, y, h] = sample(crystals, p)
      place(salt, resolveX(x), resolveY(y), 1, h * size)
      salt.rotation.set(0.31 * Math.sin(p), 0.44 * (p - 57), 0.22 * p + 0.085 * seconds)
    }
    spots.visible = p < 87
    if (spots.visible) {
      const fade = 1 - step(79, 86, p)
      drops.forEach(([angle, dist, volume, phase], i) => {
        const t = angle + p * 0.039 + seconds * 0.035
        const radius = 0.129 + dist * 0.118
        const x = centre + Math.cos(t) * radius
        const y = 0.49 + Math.sin(t) * (0.265 + 0.142 * dist) + Math.sin(seconds * 0.92 + phase * 6) * 0.014
        const s = (0.0016 + 0.0105 * volume ** 4) * fade * size
        place(dummy, resolveX(x), resolveY(y), phase * 4 - 2, s)
        dummy.scale.y *= 1 + dist * 0.14
        dummy.updateMatrix()
        spots.setMatrixAt(i, dummy.matrix)
      })
      spots.instanceMatrix.needsUpdate = true
    }
    renderer.render(scene, camera)
  }
  let badShader = false
  renderer.debug.onShaderError = (gl, _, v, f) => {
    badShader = true
    console.error(gl.getShaderInfoLog(v), gl.getShaderInfoLog(f))
  }
  function dispose() {
    dead = true
    const gone = new Set<T.Texture | T.BufferGeometry | T.Material>()
    scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        gone.add(o.geometry)
        gone.add(o.material)
        for (const u of Object.values(o.material.uniforms || {}) as { value: unknown }[])
          if (u.value instanceof T.Texture) gone.add(u.value)
      }
    })
    gone.forEach((x) => x.dispose())
    spots.dispose()
    renderer.dispose()
    renderer.domElement.remove()
  }
  return {
    draw,
    resize,
    dispose,
    prepare: () => prepare().catch(fail),
    invalid: () => badShader || renderer.getContext().isContextLost(),
  }
}
