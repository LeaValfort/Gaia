import { getPhasePourDateCalendrier } from '@/lib/cycle'
import type { CycleStats, Phase } from '@/types'

/** Phase d'un jour du plan (folliculaire par défaut sans suivi du cycle). */
export function phasePourDatePlan(
  dateIso: string,
  sansSuivi: boolean | undefined,
  effectiveStart: string | null,
  cycleLength: number,
  stats: CycleStats | null
): Phase {
  if (sansSuivi || !effectiveStart) return 'folliculaire'
  return getPhasePourDateCalendrier(dateIso, effectiveStart, cycleLength, stats)
}
