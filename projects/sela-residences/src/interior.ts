import { Studio } from './studio'
import type { Home } from './homes'

const oak = '#96663f',
  walnut = '#543526',
  milk = '#f9eee0',
  olive = '#66663e',
  brass = '#a77f45',
  dark = '#382a22'
export function buildInterior(u: Home, cut: boolean) {
  const w = new Studio(),
    b = w.box.bind(w),
    c = w.cylinder.bind(w),
    a = w.add.bind(w),
    r = w.random
  const D = u.depth,
    W = u.width,
    L = u.livingWidth,
    H = cut ? 1.3 : 3.01
  const glow = '#fff1d6'
  function vase(x: number, y: number, z: number, size: number) {
    if (size > 1) {
      const h = size * 0.29,
        d = size * 0.24
      a('flute', 'stone', '#b7a386', [x, y + h * 0.5, z], [d, h, d])
      c(x, y + h - 0.022, z, d * 0.96, 0.02, '#402b1b')
      for (let i = 0; i < 13; i++) {
        const len = (0.22 + r() * 0.44) * size,
          theta = i * 2.4,
          sin = Math.sin(theta),
          cos = Math.cos(theta)
        const tip: [number, number, number] = [
          x + sin * 0.27 * len,
          y + h + len * 0.68,
          z + cos * 0.27 * len,
        ]
        w.rod([x, y + h - 0.035, z], tip, 0.016, '#38532b')
        a(
          'blade',
          'leaf',
          ['#6d8a3f', '#294528', '#4f692f', '#577741'][i % 4],
          tip,
          [len * 0.3, len * 0.76, len * 0.52],
          [cos * 0.3, theta, -sin * 0.3],
        )
      }
    } else {
      a('vessel', 'ceramic', '#c0ab89', [x, y + size * 0.235, z], [size * 0.37, size * 0.47, size * 0.37])
      for (let j = 0; j < 5; j++) {
        const tx = x + size * (r() - 0.5) * 0.89,
          tz = z + size * (r() - 0.5) * 0.76,
          ty = y + size * (0.99 + r() * 0.54)
        w.rod([x, y + 0.35 * size, z], [tx, ty, tz], 0.005, '#584834')
        for (let t = 0.22; t < 1; t += 0.13)
          a(
            'blade',
            'leaf',
            t > 0.58 ? '#868852' : '#4a5e34',
            [x + (tx - x) * t, y + 0.35 * size + (ty - y - 0.35 * size) * t, z + (tz - z) * t],
            [0.042, 0.104, 0.123],
            [t * 2, j + t * 22, t],
          )
      }
    }
  }
  function lamp(x: number, y: number, z: number, h: number) {
    const stand = h > 1
    c(x, y + 0.019, z, stand ? 0.34 : 0.22, 0.035, walnut)
    if (!stand) a('vessel', 'ceramic', '#9d764d', [x, y + 0.135, z], [0.205, 0.263, 0.205])
    c(x, y + h / 2, z, 0.024, h, brass, 'metal')
    const d = stand ? 0.46 : 0.32,
      height = d * 0.76
    a('shade', 'light', glow, [x, y + h, z], [d, height, d])
    for (const f of [-1, 1])
      a(
        'ring',
        'metal',
        brass,
        [x, y + h + height * 0.5 * f, z],
        [d * (f === 1 ? 0.65 : 1), d * (f === 1 ? 0.65 : 1), 0.65],
        [-Math.PI / 2, 0, 0],
      )
    w.lights.push([x, y + h - 0.02, z, stand ? 1.68 : 0.76, 0.145])
  }
  function seat(x: number, z: number, turn: number, scale = 1) {
    const co = Math.cos(turn),
      si = Math.sin(turn)
    const v = (dx: number, y: number, dz: number): [number, number, number] => [
      x + scale * (co * dx + si * dz),
      y,
      z + scale * (-si * dx + co * dz),
    ]
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        w.rod(v(i * 0.193, 0.015, j * 0.19), v(i * 0.144, 0.411, j * 0.155), 0.041, walnut)
    c(x, 0.394, z, 0.48 * scale, 0.056, walnut, 'oak')
    a('rim', 'linen', '#9b945d', [x, 0.448, z], [0.49 * scale, 0.085, 0.49 * scale])
    for (const i of [-1, 1]) w.rod(v(i * 0.205, 0.392, 0.101), v(i * 0.214, 0.837, 0.145), 0.034, walnut)
    a('seat', 'oak', walnut, v(0, 0.766, 0.006), [0.54 * scale, 0.186, 0.52 * scale], [0, turn, 0])
    a('seat', 'linen', '#a49171', v(0, 0.762, -0.012), [0.504 * scale, 0.142, 0.466 * scale], [0, turn, 0])
  }
  b(W / 2, -0.14, (D + 2) / 2, W, 0.25, D + 2, '#c7aa83', 'stone')
  // Stagger the boards. The seams are in the material, so the light map is continuous.
  b(W * 0.5, -0.009, D * 0.5, W, 0.025, D, '#d2ad82', 'oak')
  b(W * 0.5, -0.012, D + 1, W, 0.028, 2, '#97643b', 'oak')
  for (const s of u.walls) {
    const { x, z, endX: ex, endZ: ez, kind } = s,
      X = (x + ex) / 2,
      Z = (z + ez) / 2,
      len = Math.hypot(ex - x, ez - z),
      along = x !== ex
    function strip(
      y: number,
      height: number,
      t: number,
      col: string,
      mat: Parameters<typeof b>[7] = 'plain',
    ) {
      b(X, y, Z, along ? len : t, height, along ? t : len, col, mat)
    }
    if (kind === 'wall') {
      if (cut) {
        strip(H + 0.01, 0.026, 0.142, '#fff3d9', 'plain')
      }
      strip(H / 2, H, 0.13, milk, 'stone')
      strip(0.067, 0.132, 0.151, oak, 'oak')
    } else if (kind === 'door') {
      if (!cut) {
        strip(2.635, 0.75, 0.132, milk, 'stone')
        strip(1.14, 2.28, 0.06, oak, 'oak')
        for (const [px, pz] of [
          [x, z],
          [ex, ez],
        ])
          b(px, 1.135, pz, 0.115, 2.27, 0.117, walnut)
        b(X + (ex - x) * 0.33, 1, Z + (ez - z) * 0.33, 0.17, 0.045, 0.19, brass, 'metal')
      }
    } else {
      const h = kind === 'rail' ? 1.1 : H
      if (kind !== 'slider') strip(h / 2, h, 0.025, '#adbfc2', 'clear')
      strip(h - 0.04, 0.08, 0.085, dark, 'metal')
      strip(0.039, 0.065, 0.081, dark, 'metal')
      const repeats = Math.ceil(len / 1.52)
      for (let j = 0; j <= repeats; j++) {
        if (kind === 'slider' && j && j < repeats) continue
        b(x + ((ex - x) * j) / repeats, h / 2, z + ((ez - z) * j) / repeats, 0.055, h, 0.066, dark, 'metal')
      }
      if (kind === 'glass' && !cut) {
        const fold = (x: number, z: number, turn: number, size: number) => {
          a('drape', 'silk', '#efe4cf', [x, 1.525, z], [size, 2.99, 0.15], [0, turn, 0])
        }
        if (along && len > 1.68) {
          const offset = z === 0 ? 0.16 : -0.15
          fold(x + 0.34, z + offset, 0, 0.65)
          if (ex === W || z === 0) fold(ex - 0.44, z + offset, 0, 0.78)
        } else if (!along) {
          fold(0.18, ez - 0.45, 1.57, 0.81)
          fold(0.18, u.code === '10A' ? 4.45 : 2.97, 1.57, 0.75)
        }
      }
    }
  }
  if (!cut) {
    b(W / 2, 3.09, D * 0.5, W, 0.16, D, milk, 'stone')
    for (let i = 0; i < 12; i++) b(W / 2, 3.07, D + 0.086 + i * 0.167, W, 0.15, 0.161, oak, 'oak')
    for (let i = 1; i < W; i += 2)
      for (let j = 1; j < D; j += 2.5) {
        c(i, 2.996, j, 0.108, 0.018, dark, 'metal')
        c(i, 2.985, j, 0.078, 0.007, glow, 'light')
      }
    for (let i = 1; i < W; i += 2.12) {
      c(i, 2.986, D + 1, 0.122, 0.024, dark, 'metal')
      c(i, 2.971, D + 1, 0.095, 0.009, glow, 'light')
    }
    for (const x of [1.5, L - 0.55]) w.lights.push([x, 2.81, D + 1, 1.9, 0.178])
  }
  // Terrace
  b(L, H / 2, D + 1.1, 0.28, H, 2.19, '#e9d6b4', 'stone')
  for (let j = 0; j < 3; j++) b(L - 0.24 - j * 0.17, H * 0.5, D + 2, 0.075, H, 0.37, brass, 'metal')
  for (const x of [1.66, W - 1.42]) {
    b(x, 0.29, D + 1.84, 2.67, 0.58, 0.59, '#c7b698', 'stone')
    for (let j = 0; j < 13; j++) w.shrub(x - 1.15 + j * 0.19, 0.56, D + 1.84, 0.38 + r() * 0.52, 18)
  }
  // Intermittent, trailing foliage in front of the stone trough.
  for (let i = 0; i < 8; i++) {
    const x = 0.48 + i * 0.296 + 0.068 * Math.sin(32 * i)
    for (let j = 0; j < 3 + ((i * 3) % 6); j++) {
      const t = j * 0.94 + i * 7.28
      const y = 0.618 - j * 0.058
      w.rod(
        [x + 0.03 * Math.cos(t), y, D + 1.515],
        [x + 0.03 * Math.cos(t + 0.73), y - 0.058, D + 1.512],
        0.004,
        '#52602c',
      )
      a(
        'blade',
        'leaf',
        j % 2 ? '#68803b' : '#abb350',
        [x + 0.03 * Math.cos(t), y - 0.042, D + 1.494],
        [0.077, 0.147, 0.12],
        [Math.PI + 0.39, t, 1.08 * Math.sin(t)],
      )
    }
  }
  vase(0.49, 0, D + 0.53, 1.87)
  // A compact bistro set at the living-room end
  const tx = L * 0.66
  c(tx, 0.688, D + 1, 0.73, 0.045, '#d9c3a7', 'stone')
  c(tx, 0.653, D + 1, 0.59, 0.024, walnut, 'oak')
  a('flute', 'oak', walnut, [tx, 0.332, D + 1], [0.16, 0.67, 0.16])
  c(tx, 0.031, D + 1, 0.48, 0.052, walnut, 'oak')
  vase(tx + 0.1, 0.711, D + 1.1, 0.32)
  for (const dir of [-1, 1]) {
    seat(tx + dir * 0.72, D + 0.96, dir * 1.66, 1.08)
    const px = tx + dir * 0.19
    a('rim', 'ceramic', '#dfd4c3', [px, 0.719, D + 0.88], [0.156, 0.014, 0.156])
    a('cup', 'ceramic', milk, [px, 0.768, D + 0.88], [0.094, 0.088, 0.094])
    a(
      'handle',
      'ceramic',
      milk,
      [px + dir * 0.021, 0.769, D + 0.837],
      [0.058, 0.063, 0.048],
      [0, dir * 1.11, 0],
    )
    c(px, 0.801, D + 0.88, 0.082, 0.004, '#492917')
  }
  for (const room of u.rooms) {
    const { x, z, w: rw, d, id } = room
    if (id === 'terrace') {
      w.lights.push([1.6, 1.12, z + 1.32, 0.54, 0.14], [rw - 1.5, 1.12, z + 1.32, 0.44, 0.15])
    } else if (id !== 'hall') {
      w.lights.push([
        x + rw * 0.51,
        cut ? 1.92 : 2.71,
        z + d * 0.52,
        id === 'living' ? 5.5 : id.startsWith('bed') ? 3.7 : 2.3,
        0.4,
      ])
    }
  }
  const center = D - 2.25,
    rx = Math.max(2.47, L * 0.41)
  if (!u.west && !cut) {
    b(0.082, 1.7, center, 0.052, 1.1, 1.66, walnut, 'oak')
    b(0.116, 1.7, center, 0.031, 1.01, 1.55, '#ead9ba', 'linen')
    a('ball', 'plain', '#b1744d', [0.14, 1.66, center - 0.22], [0.016, 0.74, 0.74])
    b(0.159, 1.52, center + 0.23, 0.022, 0.46, 0.69, olive, 'linen')
  }
  const rugWidth = Math.min(L - 0.72, 4.34)
  b(rx, 0.026, center, rugWidth, 0.039, 3.41, '#b6a183', 'rug')
  for (const i of [-1, 1]) {
    b(rx, 0.047, center + 1.62 * i, rugWidth - 0.04, 0.004, 0.023, '#775f46', 'linen')
    b(rx, 0.047, center + 1.55 * i, rugWidth - 0.04, 0.004, 0.055, '#e1cdb2', 'linen')
  }
  a('round', 'oak', walnut, [1.089, 0.111, center], [0.908, 0.125, 2.69])
  a('round', 'linen', '#d7c5af', [1.138, 0.245, center], [1.143, 0.228, 3.114])
  a('round', 'linen', '#d9c5a5', [0.658, 0.562, center], [0.303, 0.775, 3.066])
  for (const f of [-1, 1])
    a(
      'upholstery',
      'linen',
      '#e6d9c6',
      [1.122, 0.511, center + f * 1.406],
      [1.229, 0.652, 0.34],
      [0, 0, -0.112],
    )
  for (let i = -1; i <= 1; i++) {
    const z = center + i * 0.853
    a('upholstery', 'linen', '#efe2ce', [1.245, 0.431, z], [1.009, 0.235, 0.896])
    a(
      'pillow',
      'linen',
      '#efe3cd',
      [0.923, 0.744, z],
      [0.442, 0.718, 0.897],
      [i * 0.073, -i * 0.041, 0.25 + i * 0.045],
    )
    if (i) {
      a(
        'pillow',
        'linen',
        i === 1 ? '#938268' : '#a45934',
        [1.22, 0.74, z + i * 0.089],
        [0.305, 0.556, 0.583],
        [0.18 * i, i * 0.29, 0.385],
      )
      a(
        'pillow',
        'linen',
        i === 1 ? '#b99a75' : '#71613d',
        [1.35, 0.69, z - i * 0.192],
        [0.26, 0.4, 0.478],
        [-0.19, -i * 0.29, 0.42],
      )
    }
  }
  a('throw', 'rug', '#928163', [1.183, 0.564, center + 0.692], [1, 0.97, 0.56])
  lamp(0.82, 0, center - 1.91, 1.47)
  vase(0.74, 0, D - 0.61, 1.76)
  c(rx, 0.213, center, 0.685, 0.348, walnut, 'oak')
  for (let i = 0; i < 42; i++) {
    const f = (2 * Math.PI * i) / 42
    b(rx + 0.345 * Math.sin(f), 0.228, center + 0.345 * Math.cos(f), 0.033, 0.313, 0.026, oak, 'oak', f)
  }
  c(rx, 0.392, center, 1.073, 0.031, walnut, 'oak')
  c(rx, 0.441, center, 1.16, 0.074, '#d4be9f', 'stone')
  c(rx, 0.404, center, 1.132, 0.012, brass, 'metal')
  for (let i = 0; i < 3; i++) {
    const y = 0.498 + i * 0.04,
      turn = 0.19 * i - 0.12
    const cover = [walnut, milk, olive][i]
    for (const f of [-1, 1])
      b(
        rx - 0.14,
        y + f * 0.017,
        center - 0.11,
        0.332 - i * 0.018,
        0.006,
        0.235 - i * 0.014,
        cover,
        'linen',
        turn,
      )
    b(rx - 0.14, y, center - 0.11, 0.317 - i * 0.018, 0.029, 0.225 - i * 0.014, '#ebdfc2', 'plain', turn)
    b(
      rx - 0.14 - Math.sin(turn) * (0.112 - i * 0.007),
      y,
      center - 0.11 - Math.cos(turn) * (0.112 - i * 0.007),
      0.33 - i * 0.018,
      0.037,
      0.009,
      cover,
      'linen',
      turn,
    )
  }
  vase(rx + 0.21, 0.477, center + 0.06, 0.49)
  if (L > 5) {
    const ax = L - 1.54,
      az = D - 1.06
    c(ax, 0.111, az, 0.54, 0.215, walnut, 'oak')
    a('rim', 'linen', olive, [ax, 0.306, az], [0.854, 0.312, 0.854])
    a('snug', 'linen', olive, [ax, 0.574, az], [0.886, 0.619, 0.886], [0, 0.79, 0])
    a('rim', 'linen', '#848054', [ax - 0.025, 0.452, az - 0.025], [0.759, 0.166, 0.759])
    a(
      'pillow',
      'linen',
      '#cfa674',
      [ax + 0.13, 0.636, az + 0.134],
      [0.204, 0.396, 0.46],
      [0.14, -0.82, -0.27],
    )
  }
  const mediaZ = D - 1.51
  if (!cut) b(L - 0.21, 1.39, mediaZ, 0.288, 2.63, 2.38, oak, 'oak')
  if (!cut) {
    for (let i = 0; i < 34; i++) b(L - 0.37, 1.35, mediaZ - 1.13 + i * 0.069, 0.045, 2.67, 0.034, walnut)
    b(L - 0.41, 1.46, mediaZ, 0.073, 1.04, 1.73, '#252722', 'metal')
  }
  b(L - 0.38, 0.34, mediaZ, 0.57, 0.39, 2.4, walnut, 'oak')
  vase(L - 0.48, 0.54, mediaZ + 0.9, 0.55)
  // Kitchen, sanitary fittings and beds follow the room extents
  for (const room of u.rooms) {
    const { x, z, w: rw, d, name, id } = room
    if (id === 'kitchen') {
      const n = Math.round(rw / 0.57)
      for (let j = 0; j < n; j++) {
        const cx = x + ((j + 0.5) * rw) / n
        b(cx, 0.452, z + 0.38, rw / n - 0.009, 0.89, 0.61, oak, 'oak')
        b(cx, 0.79, z + 0.705, 0.19, 0.02, 0.026, brass, 'metal')
        if (!cut) b(cx, 2.24, z + 0.25, rw / n - 0.009, 1, 0.37, walnut, 'oak')
      }
      b(x + rw / 2, 0.927, z + 0.39, rw - 0.08, 0.065, 0.69, '#e3d9c7', 'stone')
      b(x + 0.8, 0.962, z + 0.35, 0.64, 0.018, 0.39, dark)
      c(x + 0.79, 1.13, z + 0.14, 0.029, 0.36, brass)
      b(x + 0.79, 1.29, z + 0.23, 0.036, 0.045, 0.18, brass)
      b(x + rw - 0.76, 0.968, z + 0.36, 0.7, 0.033, 0.48, '#27251d')
      const cx = x + rw * 0.49,
        cz = z + d - 0.96
      c(cx, 0.39, cz, 0.35, 0.76, walnut, 'oak')
      c(cx, 0.78, cz, 1.12, 0.066, oak, 'oak')
      vase(cx, 0.82, cz, 0.53)
      for (let j = 0; j < 3; j++) {
        const angle = j * 2.094 + 0.51
        seat(cx + Math.cos(angle) * 0.795, cz + Math.sin(angle) * 0.795, Math.PI / 2 - angle, 0.95)
      }
      if (!cut) {
        c(cx, 2.55, cz, 0.015, 0.91, dark)
        a('ball', 'light', glow, [cx, 2.06, cz], [0.52, 0.49, 0.52])
      }
    }
    if (id.startsWith('bath')) {
      const bx = u.code === '07A' ? x + 0.38 : x + rw - 0.38
      b(x + rw * 0.5, 0.02, z + d / 2, rw - 0.12, 0.025, d - 0.12, '#d9d4c3', 'stone')
      b(x + rw * 0.5, 0.083, z + 0.56, rw - 0.22, 0.1, 0.94, milk, 'stone')
      b(x + rw * 0.33, H * 0.41, z + 1.03, rw * 0.53, H * 0.82, 0.035, '#779095', 'clear')
      b(bx, 0.47, z + d - 0.44, 0.56, 0.87, 0.69, oak, 'oak')
      c(bx, 0.954, z + d - 0.44, 0.46, 0.19, milk)
      a('round', 'plain', milk, [bx, 0.273, z + d * 0.57], [0.7, 0.47, 0.48])
    }
    if (name.startsWith('Bedroom')) {
      const cz = z + d * 0.55,
        bw = id === 'bed1' ? 1.76 : 1.37
      const cx = x + rw - 1.24
      b(cx - 0.217, 0.025, cz, 2.78, 0.039, bw + 1.13, '#a48e71', 'rug')
      b(cx, 0.139, cz, 1.886, 0.172, bw - 0.128, walnut, 'oak')
      a('round', 'linen', '#b69473', [cx, 0.321, cz], [2.158, 0.307, bw + 0.098])
      if (!cut) {
        b(x + rw - 0.11, 1.505, cz, 0.082, 2.99, Math.min(d - 0.62, bw + 1.52), walnut, 'oak')
        for (const f of [-1, 1]) {
          b(x + rw - 0.174, 1.509, cz + f * (bw / 2 + 0.183), 0.035, 2.99, 0.021, brass, 'metal')
          b(x + rw - 0.195, 1.509, cz + f * (bw / 2 + 0.226), 0.015, 2.99, 0.016, glow, 'light')
        }
      }
      for (let j = -3; j <= 3; j++)
        a(
          'round',
          'linen',
          '#ab8764',
          [x + rw - 0.244, 0.663, cz + (j * (bw + 0.28)) / 7],
          [0.183, 1.285, (bw + 0.28) / 7 - 0.006],
        )
      a('round', 'linen', '#fff8ee', [cx, 0.525, cz], [2.054, 0.296, bw])
      a('upholstery', 'linen', '#f6ecdd', [cx - 0.312, 0.622, cz], [1.608, 0.235, bw + 0.12])
      a('cloth', 'linen', '#faf2e6', [cx - 0.297, 0.755, cz], [1.535, 0.324, (bw + 0.142) / 0.836])
      a(
        'cloth',
        'linen',
        '#eee5d7',
        [cx + 0.069, 0.788, cz],
        [0.333, 0.254, (bw + 0.16) / 0.836],
        [0, 0.009, 0],
      )
      a(
        'wool',
        'rug',
        '#686649',
        [cx - 0.67, 0.816, cz],
        [0.613, 0.499, (bw + 0.235) / 0.836],
        [0, -0.017, 0],
      )
      for (const f of [-1, 1]) {
        a(
          'pillow',
          'linen',
          '#f9f0dd',
          [cx + 0.608, 0.889, cz + f * bw * 0.233],
          [0.327, 0.565, bw * 0.519],
          [f * 0.035, 0, -0.317],
        )
        a(
          'pillow',
          'linen',
          '#c3ac91',
          [cx + 0.365, 0.877, cz + f * bw * 0.212],
          [0.285, 0.467, bw * 0.463],
          [f * 0.038, 0, -0.39],
        )
        c(x + rw - 0.543, 0.294, cz + f * (bw / 2 + 0.425), 0.485, 0.57, walnut, 'oak')
        c(x + rw - 0.543, 0.579, cz + f * (bw / 2 + 0.425), 0.525, 0.041, '#d4b48e', 'stone')
        lamp(x + rw - 0.543, 0.605, cz + f * (bw / 2 + 0.425), 0.399)
      }
      a('pillow', 'linen', '#915536', [cx + 0.212, 0.837, cz], [0.204, 0.29, bw * 0.51], [0, 0, -0.218])
      if (!cut) {
        b(x + rw - 0.194, 1.975, cz, 0.065, 0.845, 1.279, brass, 'metal')
        b(x + rw - 0.235, 1.975, cz, 0.028, 0.801, 1.237, '#e9decb', 'art')
        if (rw > 4) vase(x + 0.51, 0, z + d - 0.61, 1.75)
      }
    }
  }
  return w.finish()
}
