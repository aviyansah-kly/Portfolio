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
// Polygons follow the edges of the slab returns, in native street-image pixels.
// Keep separate silhouettes for the two lighting plates. The focus point stays
// fixed when the time of day changes, including during the camera approach.
type Balcony = { pin: [number, number]; day: string[]; night: string[] }
const facade: Record<string, Balcony> = {
  '04B': {
    pin: [1218, 537],
    day: ['1187,505 1248,511 1248,566 1187,561', '1264,516 1336,521 1336,573 1264,568'],
    night: ['1184,505 1246,510 1246,565 1184,560', '1261,515 1334,520 1334,572 1261,567'],
  },
  '07A': {
    pin: [988, 314],
    day: ['894,305 937,273 1067,295 1067,355 937,334 894,358'],
    night: ['891,305 935,273 1065,295 1065,355 935,334 891,358'],
  },
  '10A': {
    pin: [987, 112],
    day: ['893,106 929,65 1067,103 1067,160 938,127 893,163'],
    night: ['890,106 927,65 1064,103 1064,160 935,127 890,163'],
  },
}
function focusPoint(code: string) {
  const [x, y] = facade[code].pin
  return [(x * 100) / 1586, (y * 100) / 992]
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
              const plates = facade[h.code][s.night ? 'night' : 'day']
              const [x, y] = focusPoint(h.code)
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
                  <svg
                    viewBox={s.night ? '0 0 1585 992' : '0 0 1586 992'}
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    {plates.map((points, i) => (
                      <polygon key={i} points={points} onClick={pick} />
                    ))}
                  </svg>
                  <button
                    className="pin"
                    id={'pin-' + h.code}
                    style={{ left: x + '%', top: y + '%' }}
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
  const origin = focusPoint(u.code)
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
