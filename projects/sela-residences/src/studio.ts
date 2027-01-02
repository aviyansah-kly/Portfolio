import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { rng } from './world'
import type { Pos } from './homes'

// The offline ray tracer and the live view share identical surfaces and light UVs.
const finishes = [
  'plain',
  'stone',
  'oak',
  'linen',
  'metal',
  'light',
  'leaf',
  'rug',
  'silk',
  'window',
  'art',
  'ceramic',
  'clear',
] as const
type Finish = (typeof finishes)[number]
type Shape =
  | 'cube'
  | 'pot'
  | 'ball'
  | 'round'
  | 'pillow'
  | 'vessel'
  | 'blade'
  | 'shade'
  | 'rod'
  | 'drape'
  | 'cloth'
  | 'ring'
  | 'seat'
  | 'flute'
  | 'curve'
type Part = { shape: Shape; kind: Finish; rgb: T.Color; p: Pos; d: Pos; rot: Pos }
type Tile = { start: number; count: number; w: number; h: number; x: number; y: number }
export type Emitter = [number, number, number, number, number]
const shapes = new Map<Shape, T.BufferGeometry>()
function surface(shape: Shape) {
  const cached = shapes.get(shape)
  if (cached) return cached
  let g: T.BufferGeometry
  switch (shape) {
    case 'cube':
      g = new T.BoxGeometry()
      break
    case 'round':
      g = new RoundedBoxGeometry(1, 1, 1, 3, 0.154)
      break
    case 'pot':
      g = new T.CylinderGeometry(0.5, 0.5, 1, 36)
      break
    case 'rod':
      g = new T.CylinderGeometry(0.48, 0.42, 1, 8)
      break
    case 'shade':
      g = new T.CylinderGeometry(0.32, 0.5, 1, 40, 1, true)
      break
    case 'seat':
      g = new T.CylinderGeometry(0.5, 0.5, 1, 27, 1, true, -1.38, 2.76)
      break
    case 'ball':
      g = new T.SphereGeometry(0.5, 20, 12)
      break
    case 'ring':
      g = new T.TorusGeometry(0.485, 0.014, 6, 40)
      break
    case 'vessel':
      g = new T.LatheGeometry(
        [
          [0.02, -0.5],
          [0.34, -0.5],
          [0.45, -0.39],
          [0.49, -0.14],
          [0.44, 0.1],
          [0.22, 0.3],
          [0.192, 0.46],
          [0.22, 0.5],
          [0.16, 0.5],
          [0.14, 0.08],
        ].map(([x, y]) => new T.Vector2(x, y)),
        24,
      )
      break
    case 'flute':
      g = new T.CylinderGeometry(0.5, 0.43, 1, 40, 1, true)
      break
    case 'pillow': {
      g = new T.SphereGeometry(0.5, 32, 20)
      const a = g.getAttribute('position')
      const squash = (n: number) => 0.5 * Math.sign(n) * Math.pow(Math.abs(n * 2), 0.52)
      for (let i = 0; i < a.count; i++) {
        const x = squash(a.getX(i)),
          y = squash(a.getY(i)),
          z = squash(a.getZ(i))
        const fold = 0.055 * Math.cos(y * 18 + z * 21) + 0.066 * Math.sin(z * 38 - y * 16)
        a.setXYZ(i, x * (1 + fold - 0.6 * Math.exp(-16 * Math.abs(x))), y + 0.015 * Math.sin(z * 9), z)
      }
      g.computeVertexNormals()
      break
    }
    default: {
      const leaf = shape === 'blade',
        drape = shape === 'drape',
        cloth = shape === 'cloth'
      g = new T.PlaneGeometry(
        1,
        1,
        leaf ? 2 : drape ? 72 : cloth ? 27 : 10,
        leaf ? 5 : drape ? 8 : cloth ? 32 : 1,
      )
      const a = g.getAttribute('position')
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i),
          y = a.getY(i),
          v = y + 0.5
        if (leaf)
          a.setXYZ(
            i,
            x * (0.011 + Math.pow(Math.sin(v * Math.PI), 0.75)),
            y - 0.4 * v * v * v,
            0.58 * v * v + Math.abs(x) * 0.19 * v,
          )
        if (drape)
          a.setXYZ(
            i,
            x * (1 - 0.26 * v),
            y + 0.004 * Math.cos(45 * x),
            (0.42 * Math.sin(42 * x + 0.65 * v) + 0.08 * Math.sin(83 * x + v)) * (1.1 - 0.31 * v),
          )
        if (cloth)
          a.setXYZ(
            i,
            x,
            0.024 * Math.sin(x * 35 + 3 * y) +
              0.034 * Math.sin(y * 29 + Math.cos(x * 17)) +
              0.035 * Math.sin(x * 21 - y * 17) -
              Math.max(0, Math.abs(y) - 0.392) * 6.8,
            Math.max(-0.418, Math.min(0.418, -y)) + 0.005 * Math.sin(x * 21 + y),
          )
        if (shape === 'curve') a.setXYZ(i, Math.sin(2.8 * x) * 0.5, y, (Math.cos(2.8 * x) - 0.35) * 0.5)
      }
      g.computeVertexNormals()
      break
    }
  }
  if (g.index) g = g.toNonIndexed()
  shapes.set(shape, g)
  return g
}
export type LayoutMesh = ReturnType<Studio['finish']>
export class Studio {
  random = rng(641)
  parts: Part[] = []
  lights: Emitter[] = []
  add(shape: Shape, kind: Finish, color: string, p: Pos, d: Pos, rot: Pos = [0, 0, 0]) {
    this.parts.push({ shape, kind, rgb: new T.Color(color), p, d, rot })
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    f: Finish = 'plain',
    turn = 0,
  ) {
    this.add('cube', f, c, [x, y, z], [w, h, d], [0, turn, 0])
  }
  cylinder(x: number, y: number, z: number, w: number, h: number, c: string, f: Finish = 'plain') {
    this.add('pot', f, c, [x, y, z], [w, h, w])
  }
  rod(start: Pos, end: Pos, width: number, col: string, f: Finish = 'oak') {
    const p = new T.Vector3(...start),
      q = new T.Vector3(...end),
      delta = q.clone().sub(p)
    const axis = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), delta.clone().normalize())
    const { x, y, z } = new T.Euler().setFromQuaternion(axis)
    this.add('rod', f, col, p.lerp(q, 0.5).toArray(), [width, delta.length(), width], [x, y, z])
  }
  shrub(x: number, y: number, z: number, size: number, n = 30) {
    const r = this.random
    for (let i = 0; i < n; i++) {
      const theta = i * 2.4,
        len = size * (0.5 + 0.86 * r()),
        tilt = r() * 0.91 - 0.31
      this.add(
        'blade',
        'leaf',
        ['#3e5028', '#67733e', '#2c471d', '#89914b', '#68783a'][i % 5],
        [x + Math.sin(theta) * len * 0.19, y + len * 0.42, z + Math.cos(theta) * len * 0.19],
        [len * (0.125 + 0.1 * r()), len, len * 0.76],
        [Math.cos(theta) * tilt, theta, -Math.sin(theta) * tilt],
      )
    }
  }
  finish() {
    const tiles: Tile[] = []
    let size = 0
    for (const part of this.parts) size += surface(part.shape).getAttribute('position').count
    const stride = 14,
      data = new Float32Array(size * stride),
      width = 2048
    const m = new T.Matrix4(),
      normalMatrix = new T.Matrix3(),
      p = new T.Vector3(),
      n = new T.Vector3()
    let offset = 0,
      solid = 0,
      seed = 0
    for (const { shape, kind, rgb, p: center, d, rot } of this.parts.sort(
      (a, b) => Number(a.kind === 'clear') - Number(b.kind === 'clear'),
    )) {
      const g = surface(shape)
      const [x, y, z] = d
      m.compose(
        new T.Vector3(...center),
        new T.Quaternion().setFromEuler(new T.Euler(...rot)),
        new T.Vector3(...d),
      )
      normalMatrix.getNormalMatrix(m)
      const { position, normal, uv } = g.attributes
      const value = finishes.indexOf(kind)
      const jitter = (++seed * 0.618) % 1
      const groups = g.groups.length ? g.groups : [{ start: 0, count: position.count }]
      for (let face = 0; face < groups.length; face++) {
        const { start, count } = groups[face]
        let w = x,
          h = y
        if (shape === 'cube' || shape === 'round') {
          if (face < 2) w = z
          else if (face < 4) h = z
        } else if (
          ['pot', 'rod', 'shade', 'flute', 'ball', 'seat', 'vessel', 'ring', 'pillow'].includes(shape)
        ) {
          if (!face) {
            w = 2.8 * Math.max(x, z)
            h = y * 1.25
          } else h = z
        }
        const density =
          shape === 'rod' || shape === 'blade' ? 12 : kind === 'linen' || kind === 'silk' ? 50 : 42
        if (kind !== 'clear')
          tiles.push({
            start: offset,
            count,
            w: Math.max(3, Math.ceil(w * density)),
            h: Math.max(3, Math.ceil(h * density)),
            x: 0,
            y: 0,
          })
        for (let i = start; i < start + count; i++) {
          p.fromBufferAttribute(position, i).applyMatrix4(m)
          n.fromBufferAttribute(normal, i).applyMatrix3(normalMatrix).normalize()
          const j = offset++ * stride
          p.toArray(data, j)
          n.toArray(data, j + 3)
          const u = uv.getX(i),
            v = uv.getY(i)
          data[j + 6] = u
          data[j + 7] = v
          data[j + 8] = u * w + jitter * 6
          data[j + 9] = v * h + jitter * 4
          rgb.toArray(data, j + 10)
          data[j + 13] = value
        }
      }
      if (kind !== 'clear') solid = offset
    }
    // Stable shelf packing, with a guard band for bilinear sampling.
    let x = 0,
      y = 0,
      row = 0
    for (const tile of tiles.sort((a, b) => b.h - a.h || b.w - a.w)) {
      if (x + tile.w + 4 > width) {
        x = 0
        y += row
        row = 0
      }
      tile.x = x + 2
      tile.y = y + 2
      x += tile.w + 4
      row = Math.max(row, tile.h + 4)
    }
    const height = Math.ceil((y + row) / 8) * 8
    for (const t of tiles)
      for (let i = t.start; i < t.start + t.count; i++) {
        const k = i * stride
        data[k + 6] = (t.x + 0.5 + data[k + 6] * (t.w - 1)) / width
        data[k + 7] = (t.y + 0.5 + data[k + 7] * (t.h - 1)) / height
      }
    return { data, stride, width, height, solid, size, tiles, lights: this.lights }
  }
}
