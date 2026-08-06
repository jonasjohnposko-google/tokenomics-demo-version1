import pricing from '../data/pricing.json'

export type ModelPricing = {
  id: string
  label: string
  vendor: string
  tier: string
  input: number
  output: number
  cachedInput: number
  longContext?: { threshold: number; input: number; output: number; cachedInput: number }
  cacheModel: string
  context: string
  accent: string
}

export const MODELS: ModelPricing[] = (pricing as { models: ModelPricing[] }).models
export const PRICING_META = pricing as unknown as { updated: string; note: string }

export function model(id: string): ModelPricing {
  const m = MODELS.find((x) => x.id === id)
  if (!m) throw new Error('unknown model ' + id)
  return m
}

// Per-model behaviour that isn't pricing: how many reasoning/thinking tokens a
// model emits (variable 3, "model selection"), and how often it needs a retry
// on hard vs easy nodes (variable 5). Frontier/reasoning models emit more
// thinking tokens but are more reliable on hard nodes; Flash emits little but
// needs a second pass more often on hard reasoning nodes.
const BEHAVIOR: Record<string, { think: number; hardFail: number; easyFail: number }> = {
  'gemini-3.5-flash': { think: 350, hardFail: 0.55, easyFail: 0.05 },
  'gemini-3.1-pro': { think: 1400, hardFail: 0.15, easyFail: 0.04 },
  'claude-sonnet-4-6': { think: 1600, hardFail: 0.12, easyFail: 0.04 },
  'claude-opus-4-8': { think: 3200, hardFail: 0.07, easyFail: 0.03 },
  'gpt-5.6-sol': { think: 3200, hardFail: 0.07, easyFail: 0.03 },
}

export const BANDS = [
  { key: 'system', label: 'System prompt', color: '#8A93A6' },
  { key: 'context', label: 'Context & memory', color: '#4C8DFF' },
  { key: 'model', label: 'Model reasoning', color: '#A78BFA' },
  { key: 'output', label: 'Output length', color: '#34D399' },
  { key: 'orchestration', label: 'Retry & orchestration', color: '#FB7185' },
] as const

export type BandKey = (typeof BANDS)[number]['key']
export type Bands = Record<BandKey, number>

export type NodeSpec = {
  id: string
  label: string
  role: string
  runs: number
  sys: number
  ctx: number
  out: number
  reasoning: number
  coordIn: number
  coordOut: number
  hard: boolean
}

const M = 1_000_000

export function nodeBands(n: NodeSpec, m: ModelPricing, cache = false): Bands {
  const b = BEHAVIOR[m.id]
  const inP = (cache ? m.cachedInput : m.input) / M
  const inFull = m.input / M
  const outP = m.output / M

  const thinkTokens = n.reasoning * b.think
  const fail = n.hard ? b.hardFail : b.easyFail

  const sysCost = n.sys * inP
  const ctxCost = n.ctx * inP
  const modelCost = thinkTokens * outP
  const outCost = n.out * outP
  const coordCost = n.coordIn * inFull + n.coordOut * outP

  const perCall = sysCost + ctxCost + modelCost + outCost + coordCost
  const runs = n.runs

  return {
    system: sysCost * runs,
    context: ctxCost * runs,
    model: modelCost * runs,
    output: outCost * runs,
    // orchestration = inter-agent messages + the expected cost of retries
    orchestration: coordCost * runs + perCall * fail * runs,
  }
}

export type Config = 'all-flash' | 'all-frontier' | 'routed'
export const FLASH_ID = 'gemini-3.5-flash'

export function assign(n: NodeSpec, config: Config, frontierId: string): string {
  if (config === 'all-flash') return FLASH_ID
  if (config === 'all-frontier') return frontierId
  return n.hard ? frontierId : FLASH_ID
}

export function workflowBands(nodes: NodeSpec[], config: Config, frontierId: string): Bands {
  const total: Bands = { system: 0, context: 0, model: 0, output: 0, orchestration: 0 }
  for (const n of nodes) {
    const b = nodeBands(n, model(assign(n, config, frontierId)))
    ;(Object.keys(total) as BandKey[]).forEach((k) => (total[k] += b[k]))
  }
  return total
}

export function bandsTotal(b: Bands): number {
  return b.system + b.context + b.model + b.output + b.orchestration
}

// Per-node model assignment (for the interactive graph: tap a node to re-route it).
export function defaultAssignment(nodes: NodeSpec[], config: Config, frontierId: string): Record<string, string> {
  const a: Record<string, string> = {}
  for (const n of nodes) a[n.id] = assign(n, config, frontierId)
  return a
}

export function bandsFromAssignment(nodes: NodeSpec[], assignment: Record<string, string>): Bands {
  const total: Bands = { system: 0, context: 0, model: 0, output: 0, orchestration: 0 }
  for (const n of nodes) {
    const b = nodeBands(n, model(assignment[n.id] ?? FLASH_ID))
    ;(Object.keys(total) as BandKey[]).forEach((k) => (total[k] += b[k]))
  }
  return total
}

export type PerVariableModels = Record<BandKey, string>

export function reasoningTokensFor(modelId: string, reasoning: number): number {
  return Math.round(reasoning * BEHAVIOR[modelId].think)
}

// Act 1: price each of the five variables under its own model choice, so you
// can see what a component costs on Flash vs a frontier model.
export function requestVariableBands(node: NodeSpec, models: PerVariableModels, cache = false): Bands {
  const inRate = (id: string) => (cache ? model(id).cachedInput : model(id).input) / M
  const outRate = (id: string) => model(id).output / M
  return {
    system: node.sys * inRate(models.system),
    context: node.ctx * inRate(models.context),
    model: reasoningTokensFor(models.model, node.reasoning) * outRate(models.model),
    output: node.out * outRate(models.output),
    // a validation / retry pass (~500 input + 300 output tokens)
    orchestration: 500 * inRate(models.orchestration) + 300 * outRate(models.orchestration),
  }
}

// Cost of one workflow is fractions of a cent; the booth-friendly unit is
// "per 1,000 workflow runs".
export function per1k(b: Bands): number {
  return bandsTotal(b) * 1000
}

export function money(n: number): string {
  if (n >= 1000) return '$' + Math.round(n).toLocaleString()
  if (n >= 10) return '$' + n.toFixed(0)
  if (n >= 1) return '$' + n.toFixed(2)
  return '$' + n.toFixed(3)
}
