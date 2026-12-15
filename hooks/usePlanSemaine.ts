'use client'

import { useCallback, useEffect, useState } from 'react'
import { parseISO } from 'date-fns'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { deleteMealPlan, getMealPlanSemaine, getRecettesPourPlanning, upsertMealPlan, viderSemaineMealPlan } from '@/lib/db/mealplan'
import { getTypeJournee } from '@/lib/nutrition'
import { genererPlanAuto } from '@/lib/mealplan'
import { completerRecettesAvecIA } from '@/lib/ia/completer-plan-semaine'
import { OPTIONS_PETIT_DEJ } from '@/lib/data/petitsdejeuners'
import type { MealPlan, MealPlanComplet, Phase, Recipe } from '@/types'

/**
 * Plan de la semaine : chargement des repas prévus et des recettes, ajout,
 * suppression, vidage et génération automatique (avec l'IA si demandé).
 */
export function usePlanSemaine(userId: string, weekStart: string, dates: string[], phaseDe: (d: string) => Phase, sansSuiviCycle: boolean) {
  const [plans, setPlans] = useState<MealPlan[]>([])
  const [recettes, setRecettes] = useState<Recipe[]>([])
  const [chargement, setChargement] = useState(true)
  const [generant, setGenerant] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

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
  }, [userId, weekStart])

  useEffect(() => { charger() }, [charger])

  const plansComplets: MealPlanComplet[] = plans.map((p) => ({
    ...p,
    recette:  p.recette_id   ? recettes.find((r) => r.id === p.recette_id)   ?? null : null,
    petitDej: p.petit_dej_id ? OPTIONS_PETIT_DEJ.find((pd) => pd.id === p.petit_dej_id) ?? null : null,
  }))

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

  const generer = async (avecIA: boolean) => {
    setGenerant(true)
    try {
      const phases = dates.map(phaseDe)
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
        sansSuiviCycle,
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

  return { plans, recettes, chargement, generant, erreur, plansComplets, handleUpdate, handleDelete, handleVider, generer }
}
