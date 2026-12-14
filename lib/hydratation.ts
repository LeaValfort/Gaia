import type { Phase } from '@/types'

/** Suivi de l'eau : logique pure. Un verre = 250 ml. */
export const VERRE_ML = 250

/** Objectif du jour : 8 verres (2 L), un de plus en phase lutéale (rétention, besoins accrus). */
export function objectifVerres(phase: Phase | null): number {
  return 8 + (phase === 'luteale' ? 1 : 0)
}

export function messageEau(verres: number, objectif: number): string {
  const base = `💧 ${verres}/${objectif} verres`
  return verres >= objectif ? `${base} · objectif atteint 🎉` : `${base} · encore ${objectif - verres}`
}
