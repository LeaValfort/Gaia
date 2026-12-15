'use client'

import { useEffect, useMemo, useState } from 'react'
import { parseISO } from 'date-fns'
import { getCycleDay, getPhaseForDay } from '@/lib/cycle'
import { getEntreesPlanning } from '@/lib/db/planning-sport-entries'
import { getOverridesJour, setOverrideJour, supprimerOverrideJour } from '@/lib/db/planning-overrides'
import { getPrefsSportClient, getSeanceProfilsClient } from '@/lib/db/preferences-client'
import { getToutesVariantesPourType } from '@/lib/db/sport-variantes'
import { sansPhases } from '@/lib/mode'
import { seancesEffectivesJour, seancesResoluesPourDate } from '@/lib/planning-sport-jour'
import { cartesSubstitutionJour } from '@/lib/sport/substitution-jour'
import { pourcentagesEffectifs, TYPES_VARIANTES_MACROS } from '@/lib/sport/page-sport-client'
import { supabase } from '@/lib/supabase'
import { POURCENTAGES_GAIA_DEFAUT } from '@/types'
import type {
  Phase,
  PlanningOverride,
  PlanningSportEntry,
  PourcentagesGaia,
  SeanceProfil,
  SportVariante,
  TypePlanningJour,
} from '@/types'

/**
 * Page Sport : chargement du cycle, du planning, des variantes et des changements
 * de séance du jour, plus les valeurs qui en découlent.
 */
export function useDonneesSport(userId: string, today: string) {
  const [phaseAffichee, setPhaseAffichee] = useState<Phase | null>(null)
  const [sansCycle, setSansCycle] = useState(false)
  const [jourDuCycle, setJourDuCycle] = useState(1)
  const [entreesPlanning, setEntreesPlanning] = useState<PlanningSportEntry[]>([])
  const [variantesMacros, setVariantesMacros] = useState<SportVariante[]>([])
  const [overridesAuj, setOverridesAuj] = useState<PlanningOverride[]>([])
  const [chOverride, setChOverride] = useState(false)
  const [pourcentages, setPourcentages] = useState<PourcentagesGaia>(POURCENTAGES_GAIA_DEFAUT)
  const [seanceProfils, setSeanceProfils] = useState<SeanceProfil[]>([])
  const [loading, setLoading] = useState(true)
  const [erreur, setErreur] = useState<string | null>(null)
  const [effectiveStart, setEffectiveStart] = useState<string | null>(null)
  const [cycleLength, setCycleLength] = useState(28)

  useEffect(() => {
    async function chargerDonnees() {
      try {
        const [{ data: prefs, error: errPrefs }, { data: profils, error: errProfils }, entrees, overrides, ...variantesParType] =
          await Promise.all([
            getPrefsSportClient(supabase, userId),
            getSeanceProfilsClient(supabase, userId),
            getEntreesPlanning(supabase, userId),
            getOverridesJour(today),
            ...TYPES_VARIANTES_MACROS.map((t) => getToutesVariantesPourType(supabase, userId, t)),
          ])

        if (errPrefs) throw new Error(errPrefs.message)
        if (errProfils) console.warn('seance_profils indisponible:', errProfils.message)

        const sc = sansPhases(prefs?.mode_utilisateur as string | undefined)
        setSansCycle(sc)
        if (sc) {
          setPhaseAffichee(null)
          setJourDuCycle(1)
        } else if (prefs?.last_cycle_start) {
          const cl = prefs.cycle_length ?? 28
          const jour = getCycleDay(parseISO(prefs.last_cycle_start), new Date(), cl)
          setJourDuCycle(jour)
          setPhaseAffichee(getPhaseForDay(jour, cl))
          setEffectiveStart(prefs.last_cycle_start)
          setCycleLength(cl)
        } else {
          setPhaseAffichee(null)
        }

        setPourcentages(pourcentagesEffectifs(prefs?.pourcentages_gaia as PourcentagesGaia | undefined))
        setSeanceProfils((profils ?? []) as SeanceProfil[])
        setEntreesPlanning(entrees)
        setVariantesMacros(variantesParType.flat())
        setOverridesAuj(overrides)
        setErreur(null)
      } catch (e) {
        setErreur(e instanceof Error ? e.message : 'Erreur de chargement.')
      } finally {
        setLoading(false)
      }
    }
    void chargerDonnees()
  }, [today, userId])

  const entreesResolues = useMemo(() => seancesResoluesPourDate(entreesPlanning, variantesMacros, new Date()), [entreesPlanning, variantesMacros])
  const seancesEffectives = useMemo(() => seancesEffectivesJour(entreesResolues, overridesAuj), [entreesResolues, overridesAuj])
  const typesJourEffectifs = useMemo(() => seancesEffectives.map((s) => s.type), [seancesEffectives])
  const cartesSubstitution = useMemo(() => cartesSubstitutionJour(entreesResolues, overridesAuj), [entreesResolues, overridesAuj])

  /** Remplace la séance du jour (true si enregistré). */
  async function changerSeance(entreeId: string | null, type: TypePlanningJour): Promise<boolean> {
    setChOverride(true)
    const ok = await setOverrideJour(today, type, entreeId)
    if (ok) setOverridesAuj(await getOverridesJour(today))
    setChOverride(false)
    return ok
  }

  /** Revient à la séance du planning (true si enregistré). */
  async function revenirSeance(entreeId: string | null): Promise<boolean> {
    setChOverride(true)
    const ok = await supprimerOverrideJour(today, entreeId)
    if (ok) setOverridesAuj(await getOverridesJour(today))
    setChOverride(false)
    return ok
  }

  return {
    phaseAffichee, sansCycle, jourDuCycle, entreesPlanning, pourcentages, seanceProfils, loading, erreur,
    effectiveStart, cycleLength, chOverride, typesJourEffectifs, cartesSubstitution, changerSeance, revenirSeance,
  }
}
