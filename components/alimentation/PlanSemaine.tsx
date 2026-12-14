'use client'

import { useEffect, useState, useCallback } from 'react'
import { addDays, format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Sparkles, ShoppingCart } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { supabase } from '@/lib/supabase'
import { getMealPlanSemaine, upsertMealPlan, deleteMealPlan, getRecettesPourPlanning, viderSemaineMealPlan } from '@/lib/db/mealplan'
import { BoutonViderSemaine } from './BoutonViderSemaine'
import { addShoppingItem } from '@/lib/db/courses'
import { getLundiSemaine, getTypeJournee } from '@/lib/nutrition'
import { getPhasePourDateCalendrier } from '@/lib/cycle'
import { calculerBudgetMacroJour, genererPlanAuto, extraireIngredientsSemaine } from '@/lib/mealplan'
import { completerRecettesAvecIA } from '@/lib/ia/completer-plan-semaine'
import { devinerAssignation } from '@/lib/data/courses'
import { OPTIONS_PETIT_DEJ } from '@/lib/data/petitsdejeuners'
import { useEnseignes } from '@/hooks/useEnseignes'
import type { CycleStats, MealPlan, MealPlanComplet, BudgetMacroJour, Phase, Recipe } from '@/types'
import CartePlanJour from './CartePlanJour'
import { HistoriqueSemaines } from './HistoriqueSemaines'
import { RecapSemaine } from './RecapSemaine'
import { useSemainesPlanifiees } from '@/hooks/useSemainesPlanifiees'
import { DialogueAjoutCourses, type IngredientConfirme } from './DialogueAjoutCourses'

interface PlanSemaineProps {
  userId: string
  weekStart: string
  sansSuiviCycle?: boolean
  /** Début du cycle courant (dernier en base ou préférence) — pour calculer la phase par jour */
  effectiveStart: string | null
  cycleLength: number
  stats: CycleStats | null
}

function phasePourDatePlan(
  dateIso: string,
  sansSuivi: boolean | undefined,
  effectiveStart: string | null,
  cycleLength: number,
  stats: CycleStats | null
): Phase {
  if (sansSuivi || !effectiveStart) return 'folliculaire'
  return getPhasePourDateCalendrier(dateIso, effectiveStart, cycleLength, stats)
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
  const [plans, setPlans]           = useState<MealPlan[]>([])
  const [recettes, setRecettes]     = useState<Recipe[]>([])
  const [chargement, setChargement] = useState(true)
  const [generant, setGenerant]     = useState(false)
  const [exportant, setExportant]   = useState(false)
  const [erreur, setErreur]         = useState<string | null>(null)
  const [dialogueCoursesOuvert, setDialogueCoursesOuvert] = useState(false)
  const [avecIA, setAvecIA] = useState(true)
  const [vue, setVue] = useState<'detail' | 'recap'>('detail')
  const { enseignes } = useEnseignes(userId)
  const semainesPlanifiees = useSemainesPlanifiees(userId, plans.length)

  const dates = Array.from({ length: 7 }, (_, i) =>
    format(addDays(parseISO(weekStart), i), 'yyyy-MM-dd')
  )

  const charger = useCallback(async () => {
    setChargement(true); setErreur(null)
    try {
      const [p, r] = await Promise.all([
        getMealPlanSemaine(supabase, userId, weekStart),
        getRecettesPourPlanning(supabase, userId),
      ])
      setPlans(p); setRecettes(r)
    } catch { setErreur('Impossible de charger le planning.') }
    finally { setChargement(false) }
  }, [userId, weekStart, sansSuiviCycle, effectiveStart, cycleLength, stats])

  useEffect(() => { charger() }, [charger])

  const semainePrecedente = () => setWeekStart(getLundiSemaine(addDays(parseISO(weekStart), -7)))
  const semaineSuivante   = () => setWeekStart(getLundiSemaine(addDays(parseISO(weekStart),  7)))

  const plansComplets: MealPlanComplet[] = plans.map((p) => ({
    ...p,
    recette:  p.recette_id   ? recettes.find((r) => r.id === p.recette_id)   ?? null : null,
    petitDej: p.petit_dej_id ? OPTIONS_PETIT_DEJ.find((pd) => pd.id === p.petit_dej_id) ?? null : null,
  }))

  const budgets: BudgetMacroJour[] = dates.map((date) => {
    const pdPlan = plansComplets.find((p) => p.date === date && p.type_repas === 'petit-dej')
    const phaseDuJour = phasePourDatePlan(date, sansSuiviCycle, effectiveStart, cycleLength, stats)
    return calculerBudgetMacroJour(
      date,
      phaseDuJour,
      getTypeJournee(parseISO(date)),
      pdPlan?.petitDej ?? null,
      pdPlan?.portions ?? 1,
      { sansSuiviCycle: Boolean(sansSuiviCycle) }
    )
  })

  const handleUpdate = async (plan: Omit<MealPlan, 'id' | 'user_id' | 'created_at'>) => {
    const res = await upsertMealPlan(supabase, userId, plan)
    if (!res.ok) toast.error(`Repas non enregistré : ${res.message}`)
    await charger()
  }

  const handleDelete = async (planId: string) => {
    if (await deleteMealPlan(supabase, planId)) setPlans((prev) => prev.filter((p) => p.id !== planId))
    else toast.error('Suppression impossible')
  }

  const handleVider = async () => {
    const res = await viderSemaineMealPlan(supabase, userId, weekStart)
    if (!res.ok) {
      toast.error(`Semaine non vidée : ${res.message}`)
      return false
    }
    setPlans([])
    toast.success('Semaine vidée')
    return true
  }

  const handleGenerer = async () => {
    setGenerant(true)
    try {
      const phases = dates.map((d) => phasePourDatePlan(d, sansSuiviCycle, effectiveStart, cycleLength, stats))
      const types = dates.map((d) => getTypeJournee(parseISO(d)))

      let recettesPourGeneration = recettes
      if (avecIA) {
        const suggestionsSauvegardees = await completerRecettesAvecIA(
          supabase,
          userId,
          recettes,
          phases[0] ?? 'folliculaire',
          types[0] ?? 'repos'
        )
        if (suggestionsSauvegardees.length > 0) {
          recettesPourGeneration = [...recettes, ...suggestionsSauvegardees]
          setRecettes(recettesPourGeneration)
        }
      }

      const nouveaux = genererPlanAuto(dates, phases, types, recettesPourGeneration, OPTIONS_PETIT_DEJ, {
        sansSuiviCycle: Boolean(sansSuiviCycle),
      })
      // Premier échec affiché tel quel (souvent une règle d'accès ou une contrainte en base).
      let echec: string | null = null
      for (const p of nouveaux) {
        const res = await upsertMealPlan(supabase, userId, p)
        if (!res.ok && !echec) echec = res.message
      }
      if (echec) toast.error(`La semaine n’a pas pu être enregistrée : ${echec}`)
      else if (nouveaux.length) toast.success('Semaine enregistrée')
      await charger()
    } finally { setGenerant(false) }
  }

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
      alert(`${tous.length} ingrédients ajoutés à la liste de courses !`)
    } finally { setExportant(false) }
  }

  const labelSemaine = format(parseISO(weekStart), "'Semaine du' d MMMM yyyy", { locale: fr })

  return (
    <div className="flex flex-col gap-4">
      {/* Navigation + boutons */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={semainePrecedente}><ChevronLeft size={16} /></Button>
          <span className="text-sm font-medium min-w-[200px] text-center text-neutral-700 dark:text-neutral-300">
            {labelSemaine}
          </span>
          <Button variant="outline" size="icon" onClick={semaineSuivante}><ChevronRight size={16} /></Button>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <div className="flex items-center gap-1.5">
            <Switch id="plan-semaine-avec-ia" size="sm" checked={avecIA} onCheckedChange={setAvecIA} />
            <Label htmlFor="plan-semaine-avec-ia" className="text-xs text-neutral-600 dark:text-neutral-400">
              Avec IA
            </Label>
          </div>
          <Button size="sm" onClick={handleGenerer} disabled={generant || chargement} className="alimentation-btn-primaire">
            <Sparkles size={14} className="mr-1.5" />{generant ? 'Génération…' : 'Générer la semaine'}
          </Button>
          <Button size="sm" variant="outline" onClick={() => setDialogueCoursesOuvert(true)} disabled={exportant}>
            <ShoppingCart size={14} className="mr-1.5" />{exportant ? 'Export…' : 'Vers les courses'}
          </Button>
          <BoutonViderSemaine labelSemaine={labelSemaine} desactive={chargement || plans.length === 0} onVider={handleVider} />
        </div>
      </div>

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
              phase={phasePourDatePlan(date, sansSuiviCycle, effectiveStart, cycleLength, stats)}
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
