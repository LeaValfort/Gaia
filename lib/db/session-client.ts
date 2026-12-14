import { supabase } from '@/lib/supabase'
import type { User } from '@supabase/supabase-js'

/**
 * Utilisatrice connectée côté navigateur, lue dans la session locale (aucun appel
 * réseau sauf rafraîchissement du jeton), contrairement à `auth.getUser()` qui
 * interroge Supabase Auth à chaque fois. Suffit pour l'affichage : la sécurité
 * des données reste assurée par la RLS et par la vérification côté serveur.
 */
export async function getUtilisatriceSession(): Promise<User | null> {
  const { data } = await supabase.auth.getSession()
  return data.session?.user ?? null
}
