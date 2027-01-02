import { Glass } from './Glass'
import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowUpRight, ArrowRight, ArrowLeft, X, ChevronDown, Sun, Moon, Scan, Box } from 'lucide-react'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import './style.css'
import { Design, Inquiry } from './Dialogs'
import { Viewer, type Controls } from './Viewer'
import { homes, area, type Home } from './homes'
import { useChapters } from './chapters'
import { initial, reducer, syncURL, views } from './state'
function Brand({ home }: { home: () => void }) {
  return (
    <a
      className="brand"
      href="#top"
      onClick={(e) => {
        e.preventDefault()
        home()
      }}
      aria-label="Sela Residences home"
    >
      <svg
        viewBox="0 0 48 52"
        width="46"
        height="50"
        stroke="currentColor"
        strokeWidth="1.6"
        fill="none"
        aria-hidden="true"
      >
        {[0, 5, 10, 15].map((d) => (
          <path key={d} d={`M${3 + d} 49 V24 A${21 - d} ${21 - d} 0 0 1 ${45 - d} 24 V49`} />
        ))}
        <path d="M24 24V49" />
      </svg>
      <span>
        SELA<small>RESIDENCES</small>
      </span>
    </a>
  )
}
function Header({ s, send, open, design }: Controls & { open: () => void; design: () => void }) {
  const street = s.mode === 'building' || s.mode === 'floor'
  return (
    <header>
      <Brand home={() => send({ type: 'return' })} />
      <nav className="modes capsule" aria-label="Residences">
        <button
          aria-pressed={street && !s.entering}
          onClick={() => send({ type: 'return' })}
          aria-label="Back to building"
        >
          Building
        </button>
        <button
          aria-pressed={s.mode === 'plan' && !s.entering}
          onClick={() => send({ type: 'cut', cut: true })}
        >
          {s.mode === 'plan' && !s.cut ? 'Floor plan' : 'Cutaway'}
        </button>
        <button aria-pressed={s.mode === 'unit' || s.entering} onClick={() => send({ type: 'approach' })}>
          Interior
        </button>
      </nav>
      <div className="links">
        <button className="design-link" onClick={design}>
          Design
        </button>
        <button className="capsule inquire" onClick={open}>
          Inquire <ArrowUpRight />
        </button>
      </div>
    </header>
  )
}
function Stack({ index }: { index: number }) {
  return (
    <svg className="stack" viewBox="0 0 36 40" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <g
          key={i}
          transform={'translate(0 ' + (19 - 8 * i) + ')'}
          fill="currentColor"
          opacity={index === i ? 1 : 0.24}
        >
          <path d="M2 8 20 1 34 7 16 14Z M2 9.5 16 15.5 34 8.5 34 11 16 18 2 12Z" />
        </g>
      ))}
    </svg>
  )
}
type DockProps = Controls & { hover: Home | null; point: (h: Home | null) => void }
function Dock({ s, send, hover, point }: DockProps) {
  return (
    <div className="dock capsule">
      <div className="floors" role="group" aria-label="Choose a floor and residence">
        {homes.map((h, i) => {
          const active = s.mode !== 'building' && s.home === h
          return (
            <button
              key={h.code}
              aria-label={
                'Floor ' +
                h.floor +
                ', Residence ' +
                h.code +
                ', ' +
                h.beds +
                ' bedroom' +
                (h.beds > 1 ? 's' : '') +
                ', ' +
                h.area +
                ' square metres'
              }
              aria-pressed={active}
              className={hover === h ? 'peek' : ''}
              onPointerEnter={(e) => e.pointerType === 'mouse' && point(h)}
              onPointerLeave={() => point(null)}
              onFocus={(e) => e.currentTarget.matches(':focus-visible') && point(h)}
              onBlur={() => point(null)}
              onClick={() => {
                point(null)
                send({ type: 'select', home: h })
              }}
            >
              <Stack index={i} />
              <span>
                <b>{h.code}</b>
                <small>
                  <span>Floor {h.floor} · </span>
                  {h.area} m²
                </small>
              </span>
            </button>
          )
        })}
      </div>
      <div className="light" role="group" aria-label="Time of day">
        <button
          aria-label="Day"
          title="Day"
          aria-pressed={!s.night}
          onClick={() => send({ type: 'light', night: false })}
        >
          <Sun />
        </button>
        <button
          aria-label="Night"
          title="Night"
          aria-pressed={s.night}
          onClick={() => send({ type: 'light', night: true })}
        >
          <Moon />
        </button>
      </div>
    </div>
  )
}
function Panel({ s, send, pointed, point }: Controls & { pointed: string; point: (id: string) => void }) {
  const u = s.home,
    inside = s.mode === 'unit',
    plan = s.mode === 'plan' && !s.cut
  const chosen = u.rooms.find((r) => r.id === (pointed || s.room))
  const terrace = u.rooms.find((r) => r.id === 'terrace')!
  return (
    <aside className={'panel capsule ' + (inside ? 'tour' : '')} aria-label="Residence details">
      <div className="panel-title">
        <div aria-live="polite">
          <h2>Residence {u.code}</h2>
          <p>
            Floor {u.floor} · {u.beds} bedroom{u.beds > 1 ? 's' : ''}
            {u.corner ? ' corner' : ''} · {u.orientation}
          </p>
        </div>
        <button
          aria-label="Close residence"
          title="Back to building"
          className="round"
          onClick={() => send({ type: 'return' })}
        >
          <X />
        </button>
      </div>
      {!inside ? (
        <>
          <dl>
            <div>
              <dd>{+(u.area - area(terrace)).toFixed(1)} m²</dd>
              <dt>Inside</dt>
            </div>
            <div>
              <dd>{area(terrace)} m²</dd>
              <dt>Balcony</dt>
            </div>
            <div>
              <dd>{u.area} m²</dd>
              <dt>Total</dt>
            </div>
          </dl>
          <div className="spaces" aria-label="Rooms" onPointerLeave={() => point('')}>
            {u.rooms.map((r) => (
              <button
                key={r.id}
                aria-pressed={s.room === r.id}
                className={pointed === r.id ? 'preview' : ''}
                onFocus={() => point(r.id)}
                onBlur={() => point('')}
                onPointerMove={(e) => e.pointerType === 'mouse' && point(r.id)}
                onClick={() => send({ type: 'room', room: r.id })}
              >
                <span>{r.name}</span>
                <span>{area(r)} m²</span>
              </button>
            ))}
          </div>
          <label className="room-choice">
            <span>
              {chosen ? chosen.name + ' · ' + area(chosen) + ' m²' : 'Rooms · ' + u.area + ' m² total'}
            </span>
            <ChevronDown />
            <select
              aria-label="Selected room"
              value={s.room}
              onChange={(e) => send({ type: 'room', room: e.target.value })}
            >
              <option value="">All rooms</option>
              {u.rooms.map((r) => (
                <option value={r.id} key={r.id}>
                  {r.name} · {r.w} × {r.d} m
                </option>
              ))}
            </select>
          </label>
        </>
      ) : (
        <div className="cameras" role="group" aria-label="Camera position">
          {views.map((v) => (
            <button key={v} aria-pressed={s.view === v} onClick={() => send({ type: 'camera', view: v })}>
              {v}
            </button>
          ))}
        </div>
      )}
      <div className="actions">
        {!inside && (
          <button className="action" onClick={() => send({ type: 'approach' })} disabled={s.entering}>
            Step inside <ArrowRight />
          </button>
        )}
        <button
          className={inside ? 'action' : 'secondary'}
          onClick={() => send(plan ? { type: 'cut', cut: true } : { type: 'plan' })}
        >
          {plan ? 'Cutaway' : 'View floor plan'}
          {plan ? <Box /> : <Scan />}
        </button>
        {inside && (
          <button className="secondary" onClick={() => send({ type: 'return' })}>
            <ArrowLeft />
            Back to building
          </button>
        )}
      </div>
    </aside>
  )
}

function App() {
  const [s, send] = useReducer(reducer, undefined, initial)
  const [inquiry, setInquiry] = useState(false)
  const [design, setDesign] = useState(false)
  const [hover, point] = useState<Home | null>(null)
  const [room, focusRoom] = useState('')
  const [reduced, setReduced] = useState(matchMedia('(prefers-reduced-motion:reduce)').matches)
  const open = () => setInquiry(true)
  const explorer = useRef<HTMLElement>(null)
  const scroller = useChapters(s, send, design || inquiry)
  const street = s.mode === 'building' || s.mode === 'floor'
  const plot = s.mode === 'plan' && !s.cut
  useLayoutEffect(() => {
    const scene = explorer.current!
    const info = scene.querySelector<HTMLElement>('.panel')
    if (!info) return
    const size = new ResizeObserver(() =>
      scene.style.setProperty('--info-space', scene.offsetHeight - info.offsetTop + 'px'),
    )
    size.observe(info)
    size.observe(scene)
    return () => size.disconnect()
  }, [street, plot, s.mode])
  useEffect(() => {
    const q = matchMedia('(prefers-reduced-motion:reduce)')
    const changed = () => setReduced(q.matches)
    q.addEventListener('change', changed)
    return () => q.removeEventListener('change', changed)
  }, [])
  useEffect(() => syncURL(s), [s])
  useEffect(() => {
    if (!s.entering) return
    const id = setTimeout(() => send({ type: 'enter' }), reduced ? 0 : 860)
    return () => clearTimeout(id)
  }, [s.entering, s.home, reduced])
  useLayoutEffect(() => {
    focusRoom('')
    point(null)
    if (document.activeElement === document.body && location.hash !== '#design')
      explorer.current?.focus({ preventScroll: true })
  }, [s.mode, s.home, s.cut])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !inquiry && !design && !(e.target instanceof HTMLSelectElement))
        send({ type: 'return' })
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [inquiry, design])
  return (
    <>
      <main id="top" ref={scroller} tabIndex={-1} aria-label="Residences">
        <section
          className={
            'hero ' +
            (s.night ? 'night ' : '') +
            (street ? 'street' : plot ? 'blueprint' : s.mode === 'unit' ? 'inside' : 'cut') +
            (s.entering ? ' entering' : '')
          }
          aria-label="Residence explorer"
          id="residences"
          ref={explorer}
          tabIndex={-1}
        >
          <Glass stage={street ? 'street' : plot ? 'paper' : s.mode} />
          <Header design={() => setDesign(true)} s={s} send={send} open={open} />
          <Viewer
            s={s}
            send={send}
            hover={hover}
            point={point}
            focused={room}
            focusRoom={focusRoom}
            reduced={reduced}
          />
          {street ? (
            <div className="intro">
              <h1>
                Find your place
                <br />
                in the <em>city.</em>
              </h1>
              <p>
                Three residences on three floors.
                <br />
                Select a balcony to look inside.
              </p>
              <button className="explore" onClick={() => send({ type: 'select', home: s.home })}>
                Explore residences{' '}
                <span>
                  <ArrowRight />
                </span>
              </button>
            </div>
          ) : (
            <Panel s={s} send={send} pointed={room} point={focusRoom} />
          )}
          <Dock s={s} send={send} hover={hover} point={point} />
        </section>
      </main>
      {design && <Design s={s} send={send} close={() => setDesign(false)} inquire={open} />}
      {inquiry && <Inquiry selected={s.home} close={() => setInquiry(false)} />}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
