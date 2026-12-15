/** Saisie d'un repas : champs de macros et conversions (logique pure). */
import { objectifsRepasDefaut } from '@/lib/repartitionRepas'
import type { Recipe, TypeJournee, TypeRepas } from '@/types'

export type CleMacro = 'calories' | 'proteines' | 'glucides' | 'lipides'
export type ModeSaisie = 'manuel' | 'aliment' | 'recette'

export const CHAMPS: { cle: CleMacro; label: string; unite: string; max: number }[] = [
  { cle: 'calories', label: 'Calories', unite: 'kcal', max: 20000 },
  { cle: 'proteines', label: 'Protéines', unite: 'g', max: 1000 },
  { cle: 'glucides', label: 'Glucides', unite: 'g', max: 1000 },
  { cle: 'lipides', label: 'Lipides', unite: 'g', max: 1000 },
]

export function parseN(v: string, max: number): number {
  const n = Number.parseInt(v.replace(/\D/g, ''), 10)
  if (Number.isNaN(n)) return 0
  return Math.max(0, Math.min(max, n))
}

export function macrosRecette(r: Recipe): string {
  const kcal = r.calories ?? 0
  const p = r.proteines ?? 0
  const g = r.glucides ?? 0
  const l = r.lipides ?? 0
  return `${kcal} kcal · ${p}g P · ${g}g G · ${l}g L`
}

export function valeursDepuisRecette(r: Recipe): Record<CleMacro, string> {
  return {
    calories: String(r.calories ?? 0),
    proteines: String(r.proteines ?? 0),
    glucides: String(r.glucides ?? 0),
    lipides: String(r.lipides ?? 0),
  }
}

export function sousTitreObjectifRepas(
  typeJournee: TypeJournee,
  typeRepas: TypeRepas
): string {
  const o = objectifsRepasDefaut(typeJournee, typeRepas)
  return `Objectif : ${o.calories} kcal · ${o.proteines}g P · ${o.glucides}g G · ${o.lipides}g L`
}
