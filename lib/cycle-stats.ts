/** Apprentissage du cycle : durées réelles, moyennes et phase selon les stats (logique pure). */
import { differenceInDays, parseISO } from 'date-fns'
import { getCycleDay, getPhaseForDay } from '@/lib/cycle-base'
import type { CycleStats, Phase } from '@/types'

// ------------------------------------------------------------
// Apprentissage (historique cycles + stats)
// ------------------------------------------------------------

/** Proportions par défaut des phases folliculaire et ovulatoire (modèle appris). */
export const F_RATIO_APP = 7 / 22
export const O_RATIO_APP = 3 / 22

/** Durée en jours entre le début d’un cycle et le début du suivant. */
export function calculerDureeCycleReel(debutISO: string, debutSuivantISO: string): number {
  return differenceInDays(parseISO(debutSuivantISO), parseISO(debutISO))
}

export function detecterNouveauCycle(
  nouvelleDateDebutISO: string,
  dernierDebutConnuISO: string | null
): boolean {
  if (!dernierDebutConnuISO) return true
  return parseISO(nouvelleDateDebutISO).getTime() >= parseISO(dernierDebutConnuISO).getTime()
}

type StatsPhases = Pick<
  CycleStats,
  | 'phase_menstruation_j'
  | 'phase_folliculaire_j'
  | 'phase_ovulation_j'
  | 'phase_luteale_j'
  | 'nb_cycles_utilise'
>

function normalisePhasesDepuisStats(
  stats: StatsPhases,
  cycleLength: number
): [number, number, number, number] {
  let m = Math.max(1, Math.round(stats.phase_menstruation_j ?? 4))
  let f = Math.max(0, Math.round(stats.phase_folliculaire_j ?? 0))
  let o = Math.max(0, Math.round(stats.phase_ovulation_j ?? 0))
  let l = Math.max(0, Math.round(stats.phase_luteale_j ?? 0))
  const sum = m + f + o + l
  if (sum <= 0) {
    const menst = Math.min(4, Math.max(1, cycleLength - 3))
    const rest = Math.max(4, cycleLength - menst)
    const f0 = Math.round(rest * F_RATIO_APP)
    const o0 = Math.round(rest * O_RATIO_APP)
    const l0 = Math.max(0, rest - f0 - o0)
    return [menst, f0, o0, l0]
  }
  const scale = cycleLength / sum
  m = Math.max(1, Math.round(m * scale))
  f = Math.max(0, Math.round(f * scale))
  o = Math.max(0, Math.round(o * scale))
  l = cycleLength - m - f - o
  l = Math.max(0, l)
  return [m, f, o, l]
}

/** Phase du jour à partir des moyennes apprises ; sinon modèle proportionnel. */
export function getPhaseAvecStats(
  jourDuCycle: number,
  stats: StatsPhases | null,
  cycleLength: number
): Phase {
  if (!stats || stats.nb_cycles_utilise < 1) {
    return getPhaseForDay(jourDuCycle, cycleLength)
  }
  const [m, f, o] = normalisePhasesDepuisStats(stats, cycleLength)
  const c1 = m
  const c2 = c1 + f
  const c3 = c2 + o
  if (jourDuCycle <= c1) return 'menstruation'
  if (jourDuCycle <= c2) return 'folliculaire'
  if (jourDuCycle <= c3) return 'ovulation'
  return 'luteale'
}

/**
 * Phase du cycle pour une date calendaire (ISO `yyyy-MM-dd`), projetée depuis le
 * dernier début de cycle connu. À utiliser pour les vues semaine (plan repas, etc.).
 */
export function getPhasePourDateCalendrier(
  dateISO: string,
  effectiveStartISO: string,
  cycleLength: number,
  stats: CycleStats | null
): Phase {
  const jourDuCycle = getCycleDay(parseISO(effectiveStartISO), parseISO(dateISO), cycleLength)
  return getPhaseAvecStats(jourDuCycle, stats, cycleLength)
}
