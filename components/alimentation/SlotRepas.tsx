'use client'

import { useState } from 'react'
import { Plus, Minus, X, Search } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { TypeRepas, MealPlan, MealPlanComplet, Recipe, OptionPetitDej, Phase } from '@/types'
import { ModaleRemplacerRecette } from './ModaleRemplacerRecette'
import { calculerMacrosAvecPortions } from '@/lib/mealplan'

const LABELS_REPAS: Record<TypeRepas, string> = {
  'petit-dej': '🌅 Petit-déj',
  'dejeuner':  '☀️ Déjeuner',
  'collation': '🍎 Collation',
  'diner':     '🌙 Dîner',
}

interface SlotRepasProps {
  typeRepas: TypeRepas
  plan: MealPlanComplet | null
  recettesDisponibles: Recipe[]
  optionsPetitDej: OptionPetitDej[]
  date: string
  weekStart: string
  onUpdate: (plan: Omit<MealPlan, 'id' | 'user_id' | 'created_at'>) => void
  onDelete: (planId: string) => void
  /** Phase du jour, pour orienter les idées IA lors d'un choix. */
  phase?: Phase
}

/**
 * Un créneau du planning : recette, petit-déj type, ou repas noté par son seul nom
 * (colonne `notes`, sans recette). Clic sur le nom ou sur la case vide : fenêtre de
 * recherche (toutes mes recettes, idées IA, nom libre).
 */
export default function SlotRepas({
  typeRepas, plan, recettesDisponibles, optionsPetitDej, date, weekStart, onUpdate, onDelete, phase = 'folliculaire',
}: SlotRepasProps) {
  const [popoverOuvert, setPopoverOuvert] = useState(false)
  const [modale, setModale] = useState(false)
  const portions = plan?.portions ?? 1
  const base = { week_start: weekStart, date, type_repas: typeRepas }

  const choisirRecette = (r: Recipe) => {
    onUpdate({ ...base, recette_id: r.id, petit_dej_id: null, portions, notes: null })
    setModale(false)
  }
  const choisirNomLibre = (nom: string) => {
    onUpdate({ ...base, recette_id: null, petit_dej_id: null, portions, notes: nom })
    setModale(false)
  }
  const choisirPetitDej = (pd: OptionPetitDej) => {
    onUpdate({ ...base, recette_id: null, petit_dej_id: pd.id, portions: 1, notes: null })
    setPopoverOuvert(false)
  }
  const changerPortions = (delta: number) => {
    if (!plan) return
    onUpdate({ ...base, recette_id: plan.recette_id, petit_dej_id: plan.petit_dej_id, portions: Math.max(1, Math.min(4, plan.portions + delta)), notes: plan.notes })
  }

  const modaleChoix = (
    <ModaleRemplacerRecette
      ouvert={modale}
      onOuvertChange={setModale}
      typeRepas={typeRepas}
      phase={phase}
      recettes={recettesDisponibles}
      onChoisir={choisirRecette}
      onNomLibre={choisirNomLibre}
      titre={plan ? 'Remplacer ce repas' : `Choisir : ${LABELS_REPAS[typeRepas]}`}
    />
  )

  const nomLibre = plan && !plan.recette && !plan.petitDej ? plan.notes?.trim() : undefined

  // Créneau rempli
  if (plan && (plan.recette || plan.petitDej || nomLibre)) {
    const nom = plan.recette?.nom ?? plan.petitDej?.nom ?? nomLibre ?? ''
    const macros = plan.recette
      ? calculerMacrosAvecPortions(plan.recette, plan.portions)
      : plan.petitDej
        ? { calories: plan.petitDej.calories * plan.portions, proteines: plan.petitDej.proteines * plan.portions }
        : null

    return (
      <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 p-2 text-xs flex flex-col gap-1">
        <div className="flex items-start justify-between gap-1">
          {plan.petitDej ? (
            <span className="font-medium text-neutral-800 dark:text-neutral-200 leading-tight line-clamp-2">{nom}</span>
          ) : (
            <button
              type="button"
              onClick={() => setModale(true)}
              className="text-left font-medium text-neutral-800 underline-offset-2 hover:underline dark:text-neutral-200 leading-tight line-clamp-2"
            >
              {nom}
            </button>
          )}
          <button onClick={() => onDelete(plan.id)} className="text-neutral-400 hover:text-red-500 shrink-0 mt-0.5" aria-label="Supprimer">
            <X size={12} />
          </button>
        </div>

        {macros ? (
          <p className="text-neutral-400 text-xs">{macros.calories} kcal · {macros.proteines}g P</p>
        ) : (
          <p className="text-neutral-400 text-xs italic">Repas libre, sans macros</p>
        )}

        <div className="flex items-center gap-1 mt-0.5">
          <button onClick={() => changerPortions(-1)} className="hover:text-neutral-700 dark:hover:text-neutral-200" aria-label="Moins">
            <Minus size={12} />
          </button>
          <span className="min-w-[20px] text-center">{plan.portions}p</span>
          <button onClick={() => changerPortions(1)} className="hover:text-neutral-700 dark:hover:text-neutral-200" aria-label="Plus">
            <Plus size={12} />
          </button>
        </div>
        {plan.petitDej ? null : modaleChoix}
      </div>
    )
  }

  const caseVide = 'w-full rounded-lg border border-dashed border-neutral-300 dark:border-neutral-600 hover:border-neutral-400 dark:hover:border-neutral-500 p-2 flex items-center gap-1.5 text-xs text-neutral-400 dark:text-neutral-500 hover:text-neutral-600 dark:hover:text-neutral-400 transition-colors'

  // Créneau vide (hors petit-déj) : directement la fenêtre de recherche.
  if (typeRepas !== 'petit-dej') {
    return (
      <>
        <button type="button" onClick={() => setModale(true)} className={caseVide}>
          <Plus size={12} />
          <span>{LABELS_REPAS[typeRepas]}</span>
        </button>
        {modaleChoix}
      </>
    )
  }

  // Petit-déj vide : petits-déj types, ou recherche / nom libre.
  return (
    <>
      <Popover open={popoverOuvert} onOpenChange={setPopoverOuvert}>
        <PopoverTrigger className={caseVide}>
          <Plus size={12} />
          <span>{LABELS_REPAS[typeRepas]}</span>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-2 max-h-72 overflow-y-auto" align="start">
          <button
            type="button"
            onClick={() => {
              setPopoverOuvert(false)
              setModale(true)
            }}
            className="mb-1 flex w-full items-center gap-1.5 rounded-lg p-2 text-left text-xs font-medium text-violet-700 hover:bg-violet-50 dark:text-violet-300 dark:hover:bg-violet-950/40"
          >
            <Search size={12} /> Chercher dans mes recettes ou noter un nom
          </button>
          {optionsPetitDej.map((pd) => (
            <button
              key={pd.id}
              onClick={() => choisirPetitDej(pd)}
              className="w-full text-left rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700 p-2 text-xs flex flex-col gap-0.5"
            >
              <span className="font-medium">{pd.emoji} {pd.nom}</span>
              <span className="text-neutral-400">{pd.calories} kcal · {pd.proteines}g P · {pd.tempsMin} min</span>
            </button>
          ))}
        </PopoverContent>
      </Popover>
      {modaleChoix}
    </>
  )
}
