'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { getVerresEau, setVerresEau } from '@/lib/db/hydratation'
import { supabase } from '@/lib/supabase'

/** Verres d'eau du jour : chargement + modification (enregistrement regroupé). */
export function useEau(userId: string, date: string) {
  const [verres, setVerres] = useState(0)
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState<string | null>(null)
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Valeur à jour pour les touches rapides (mise à jour dans les gestionnaires, pas au rendu).
  const verresRef = useRef(0)

  useEffect(() => {
    let annule = false
    void getVerresEau(supabase, userId, date).then((v) => {
      if (annule) return
      verresRef.current = v
      setVerres(v)
      setChargement(false)
    })
    return () => {
      annule = true
    }
  }, [userId, date])

  // Plusieurs touches rapides = un seul enregistrement (600 ms après la dernière).
  const changer = useCallback(
    (delta: number) => {
      if (!delta) return
      const n = Math.max(0, Math.min(40, verresRef.current + delta))
      verresRef.current = n
      setVerres(n)
      if (minuteur.current) clearTimeout(minuteur.current)
      minuteur.current = setTimeout(async () => {
        const res = await setVerresEau(supabase, userId, date, n)
        setErreur(res.ok ? null : (res.message ?? 'Enregistrement impossible'))
      }, 600)
    },
    [userId, date]
  )

  return { verres, chargement, erreur, changer }
}
