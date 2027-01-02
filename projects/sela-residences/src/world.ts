import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Pos } from './homes'
type Shape = 'cube' | 'round' | 'ball' | 'pot' | 'leaf' | 'plane'
type Finish =
  | 'pool'
  | 'stone'
  | 'oak'
  | 'linen'
  | 'metal'
  | 'window'
  | 'clear'
  | 'plain'
  | 'light'
  | 'tree'
  | 'shadow'
  | 'leaf'
type Batch = { shape: Shape; finish: Finish; matrices: T.Matrix4[]; colors: T.Color[] }
export function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
}
function texture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d', { willReadFrequently: true })!)
  const t = new T.CanvasTexture(el)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
function textureFor(kind: Finish) {
  const rnd = rng(441)
  if (kind === 'pool')
    return texture(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      g.addColorStop(0, '#ffbc60dd')
      g.addColorStop(0.3, '#f4933d8a')
      g.addColorStop(1, '#e7873600')
      c.fillStyle = g
      c.fillRect(0, 0, 128, 128)
    })
  if (kind === 'shadow')
    return texture(64, 64, (c) => {
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
      g.addColorStop(0, '#170e05aa')
      g.addColorStop(0.63, '#1d110758')
      g.addColorStop(1, '#271c0c00')
      c.fillStyle = g
      c.fillRect(0, 0, 64, 64)
    })
  if (kind === 'tree')
    return texture(512, 512, (c) => {
      // Axial branches and clusters of leaves. A few layers give the crowns depth.
      function branch(x: number, y: number, a: number, l: number, i: number) {
        const X = x + Math.sin(a) * l,
          Y = y - Math.cos(a) * l
        c.strokeStyle = '#51452e'
        c.lineWidth = i * 1.65
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(X, Y)
        c.stroke()
        if (i > 1) {
          for (let b = -1; b < 2; b++)
            branch(X, Y, a + b * 0.63 + rnd() * 0.61 - 0.3, l * (0.61 + rnd() * 0.19), i - 1)
        } else
          for (let j = 0; j < 55; j++) {
            const d = rnd() ** 0.68 * 29,
              r = rnd() * 6.28
            c.fillStyle = 'hsl(' + (69 + rnd() * 24) + ' 29% ' + (24 + rnd() * 24 - 8 * Math.sin(r)) + '%)'
            c.beginPath()
            c.ellipse(X + d * Math.cos(r), Y + d * Math.sin(r), 1 + rnd() * 3, 1 + rnd() * 6, r, 0, 7)
            c.fill()
          }
      }
      branch(256, 512, 0, 123, 6)
    })
  if (kind === 'window')
    return texture(256, 256, (c) => {
      const g = c.createLinearGradient(0, 0, 10, 256)
      g.addColorStop(0, '#554d42')
      g.addColorStop(0.18, '#9b998b')
      g.addColorStop(0.59, '#efece0')
      g.addColorStop(1, '#625e55')
      c.fillStyle = g
      c.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 20; i++) {
        c.fillStyle = '#26261d29'
        c.fillRect(rnd() * 256, 220 - rnd() * 79, 12 + rnd() * 47, 150)
      }
      for (let i = 0; i < 100; i++) {
        c.fillStyle = i % 2 ? '#f8efda11' : '#30271918'
        c.fillRect(rnd() * 85, 0, rnd() * 7, 256)
      }
    })
  if (!['linen', 'oak', 'stone'].includes(kind)) return null
  return texture(256, 256, (c) => {
    c.fillStyle = '#faf9f6'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 5300; i++) {
      c.globalAlpha = rnd() * (kind === 'linen' ? 0.27 : 0.13)
      c.fillStyle = i % 4 ? '#756555' : '#fff'
      c.fillRect(
        rnd() * 256,
        rnd() * 256,
        kind === 'oak' ? rnd() * 65 : kind === 'stone' ? rnd() * 4 : 1,
        1,
      )
    }
  })
}
export class World {
  group = new T.Group()
  random = rng(641)
  private batches = new Map<string, Batch>()
  constructor(public night: boolean) {}
  add(shape: Shape, finish: Finish, color: string, p: Pos, d: Pos, rot: Pos = [0, 0, 0]) {
    const k = shape + finish
    let b = this.batches.get(k)
    if (!b) {
      b = { shape, finish, matrices: [], colors: [] }
      this.batches.set(k, b)
    }
    b.matrices.push(
      new T.Matrix4().compose(
        new T.Vector3(...p),
        new T.Quaternion().setFromEuler(new T.Euler(...rot)),
        new T.Vector3(...d),
      ),
    )
    b.colors.push(new T.Color(color))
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
  shade(x: number, z: number, w: number, d: number, y = 0.018) {
    this.add('plane', 'shadow', '#ffffff', [x, y, z], [w, d, 1], [-Math.PI / 2, 0, 0])
  }
  shrub(x: number, y: number, z: number, size: number, n = 27) {
    const r = this.random
    for (let i = 0; i < n; i++) {
      const a = i * 2.399,
        l = size * (0.42 + 0.74 * r()),
        b = r() * 0.94 + 0.32
      this.add(
        'leaf',
        'leaf',
        ['#546038', '#838952', '#48582d', '#a4a968', '#77894a'][i % 5],
        [x + Math.sin(a) * l * 0.28, y + l * 0.38, z + Math.cos(a) * l * 0.28],
        [l * 0.21, l * 0.86, l * 0.096],
        [Math.cos(a) * b, a, -Math.sin(a) * b],
      )
    }
  }
  tree(x: number, y: number, z: number, l: number) {
    for (let i = 0; i < 3; i++)
      this.add(
        'plane',
        'tree',
        ['#ffffff', '#a9b188', '#edeece'][i],
        [x, y + l * 0.5, z],
        [l, l, 1],
        [0, 1.047 * i + 0.17, 0],
      )
  }
  finish() {
    const geometries = new Map<Shape, T.BufferGeometry>(),
      mats = new Map<Finish, T.Material>()
    for (const { shape, finish, matrices, colors } of this.batches.values()) {
      const geo =
        geometries.get(shape) ??
        (shape === 'cube'
          ? new T.BoxGeometry()
          : shape === 'round'
            ? new RoundedBoxGeometry(1, 1, 1, 3, 0.145)
            : shape === 'plane'
              ? new T.PlaneGeometry()
              : shape === 'pot'
                ? new T.CylinderGeometry(0.5, 0.48, 1, 24)
                : shape === 'leaf'
                  ? new T.OctahedronGeometry(0.5, 0)
                  : new T.SphereGeometry(0.5, 16, 12))
      geometries.set(shape, geo)
      let mat = mats.get(finish)
      if (!mat) {
        const map = textureFor(finish)
        if (finish === 'pool')
          mat = new T.MeshBasicMaterial({
            map,
            transparent: true,
            blending: T.AdditiveBlending,
            depthWrite: false,
          })
        else if (finish === 'light' || finish === 'shadow' || finish === 'window')
          mat = new T.MeshBasicMaterial({
            map,
            transparent: finish === 'shadow',
            depthWrite: finish !== 'shadow',
          })
        else if (finish === 'metal') mat = new T.MeshStandardMaterial({ roughness: 0.5, metalness: 0.28 })
        else
          mat = new T.MeshLambertMaterial({
            map,
            side: finish === 'tree' ? T.DoubleSide : T.FrontSide,
            alphaTest: finish === 'tree' ? 0.48 : 0,
            transparent: finish === 'clear',
            opacity: finish === 'clear' ? 0.16 : 1,
            depthWrite: finish !== 'clear',
          })
        mats.set(finish, mat)
      }
      const mesh = new T.InstancedMesh(geo, mat, matrices.length)
      mesh.castShadow = !['light', 'clear', 'shadow', 'pool'].includes(finish)
      mesh.receiveShadow = true
      matrices.forEach((m, i) => {
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, colors[i])
      })
      this.group.add(mesh)
    }
    this.batches.clear()
    return this.group
  }
}
export function disposeModel(root: T.Group) {
  const unique = new Set<{ dispose: () => void }>()
  root.traverse((n) => {
    if (n instanceof T.Mesh) {
      unique.add(n.geometry)
      for (const mat of Array.isArray(n.material) ? n.material : [n.material]) unique.add(mat)
      if (n.material.map instanceof T.Texture) unique.add(n.material.map)
      if (n instanceof T.InstancedMesh) unique.add(n)
    }
  })
  unique.forEach((n) => n.dispose())
}
export function sky(night: boolean, interior: boolean) {
  return texture(1024, 768, (c) => {
    const r = rng(362),
      g = c.createLinearGradient(0, 0, 0, 768)
    g.addColorStop(0, night ? '#112442' : '#8aafc7')
    g.addColorStop(0.56, night ? '#425779' : '#eaece6')
    g.addColorStop(1, night ? '#df9a69' : '#fde5bd')
    c.fillStyle = g
    c.fillRect(0, 0, 1024, 768)
    if (!night)
      for (let i = 0; i < 130; i++) {
        c.fillStyle = '#fff9e80a'
        c.beginPath()
        c.ellipse(r() * 1024, 80 + r() * 480, 40 + r() * 170, r() * 12, -0.08, 0, 7)
        c.fill()
      }
    if (interior) {
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 33; j++) {
          const x = r() * 1024,
            y = 410 + i * 55 - r() * 117,
            w = 12 + r() * 68
          c.fillStyle = (
            night
              ? ['#515c73', '#364760', '#313d55', '#202e43']
              : ['#d3d8d4', '#b4c3c5', '#94a4a3', '#808c8c']
          )[i]
          c.fillRect(x, y, w, 768 - y)
          c.fillStyle = night ? '#1b2e4170' : '#fcebd46b'
          c.fillRect(x, y, w * 0.32, 768 - y)
          for (let k = y + 4; k < 762; k += 8)
            for (let p = x + 4; p < x + w - 3; p += 6) {
              c.fillStyle = night && r() < 0.36 ? '#ffce89' : '#2a40522e'
              c.fillRect(p, k, 3, 4)
            }
        }
    }
  })
}
