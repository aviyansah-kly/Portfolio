import { useEffect, useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import { TextureLoader } from 'three'
import { buildInterior } from './interior'
import { Model } from './Scene'
import { paths, shadeLayout } from './materials'
import type { State } from './state'
export default function Suite({ s }: { s: State }) {
  const cut = s.mode !== 'unit'
  const layout = useMemo(() => buildInterior(s.home, cut), [s.home, cut])
  const urls = useMemo(() => paths(s.home, cut, s.night), [s.home, cut, s.night])
  const [light, sky] = useLoader(TextureLoader, urls)
  useEffect(
    () => () => {
      light.dispose()
      sky.dispose()
      useLoader.clear(TextureLoader, urls)
    },
    [light, sky, urls],
  )
  const group = useMemo(
    () => shadeLayout(layout, s.home, cut, s.night, [light, sky]),
    [layout, s.home, cut, s.night, light, sky],
  )
  return <Model group={group} />
}
