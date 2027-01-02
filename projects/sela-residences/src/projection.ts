import type { Home, Room, Pos } from './homes'
export type Angle = { turn: number; tilt: number; flat: number }
export const neutral: Angle = { turn: 0, tilt: 0, flat: 0 }
// Eye and projected room positions share a camera, including in the WebGL fallback.
export function project(u: Home, angle: Angle = neutral) {
  const yaw = (-0.34 + angle.turn) * (1 - angle.flat)
  const elevation = 0.806 + (Math.PI / 2 - 0.806 - 0.00001) * angle.flat
  const sy = Math.sin(yaw),
    cy = Math.cos(yaw),
    se = Math.sin(elevation),
    ce = Math.cos(elevation)
  const size = Math.max(u.width, u.depth + 2)
  const focus: Pos = [u.width * 0.5, 0.62, (u.depth + 2) * 0.5]
  const distance = size * (2.85 + angle.flat * 4)
  const raw = (x: number, y: number, z: number) => {
    const a = x - focus[0],
      b = y - focus[1],
      c = z - focus[2]
    const along = sy * a + cy * c
    const scale = distance / (distance - along * ce - b * se)
    return [(a * cy - c * sy) * scale, (along * se - b * ce) * scale]
  }
  const corners = [0, u.width].flatMap((x) =>
    [0, u.depth + 2].flatMap((z) => [-0.26, 1.56].map((y) => raw(x, y, z))),
  )
  const span = Math.max(...corners.flatMap(([x, y]) => [Math.abs(x) * 2, Math.abs(y) * 2])) * 1.045
  const point = (x: number, z: number) => raw(x, 0.3, z).map((k) => 50 + (k * 100) / span)
  const eye: Pos = [focus[0] + distance * sy * ce, focus[1] + distance * se, focus[2] + distance * cy * ce]
  function region(r: Room) {
    const { x, z, w, d } = r
    const poly = [point(x, z), point(x + w, z), point(x + w, z + d), point(x, z + d)]
    const mid = point(x + w / 2, z + d / 2)
    const radius = (i: number) => Math.max(...poly.map((v) => Math.abs(v[i] - mid[i])))
    const rx = radius(0),
      ry = radius(1)
    return {
      style: { left: mid[0] + '%', top: mid[1] + '%', width: 2 * rx + '%', height: 2 * ry + '%' },
      polygon: poly.map(([a, b]) => a + ',' + b).join(' '),
    }
  }
  return { yaw, elevation, focus, distance, span, eye, region }
}
