'use client'

import { Star } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

interface HumeurRapportProps {
  humeur: string
  setHumeur: (v: string) => void
  rapport: boolean
  onBasculerRapport: () => void
}

/** Journal : humeur du jour et étoile « rapport ». */
export function HumeurRapport({ humeur, setHumeur, rapport, onBasculerRapport }: HumeurRapportProps) {
  return (
    <div className="flex items-end gap-2">
      <div className="flex-1 space-y-1.5">
        <Label htmlFor="humeur-jour">Humeur</Label>
        <Input
          id="humeur-jour"
          value={humeur}
          onChange={(e) => setHumeur(e.target.value)}
          placeholder="En un mot ou une phrase…"
          className="dark:bg-neutral-950"
        />
      </div>
      <button
        type="button"
        onClick={onBasculerRapport}
        aria-pressed={rapport}
        aria-label={rapport ? 'Rapport signalé ce jour — cliquer pour retirer' : 'Signaler un rapport ce jour'}
        title={rapport ? 'Rapport signalé ce jour' : 'Signaler un rapport'}
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors',
          rapport
            ? 'border-amber-300 bg-amber-100 text-amber-600 dark:border-amber-800 dark:bg-amber-900/40 dark:text-amber-400'
            : 'border-neutral-200 bg-neutral-100 text-neutral-400 hover:bg-neutral-200 dark:border-neutral-700 dark:bg-neutral-800 dark:hover:bg-neutral-700'
        )}
      >
        <Star className="size-4" fill={rapport ? 'currentColor' : 'none'} aria-hidden />
      </button>
    </div>
  )
}
