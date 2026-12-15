import { POURCENTAGES_GAIA_DEFAUT } from '@/types'
import type { SportLoggerId } from '@/lib/sport-page'
import type { PourcentagesGaia, TypePlanningJour, TypeVarianteSport } from '@/types'

/** Page Sport : petites règles partagées (logique pure). */

export const TYPES_VARIANTES_MACROS: TypeVarianteSport[] = ['muscu_full', 'muscu_upper', 'natation', 'yoga']

export type FormSport = SportLoggerId | 'autre'

export function pourcentagesEffectifs(p: PourcentagesGaia | null | undefined): PourcentagesGaia {
  return { ...POURCENTAGES_GAIA_DEFAUT, ...(p ?? {}) }
}

/** Formulaire à ouvrir pour un type de séance planifiée (rien pour le repos). */
export function formPourType(t: TypePlanningJour | undefined): FormSport | null {
  if (!t || t === 'repos') return null
  return t === 'muscu_full' || t === 'muscu_upper' ? 'muscu' : t === 'yoga' || t === 'natation' ? t : 'autre'
}
