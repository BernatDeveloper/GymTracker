import { useState } from 'react'
import { RecordsSection } from '../components/RecordsSection'
import { AchievementsSection } from '../components/AchievementsSection'

type Tab = 'records' | 'achievements'

/** Fase 28.1: antes "PRs" (`/prs`, solo récords); ahora "Logros" (`/logros`), con récords y logros dentro. */
export function Achievements() {
  const [tab, setTab] = useState<Tab>('records')

  return (
    <div className="flex flex-col gap-4 py-6">
      <p className="font-display text-3xl">Logros</p>

      <div role="tablist" aria-label="Sección" className="flex gap-2">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'records'}
          onClick={() => setTab('records')}
          className={`flex-1 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
            tab === 'records' ? 'border-accent bg-accent text-accent-ink' : 'border-border text-ink-muted'
          }`}
        >
          Récords
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'achievements'}
          onClick={() => setTab('achievements')}
          className={`flex-1 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
            tab === 'achievements' ? 'border-accent bg-accent text-accent-ink' : 'border-border text-ink-muted'
          }`}
        >
          Logros
        </button>
      </div>

      {tab === 'records' ? <RecordsSection /> : <AchievementsSection />}
    </div>
  )
}
