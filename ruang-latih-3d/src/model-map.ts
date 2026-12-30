import type { Intersection, Mesh } from 'three'
import { groupId, type Group } from './muscles'

// Weight each vertex's region at the intersection, avoiding false IDs across seams.
export function groupAt(hit?:Intersection<Mesh>): Group | undefined {
  if(!hit?.face || !hit.barycoord) return
  const c=hit.object.geometry.getAttribute('color')
  const vertices=[hit.face.a,hit.face.b,hit.face.c]
  const weights=hit.barycoord.toArray()
  let best=0
  let id:Group|undefined
  for(const [i,v] of vertices.entries()){
    const candidate=Math.round(c.getX(v)*255)
    const score=weights[i]*c.getY(v)
    if(score>best&&groupId(candidate)){best=score;id=candidate}
  }
  return best>.083 ? id : undefined
}
