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
  | 'wool'
  | 'ring'
  | 'seat'
  | 'flute'
  | 'snug'
  | 'upholstery'
  | 'throw'
  | 'handle'
  | 'rim'
  | 'cup'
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
    // Bend the full chair shell, including its ends, around the cushion.
    case 'snug':
    case 'seat': {
      const lounge = shape === 'snug'
      g = new T.BoxGeometry(1, 1, 1, 28, 6, 3)
      const a = g.getAttribute('position')
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i),
          y = a.getY(i),
          z = a.getZ(i)
        const r = 0.5 + (lounge ? 0.16 : 0.043) * z + 0.032 * y - 0.037 * Math.pow(2 * y, 6)
        const theta = x * (lounge ? 3.7 : 2.65) * (1 - 0.06 * Math.pow(2 * y, 4))
        const dip = (lounge ? 0.62 : 0.16) * Math.pow(2 * x, 2) * (y + 0.5)
        a.setXYZ(i, Math.sin(theta) * r, y - dip, Math.cos(theta) * r)
      }
      g.computeVertexNormals()
      break
    }
    case 'handle':
      g = new T.TorusGeometry(0.37, 0.085, 8, 20)
      break
    case 'cup':
    case 'rim': {
      const profile =
        shape === 'cup'
          ? [
              [0, -0.5],
              [0.31, -0.5],
              [0.394, -0.417],
              [0.45, -0.21],
              [0.499, 0.46],
              [0.49, 0.5],
              [0.452, 0.5],
              [0.448, 0.455],
              [0.389, -0.28],
              [0, -0.28],
            ]
          : [
              [0, -0.5],
              [0.385, -0.5],
              [0.444, -0.478],
              [0.48, -0.382],
              [0.496, -0.23],
              [0.5, 0.1],
              [0.488, 0.284],
              [0.465, 0.41],
              [0.406, 0.478],
              [0.21, 0.5],
              [0, 0.5],
            ]
      g = new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x, y)),
        36,
      )
      break
    }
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
    // Bias seams inward and gather the upholstery around them. These changes
    // affect the actual outline and the indirect light, even in the plan view.
    case 'upholstery':
    case 'pillow': {
      const pillow = shape === 'pillow'
      g = new T.SphereGeometry(0.5, pillow ? 36 : 28, pillow ? 24 : 16)
      const a = g.getAttribute('position')
      const squash = (n: number, power: number) => 0.5 * Math.sign(n) * Math.pow(Math.abs(n * 2), power)
      for (let i = 0; i < a.count; i++) {
        const x = squash(a.getX(i), pillow ? 0.73 : 0.38),
          y = squash(a.getY(i), pillow ? 0.48 : 0.54),
          z = squash(a.getZ(i), pillow ? 0.49 : 0.38)
        if (pillow) {
          const crease = Math.pow(Math.abs(y * 2), 6) + Math.pow(Math.abs(2 * z), 6)
          const gather =
            (0.041 * Math.sin(42 * z + 11 * x) +
              0.028 * Math.sin(37 * y - 14 * x) +
              0.026 * Math.sin(52 * z + 6 * y)) *
            crease
          const flute = 0.2 * Math.exp(-190 * x * x)
          const billow = 0.035 * Math.sin(8 * z + 1.75 * y) + 0.038 * Math.cos(5 * y - 4 * z)
          const edge = Math.exp(-190 * x * x)
          a.setXYZ(
            i,
            x * (1.01 + gather + billow - flute) + 0.037 * Math.sin(4 * z + 2 * y),
            y * (1 + 0.15 * z * z + 0.07 * edge) +
              0.016 * Math.sin(9 * z + 2 * x) -
              0.06 * Math.exp(-90 * (z + 0.08) ** 2) * Math.max(y, 0),
            z * (1 + 0.064 * edge + 0.23 * y * y) + 0.011 * Math.cos(11 * y + 3 * x),
          )
        } else {
          const stitch = 0.017 * Math.exp(-320 * (Math.abs(y) - 0.266) ** 2)
          a.setXYZ(
            i,
            x * (1 - stitch),
            y * (1 - 0.036 * Math.cos(6 * x) * Math.cos(7 * z) + 0.017 * Math.sin(18 * x + 6 * z)),
            z * (1 - stitch),
          )
        }
      }
      g.computeVertexNormals()
      break
    }
    default: {
      const leaf = shape === 'blade',
        drape = shape === 'drape',
        cloth = shape === 'cloth' || shape === 'wool'
      g = new T.PlaneGeometry(
        1,
        1,
        leaf ? 4 : drape ? 72 : cloth ? 33 : 38,
        leaf ? 6 : drape ? 9 : cloth ? 44 : 34,
      )
      const a = g.getAttribute('position')
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i),
          y = a.getY(i),
          v = y + 0.5
        if (leaf)
          a.setXYZ(
            i,
            x * (0.005 + Math.pow(Math.max(0, Math.sin(Math.pow(v, 0.85) * Math.PI)), 0.78)) +
              0.056 * v * v,
            y - 0.48 * v * v * v + x * v * 0.082,
            0.61 * v * v + Math.abs(x) * 0.15 * Math.sin(v * Math.PI) + 0.036 * x * Math.cos(16 * v),
          )
        if (drape)
          a.setXYZ(
            i,
            x * (1 - 0.26 * v),
            y + 0.004 * Math.cos(45 * x),
            (0.42 * Math.sin(42 * x + 0.65 * v + 0.47 * Math.cos(17 * x + 3 * v)) +
              0.08 * Math.sin(83 * x + v)) *
              (1.1 - 0.31 * v),
          )
        if (cloth) {
          const wool = shape === 'wool'
          const across = Math.abs(y)
          const roll = Math.max(0, across - 0.35)
          const curl = Math.min(1, roll / 0.087)
          const edge = 0.35 + 0.068 * Math.sin(curl * Math.PI * 0.5)
          const seam = 0.03 * Math.exp(-3100 * (Math.abs(x) - 0.468) ** 2)
          const ridges =
            0.045 * Math.sin(x * 26 + 3 * y) +
            0.041 * Math.sin(y * 21 + Math.cos(x * 17)) +
            0.042 * Math.sin(x * 17 - y * 8) +
            0.019 * Math.sin(41 * x + 13 * y) +
            0.013 * Math.sin(54 * y - 9 * x)
          const hem = Math.pow(Math.max(0, Math.abs(x) - 0.418) / 0.082, 2)
          const folds = wool
            ? 0.054 * Math.sin(x * 18 + 1.83 * y) + 0.29 * ridges + 0.019 * Math.cos(49 * x + 3 * y)
            : ridges * 0.49
          a.setXYZ(
            i,
            x + 0.011 * Math.sin(y * 17 + x * 5) + 0.013 * Math.cos(9 * y + 6 * x),
            folds +
              seam -
              (roll * roll * 32 + roll * 1.34) -
              0.017 * Math.cos(11 * x + 3 * y) -
              hem * (wool ? 0.071 : 0.105),
            -Math.sign(y) * (across < 0.35 ? across : edge + 0.012 * Math.sin(x * 17 + 2 * y) * curl),
          )
        }
        if (shape === 'throw') {
          // A knitted throw turns over the front edge of the sofa.
          const t = Math.max(0, v - 0.44)
          const f =
            0.019 * Math.sin(23 * x + 4 * v) +
            0.012 * Math.cos(48 * x - 2 * v) +
            0.009 * Math.sin(17 * x - 6 * v)
          const angle = Math.min(1, t / 0.16) * Math.PI * 0.5
          a.setXYZ(
            i,
            Math.min(0.44, v) + 0.14 * Math.sin(angle) + f * Math.sin(angle) + 0.021 * Math.sin(5 * x),
            f * Math.cos(angle) -
              0.1 * (1 - Math.cos(angle)) -
              Math.max(0, t - 0.16) * 0.76 +
              0.024 * Math.sin(9 * x + 3 * v),
            x + 0.064 * Math.cos(4 * v + x) + 0.012 * Math.sin(12 * v + 9 * x),
          )
        }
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
        if (shape === 'cube' || shape === 'round' || shape === 'seat' || shape === 'snug') {
          if (shape === 'snug' || shape === 'seat') {
            w = face < 2 ? 0.1 : x * 1.65
            if (face === 2 || face === 3) h = 0.1
          } else if (face < 2) w = z
          else if (face < 4) h = z
        } else if (
          [
            'pot',
            'rod',
            'shade',
            'flute',
            'ball',
            'cup',
            'rim',
            'handle',
            'vessel',
            'ring',
            'pillow',
            'upholstery',
          ].includes(shape)
        ) {
          if (!face) {
            w = 2.8 * Math.max(x, z)
            h = y * 1.25
          } else h = z
        }
        if (shape === 'cloth' || shape === 'wool') {
          w = x
          h = z
        }
        if (shape === 'throw') {
          w = z
          h = x + y * 0.44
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
          data[j + 8] = shape === 'blade' ? u : u * w + jitter * 6
          data[j + 9] = shape === 'blade' ? v : v * h + jitter * 4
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
