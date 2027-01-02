import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  Copy,
  X,
  Check,
  Scan,
} from 'lucide-react'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import './style.css'
import { Viewer, type Controls } from './Viewer'
import { homes, type Home } from './homes'
import { initial, reducer, syncURL, views } from './state'

function Brand() {
  return (
    <div className="brand" aria-label="Sela Residences">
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
    </div>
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
              <option key={h.code} value={h.code}>{h.code} · {h.beds} bed{h.beds > 1 ? 's' : ''}</option>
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
                      {h.code} · {h.corner ? `${h.beds}-bedroom corner` : `${h.beds} bedroom${h.beds > 1 ? 's' : ''}`}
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
const chapters = ['Building', 'Interior', 'Floor plan'] as const

function App() {
  const [s, send] = useReducer(reducer, undefined, initial)
  const [inquiry, setInquiry] = useState(false)
  const [reduced, setReduced] = useState(matchMedia('(prefers-reduced-motion:reduce)').matches)
  const explorer = useRef<HTMLElement>(null)
  const step = s.mode === 'plan' ? 2 : s.mode === 'unit' ? 1 : 0
  const input = useRef({ step, zoom: s.zoom, inquiry })
  useLayoutEffect(() => {
    input.current = { step, zoom: s.zoom, inquiry }
  }, [step, s.zoom, inquiry])

  function go(next: number) {
    if (next >= 0 && next <= 2 && next !== input.current.step)
      send({ type: 'chapter', index: next })
  }

  useEffect(() => {
    const q = matchMedia('(prefers-reduced-motion:reduce)')
    const handle = () => setReduced(q.matches)
    q.addEventListener('change', handle)
    return () => q.removeEventListener('change', handle)
  }, [])
  useEffect(() => { syncURL(s) }, [s])
  useEffect(() => {
    if (!s.entering) return
    const id = setTimeout(() => send({ type: 'enter' }), reduced ? 0 : 720)
    return () => clearTimeout(id)
  }, [s.entering, reduced, s.home])

  useEffect(() => {
    const node = explorer.current!
    let last = 0, direction = 0, distance = 0, consumed = false
    let finger: { x: number; y: number; id: number } | null = null
    const keepGesture = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return false
      if (target.closest('dialog, select, input, textarea, [contenteditable]')) return true
      if (target.closest('.drawing') && input.current.zoom > 1) return true
      const panel = target.closest('.panel')
      return !!panel && panel.scrollHeight > panel.clientHeight + 2
    }
    function wheel(e: WheelEvent) {
      if (input.current.inquiry || e.ctrlKey || e.metaKey || keepGesture(e.target)) return
      const { deltaX: x, deltaY: y, deltaMode: mode } = e
      if (!y || Math.abs(x) >= Math.abs(y)) return
      e.preventDefault()
      const now = performance.now()
      const sign = Math.sign(y)
      if (now - last > 260 || sign !== direction) { consumed = false; distance = 0 }
      direction = sign
      last = now
      if (consumed) return
      distance += Math.abs(y) * (mode === 1 ? 16 : mode === 2 ? innerHeight : 1)
      if (distance < 36) return
      consumed = true
      go(input.current.step + sign)
    }
    function touchStart(e: TouchEvent) {
      const t = e.touches[0]
      finger = !input.current.inquiry && e.touches.length === 1 && !keepGesture(e.target)
        ? { x: t.clientX, y: t.clientY, id: t.identifier } : null
    }
    function touchEnd(e: TouchEvent) {
      if (!finger) return
      const t = Array.from(e.changedTouches).find((item) => item.identifier === finger?.id)
      const start = finger
      finger = null
      if (!t) return
      const y = start.y - t.clientY
      if (Math.abs(y) > 44 && Math.abs(y) > 1.25 * Math.abs(t.clientX - start.x))
        go(input.current.step + Math.sign(y))
    }
    function touchCancel() { finger = null }
    function key(e: KeyboardEvent) {
      if (input.current.inquiry || e.altKey || e.ctrlKey || e.metaKey || keepGesture(e.target)) return
      if (e.target instanceof Element && e.target.closest('button, a, [role="button"]')) return
      const advance = ['ArrowDown', 'PageDown'].includes(e.key)
      const back = ['ArrowUp', 'PageUp'].includes(e.key)
      if (advance || back) {
        e.preventDefault()
        if (!e.repeat) go(input.current.step + (advance ? 1 : -1))
      }
    }
    node.addEventListener('wheel', wheel, { passive: false })
    node.addEventListener('touchstart', touchStart, { passive: true })
    node.addEventListener('touchend', touchEnd, { passive: true })
    node.addEventListener('touchcancel', touchCancel, { passive: true })
    window.addEventListener('keydown', key)
    return () => {
      node.removeEventListener('wheel', wheel)
      node.removeEventListener('touchstart', touchStart)
      node.removeEventListener('touchend', touchEnd)
      node.removeEventListener('touchcancel', touchCancel)
      window.removeEventListener('keydown', key)
    }
  }, [])

  const previous = useRef(s.mode)
  useLayoutEffect(() => {
    if (previous.current !== s.mode && document.activeElement === document.body)
      explorer.current?.focus({ preventScroll: true })
    previous.current = s.mode
  }, [s.mode])
  return (
    <>
      <main id="residences" className="experience" aria-label="Residence explorer" ref={explorer} tabIndex={-1}>
        <header className="tour-header">
          <Brand />
          <span className="tour-header-label">Residence explorer</span>
          <button className="outline" onClick={() => setInquiry(true)}>
            Inquire <ArrowUpRight />
          </button>
        </header>
        <div className="explorer" data-mode={s.mode}>
          <Viewer s={s} send={send} reduced={reduced} />
          <Panel s={s} send={send} />
        </div>
        <footer className="tour-footer">
          <div className="tour-steps" role="group" aria-label="Tour chapters">
            {chapters.map((label, i) => (
              <button key={label} aria-current={step === i ? 'step' : undefined} onClick={() => go(i)}>
                <span className="chapter-no">0{i + 1}</span>{label}
              </button>
            ))}
          </div>
          <span className="tour-hint">
            {step === 2 ? 'Scroll up to revisit' : 'Scroll or swipe to explore'}
          </span>
        </footer>
      </main>
      {inquiry && <Inquiry selected={s.home} close={() => setInquiry(false)} />}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
