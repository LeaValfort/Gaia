import { createHash } from 'node:crypto'
import { clientAdmin } from '@/lib/supabase-admin'
import { getCycleDay, getPhaseForDay } from '@/lib/cycle'
import { messageEau, objectifVerres } from '@/lib/hydratation'
import { sansPhases } from '@/lib/mode'

/** Date du jour à Paris (yyyy-MM-dd), quel que soit le fuseau du serveur. */
function aujourdhuiParis(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date())
}

/**
 * Raccourci iPhone « eau » : retrouve l'utilisatrice par l'empreinte de sa clé,
 * ajoute `delta` verres aujourd'hui et renvoie le texte de la notification.
 * Passe par la clé service_role (aucune session dans un raccourci).
 */
export async function ajouterVerresParCle(cle: string, delta: number): Promise<{ statut: number; texte: string }> {
  const admin = clientAdmin()
  if (!admin) return { statut: 503, texte: 'Gaia : service indisponible' }
  if (!cle.startsWith('gaia_')) return { statut: 401, texte: 'Gaia : clé invalide' }

  const hash = createHash('sha256').update(cle).digest('hex')
  const { data: ligne } = await admin.from('raccourcis_cles').select('user_id').eq('cle_hash', hash).maybeSingle()
  if (!ligne) return { statut: 401, texte: 'Gaia : clé invalide ou supprimée' }
  const userId = String(ligne.user_id)
  const date = aujourdhuiParis()

  const [{ data: eau }, { data: prefs }] = await Promise.all([
    admin.from('hydratation').select('verres').eq('user_id', userId).eq('date', date).maybeSingle(),
    admin.from('user_preferences').select('last_cycle_start, cycle_length, mode_utilisateur').eq('user_id', userId).maybeSingle(),
  ])
  const verres = Math.max(0, Math.min(40, Number(eau?.verres ?? 0) + delta))
  const { error } = await admin
    .from('hydratation')
    .upsert({ user_id: userId, date, verres, updated_at: new Date().toISOString() }, { onConflict: 'user_id,date' })
  if (error) return { statut: 500, texte: `Gaia : ${error.message}` }

  const cl = Number(prefs?.cycle_length) || 28
  const phase =
    prefs?.last_cycle_start && !sansPhases(prefs.mode_utilisateur as string | undefined)
      ? getPhaseForDay(getCycleDay(new Date(`${prefs.last_cycle_start}T12:00:00`), new Date(`${date}T12:00:00`), cl), cl)
      : null
  return { statut: 200, texte: messageEau(verres, objectifVerres(phase)) }
}
