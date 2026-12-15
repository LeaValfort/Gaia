// Logique métier nutrition + constantes partagées entre composants.

import { startOfWeek, format } from 'date-fns'
import type { Phase, TypeJournee, MacrosCiblesJour } from '@/types'

// ------------------------------------------------------------
// Macros par type de journée
// ------------------------------------------------------------

export const MACROS_JOURNEE: Record<TypeJournee, {
  kcal: number; proteines: number; glucides: number; lipides: number
}> = {
  sport:  { kcal: 1800, proteines: 120, glucides: 200, lipides: 55 },
  yoga:   { kcal: 1700, proteines: 120, glucides: 170, lipides: 58 },
  repos:  { kcal: 1620, proteines: 120, glucides: 155, lipides: 62 },
  regles: { kcal: 1800, proteines: 115, glucides: 175, lipides: 65 },
}

export const LABELS_JOURNEE: Record<TypeJournee, string> = {
  sport: '🏋️ Sport', yoga: '🧘 Yoga', repos: '😌 Repos', regles: '🩸 Règles',
}

// ------------------------------------------------------------
// Aliments stars et styles par phase
// ------------------------------------------------------------

export const ALIMENTS_STARS: Record<Phase, string[]> = {
  menstruation: ['Lentilles 🫘', 'Épinards', 'Chocolat noir 🍫', 'Gingembre 🫚', 'Saumon 🐟', 'Amandes'],
  folliculaire: ['Saumon 🐟', 'Kéfir', 'Pois chiches', 'Graines courge 🌰', 'Avocat 🥑', 'Maquereau'],
  ovulation:    ['Brocoli 🥦', 'Betterave', 'Grenade 🍷', 'Myrtilles 🫐', 'Lin', 'Chou kale'],
  luteale:      ['Patate douce 🍠', 'Avoine', 'Noix 🥜', 'Quinoa', 'Chocolat noir 🍫', 'Banane 🍌'],
}

export const PHASE_STYLES: Record<Phase, { pill: string; border: string; bg: string }> = {
  menstruation: { pill: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',         border: 'border-red-300 dark:border-red-700',     bg: 'bg-red-50 dark:bg-red-900/20' },
  folliculaire: { pill: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300', border: 'border-amber-300 dark:border-amber-700', bg: 'bg-amber-50 dark:bg-amber-900/20' },
  ovulation:    { pill: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300', border: 'border-orange-300 dark:border-orange-700', bg: 'bg-orange-50 dark:bg-orange-900/20' },
  luteale:      { pill: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300', border: 'border-purple-300 dark:border-purple-700', bg: 'bg-purple-50 dark:bg-purple-900/20' },
}

// ------------------------------------------------------------
// Fonctions utilitaires
// ------------------------------------------------------------

/**
 * Retourne le lundi de la semaine pour une date donnée.
 * Format ISO "YYYY-MM-DD".
 */
export function getLundiSemaine(date: Date): string {
  const lundi = startOfWeek(date, { weekStartsOn: 1 })
  return format(lundi, 'yyyy-MM-dd')
}

// ------------------------------------------------------------
// Type de journée selon le planning hebdomadaire
// ------------------------------------------------------------

const PLANNING_SEMAINE: Record<number, TypeJournee> = {
  0: 'repos', 1: 'sport', 2: 'yoga', 3: 'sport', 4: 'yoga', 5: 'sport', 6: 'repos',
}

/** Retourne le type de journée pour une date selon le planning. */
export function getTypeJournee(date: Date): TypeJournee {
  return PLANNING_SEMAINE[date.getDay()]
}

/**
 * Type de journée utilisé pour les cibles macros (plan, jour, récap).
 * En suivi cycle : les jours de menstruation utilisent les objectifs « règles ».
 */
export function getTypeJourneeEffectifMacros(
  phase: Phase,
  typeJournee: TypeJournee,
  sansSuiviCycle?: boolean
): TypeJournee {
  if (sansSuiviCycle) return typeJournee
  return phase === 'menstruation' ? 'regles' : typeJournee
}

function macrosNumeriquesDepuisTypeEffectif(typeEffectif: TypeJournee): Pick<
  MacrosCiblesJour,
  'calories' | 'proteines' | 'glucides' | 'lipides'
> {
  const m = MACROS_JOURNEE[typeEffectif]
  return {
    calories: m.kcal,
    proteines: m.proteines,
    glucides: m.glucides,
    lipides: m.lipides,
  }
}

/**
 * Calcule les macros cibles du jour selon la phase et le type de journée.
 * Même table `MACROS_JOURNEE` que le plan hebdo et le récap repas.
 */
export function calculerMacrosJour(phase: Phase, typeJournee: TypeJournee): MacrosCiblesJour {
  const typeEffectif = getTypeJourneeEffectifMacros(phase, typeJournee, false)
  const macros = macrosNumeriquesDepuisTypeEffectif(typeEffectif)
  const labelType: Record<TypeJournee, string> = { sport: 'Jour de sport', yoga: 'Séance yoga', repos: 'Jour de repos', regles: 'Phase de règles' }
  const labelPhase: Record<Phase, string> = { menstruation: 'règles', folliculaire: 'folliculaire', ovulation: 'ovulatoire', luteale: 'lutéale' }
  return { ...macros, typeJournee: typeEffectif, phase, message: `${labelType[typeEffectif]} — phase ${labelPhase[phase]}` }
}

/** Macros du jour sans suivi de cycle (type de journée uniquement, anti-inflammatoire général). */
export function calculerMacrosJourSansCycle(typeJournee: TypeJournee): MacrosCiblesJour {
  const macros = macrosNumeriquesDepuisTypeEffectif(typeJournee)
  const labelType: Record<TypeJournee, string> = {
    sport: 'Jour de sport',
    yoga: 'Séance yoga',
    repos: 'Jour de repos',
    regles: 'Jour réconfort',
  }
  return {
    ...macros,
    typeJournee,
    phase: 'folliculaire',
    message: `${labelType[typeJournee]} — objectifs anti-inflammatoires généraux`,
  }
}

// ------------------------------------------------------------
// Ingrédients (texte ou ancien JSON stringifié en base)

export * from '@/lib/nutrition-ingredients'
