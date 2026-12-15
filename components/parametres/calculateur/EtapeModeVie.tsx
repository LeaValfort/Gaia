'use client'

import { Footprints } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { OPTIONS_ACTIVITE, SOMMEIL_MAX, SOMMEIL_MIN } from '@/lib/macros/calculateur'
import { cn } from '@/lib/utils'
import type { NiveauActivite } from '@/types'

interface EtapeModeVieProps {
  activite: NiveauActivite | null
  setActivite: (v: NiveauActivite) => void
  sommeil: number
  setSommeil: (v: number) => void
  pas: string
  setPas: (v: string) => void
}

/** Calculateur, étape 2 : niveau d'activité, sommeil et pas quotidiens. */
export function EtapeModeVie({ activite, setActivite, sommeil, setSommeil, pas, setPas }: EtapeModeVieProps) {
  return (
      <div className="space-y-5">
        <div className="space-y-2">
          <Label>Niveau d&apos;activité général</Label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {OPTIONS_ACTIVITE.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActivite(opt.id)}
                className={cn(
                  'rounded-xl border p-3 text-left transition-colors',
                  activite === opt.id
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
        </div>
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <Label htmlFor="macro-sommeil">Qualité du sommeil</Label>
            <span className="text-sm font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
              {sommeil} h / nuit
            </span>
          </div>
          <Slider
            id="macro-sommeil"
            min={SOMMEIL_MIN}
            max={SOMMEIL_MAX}
            value={sommeil}
            onValueChange={setSommeil}
            aria-label="Heures de sommeil par nuit"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="macro-pas" className="flex items-center gap-1.5">
            <Footprints className="size-3.5" aria-hidden />
            Pas quotidiens moyens
          </Label>
          <Input
            id="macro-pas"
            type="number"
            min={0}
            max={50000}
            step={500}
            value={pas}
            onChange={(e) => setPas(e.target.value)}
            className="bg-white dark:bg-neutral-950"
          />
        </div>
      </div>
  )
}
