'use server'

import { cache } from 'react'
import { creerClientServeur } from '@/lib/supabase-server'
import type { MacrosMode, PourcentagesGaia, UserPreferences } from '@/types'
import {
  DEFAULT_CYCLE_LENGTH,
  DEFAULT_COOK_TIME,
  DEFAULT_MODE_UTILISATEUR,
  POURCENTAGES_GAIA_DEFAUT,
} from '@/types'

const MACROS_MODE_DEFAUT: MacrosMode = 'auto'

/** Fusionne avec les valeurs par défaut (colonne absente avant migration, ou phase manquante). */
function pourcentagesEffectifs(p: PourcentagesGaia | null | undefined): PourcentagesGaia {
  return { ...POURCENTAGES_GAIA_DEFAUT, ...(p ?? {}) }
}

function mapPrefs(row: Record<string, unknown>): UserPreferences {
  const r = row as unknown as UserPreferences
  const macrosModeBrut = r.macros_mode
  const macros_mode: MacrosMode =
    macrosModeBrut === 'manuel' || macrosModeBrut === 'auto' ? macrosModeBrut : MACROS_MODE_DEFAUT
  return {
    ...r,
    mode_utilisateur:
      r.mode_utilisateur === 'sans_cycle' || r.mode_utilisateur === 'sans_regles' ? r.mode_utilisateur : DEFAULT_MODE_UTILISATEUR,
    google_calendar_enabled: r.google_calendar_enabled !== false,
    repas_jour_accueil: r.repas_jour_accueil !== false,
    suivi_calorique: r.suivi_calorique !== false,
    macros_mode,
    pourcentages_gaia: pourcentagesEffectifs(r.pourcentages_gaia),
  }
}

function estErreurColonneMacrosMode(message: string): boolean {
  const m = message.toLowerCase()
  return m.includes('macros_mode') || m.includes('schema cache')
}

/** Préférences de l’utilisatrice connectée (null si non connectée ou aucune ligne). */
// Mémorisé pour la durée d'un rendu serveur : plusieurs composants peuvent le
// demander sans refaire la requête (sans effet dans une server action).
async function lireUserPreferencesSansCache(): Promise<UserPreferences | null> {
  try {
    const supabase = await creerClientServeur()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    const { data, error } = await supabase
      .from('user_preferences')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data ? mapPrefs(data as Record<string, unknown>) : null
  } catch (erreur) {
    console.error('Erreur getUserPreferences:', erreur)
    return null
  }
}
const lireUserPreferences = cache(lireUserPreferencesSansCache)

export async function getUserPreferences(): Promise<UserPreferences | null> {
  return lireUserPreferences()
}

/** Relecture sans mémorisation, juste après une écriture dans le même rendu. */
export async function getUserPreferencesFraiches(): Promise<UserPreferences | null> {
  return lireUserPreferencesSansCache()
}

/** Fusionne avec l’existant et upsert sur `user_id`. */
export async function updateUserPreferences(
  updates: Partial<Omit<UserPreferences, 'id' | 'user_id'>>
): Promise<boolean> {
  try {
    const supabase = await creerClientServeur()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Non connectée')

    const actuel = await getUserPreferences()
    const merged: Omit<UserPreferences, 'id' | 'user_id'> = {
      cycle_length: actuel?.cycle_length ?? DEFAULT_CYCLE_LENGTH,
      last_cycle_start: actuel?.last_cycle_start ?? null,
      food_likes: actuel?.food_likes ?? [],
      food_dislikes: actuel?.food_dislikes ?? [],
      food_allergies: actuel?.food_allergies ?? [],
      cook_time_minutes: actuel?.cook_time_minutes ?? DEFAULT_COOK_TIME,
      theme: actuel?.theme ?? 'system',
      notifications: actuel?.notifications ?? true,
      google_calendar_enabled: actuel?.google_calendar_enabled !== false,
      suivi_calorique: actuel?.suivi_calorique !== false,
      pourcentages_gaia: pourcentagesEffectifs(updates.pourcentages_gaia ?? actuel?.pourcentages_gaia),
      ...updates,
      mode_utilisateur:
        updates.mode_utilisateur ?? actuel?.mode_utilisateur ?? DEFAULT_MODE_UTILISATEUR,
    }

    const row: Record<string, unknown> = { user_id: user.id, ...merged }
    if (actuel?.id) row.id = actuel.id

    const { error } = await supabase.from('user_preferences').upsert(row, { onConflict: 'user_id' })

    if (error) throw error
    return true
  } catch (erreur) {
    console.error('Erreur updateUserPreferences:', erreur)
    return false
  }
}

/** Met à jour uniquement le mode macros (auto / manuel). */
export async function setMacrosMode(
  mode: MacrosMode
): Promise<{ ok: boolean; error?: string }> {
  try {
    const supabase = await creerClientServeur()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return { ok: false, error: 'Non connectée' }

    const { error } = await supabase
      .from('user_preferences')
      .update({ macros_mode: mode })
      .eq('user_id', user.id)

    if (error) {
      if (estErreurColonneMacrosMode(error.message)) {
        const viaUpsert = await updateUserPreferences({ macros_mode: mode })
        if (viaUpsert) return { ok: true }
        return {
          ok: false,
          error:
            'Colonne macros_mode absente. Dans Supabase → SQL Editor, exécute le fichier supabase/RUN_MACROS_MIGRATIONS.sql (bouton Run).',
        }
      }
      throw error
    }
    return { ok: true }
  } catch (erreur) {
    const msg = erreur instanceof Error ? erreur.message : 'Erreur inconnue'
    console.error('Erreur setMacrosMode:', erreur)
    return { ok: false, error: msg }
  }
}

/** Crée une ligne par défaut si elle n’existe pas. */
export async function initUserPreferences(): Promise<void> {
  try {
    const supabase = await creerClientServeur()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const ex = await getUserPreferences()
    if (ex) return

    const { error } = await supabase.from('user_preferences').insert({
      user_id: user.id,
      mode_utilisateur: DEFAULT_MODE_UTILISATEUR,
      cycle_length: DEFAULT_CYCLE_LENGTH,
      last_cycle_start: null,
      food_likes: [],
      food_dislikes: [],
      food_allergies: [],
      cook_time_minutes: DEFAULT_COOK_TIME,
      theme: 'system',
      notifications: true,
      google_calendar_enabled: true,
      macros_mode: MACROS_MODE_DEFAUT,
      suivi_calorique: true,
      pourcentages_gaia: POURCENTAGES_GAIA_DEFAUT,
    })

    if (error) throw error
  } catch (erreur) {
    console.error('Erreur initUserPreferences:', erreur)
  }
}
