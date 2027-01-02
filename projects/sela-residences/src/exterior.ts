import { World } from './world'
import { balcony, homes, podium, rise, south, type Pose, type Home } from './homes'
export const street: Pose = { eye: [-37, 9, 59], aim: [0, 19, 0], fov: 46 }
export function exteriorPose(u?: Home, enter = false): Pose {
  if (!u) return street
  const cx = u.x + u.width / 2,
    y = u.level + 1.5
  return enter
    ? { eye: [cx - 3, y + 0.5, 20], aim: [cx, y, 9], fov: 43 }
    : { eye: [cx * 0.22 - 27, u.level * 0.8 + 4, 54], aim: [cx * 0.1, 21.5 + u.level * 0.1, 4], fov: 40 }
}
export const bronze = '#8c643e',
  metal = '#433a2b',
  stone = '#efdfbe'
export function screen(w: World, x: number, y: number, z: number, width: number) {
  const b = w.box.bind(w)
  b(x, y + 0.57, z, width, 1.04, 0.025, '#9cb0a8', 'clear')
  b(x, y + 1.1, z, width, 0.055, 0.062, metal, 'metal')
  b(x, y + 0.07, z, width, 0.065, 0.07, metal)
  for (let i = -width / 2; i < width / 2; i += 1.22) b(x + i, y + 0.57, z, 0.038, 1.08, 0.04, metal)
}
export function buildExterior(night: boolean, facadeOnly = false) {
  const w = new World(night),
    b = w.box.bind(w),
    r = w.random
  const glass = () => {
    const n = r(),
      m = r()
    return night
      ? n < 0.55
        ? ['#ffd18a', '#ffad5d', '#ffe2b2'][Math.floor(m * 3)]
        : '#374255'
      : ['#83969a', '#72817e', '#656b65', '#959a90', '#b6b3a3'][Math.floor(m * 5)]
  }
  function bay(x: number, y: number, z: number, W: number, axis = false) {
    const panels = Math.ceil(W / 1.42)
    for (let j = 0; j < panels; j++) {
      const dx = (W / panels) * (j + 0.5) - W / 2
      const c = glass()
      if (axis) {
        b(x, y + 1.51, z + dx, 0.09, 2.98, W / panels, c, 'window')
        b(x - 0.065, y + 1.51, z + dx - W / panels / 2, 0.09, 3, 0.064, metal)
      } else {
        b(x + dx, y + 1.51, z, W / panels, 2.98, 0.095, c, 'window')
        b(x + dx - W / panels / 2, y + 1.51, z + 0.065, 0.064, 3, 0.085, metal)
        if (r() > 0.52) b(x + dx, y + 2.69, z + 0.065, W / panels, 0.034, 0.048, metal)
      }
    }
  }
  const roof = podium + 10 * rise,
    front = south + balcony
  for (let i = 0; i < 10; i++) {
    const y = podium + i * rise
    const selected = homes.find((h) => h.level === y)
    const cuts = [-12, ...(selected ? [selected.x, selected.x + selected.width] : []), 12].filter(
      (v, j, a) => !j || a[j - 1] !== v,
    )
    b(0, y + 1.51, 0, 23.85, 3.21, 15.85, '#665548')
    for (let j = 1; j < cuts.length; j++) bay((cuts[j] + cuts[j - 1]) / 2, y, 8, cuts[j] - cuts[j - 1])
    bay(-12, y, 0, 16, true)
    b(0, y - 0.16, 0.2, 24.55, 0.32, 17.2, stone, 'stone')
    b(0, y - 0.16, 9, 24.55, 0.32, 2.45, stone, 'stone')
    b(0, y - 0.304, 9.08, 24.02, 0.045, 2, '#91633e', 'oak')
    b(0, y - 0.34, 9, 24.52, 0.029, 2.31, '#644d34')
    b(-12.52, y - 0.16, 2.22, 1.31, 0.32, 16, stone, 'stone')
    b(-12.52, y - 0.32, 2.22, 1.31, 0.065, 15.8, '#8b6241', 'oak')
    for (let j = 0; j < 6; j++) {
      const x = j * 4 - 10
      w.cylinder(x, y + 2.99, 9, 0.19, 0.048, night ? '#ffdaa0' : '#5c492f', night ? 'light' : 'metal')
      if (night) b(x, y + 2.9, 8.13, 3.8, 0.045, 0.04, '#fac581', 'light')
    }
    screen(w, 0, y, front, 24)
    for (const x of [-13, 12.08]) {
      const len = x < 0 ? 15.7 : 2
      b(x, y + 0.55, 10 - len / 2, 0.025, 1.05, len, '#92a398', 'clear')
      b(x, y + 1.1, 10 - len / 2, 0.06, 0.05, len, metal)
      for (let j = 0; j < len; j += 1.24) b(x, y + 0.55, 10 - j, 0.046, 1.1, 0.046, metal)
    }
    for (let k = 0; k < 3; k++) {
      const x = [-10.2 + (i % 3) * 0.77, -1.1 - (i % 2) * 0.57, 9.25 - (i % 3) * 1.37][k],
        len = [3.7, 2.65, 4.3][k]
      b(x, y + 0.29, 9.88, len, 0.58, 0.69, k === 1 ? '#907450' : '#e3d0ab', 'stone')
      for (let j = 0; j < len * 2.8; j++)
        w.shrub(x - len / 2 + 0.19 + j * 0.338, y + 0.54, 9.94, 0.37 + r() * 0.47, 13)
    }
    for (const z of [5.5 - (i % 2) * 1.6, -4]) {
      b(-12.81, y + 0.25, z, 0.7, 0.55, 3.25, stone, 'stone')
      for (let j = 0; j < 9; j++) w.shrub(-12.84, y + 0.5, z - 1.3 + j * 0.34, 0.43 + r() * 0.47, 11)
    }
    for (const x of [-11.26, 4.4, 10.98]) {
      w.cylinder(x, y + 0.31, 8.82, 0.59, 0.62, '#a39175', 'stone')
      w.shrub(x, y + 0.55, 8.82, 1.16, 26)
    }
  }
  for (const x of [-5.55, 0.24, 5.76, 12.07]) {
    b(x, podium + 16.75, 9.02, x === 0.24 ? 1.15 : 0.34, 33.56, 2.53, stone, 'stone')
    for (let k = 0; k < 3; k++)
      b(x - 0.31 - 0.18 * k, podium + 16.75, 10.17, 0.071, 33.65, 0.45, bronze, 'metal')
  }
  for (const z of [-7.6, -5.5, -0.23, 4.3]) {
    b(-12.45, podium + 16.75, z, 1.6, 33.54, 0.41, stone, 'stone')
    for (let k = 0; k < 4; k++)
      b(-13.11, podium + 16.75, z + 0.34 + 0.17 * k, 0.43, 33.63, 0.075, bronze, 'metal')
  }
  b(0, roof - 0.02, 0.89, 24.94, 0.51, 18.99, stone, 'stone')
  b(-12.36, roof - 0.02, 2.12, 1.9, 0.51, 16.54, stone, 'stone')
  b(0, roof + 0.31, 0.64, 24.41, 0.18, 18.73, '#c6aa83', 'stone')
  // Recessed lobby and planted terrace plinth
  if (facadeOnly) return w.finish()
  b(0, -0.16, 0, 340, 0.3, 320, '#686865')
  b(0, 0.07, 0, 52, 0.25, 37, '#c5bca8', 'stone')
  b(0, 0.22, 0, 37, 0.2, 27, '#dccdb2', 'stone')
  b(0, 2.46, 0, 30, 4.31, 19, '#564a3c')
  for (let j = -10; j <= 10; j++) {
    b(j * 1.45, 2.42, 9.58, 1.4, 4.27, 0.1, night ? '#e8b779' : '#706f62', 'window')
    b(-15.01, 2.42, j * 0.92, 0.1, 4.22, 0.87, night ? '#c69b61' : '#535f5c', 'window')
  }
  for (let i = -2; i <= 2; i++) {
    b(i * 6.96, 2.4, 12, 0.68, 4.4, 0.79, stone, 'stone')
    b(-15.97, 2.4, i * 5.46, 0.74, 4.4, 0.65, stone, 'stone')
  }
  b(-3.55, 3.47, 12.42, 6.75, 0.26, 5.34, '#89613d', 'metal')
  b(0.02, 4.56, 0, 34, 0.77, 26, stone, 'stone')
  b(0, 4.09, 0, 33.97, 0.16, 25.96, bronze, 'metal')
  for (let j = -16; j <= 16; j++) {
    const h = 5.1
    b(j, h, 12.66, 1, 0.65, 0.9, '#dcc8a7', 'stone')
    w.shrub(j, h + 0.23, 12.63, 1.52, 26)
    if (j % 5 === 0) w.tree(j, h, 11.54, 3.2 + r() * 2.64)
  }
  for (let j = -12; j <= 12; j++) {
    w.shrub(-16.49, 5, j, 1.53)
    if (j % 4 === 0) w.tree(-15.45, 5, j, 4.67)
  }
  for (let j = -7; j <= 7; j++) {
    b(j * 5, 0.023, 22, 2, 0.036, 0.13, '#efe6c7')
    b(-29, 0.01, j * 5, 0.13, 0.033, 2, '#efe6c7')
    b(j * 3.4, 0.21, 16, 0.03, 0.014, 4.89, '#a29684')
  }
  for (const x of [-22, -14, 12, 22]) {
    const z = x === -12 ? 14.2 : 15.7
    b(x, 0.53, z, 4.8, 0.7, 1.6, stone, 'stone')
    for (let j = 0; j < 10; j++) w.shrub(x - 2.3 + j * 0.49, 0.79, z, 0.9)
    w.tree(x, 0.76, z, 6.4 + r() * 2.6)
  }
  for (let j = -16; j < 17; j += 2) {
    w.tree(-21, 0.2, j * 1.45, 4 + r() * 4)
    w.tree(j * 4, 0, -20, 8 + r() * 9)
    w.tree(24, 0, j * 2, 8 + r() * 9)
    const y = 5 + r() * 8
    b(j * 6, y, -44, 5.97, y * 2, 10, '#c5c0b5', 'stone')
    for (let k = 1; k < y * 2; k += 3)
      b(j * 6, k, -38.9, 5.9, 1.16, 0.2, r() < 0.2 && night ? '#f7bf7e' : '#89999c', 'window')
  }
  for (const [x, z] of [
    [-7, 16],
    [-7.85, 16.3],
    [2, 13],
    [9, 17.4],
  ]) {
    w.cylinder(x, 1.25, z, 0.42, 0.75, x === 2 ? '#ccb697' : '#514537')
    w.add('ball', 'plain', '#8f7153', [x, 1.78, z], [0.24, 0.31, 0.28])
    for (const dir of [-1, 1])
      w.add('pot', 'plain', '#3c382f', [x + dir * 0.108, 0.58, z], [0.136, 0.8, 0.14], [0.19 * dir, 0, 0])
  }
  return w.finish()
}
