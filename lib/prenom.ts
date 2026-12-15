/** Prénom à afficher depuis le profil Supabase Auth : nom complet, sinon prénom, sinon début de l'e-mail. */
export function prenomUtilisatrice(
  user: { email?: string | null; user_metadata?: Record<string, unknown> | null } | null | undefined,
  defaut = 'toi'
): string {
  const meta = user?.user_metadata
  const nomComplet = typeof meta?.full_name === 'string' ? meta.full_name.trim() : ''
  if (nomComplet) return nomComplet.split(/\s+/)[0]!
  const prenom = typeof meta?.first_name === 'string' ? meta.first_name.trim() : ''
  if (prenom) return prenom
  return user?.email?.split('@')[0]?.trim() || defaut
}
