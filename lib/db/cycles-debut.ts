'use server'

/** Début de règles signalé et durée des règles en cours. */
import { after } from 'next/server'
import { differenceInCalendarDays, format, parseISO, subDays } from 'date-fns'
import { notifierProches } from '@/lib/push/notifier-proches'
import { creerClientServeur } from '@/lib/supabase-server'
import { cycleLengthInsertSafe, messageErreurCycle, normaliseDateDebutISO } from '@/lib/db/cycles-mapping'
import { getCycleStats, recalculerCycleStats } from '@/lib/db/cycles'
import { updateUserPreferences } from '@/lib/db/parametres'
import { getPreferencesUtilisateur } from '@/lib/db/cycle'

/**
 * Enregistre le début des règles : ferme le cycle ouvert, crée la ligne,
 * synchronise `last_cycle_start` et recalcule les stats.
 */
export async function signalerDebutCycle(
  dateDebutISO: string,
  dureeRegles: number
): Promise<{ ok: boolean; message?: string }> {
  if (dureeRegles < 1 || dureeRegles > 14) {
    return { ok: false, message: 'Durée des règles entre 1 et 14 jours.' }
  }

  const d = normaliseDateDebutISO(dateDebutISO)

  try {
    const supabase = await creerClientServeur()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { ok: false, message: 'Connexion requise.' }

    const prefs = await getPreferencesUtilisateur()
    const stats = await getCycleStats()
    const cycleLenSafe = cycleLengthInsertSafe(stats, prefs)

    const { data: existRows, error: existErr } = await supabase
      .from('cycles')
      .select('id')
      .eq('user_id', user.id)
      .eq('start_date', d)
      .limit(1)

    if (existErr) {
      console.error('signalerDebutCycle lecture existant:', existErr)
      return { ok: false, message: messageErreurCycle(existErr) }
    }

    const existId = existRows?.[0]?.id

    if (existId) {
      const { error: upExistErr } = await supabase
        .from('cycles')
        .update({ period_length: dureeRegles, cycle_length: cycleLenSafe })
        .eq('id', existId)

      if (upExistErr) {
        console.error('signalerDebutCycle mise à jour existant:', upExistErr)
        return { ok: false, message: messageErreurCycle(upExistErr) }
      }

      await updateUserPreferences({ last_cycle_start: d, cycle_length: cycleLenSafe })
      await recalculerCycleStats()
      return { ok: true }
    }

    const { data: ouvert, error: ouvertErr } = await supabase
      .from('cycles')
      .select('id, start_date')
      .eq('user_id', user.id)
      .is('end_date', null)
      .order('start_date', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (ouvertErr) {
      console.error('signalerDebutCycle lecture ouvert:', ouvertErr)
      return { ok: false, message: messageErreurCycle(ouvertErr) }
    }

    if (ouvert?.id && ouvert.start_date === d) {
      const { error: upSameErr } = await supabase
        .from('cycles')
        .update({ period_length: dureeRegles, cycle_length: cycleLenSafe })
        .eq('id', ouvert.id)

      if (upSameErr) {
        console.error('signalerDebutCycle même date:', upSameErr)
        return { ok: false, message: messageErreurCycle(upSameErr) }
      }

      await updateUserPreferences({ last_cycle_start: d, cycle_length: cycleLenSafe })
      await recalculerCycleStats()
      return { ok: true }
    }

    if (ouvert?.id && d < ouvert.start_date) {
      const { error: corrErr } = await supabase
        .from('cycles')
        .update({
          start_date: d,
          period_length: dureeRegles,
          cycle_length: cycleLenSafe,
        })
        .eq('id', ouvert.id)

      if (corrErr) {
        console.error('signalerDebutCycle correction date:', corrErr)
        return { ok: false, message: messageErreurCycle(corrErr) }
      }

      await updateUserPreferences({
        last_cycle_start: d,
        cycle_length: cycleLenSafe,
      })
      await recalculerCycleStats()
      return { ok: true }
    }

    if (ouvert?.id && ouvert.start_date < d) {
      const fin = format(subDays(parseISO(d), 1), 'yyyy-MM-dd')
      const { error: closeErr } = await supabase
        .from('cycles')
        .update({ end_date: fin })
        .eq('id', ouvert.id)

      if (closeErr) {
        console.error('signalerDebutCycle fermeture cycle:', closeErr)
        return { ok: false, message: messageErreurCycle(closeErr) }
      }
    }

    const { error: insErr } = await supabase.from('cycles').insert({
      user_id: user.id,
      start_date: d,
      period_length: dureeRegles,
      cycle_length: cycleLenSafe,
    })

    if (insErr) {
      if (insErr.code === '23505') {
        const { data: dupRows } = await supabase
          .from('cycles')
          .select('id')
          .eq('user_id', user.id)
          .eq('start_date', d)
          .limit(1)
        const dupId = dupRows?.[0]?.id
        if (dupId) {
          const { error: mergeErr } = await supabase
            .from('cycles')
            .update({ period_length: dureeRegles, cycle_length: cycleLenSafe })
            .eq('id', dupId)
          if (!mergeErr) {
            await updateUserPreferences({
              last_cycle_start: d,
              cycle_length: cycleLenSafe,
            })
            await recalculerCycleStats()
            return { ok: true }
          }
        }
      }
      console.error('signalerDebutCycle insert:', insErr)
      return { ok: false, message: messageErreurCycle(insErr) }
    }

    await updateUserPreferences({
      last_cycle_start: d,
      cycle_length: cycleLenSafe,
    })
    await recalculerCycleStats()
    // Prévient les proches, après la réponse (ne ralentit pas l'enregistrement),
    // seulement pour des règles récentes : pas pour un cycle passé saisi après coup.
    if (Math.abs(differenceInCalendarDays(new Date(), parseISO(d))) <= 2) {
      const ownerId = user.id
      after(() => notifierProches(ownerId, 'debut_regles', d))
    }
    return { ok: true }
  } catch (e) {
    console.error('signalerDebutCycle:', e)
    return { ok: false, message: 'Erreur inattendue.' }
  }
}

export async function updatePeriodLength(
  cycleId: string,
  dureeRegles: number
): Promise<{ ok: boolean; message?: string }> {
  if (dureeRegles < 1 || dureeRegles > 14) {
    return { ok: false, message: 'Durée entre 1 et 14 jours.' }
  }
  try {
    const supabase = await creerClientServeur()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { ok: false, message: 'Connexion requise.' }

    const { error } = await supabase
      .from('cycles')
      .update({ period_length: dureeRegles })
      .eq('id', cycleId)
      .eq('user_id', user.id)

    if (error) {
      console.error('updatePeriodLength:', error)
      return { ok: false, message: 'Mise à jour impossible.' }
    }
    await recalculerCycleStats()
    return { ok: true }
  } catch (e) {
    console.error('updatePeriodLength:', e)
    return { ok: false, message: 'Erreur inattendue.' }
  }
}
