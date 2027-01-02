import { useLayoutEffect, useRef } from 'react'

// A shallow convex bevel bends the background at the perimeter of a capsule.
// Render one displacement field per size change, never once per animation frame.
function lens(el: HTMLElement, defs: SVGDefsElement, index: number) {
  const ns = 'http://www.w3.org/2000/svg'
  const filter = document.createElementNS(ns, 'filter')
  const heightMap = document.createElementNS(ns, 'feImage')
  const displacement = document.createElementNS(ns, 'feDisplacementMap')
  const id = 'sela-optics-' + index
  filter.id = id
  filter.setAttribute('color-interpolation-filters', 'sRGB')
  filter.setAttribute('filterUnits', 'userSpaceOnUse')
  filter.setAttribute('x', '0')
  filter.setAttribute('y', '0')
  heightMap.setAttribute('result', 'curvature')
  heightMap.setAttribute('preserveAspectRatio', 'none')
  displacement.setAttribute('in', 'SourceGraphic')
  displacement.setAttribute('in2', 'curvature')
  displacement.setAttribute('xChannelSelector', 'R')
  displacement.setAttribute('yChannelSelector', 'G')
  displacement.setAttribute('scale', '18')
  filter.append(heightMap, displacement)
  defs.append(filter)
  const size = new ResizeObserver(() => {
    const w = el.offsetWidth,
      h = el.offsetHeight
    if (!w || !h) return
    for (const node of [filter, heightMap]) {
      node.setAttribute('width', String(w))
      node.setAttribute('height', String(h))
    }
    const map = document.createElement('canvas')
    map.width = w
    map.height = h
    const ctx = map.getContext('2d')
    if (!ctx) return
    const image = ctx.createImageData(w, h)
    const r = h / 2
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const dx = x - Math.max(r, Math.min(w - r, x)),
          dy = y - r
        const len = Math.hypot(dx, dy)
        const edge = Math.min(1, Math.max(0, 1 - (r - len) / 12))
        const amp = (-118 * edge * edge) / Math.max(1, len)
        const i = 4 * (y * w + x)
        image.data[i] = 128 + amp * dx
        image.data[i + 1] = 128 + amp * dy
        image.data[i + 3] = 255
      }
    ctx.putImageData(image, 0, 0)
    heightMap.setAttribute('href', map.toDataURL())
    el.style.setProperty('--lens', 'url(#' + id + ')')
  })
  size.observe(el)
  return () => {
    size.disconnect()
    filter.remove()
    el.style.removeProperty('--lens')
  }
}
function slider(node: HTMLElement) {
  const move = () => {
    const tab =
      node.querySelector<HTMLElement>('button.peek') ||
      node.querySelector<HTMLElement>('button[aria-pressed="true"]')
    node.style.setProperty('--show', tab ? '1' : '0')
    if (!tab) return
    for (const [name, n] of Object.entries({
      x: tab.offsetLeft,
      y: tab.offsetTop,
      w: tab.offsetWidth,
      h: tab.offsetHeight,
    }))
      node.style.setProperty('--pill-' + name, n + 'px')
  }
  const children = [...node.querySelectorAll('button')]
  const resize = new ResizeObserver(move)
  resize.observe(node)
  children.forEach((el) => resize.observe(el))
  const active = new MutationObserver(move)
  active.observe(node, { subtree: true, attributeFilter: ['aria-pressed', 'class'] })
  move()
  return () => {
    resize.disconnect()
    active.disconnect()
  }
}
export function Glass({ stage }: { stage: string }) {
  const ref = useRef<SVGDefsElement>(null)
  useLayoutEffect(() => {
    const disposers = [...document.querySelectorAll<HTMLElement>('.modes,.floors,.light,.cameras')].map(
      slider,
    )
    const nodes = [...document.querySelectorAll<HTMLElement>('.modes,.dock,.inquire,.perspective,.panel')]
    const noMotion = matchMedia('(prefers-reduced-motion:reduce)').matches
    const optics =
      CSS.supports('backdrop-filter', 'url(#sela)') &&
      'chrome' in window &&
      matchMedia('(pointer:fine)').matches
    nodes.forEach((el, i) => {
      if (optics && !el.matches('.panel')) disposers.push(lens(el, ref.current!, i))
      if (noMotion) return
      function shine(e: PointerEvent) {
        if (e.pointerType !== 'mouse') return
        const b = el.getBoundingClientRect()
        el.style.setProperty('--glint', Math.round(e.clientX - b.left) + 'px')
      }
      el.addEventListener('pointermove', shine)
      disposers.push(() => el.removeEventListener('pointermove', shine))
    })
    return () => disposers.forEach((fn) => fn())
  }, [stage])
  return (
    <svg width="0" height="0" className="optics" aria-hidden="true">
      <defs ref={ref} />
    </svg>
  )
}
