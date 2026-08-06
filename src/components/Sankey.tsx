import { BANDS, bandsTotal, type Bands } from '../lib/cost'

// A three-column Sankey: Request (left) -> five variable bands (middle) -> Cost
// (right), with token pulses flowing along each ribbon.
export function Sankey({ bands }: { bands: Bands }) {
  const total = bandsTotal(bands) || 1
  const TOP = 40
  const H = 400
  const GAP = 12
  const boxAreaH = H - GAP * (BANDS.length - 1)

  let cumBar = 0
  let cumBox = 0
  const rows = BANDS.map((b) => {
    const share = bands[b.key] / total
    const barH = share * H
    const boxH = Math.max(10, share * boxAreaH)
    const row = {
      ...b,
      share,
      barTop: TOP + cumBar,
      barH,
      barCy: TOP + cumBar + barH / 2,
      boxTop: TOP + cumBox,
      boxH,
      boxCy: TOP + cumBox + boxH / 2,
    }
    cumBar += barH
    cumBox += boxH + GAP
    return row
  })

  const LBAR = { x: 44, w: 26 }
  const BOX = { x: 442, w: 116 }
  const RBAR = { x: 930, w: 26 }

  return (
    <div className="sankey">
      <svg viewBox="0 0 1000 480" width="100%" role="img" aria-label="Token flow from request through five variables into cost">
        <defs>
          <filter id="s-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* ribbons (filled) */}
        {rows.map((r) => {
          const l = LBAR.x + LBAR.w
          const bl = BOX.x
          const br = BOX.x + BOX.w
          const rr = RBAR.x
          const a1 = r.barTop
          const a2 = r.barTop + r.barH
          const c1 = r.boxTop
          const c2 = r.boxTop + r.boxH
          const left = `M ${l} ${a1} C ${(l + bl) / 2} ${a1}, ${(l + bl) / 2} ${c1}, ${bl} ${c1} L ${bl} ${c2} C ${(l + bl) / 2} ${c2}, ${(l + bl) / 2} ${a2}, ${l} ${a2} Z`
          const right = `M ${br} ${c1} C ${(br + rr) / 2} ${c1}, ${(br + rr) / 2} ${a1}, ${rr} ${a1} L ${rr} ${a2} C ${(br + rr) / 2} ${a2}, ${(br + rr) / 2} ${c2}, ${br} ${c2} Z`
          return (
            <g key={r.key}>
              <path d={left} fill={r.color} opacity={0.22} />
              <path d={right} fill={r.color} opacity={0.22} />
            </g>
          )
        })}

        {/* flow paths + pulses (drawn over ribbons, under boxes) */}
        {rows.map((r) => {
          const pid = `flow-${r.key}`
          const d = `M ${LBAR.x + LBAR.w} ${r.barCy} C 250 ${r.barCy}, 360 ${r.boxCy}, 500 ${r.boxCy} C 640 ${r.boxCy}, 760 ${r.barCy}, ${RBAR.x} ${r.barCy}`
          return (
            <g key={pid}>
              <path id={pid} d={d} fill="none" stroke="none" />
              {[0, 1, 2].map((k) => (
                <circle key={k} r={2.8} fill={r.color} filter="url(#s-glow)">
                  <animateMotion dur="3s" repeatCount="indefinite" begin={`${-k}s`}>
                    <mpath href={`#${pid}`} />
                  </animateMotion>
                </circle>
              ))}
            </g>
          )
        })}

        {/* left bar (request) */}
        {rows.map((r) => (
          <rect key={r.key} x={LBAR.x} y={r.barTop} width={LBAR.w} height={r.barH} fill={r.color} rx={2} />
        ))}
        {/* right bar (cost) */}
        {rows.map((r) => (
          <rect key={r.key} x={RBAR.x} y={r.barTop} width={RBAR.w} height={r.barH} fill={r.color} rx={2} />
        ))}

        {/* middle band boxes */}
        {rows.map((r) => (
          <g key={r.key}>
            <rect x={BOX.x} y={r.boxTop} width={BOX.w} height={r.boxH} rx={8} fill={`${r.color}22`} stroke={r.color} strokeWidth={1.5} />
            {r.boxH >= 22 && (
              <text x={BOX.x + BOX.w / 2} y={r.boxCy + 4} textAnchor="middle" className="sankey-label">
                {r.label}
              </text>
            )}
          </g>
        ))}

        <text x={LBAR.x + LBAR.w / 2} y={26} textAnchor="middle" className="sankey-cap">Request</text>
        <text x={RBAR.x + RBAR.w / 2} y={26} textAnchor="middle" className="sankey-cap">Cost</text>
      </svg>
    </div>
  )
}
