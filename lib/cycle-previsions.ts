/** Prévisions : grille du calendrier, prochaines règles, retard (logique pure). */
import { addDays, differenceInCalendarDays, eachDayOfInterval, endOfMonth, endOfWeek, format, isAfter, parseISO, startOfDay, startOfMonth, startOfWeek } from 'date-fns'
import { getCycleDay } from '@/lib/cycle-base'
import { getPhaseAvecStats } from '@/lib/cycle-stats'
import type { Cycle, CycleStats, PredictionPhase } from '@/types'

/** Intervalle couvrant la grille du mois (semaines complètes). */
export function getIntervalGrilleCalendrier(annee: number, mois: number): {
  debut: Date
  fin: Date
} {
  const debutMois = startOfMonth(new Date(annee, mois))
  const finMois = endOfMonth(debutMois)
  const debutGrille = startOfWeek(debutMois, { weekStartsOn: 1 })
  const finGrille = endOfWeek(finMois, { weekStartsOn: 1 })
  return { debut: debutGrille, fin: finGrille }
}

/** Date prévue du prochain début de règles à partir de l’ancre d’affichage (même logique que le calendrier). */
export function datePrevueProchainesReglesDepuisAncre(
  anchorISO: string,
  cycleLengthEffectif: number,
  stats: CycleStats | null
): Date {
  const n = Math.round(Number(stats?.cycle_length_moyen ?? cycleLengthEffectif))
  const start = startOfDay(parseISO(anchorISO))
  return addDays(start, n)
}

/** Date prévue du prochain début de règles (ligne `cycles` la plus récente). */
export function datePrevueProchainesRegles(
  dernierCycle: Cycle,
  stats: CycleStats | null
): Date {
  return datePrevueProchainesReglesDepuisAncre(
    dernierCycle.start_date,
    dernierCycle.cycle_length,
    stats
  )
}

/**
 * Détecte le retard à partir de l’ancre réellement affichée (`effectiveStart`), y compris si aucune
 * ligne n’existe encore dans `cycles` (ancre = préférences uniquement).
 */
export function detecterRetardDepuisAncre(
  anchorISO: string,
  cycleLengthEffectif: number,
  stats: CycleStats | null,
  today: Date
): number | null {
  const today0 = startOfDay(today)
  const start = startOfDay(parseISO(anchorISO))
  if (isAfter(start, today0)) return null

  const n = Math.round(Number(stats?.cycle_length_moyen ?? cycleLengthEffectif))
  if (!Number.isFinite(n) || n < 10 || n > 60) return null

  const datePrevue = addDays(start, n)
  const limiteGraceFin = addDays(datePrevue, 1)
  if (!isAfter(today0, limiteGraceFin)) return null

  return differenceInCalendarDays(today0, limiteGraceFin)
}

/**
 * Détecte si les règles sont en retard.
 * Retourne null si pas de retard, sinon le nombre de jours après la fin de la fenêtre de grâce
 * (jour prévu + 1).
 */
export function detecterRetardRegles(
  dernierCycle: Cycle,
  stats: CycleStats | null,
  today: Date
): number | null {
  return detecterRetardDepuisAncre(
    dernierCycle.start_date,
    dernierCycle.cycle_length,
    stats,
    today
  )
}

/** Premier jour du calendrier à colorer en « retard » (J+2 après la date prévue des règles). */
export function premierJourAffichageRetardDepuisAncre(
  anchorISO: string,
  cycleLengthEffectif: number,
  stats: CycleStats | null
): string {
  const datePrevue = datePrevueProchainesReglesDepuisAncre(anchorISO, cycleLengthEffectif, stats)
  return format(addDays(datePrevue, 2), 'yyyy-MM-dd')
}

export function premierJourAffichageRetardISO(
  dernierCycle: Cycle,
  stats: CycleStats | null
): string {
  return premierJourAffichageRetardDepuisAncre(
    dernierCycle.start_date,
    dernierCycle.cycle_length,
    stats
  )
}


export function genererPredictionsParIntervalle(
  debut: Date,
  fin: Date,
  anchorISO: string,
  cycleLength: number,
  stats: CycleStats | null,
  maintenant: Date = new Date()
): Record<string, PredictionPhase> {
  const anchor = parseISO(anchorISO)
  const today0 = startOfDay(maintenant)
  const map: Record<string, PredictionPhase> = {}
  const jours = eachDayOfInterval({ start: debut, end: fin })
  const fiabilite = stats?.fiabilite ?? 'faible'

  for (const d of jours) {
    const key = format(d, 'yyyy-MM-dd')
    const jourDuCycle = getCycleDay(anchor, d, cycleLength)
    const phase = getPhaseAvecStats(jourDuCycle, stats, cycleLength)
    const estPrediction = isAfter(startOfDay(d), today0)
    map[key] = { phase, jourDuCycle, estPrediction, fiabilite }
  }
  return map
}

/** Page Cycle : retard éventuel et phases prévues pour la grille du mois affiché. */
export function affichageCalendrierCycle(
  effectiveStart: string | null,
  cycleLength: number,
  stats: CycleStats | null,
  annee: number,
  moisIdx: number
): { retardJours: number | null; debutRetardISO: string | null; predictionsParDate: Record<string, PredictionPhase> } {
  if (effectiveStart == null) return { retardJours: null, debutRetardISO: null, predictionsParDate: {} }
  const retardJours = detecterRetardDepuisAncre(effectiveStart, cycleLength, stats, new Date())
  const debutRetardISO = retardJours != null ? premierJourAffichageRetardDepuisAncre(effectiveStart, cycleLength, stats) : null
  const { debut, fin } = getIntervalGrilleCalendrier(annee, moisIdx)
  return { retardJours, debutRetardISO, predictionsParDate: genererPredictionsParIntervalle(debut, fin, effectiveStart, cycleLength, stats) }
}
