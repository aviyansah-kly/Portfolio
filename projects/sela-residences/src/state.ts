import { homes, seven, type Home, type Viewpoint } from './homes'
export const views: Viewpoint[] = ['Living room', 'Balcony', 'Bedroom']
export type State = {
  mode: 'building' | 'floor' | 'unit' | 'plan'
  home: Home
  night: boolean
  view: Viewpoint
  cut: boolean
  room: string
  zoom: number
  entering: boolean
}
export function initial(): State {
  const q = new URLSearchParams(location.search)
  const home = homes.find((h) => q.get('unit') === h.code)
  const m = q.get('view')
  return {
    home: home || seven,
    mode: !home ? 'building' : m === 'building' ? 'floor' : m === 'inside' ? 'unit' : 'plan',
    night: q.get('light') === 'night',
    cut: m !== 'plan' || q.get('cut') === '1',
    view: views.find((_, i) => String(i) === q.get('camera')) || views[0],
    zoom: 1,
    room: home?.rooms.find((r) => r.id === q.get('room'))?.id || '',
    entering: false,
  }
}
export function syncURL(s: State) {
  const url = new URL(location.href),
    q = url.searchParams
  for (const k of ['unit', 'view', 'camera', 'light', 'cut', 'room']) q.delete(k)
  if (s.mode !== 'building') q.set('unit', s.home.code)
  if (s.night) q.set('light', 'night')
  if (s.mode === 'floor') q.set('view', 'building')
  if (s.mode === 'unit' || s.mode === 'plan') {
    if (s.mode === 'unit') q.set('view', 'inside')
    else if (!s.cut) q.set('view', 'plan')
    if (s.view !== views[0]) q.set('camera', String(views.indexOf(s.view)))
    if (s.mode === 'plan' && s.room) q.set('room', s.room)
  }
  history.replaceState(null, '', url)
}
export type Action =
  | { type: 'select'; home: Home }
  | { type: 'light'; night: boolean }
  | { type: 'camera'; view: Viewpoint }
  | { type: 'room'; room: string }
  | { type: 'zoom'; by: number }
  | { type: 'cut'; cut: boolean }
  | { type: 'inside' | 'approach' | 'enter' | 'return' | 'plan' }
export function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'select':
      return {
        ...s,
        home: a.home,
        mode: s.mode === 'unit' && !s.entering ? 'unit' : 'plan',
        view: s.mode === 'unit' ? s.view : views[0],
        entering: false,
        room: s.home === a.home ? s.room : '',
        cut: s.mode === 'plan' ? s.cut : true,
        zoom: 1,
      }
    case 'light':
      return { ...s, night: a.night }
    case 'inside':
      return { ...s, mode: 'unit', entering: false, zoom: 1 }
    case 'approach':
      return { ...s, entering: s.mode !== 'unit' }
    case 'enter':
      return s.entering ? { ...s, entering: false, mode: 'unit' } : s
    case 'camera':
      return { ...s, view: a.view }
    case 'return':
      return { ...s, mode: s.mode === 'building' ? 'building' : 'floor', entering: false, zoom: 1 }
    case 'plan':
      return { ...s, mode: 'plan', entering: false, cut: false, zoom: 1, room: s.room || 'living' }
    case 'room':
      return !a.room || s.home.rooms.some((r) => r.id === a.room) ? { ...s, room: a.room } : s
    case 'cut':
      return { ...s, mode: 'plan', cut: a.cut, entering: false, zoom: 1 }
    case 'zoom':
      return { ...s, zoom: Math.max(1, Math.min(2.5, s.zoom + a.by)) }
  }
}
