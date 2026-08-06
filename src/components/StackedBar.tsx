import { BANDS, bandsTotal, type Bands } from '../lib/cost'

export function StackedBar({ bands, max, height = 46 }: { bands: Bands; max: number; height?: number }) {
  const total = bandsTotal(bands)
  const usedPct = max > 0 ? (total / max) * 100 : 0
  return (
    <div className="bar" style={{ height }}>
      {BANDS.map((b) => {
        const w = max > 0 ? (bands[b.key] / max) * 100 : 0
        if (w <= 0.0001) return null
        return (
          <div
            key={b.key}
            className="seg"
            title={`${b.label}: ${((bands[b.key] / total) * 100).toFixed(0)}%`}
            style={{ width: w + '%', background: b.color }}
          />
        )
      })}
      <div className="seg-rest" style={{ width: 100 - usedPct + '%' }} />
    </div>
  )
}

export function BandLegend() {
  return (
    <div className="legend">
      {BANDS.map((b) => (
        <span key={b.key} className="legend-item">
          <span className="sw" style={{ background: b.color }} />
          {b.label}
        </span>
      ))}
    </div>
  )
}
