import { chapter, clamp, marks, typography, veil } from './score'
import type { Studio } from './stage'

const qs = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!
const root = document.documentElement,
  story = qs('#story'),
  stage = qs('#stage'),
  host = qs('#studio')
const menu = qs('#choices'),
  choose = qs('#choose'),
  back = qs<HTMLAnchorElement>('#prev'),
  next = qs<HTMLAnchorElement>('#next')
const footer = qs('footer'),
  header = qs('header')
const steps = [...document.querySelectorAll<HTMLElement>('section')]
const tabs = [...document.querySelectorAll<HTMLAnchorElement>('.track a')]
const hashes = steps.map((s) => '#' + s.id)
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const portrait = matchMedia('(aspect-ratio < 11/10)')
let focusTarget = -1
let studio: Studio | undefined,
  active = -1,
  motion = false,
  pending = false,
  paused = false
let quiet = false,
  loop = 0,
  time = 0,
  tick = 0,
  last = -1,
  span = 1,
  version = 0
const events = new AbortController()
const listen = (el: EventTarget, event: string, cb: EventListener) =>
  el.addEventListener(event, cb, { passive: true, signal: events.signal })
const progress = () => clamp(window.scrollY / span) * 100
const duration = () => {
  root.style.setProperty('--distance', portrait.matches ? '800svh' : '990svh')
  span = story.offsetHeight - stage.offsetHeight || 1
}

function setMenu(open: boolean, focus = false) {
  menu.hidden = !open
  choose.setAttribute('aria-expanded', String(open))
  if (focus) choose.focus({ preventScroll: true })
}

function navigate(hash: string, smooth = false, focus = false) {
  const i = hashes.indexOf(hash)
  const dest = i === -1 ? footer : steps[i]
  const y = motion && i !== -1 ? (marks[i] / 100) * span : dest.offsetTop + (i === -1 ? 0 : story.offsetTop)
  focusTarget = -1
  window.scrollTo({ top: y, behavior: smooth && motion ? 'smooth' : 'instant' })
  if (focus) {
    const h = dest.querySelector('h1,h2') as HTMLElement
    if (i === -1 || !motion) h.focus({ preventScroll: true })
    else focusTarget = i
  }
  invalidate()
}
function text(p: number) {
  const index = chapter(p)
  header.style.setProperty('--veil', String(veil(p)))
  steps.forEach((el, i) => {
    const { alpha, offset } = studio ? typography(i, p) : { alpha: i === index ? 1 : 0, offset: 0 }
    el.style.visibility = alpha > 0.001 ? 'visible' : 'hidden'
    el.style.opacity = alpha.toFixed(3)
    el.inert = alpha < 0.3
    el.classList.toggle('current', i === index)
    const block = el.lastElementChild as HTMLElement
    block.style.transform = 'translate3d(0,' + offset + 'svh,0)'
  })
  if (active !== index) {
    active = index
    tabs.forEach((t, i) =>
      i === index ? t.setAttribute('aria-current', 'step') : t.removeAttribute('aria-current'),
    )
    qs('#count').textContent = String(index + 1).padStart(2, '0')
    qs('.track').style.setProperty('--progress', ((index + 1) * 100) / steps.length + '%')
    back.href = hashes[Math.max(0, index - 1)]
    next.href = hashes[index + 1] ?? '#perbandingan'
    back.tabIndex = index ? 0 : -1
    back.setAttribute('aria-disabled', String(!index))
    qs('.rail').style.setProperty('--accent', getComputedStyle(steps[index]).getPropertyValue('--accent'))
  }
}

function releaseHeader() {
  const beyond = Math.max(0, scrollY - (motion ? span : story.offsetHeight - innerHeight))
  header.style.transform = beyond ? 'translateY(-' + Math.min(beyond, 240) + 'px)' : ''
  header.inert = beyond >= 150
}
function frame(now: number) {
  loop = 0
  if (!motion || paused || document.hidden) return
  const p = progress()
  if (p !== last) {
    text(p)
    pending = true
    last = p
  }
  // Wait until the target is visible and no longer inert. The browser may
  // emit scrollend before the final requestAnimationFrame.
  if (focusTarget >= 0 && Math.abs(marks[focusTarget] - p) < 0.1) {
    steps[focusTarget].querySelector<HTMLElement>('h1,h2')!.focus({ preventScroll: true })
    focusTarget = -1
  }
  if (studio && !pending && tick > 0 && now - tick > 150) quiet = true
  if (studio && scrollY <= span + 1 && (pending || (!quiet && now - tick > (portrait.matches ? 49 : 32)))) {
    if (!pending && p < 88) time += Math.min(65, now - tick) * 0.001
    tick = now
    studio.draw(p, time)
    if (studio.invalid()) {
      fallback()
      return
    }
    pending = false
  }
  if (studio && !quiet && p < 88) loop = requestAnimationFrame(frame)
}
function invalidate() {
  pending = true
  if (motion && !paused && !loop && !document.hidden) loop = requestAnimationFrame(frame)
}
function stop() {
  cancelAnimationFrame(loop)
  loop = 0
  last = -1
}
function fallback() {
  version++
  const index = motion ? chapter(progress()) : 0
  const bottom = motion && scrollY > span
  const was = motion
  motion = false
  stop()
  header.style.removeProperty('--veil')
  studio?.dispose()
  studio = undefined
  host.replaceChildren()
  root.classList.remove('motion', 'ready', 'primed')
  steps.forEach((s) => {
    s.inert = false
    s.classList.remove('current')
    s.removeAttribute('style')
    s.lastElementChild!.removeAttribute('style')
    s.querySelector('img')!.loading = 'eager'
  })
  if (was) navigate(bottom ? '#perbandingan' : hashes[index])
  releaseHeader()
}
async function setup(initial = false) {
  if (reduce.matches) {
    fallback()
    return
  }
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
  })
  if (!gl) {
    fallback()
    return
  }
  const key = ++version
  const prev = initial
    ? location.hash
    : footer.getBoundingClientRect().top <= innerHeight * 0.5
      ? '#perbandingan'
      : hashes[steps.findLastIndex((e) => e.getBoundingClientRect().top <= innerHeight * 0.5)]
  motion = true
  root.classList.add('motion')
  duration()
  if (hashes.includes(prev) || prev === '#perbandingan') navigate(prev)
  text(progress())
  root.classList.remove('primed')
  releaseHeader()
  try {
    const { start } = await import('./stage')
    if (key !== version) return
    const ready = await start(host, fallback, gl)
    if (key !== version) {
      ready.dispose()
      return
    }
    if (progress() > 28) await ready.prepare()
    if (key !== version) {
      ready.dispose()
      return
    }
    studio = ready
    studio.draw(progress(), 0)
    if (studio.invalid()) {
      fallback()
      return
    }
    last = -1
    root.classList.add('ready')
    invalidate()
    requestAnimationFrame(() => {
      if (key === version) void ready.prepare().then(invalidate)
    })
  } catch (err) {
    if (key === version) {
      console.warn('Mode gambar aktif.', err)
      fallback()
    }
  }
}

choose.addEventListener('click', () => setMenu(menu.hidden), { signal: events.signal })
document.addEventListener(
  'click',
  (event) => {
    const el = event.target as Element
    if (!el.closest('#choose')) setMenu(false)
    const a = el.closest<HTMLAnchorElement>('a[href^="#"]')
    if (!a || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    if (a.getAttribute('aria-disabled') === 'true') {
      event.preventDefault()
      return
    }
    const hash = a.hash
    if (!hashes.includes(hash) && hash !== '#perbandingan') return
    event.preventDefault()
    if (hash !== location.hash) history.pushState(null, '', hash)
    navigate(hash, true, !a.closest('.rail'))
  },
  { signal: events.signal },
)
listen(document, 'keydown', (e) => {
  if ((e as KeyboardEvent).key === 'Escape' && !menu.hidden) setMenu(false, true)
})
listen(document, 'focusin', (e) => {
  if (!(e.target as Element).closest('header')) setMenu(false)
})
for (const type of ['wheel', 'touchstart', 'pointerdown'])
  listen(window, type, () => {
    focusTarget = -1
  })
listen(window, 'hashchange', () => navigate(location.hash || hashes[0]))
listen(window, 'scroll', () => {
  if (!menu.hidden) setMenu(false)
  releaseHeader()
  invalidate()
})
listen(document, 'visibilitychange', () => (document.hidden ? stop() : invalidate()))
listen(reduce, 'change', () => void setup())
listen(window, 'pageshow', () => {
  paused = false
  invalidate()
})
listen(window, 'pagehide', (e) => {
  stop()
  paused = true
  if (!(e as PageTransitionEvent).persisted) {
    version++
    studio?.dispose()
    events.abort()
    observer.disconnect()
    entrance.disconnect()
  }
})
host.addEventListener('webglcontextlost', () => fallback(), { capture: true, signal: events.signal })
const observer = new ResizeObserver(() => {
  if (!motion) return
  const p = progress(),
    old = span
  duration()
  if (old !== span && p < 100) window.scrollTo({ top: (span * p) / 100, behavior: 'instant' })
  studio?.resize()
  invalidate()
})
// The footer is outside the sticky stage. Animate only when the item enters
// the viewport, with no scroll handler or animation loop of its own.
const entrance = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    entry.target.classList.toggle('entered', entry.isIntersecting)
  }
})
footer.querySelectorAll('h2, .taste').forEach((el) => entrance.observe(el))
observer.observe(stage)
void setup(true)
