import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Minus, Plus, Sun, Moon, Box, PanelsTopLeft, Building2, DoorOpen, ArrowUpRight } from 'lucide-react'
import { homes } from './homes'
import { type State, type Action, views } from './state'
import { Plan, CutPoster } from './Plan'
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
export function Light({ s, send }: { s: State; send: Controls['send'] }) {
  return (
    <div className="light" role="group" aria-label="Time of day">
      <button aria-pressed={!s.night} onClick={() => send({ type: 'light', night: false })}>
        <Sun />
        Day
      </button>
      <button aria-pressed={s.night} onClick={() => send({ type: 'light', night: true })}>
        <Moon />
        Night
      </button>
    </div>
  )
}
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
const positions: Record<string, [number, number]> = {
  '04B': [65.11, 52.66],
  '07A': [49.56, 31.1],
  '10A': [50.89, 12.59],
}
export function Viewer({ s, send, reduced }: { reduced: boolean } & Controls) {
  const ref = useRef<HTMLDivElement>(null)
  const [gpu, setGpu] = useState<'pending' | 'low' | 'high' | null>('pending')
  const [rendered, setRendered] = useState(false)
  const ready = useCallback(() => setRendered(true), [])
  const fail = useCallback(() => {
    setRendered(false)
    setGpu(null)
  }, [])
  useEffect(() => {
    if (!ref.current) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          io.disconnect()
          setGpu(probe())
        }
      },
      { rootMargin: '0px' },
    )
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])
  const inside = s.mode === 'unit',
    plan = s.mode === 'plan',
    live = gpu && gpu !== 'pending',
    scene = !plan || s.cut
  const chosen = s.mode !== 'building'
  const modeLabel = plan ? 'Floor plan' : inside ? s.view : 'Exterior'
  const poster =
    '/images/' +
    (inside ? s.home.code + '-' + views.indexOf(s.view) : 'exterior') +
    '-' +
    (s.night ? 'night' : 'day') +
    '.webp'
  const show = rendered && live
  return (
    <div
      className={'viewer ' + (plan ? 'paper' : '') + (s.entering && !reduced ? ' approach' : '')}
      ref={ref}
      data-render={gpu === null ? 'fallback' : show ? 'webgl' : 'poster'}
    >
      <div className="viewbar">
        <div className="view-title">
          <span>{chosen ? `Floor ${s.home.floor} / ${s.home.code}` : 'Sela Residences'}</span>
          <strong>{modeLabel}</strong>
        </div>
        <div className="view-modes" role="group" aria-label="Explorer views">
          <button aria-label="Building view" title="Building view" aria-pressed={!inside && !plan} onClick={() => send({ type: chosen ? 'return' : 'overview' })}>
            <Building2 /><span>Building</span>
          </button>
          <button aria-label="Interior view" title="Interior view" disabled={!chosen || s.entering} aria-pressed={inside} onClick={() => { if (!inside) send({ type: plan ? 'close' : 'approach' }) }}>
            <DoorOpen /><span>Interior</span>
          </button>
          <button aria-label="Plan view" title="Plan view" disabled={!chosen} aria-pressed={plan} onClick={() => { if (!plan) send({ type: 'plan' }) }}>
            <PanelsTopLeft /><span>Plan</span>
          </button>
        </div>
      </div>
      {plan ? (
        <div className="maptools">
          <div className="switch">
            <button aria-pressed={!s.cut} onClick={() => send({ type: 'cut', cut: false })}>
              <PanelsTopLeft />
              Floor plan
            </button>
            <button aria-pressed={s.cut} onClick={() => send({ type: 'cut', cut: true })}>
              <Box />
              Cutaway
            </button>
          </div>
          {!s.cut && (
            <div className="zoom">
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
          )}
        </div>
      ) : null}
      <div
        className={'stage' + (inside ? ' indoor' : '')}
        role="group"
        aria-label={plan ? (s.cut ? 'Cutaway' : 'Floor plan') : inside ? s.view : 'Building exterior'}
      >
        {!plan && (
          <img
            alt={inside ? s.home.code + ' ' + s.view : 'Southwest view of the ten-storey building'}
            src={poster}
            className="poster"
            loading="lazy"
          />
        )}
        {plan && !s.cut && <Plan s={s} send={send} />}
        {plan && s.cut && !live && <CutPoster s={s} send={send} />}
        {live && scene && (
          <div className="realtime">
            <Boundary fail={fail}>
              <Suspense fallback={null}>
                <Scene
                  s={s}
                  low={gpu === 'low'}
                  reduced={reduced}
                  room={(room) => send({ type: 'room', room })}
                  ready={ready}
                  fail={fail}
                />
              </Suspense>
            </Boundary>
          </div>
        )}
        {!plan && !inside && !s.entering && (
          <div key={gpu === null ? 'fallback' : 'context'} className={show ? 'pins' : 'pins still'}>
            {homes.map((h) => (
              <button
                className={'pin ' + (h.code === '04B' ? 'right' : '')}
                style={{ left: positions[h.code][0] + '%', top: positions[h.code][1] + '%' }}
                id={'pin-' + h.code}
                aria-label={'Select residence ' + h.code}
                aria-pressed={s.mode === 'floor' && h === s.home}
                onClick={() => send({ type: 'select', home: h })}
                key={h.code}
              >
                <span>{h.code}</span>
                <i />
              </button>
            ))}
          </div>
        )}
        {!plan && <Light s={s} send={send} />}
        {!plan && !inside && chosen && (
          <button className="enter-scene" onClick={() => send({ type: 'approach' })} disabled={s.entering}>
            {s.entering ? 'Entering…' : 'Step inside'} <ArrowUpRight />
          </button>
        )}
      </div>
    </div>
  )
}
