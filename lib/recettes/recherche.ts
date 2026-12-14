import { normaliserNomRecette } from '@/lib/recettes/bibliotheque'

/** Vérifie qu'une recette correspond vraiment à ce qui a été cherché (logique pure). */

const MOTS_VIDES = new Set(['la', 'le', 'les', 'de', 'du', 'des', 'au', 'aux', 'et', 'avec', 'sans', 'une', 'un', 'en', 'pour', 'sur', 'facon', 'maison'])

/** Mots significatifs de la recherche, sans accents ni pluriel simple (« truffes » → « truffe »). */
export function motsCles(recherche: string): string[] {
  return normaliserNomRecette(recherche)
    .split(' ')
    .filter((m) => m.length >= 3 && !MOTS_VIDES.has(m))
    .map((m) => (m.length > 3 && m.endsWith('s') ? m.slice(0, -1) : m))
}

/** Chaque mot-clé doit apparaître dans le nom ou les ingrédients (« pizza truffe » : une pizza, avec de la truffe). */
export function correspondARecherche(recette: { nom: string; ingredients_structures: { nom: string }[] }, recherche: string | undefined): boolean {
  const mots = recherche ? motsCles(recherche) : []
  if (!mots.length) return true
  const texte = normaliserNomRecette(`${recette.nom} ${recette.ingredients_structures.map((i) => i.nom).join(' ')}`)
  return mots.every((m) => texte.includes(m))
}
