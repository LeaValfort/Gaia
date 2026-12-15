/** Jour et phase du cycle : calcul de base (logique pure). */
import { addDays, differenceInDays, startOfDay } from 'date-fns'
import type { Phase } from '@/types'

// ------------------------------------------------------------
// Calculs du cycle
// ------------------------------------------------------------

export function getPhaseForDay(day: number, cycleLength: number): Phase {
  if (day <= 4) return 'menstruation'
  if (day <= Math.round(cycleLength * 0.42)) return 'folliculaire'
  if (day <= Math.round(cycleLength * 0.54)) return 'ovulation'
  return 'luteale'
}

/**
 * Jour du cycle (1..L) par rapport à l’ancre = premier jour des dernières règles enregistrées.
 * Cycles de longueur L se répètent toutes les L jours. Pour une date *avant* l’ancre, on
 * replie le cycle en arrière (sinon toute la grille passée s’affichait à tort en jour 1 = règles).
 */
export function getCycleDay(
  lastStartDate: Date,
  day: Date,
  cycleLength: number
): number {
  const L = Math.max(1, Math.round(cycleLength))
  const anchor = startOfDay(lastStartDate)
  const t = startOfDay(day)
  const diff = differenceInDays(t, anchor)
  if (diff >= 0) {
    return (diff % L) + 1
  }
  const daysBefore = -diff
  const back = L * Math.ceil(daysBefore / L)
  const cycleStart = addDays(anchor, -back)
  return differenceInDays(t, cycleStart) + 1
}
