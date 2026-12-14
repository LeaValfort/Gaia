/**
 * Vrai si l'erreur Supabase vient d'une colonne pas encore créée (migration non
 * exécutée) : l'appelant réessaie alors sans cette colonne, pour ne rien casser.
 */
export function colonneAbsente(error: { message?: string } | null, colonne: string): boolean {
  const m = error?.message ?? ''
  return m.includes(colonne) && (m.includes('column') || m.includes('schema cache'))
}
