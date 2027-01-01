import { useEffect, useLayoutEffect, useMemo, useRef, Suspense, lazy } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera, OrthographicCamera } from '@react-three/drei'
import * as T from 'three'
import { buildExterior, exteriorPose } from './exterior'
import { cutFrame, homes, type Home } from './homes'
import type { State } from './state'
import { disposeModel, sky } from './world'
import { lighting } from './lights'
const Suite = lazy(() => import('./Suite'))
type Props = {
  s: State
  low: boolean
  reduced: boolean
  room: (id: string) => void
  ready: () => void
  fail: () => void
}
export function Model({ group }: { group: T.Group }) {
  useEffect(() => () => disposeModel(group), [group])
  return <primitive object={group} />
}
function Tower({ s }: { s: State }) {
  const group = useMemo(() => buildExterior(s.night), [s.night])
  const u = s.home
  return (
    <>
      <Model group={group} />
      {s.mode === 'floor' && (
        <group position={[u.x + u.width / 2, u.level + 1.52, 10.51]}>
          <mesh>
            <planeGeometry args={[u.width, 3.12]} />
            <meshBasicMaterial color="#fff3a7" opacity={0.36} transparent depthWrite={false} />
          </mesh>
          {[-1, 1].map((d) => (
            <group key={d}>
              <mesh position={[0, 1.55 * d, 0.01]}>
                <boxGeometry args={[u.width, 0.075, 0.08]} />
                <meshBasicMaterial color="#fff5be" />
              </mesh>
              <mesh position={[(d * u.width) / 2, 0, 0.01]}>
                <boxGeometry args={[0.075, 3.12, 0.08]} />
                <meshBasicMaterial color="#fff5be" />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </>
  )
}
function showPin(h: Home, camera: T.Camera) {
  const el = document.getElementById('pin-' + h.code)
  if (el) {
    const p = new T.Vector3(h.x + h.width / 2, h.level + 1.61, 10.65).project(camera)
    el.style.left = (p.x + 1) * 50 + '%'
    el.style.top = (1 - p.y) * 50 + '%'
  }
}
function Camera({ s, reduced, ready }: Pick<Props, 's' | 'reduced' | 'ready'>) {
  const { size, invalidate } = useThree()
  const lens = useRef<T.PerspectiveCamera>(null),
    ortho = useRef<T.OrthographicCamera>(null)
  const cut = s.mode === 'plan',
    inside = s.mode === 'unit',
    u = s.home
  const current = useRef<{ eye: T.Vector3; aim: T.Vector3; fov: number } | null>(null)
  const target = useMemo(() => {
    const p = inside ? u.cameras[s.view] : exteriorPose(s.mode === 'building' ? undefined : u, s.entering)
    return { eye: new T.Vector3(...p.eye), aim: new T.Vector3(...p.aim), fov: p.fov }
  }, [s.view, s.mode, u, s.entering, inside])
  const tween = useRef(0),
    start = useRef(current.current)
  useLayoutEffect(() => {
    if (!current.current || reduced || inside || cut) current.current = target
    start.current = current.current
    tween.current = performance.now()
    invalidate()
  }, [target, cut, reduced, inside, invalidate])
  useEffect(() => {
    if (inside || cut) current.current = null
  }, [inside, cut])
  const signalled = useRef(false)
  useFrame(() => {
    if (cut && ortho.current) {
      const cam = ortho.current
      const f = cutFrame(u)
      cam.position.set(...f.eye)
      cam.lookAt(...f.aim)
      cam.zoom = Math.min(size.width / f.spanX, size.height / f.spanY)
      cam.updateProjectionMatrix()
    } else if (lens.current && start.current) {
      const cam = lens.current,
        t =
          reduced || inside || start.current === target
            ? 1
            : Math.min(1, (performance.now() - tween.current) / (s.entering ? 530 : 650))
      const k = 1 - (1 - t) ** 3,
        from = start.current
      const v = {
        eye: from.eye.clone().lerp(target.eye, k),
        aim: from.aim.clone().lerp(target.aim, k),
        fov: T.MathUtils.lerp(from.fov, target.fov, k),
      }
      current.current = v
      cam.position.copy(v.eye)
      cam.lookAt(v.aim)
      cam.fov =
        v.fov +
        (inside
          ? Math.max(0, 1.33 - size.width / size.height) * 14
          : Math.max(0, 1.13 - size.width / size.height) * 29)
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
      if (!inside) homes.forEach((h) => showPin(h, cam))
      if (t < 1) invalidate()
    }
    if (!signalled.current) {
      signalled.current = true
      requestAnimationFrame(ready)
    }
  })
  return cut ? (
    <OrthographicCamera makeDefault near={0.1} far={80} ref={ortho} />
  ) : (
    <PerspectiveCamera makeDefault near={0.055} far={350} ref={lens} />
  )
}
function Stage(p: Props) {
  const { s, fail, low } = p
  const gl = useThree((g) => g.gl)
  const cut = s.mode === 'plan',
    inside = s.mode === 'unit' || cut
  const lights = useMemo(() => lighting(s.night, inside, cut, !low), [inside, s.night, cut, low])
  const back = useMemo(
    () => (cut ? new T.Color(s.night ? '#393b36' : '#e9e6dc') : sky(s.night, inside)),
    [s.night, inside, cut],
  )
  useEffect(
    () => () => {
      if (back instanceof T.Texture) back.dispose()
    },
    [back],
  )
  useEffect(
    () => () => {
      lights.traverse((l) => {
        if (l instanceof T.DirectionalLight) l.shadow.dispose()
      })
    },
    [lights],
  )
  useLayoutEffect(() => {
    gl.toneMappingExposure = s.night ? 1.1 : 1.02
  }, [gl, s.night])
  useEffect(() => {
    const canvas = gl.domElement
    const onLoss = (e: Event) => {
      e.preventDefault()
      fail()
    }
    canvas.addEventListener('webglcontextlost', onLoss)
    return () => canvas.removeEventListener('webglcontextlost', onLoss)
  }, [gl, fail])
  return (
    <>
      <primitive attach="background" object={back} />
      <primitive object={lights} />
      <Camera {...p} />
      {inside ? <Suite s={s} room={p.room} /> : <Tower s={s} />}
    </>
  )
}
export default function Scene(p: Props) {
  return (
    <Canvas
      frameloop="demand"
      shadows={p.low ? false : 'soft'}
      dpr={p.low ? [0.7, 1] : [1, 1.5]}
      gl={{
        antialias: !p.low,
        alpha: false,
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
