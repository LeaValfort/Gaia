'use client'

import { useEffect, useRef } from 'react'
import { genererNouveauxConseilsSiNecessaire } from '@/lib/conseils-ia'

/**
 * Lance la régénération des conseils par l'IA en arrière-plan, une fois la page
 * affichée (elle bloquait le rendu de la page Cycle plusieurs secondes).
 * Monté seulement quand l'échéance est passée. Les nouveaux conseils s'affichent à la visite suivante.
 */
export function DeclencheurConseils() {
  const lance = useRef(false)
  useEffect(() => {
    if (lance.current) return
    lance.current = true
    void genererNouveauxConseilsSiNecessaire()
  }, [])
  return null
}
