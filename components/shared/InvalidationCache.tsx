'use client'

import { useInvalidationApresModif } from '@/hooks/useInvalidationApresModif'

/** Monté une fois dans le layout : vide la mémoire des pages après chaque modification. */
export function InvalidationCache() {
  useInvalidationApresModif()
  return null
}
