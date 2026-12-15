'use client'

import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { macrosRecette } from '@/lib/alimentation/saisie-repas'
import type { Recipe } from '@/types'

interface ChoixRecetteImportProps {
  recettes: Recipe[]
  recettesFiltrees: Recipe[]
  recherche: string
  onRecherche: (v: string) => void
  chargement: boolean
  erreur: string | null
  onImporter: (r: Recipe) => void
  onVersSuggestions?: () => void
}

/** Saisie d'un repas, onglet « Recette » : chercher une recette enregistrée et importer ses macros. */
export function ChoixRecetteImport({ recettes, recettesFiltrees, recherche, onRecherche, chargement, erreur, onImporter, onVersSuggestions }: ChoixRecetteImportProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          type="search"
          value={recherche}
          onChange={(e) => onRecherche(e.target.value)}
          placeholder="Nom ou ingrédient…"
          className="h-10 pl-9"
          aria-label="Filtrer les recettes enregistrées"
        />
      </div>

      {erreur ? <p className="text-sm text-red-600 dark:text-red-400">{erreur}</p> : null}

      {chargement ? (
        <div className="flex flex-col gap-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : recettes.length === 0 ? (
        <div className="flex flex-col items-start gap-2 py-2">
          <p className="text-sm text-muted-foreground">Aucune recette enregistrée pour le moment.</p>
          {onVersSuggestions ? (
            <button
              type="button"
              onClick={onVersSuggestions}
              className="text-sm text-muted-foreground underline-offset-2 hover:text-neutral-900 hover:underline dark:hover:text-neutral-200"
            >
              Chercher dans les suggestions →
            </button>
          ) : null}
        </div>
      ) : recettesFiltrees.length === 0 ? (
        <p className="text-sm text-muted-foreground py-2">Aucun résultat pour cette recherche.</p>
      ) : (
        <ul className="max-h-52 overflow-y-auto rounded-lg border border-neutral-200 dark:border-neutral-800">
          {recettesFiltrees.map((r) => (
            <li key={r.id} className="flex items-center gap-2 border-b border-neutral-100 px-3 py-2.5 last:border-0 dark:border-neutral-800">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-50">{r.nom}</p>
                <p className="text-xs text-muted-foreground">{macrosRecette(r)}</p>
              </div>
              <Button type="button" size="sm" variant="outline" className="shrink-0 h-8 text-xs" onClick={() => onImporter(r)}>
                Importer
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
