import * as T from 'three'
import * as finish from './finish'
import { type Subject } from './score'
import { rng } from './art'

function lathe(profile: number[][], count = 128) {
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    count,
  )
}

export function makeBottle(i: number, light: finish.Light, logo: HTMLImageElement) {
  const root = new T.Group(),
    body = new T.Group()
  root.add(body)
  body.position.y = -3.35
  const profile = [
    [0.001, 0.162],
    [0.28, 0.13],
    [0.54, 0.06],
    [0.76, 0.022],
    [0.81, 0.01],
    [0.87, 0.012],
    [0.923, 0.033],
    [0.957, 0.073],
    [0.967, 0.117],
    [0.969, 0.164],
    [0.97, 0.243],
    [0.969, 0.271],
    [0.964, 0.287],
    [0.962, 0.359],
    [0.959, 0.401],
    [0.96, 3.54],
    [0.963, 3.73],
    [0.959, 3.85],
    [0.952, 3.92],
    [0.939, 3.995],
    [0.919, 4.075],
    [0.888, 4.152],
    [0.847, 4.226],
    [0.794, 4.299],
    [0.72, 4.374],
    [0.635, 4.46],
    [0.568, 4.539],
    [0.509, 4.631],
    [0.462, 4.735],
    [0.428, 4.848],
    [0.409, 4.964],
    [0.394, 5.078],
    [0.373, 5.279],
    [0.348, 5.682],
    [0.337, 6.07],
    [0.338, 6.143],
    [0.35, 6.17],
    [0.38, 6.19],
    [0.389, 6.23],
    [0.386, 6.293],
    [0.366, 6.319],
    [0.347, 6.345],
    [0.347, 6.39],
    [0.393, 6.439],
    [0.402, 6.49],
    [0.401, 6.529],
    [0.38, 6.559],
    [0.346, 6.568],
    [0.294, 6.568],
    [0.274, 6.549],
    [0.27, 6.36],
    [0.27, 6.21],
  ]
  const mat = finish.glass(i, light)
  const bottle = new T.Mesh(lathe(profile), mat)
  body.add(bottle)
  const label = new T.Mesh(
    new T.CylinderGeometry(0.969, 0.967, 2.773, 144, 1, true, Math.PI),
    finish.paper(i, light, logo),
  )
  label.position.y = 2.175
  body.add(label)

  // 24 flutes pressed into the lower lip of a thin crown cap.
  const lid = lathe(
    [
      [0.001, 0.012],
      [0.353, 0.011],
      [0.42, 0.001],
      [0.439, 0.006],
      [0.442, 0.024],
      [0.434, 0.048],
      [0.426, 0.116],
      [0.414, 0.151],
      [0.412, 0.173],
      [0.4, 0.198],
      [0.377, 0.211],
      [0.325, 0.21],
      [0.301, 0.206],
      [0.296, 0.202],
      [0.001, 0.202],
    ],
    240,
  )
  const v = lid.getAttribute('position')
  for (let j = 0; j < v.count; j++) {
    const angle = Math.atan2(v.getX(j), v.getZ(j)),
      y = v.getY(j)
    const t = y < 0.156 ? Math.max(0, 1 - y / 0.153) : 0
    const f = 1 + (Math.cos(24 * angle) * 0.046 + 0.016) * Math.pow(t, 0.57)
    v.setXYZ(j, v.getX(j) * f, y + Math.sin(24 * angle) * 0.004 * t, v.getZ(j) * f)
  }
  lid.computeVertexNormals()
  const cap = new T.Mesh(lid, finish.metal(i, light))
  cap.position.y = 6.44
  body.add(cap)
  return { root, cap, mat }
}

function fruitMaterial(photo: T.Texture) {
  return new T.ShaderMaterial({
    uniforms: { photo: { value: photo } },
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 st;varying vec3 normalView;varying vec3 localN;
      void main(){
        st=uv;normalView=normalize(normalMatrix*normal);localN=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 st;varying vec3 normalView;varying vec3 localN;
      uniform sampler2D photo;
      void main(){
        vec4 sampleColor=texture2D(photo,st);
        if(sampleColor.a<.47)discard;
        vec3 n=normalize(normalView)*(gl_FrontFacing?1.:-1.);
        float wrap=dot(n,normalize(vec3(-.65,.8,.59)));
        float d=.85+.19*wrap+.095*n.z;
        vec3 rgb=sampleColor.rgb*vec3(1.,.986,.96)*d;
        float rim=pow(1.-abs(n.z),4.);
        rgb+=vec3(1.,.86,.55)*rim*.19;
        gl_FragColor=vec4(rgb,1.);
      }`,
  })
}
// Two-sided, closed relief using a distance field from the cutout. The front
// and rear meet along the silhouette. Serrated leaves curve around a midrib.
function specimen(photo: T.Texture, name: Subject) {
  const leaf = name === 'daun' || name === 'basil'
  const steps = leaf ? 54 : 88,
    stride = steps + 1
  const ctx = document.createElement('canvas').getContext('2d')!
  ctx.canvas.width = ctx.canvas.height = stride
  ctx.drawImage(photo.image, 0, 0, stride, stride)
  const { data } = ctx.getImageData(0, 0, stride, stride)
  const dist = new Float32Array(stride * stride)
  const verts: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const aspect = photo.image.width / photo.image.height
  for (let j = 0; j < dist.length; j++) {
    dist[j] =
      data[j * 4 + 3] > 110 && j % stride !== 0 && j % stride !== steps && j > steps && j < steps * stride
        ? 1000
        : 0
  }
  for (const dir of [1, -1])
    for (let k = stride + 1; k < dist.length - stride; k++) {
      const j = dir === 1 ? k : dist.length - 1 - k
      if (dist[j])
        dist[j] = Math.min(
          dist[j],
          dist[j - dir] + 1,
          dist[j - dir * stride] + 1,
          dist[j - dir * (stride + 1)] + 1.41,
          dist[j - dir * (stride - 1)] + 1.41,
        )
    }
  const thick = {
    stroberi: 0.328,
    belah: 0.177,
    basil: 0.018,
    daun: 0.02,
    jahe: 0.19,
    asam: 0.127,
    iris: 0.047,
    kasturi: 0.042,
  }[name]
  for (const sign of [1, -1]) {
    const start = verts.length / 3
    for (let j = 0; j < dist.length; j++) {
      const u = (j % stride) / steps,
        v = Math.floor(j / stride) / steps,
        x = u - 0.5,
        y = 0.5 - v
      const d = dist[j] / steps
      const f = Math.min(d / (name === 'iris' ? 0.018 : thick), 1)
      let z = sign * thick * Math.sqrt(f * (2 - f))
      if (leaf) {
        const vein = x + 0.089 * Math.sin(4 * y)
        z +=
          0.215 * Math.cos(y * 4.26) -
          0.223 * Math.abs(vein) +
          0.41 * x * y +
          0.017 * Math.cos(y * 35 - 5 * Math.abs(vein))
      }
      if (name === 'belah' && sign === 1) z *= 0.18
      if (name === 'stroberi' && y > 0.27) z -= 0.55 * (y - 0.27)
      if (name === 'asam') z += 0.19 * Math.sin(y * 6 + x)
      if (name === 'jahe') z += 0.042 * Math.sin(x * 17 + y * 7)
      verts.push(x * aspect, y, z)
      uv.push(u, 1 - v)
      if (j % stride === steps || j >= steps * stride) continue
      const a = start + j,
        b = a + 1,
        c = a + stride,
        e = c + 1
      if (sign > 0) indices.push(a, c, b, b, c, e)
      else indices.push(a, b, c, b, e, c)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function makeSpecimen(photo: T.Texture, name: Subject) {
  const obj = new T.Group()
  if (name === 'kasturi') {
    const face = fruitMaterial(photo)
    // A solid cross-section with a dimpled green rind on its outer edge.
    const geom = new T.CylinderGeometry(0.487, 0.487, 0.109, 128, 7, true)
    const pos = geom.getAttribute('position'),
      r = rng(423)
    for (let j = 0; j < pos.count; j++) {
      const f = 1 - 0.012 * Math.pow(pos.getY(j) / 0.0545, 4) + r() * 0.006
      pos.setXYZ(j, pos.getX(j) * f, pos.getY(j), pos.getZ(j) * f)
    }
    geom.computeVertexNormals()
    const skin = new T.Mesh(
      geom,
      new T.ShaderMaterial({
        vertexShader: `varying vec3 n;varying vec2 st;void main(){st=uv;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec3 n;varying vec2 st;
      void main(){
        float d=dot(normalize(n),normalize(vec3(-.5,.67,.38)))*.4+.5;
        float seed=fract(sin(dot(floor(st*vec2(490.,21.)),vec2(13.3,74.8)))*321.8);
        vec3 c=mix(vec3(.12,.225,.013),vec3(.55,.69,.12),d*d)+.145*(seed-.5);
        gl_FragColor=vec4(c,1.);}`,
      }),
    )
    skin.rotation.x = Math.PI / 2
    obj.add(skin)
    const disk = new T.CircleGeometry(0.483, 128)
    const coords = disk.getAttribute('uv')
    for (let k = 0; k < coords.count; k++)
      coords.setXY(k, 0.505 + (coords.getX(k) - 0.5) * 0.93, 0.503 + (coords.getY(k) - 0.5) * 0.92)
    for (const side of [-1, 1]) {
      const mesh = new T.Mesh(disk, face)
      mesh.position.z = side * 0.0545
      if (side === -1) mesh.rotation.y = Math.PI
      obj.add(mesh)
    }
  } else obj.add(new T.Mesh(specimen(photo, name), fruitMaterial(photo)))
  return obj
}

export function seaSalt() {
  const group = new T.Group()
  const random = rng(455)
  const mat = new T.ShaderMaterial({
    vertexShader: `varying vec3 n,pt;
      void main(){n=normalMatrix*normal;pt=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 n,pt;
      void main(){
        vec3 a=normalize(n);
        float light=dot(a,normalize(vec3(-.67,.58,.48)));
        float textureGrain=fract(sin(dot(gl_FragCoord.xy,vec2(10.7,39.4)))*152.12);
        vec3 c=vec3(.86,.825,.727)+.23*light+.13*(textureGrain-.5);
        c+=.12*smoothstep(.46,.5,min(abs(pt.x)+abs(pt.y),abs(pt.y)+abs(pt.z)));
        gl_FragColor=vec4(c,1.);
      }`,
  })
  for (let i = 0; i < 17; i++) {
    const item = new T.Mesh(new T.OctahedronGeometry(0.65, 0), mat)
    const angle = i * 2.39,
      r = (i ? 0.7 : 0) + Math.sqrt(i) * 0.65
    item.position.set(Math.cos(angle) * r, Math.sin(angle) * r * 1.31, random())
    item.rotation.set(random(), random() * 4, random() * 3)
    item.scale.setScalar(i === 0 ? 1.17 : 0.3 + random() * 0.57)
    item.scale.y *= 0.84
    group.add(item)
  }
  return group
}
