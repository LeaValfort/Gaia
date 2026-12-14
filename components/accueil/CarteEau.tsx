'use client'

import { Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useEau } from '@/hooks/useEau'
import { VERRE_ML } from '@/lib/hydratation'
import { cn } from '@/lib/utils'

interface CarteEauProps {
  userId: string
  date: string
  objectif: number
}

/** Accueil : verres d'eau du jour, à toucher pour remplir. */
export function CarteEau({ userId, date, objectif }: CarteEauProps) {
  const { verres, chargement, erreur, changer } = useEau(userId, date)
  const cases = Math.max(objectif, verres)

  return (
    <section className="space-y-3 rounded-2xl border border-sky-200 bg-white p-4 dark:border-sky-900/50 dark:bg-neutral-900">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">💧 Eau</h2>
        <span className="text-xs text-muted-foreground">
          {chargement ? '…' : `${verres}/${objectif} verres · ${((verres * VERRE_ML) / 1000).toLocaleString('fr-FR')} L`}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5" aria-label={`${verres} verres sur ${objectif}`}>
        {Array.from({ length: cases }, (_, i) => (
          <button
            key={i}
            type="button"
            disabled={chargement}
            // Toucher un verre vide le remplit ; toucher le dernier verre plein le vide.
            onClick={() => changer(i < verres ? (i === verres - 1 ? -1 : 0) : 1)}
            className={cn(
              'flex size-9 items-center justify-center rounded-lg border text-base transition-colors',
              i < verres
                ? 'border-sky-400 bg-sky-100 dark:border-sky-600 dark:bg-sky-900/50'
                : 'border-dashed border-neutral-300 opacity-60 dark:border-neutral-700'
            )}
            aria-label={i < verres ? `Verre ${i + 1} bu` : `Ajouter un verre`}
          >
            💧
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => changer(-1)} disabled={chargement || verres === 0} aria-label="Retirer un verre">
          <Minus className="size-4" />
        </Button>
        <Button type="button" size="sm" onClick={() => changer(1)} disabled={chargement} className="flex-1 bg-sky-600 text-white hover:bg-sky-700">
          <Plus className="mr-1 size-4" /> Un verre
        </Button>
      </div>
      {verres >= objectif && !chargement ? <p className="text-xs text-sky-700 dark:text-sky-300">Objectif atteint 🎉</p> : null}
      {erreur ? <p className="text-xs text-red-600 dark:text-red-400">{erreur}</p> : null}
    </section>
  )
}
