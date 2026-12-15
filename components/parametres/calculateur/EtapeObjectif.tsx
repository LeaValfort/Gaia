'use client'

import { OPTIONS_OBJECTIF } from '@/lib/macros/calculateur'
import { cn } from '@/lib/utils'
import type { Objectif } from '@/types'

interface EtapeObjectifProps {
  objectif: Objectif | null
  setObjectif: (v: Objectif) => void
}

/** Calculateur, étape 3 : objectif (perte, maintien, prise). */
export function EtapeObjectif({ objectif, setObjectif }: EtapeObjectifProps) {
  return (
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {OPTIONS_OBJECTIF.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setObjectif(opt.id)}
            className={cn(
              'rounded-xl border p-3 text-left transition-colors',
              objectif === opt.id
                ? 'border-amber-600 bg-amber-50 dark:border-amber-500 dark:bg-amber-950/30'
                : 'border-neutral-200 bg-white hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-950 dark:hover:border-neutral-700'
            )}
          >
            <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
              {opt.label}
            </p>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
              {opt.description}
            </p>
          </button>
        ))}
      </div>
  )
}
