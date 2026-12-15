'use client'

import { useCallback, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { setMacrosMode, updateUserPreferences } from '@/lib/db/parametres'
import type { MacrosMode, UserPreferences } from '@/types'

/**
 * Paramètres : préférences affichées et enregistrement optimiste (retour à
 * l'état d'avant + message si la base refuse).
 */
export function usePreferencesParametres(prefsInitiales: UserPreferences) {
  const router = useRouter()
  const [prefs, setPrefs] = useState(prefsInitiales)
  const [erreur, setErreur] = useState<string | null>(null)

  // Préférences rechargées par le serveur : on repart d'elles (ajusté au rendu, méthode React).
  const [prefsRecues, setPrefsRecues] = useState(prefsInitiales)
  if (prefsInitiales !== prefsRecues) {
    setPrefsRecues(prefsInitiales)
    setPrefs(prefsInitiales)
  }

  const onUpdate = useCallback(
    async (updates: Partial<Omit<UserPreferences, 'id' | 'user_id'>>) => {
      const avant = prefs
      setPrefs((p) => ({ ...p, ...updates }))
      setErreur(null)
      const ok = await updateUserPreferences(updates)
      if (ok) {
        router.refresh()
      } else {
        setPrefs(avant)
        setErreur('Impossible d’enregistrer. Réessaie.')
        toast.error('Impossible d’enregistrer. Réessaie.')
      }
      return ok
    },
    [prefs, router]
  )

  const onMacrosModeChange = useCallback(
    async (mode: MacrosMode): Promise<boolean> => {
      const avant = prefs.macros_mode ?? 'auto'
      setPrefs((p) => ({ ...p, macros_mode: mode }))
      const result = await setMacrosMode(mode)
      if (!result.ok) {
        setPrefs((p) => ({ ...p, macros_mode: avant }))
        toast.error(result.error ?? 'Impossible d’enregistrer le mode. Exécute supabase/RUN_MACROS_MIGRATIONS.sql dans Supabase.')
        return false
      }
      return true
    },
    [prefs.macros_mode]
  )

  return { prefs, erreur, onUpdate, onMacrosModeChange }
}
