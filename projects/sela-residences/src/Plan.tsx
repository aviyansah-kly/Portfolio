import { cutFrame, cutVector, type Room } from './homes'
import type { State, Action } from './state'
import { useEffect, useRef } from 'react'
function Symbols({ r, l, d, flip }: { r: Room; l: number; d: number; flip: boolean }) {
  const { id, w } = r
  if (id.startsWith('bed')) {
    const bw = id === 'bed1' ? 1.76 : 1.37
    return (
      <g transform={`translate(${w - 2.3} ${r.d * 0.55 - bw / 2})`}>
        <rect width="2.15" height={bw} rx=".085" />
        <path d={`M.48 0v${bw}M1.48 0v${bw}`} />
        {[0, 1].map((i) => (
          <rect key={i} x="1.58" y={0.07 + i * bw * 0.5} width=".44" height={bw * 0.5 - 0.14} rx=".1" />
        ))}
        {[-0.42, bw + 0.42].map((y) => (
          <circle key={y} cx="1.87" cy={y} r=".24" />
        ))}
      </g>
    )
  }
  if (id === 'kitchen')
    return (
      <>
        <rect width={w} height=".72" />
        <rect x=".45" y=".13" width=".72" height=".48" rx=".06" />
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} cx={w - 0.92 + 0.26 * (i % 2)} cy={0.24 + Math.floor(i / 2) * 0.26} r=".10" />
        ))}
        <circle cx={w * 0.49} cy={r.d - 0.96} r=".56" />
      </>
    )
  if (id === 'living')
    return (
      <g transform={`translate(0 ${d - r.z - 2.25})`}>
        <rect x=".55" y="-1.45" width="1.1" height="2.9" rx=".11" />
        {[-1, 0, 1].map((n) => (
          <rect key={n} x=".81" y={n * 0.82 - 0.398} width=".81" height=".795" rx=".1" />
        ))}
        <circle cx={Math.max(2.47, l * 0.41)} r=".59" />
        <rect x={l - 0.64} y="-.47" width=".57" height="2.4" />
        {l > 5 && <circle cx={l - 0.96} cy="1.49" r=".39" />}
      </g>
    )
  if (id === 'terrace')
    return (
      <>
        <rect x=".33" y="1.53" width="2.67" height=".47" />
        <rect x={w - 2.75} y="1.53" width="2.67" height=".47" />
        <circle cx={l * 0.65} cy="1" r=".37" />
        <circle cx={l * 0.65 - 0.71} cy="1" r=".24" />
        <circle cx={l * 0.65 + 0.71} cy="1" r=".24" />
        <rect x={l - 0.14} width=".28" height="2" />
      </>
    )
  if (id.startsWith('bath'))
    return (
      <g transform={flip ? 'translate(' + w + ' 0) scale(-1 1)' : undefined}>
        <rect x=".1" y=".1" width={w - 0.2} height=".92" />
        <path d={`M.1 .1L${w - 0.1} 1.02M.1 1.02L${w - 0.1} .1`} />
        <rect x=".09" y={r.d - 0.78} width=".59" height=".67" />
        <circle cx=".38" cy={r.d - 0.45} r=".21" />
      </g>
    )
  return null
}
export function Plan({ s, send }: { s: State; send: (a: Action) => void }) {
  const u = s.home,
    W = u.width,
    D = u.depth + 2
  const ref = useRef<HTMLDivElement>(null)
  const scale = W > 11 ? 0.445 : 0.405
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const focus = u.rooms.find((r) => r.id === s.room)!
    el.scrollLeft = (el.scrollWidth * (focus.x + focus.w / 2)) / W - el.clientWidth / 2
    el.scrollTop = (el.scrollHeight * (focus.z + focus.d / 2)) / D - el.clientHeight / 2
  }, [s.zoom, u])
  return (
    <div className="drawing" ref={ref}>
      <svg
        aria-label={`Floor plan for ${u.code}. North is up. Select a room.`}
        style={{ width: s.zoom * 100 + '%', height: s.zoom * 100 + '%' }}
        viewBox={`-1.04 -1.33 ${W + 2.24} ${D + 2.36}`}
      >
        <g fill="none" stroke="#79806d" strokeWidth=".025">
          <path d={`M0 -.4v-.46m0 .24H${W}m0 -.24v.46M-.37 0h-.52m.26 0v${D}m-.26 0h.52`} />
          <path d={`M${W + 0.62} -.6l-.19 .59 .19 -.12 .19 .12Z`} fill="#545942" />
        </g>
        <g fontSize=".4" textAnchor="middle" fill="#424537">
          <text x={W / 2} y="-.78">
            {W} m
          </text>
          <text transform={`translate(-.77 ${D / 2}) rotate(-90)`}>{D} m</text>
          <text x={W + 0.62} y="-.78">
            N
          </text>
        </g>
        {u.rooms.map((r) => {
          const middle = r.id === 'hall' ? r.w * 0.72 : r.w / 2,
            selected = s.room === r.id
          const vertical = r.w < 1.65
          return (
            <g
              key={r.id}
              role="button"
              aria-label={r.name}
              aria-pressed={selected}
              tabIndex={0}
              className="room"
              transform={`translate(${r.x} ${r.z})`}
              onClick={() => send({ type: 'room', room: r.id })}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault()
                  send({ type: 'room', room: r.id })
                }
              }}
            >
              <rect
                className="space"
                width={r.w}
                height={r.d}
                fill={selected ? '#c1cc9f' : r.id === 'terrace' ? '#dedacc' : '#fffdf6'}
                stroke="#aaa693"
                strokeWidth=".025"
              />
              <g
                fill={selected ? '#dfe6c6' : '#f0ebdf'}
                stroke="#aea486"
                strokeWidth=".024"
                pointerEvents="none"
              >
                <Symbols flip={u.code !== '07A'} r={r} l={u.livingWidth} d={u.depth} />
              </g>
              <g
                transform={`translate(${middle} ${r.d / 2}) rotate(${vertical ? -90 : 0})`}
                pointerEvents="none"
              >
                <text
                  textAnchor="middle"
                  y=".13"
                  fontSize={scale}
                  stroke={selected ? '#dfe6c6' : '#fffdf6'}
                  strokeWidth=".14"
                  paintOrder="stroke"
                  fontWeight="600"
                  fill="#303520"
                >
                  {r.name}
                </text>
              </g>
            </g>
          )
        })}
        <g pointerEvents="none">
          {u.walls.map(({ x, z, endX: X, endZ: Z, kind }, i) => {
            const wide = x !== X,
              len = Math.hypot(X - x, Z - z)
            return kind === 'door' ? (
              <g
                key={i}
                transform={`translate(${x} ${z}) rotate(${wide ? 0 : 90}) scale(1 ${!wide && x >= u.livingWidth ? -1 : 1})`}
                stroke="#817963"
                fill="none"
                strokeWidth=".036"
              >
                <path d={`M0 0V${len}A${len} ${len} 0 0 0 ${len} 0`} />
              </g>
            ) : (
              <g key={i}>
                <line
                  x1={x}
                  y1={z}
                  x2={X}
                  y2={Z}
                  stroke={kind === 'wall' ? '#403f33' : '#667976'}
                  strokeWidth={kind === 'wall' ? 0.15 : kind === 'rail' ? 0.056 : 0.102}
                  strokeLinecap="square"
                />
                {kind !== 'wall' && (
                  <line
                    x1={x}
                    y1={z}
                    x2={X}
                    y2={Z}
                    stroke="#fff"
                    strokeWidth=".044"
                    strokeDasharray={kind === 'slider' ? '.24 .1' : '1.26 .055'}
                  />
                )}
              </g>
            )
          })}
        </g>
      </svg>
    </div>
  )
}

// The same orthographic projection as the WebGL model. The image under the
// hit targets is a local render from qa/posters.mjs, never a generated plan.
export function CutPoster({ s, send }: { s: State; send: (a: Action) => void }) {
  const { spanX, spanY, aim } = cutFrame(s.home)
  const size = Math.max(spanX, spanY)
  const [ax, ay, az] = cutVector,
    flat = Math.hypot(ax, az),
    len = Math.hypot(flat, ay)
  const point = (x: number, z: number) => {
    x -= aim[0]
    z -= aim[2]
    const X = (az * x - ax * z) / flat
    const Y = ((ax * x + az * z) * ay) / (len * flat) - (flat * 0.8) / len
    return [size / 2 + X, size / 2 + Y].join(',')
  }
  return (
    <svg className="cut-poster" aria-label={'Cutaway of ' + s.home.code} viewBox={`0 0 ${size} ${size}`}>
      <image
        width={size}
        height={size}
        href={`/images/cut-${s.home.code}-${s.night ? 'night' : 'day'}.webp`}
      />
      {s.home.rooms.map(({ x, z, w, d, id, name }) => (
        <polygon
          role="button"
          aria-label={name}
          className="room"
          tabIndex={0}
          key={id}
          fill="#bdd288"
          fillOpacity={id === s.room ? 0.54 : 0}
          aria-pressed={id === s.room}
          points={[point(x, z), point(x + w, z), point(x + w, z + d), point(x, z + d)].join(' ')}
          onClick={() => send({ type: 'room', room: id })}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              send({ type: 'room', room: id })
            }
          }}
        />
      ))}
    </svg>
  )
}
