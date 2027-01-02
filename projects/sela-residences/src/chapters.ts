import { useEffect, useLayoutEffect, useRef, type Dispatch } from 'react'
import type { State, Action } from './state'

// One gesture advances one camera stop. The drawing, menus and scrollable
// room list keep native gestures, including device zoom and text selection.
export function useChapters(s: State, send: Dispatch<Action>, blocked: boolean) {
  const scroller = useRef<HTMLElement>(null)
  const index = s.mode === 'plan' ? (s.cut ? 1 : 3) : s.mode === 'unit' ? 2 : 0
  const current = useRef(index)
  useLayoutEffect(() => {
    current.current = index
  }, [index])
  useEffect(() => {
    if (blocked) return
    const node = scroller.current!
    function go(i: number) {
      if (i === current.current || i < 0 || i > 3) return
      send(
        i === 0
          ? { type: 'return' }
          : i === 1
            ? { type: 'cut', cut: true }
            : i === 2
              ? { type: 'inside' }
              : { type: 'plan' },
      )
    }
    function local(target: EventTarget | null) {
      if (!(target instanceof Element)) return false
      if (target.closest('select,textarea,dialog,input,.drawing.enlarged')) return true
      const el = target.closest('.spaces,.panel')
      return !!el && el.scrollHeight > el.clientHeight + 1
    }
    let last = -1000,
      direction = 0,
      distance = 0,
      used = false
    function wheel(e: WheelEvent) {
      if (e.ctrlKey || e.metaKey || local(e.target) || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return
      const sign = Math.sign(e.deltaY)
      if (e.timeStamp - last > 255 || direction !== sign) {
        used = false
        distance = 0
      }
      last = e.timeStamp
      direction = sign
      if (used) return
      distance += Math.abs(e.deltaY) * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? node.clientHeight : 1)
      if (distance >= 42) {
        used = true
        go(current.current + sign)
      }
    }
    let start: Touch | null = null
    function down(e: TouchEvent) {
      start = e.touches.length === 1 && !local(e.target) ? e.touches[0] : null
    }
    function cancel() {
      start = null
    }
    function up(e: TouchEvent) {
      const origin = start
      start = null
      if (!origin || e.changedTouches[0].identifier !== origin.identifier) return
      const t = e.changedTouches[0],
        dy = origin.clientY - t.clientY
      if (Math.abs(dy) > 48 && Math.abs(dy) > Math.abs(t.clientX - origin.clientX) * 1.35)
        go(current.current + Math.sign(dy))
    }
    function key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented || local(e.target)) return
      const delta = ['ArrowDown', 'PageDown'].includes(e.key)
        ? 1
        : ['ArrowUp', 'PageUp'].includes(e.key)
          ? -1
          : 0
      if (delta && !e.repeat) go(current.current + delta)
    }
    node.addEventListener('wheel', wheel, { passive: true })
    node.addEventListener('touchstart', down, { passive: true })
    node.addEventListener('touchend', up, { passive: true })
    node.addEventListener('touchcancel', cancel, { passive: true })
    window.addEventListener('keydown', key)
    return () => {
      node.removeEventListener('wheel', wheel)
      node.removeEventListener('touchstart', down)
      node.removeEventListener('touchend', up)
      node.removeEventListener('touchcancel', cancel)
      window.removeEventListener('keydown', key)
    }
  }, [send, blocked])
  return scroller
}
