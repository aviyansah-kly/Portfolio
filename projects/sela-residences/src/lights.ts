import * as T from 'three'
export function lighting(night: boolean, inside: boolean, cut: boolean, quality: boolean) {
  const g = new T.Group()
  const hemi = new T.HemisphereLight(
    night ? '#a6c8fb' : '#fff9ec',
    night ? '#997957' : '#dfcaae',
    night ? 1.28 : 1.98,
  )
  const sun = new T.DirectionalLight(night ? '#c3d3ff' : '#ffe5b9', night ? 1.24 : 2.34)
  const c = inside ? 5 : 0,
    y = inside ? 0 : 18
  sun.position.set(c - 28, y + 36, c + 24)
  sun.target.position.set(c, y, c)
  const s = inside ? 11 : 33
  Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 110 })
  sun.castShadow = quality
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.normalBias = inside ? 0.014 : 0.053
  sun.shadow.bias = -0.00018
  g.add(hemi, sun, sun.target)
  if (night || inside) {
    const points = inside
      ? [
          [2, 2.51, 5],
          [5, 2.2, 2],
          [8.7, 2.5, 6],
          [1.4, 2.5, 8.9],
        ]
      : [
          [-9, 8, 14],
          [-13, 21, 13],
          [6, 32, 13],
          [3, 4, 13],
        ]
    for (const p of points) {
      const a = new T.PointLight('#ffbc70', inside ? (night ? 10 : 3) : 100, inside ? 6 : 15, 1.8)
      a.position.set(p[0], p[1], p[2])
      g.add(a)
    }
  }
  if (cut) hemi.intensity += 0.68
  return g
}
