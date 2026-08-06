import { useEffect, useState } from 'react'
import { SCENARIOS } from '../data/scenarios'
import { AgentGraph } from './AgentGraph'
import { BandLegend, StackedBar } from './StackedBar'
import {
  FLASH_ID,
  MODELS,
  assign,
  bandsFromAssignment,
  bandsTotal,
  defaultAssignment,
  money,
  per1k,
  type Config,
} from '../lib/cost'
import { useCountUp } from '../lib/useCountUp'

const FRONTIERS = ['claude-opus-4-8', 'gpt-5.6-sol']
const PRESETS: { key: Config; label: string }[] = [
  { key: 'all-frontier', label: 'All frontier' },
  { key: 'routed', label: 'Routed' },
  { key: 'all-flash', label: 'All Flash' },
]

export function Act2CostRace() {
  const [scenarioId, setScenarioId] = useState(SCENARIOS[0].id)
  const [frontier, setFrontier] = useState('claude-opus-4-8')
  const scenario = SCENARIOS.find((s) => s.id === scenarioId)!
  const frontierModel = MODELS.find((m) => m.id === frontier)!

  const [assignment, setAssignment] = useState<Record<string, string>>(() =>
    defaultAssignment(scenario.nodes, 'routed', frontier),
  )
  useEffect(() => {
    setAssignment(defaultAssignment(scenario.nodes, 'routed', frontier))
  }, [scenarioId, frontier])

  const toggleNode = (id: string) =>
    setAssignment((a) => ({ ...a, [id]: (a[id] ?? FLASH_ID) === FLASH_ID ? frontier : FLASH_ID }))
  const applyPreset = (cfg: Config) => setAssignment(defaultAssignment(scenario.nodes, cfg, frontier))
  const matches = (cfg: Config) =>
    scenario.nodes.every((n) => (assignment[n.id] ?? FLASH_ID) === assign(n, cfg, frontier))

  const bands = bandsFromAssignment(scenario.nodes, assignment)
  const total = per1k(bands)
  const frontierTotal = per1k(bandsFromAssignment(scenario.nodes, defaultAssignment(scenario.nodes, 'all-frontier', frontier)))
  const savings = Math.round((1 - total / frontierTotal) * 100)
  const animated = useCountUp(total)

  return (
    <section className="stage">
      <div className="stage-head">
        <h1>The multi-agent workflow</h1>
        <p className="lede">
          One user request becomes dozens of model calls. Variable 5 — retry &amp; orchestration — is the token
          sink nobody forecasts: planning, tool use, agent-to-agent messages and retries. Put Gemini Flash on
          that high-frequency backbone and reserve a frontier model for the few nodes that truly need deep
          reasoning.
        </p>
      </div>

      <div className="controls">
        <div className="control-group">
          <span className="control-label">Workflow shape</span>
          <div className="chips">
            {SCENARIOS.map((s) => (
              <button key={s.id} className={'chip' + (s.id === scenarioId ? ' on' : '')} onClick={() => setScenarioId(s.id)}>
                {s.label}
                <span className="chip-sub">{s.tag}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="control-group">
          <span className="control-label">Frontier model to couple</span>
          <div className="chips">
            {FRONTIERS.map((id) => {
              const mm = MODELS.find((x) => x.id === id)!
              return (
                <button
                  key={id}
                  className={'chip' + (id === frontier ? ' on' : '')}
                  onClick={() => setFrontier(id)}
                  style={id === frontier ? { borderColor: mm.accent, boxShadow: `0 0 24px ${mm.accent}44` } : undefined}
                >
                  {mm.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="story">
        <div className="story-row">
          <span className="story-tag">Objective</span>
          <span className="story-text">{scenario.objective}</span>
        </div>
        <div className="story-row">
          <span className="story-tag">Example</span>
          <span className="story-text">{scenario.useCase}</span>
        </div>
        <p className="story-blurb">{scenario.blurb}</p>
      </div>

      <AgentGraph scenarioId={scenarioId} nodes={scenario.nodes} assignment={assignment} onToggle={toggleNode} />

      <div className="current-panel">
        <div className="presets">
          {PRESETS.map((p) => (
            <button key={p.key} className={'preset' + (matches(p.key) ? ' on' : '')} onClick={() => applyPreset(p.key)}>
              {p.label}
            </button>
          ))}
        </div>

        <div className="current-headline">
          <div className="big-total">
            <div className="big-total-label">This configuration · per 1,000 runs</div>
            <div className="big-total-value">{money(animated)}</div>
          </div>
          <div className={'savings' + (savings > 0 ? ' good' : '')}>
            {savings > 0 ? `${savings}% cheaper` : 'baseline'}
            <span>vs. all {frontierModel.label}</span>
          </div>
        </div>

        <StackedBar bands={bands} max={bandsTotal(bands)} height={44} />
        <BandLegend />
      </div>
    </section>
  )
}
