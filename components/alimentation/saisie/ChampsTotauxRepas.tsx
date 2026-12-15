'use client'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CHAMPS, type CleMacro } from '@/lib/alimentation/saisie-repas'
import type { AlimentAjoute } from '@/types'

interface ChampsTotauxRepasProps {
  ajouts: AlimentAjoute[]
  valeurs: Record<CleMacro, string>
  idPrefixe: string
  onChange: (cle: CleMacro, valeur: string) => void
}

/** Saisie d'un repas, onglet « Totaux » : aliments ajoutés + kcal et macros à la main. */
export function ChampsTotauxRepas({ ajouts, valeurs, idPrefixe, onChange }: ChampsTotauxRepasProps) {
  return (
    <div className="flex flex-col gap-3">
      {ajouts.length > 0 ? (
        <ul className="rounded-lg bg-amber-50/70 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          {ajouts.map((a, i) => (
            <li key={`${a.nom}-${i}`}>
              + {a.nom} ({a.grammes} g) : {a.calories} kcal
            </li>
          ))}
        </ul>
      ) : null}
      {CHAMPS.map(({ cle, label, unite, max }) => (
        <div key={cle} className="flex flex-col gap-1.5">
          <Label htmlFor={`${idPrefixe}-${cle}`} className="text-sm">
            {label} ({unite})
          </Label>
          <Input
            id={`${idPrefixe}-${cle}`}
            type="number"
            min={0}
            max={max}
            inputMode="numeric"
            value={valeurs[cle]}
            onChange={(e) => onChange(cle, e.target.value)}
            className="h-10"
          />
        </div>
      ))}
    </div>
  )
}
