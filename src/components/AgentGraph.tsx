import { FLASH_ID, model } from '../lib/cost'
import type { NodeSpec } from '../lib/cost'

type Pos = { x: number; y: number; w: number; h: number }

const LAYOUTS: Record<
  string,
  { vbH: number; nodes: Record<string, Pos>; edges: [string, string][] }
> = {
  reasoning: {
    vbH: 470,
    nodes: {
      planner: { x: 35, y: 195, w: 170, h: 80 },
      worker: { x: 335, y: 40, w: 205, h: 80 },
      extract: { x: 335, y: 350, w: 205, h: 80 },
      critic: { x: 625, y: 150, w: 165, h: 80 },
      synth: { x: 815, y: 255, w: 170, h: 80 },
    },
    edges: [
      ['planner', 'worker'],
      ['planner', 'extract'],
      ['worker', 'critic'],
      ['extract', 'critic'],
      ['worker', 'synth'],
      ['critic', 'synth'],
    ],
  },
  pipeline: {
    vbH: 240,
    nodes: {
      extract: { x: 12, y: 80, w: 178, h: 80 },
      classify: { x: 208, y: 80, w: 178, h: 80 },
      summary: { x: 404, y: 80, w: 178, h: 80 },
      enrich: { x: 600, y: 80, w: 178, h: 80 },
      qa: { x: 800, y: 80, w: 185, h: 80 },
    },
    edges: [
      ['extract', 'classify'],
      ['classify', 'summary'],
      ['summary', 'enrich'],
      ['enrich', 'qa'],
    ],
  },
}

function shortModel(id: string): string {
  if (id === FLASH_ID) return 'Gemini Flash'
  return model(id).label.replace('Claude ', '').replace(' (preview)', '')
}

function edgePath(a: Pos, b: Pos): string {
  const x1 = a.x + a.w
  const y1 = a.y + a.h / 2
  const x2 = b.x
  const y2 = b.y + b.h / 2
  const dx = Math.max(50, (x2 - x1) * 0.5)
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`
}

export function AgentGraph({
  scenarioId,
  nodes,
  assignment,
  onToggle,
}: {
  scenarioId: string
  nodes: NodeSpec[]
  assignment: Record<string, string>
  onToggle: (id: string) => void
}) {
  const layout = LAYOUTS[scenarioId]
  if (!layout) return null

  return (
    <div className="graph">
      <svg viewBox={`0 0 1000 ${layout.vbH}`} width="100%" role="img" aria-label="Interactive multi-agent workflow graph">
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3.5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {layout.edges.map(([from, to], i) => {
          const a = layout.nodes[from]
          const b = layout.nodes[to]
          if (!a || !b) return null
          const accent = model(assignment[from] ?? FLASH_ID).accent
          const d = edgePath(a, b)
          const pid = `edge-${scenarioId}-${i}`
          return (
            <g key={pid}>
              <path id={pid} d={d} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={2} />
              {[0, 1, 2].map((k) => (
                <circle key={k} r={3.2} fill={accent} filter="url(#glow)">
                  <animateMotion dur="2.4s" repeatCount="indefinite" begin={`${-k * 0.8}s`}>
                    <mpath href={`#${pid}`} />
                  </animateMotion>
                </circle>
              ))}
            </g>
          )
        })}

        {nodes.map((n) => {
          const p = layout.nodes[n.id]
          if (!p) return null
          const mid = assignment[n.id] ?? FLASH_ID
          const m = model(mid)
          const isFlash = mid === FLASH_ID
          return (
            <g key={n.id} className="gnode" onClick={() => onToggle(n.id)} style={{ cursor: 'pointer' }}>
              <rect
                x={p.x}
                y={p.y}
                width={p.w}
                height={p.h}
                rx={13}
                fill={isFlash ? 'rgba(52,168,83,0.14)' : `${m.accent}22`}
                stroke={m.accent}
                strokeWidth={2}
              />
              <text x={p.x + p.w / 2} y={p.y + 26} textAnchor="middle" className="gnode-label">{n.label}</text>
              <text x={p.x + p.w / 2} y={p.y + 46} textAnchor="middle" className="gnode-role">{n.role}</text>
              <text x={p.x + p.w / 2} y={p.y + 66} textAnchor="middle" className="gnode-model" fill={m.accent}>{shortModel(mid)}</text>
            </g>
          )
        })}
      </svg>
      <div className="graph-hint">
        <span className="pulse-dot" /> Green = Gemini Flash backbone, coloured = frontier model. Tap any node to
        reroute it — the cost below reacts live.
      </div>
    </div>
  )
}
