import type { NodeSpec } from '../lib/cost'

export type Scenario = {
  id: string
  label: string
  tag: string
  objective: string
  useCase: string
  blurb: string
  nodes: NodeSpec[]
}

// Scenarios are generic workflow *shapes*, not verticals — any agentic system
// maps onto one of them. "hard" nodes are the ones the routed config sends to a
// frontier model; everything else rides the Gemini Flash backbone.
export const SCENARIOS: Scenario[] = [
  {
    id: 'reasoning',
    label: 'Reasoning agent',
    tag: 'few hard nodes · deep reasoning',
    objective: 'Answer one hard, open-ended question end to end.',
    useCase: 'e.g. "What are the top 3 risks facing our market next quarter — with sources?"',
    blurb:
      'The tokens here are not in the one smart answer — they are in the dozens of intermediate calls: planning, searching, tool use, agent-to-agent messages and retries. That flood is where budget quietly leaks.',
    nodes: [
      { id: 'planner', label: 'Planner', role: 'Splits the question up', runs: 1, sys: 1200, ctx: 3000, out: 500, reasoning: 1.0, coordIn: 200, coordOut: 300, hard: true },
      { id: 'worker', label: 'Workers ×6', role: 'Search & read sources', runs: 6, sys: 1000, ctx: 8000, out: 700, reasoning: 0.2, coordIn: 150, coordOut: 150, hard: false },
      { id: 'extract', label: 'Extractors ×6', role: 'Pull out key facts', runs: 6, sys: 800, ctx: 2000, out: 300, reasoning: 0.05, coordIn: 80, coordOut: 80, hard: false },
      { id: 'critic', label: 'Critic', role: 'Check for gaps', runs: 1, sys: 1500, ctx: 6000, out: 600, reasoning: 0.9, coordIn: 150, coordOut: 200, hard: true },
      { id: 'synth', label: 'Synthesizer', role: 'Write the answer', runs: 1, sys: 1500, ctx: 9000, out: 2500, reasoning: 0.7, coordIn: 200, coordOut: 200, hard: true },
    ],
  },
  {
    id: 'pipeline',
    label: 'High-volume pipeline',
    tag: 'many easy nodes · high volume',
    objective: 'Process a large batch of items at scale.',
    useCase: 'e.g. summarise, tag and QA 10,000 support tickets overnight.',
    blurb:
      'Almost every step is cheap cognition run thousands of times. There is no hard reasoning to justify a frontier model on the bulk of the work — so the whole batch is where a small, fast model wins outright.',
    nodes: [
      { id: 'extract', label: 'Extractors ×20', role: 'Pull fields', runs: 20, sys: 600, ctx: 4000, out: 1200, reasoning: 0.05, coordIn: 0, coordOut: 0, hard: false },
      { id: 'classify', label: 'Classifiers ×20', role: 'Route & label', runs: 20, sys: 500, ctx: 3000, out: 400, reasoning: 0.1, coordIn: 0, coordOut: 0, hard: false },
      { id: 'summary', label: 'Summarizers ×20', role: 'Summarise item', runs: 20, sys: 700, ctx: 2500, out: 600, reasoning: 0.2, coordIn: 0, coordOut: 0, hard: false },
      { id: 'enrich', label: 'Enrichers ×20', role: 'Add tags', runs: 20, sys: 800, ctx: 1500, out: 300, reasoning: 0.15, coordIn: 0, coordOut: 0, hard: false },
      { id: 'qa', label: 'QA reviewer ×2', role: 'Spot-check', runs: 2, sys: 1500, ctx: 5000, out: 500, reasoning: 0.8, coordIn: 100, coordOut: 150, hard: true },
    ],
  },
]
