'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/** Délai de regroupement : plusieurs enregistrements d'affilée = un seul rafraîchissement. */
const DELAI_MS = 400

/** Modification de données : toute requête autre que GET/HEAD, sauf le rafraîchissement de session. */
function estModification(input: RequestInfo | URL, init?: RequestInit): boolean {
  const methode = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase()
  if (methode === 'GET' || methode === 'HEAD') return false
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  return !url.includes('/auth/v1/')
}

/**
 * Les pages déjà ouvertes sont gardées en mémoire ~30 s (next.config `staleTimes`)
 * pour revenir instantanément sur un onglet. Pour ne jamais afficher une version
 * périmée, toute modification réussie (Supabase depuis le navigateur, server action,
 * route API) vide cette mémoire via `router.refresh()`. Un seul point d'entrée :
 * on observe `window.fetch`, que toutes ces requêtes utilisent.
 */
export function useInvalidationApresModif() {
  const router = useRouter()

  useEffect(() => {
    const fetchOriginal = window.fetch
    let minuteur: ReturnType<typeof setTimeout> | null = null

    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const reponse = await fetchOriginal(input, init)
      if (reponse.ok && estModification(input, init)) {
        if (minuteur) clearTimeout(minuteur)
        minuteur = setTimeout(() => router.refresh(), DELAI_MS)
      }
      return reponse
    }

    return () => {
      if (minuteur) clearTimeout(minuteur)
      window.fetch = fetchOriginal
    }
  }, [router])
}
