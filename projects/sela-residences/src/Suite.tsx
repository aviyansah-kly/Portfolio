import { useMemo } from 'react'
import { buildInterior } from './interior'
import { Model } from './Scene'
import type { State } from './state'
export default function Suite({ s }: { s: State }) {
  const cut = s.mode !== 'unit'
  const group = useMemo(() => buildInterior(s.home, s.night, cut), [s.home, s.night, cut])
  return <Model group={group} />
}
