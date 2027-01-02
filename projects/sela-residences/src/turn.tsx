import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { ChevronLeft, ChevronRight, Rotate3D, Scan, MoveHorizontal } from 'lucide-react'
import { neutral, type Angle } from './projection'
import type { State } from './state'

export function useTurn(
  root: RefObject<HTMLDivElement | null>,
  s: State,
  enabled: boolean,
  reduced: boolean,
) {
  const inside = s.mode === 'unit'
  const [angle, set] = useState(neutral)
  const value = useRef(neutral)
  const animation = useRef(0)
  const origin = useRef({ start: neutral, x: 0, y: 0, id: -1, moved: false })
  function apply(a: Angle) {
    const turn = inside ? Math.max(-1.04, Math.min(1.04, a.turn)) : a.turn
    value.current = { ...a, turn }
    set(value.current)
  }
  function animate(end: Angle) {
    cancelAnimationFrame(animation.current)
    if (reduced) {
      apply(end)
      return
    }
    const start = performance.now(),
      from = value.current
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 435))
      const k = 1 - Math.pow(1 - t, 3)
      apply({
        turn: from.turn + (end.turn - from.turn) * k,
        tilt: from.tilt + (end.tilt - from.tilt) * k,
        flat: from.flat + (end.flat - from.flat) * k,
      })
      if (t < 1) animation.current = requestAnimationFrame(step)
    }
    animation.current = requestAnimationFrame(step)
  }
  const turn = (dir: number) => {
    const current = value.current
    animate({ ...current, turn: current.turn + dir * (inside ? -0.45 : 0.55), flat: 0 })
  }
  useLayoutEffect(() => {
    const node = root.current!
    cancelAnimationFrame(animation.current)
    value.current = neutral
    set(neutral)
    if (!enabled) return
    const down = (e: PointerEvent) => {
      const el = e.target as HTMLElement
      origin.current.moved = false
      if (!e.isPrimary || e.button !== 0 || el.closest('.perspective')) return
      cancelAnimationFrame(animation.current)
      origin.current = { start: value.current, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }
    }
    const move = (e: PointerEvent) => {
      const g = origin.current
      if (g.id !== e.pointerId) return
      const x = e.clientX - g.x,
        y = e.clientY - g.y
      if (!g.moved && Math.abs(x) < 5 && (!inside || e.pointerType === 'touch' || Math.abs(y) < 5)) return
      if (e.pointerType === 'touch' && !g.moved && Math.abs(y) > Math.abs(x)) return
      if (!g.moved) {
        g.moved = true
        node.setPointerCapture(e.pointerId)
        node.dataset.dragging = 'true'
      }
      const dx = x / Math.max(300, Math.min(node.clientWidth, 1000))
      apply({
        turn: g.start.turn + dx * (inside ? 1.72 : -3.85),
        tilt:
          inside && e.pointerType !== 'touch'
            ? Math.max(-0.29, Math.min(0.29, g.start.tilt + y * 0.0017))
            : 0,
        flat: g.start.flat * Math.max(0, 1 - Math.abs(dx) * 7),
      })
    }
    const up = (e: PointerEvent) => {
      if (origin.current.id !== e.pointerId) return
      origin.current.id = -1
      delete node.dataset.dragging
      if (!inside && origin.current.moved && value.current.flat) animate({ ...value.current, flat: 0 })
    }
    const click = (e: MouseEvent) => {
      if (origin.current.moved && e.detail > 0) {
        e.stopPropagation()
        origin.current.moved = false
      }
    }
    const key = (e: KeyboardEvent) => {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector('dialog[open]') ||
        (e.target as Element)?.closest('input,select,textarea')
      )
        return
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        if (!e.repeat) turn(e.key === 'ArrowLeft' ? -1 : 1)
      }
    }
    node.addEventListener('pointerdown', down)
    node.addEventListener('pointermove', move)
    node.addEventListener('pointerup', up)
    node.addEventListener('pointercancel', up)
    node.addEventListener('click', click, true)
    window.addEventListener('keydown', key)
    return () => {
      cancelAnimationFrame(animation.current)
      delete node.dataset.dragging
      origin.current.id = -1
      origin.current.moved = false
      node.removeEventListener('pointerdown', down)
      node.removeEventListener('pointermove', move)
      node.removeEventListener('pointerup', up)
      node.removeEventListener('pointercancel', up)
      node.removeEventListener('click', click, true)
      window.removeEventListener('keydown', key)
    }
  }, [s.mode, s.home, s.cut, s.view, enabled, reduced, root])
  const flat = angle.flat > 0.5
  const controls = enabled && (
    <div className="perspective capsule" role="group" aria-label={inside ? 'Pan camera' : 'Rotate cutaway'}>
      <button
        aria-label={inside ? 'Look left' : 'Rotate left'}
        onClick={() => turn(-1)}
        disabled={inside && angle.turn >= 1.039}
      >
        <ChevronLeft />
      </button>
      <button
        className="switch-projection"
        title={inside ? 'Look around or drag horizontally. Press again to reset.' : 'Switch camera angle'}
        aria-label={
          inside
            ? angle.turn || angle.tilt
              ? 'Reset camera'
              : 'Look around'
            : flat
              ? 'Show angled view'
              : 'Show top view'
        }
        onClick={() =>
          animate(
            inside
              ? angle.turn || angle.tilt
                ? neutral
                : { ...neutral, turn: s.view === 'Bedroom' ? -0.48 : 0.48 }
              : flat
                ? neutral
                : { ...neutral, flat: 1 },
          )
        }
      >
        {inside ? <MoveHorizontal /> : flat ? <Rotate3D /> : <Scan />}
        {inside
          ? angle.turn || angle.tilt
            ? 'Reset view'
            : 'Drag to look'
          : flat
            ? '3D view'
            : 'Top view'}
      </button>
      <button
        aria-label={inside ? 'Look right' : 'Rotate right'}
        onClick={() => turn(1)}
        disabled={inside && angle.turn <= -1.039}
      >
        <ChevronRight />
      </button>
    </div>
  )
  return { angle, controls }
}
