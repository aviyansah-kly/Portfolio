import { writeFileSync } from 'node:fs'
import { buildInterior } from '../src/interior'
import { homes } from '../src/homes'
for (const u of homes)
  for (const cut of [false, true]) {
    const s = buildInterior(u, cut)
    const name = u.code + (cut ? '-cut' : '-inside')
    if (s.tiles.some((t) => t.x + t.w > s.width)) throw Error('Light atlas overflow')
    console.log(name, s.width, s.height, s.size / 3, s.tiles.length)
    const header = new Uint32Array([s.width, s.height, s.solid, s.tiles.length, s.lights.length, +cut])
    const lights = new Float32Array(s.lights.flat())
    const charts = new Uint32Array(s.tiles.flatMap((t) => [t.start, t.count, t.x, t.y, t.w, t.h]))
    writeFileSync(
      process.env.SELA_BAKE + '/' + name + '.bin',
      Buffer.concat([header, lights, charts, s.data].map((a) => Buffer.from(a.buffer))),
    )
  }
