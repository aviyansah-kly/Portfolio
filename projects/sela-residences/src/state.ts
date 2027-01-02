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
  const q = new URLSearchParams(location.search),
    home = homes.find((h) => q.get('unit') === h.code)
  const m = q.get('view'),
    inside = views.find((v, i) => String(i) === q.get('camera'))
  return {
    home: home || seven,
    mode: !home ? 'building' : m === 'plan' ? 'plan' : m === 'inside' ? 'unit' : 'floor',
    night: q.get('light') === 'night',
    cut: q.get('cut') === '1',
    view: inside || views[0],
    zoom: 1,
    room: home?.rooms.find((r) => r.id === q.get('room'))?.id || 'living',
    entering: false,
  }
}
export function syncURL(s: State) {
  const url = new URL(location.href),
    q = url.searchParams
  for (const k of ['unit', 'view', 'camera', 'light', 'cut', 'room']) q.delete(k)
  if (s.mode !== 'building') q.set('unit', s.home.code)
  if (s.night) q.set('light', 'night')
  if (s.mode === 'unit' || s.mode === 'plan') {
    q.set('view', s.mode === 'plan' ? 'plan' : 'inside')
    if (s.view !== views[0]) q.set('camera', String(views.indexOf(s.view)))
  }
  if (s.mode === 'plan') {
    q.set('room', s.room)
    if (s.cut) q.set('cut', '1')
  }
  history.replaceState(null, '', url)
}
export type Action =
  | { type: 'select' | 'switch-home'; home: Home }
  | { type: 'chapter'; index: number }
  | { type: 'light'; night: boolean }
  | { type: 'camera'; view: Viewpoint }
  | { type: 'room'; room: string }
  | { type: 'zoom'; by: number }
  | { type: 'cut'; cut: boolean }
  | { type: 'overview' | 'approach' | 'enter' | 'return' | 'plan' | 'close' }
export function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'switch-home':
    case 'select':
      return {
        ...s,
        mode: a.type === 'switch-home' && (s.mode === 'unit' || s.mode === 'plan') ? s.mode : 'floor',
        home: a.home,
        view: views[0],
        entering: false,
        room: 'living',
        cut: false,
        zoom: 1,
      }
    case 'chapter':
      return { ...s, mode: a.index === 2 ? 'plan' : a.index === 1 ? 'unit' : 'floor', entering: false }
    case 'light':
      return { ...s, night: a.night }
    case 'overview':
      return { ...s, mode: 'building', entering: false }
    case 'approach':
      return { ...s, entering: true }
    case 'enter':
      return s.entering ? { ...s, entering: false, mode: 'unit' } : s
    case 'camera':
      return { ...s, view: a.view }
    case 'return':
      return { ...s, mode: 'floor', entering: false }
    case 'plan':
      return { ...s, mode: 'plan', entering: false, cut: false, zoom: 1 }
    case 'close':
      return { ...s, mode: 'unit' }
    case 'room':
      return s.home.rooms.some((r) => r.id === a.room) ? { ...s, room: a.room } : s
    case 'cut':
      return { ...s, cut: a.cut, zoom: 1 }
    case 'zoom':
      return { ...s, zoom: Math.max(1, Math.min(2.5, s.zoom + a.by)) }
  }
}
