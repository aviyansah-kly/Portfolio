import { useMemo } from 'react'
import { buildInterior } from './interior'
import { Model } from './Scene'
import type { State } from './state'
export default function Suite({ s, room }: { s: State; room: (r: string) => void }) {
  const cut = s.mode === 'plan',
    u = s.home
  const group = useMemo(() => buildInterior(u, s.night, cut), [u, s.night, cut])
  return (
    <>
      <Model group={group} />
      {cut &&
        u.rooms.map((r) => (
          <mesh
            key={r.id}
            position={[r.x + r.w / 2, 1.32, r.z + r.d / 2]}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={(e) => {
              e.stopPropagation()
              room(r.id)
            }}
          >
            <planeGeometry args={[r.w, r.d]} />
            <meshBasicMaterial
              transparent
              depthWrite={false}
              color="#b7d675"
              opacity={r.id === s.room ? 0.53 : 0}
            />
          </mesh>
        ))}
    </>
  )
}
