import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  Copy,
  X,
  Check,
  Scan,
  Menu,
} from 'lucide-react'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import './style.css'
import { Viewer, Light, type Controls } from './Viewer'
import { homes, type Home } from './homes'
import { initial, reducer, syncURL, views } from './state'

function Brand() {
  return (
    <a className="brand" href="#top" aria-label="Sela Residences home">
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
function Header({ open }: { open: () => void }) {
  const [menu, setMenu] = useState(false)
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === 'Escape') setMenu(false)
      }}
    >
      <Brand />
      <nav className={menu ? 'expanded' : ''} id="nav" aria-label="Primary">
        <a href="#residences" onClick={() => setMenu(false)}>
          Residences
        </a>
        <a href="#design" onClick={() => setMenu(false)}>
          Design
        </a>
        <button
          className="outline"
          onClick={() => {
            setMenu(false)
            open()
          }}
        >
          Inquire <ArrowUpRight />
        </button>
      </nav>
      <button
        className="menu"
        aria-expanded={menu}
        aria-controls="nav"
        aria-label={menu ? 'Close navigation' : 'Open navigation'}
        onClick={() => setMenu(!menu)}
      >
        {menu ? <X /> : <Menu />}
      </button>
    </header>
  )
}
function Inquiry({ selected, close }: { selected: Home; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null),
    msg = useRef<HTMLTextAreaElement>(null)
  const [result, setResult] = useState('')
  const [home, setHome] = useState(selected)
  const [body, setBody] = useState(
    "I'd like to learn more about the layout and finishes. Could you share the detailed plans?",
  )
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  async function copy() {
    try {
      await navigator.clipboard.writeText(`Sela Residences — ${home.code}, Floor ${home.floor}\n${body}`)
      setResult('Message copied.')
    } catch {
      msg.current?.focus()
      msg.current?.select()
      setResult('Copy the selected message manually.')
    }
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby="inquiry-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="form">
        <button className="cross" onClick={close} aria-label="Close inquiry">
          <X />
        </button>
        <h2 id="inquiry-title">
          Enquire about
          <br />a residence
        </h2>
        <p>Demo only. Nothing is sent or stored. Copy your message to keep it.</p>
        <label>
          Residence
          <select
            value={home.code}
            onChange={(e) => {
              setHome(homes.find((h) => h.code === e.target.value)!)
              setResult('')
            }}
          >
            {homes.map((h) => (
              <option key={h.code} value={h.code}>
                {h.code} · Floor {h.floor} · {h.beds} bedroom{h.beds > 1 ? 's' : ''}
              </option>
            ))}
          </select>
        </label>
        <label>
          Message
          <textarea
            ref={msg}
            rows={5}
            value={body}
            onChange={(e) => {
              setBody(e.target.value)
              setResult('')
            }}
          />
        </label>
        <button className="primary" disabled={!body.trim()} onClick={copy}>
          Copy message <Copy />
        </button>
        <div role="status">{result}</div>
      </div>
    </dialog>
  )
}
function Facts({ u }: { u: Home }) {
  return (
    <dl>
      <div>
        <dt>Bedrooms</dt>
        <dd>
          {u.beds}
          {u.corner ? ' · Corner' : ''}
        </dd>
      </div>
      <div>
        <dt>Area incl. balcony</dt>
        <dd>{u.area} m²</dd>
      </div>
      <div>
        <dt>Orientation</dt>
        <dd>{u.orientation}</dd>
      </div>
    </dl>
  )
}
function Panel({ s, send }: Controls) {
  const u = s.home,
    plan = s.mode === 'plan',
    unit = s.mode === 'unit',
    floor = s.mode === 'floor'
  const active = u.rooms.find((r) => r.id === s.room)!
  return (
    <div className="panel">
      <div className="crumbs" aria-label="Explorer steps">
        <button
          onClick={() => send({ type: 'overview' })}
          aria-current={s.mode === 'building' ? 'step' : undefined}
        >
          Building
        </button>
        <ChevronRight />
        {s.mode === 'building' ? (
          <span>Floor</span>
        ) : (
          <button onClick={() => send({ type: 'return' })} aria-current={floor ? 'step' : undefined}>
            Floor {u.floor}
          </button>
        )}
        <ChevronRight />
        <span aria-current={unit || plan ? 'step' : undefined}>Residence</span>
      </div>
      <div aria-live="polite" className="panel-title">
        <h2>{s.mode === 'building' ? 'Choose a floor' : plan ? 'Floor plan' : `Residence ${u.code}`}</h2>
        {plan && (
          <p>
            {u.code} · {u.area} m² including balcony
          </p>
        )}
      </div>
      {(unit || plan) && (
        <label className="tour-unit">
          <span>Switch residence</span>
          <select aria-label="Switch residence" value={u.code} onChange={(e) => {
            const home = homes.find((h) => h.code === e.target.value)
            if (home) send({ type: 'switch-home', home })
          }}>
            {homes.map((h) => (
              <option key={h.code} value={h.code}>{h.code} · {h.beds} bedroom{h.beds > 1 ? 's' : ''}</option>
            ))}
          </select>
        </label>
      )}
      {!unit && !plan && (
        <>
          <div className={'floors ' + (floor ? 'compact' : '')} aria-label="Choose a floor">
            {homes.map((h) => (
              <button
                key={h.code}
                aria-label={'Floor ' + h.floor + ', Residence ' + h.code}
                aria-pressed={floor && h === u}
                onClick={() => send({ type: 'select', home: h })}
              >
                <span>Floor {h.floor}</span>
                {!floor && (
                  <>
                    <span>
                      {h.code} · {h.beds} bedroom{h.beds > 1 ? 's' : ''}
                      {h.corner ? ' corner' : ''}
                    </span>
                    <ArrowUpRight />
                  </>
                )}
              </button>
            ))}
          </div>
        </>
      )}
      {(floor || unit) && (
        <>
          {floor && <Facts u={u} />}
          {unit && (
            <div className="cameras" role="group" aria-label="Camera position">
              {views.map((v) => (
                <button
                  key={v}
                  aria-pressed={s.view === v}
                  onClick={() => send({ type: 'camera', view: v })}
                >
                  {v}
                  {s.view === v ? <Check /> : <ArrowRight />}
                </button>
              ))}
            </div>
          )}
          <div className="actions">
            {floor && (
              <button className="primary" onClick={() => send({ type: 'approach' })} disabled={s.entering}>
                Step inside <ArrowRight />
              </button>
            )}
            <button className={unit ? 'primary' : 'flat'} onClick={() => send({ type: 'plan' })}>
              View floor plan <Scan />
            </button>
          </div>
        </>
      )}
      {plan && (
        <>
          <div className="dimensions">
            <label>
              Selected room
              <select
                aria-label="Selected room"
                value={active.id}
                onChange={(e) => send({ type: 'room', room: e.target.value })}
              >
                {u.rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>
            <p aria-live="polite">
              {active.w} × {active.d} m · {+(active.w * active.d).toFixed(1)} m²
            </p>
          </div>
          <button className="primary" onClick={() => send({ type: 'close' })}>
            View interior <ArrowRight />
          </button>
        </>
      )}
      {(plan || unit) && (
        <button className="flat" onClick={() => send({ type: 'return' })}>
          <ArrowLeft />
          Back to building
        </button>
      )}
      <small className="note">Illustrative plans and imagery</small>
    </div>
  )
}
function App() {
  const [s, send] = useReducer(reducer, undefined, initial)
  const [inquiry, setInquiry] = useState(false)
  const [reduced, setReduced] = useState(matchMedia('(prefers-reduced-motion:reduce)').matches)
  const open = () => setInquiry(true)
  const explorer = useRef<HTMLElement>(null)
  useEffect(() => {
    const q = matchMedia('(prefers-reduced-motion:reduce)')
    const handle = () => setReduced(q.matches)
    q.addEventListener('change', handle)
    return () => q.removeEventListener('change', handle)
  }, [])
  useLayoutEffect(() => {
    if (s.mode !== 'building' && (!location.hash || location.hash === '#residences'))
      explorer.current?.scrollIntoView({ behavior: 'instant' })
  }, [])
  useEffect(() => {
    syncURL(s)
  }, [s])
  useEffect(() => {
    if (!s.entering) return
    const id = setTimeout(() => send({ type: 'enter' }), reduced ? 0 : 720)
    return () => clearTimeout(id)
  }, [s.entering, reduced, s.home])
  const previous = useRef(s.mode)
  useLayoutEffect(() => {
    if (previous.current !== s.mode) {
      const target = explorer.current!
      if (target.getBoundingClientRect().top < 0 && matchMedia('(max-width:900px)').matches)
        target.scrollIntoView({ behavior: 'instant' })
      if (document.activeElement === document.body) target.focus({ preventScroll: true })
      previous.current = s.mode
    }
  }, [s.mode])
  return (
    <>
      <main>
        <section id="top" className={'hero' + (s.night ? ' night' : '')} aria-label="Sela Residences">
          <img
            className="daytime"
            src="/images/hero-day.webp"
            alt="The proposed limestone tower above a tree-lined street"
            fetchPriority="high"
          />
          {s.night && (
            <img
              className="nighttime"
              src="/images/hero-night.webp"
              alt="The same corner at dusk, with the interiors lit"
            />
          )}
          <Header open={open} />
          <div className="hero-copy">
            <h1>
              Find your place
              <br />
              in the <em>city.</em>
            </h1>
            <a className="primary" href="#residences">
              Explore residences <ArrowDown />
            </a>
          </div>
          <div className="hero-base">
            <Light s={s} send={send} />
            <small>Illustrative plans and imagery</small>
          </div>
        </section>
        <section id="residences" aria-label="Residence explorer" ref={explorer} tabIndex={-1}>
          <div className="explorer" data-mode={s.mode}>
            <Viewer s={s} send={send} reduced={reduced} />
            <Panel s={s} send={send} />
          </div>
        </section>
        <section id="design">
          <div className="designCopy">
            <h2>
              Life on the <em>balcony.</em>
            </h2>
            <p>
              Two metres deep, each balcony has room for a table, a pair of chairs and a garden at the edge.
              Bronze fins shade the glass, while the oak ceiling brings a softer light indoors.
            </p>
          </div>
          <figure>
            <img
              src="/images/balcony.webp"
              loading="lazy"
              width="1122"
              height="1402"
              alt="Stone table and timber chairs on the planted terrace"
            />
          </figure>
          <figure>
            <img
              src="/images/lounge.webp"
              loading="lazy"
              width="1448"
              height="1086"
              alt="Corner living room with a view through the balcony doors"
            />
          </figure>
        </section>
        <section className="end">
          <h2>Residence {s.home.code}</h2>
          <button className="primary" onClick={open}>
            Enquire about this residence <ArrowUpRight />
          </button>
        </section>
      </main>
      <footer>
        <Brand />
        <small>Illustrative plans and imagery</small>
        <a aria-label="Back to top" href="#top">
          <ArrowUp />
        </a>
      </footer>
      {inquiry && <Inquiry selected={s.home} close={() => setInquiry(false)} />}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
