import { redirect } from 'next/navigation'
import { creerClientServeur } from '@/lib/supabase-server'
import SportPageClient from './SportPageClient'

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

  const prenom =
    (user.user_metadata?.full_name as string | undefined)?.trim().split(/\s+/)[0] ??
    (user.user_metadata?.first_name as string | undefined) ??
    user.email?.split('@')[0] ??
    'toi'

  return <SportPageClient userId={user.id} prenom={prenom} />
}
