import * as T from 'three'

export function rng(s: number) {
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0
    return s / 4294967296
  }
}
export const names = ['Stroberi & Basil', 'Kasturi & Garam Laut', 'Jahe & Asam Jawa']
export const inks = ['#95202a', '#314c1d', '#894113']
const paper = ['#ffefd2', '#fff2cf', '#fff1d5']

function surface(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')!
}

// Single-ink contour engraving in cylindrical print coordinates, seam at the back.
export function print(index: number, logo: HTMLImageElement) {
  const c = surface(2400, 1100),
    r = rng(331 + index)
  const ink = inks[index],
    base = paper[index]
  c.fillStyle = base
  c.fillRect(0, 0, 2400, 1100)
  c.fillStyle = ink
  for (const [y, h] of [
    [0, 15],
    [27, 4],
    [1059, 4],
    [1073, 27],
  ])
    c.fillRect(0, y, 2400, h)
  c.textAlign = 'center'
  c.translate(1200, 0)
  const text = (s: string, font: string, y: number, w: number, spacing: number) => {
    c.save()
    c.font = font
    c.letterSpacing = spacing + 'px'
    c.scale(w / c.measureText(s).width, 1)
    c.fillText(s, 0, y)
    c.restore()
  }
  // Recolour the same woodcut used by the site masthead.
  const mark = surface(214, 138)
  mark.drawImage(logo, 0, 0, 214, 138)
  mark.globalCompositeOperation = 'source-in'
  mark.fillStyle = ink
  mark.fillRect(0, 0, 214, 138)
  c.drawImage(mark.canvas, -84, 61, 168, 108)
  text('TIGA', '800 148px Fraunces,serif', 303, 401, -6)
  text('LERENG', '800 144px Fraunces,serif', 435, 743, -6)
  text('SODA BOTANI', '700 33px "DM Sans",sans-serif', 506, 393, 6)
  c.strokeStyle = ink
  const line = (x: number, y: number, x2: number, y2: number, w = 2) => {
    c.lineWidth = w
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x2, y2)
    c.stroke()
  }
  line(-344, 491, -226, 491, 3)
  line(344, 491, 226, 491, 3)
  const sunX = 67 - index * 52
  c.fillStyle = ['#d6402c', '#de9026', '#cf681c'][index]
  c.beginPath()
  c.arc(sunX, 678, 88, 0, Math.PI * 2)
  c.fill()
  c.save()
  c.beginPath()
  c.rect(-1200, 525, 2400, 364)
  c.clip()
  c.lineJoin = 'round'
  // Wavy contours follow each separate slope rather than the silhouette of a cone.
  const peaks = [
    [-256, 612, 0.32],
    [300, 596, 0.36],
    [-140, 666, 0.26],
    [235, 691, 0.21],
    [-270, 736, 0.19],
    [142, 765, 0.12],
    [-88, 817, 0.11],
  ]
  for (let j = 0; j < peaks.length; j++) {
    const [peak, y, s] = peaks[j]
    const height = (x: number, z = 0) => {
      const xx = x - peak + z * 1.5 * Math.sin(j * 1.1)
      return (
        y +
        Math.hypot(xx, 47) * s +
        13 * Math.sin(x * 0.018 + j + z * 0.011) +
        6 * Math.sin(x * 0.049 + j + z * 0.025) +
        2.1 * Math.cos(x * 0.124 + j) +
        z
      )
    }
    c.fillStyle = base
    c.beginPath()
    c.moveTo(-1200, 927)
    for (let x = -1200; x <= 1200; x += 4) c.lineTo(x, height(x))
    c.lineTo(1200, 927)
    c.closePath()
    c.fill()
    for (let q = 0; q < 36; q++) {
      c.lineWidth = q === 0 ? 5 : 2.6 + j * 0.44
      c.beginPath()
      for (let x = -1200; x <= 1200; x += 5) c.lineTo(x, height(x, q * 9) + r() * 2)
      c.stroke()
    }
    if (j === 2 || j === 4 || j === 6) {
      c.fillStyle = ink
      for (let k = 0; k < 50; k++) {
        const x = (k < 28 ? -1 : 1) * (208 + r() * 390),
          y = height(x),
          h = (10 + r() * 65) * (j === 2 ? 0.65 : 1)
        c.beginPath()
        for (let side = -1; side <= 1; side += 2) {
          c.moveTo(x, y + 5)
          c.lineTo(x, y - h)
          for (let b = 0; b < 8; b++)
            c.lineTo(x + side * (b + 1) * 1.28 * (b % 2 ? 0.65 : 1), y - h * (0.84 - b * 0.124))
        }
        c.fill()
      }
    }
  }
  c.restore()
  c.fillStyle = ink
  c.fillRect(-1200, 868, 2400, 22)
  text(names[index], 'italic 630 82px Fraunces,serif', 1001, index === 0 ? 582 : 697, -2.8)
  const data = c.getImageData(0, 0, 2400, 1100),
    bytes = data.data
  for (let k = 0; k < bytes.length; k += 4) {
    const n = (r() + r() - 1) * 30
    bytes[k] += n
    bytes[k + 1] += n
    bytes[k + 2] += n
  }
  c.putImageData(data, 0, 0)
  const t = new T.CanvasTexture(c.canvas)
  t.anisotropy = 4
  return t
}

// A separate light cookie and noise tile keep the backdrop inexpensive on phones.
export function gobo() {
  const c = surface(1024, 1024),
    rand = rng(24)
  c.fillStyle = '#fff'
  c.fillRect(0, 0, 1024, 1024)
  c.fillStyle = '#171717'
  c.strokeStyle = '#171717'
  function branch(x: number, y: number, length: number, angle: number) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.lineWidth = 12
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(0, -length * 0.28, -45, -length * 0.65, 40, -length)
    c.stroke()
    for (let j = 0; j < 9; j++) {
      const a = j % 2 ? -1 : 1
      c.save()
      c.translate(j < 7 ? -15 : 6, -length * (0.07 + 0.104 * j))
      c.rotate(a * (0.68 + rand() * 0.9))
      c.scale(0.6 + rand() * 0.47, 0.55 + rand() * 0.58)
      c.beginPath()
      c.moveTo(0, 0)
      c.bezierCurveTo(99, -90, 29, -148, 18, -222)
      c.bezierCurveTo(-55, -129, -75, -89, 0, 0)
      c.fill()
      c.restore()
    }
    c.restore()
  }
  branch(1104, -90, 575, 3.71)
  branch(1152, 54, 441, 3.19)
  branch(-136, 1045, 485, 0.29)
  branch(51, 1150, 365, 0.91)
  const soft = surface(1024, 1024)
  soft.fillStyle = 'white'
  soft.fillRect(0, 0, 1024, 1024)
  soft.filter = 'blur(18px)'
  soft.drawImage(c.canvas, 0, 0)
  const tex = new T.CanvasTexture(soft.canvas)
  return tex
}
