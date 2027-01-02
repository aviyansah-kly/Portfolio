import { World } from './world'
import type { Home } from './homes'

const oak = '#a77549',
  walnut = '#624126',
  milk = '#f9eee0',
  olive = '#737349',
  brass = '#a77f45',
  dark = '#473d30'
export function buildInterior(u: Home, night: boolean, cut: boolean) {
  const w = new World(night),
    b = w.box.bind(w),
    c = w.cylinder.bind(w),
    a = w.add.bind(w),
    r = w.random
  const D = u.depth,
    W = u.width,
    L = u.livingWidth,
    H = cut ? 1.37 : 3.01
  const glow = night ? '#ffda92' : '#faf0cf'
  function vase(x: number, y: number, z: number, s: number) {
    c(x, y + s * 0.17, z, s * 0.28, s * 0.34, '#bba485', 'stone')
    w.shrub(x, y + s * 0.29, z, s * 0.73, 50)
  }
  function lamp(x: number, y: number, z: number, h: number) {
    c(x, y + 0.033, z, 0.25, 0.05, walnut)
    c(x, y + h / 2, z, 0.038, h, brass, 'metal')
    c(x, y + h, z, 0.42, 0.31, glow, night ? 'light' : 'linen')
    c(x, y + h - 0.15, z, 0.43, 0.014, brass, 'metal')
  }
  b(W / 2, -0.14, (D + 2) / 2, W, 0.25, D + 2, '#c7aa83', 'stone')
  for (let i = 0; i < Math.ceil(D / 0.19); i++) {
    const pitch = D / Math.ceil(D / 0.19)
    for (let j = 0; j < 4; j++)
      b(
        ((j + 0.5) * W) / 4,
        -0.009,
        (i + 0.5) * pitch,
        W / 4 - 0.004,
        0.025,
        pitch - 0.005,
        ['#d2b490', '#d7be9f', '#dec5a6', '#cfaf86'][Math.floor(r() * 4)],
        'oak',
      )
  }
  for (let j = 0; j < 10; j++) b(W * 0.5, -0.006, D + 0.1 + 0.2 * j, W, 0.02, 0.194, '#9f7550', 'oak')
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
        w.shade(X, Z, along ? len * 1.82 : 1.26, along ? 1.26 : len * 1.82, 0.047)
        strip(H + 0.01, 0.026, 0.142, night ? '#a38b70' : '#ffefd6', 'plain')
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
      if (kind === 'glass' && !cut && along && len > 2) {
        for (let j = 0; j < 10; j++)
          c(
            x + 0.09 + j * 0.059,
            1.5,
            z + (z === 0 ? 0.15 : -0.14) + 0.042 * Math.sin(j * 3),
            0.086,
            2.97,
            j % 2 ? '#f8eddb' : '#e1d1b8',
            'linen',
          )
      }
    }
  }
  if (!cut) {
    b(W / 2, 3.09, D * 0.5, W, 0.16, D, milk, 'stone')
    for (let i = 0; i < 12; i++) b(W / 2, 3.07, D + 0.086 + i * 0.167, W, 0.15, 0.161, oak, 'oak')
    for (let i = 1; i < W; i += 2)
      for (let j = 1; j < D + 2; j += 2.5) c(i, 2.986, j, 0.117, 0.03, glow, 'light')
  }
  // Terrace
  b(L, H / 2, D + 1.1, 0.28, H, 2.19, '#e9d6b4', 'stone')
  for (let j = 0; j < 3; j++) b(L - 0.24 - j * 0.17, H * 0.5, D + 2, 0.075, H, 0.37, brass, 'metal')
  for (const x of [1.66, W - 1.42]) {
    b(x, 0.29, D + 1.84, 2.67, 0.58, 0.59, '#c7b698', 'stone')
    for (let j = 0; j < 13; j++) w.shrub(x - 1.15 + j * 0.19, 0.56, D + 1.84, 0.43 + r() * 0.38, 23)
  }
  vase(0.49, 0, D + 0.53, 1.87)
  // A compact bistro set at the living-room end
  const tx = L * 0.65
  c(tx, 0.69, D + 1, 0.73, 0.045, '#dec9a4', 'stone')
  c(tx, 0.345, D + 1, 0.12, 0.69, walnut)
  vase(tx, 0.714, D + 1, 0.36)
  for (const dir of [-1, 1]) {
    const x = tx + dir * 0.71
    c(x, 0.43, D + 1, 0.52, 0.1, olive, 'linen')
    c(x, 0.22, D + 1, 0.24, 0.44, walnut)
    b(x + dir * 0.24, 0.65, D + 1, 0.059, 0.54, 0.51, walnut, 'oak')
  }
  const center = D - 2.25,
    rx = Math.max(2.47, L * 0.41)
  if (!u.west && !cut) {
    b(0.082, 1.7, center, 0.052, 1.1, 1.66, walnut, 'oak')
    b(0.116, 1.7, center, 0.031, 1.01, 1.55, '#ead9ba', 'linen')
    a('ball', 'plain', '#b1744d', [0.14, 1.66, center - 0.22], [0.016, 0.74, 0.74])
    b(0.159, 1.52, center + 0.23, 0.022, 0.46, 0.69, olive, 'linen')
  }
  b(rx, 0.025, center, Math.min(L - 0.93, 3.9), 0.031, 3.26, '#bfa885', 'linen')
  for (let i = 0; i < 45; i++)
    b(
      rx,
      0.043,
      center - 1.54 + i * 0.07,
      Math.min(L - 1.1, 3.74),
      0.004,
      0.016,
      i % 4 ? '#decbaf' : '#a58767',
      'linen',
    )
  w.shade(1.11, center, 2.37, 3.88, 0.055)
  b(1.11, 0.195, center, 0.94, 0.25, 2.82, walnut, 'oak')
  a('round', 'linen', '#e2cfae', [0.68, 0.59, center], [0.28, 0.81, 2.89])
  for (const f of [-1, 1])
    a('round', 'linen', '#e2cfae', [1.12, 0.46, center + f * 1.36], [1.12, 0.62, 0.23])
  for (let i = -1; i <= 1; i++) {
    const z = center + i * 0.819
    a('round', 'linen', milk, [1.2, 0.41, z], [0.94, 0.25, 0.81])
    a('round', 'linen', '#efe4d1', [0.87, 0.74, z], [0.29, 0.64, 0.8], [0, 0, 0.18])
    if (i)
      a(
        'round',
        'linen',
        i === 1 ? olive : '#b66945',
        [1.16, 0.716, z + i * 0.12],
        [0.25, 0.49, 0.53],
        [0.21, i * 0.26, 0.31],
      )
  }
  lamp(0.82, 0, center - 1.91, 1.47)
  vase(0.74, 0, D - 0.61, 1.76)
  w.shade(rx, center, 1.97, 1.83, 0.059)
  c(rx, 0.21, center, 0.75, 0.34, walnut, 'oak')
  c(rx, 0.414, center, 1.17, 0.12, '#d8c8a6', 'stone')
  for (let i = 0; i < 3; i++)
    b(
      rx - 0.14,
      0.49 + 0.042 * i,
      center - 0.11,
      0.32,
      0.038,
      0.23,
      i === 1 ? milk : olive,
      'linen',
      0.21 * i,
    )
  vase(rx + 0.21, 0.477, center + 0.06, 0.49)
  if (L > 5) c(L - 0.96, 0.265, D - 0.76, 0.79, 0.52, olive, 'linen')
  if (L > 5) w.shade(L - 0.96, D - 0.76, 1.28, 1.27)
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
        c(cx + Math.cos(angle) * 0.79, 0.41, cz + Math.sin(angle) * 0.79, 0.45, 0.16, olive, 'linen')
        c(cx + Math.cos(angle) * 0.79, 0.2, cz + Math.sin(angle) * 0.79, 0.25, 0.38, walnut)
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
      b(cx, 0.024, cz, 2.63, 0.032, bw + 0.65, '#b2a28a', 'linen')
      w.shade(cx, cz, 2.79, bw + 1, 0.046)
      b(cx, 0.24, cz, 2.15, 0.35, bw + 0.11, walnut, 'oak')
      b(x + rw - 0.16, 0.67, cz, 0.17, 1.29, bw + 0.24, '#baa080', 'linen')
      a('round', 'linen', milk, [cx, 0.546, cz], [2.05, 0.35, bw])
      b(cx - 0.55, 0.725, cz, 0.64, 0.055, bw + 0.04, olive, 'linen')
      for (const f of [-1, 1]) {
        a(
          'round',
          'linen',
          '#fff9ed',
          [cx + 0.711, 0.812, cz + f * bw * 0.24],
          [0.48, 0.21, bw * 0.46],
          [0, 0, 0.12],
        )
        c(x + rw - 0.48, 0.294, cz + f * (bw / 2 + 0.41), 0.52, 0.57, oak, 'oak')
        lamp(x + rw - 0.48, 0.58, cz + f * (bw / 2 + 0.41), 0.39)
      }
      if (!cut) {
        b(x + rw - 0.103, 1.94, cz, 0.04, 0.81, 1.17, walnut)
        b(x + rw - 0.13, 1.94, cz, 0.04, 0.73, 1.09, '#dbd2b6', 'linen')
        a('ball', 'plain', '#a06547', [x + rw - 0.16, 1.94, cz], [0.04, 0.57, 0.6])
      }
    }
  }
  if (cut) {
    // Contact shadows are also available without shadow maps.
    for (const room of u.rooms) {
      const { x, z, w: rx, d, id } = room
      if (id === 'kitchen') w.shade(x + rx / 2, z + d - 0.95, 2.25, 2.35)
      if (id.startsWith('bed')) w.shade(x + rx - 1.33, z + d * 0.55, 3.7, 3.24, 0.05)
      if (id === 'living') w.shade(x + 1.12, center, 2.85, 4.38, 0.06)
      if (!night) continue
      const glow = (x: number, z: number, s: number) =>
        a('plane', 'pool', '#fff2dd', [x, 0.072, z], [s, s, 1], [-Math.PI / 2, 0, 0])
      if (id.startsWith('bed')) {
        for (const f of [-1, 1]) glow(x + rx - 0.71, z + d * 0.55 + f * (id === 'bed1' ? 1.28 : 1.06), 2.75)
      } else if (id === 'terrace') {
        glow(1.47, z + 1.05, 2.63)
        glow(rx - 1.45, z + 1.05, 2.35)
      } else if (id === 'living') {
        glow(x + 0.99, center - 1.85, 3.96)
        glow(rx - 0.78, center, 3.64)
      } else glow(x + rx / 2, z + d * 0.38, Math.min(rx, d) * 1.46)
    }
  }
  return w.finish()
}
