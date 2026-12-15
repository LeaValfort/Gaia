'use client'

import type { Phase, TypeRepas } from '@/types'

const FILTRES_PHASE: { value: Phase | 'toutes'; label: string }[] = [
  { value: 'toutes',       label: 'Toutes' },
  { value: 'menstruation', label: 'Menstruation' },
  { value: 'folliculaire', label: 'Folliculaire' },
  { value: 'ovulation',   label: 'Ovulation' },
  { value: 'luteale',     label: 'Lutéale' },
]

const FILTRES_REPAS: { value: TypeRepas | 'tous'; label: string }[] = [
  { value: 'tous',      label: 'Tous' },
  { value: 'petit-dej', label: 'Petit-déj' },
  { value: 'dejeuner',  label: 'Déjeuner' },
  { value: 'collation', label: 'Collation' },
  { value: 'diner',     label: 'Dîner' },
]

interface FiltresRecettesProps {
  masquerFiltrePhase: boolean | undefined
  filtrePhase: Phase | 'toutes'
  setFiltrePhase: (v: Phase | 'toutes') => void
  filtreRepas: TypeRepas | 'tous'
  setFiltreRepas: (v: TypeRepas | 'tous') => void
}

/** Mes recettes : filtres par phase et par repas. */
export function FiltresRecettes({ masquerFiltrePhase, filtrePhase, setFiltrePhase, filtreRepas, setFiltreRepas }: FiltresRecettesProps) {
  return (
    <>
    {!masquerFiltrePhase ? (
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {FILTRES_PHASE.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setFiltrePhase(f.value)}
            className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap border transition-colors shrink-0 ${filtrePhase === f.value ? 'bg-violet-600 text-white border-violet-600' : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'}`}
          >
            {f.label}
          </button>
        ))}
      </div>
    ) : null}

    <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
      {FILTRES_REPAS.map((f) => (
        <button key={f.value} onClick={() => setFiltreRepas(f.value)}
          className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap border transition-colors shrink-0 ${filtreRepas === f.value ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 border-transparent' : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'}`}>
          {f.label}
        </button>
      ))}
    </div>
    </>
  )
}
