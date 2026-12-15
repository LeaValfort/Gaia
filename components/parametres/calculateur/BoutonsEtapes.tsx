'use client'

import { ChevronLeft, ChevronRight, Loader2, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface BoutonsEtapesProps {
  etape: number
  chargement: boolean
  peutAppliquer: boolean
  onPrecedent: () => void
  onSuivant: () => void
  onVoirResultats: () => void
  onRecalculer: () => void
  onAppliquer: () => void
}

/** Calculateur : boutons Précédent / Suivant / Voir les résultats / Appliquer. */
export function BoutonsEtapes({ etape, chargement, peutAppliquer, onPrecedent, onSuivant, onVoirResultats, onRecalculer, onAppliquer }: BoutonsEtapesProps) {
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      {etape > 0 && etape < 3 ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onPrecedent}
          disabled={chargement}
        >
          <ChevronLeft className="size-4" />
          Précédent
        </Button>
      ) : null}

      {etape < 2 ? (
        <Button
          type="button"
          size="sm"
          className="ml-auto bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-600"
          onClick={onSuivant}
        >
          Suivant
          <ChevronRight className="size-4" />
        </Button>
      ) : null}

      {etape === 2 ? (
        <Button
          type="button"
          size="sm"
          className="ml-auto bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-600"
          onClick={onVoirResultats}
        >
          Voir les résultats
          <ChevronRight className="size-4" />
        </Button>
      ) : null}

      {etape === 3 ? (
        <>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRecalculer}
            disabled={chargement}
          >
            <RotateCcw className="size-4" />
            Recalculer
          </Button>
          <Button
            type="button"
            size="sm"
            className="ml-auto bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-600"
            onClick={onAppliquer}
            disabled={chargement || !peutAppliquer}
          >
            {chargement ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Enregistrement…
              </>
            ) : (
              'Appliquer ces macros'
            )}
          </Button>
        </>
      ) : null}
    </div>
  )
}
