'use client'

import { Slider } from '@/components/ui/slider'
import { cn } from '@/lib/utils'
import { ENERGY_MAX, ENERGY_MIN, PAIN_MAX, PAIN_MIN } from '@/types'

interface EnergieDouleurProps {
  energie: number
  setEnergie: (v: number) => void
  douleur: number
  setDouleur: (v: number) => void
}

/** Journal : énergie (1 à 5) et douleur (0 à 10). */
export function EnergieDouleur({ energie, setEnergie, douleur, setDouleur }: EnergieDouleurProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Énergie
        </p>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: ENERGY_MAX }, (_, i) => i + ENERGY_MIN).map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setEnergie(val)}
              className={cn(
                'h-10 w-10 rounded-xl text-sm font-semibold transition-all',
                energie === val
                  ? 'scale-110 bg-amber-600 text-white dark:bg-amber-600'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-700'
              )}
            >
              {val}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Douleur
          </p>
          <p className="text-sm font-semibold tabular-nums">
            {douleur} / {PAIN_MAX}
          </p>
        </div>
        <Slider
          min={PAIN_MIN}
          max={PAIN_MAX}
          value={douleur}
          onValueChange={setDouleur}
          aria-label="Niveau de douleur de 0 à 10"
        />
      </div>
    </div>
  )
}
