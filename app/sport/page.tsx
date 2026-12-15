import { redirect } from 'next/navigation'
import { creerClientServeur } from '@/lib/supabase-server'
import SportPageClient from './SportPageClient'
import { prenomUtilisatrice } from '@/lib/prenom'

/**
 * Page Sport : l'utilisatrice est vérifiée ici, côté serveur (rapide, jeton vérifié
 * localement), puis tout le reste se charge côté navigateur dans SportPageClient.
 */
export default async function SportPage() {
  const supabase = await creerClientServeur()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const prenom = prenomUtilisatrice(user)

  return <SportPageClient userId={user.id} prenom={prenom} />
}
