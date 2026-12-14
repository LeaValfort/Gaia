/**
 * Découpe les instructions d'une recette en étapes (logique pure).
 * Gère une étape par ligne (saisie manuelle) et les étapes écrites à la suite
 * sur une seule ligne par l'IA (« Étape 1 : … Étape 2 : … » ou « 1. … 2. … »).
 * Le préfixe de numérotation est retiré : l'affichage numérote déjà.
 */
const PREFIXE = /^(?:[ée]tape\s*\d+\s*[:.)-]?|\d+\s*[.)-])\s*/i

export function decouperEtapes(instructions: string | null | undefined): string[] {
  if (!instructions?.trim()) return []
  const lignes = instructions
    .split(/\r?\n/)
    // Coupe avant chaque « Étape N » ou « N. » / « N) » placé en milieu de ligne.
    .flatMap((l) => l.split(/\s+(?=[ée]tape\s*\d+\b|\d+\s*[.)]\s+\p{Lu})/iu))
    .map((l) => l.trim().replace(PREFIXE, '').trim())
    .filter(Boolean)
  return lignes
}
