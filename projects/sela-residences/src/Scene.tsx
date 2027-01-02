import { useEffect, useLayoutEffect, useMemo, useRef, Suspense, lazy, memo, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import * as T from 'three'
import { buildExterior } from './exterior'
import { south } from './homes'
import { project, type Angle } from './projection'
import type { State } from './state'
import { disposeModel } from './world'
import { lighting } from './lights'
const Suite = lazy(() => import('./Suite'))
type ElementRef = RefObject<HTMLDivElement | null>
type Props = {
  angle: Angle
  s: State
  low: boolean
  reduced: boolean
  root: ElementRef
  plate: ElementRef
  ready: () => void
  fail: () => void
}

export function Model({ group }: { group: T.Group }) {
  useEffect(() => () => disposeModel(group), [group])
  return <primitive object={group} />
}
function Shell({ night }: { night: boolean }) {
  const model = useMemo(() => buildExterior(night, true), [night])
  return <Model group={model} />
}
const smooth = (from: number, to: number, x: number) => T.MathUtils.smoothstep(x, from, to)
const mix = T.MathUtils.lerp
type Shot = 'street' | 'cut' | 'paper' | 'inside' | 'balcony'
function Stage({ s, angle, reduced, root, plate, ready, fail }: Props) {
  const gl = useThree((g) => g.gl)
  const invalidate = useThree((g) => g.invalidate)
  const u = s.home,
    inside = s.mode === 'unit'
  const shot: Shot = s.entering
    ? 'balcony'
    : inside
      ? 'inside'
      : s.mode === 'plan'
        ? s.cut
          ? 'cut'
          : 'paper'
        : 'street'
  const lights = useMemo(() => lighting(s.night, true, false), [s.night])
  const cam = useRef<T.PerspectiveCamera>(null)
  const tower = useRef<T.Group>(null)
  const suite = useRef<T.Group>(null)
  const signalled = useRef(false)
  const frame = useRef({ w: 0, x: 0, y: 0 })
  const everSelected = useRef(shot !== 'street')
  const previous = useRef({ shot, u })
  const settled = useRef(0)
  useLayoutEffect(() => {
    settled.current = inside && !reduced ? performance.now() + 680 : 0
    invalidate()
  }, [inside, u, s.view, reduced, invalidate])
  const progress = useRef(shot === 'street' ? 0 : 1)
  const motion = useRef({ from: progress.current, to: progress.current, time: -1, ms: 0, swap: 0 })
  useEffect(
    () => () =>
      lights.traverse((l) => {
        if (l instanceof T.DirectionalLight) l.shadow.dispose()
      }),
    [lights],
  )
  useLayoutEffect(() => {
    gl.toneMappingExposure = s.night ? 1.1 : 1.02
    invalidate()
  }, [gl, s.night, s.view, angle, invalidate])
  useEffect(() => {
    const canvas = gl.domElement
    const onLoss = (e: Event) => {
      e.preventDefault()
      fail()
    }
    canvas.addEventListener('webglcontextlost', onLoss)
    return () => canvas.removeEventListener('webglcontextlost', onLoss)
  }, [gl, fail])
  useLayoutEffect(() => {
    const box = root.current!,
      map = plate.current!
    const measure = () => {
      const bounds = box.getBoundingClientRect(),
        rect = map.getBoundingClientRect()
      frame.current = {
        w: rect.width,
        x: rect.left + rect.width / 2 - bounds.left - bounds.width / 2,
        y: rect.top + rect.height / 2 - bounds.top - bounds.height / 2,
      }
      invalidate()
    }
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    observer.observe(map)
    measure()
    return () => observer.disconnect()
  }, [root, plate, invalidate, shot])
  // Transitions start from the last frame, including a reversal during extraction.
  useLayoutEffect(() => {
    const last = previous.current
    const swap =
      last.u !== u && last.shot === 'cut' && shot === 'cut' ? (u.level > last.u.level ? 1 : -1) : 0
    const to = shot === 'street' ? 0 : shot === 'balcony' ? (last.shot === 'street' ? 0.37 : 0.535) : 1
    const from = progress.current
    const jump =
      reduced ||
      shot === 'inside' ||
      shot === 'paper' ||
      last.shot === 'inside' ||
      (last.shot === 'paper' && shot === 'cut') ||
      !signalled.current
    const ms = jump
      ? 0
      : swap
        ? 780
        : shot === 'balcony'
          ? 765
          : Math.round((to === 0 ? 1330 : 1740) * Math.abs(to - from))
    motion.current = { from, to, time: -1, ms, swap: jump ? 0 : swap }
    if (shot !== 'street') everSelected.current = true
    previous.current = { shot, u }
    if (root.current) root.current.dataset.flight = ms ? (swap ? 'switch' : 'move') : 'idle'
    invalidate()
  }, [shot, u, reduced, invalidate, root])
  useFrame(({ size }) => {
    const lens = cam.current,
      shell = tower.current,
      home = suite.current,
      viewer = root.current
    if (!lens || !shell || !home || !viewer || frame.current.w === 0) return
    const m = motion.current
    const now = performance.now()
    if (m.time < 0) m.time = now
    const t = m.ms ? Math.min(1, (now - m.time) / m.ms) : 1
    const k = t * t * (3 - 2 * t)
    const p = m.swap ? 1 : mix(m.from, m.to, k)
    progress.current = p
    const W = size.width,
      H = size.height
    lens.clearViewOffset()
    lens.aspect = W / H
    if (inside) {
      shell.visible = false
      home.visible = true
      const pose = u.cameras[s.view]
      const forward = new T.Vector3(...pose.aim).sub(new T.Vector3(...pose.eye)).normalize()
      const yaw = Math.atan2(forward.x, forward.z) + angle.turn
      const pitch = Math.asin(forward.y) + angle.tilt
      const remain = Math.max(0, (settled.current - now) / 680)
      const lean = 0.24 * Math.sin(angle.turn)
      if (remain > 0) invalidate()
      lens.position
        .set(...pose.eye)
        .add(new T.Vector3(forward.z * lean, 0.036 * Math.sin(angle.tilt), -forward.x * lean))
      lens.position.addScaledVector(forward, 0.165 * remain ** 3)
      lens.lookAt(
        lens.position
          .clone()
          .add(
            new T.Vector3(
              Math.sin(yaw) * Math.cos(pitch),
              Math.sin(pitch),
              Math.cos(yaw) * Math.cos(pitch),
            ),
          ),
      )
      const portrait = T.MathUtils.clamp((1.12 - W / H) * 1.6, 0, 1)
      lens.fov = pose.fov + portrait * (s.view === 'Bedroom' ? 18 : 24)
      if (H > W) lens.setViewOffset(W, H, 0, H * 0.114, W, H)
      lens.updateProjectionMatrix()
    } else {
      const {
        focus: aim,
        span: spanX,
        yaw: endYaw,
        elevation: endElevation,
        distance: radius,
      } = project(u, angle)
      const { x, y, w } = frame.current
      // Shift the building back in the residence's coordinate frame. The front
      // face begins at the real balcony and releases the furnished floor plate.
      const pull = smooth(0.25, 0.81, p)
      const travel = (u.depth + 14) * pull
      shell.position.set(-u.x, -u.level, u.depth - south - travel)
      shell.visible = p > 0.08 && p < 0.84 && !m.swap
      home.visible = p > 0.25 && shot !== 'paper'
      const climb = smooth(0.33, 0.98, p)
      const approach = smooth(0, 0.41, p)
      const shift = m.swap * (1 - k)
      const yaw = -0.53 + 0.86 * smooth(0.26, 0.76, p) + (endYaw - 0.33) * smooth(0.68, 1, p) + shift * 0.38
      const startAngle = Math.atan2(9 - u.level - 1.5, 61)
      const elevation = mix(mix(startAngle, 0.09, approach), endElevation, climb) - Math.abs(shift) * 0.3
      const focus = new T.Vector3(
        aim[0],
        mix(1.5, aim[1], climb),
        mix(u.depth + 2, aim[2], smooth(0.29, 0.72, p)),
      )
      const fit = (spanX * H) / w
      const mid = Math.max(11.2, (u.width * 1.4 * H) / W)
      const span =
        Math.exp(mix(mix(Math.log(54), Math.log(mid), approach), Math.log(fit), smooth(0.43, 1, p))) *
        (1 + Math.abs(shift) * 0.52)
      lens.fov = mix(45, T.MathUtils.radToDeg(2 * Math.atan((fit * 0.5) / radius)), climb)
      const distance = (span * 0.5) / Math.tan(T.MathUtils.degToRad(lens.fov / 2))
      lens.position.setFromSphericalCoords(distance, Math.PI / 2 - elevation, yaw).add(focus)
      lens.lookAt(focus)
      const center = smooth(0.35, 0.93, p)
      lens.setViewOffset(W, H, -x * center - shift * w * 0.76, -y * center + shift * w * 0.35, W, H)
      // The street poster stays above the mesh until its camera starts to rise.
      const alpha = 1 - smooth(0.19, 0.28, p)
      viewer.style.setProperty('--street-alpha', String(alpha))
      viewer.style.setProperty('--street-zoom', String(1 + 2.2 * approach))
      viewer.style.setProperty('--recenter', String(smooth(0.02, 0.29, p)))
      viewer.style.setProperty('--garden-zoom', String(1 + 0.62 * (1 - climb) + Math.abs(shift) * 0.17))
      viewer.style.setProperty('--garden-rotate', (1 - climb) * -11 + shift * 5 + 'deg')
      viewer.style.setProperty('--haze', String(1 - smooth(0.27, 0.63, p)))
    }
    if (t < 1) invalidate()
    else {
      if (viewer.dataset.flight !== 'idle') viewer.dataset.flight = 'idle'
      const rendered = [u.code, shot, s.view, s.night ? 'night' : 'day'].join('/')
      if (viewer.dataset.scene !== rendered) viewer.dataset.scene = rendered
    }
    if (!signalled.current) {
      signalled.current = true
      requestAnimationFrame(ready)
    }
  })
  return (
    <>
      <primitive object={lights} />
      <PerspectiveCamera makeDefault ref={cam} near={0.045} far={380} />
      <group ref={tower}>{!inside && <Shell night={s.night} />}</group>
      <group ref={suite}>{(shot !== 'street' || everSelected.current) && <Suite s={s} />}</group>
    </>
  )
}
function Scene(p: Props) {
  return (
    <Canvas
      frameloop="demand"
      shadows={p.low ? false : 'soft'}
      dpr={p.low ? [0.8, 1] : [1, 1.6]}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: p.low ? 'low-power' : 'high-performance',
        toneMapping: T.ACESFilmicToneMapping,
      }}
      style={{ touchAction: 'pan-y' }}
    >
      <Suspense fallback={null}>
        <Stage {...p} />
      </Suspense>
    </Canvas>
  )
}
export default memo(Scene)
