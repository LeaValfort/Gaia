'use client'

import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { LigneManuelle } from '@/lib/macros/calculateur'

interface CarteMacrosManuelleProps {
  titre: string
  ligne: LigneManuelle
  enSave: boolean
  onChange: (champ: keyof LigneManuelle, valeur: string) => void
  onEnregistrer: () => void
}

/** Mode manuel : kcal et macros saisis pour un type de séance du planning. */
export function CarteMacrosManuelle({ titre, ligne, enSave, onChange, onEnregistrer }: CarteMacrosManuelleProps) {
  return (
    <div
      className="flex flex-col gap-2 rounded-lg border border-neutral-200 p-3 dark:border-neutral-800"
    >
      <p className="text-sm font-medium text-neutral-900 dark:text-neutral-50">
        {titre}
      </p>
      <div className="grid grid-cols-4 gap-1.5">
        {(
          [
            ['kcal', 'kcal'],
            ['proteines', 'P'],
            ['glucides', 'G'],
            ['lipides', 'L'],
          ] as const
        ).map(([champ, lib]) => (
          <div key={champ} className="space-y-1">
            <Label className="text-[10px] text-muted-foreground">{lib}</Label>
            <Input
              type="number"
              min={0}
              disabled={enSave}
              value={ligne[champ]}
              onChange={(e) => onChange(champ, e.target.value)}
              className="h-8 px-1.5 text-xs dark:bg-neutral-950"
            />
          </div>
        ))}
      </div>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={enSave}
        onClick={onEnregistrer}
      >
        {enSave ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            …
          </>
        ) : (
          'Enregistrer'
        )}
      </Button>
    </div>
  )
}
