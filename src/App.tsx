import { useEffect, useState } from 'react'
import { Act1Anatomy } from './components/Act1Anatomy'
import { Act2CostRace } from './components/Act2CostRace'
import { Act3Forecast } from './components/Act3Forecast'
import { PRICING_META } from './lib/cost'

const SECTIONS = [
  { n: 1, nav: 'The five variables' },
  { n: 2, nav: 'Multi-agent workflow' },
  { n: 3, nav: 'Fleet forecast' },
]

export default function App() {
  const [section, setSection] = useState(1)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setSection((a) => Math.min(3, a + 1))
      if (e.key === 'ArrowLeft') setSection((a) => Math.max(1, a - 1))
      if (['1', '2', '3'].includes(e.key)) setSection(Number(e.key))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <span className="dot" />
          <div>
            <div className="brand-title">Tokens — the atomic unit of the AI economy</div>
            <div className="brand-sub">Every workflow decision is a spending decision</div>
          </div>
        </div>
        <nav className="nav">
          {SECTIONS.map((s) => (
            <button key={s.n} className={s.n === section ? 'active' : ''} onClick={() => setSection(s.n)}>
              {s.nav}
            </button>
          ))}
        </nav>
      </header>

      <main className="act">
        {section === 1 && <Act1Anatomy />}
        {section === 2 && <Act2CostRace />}
        {section === 3 && <Act3Forecast />}
      </main>

      <footer className="footer">
        <span>Prices updated {PRICING_META.updated} · deterministic model, not a guarantee</span>
        <span className="hint">← → to move between sections</span>
      </footer>
    </div>
  )
}
