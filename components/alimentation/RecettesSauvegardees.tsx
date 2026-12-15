'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Search } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { supabase } from '@/lib/supabase'
import { getRecettes, deleteRecette } from '@/lib/db/recettes'
import { CarteRecette } from './CarteRecette'
import { FormRecettePersoRapide } from '@/components/alimentation/FormRecettePersoRapide'
import type { Phase, TypeRepas, Recipe } from '@/types'
import { FiltresRecettes } from '@/components/alimentation/FiltresRecettes'
import { RecettesVides } from '@/components/alimentation/RecettesVides'

interface RecettesSauvegardeeProps {
  userId: string
  phase: Phase
  masquerFiltrePhase?: boolean
  onVersSuggestions?: () => void
}

export function RecettesSauvegardees({
  userId,
  phase,
  masquerFiltrePhase,
  onVersSuggestions,
}: RecettesSauvegardeeProps) {
  const [recettes, setRecettes]       = useState<Recipe[]>([])
  const [chargement, setChargement]   = useState(true)
  const [erreur, setErreur]           = useState<string | null>(null)
  const [filtrePhase, setFiltrePhase] = useState<Phase | 'toutes'>(phase)
  const [filtreRepas, setFiltreRepas] = useState<TypeRepas | 'tous'>('tous')
  const [recherche, setRecherche] = useState('')
  const [erreurSuppression, setErreurSuppression] = useState<string | null>(null)

  const charger = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!opts?.silent) {
        setChargement(true)
        setErreur(null)
      }
      try {
        const data = await getRecettes(supabase, userId)
        setRecettes(data)
      } catch {
        if (!opts?.silent) setErreur('Impossible de charger les recettes.')
      } finally {
        if (!opts?.silent) setChargement(false)
      }
    },
    [userId]
  )

  useEffect(() => {
    void charger()
  }, [charger])

  useEffect(() => {
    if (masquerFiltrePhase) setFiltrePhase('toutes')
  }, [masquerFiltrePhase])

  async function handleDelete(id: string) {
    setErreurSuppression(null)
    setRecettes((prev) => prev.filter((r) => r.id !== id))
    const succes = await deleteRecette(supabase, userId, id)
    if (!succes) {
      // La suppression n'a pas été confirmée côté serveur : on restaure la vraie liste
      // plutôt que de laisser croire que la recette a disparu alors qu'elle est toujours là.
      setErreurSuppression('La suppression a échoué, la recette a été restaurée.')
      void charger({ silent: true })
    }
  }

  const recettesFiltrees = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    return recettes.filter((r) => {
      const okPhase = filtrePhase === 'toutes' || r.phase === filtrePhase || r.phase === null
      const okRepas = filtreRepas === 'tous' || r.type_repas === filtreRepas
      if (!okPhase || !okRepas) return false
      if (!q) return true
      if (r.nom.toLowerCase().includes(q)) return true
      return r.ingredients.some((ing) => ing.toLowerCase().includes(q))
    })
  }, [recettes, filtrePhase, filtreRepas, recherche])

  if (chargement) return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[1,2,3,4,5].map((i) => <Skeleton key={i} className="h-7 w-24 rounded-full shrink-0" />)}
      </div>
      <div className="flex flex-col gap-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-14 w-full rounded-xl" />
        ))}
      </div>
    </div>
  )

  if (erreur) return <p className="text-sm text-red-500 dark:text-red-400 py-4">{erreur}</p>

  const phasePourForm = filtrePhase === 'toutes' ? null : filtrePhase

  return (
    <div className="flex flex-col gap-4">

      <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50/80 dark:bg-neutral-900/40 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">Ajouter une recette à la main</p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 max-w-md">
            Ingrédients, étapes et macros pour <span className="font-medium">1 portion</span> (tu peux copier depuis Yazio).
            {!masquerFiltrePhase && (
              <> La phase du filtre ci-dessous est proposée par défaut dans le formulaire.</>
            )}
          </p>
        </div>
        <FormRecettePersoRapide
          userId={userId}
          phaseInitiale={phasePourForm}
          onCree={() => void charger({ silent: true })}
        />
      </div>

      <FiltresRecettes masquerFiltrePhase={masquerFiltrePhase} filtrePhase={filtrePhase} setFiltrePhase={setFiltrePhase} filtreRepas={filtreRepas} setFiltreRepas={setFiltreRepas} />

      {erreurSuppression ? (
        <p className="text-xs text-red-500 dark:text-red-400">{erreurSuppression}</p>
      ) : null}

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder="Nom, ingrédient…"
          className="h-9 pl-9"
          aria-label="Rechercher dans tes recettes"
        />
      </div>

      {onVersSuggestions ? (
        <button
          type="button"
          onClick={onVersSuggestions}
          className="self-start text-sm text-muted-foreground underline-offset-2 hover:text-neutral-900 hover:underline dark:hover:text-neutral-200"
        >
          Chercher dans les suggestions →
        </button>
      ) : null}

      {recettesFiltrees.length === 0 ? (
        <RecettesVides aucuneRecette={recettes.length === 0} avecRecherche={!!recherche.trim()} onVersSuggestions={onVersSuggestions} />

      ) : (
        <div className="flex flex-col gap-2">
          {recettesFiltrees.map((r) => (
            <CarteRecette key={r.id} recette={r} userId={userId} onDelete={handleDelete} />
          ))}
        </div>
      )}

    </div>
  )
}
