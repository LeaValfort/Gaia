'use client'

import { BookOpen } from 'lucide-react'

interface RecettesVidesProps {
  aucuneRecette: boolean
  avecRecherche: boolean
  onVersSuggestions: (() => void) | undefined
}

/** Mes recettes : message quand la liste est vide (aucune recette, ou aucun résultat). */
export function RecettesVides({ aucuneRecette, avecRecherche, onVersSuggestions }: RecettesVidesProps) {
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center">
      <BookOpen size={32} className="text-neutral-300 dark:text-neutral-600" />
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        {aucuneRecette
          ? 'Aucune recette sauvegardée.'
          : avecRecherche
            ? 'Aucun résultat pour cette recherche.'
            : 'Aucune recette pour ces filtres.'}
      </p>
      {aucuneRecette && (
        <p className="text-xs text-neutral-400 dark:text-neutral-500 max-w-xs">
          Utilise le bouton <span className="font-medium">Ajouter une recette</span> ci-dessus, ou{' '}
          {onVersSuggestions ? (
            <button
              type="button"
              onClick={onVersSuggestions}
              className="font-medium underline-offset-2 hover:underline"
            >
              cherche dans les suggestions
            </button>
          ) : (
            'cherche dans les suggestions'
          )}
          .
        </p>
      )}
    </div>
  )
}
