import { useLayoutEffect, useRef, useState, type ReactNode, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, Move3d, X } from 'lucide-react'
import { homes, type Home, type Viewpoint } from './homes'
import type { Controls } from './Viewer'
import './dialogs.css'

type Close = { close: () => void }
function Modal({
  name,
  close,
  children,
  step,
}: Close & { name: 'design' | 'inquiry'; children: ReactNode; step?: (direction: number) => void }) {
  const node = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const modal = node.current!
    modal.showModal()
    return () => modal.close()
  }, [])
  return (
    <dialog
      ref={node}
      className={name + '-dialog'}
      aria-labelledby={name + '-title'}
      onClick={(e) => {
        if (e.target === node.current) close()
      }}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onKeyDown={(e) => {
        if (!step || e.altKey || e.metaKey || e.ctrlKey) return
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault()
          e.stopPropagation()
          step(e.key === 'ArrowRight' ? 1 : -1)
        }
      }}
    >
      <button className="cross" type="button" aria-label={'Close ' + name} onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  )
}

const address = 'aviyansah@gmail.com'
function compose(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  const form = event.currentTarget
  const data = new FormData(form)
  const value = (k: string) => String(data.get(k) || '').trim()
  const home = homes.find((h) => h.code === value('residence'))!
  const subject = 'Website project enquiry — Sela ' + home.code
  const message = [
    'Hi Avi,',
    '',
    'I’d like to discuss an interactive website for my project.',
    '',
    value('project'),
    '',
    'Design reference: Sela Residences ' + home.code + ' · Floor ' + home.floor,
    '',
    value('name'),
    value('email'),
  ].join('\r\n')
  window.location.assign(
    'mailto:' +
      address +
      '?subject=' +
      encodeURIComponent(subject) +
      '&body=' +
      encodeURIComponent(message),
  )
}
export function Inquiry({ selected, close }: Close & { selected: Home }) {
  return (
    <Modal name="inquiry" close={close}>
      <form className="form" onSubmit={compose}>
        <div className="form-head">
          <h2 id="inquiry-title">
            Want a website <br />
            <em>like this?</em>
          </h2>
          <p>Tell me about your project and the experience you’d like to create.</p>
        </div>
        <div className="contact-fields">
          <label>
            Your name
            <input
              type="text"
              name="name"
              placeholder="Full name"
              autoComplete="name"
              maxLength={80}
              pattern=".*\S.*"
              required
            />
          </label>
          <label>
            Email address
            <input
              type="email"
              name="email"
              placeholder="you@company.com"
              autoComplete="email"
              maxLength={120}
              required
            />
          </label>
        </div>
        <label>
          Residence reference
          <span className="select-wrap">
            <select name="residence" defaultValue={selected.code}>
              {homes.map((h) => (
                <option key={h.code} value={h.code}>
                  {h.code} · Floor {h.floor} · {h.beds} bedroom{h.beds > 1 ? 's' : ''}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden="true" />
          </span>
        </label>
        <label>
          Your project
          <textarea
            rows={3}
            name="project"
            maxLength={600}
            placeholder="What are you building? Share your goals, timeline or a link."
            required
            onChange={(e) =>
              e.currentTarget.setCustomValidity(
                e.currentTarget.value.trim() ? '' : 'Please describe your project.',
              )
            }
          />
        </label>
        <button type="submit" className="primary">
          Contact Avi Yansah <ArrowUpRight />
        </button>
        <p className="delivery">
          Review and send in your email app.
          <br />
          <a href={'mailto:' + address}>{address}</a>
        </p>
      </form>
    </Modal>
  )
}

const studies: { name: Viewpoint; image: string; alt: string; title: string; em: string; text: string }[] =
  [
    {
      name: 'Balcony',
      image: 'balcony',
      alt: 'An oak soffit above a shaded table and planters overlooking the trees',
      title: 'Life on the',
      em: 'balcony.',
      text: 'Two metres of depth leave room for breakfast outdoors. Bronze fins shade the glass, while a planted edge frames the view over the trees.',
    },
    {
      name: 'Living room',
      image: 'lounge',
      alt: 'Late afternoon sunlight falling across pale upholstery and a stone table',
      title: 'A room that',
      em: 'opens out.',
      text: 'The oak ceiling continues past the sliding doors. With the glass drawn back, the living room and terrace share a view of the city.',
    },
    {
      name: 'Bedroom',
      image: 'bedroom',
      alt: 'A walnut wall and upholstered bed beside the planted terrace',
      title: 'A softer end',
      em: 'to the day.',
      text: 'Walnut behind the bed gives the room a warm centre. Sheer curtains filter the last light, with the balcony garden just beyond.',
    },
  ]
export function Design({ s, send, close, inquire }: Controls & Close & { inquire: () => void }) {
  const [index, choose] = useState(s.mode === 'unit' ? studies.findIndex((t) => t.name === s.view) : 0)
  const current = studies[index]
  const touch = useRef<[number, number] | null>(null)
  function step(direction: number) {
    choose((i) => (i + direction + studies.length) % studies.length)
  }
  function visit() {
    close()
    send({ type: 'camera', view: current.name })
    send({ type: 'inside' })
  }
  return (
    <Modal name="design" close={close} step={step}>
      <div className="study">
        <figure
          className="study-photo"
          onTouchStart={(e) => {
            const p = e.touches[0]
            touch.current = e.touches.length === 1 ? [p.clientX, p.clientY] : null
          }}
          onTouchCancel={() => {
            touch.current = null
          }}
          onTouchEnd={(e) => {
            const start = touch.current
            touch.current = null
            if (!start) return
            const { clientX, clientY } = e.changedTouches[0]
            const delta = clientX - start[0]
            if (Math.abs(delta) > 50 && Math.abs(delta) > Math.abs(clientY - start[1]) * 1.35)
              step(delta > 0 ? -1 : 1)
          }}
        >
          {studies.map((t, i) => (
            <img
              key={t.image}
              className={i === index ? 'current' : ''}
              src={'/images/' + t.image + '.webp'}
              alt={t.alt}
              aria-hidden={i !== index}
              draggable="false"
              fetchPriority={i === index ? 'high' : 'low'}
            />
          ))}
          <div className="study-controls" role="group" aria-label="Design gallery">
            <button type="button" aria-label="Previous image" onClick={() => step(-1)}>
              <ArrowLeft />
            </button>
            <span>
              0{index + 1} <i /> 0{studies.length}
            </span>
            <button type="button" aria-label="Next image" onClick={() => step(1)}>
              <ArrowRight />
            </button>
          </div>
        </figure>
        <section className="study-info">
          <nav aria-label="Design details" className="samples">
            {studies.map((t, i) => (
              <button
                key={t.image}
                type="button"
                aria-pressed={i === index}
                aria-label={t.name}
                onClick={() => choose(i)}
              >
                <img src={'/images/' + t.image + '.webp'} alt="" />
              </button>
            ))}
          </nav>
          <div aria-live="polite" aria-atomic="true">
            <div key={current.image} className="caption">
              <h2 id="design-title">
                {current.title} <em>{current.em}</em>
              </h2>
              <p>{current.text}</p>
            </div>
          </div>
          <div className="study-actions">
            <button
              className="primary"
              onClick={visit}
              aria-label={'Visit ' + current.name + ' in residence ' + s.home.code}
            >
              <Move3d /> Visit {current.name.toLowerCase()} · {s.home.code}
            </button>
            <button
              className="project-link"
              onClick={() => {
                close()
                inquire()
              }}
            >
              Discuss your project <ArrowUpRight />
            </button>
          </div>
        </section>
      </div>
    </Modal>
  )
}
