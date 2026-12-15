/** Calculateur de macros : constantes, mode local et conversions (logique pure). */
import type { MacroProfile, MacrosJour, MacrosMode, NiveauActivite, Objectif } from '@/types'

export const ETAPES = ['Profil', 'Mode de vie', 'Objectif', 'Résultats'] as const
export const SOMMEIL_MIN = 4
export const SOMMEIL_MAX = 10
export const POIDS_MIN_KG = 30
export const POIDS_MAX_KG = 200
export const MACROS_MODE_AUTO: MacrosMode = 'auto'
export const MACROS_MODE_MANUEL: MacrosMode = 'manuel'
const CLE_MACROS_MODE_LOCAL = 'gaia_macros_mode'

export function lireModeLocal(): MacrosMode | null {
  if (typeof window === 'undefined') return null
  const v = window.localStorage.getItem(CLE_MACROS_MODE_LOCAL)
  return v === 'manuel' || v === 'auto' ? v : null
}

export function ecrireModeLocal(mode: MacrosMode): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(CLE_MACROS_MODE_LOCAL, mode)
}

export const DELAI_MOIS_OPTIONS: { value: number; label: string }[] = [
  { value: 1, label: '1 mois' },
  { value: 2, label: '2 mois' },
  { value: 3, label: '3 mois' },
  { value: 6, label: '6 mois' },
]

export const OPTIONS_ACTIVITE: {
  id: NiveauActivite
  label: string
  description: string
}[] = [
  { id: 'sedentaire', label: 'Sédentaire', description: 'Bureau, peu de marche au quotidien' },
  { id: 'leger', label: 'Légèrement actif', description: '1 à 3 séances légères par semaine' },
  { id: 'modere', label: 'Modérément actif', description: '3 à 5 séances régulières' },
  { id: 'actif', label: 'Très actif', description: '6+ séances ou activité physique soutenue' },
]

export const OPTIONS_OBJECTIF: { id: Objectif; label: string; description: string }[] = [
  { id: 'perte_gras', label: 'Perte de gras', description: 'Déficit marqué pour perdre du poids' },
  { id: 'recompo', label: 'Recomposition', description: 'Léger déficit, maintien musculaire' },
  { id: 'maintien', label: 'Maintien', description: 'Stabiliser poids et énergie' },
]

export type LigneManuelle = {
  kcal: string
  proteines: string
  glucides: string
  lipides: string
}


export function profilPourCalcul(
  userId: string,
  poids: number,
  poidsCibleKg: number | null,
  delaiMois: number | null,
  taille: number,
  age: number,
  objectif: Objectif,
  activite: NiveauActivite,
  sommeil: number,
  pas: number
): MacroProfile {
  return {
    id: '',
    user_id: userId,
    poids_kg: poids,
    poids_cible_kg: poidsCibleKg,
    delai_mois: delaiMois,
    taille_cm: taille,
    age,
    objectif,
    activite,
    sommeil_heures: sommeil,
    pas_quotidiens: pas,
    mb: null,
    tdee: null,
    kcal_base: null,
    proteines_g: null,
    glucides_g: null,
    lipides_g: null,
    kcal_sport: null,
    proteines_sport_g: null,
    glucides_sport_g: null,
    lipides_sport_g: null,
    kcal_repos: null,
    proteines_repos_g: null,
    glucides_repos_g: null,
    lipides_repos_g: null,
    macros_manuels: null,
    updated_at: new Date().toISOString(),
  }
}

export function macrosVersLigne(m: MacrosJour): LigneManuelle {
  return {
    kcal: String(m.kcal),
    proteines: String(m.proteines),
    glucides: String(m.glucides),
    lipides: String(m.lipides),
  }
}

export function parseLigneManuelle(ligne: LigneManuelle): MacrosJour | null {
  const kcal = parseInt(ligne.kcal, 10)
  const proteines = parseInt(ligne.proteines, 10)
  const glucides = parseInt(ligne.glucides, 10)
  const lipides = parseInt(ligne.lipides, 10)
  if (
    !Number.isFinite(kcal) ||
    !Number.isFinite(proteines) ||
    !Number.isFinite(glucides) ||
    !Number.isFinite(lipides)
  ) {
    return null
  }
  return { kcal, proteines, glucides, lipides }
}
