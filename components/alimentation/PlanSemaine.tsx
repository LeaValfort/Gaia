'use client'

import { useState } from 'react'
import { addDays, format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'
import { supabase } from '@/lib/supabase'
import { BarreOutilsSemaine } from './BarreOutilsSemaine'
import { addShoppingItem } from '@/lib/db/courses'
import { getLundiSemaine, getTypeJournee } from '@/lib/nutrition'
import { calculerBudgetMacroJour, extraireIngredientsSemaine } from '@/lib/mealplan'
import { devinerAssignation } from '@/lib/data/courses'
import { OPTIONS_PETIT_DEJ } from '@/lib/data/petitsdejeuners'
import { useEnseignes } from '@/hooks/useEnseignes'
import type { CycleStats, BudgetMacroJour } from '@/types'
import CartePlanJour from './CartePlanJour'
import { HistoriqueSemaines } from './HistoriqueSemaines'
import { RecapSemaine } from './RecapSemaine'
import { useSemainesPlanifiees } from '@/hooks/useSemainesPlanifiees'
import { DialogueAjoutCourses, type IngredientConfirme } from './DialogueAjoutCourses'
import { usePlanSemaine } from '@/hooks/usePlanSemaine'
import { phasePourDatePlan } from '@/lib/alimentation/phase-plan'

interface PlanSemaineProps {
  userId: string
  weekStart: string
  sansSuiviCycle?: boolean
  /** Début du cycle courant (dernier en base ou préférence) — pour calculer la phase par jour */
  effectiveStart: string | null
  cycleLength: number
  stats: CycleStats | null
}

export default function PlanSemaine({
  userId,
  weekStart: weekStartInitial,
  sansSuiviCycle,
  effectiveStart,
  cycleLength,
  stats,
}: PlanSemaineProps) {
  const [weekStart, setWeekStart] = useState(weekStartInitial)
  const [exportant, setExportant]   = useState(false)
  const [dialogueCoursesOuvert, setDialogueCoursesOuvert] = useState(false)
  const [avecIA, setAvecIA] = useState(true)
  const [vue, setVue] = useState<'detail' | 'recap'>('detail')
  const { enseignes } = useEnseignes(userId)

  const dates = Array.from({ length: 7 }, (_, i) =>
    format(addDays(parseISO(weekStart), i), 'yyyy-MM-dd')
  )
  const phaseDe = (d: string) => phasePourDatePlan(d, sansSuiviCycle, effectiveStart, cycleLength, stats)
  const p = usePlanSemaine(userId, weekStart, dates, phaseDe, Boolean(sansSuiviCycle))
  const { plans, recettes, chargement, generant, erreur, plansComplets, handleUpdate, handleDelete, handleVider } = p
  const semainesPlanifiees = useSemainesPlanifiees(userId, plans.length)

  const semainePrecedente = () => setWeekStart(getLundiSemaine(addDays(parseISO(weekStart), -7)))
  const semaineSuivante   = () => setWeekStart(getLundiSemaine(addDays(parseISO(weekStart),  7)))

  const budgets: BudgetMacroJour[] = dates.map((date) => {
    const pdPlan = plansComplets.find((p) => p.date === date && p.type_repas === 'petit-dej')
    const phaseDuJour = phaseDe(date)
    return calculerBudgetMacroJour(
      date,
      phaseDuJour,
      getTypeJournee(parseISO(date)),
      pdPlan?.petitDej ?? null,
      pdPlan?.portions ?? 1,
      { sansSuiviCycle: Boolean(sansSuiviCycle) }
    )
  })

  const ingredientsSemaine = extraireIngredientsSemaine(plansComplets)

  const confirmerExportCourses = async (tous: IngredientConfirme<{ nom: string; quantite: string }>[]) => {
    setExportant(true)
    try {
      for (const ing of tous) {
        const { rayon, enseigne } = devinerAssignation(ing.nom, enseignes)
        await addShoppingItem(supabase, userId, {
          week_start: weekStart,
          nom: ing.nom,
          quantite: ing.quantite || null,
          enseigne,
          rayon,
          source: 'manuel',
          deja_en_stock: ing.dejaEnStock,
        })
      }
      toast.success(`${tous.length} ingrédients ajoutés à la liste de courses`)
    } finally { setExportant(false) }
  }

  const labelSemaine = format(parseISO(weekStart), "'Semaine du' d MMMM yyyy", { locale: fr })

  return (
    <div className="flex flex-col gap-4">
      <BarreOutilsSemaine
        labelSemaine={labelSemaine}
        onPrecedente={semainePrecedente}
        onSuivante={semaineSuivante}
        avecIA={avecIA}
        onAvecIA={setAvecIA}
        generant={generant}
        chargement={chargement}
        exportant={exportant}
        semaineVide={plans.length === 0}
        onGenerer={() => void p.generer(avecIA)}
        onCourses={() => setDialogueCoursesOuvert(true)}
        onVider={handleVider}
      />

      <HistoriqueSemaines semaines={semainesPlanifiees} active={weekStart} onChoisir={setWeekStart} />

      <div className="grid grid-cols-2 gap-1 rounded-lg border border-neutral-200 bg-neutral-100/80 p-1 text-sm dark:border-neutral-700 dark:bg-neutral-800/50">
        {(['detail', 'recap'] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setVue(v)}
            className={vue === v ? 'rounded-md bg-white py-1.5 font-medium shadow-sm dark:bg-neutral-900' : 'rounded-md py-1.5 text-muted-foreground'}
          >
            {v === 'detail' ? 'Détail par jour' : 'Récap de la semaine'}
          </button>
        ))}
      </div>

      {avecIA && (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Quand tu génères la semaine, Gaia complète avec quelques suggestions IA pour les repas où tu as peu de recettes enregistrées — elles sont sauvegardées comme des recettes normales, modifiables ou supprimables comme les autres.
        </p>
      )}

      {recettes.length === 0 && !chargement && (
        <p className="text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 rounded-lg px-3 py-2">
          💡 Sauvegarde d&apos;abord quelques recettes dans &ldquo;Plus → Mes recettes perso&rdquo; pour que la génération automatique puisse les utiliser.
        </p>
      )}

      {chargement ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40 w-full rounded-2xl" />)}
        </div>
      ) : erreur ? (
        <p className="text-sm text-red-500">{erreur}</p>
      ) : vue === 'recap' ? (
        <RecapSemaine dates={dates} plans={plansComplets} />
      ) : (
        <div className="flex flex-col gap-3">
          {dates.map((date, i) => (
            <CartePlanJour
              key={date}
              date={date}
              weekStart={weekStart}
              phase={phaseDe(date)}
              typeJournee={getTypeJournee(parseISO(date))}
              sansSuiviCycle={sansSuiviCycle}
              plans={plansComplets.filter((p) => p.date === date)}
              budget={budgets[i]!}
              recettesDisponibles={recettes}
              optionsPetitDej={OPTIONS_PETIT_DEJ}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <DialogueAjoutCourses
        ouvert={dialogueCoursesOuvert}
        onOuvertChange={setDialogueCoursesOuvert}
        ingredients={ingredientsSemaine}
        onConfirmer={confirmerExportCourses}
      />
    </div>
  )
}
