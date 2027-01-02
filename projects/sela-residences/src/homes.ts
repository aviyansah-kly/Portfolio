// Metres. +X east, +Z south. Floor plate origins are at the north-west corner.
export type Pos = [number, number, number]
export type Pose = { eye: Pos; aim: Pos; fov: number }
export type Room = { id: string; name: string; x: number; z: number; w: number; d: number }
export type Segment = {
  x: number
  z: number
  endX: number
  endZ: number
  kind: 'wall' | 'door' | 'glass' | 'slider' | 'rail'
}
type Layout = {
  code: string
  x: number
  width: number
  depth: number
  livingWidth: number
  west: boolean
  rooms: Room[]
  walls: Segment[]
  cameras: Record<'Living room' | 'Balcony' | 'Bedroom', Pose>
}
export type Viewpoint = keyof Layout['cameras']
export const room = (id: string, name: string, x: number, z: number, w: number, d: number): Room => ({
  id,
  name,
  x,
  z,
  w,
  d,
})
const line = (
  x: number,
  z: number,
  endX: number,
  endZ: number,
  kind: Segment['kind'] = 'wall',
): Segment => ({ x, z, endX, endZ, kind })
const H = (z: number, x: number, x2: number, k?: Segment['kind']) => line(x, z, x2, z, k)
const V = (x: number, z: number, z2: number, k?: Segment['kind']) => line(x, z, x, z2, k)
export const podium = 5,
  rise = 3.35,
  south = 8,
  balcony = 2
function home(spec: Layout) {
  const { width: w, depth: d, livingWidth: l, rooms, code, west } = spec
  const hall = rooms.find((r) => r.id === 'entry')!
  const entry = hall.x + (hall.w - 0.96) / 2
  const floor = code.slice(0, 2)
  const walls: Segment[] = [
    H(0, 0, entry),
    H(0, entry, entry + 0.96, 'door'),
    H(0, entry + 0.96, l),
    H(0, l, spec.code === '10A' ? 8.73 : l + 0.54),
    H(0, spec.code === '10A' ? 8.73 : l + 0.54, w - 0.48, 'glass'),
    H(0, w - 0.48, w),
    V(w, 0, d),
    V(0, 0, d, west ? 'glass' : 'wall'),
    H(d, 0, l * 0.43, 'glass'),
    H(d, l * 0.43, l * 0.43 + 1.45, 'slider'),
    H(d, l * 0.43 + 1.45, l, 'glass'),
    H(d, l, w, 'glass'),
    H(d + balcony, 0, w, 'rail'),
    V(0, d, d + balcony, 'rail'),
    V(w, d, d + balcony, 'rail'),
    ...spec.walls,
  ]
  const all = [...rooms, room('terrace', 'Balcony', 0, d, w, balcony)]
  const beds = rooms.filter((r) => r.id.startsWith('bed')).length
  const area = all.reduce((a, r) => a + r.w * r.d, 0)
  if (Math.abs(area - w * (d + balcony)) > 0.001) throw Error('Check room dimensions')
  return {
    ...spec,
    rooms: all,
    walls,
    beds,
    area: +area.toFixed(1),
    floor,
    level: podium + (+floor - 1) * rise,
    orientation: west ? 'Southwest' : 'South',
    corner: beds === 3,
  }
}
export type Home = ReturnType<typeof home>
export const seven = home({
  code: '07A',
  x: -12,
  width: 10,
  depth: 8,
  livingWidth: 6.5,
  west: true,
  rooms: [
    room('living', 'Living room', 0, 3.3, 6.5, 4.7),
    room('kitchen', 'Kitchen', 0, 0, 3.55, 3.3),
    room('bath', 'Bath', 3.55, 0, 1.7, 3.3),
    room('entry', 'Entry', 5.25, 0, 1.25, 3.3),
    room('bed2', 'Bedroom 2', 6.5, 0, 3.5, 3.95),
    room('bed1', 'Bedroom 1', 6.5, 3.95, 3.5, 4.05),
  ],
  walls: [
    V(3.55, 0, 3.3),
    V(5.25, 0, 1.92),
    V(5.25, 1.92, 2.8, 'door'),
    V(5.25, 2.8, 3.3),
    H(3.3, 3.55, 5.25),
    V(6.5, 0, 2.63),
    V(6.5, 2.63, 3.54, 'door'),
    V(6.5, 3.54, 4.26),
    V(6.5, 4.26, 5.17, 'door'),
    V(6.5, 5.17, 8),
    H(3.95, 6.5, 10),
  ],
  cameras: {
    'Living room': { eye: [5.85, 1.5, 3.51], aim: [2.25, 1.22, 6.7], fov: 61 },
    Balcony: { eye: [5.86, 1.54, 8.42], aim: [1.94, 1.18, 9.48], fov: 65 },
    Bedroom: { eye: [6.93, 1.48, 4.49], aim: [9, 1.16, 6.75], fov: 70 },
  },
})
export const four = home({
  code: '04B',
  x: 1.26,
  width: 8.4,
  depth: 7.5,
  livingWidth: 4.5,
  west: false,
  rooms: [
    room('living', 'Living room', 0, 3, 4.5, 4.5),
    room('kitchen', 'Kitchen', 0, 0, 3.1, 3),
    room('entry', 'Entry', 3.1, 0, 1.4, 3),
    room('bath', 'Bath', 4.5, 0, 3.9, 2.84),
    room('bed1', 'Bedroom', 4.5, 2.84, 3.9, 4.66),
  ],
  walls: [
    V(4.5, 0, 1.3),
    V(4.5, 1.3, 2.22, 'door'),
    V(4.5, 2.22, 3.2),
    V(4.5, 3.2, 4.14, 'door'),
    V(4.5, 4.14, 7.5),
    H(2.84, 4.5, 8.4),
  ],
  cameras: {
    'Living room': { eye: [3.93, 1.49, 3.11], aim: [1.8, 1.18, 6.2], fov: 66 },
    Balcony: { eye: [4.02, 1.52, 7.81], aim: [0.66, 1.11, 9.15], fov: 69 },
    Bedroom: { eye: [4.91, 1.48, 3.48], aim: [7.39, 1.15, 5.68], fov: 62 },
  },
})
export const ten = home({
  code: '10A',
  x: -12,
  width: 12,
  depth: 10,
  livingWidth: 6.5,
  west: true,
  rooms: [
    room('living', 'Living room', 0, 4, 6.5, 6),
    room('bed3', 'Bedroom 3', 0, 0, 3.1, 4),
    room('kitchen', 'Kitchen', 3.1, 0, 2.3, 4),
    room('entry', 'Entry', 5.4, 0, 1.1, 4),
    room('bath', 'Bath', 6.5, 0, 1.82, 4),
    room('bed2', 'Bedroom 2', 8.32, 0, 3.68, 4),
    room('hall', 'Hall', 6.5, 4, 5.5, 1.25),
    room('bed1', 'Bedroom 1', 6.5, 5.25, 5.5, 4.75),
  ],
  walls: [
    V(3.1, 0, 4),
    H(4, 0, 0.48),
    H(4, 0.48, 1.4, 'door'),
    H(4, 1.4, 3.1),
    V(6.5, 0, 1.9),
    V(6.5, 1.9, 2.82, 'door'),
    V(6.5, 2.82, 4),
    H(4, 6.5, 8.73),
    H(4, 8.73, 9.67, 'door'),
    H(4, 9.67, 12),
    V(8.32, 0, 4),
    H(5.25, 6.5, 7.33),
    H(5.25, 7.33, 8.29, 'door'),
    H(5.25, 8.29, 12),
    V(6.5, 5.25, 10),
  ],
  cameras: {
    'Living room': { eye: [5.83, 1.5, 4.78], aim: [1.68, 1.13, 8.17], fov: 56 },
    Balcony: { eye: [5.76, 1.55, 10.39], aim: [1.5, 1.22, 11.78], fov: 65 },
    Bedroom: { eye: [7.27, 1.47, 5.78], aim: [10.66, 1.04, 8.47], fov: 58 },
  },
})
export const homes = [four, seven, ten]
// Normalised north-up projection, shared by GPU, HTML targets and transparent fallback.
export const cutExtent = (u: Home) => Math.max(u.width, u.depth + balcony) * 1.07
export function cutFrame(u: Home) {
  const aim: Pos = [u.width / 2, 0, (u.depth + balcony) / 2]
  const spanX = cutExtent(u)
  const eye: Pos = [aim[0], 36, aim[2] + 0.0001]
  return { eye, aim, spanX, spanY: spanX }
}
export function region(u: Home, r: Room) {
  const px = 100 / cutExtent(u)
  return {
    left: 50 + (r.x - u.width / 2) * px + '%',
    top: 50 + (r.z - (u.depth + balcony) / 2) * px + '%',
    width: r.w * px + '%',
    height: r.d * px + '%',
  }
}
export const area = (r: Room) => +(r.w * r.d).toFixed(1)
