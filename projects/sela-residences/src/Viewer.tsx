import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type CSSProperties,
} from 'react'
import { Minus, Plus } from 'lucide-react'
import { useTurn } from './turn'
import { project, neutral } from './projection'
import { homes, area, type Home } from './homes'
import { type State, type Action, views } from './state'
import { Plan } from './Plan'
const Scene = lazy(() => import('./Scene'))
class Boundary extends Component<{ children: ReactNode; fail: () => void }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.fail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
export type Controls = { s: State; send: (a: Action) => void }
function probe() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) return null
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const slow = ext && /SwiftShader|llvmpipe|Software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return slow || navigator.hardwareConcurrency <= 4 || matchMedia('(max-width:760px)').matches
      ? 'low'
      : 'high'
  } catch {
    return null
  }
}
// Balcony polygons in the street render. Both light studies use the same framing.
const facade: Record<string, number[][]> = {
  '04B': [
    [669, 279],
    [747, 284],
    [747, 319],
    [669, 315],
  ],
  '07A': [
    [518, 154],
    [630, 171],
    [630, 204],
    [518, 193],
    [497, 207],
    [497, 173],
  ],
  '10A': [
    [529, 37],
    [657, 72],
    [657, 106],
    [529, 76],
    [505, 94],
    [505, 56],
  ],
}
type Props = Controls & {
  hover: Home | null
  point: (h: Home | null) => void
  focused: string
  focusRoom: (room: string) => void
  reduced: boolean
}
function Street({ s, send, hover, point }: Props) {
  const street = s.mode === 'floor' || s.mode === 'building'
  return (
    <div className="streetlayer" aria-hidden={!street}>
      <div className="panorama">
        <img
          alt="The proposed ten-storey limestone tower above a tree-lined street"
          className="daytime"
          src="/images/hero-day.webp"
          fetchPriority="high"
          draggable="false"
        />
        <img
          alt=""
          className="nighttime"
          src="/images/hero-night.webp"
          fetchPriority={s.night ? 'high' : 'low'}
          draggable="false"
        />
        {street && !s.entering && (
          <div className="pins">
            {homes.map((h) => {
              const pts = facade[h.code]
              const x = (pts[0][0] + pts[2][0]) / 2,
                y = (pts[0][1] + pts[2][1]) / 2
              const current = hover === h || (!hover && s.mode === 'floor' && s.home === h)
              const pick = () => {
                point(null)
                send({ type: 'select', home: h })
              }
              return (
                <div
                  key={h.code}
                  className={'target' + (current ? ' highlighted' : '')}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && point(h)}
                  onPointerLeave={() => point(null)}
                >
                  <svg viewBox="0 0 900 563" preserveAspectRatio="none" aria-hidden="true">
                    <polygon points={pts.map(([x, y]) => x + ',' + y).join(' ')} onClick={pick} />
                  </svg>
                  <button
                    className="pin"
                    id={'pin-' + h.code}
                    style={{ left: x / 9 + '%', top: y / 5.63 + '%' }}
                    aria-label={'Select residence ' + h.code}
                    onClick={pick}
                    onFocus={(e) => e.currentTarget.matches(':focus-visible') && point(h)}
                    onBlur={() => point(null)}
                  >
                    <i />
                    <span>
                      {h.code} <small>{h.area} m²</small>
                    </span>
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export function Viewer(p: Props) {
  const { s, send, reduced, focused, focusRoom } = p
  const root = useRef<HTMLDivElement>(null)
  const plate = useRef<HTMLDivElement>(null)
  const [gpu, setGpu] = useState<'pending' | 'low' | 'high' | null>('pending')
  const [rendered, setRendered] = useState(false)
  const ready = useCallback(() => setRendered(true), [])
  const fail = useCallback(() => {
    setRendered(false)
    setGpu(null)
    if (root.current) root.current.dataset.flight = 'idle'
  }, [])
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        io.disconnect()
        setGpu(probe())
      }
    })
    if (root.current) io.observe(root.current)
    return () => io.disconnect()
  }, [])
  const inside = s.mode === 'unit',
    plan = s.mode === 'plan',
    live = gpu && gpu !== 'pending'
  const show = rendered && live
  const wasStreet = useRef(!plan && !inside)
  useLayoutEffect(() => {
    // Keep the street image in place while the split interior chunk resolves.
    if (root.current) {
      if (wasStreet.current && show && !reduced && plan && s.cut && root.current.dataset.flight === 'idle')
        root.current.dataset.flight = 'prepare'
      else if (root.current.dataset.flight === 'prepare' && !plan) root.current.dataset.flight = 'idle'
    }
    wasStreet.current = !plan && !inside
  }, [plan, inside, s.cut, show, reduced])
  const mode = s.night ? 'night' : 'day'
  const u = s.home
  const { angle, controls } = useTurn(
    root,
    s,
    !!show && !s.entering && (inside || (plan && s.cut)),
    reduced,
  )
  const projection = project(u, show ? angle : neutral)
  const selected = focused || s.room
  const selectedRoom = u.rooms.find((r) => r.id === selected)
  const x = facade[u.code]
  const origin = [(x[0][0] + x[2][0]) / 18, (x[0][1] + x[2][1]) / 11.26]
  useLayoutEffect(() => {
    const viewer = root.current!,
      image = viewer.querySelector<HTMLElement>('.panorama')!
    const update = () => {
      const transform = getComputedStyle(image)
      const x = parseFloat(transform.left) - image.offsetWidth * (viewer.offsetWidth <= 900 ? 0.68 : 0.69)
      viewer.style.setProperty(
        '--dx',
        viewer.offsetWidth / 2 - x - (image.offsetWidth * origin[0]) / 100 + 'px',
      )
      viewer.style.setProperty(
        '--dy',
        viewer.offsetHeight / 2 - image.offsetTop - (image.offsetHeight * origin[1]) / 100 + 'px',
      )
    }
    const io = new ResizeObserver(update)
    io.observe(image)
    update()
    return () => io.disconnect()
  }, [u])
  return (
    <div
      ref={root}
      className="viewer"
      style={{ '--origin': origin[0] + '% ' + origin[1] + '%' } as CSSProperties}
      data-render={gpu === null ? 'fallback' : show ? 'webgl' : 'poster'}
    >
      <div className="garden" aria-hidden="true">
        <img src="/images/garden-day.webp" alt="" fetchPriority="low" />
        <img src="/images/garden-night.webp" className="nighttime" alt="" fetchPriority="low" />
      </div>
      {inside && (
        <img
          className="indoor-poster"
          draggable={false}
          alt={u.code + ' ' + s.view}
          src={'/images/' + u.code + '-' + views.indexOf(s.view) + '-' + mode + '.webp'}
        />
      )}
      {live && (
        <div className="realtime" aria-hidden="true">
          <Boundary fail={fail}>
            <Suspense fallback={null}>
              <Scene
                s={s}
                angle={angle}
                low={gpu === 'low'}
                root={root}
                plate={plate}
                reduced={reduced}
                ready={ready}
                fail={fail}
              />
            </Suspense>
          </Boundary>
        </div>
      )}
      <Street {...p} />
      <div className="track">
        <div className="plate" ref={plate}>
          {plan && s.cut && (
            <div className="labels" aria-label={'Furnished cutaway of ' + u.code}>
              {!show && (
                <img
                  className="cut-poster"
                  alt={'Cutaway of ' + u.code}
                  src={'/images/cut-' + u.code + '-' + mode + '.webp'}
                />
              )}
              <svg className="overlays" aria-hidden="true" viewBox="0 0 100 100">
                {u.rooms.map((r) => (
                  <polygon
                    key={r.id}
                    points={projection.region(r).polygon}
                    className={r.id === selected ? 'lit' : ''}
                    onPointerMove={(e) => e.pointerType === 'mouse' && focusRoom(r.id)}
                    onPointerLeave={() => focusRoom('')}
                    onClick={() => send({ type: 'room', room: r.id === s.room ? '' : r.id })}
                  />
                ))}
              </svg>
              {u.rooms.map((r) => (
                <button
                  key={r.id}
                  className={'region ' + (selected === r.id ? 'lit ' : '') + (r.w < 1.7 ? 'narrow' : '')}
                  style={projection.region(r).style}
                  onPointerMove={(e) => e.pointerType === 'mouse' && focusRoom(r.id)}
                  onPointerLeave={() => focusRoom('')}
                  aria-pressed={s.room === r.id}
                  aria-label={r.name}
                  onClick={() => send({ type: 'room', room: r.id === s.room ? '' : r.id })}
                >
                  <span>
                    {r.name}
                    {selected === r.id && <b>{area(r)} m²</b>}
                  </span>
                </button>
              ))}
            </div>
          )}
          {plan && !s.cut && (
            <div className="paper">
              <Plan s={focused ? { ...s, room: focused } : s} send={send} />
              <div className="zoom capsule">
                <button
                  disabled={s.zoom === 1}
                  aria-label="Zoom out"
                  onClick={() => send({ type: 'zoom', by: -0.5 })}
                >
                  <Minus />
                </button>
                <button
                  disabled={s.zoom >= 2.5}
                  aria-label="Zoom in"
                  onClick={() => send({ type: 'zoom', by: 0.5 })}
                >
                  <Plus />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {controls}
      {plan && selectedRoom && (
        <div role="status" className="sr">
          {selectedRoom.name}, {selectedRoom.w} by {selectedRoom.d} metres. {area(selectedRoom)} square
          metres.
        </div>
      )}
    </div>
  )
}
