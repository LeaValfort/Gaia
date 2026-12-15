'use server'

import { cache } from 'react'
import { calculerStatsCycles } from '@/lib/cycle'
import { creerClientServeur } from '@/lib/supabase-server'
import type { Cycle, CycleStats, UserPreferences } from '@/types'
import { DEFAULT_CYCLE_LENGTH } from '@/types'
import { getPreferencesUtilisateur } from '@/lib/db/cycle'
import { mapCycle, mapStats } from '@/lib/db/cycles-mapping'

/** Historique des cycles (plus récent en premier). */
// Mémorisé pour la durée d'un rendu serveur : plusieurs composants peuvent le
// demander sans refaire la requête (sans effet dans une server action).
const lireCyclesHistorique = cache(async (): Promise<Cycle[]> => {
  try {
    const supabase = await creerClientServeur()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return []

    const { data, error } = await supabase
      .from('cycles')
      .select('*')
      .eq('user_id', user.id)
      .order('start_date', { ascending: false })
      .limit(48)

    if (error) throw error
    return (data ?? []).map((r) => mapCycle(r as Record<string, unknown>))
  } catch (e) {
    console.error('getCyclesHistorique:', e)
    return []
  }
})

export async function getCyclesHistorique(): Promise<Cycle[]> {
  return lireCyclesHistorique()
}

// Mémorisé pour la durée d'un rendu serveur : plusieurs composants peuvent le
// demander sans refaire la requête (sans effet dans une server action).
const lireCycleStats = cache(async (): Promise<CycleStats | null> => {
  try {
    const supabase = await creerClientServeur()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    const { data, error } = await supabase
      .from('cycle_stats')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()

    if (error && error.code !== 'PGRST116') throw error
    return data ? mapStats(data as Record<string, unknown>) : null
  } catch (e) {
    console.error('getCycleStats:', e)
    return null
  }
})

export async function getCycleStats(): Promise<CycleStats | null> {
  return lireCycleStats()
}

export async function recalculerCycleStats(): Promise<void> {
  const supabase = await creerClientServeur()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const { data: rows, error } = await supabase
    .from('cycles')
    .select('*')
    .eq('user_id', user.id)
    .order('start_date', { ascending: true })

  if (error) {
    console.error('recalculerCycleStats fetch:', error)
    return
  }

  const cyclesAsc = (rows ?? []).map((r) => mapCycle(r as Record<string, unknown>))
  const computed = calculerStatsCycles(cyclesAsc)

  const { error: upErr } = await supabase.from('cycle_stats').upsert(
    {
      user_id: user.id,
      ...computed,
      derniere_maj: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  )

  if (upErr) console.error('recalculerCycleStats upsert:', upErr)
}

/**
 * Ancre d’affichage : dernier cycle en base, sinon préférences.
 * Longueur : moyenne apprise si disponible, sinon préférence.
 */
export async function getDonneesCyclePourAffichage(): Promise<{
  prefs: UserPreferences | null
  cycles: Cycle[]
  stats: CycleStats | null
  effectiveStart: string | null
  cycleLength: number
}> {
  const [prefs, cyclesDesc, stats] = await Promise.all([
    getPreferencesUtilisateur(),
    getCyclesHistorique(),
    getCycleStats(),
  ])

  const latest = cyclesDesc[0]
  const effectiveStart = latest?.start_date ?? prefs?.last_cycle_start ?? null
  const cycleLength =
    stats?.cycle_length_moyen ?? prefs?.cycle_length ?? DEFAULT_CYCLE_LENGTH

  return { prefs, cycles: cyclesDesc, stats, effectiveStart, cycleLength }
}

