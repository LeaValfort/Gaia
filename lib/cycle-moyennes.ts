/** Moyennes apprises sur l'historique des cycles (logique pure). */
import { calculerDureeCycleReel, F_RATIO_APP, O_RATIO_APP } from '@/lib/cycle-stats'
import type { Cycle, CycleStats } from '@/types'

type EchantillonCycle = {
  L: number
  P: number
  f: number
  o: number
  l: number
  m: number
}


/**
 * Moyennes pondérées (×1,5 sur les deux derniers intervalles valides).
 * Intervalles &lt;18 ou &gt;45 j exclus.
 */
export function calculerStatsCycles(cyclesAsc: Cycle[]): Omit<
  CycleStats,
  'user_id' | 'derniere_maj'
> {
  const sorted = [...cyclesAsc].sort((a, b) => a.start_date.localeCompare(b.start_date))
  const n = sorted.length
  const samples: EchantillonCycle[] = []

  for (let i = 0; i < n - 1; i++) {
    const L = calculerDureeCycleReel(sorted[i].start_date, sorted[i + 1].start_date)
    if (L < 18 || L > 45) continue
    const P =
      sorted[i].period_length != null
        ? Math.min(Math.max(1, sorted[i].period_length!), L - 4)
        : Math.min(4, Math.max(1, L - 14))
    const nonMenst = Math.max(4, L - P)
    const f = Math.round(nonMenst * F_RATIO_APP)
    const o = Math.round(nonMenst * O_RATIO_APP)
    const l = nonMenst - f - o
    samples.push({ L, P, f, o, l, m: P })
  }

  if (samples.length === 0) {
    return {
      cycle_length_moyen: null,
      period_length_moyen: null,
      phase_menstruation_j: null,
      phase_folliculaire_j: null,
      phase_ovulation_j: null,
      phase_luteale_j: null,
      nb_cycles_utilise: 0,
      fiabilite: 'faible',
    }
  }

  const k = samples.length
  const weights = samples.map((_, i) => (i >= k - 2 ? 1.5 : 1))
  const wsum = weights.reduce((a, b) => a + b, 0)

  const moyennePonderee = (extract: (s: EchantillonCycle) => number) =>
    samples.reduce((acc, s, i) => acc + extract(s) * weights[i], 0) / wsum

  const cycle_length_moyen = Math.round(moyennePonderee((s) => s.L))
  const period_length_moyen = Math.round(moyennePonderee((s) => s.P))
  const phase_menstruation_j = Math.round(moyennePonderee((s) => s.m))
  const phase_folliculaire_j = Math.round(moyennePonderee((s) => s.f))
  const phase_ovulation_j = Math.round(moyennePonderee((s) => s.o))
  const phase_luteale_j = Math.round(moyennePonderee((s) => s.l))

  const nb_cycles_utilise = k
  const fiabilite: CycleStats['fiabilite'] =
    k >= 5 ? 'haute' : k >= 2 ? 'moyenne' : 'faible'

  return {
    cycle_length_moyen,
    period_length_moyen,
    phase_menstruation_j,
    phase_folliculaire_j,
    phase_ovulation_j,
    phase_luteale_j,
    nb_cycles_utilise,
    fiabilite,
  }
}
