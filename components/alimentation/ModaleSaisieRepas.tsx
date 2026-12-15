'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { getRecettes } from '@/lib/db/recettes'
import { upsertDailyMealIntake } from '@/lib/db/dailyMealIntake'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { AjoutAliment } from '@/components/alimentation/aliment/AjoutAliment'
import { ChampsTotauxRepas } from '@/components/alimentation/saisie/ChampsTotauxRepas'
import { ChoixRecetteImport } from '@/components/alimentation/saisie/ChoixRecetteImport'
import { parseN, sousTitreObjectifRepas, valeursDepuisRecette, type CleMacro, type ModeSaisie } from '@/lib/alimentation/saisie-repas'
import type { AlimentAjoute, DailyMealIntake, Recipe, TypeJournee } from '@/types'

export interface ModaleSaisieRepasProps {
  ouvert: boolean
  onOuvertChange: (ouvert: boolean) => void
  userId: string
  intake: DailyMealIntake
  typeJournee: TypeJournee
  emoji: string
  libelleRepas: string
  onEnregistre: () => void
  /** Ferme la modale et ouvre les suggestions de recettes. */
  onVersSuggestions?: () => void
}

export function ModaleSaisieRepas({
  ouvert,
  onOuvertChange,
  userId,
  intake,
  typeJournee,
  emoji,
  libelleRepas,
  onEnregistre,
  onVersSuggestions,
}: ModaleSaisieRepasProps) {
  const [mode, setMode] = useState<ModeSaisie>('manuel')
  const [valeurs, setValeurs] = useState<Record<CleMacro, string>>({
    calories: '0',
    proteines: '0',
    glucides: '0',
    lipides: '0',
  })
  const [sourceRecipeId, setSourceRecipeId] = useState<string | null>(null)
  const [ajouts, setAjouts] = useState<AlimentAjoute[]>([])
  const [recherche, setRecherche] = useState('')
  const [recettes, setRecettes] = useState<Recipe[]>([])
  const [chargementRecettes, setChargementRecettes] = useState(false)
  const [erreurRecettes, setErreurRecettes] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState(false)

  const sousTitre = useMemo(
    () => sousTitreObjectifRepas(typeJournee, intake.type_repas),
    [typeJournee, intake.type_repas]
  )

  const recettesFiltrees = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    if (!q) return recettes
    return recettes.filter((r) => {
      if (r.nom.toLowerCase().includes(q)) return true
      return r.ingredients.some((ing) => ing.toLowerCase().includes(q))
    })
  }, [recherche, recettes])

  const chargerRecettes = useCallback(async () => {
    setChargementRecettes(true)
    setErreurRecettes(null)
    try {
      const rows = await getRecettes(supabase, userId)
      setRecettes(rows)
    } catch {
      setErreurRecettes('Impossible de charger tes recettes.')
      setRecettes([])
    } finally {
      setChargementRecettes(false)
    }
  }, [userId])

  useEffect(() => {
    if (!ouvert) return
    setMode('manuel')
    setRecherche('')
    setSourceRecipeId(intake.source_recipe_id ?? null)
    setValeurs({
      calories: String(intake.calories),
      proteines: String(intake.proteines),
      glucides: String(intake.glucides),
      lipides: String(intake.lipides),
    })
    setErr(null)
    setAjouts([])
    void chargerRecettes()
  }, [ouvert, intake, chargerRecettes])

  /** Aliment hors recette : ses macros s'ajoutent à celles déjà saisies pour ce repas. */
  function ajouterAliment(a: AlimentAjoute) {
    setValeurs((v) => ({
      calories: String(parseN(v.calories, 20000) + Math.round(a.calories)),
      proteines: String(parseN(v.proteines, 1000) + Math.round(a.proteines)),
      glucides: String(parseN(v.glucides, 1000) + Math.round(a.glucides)),
      lipides: String(parseN(v.lipides, 1000) + Math.round(a.lipides)),
    }))
    setAjouts((l) => [...l, a])
    setMode('manuel')
  }

  function importerRecette(r: Recipe) {
    setValeurs(valeursDepuisRecette(r))
    setSourceRecipeId(r.id)
    setMode('manuel')
    setErr(null)
  }

  async function enregistrer() {
    setErr(null)
    setEnvoi(true)
    const a = {
      calories: parseN(valeurs.calories, 20000),
      proteines: parseN(valeurs.proteines, 1000),
      glucides: parseN(valeurs.glucides, 1000),
      lipides: parseN(valeurs.lipides, 1000),
    }
    const res = await upsertDailyMealIntake(supabase, userId, {
      date: intake.date,
      type_repas: intake.type_repas,
      quantite_realisee: 0,
      quantite_cible: 1,
      calories: a.calories,
      proteines: a.proteines,
      glucides: a.glucides,
      lipides: a.lipides,
      objectif_calories: null,
      objectif_proteines: null,
      objectif_glucides: null,
      objectif_lipides: null,
      nom_personnalise: null,
      source_recipe_id: sourceRecipeId,
    })
    setEnvoi(false)
    if (!res.ok) {
      setErr(res.message ?? 'Erreur enregistrement')
      return
    }
    onEnregistre()
    onOuvertChange(false)
  }

  return (
    <Dialog open={ouvert} onOpenChange={onOuvertChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <span aria-hidden>{emoji}</span>
            {libelleRepas}
          </DialogTitle>
          <DialogDescription className="text-left text-sm text-muted-foreground">
            {sousTitre}
          </DialogDescription>
        </DialogHeader>

        <div
          className="grid grid-cols-3 gap-1 rounded-lg border border-neutral-200 bg-neutral-100/80 p-1 dark:border-neutral-700 dark:bg-neutral-800/50"
          role="tablist"
        >
          {(
            [
              { id: 'manuel' as const, label: 'Totaux' },
              { id: 'aliment' as const, label: '+ Aliment' },
              { id: 'recette' as const, label: 'Recette' },
            ] as const
          ).map(({ id, label }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => setMode(id)}
              className={cn(
                'rounded-md px-2 py-2 text-xs font-medium transition-colors sm:text-sm',
                mode === id
                  ? 'bg-white text-neutral-900 shadow-sm dark:bg-neutral-900 dark:text-neutral-50'
                  : 'text-muted-foreground hover:text-neutral-800 dark:hover:text-neutral-200'
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === 'aliment' ? (
          <AjoutAliment onAjouter={ajouterAliment} />
        ) : mode === 'recette' ? (
          <ChoixRecetteImport
            recettes={recettes}
            recettesFiltrees={recettesFiltrees}
            recherche={recherche}
            onRecherche={setRecherche}
            chargement={chargementRecettes}
            erreur={erreurRecettes}
            onImporter={importerRecette}
            onVersSuggestions={
              onVersSuggestions
                ? () => {
                    onOuvertChange(false)
                    onVersSuggestions()
                  }
                : undefined
            }
          />
        ) : (
          <ChampsTotauxRepas
            ajouts={ajouts}
            valeurs={valeurs}
            idPrefixe={`modale-repas-${intake.type_repas}`}
            onChange={(cle, v) => setValeurs((prev) => ({ ...prev, [cle]: v }))}
          />
        )}

        {err ? <p className="text-sm text-red-600 dark:text-red-400">{err}</p> : null}

        <Button
          type="button"
          disabled={envoi}
          className={cn(
            'h-10 w-full bg-amber-600 text-white hover:bg-amber-700',
            'dark:bg-amber-600 dark:hover:bg-amber-700'
          )}
          onClick={() => void enregistrer()}
        >
          {envoi ? 'Enregistrement…' : 'Enregistrer'}
        </Button>

        <Button
          type="button"
          variant="ghost"
          className="h-10 w-full"
          onClick={() => onOuvertChange(false)}
        >
          Annuler
        </Button>
      </DialogContent>
    </Dialog>
  )
}
