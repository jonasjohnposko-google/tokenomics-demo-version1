import { useState } from 'react'
import { SCENARIOS } from '../data/scenarios'
import { MODELS, bandsTotal, money, workflowBands, type Config } from '../lib/cost'
import { useCountUp } from '../lib/useCountUp'

const CONFIGS: { key: Config; label: string; color: string }[] = [
  { key: 'all-frontier', label: 'All frontier', color: '#D97757' },
  { key: 'routed', label: 'Routed (Flash + frontier)', color: '#A78BFA' },
  { key: 'all-flash', label: 'All Gemini Flash', color: '#34D17A' },
]

function Money({ value }: { value: number }) {
  return <>{money(useCountUp(value))}</>
}

function axisMoney(v: number): string {
  if (v >= 1_000_000) return '$' + (v / 1_000_000).toFixed(1) + 'M'
  if (v >= 1_000) return '$' + Math.round(v / 1000) + 'k'
  return '$' + Math.round(v)
}

export function Act3Forecast() {
  const [scenarioId, setScenarioId] = useState(SCENARIOS[0].id)
  const [frontier, setFrontier] = useState('claude-opus-4-8')
  const [perDay, setPerDay] = useState(50)
  const [customers, setCustomers] = useState(240)
  const [jevons, setJevons] = useState(false)

  const scenario = SCENARIOS.find((s) => s.id === scenarioId)!
  const frontierModel = MODELS.find((m) => m.id === frontier)!
  const monthlyVolume = customers * perDay * 30

  const lines = CONFIGS.map((c) => {
    const unit = bandsTotal(workflowBands(scenario.nodes, c.key, frontier))
    const vol = jevons && c.key !== 'all-frontier' ? monthlyVolume * 3 : monthlyVolume
    const monthly = unit * vol
    return { ...c, monthly, annual: monthly * 12 }
  })
  const yMax = Math.max(...lines.map((l) => l.annual)) * 1.08 || 1
  const savedAnnual = lines[0].annual - lines[1].annual

  // chart geometry
  const W = 1000, H = 440, padL = 78, padR = 150, padT = 24, padB = 44
  const plotW = W - padL - padR
  const plotH = H - padT - padB
  const x = (m: number) => padL + (m / 12) * plotW
  const y = (v: number) => padT + plotH - (v / yMax) * plotH

  return (
    <section className="stage">
      <div className="stage-head">
        <h1>Forecast at fleet scale</h1>
        <p className="lede">
          This is what the model choice costs in aggregate. Set your fleet's volume below; each line is the
          <b> cumulative AI spend over 12 months</b> for one strategy. The gap between the lines is the money the
          routing decision saves — or burns — over a year.
        </p>
      </div>

      <div className="controls">
        <div className="control-group">
          <span className="control-label">Workflow shape</span>
          <div className="chips">
            {SCENARIOS.map((s) => (
              <button key={s.id} className={'chip' + (s.id === scenarioId ? ' on' : '')} onClick={() => setScenarioId(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div className="control-group">
          <span className="control-label">Frontier model</span>
          <div className="chips">
            {['claude-opus-4-8', 'gpt-5.6-sol'].map((id) => {
              const m = MODELS.find((x) => x.id === id)!
              return (
                <button key={id} className={'chip' + (id === frontier ? ' on' : '')} onClick={() => setFrontier(id)}>
                  {m.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="sliders">
        <label className="slider">
          <span>Customers <b>{customers}</b></span>
          <input type="range" min={10} max={500} step={10} value={customers} onChange={(e) => setCustomers(+e.target.value)} />
        </label>
        <label className="slider">
          <span>Workflows / customer / day <b>{perDay}</b></span>
          <input type="range" min={5} max={500} step={5} value={perDay} onChange={(e) => setPerDay(+e.target.value)} />
        </label>
        <button className={'toggle wide' + (jevons ? ' on' : '')} onClick={() => setJevons((v) => !v)}>
          <span className="toggle-dot" />
          <span className="toggle-body">
            <span className="toggle-label">Jevons paradox</span>
            <span className="toggle-hint">cheaper tokens → 3× the usage on cheap configs</span>
          </span>
        </button>
      </div>

      <div className="linechart">
        <div className="lc-legend">
          {lines.map((l) => (
            <span key={l.key} className="legend-item"><span className="sw" style={{ background: l.color }} />{l.label}</span>
          ))}
          <span className="lc-caption">{monthlyVolume.toLocaleString()} workflows/month · {scenario.label}</span>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Cumulative annual AI spend by strategy">
          {/* y gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <g key={f}>
              <line x1={padL} y1={y(yMax * f)} x2={padL + plotW} y2={y(yMax * f)} stroke="rgba(255,255,255,0.07)" />
              <text x={padL - 12} y={y(yMax * f) + 4} textAnchor="end" className="lc-axis">{axisMoney(yMax * f)}</text>
            </g>
          ))}
          {/* x ticks */}
          {[0, 3, 6, 9, 12].map((m) => (
            <text key={m} x={x(m)} y={H - padB + 24} textAnchor="middle" className="lc-axis">{m} mo</text>
          ))}
          {/* lines + end labels */}
          {lines.map((l) => {
            const pts = Array.from({ length: 13 }, (_, m) => `${x(m)},${y(l.monthly * m)}`).join(' ')
            return (
              <g key={l.key}>
                <polyline points={pts} fill="none" stroke={l.color} strokeWidth={3} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 6px ${l.color}88)` }} />
                <circle cx={x(12)} cy={y(l.annual)} r={4} fill={l.color} />
                <text x={x(12) + 12} y={y(l.annual) + 4} className="lc-end" fill={l.color}>{axisMoney(l.annual)}</text>
              </g>
            )
          })}
        </svg>
      </div>

      <div className="verdict">
        <strong><Money value={savedAnnual} />/year saved</strong> by routing instead of all-{frontierModel.label} at{' '}
        {monthlyVolume.toLocaleString()} workflows/month.
        {jevons && <span className="unit warn">But cheaper unit cost pulled 3× the volume — watch the aggregate, not the rate.</span>}
      </div>
    </section>
  )
}
