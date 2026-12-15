import type { SupabaseClient } from '@supabase/supabase-js'
import { modeDepuis } from '@/lib/mode'
import type { ModeUtilisateur } from '@/types'

/** Lectures de préférences depuis le navigateur (composants client). */

/** Mode de suivi (avec règles, sans règles, sans cycle) ; null si inconnu. */
export async function getModeUtilisateurClient(supabase: SupabaseClient, userId: string): Promise<ModeUtilisateur | null> {
  const { data, error } = await supabase.from('user_preferences').select('mode_utilisateur').eq('user_id', userId).maybeSingle()
  if (error) console.error('getModeUtilisateurClient', JSON.stringify({ message: error.message }))
  return data ? modeDepuis(data.mode_utilisateur) : null
}

/** Préférences utiles à la page Sport (cycle, mode, pourcentages de la séance Gaia). */
export async function getPrefsSportClient(supabase: SupabaseClient, userId: string) {
  return supabase
    .from('user_preferences')
    .select('last_cycle_start, cycle_length, mode_utilisateur, pourcentages_gaia')
    .eq('user_id', userId)
    .maybeSingle()
}

/** Profils de séance (requête brute : `{ data, error }`). */
export function getSeanceProfilsClient(supabase: SupabaseClient, userId: string) {
  return supabase.from('seance_profils').select('*').eq('user_id', userId)
}
