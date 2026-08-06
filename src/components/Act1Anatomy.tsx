import { useState } from 'react'
import { Sankey } from './Sankey'
import {
  BANDS,
  FLASH_ID,
  MODELS,
  bandsTotal,
  money,
  reasoningTokensFor,
  requestVariableBands,
  type BandKey,
  type NodeSpec,
  type PerVariableModels,
} from '../lib/cost'
import { useCountUp } from '../lib/useCountUp'

type ToggleState = Record<string, boolean>

const TOGGLES: { key: string; label: string; hint: string }[] = [
  { key: 'bigPrompt', label: 'Large system prompt', hint: 'e.g. a detailed agent persona + rules' },
  { key: 'tools', label: 'Tool definitions', hint: 'e.g. an agent with many functions/APIs' },
  { key: 'rag', label: 'Retrieval (RAG)', hint: 'e.g. answering from a knowledge base' },
  { key: 'history', label: 'Conversation history', hint: 'e.g. a long back-and-forth chat' },
  { key: 'reason', label: 'Reasoning', hint: 'e.g. a hard, multi-step problem' },
  { key: 'cache', label: 'Prompt caching', hint: 'e.g. a stable prefix reused across calls' },
]

const PROFILES: { label: string; state: ToggleState }[] = [
  { label: 'Simple Q&A', state: {} },
  { label: 'RAG chatbot', state: { rag: true, history: true, cache: true } },
  { label: 'Coding agent', state: { tools: true, reason: true, bigPrompt: true, history: true } },
  { label: 'Long conversation', state: { history: true, bigPrompt: true } },
]

export function Act1Anatomy() {
  const [toggles, setToggles] = useState<ToggleState>({ rag: true })
  const [perVar, setPerVar] = useState<PerVariableModels>({
    system: FLASH_ID, context: FLASH_ID, model: FLASH_ID, output: FLASH_ID, orchestration: FLASH_ID,
  })

  const is = (k: string) => !!toggles[k]
  const setToggle = (k: string) => setToggles((t) => ({ ...t, [k]: !t[k] }))
  const applyProfile = (state: ToggleState) => setToggles(state)
  const setAll = (id: string) =>
    setPerVar({ system: id, context: id, model: id, output: id, orchestration: id })

  const node: NodeSpec = {
    id: 'req', label: 'request', role: '', runs: 1,
    sys: (is('bigPrompt') ? 2500 : 800) + (is('tools') ? 1500 : 0),
    ctx: 500 + (is('rag') ? 6000 : 0) + (is('history') ? 4000 : 0),
    out: 400,
    reasoning: is('reason') ? 0.9 : 0,
    coordIn: 0, coordOut: 0, hard: false,
  }

  const bands = requestVariableBands(node, perVar, is('cache'))
  const bandTokens: Record<BandKey, number> = {
    system: node.sys,
    context: node.ctx,
    model: reasoningTokensFor(perVar.model, node.reasoning),
    output: node.out,
    orchestration: 800,
  }
  const total = bandsTotal(bands)
  const totalPer1k = useCountUp(total * 1000)

  return (
    <section className="stage">
      <div className="stage-head">
        <h1>Five variables that drive token consumption per request</h1>
        <p className="lede">
          Different kinds of request carry different baggage. Pick a request profile (or toggle the parts
          yourself) to see how the five variables light up — then choose which model prices each variable and
          watch the cost change. This is the atomic unit: get one request right and everything downstream scales.
        </p>
      </div>

      <div className="controls">
        <div className="control-group">
          <span className="control-label">Request profile</span>
          <div className="chips">
            {PROFILES.map((p) => (
              <button key={p.label} className="chip" onClick={() => applyProfile(p.state)}>
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <span className="control-label" style={{ display: 'block', marginBottom: 10 }}>What this request carries</span>
      <div className="toggles">
        {TOGGLES.map((t) => (
          <button key={t.key} className={'toggle' + (is(t.key) ? ' on' : '')} onClick={() => setToggle(t.key)}>
            <span className="toggle-dot" />
            <span className="toggle-body">
              <span className="toggle-label">{t.label}</span>
              <span className="toggle-hint">{t.hint}</span>
            </span>
          </button>
        ))}
      </div>

      <Sankey bands={bands} />

      <div className="var-table">
        <div className="var-head">
          <span>Variable</span>
          <span>Tokens</span>
          <span>Priced on</span>
          <span>Cost / 1k</span>
        </div>
        {BANDS.map((b) => (
          <div className="var-row" key={b.key}>
            <span className="var-name">
              <span className="sw" style={{ background: b.color }} />
              {b.label}
            </span>
            <span className="var-tokens">{bandTokens[b.key].toLocaleString()}</span>
            <span className="var-select">
              <select value={perVar[b.key]} onChange={(e) => setPerVar((m) => ({ ...m, [b.key]: e.target.value }))}>
                {MODELS.map((m) => (
                  <option key={m.id} value={m.id}>{m.label}</option>
                ))}
              </select>
            </span>
            <span className="var-cost">{money(bands[b.key] * 1000)}</span>
          </div>
        ))}
        <div className="var-foot">
          <span className="var-foot-label">Total</span>
          <span className="var-quick">
            set all:
            {MODELS.map((m) => (
              <button key={m.id} onClick={() => setAll(m.id)}>{m.label.replace('Claude ', '').replace(' (preview)', '')}</button>
            ))}
          </span>
          <span className="var-total">{money(totalPer1k)}</span>
        </div>
      </div>
    </section>
  )
}
