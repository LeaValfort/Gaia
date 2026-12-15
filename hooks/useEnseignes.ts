'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getEnseignes } from '@/lib/db/enseignes'
import type { EnseigneDB } from '@/types'

/**
 * Charge les enseignes de courses de l'utilisatrice (par défaut + personnalisées),
 * triées par ordre d'affichage. Recharge si l'utilisatrice change.
 */
export function useEnseignes(userId: string) {
  const [enseignes, setEnseignes] = useState<EnseigneDB[]>([])
  // Chargement déduit : en cours tant que les données de cette utilisatrice ne sont pas arrivées.
  const [userCharge, setUserCharge] = useState<string | null>(null)

  useEffect(() => {
    if (!userId) return
    let annule = false
    getEnseignes(supabase, userId).then((data) => {
      if (!annule) {
        setEnseignes(data)
        setUserCharge(userId)
      }
    })
    return () => {
      annule = true
    }
  }, [userId])

  return { enseignes, chargement: userId ? userCharge !== userId : false }
}
