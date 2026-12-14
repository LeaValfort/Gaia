import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Clé privée des raccourcis iPhone (table raccourcis_cles). La clé n'est jamais
 * stockée : seulement son empreinte SHA-256, calculée ici côté navigateur.
 */

async function empreinte(cle: string): Promise<string> {
  const octets = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(cle))
  return Array.from(new Uint8Array(octets), (o) => o.toString(16).padStart(2, '0')).join('')
}

/** Date de création de la clé active, ou null s'il n'y en a pas. */
export async function getCleRaccourci(supabase: SupabaseClient, userId: string): Promise<string | null> {
  const { data, error } = await supabase.from('raccourcis_cles').select('created_at').eq('user_id', userId).maybeSingle()
  if (error) console.error('getCleRaccourci', JSON.stringify({ message: error.message }))
  return data?.created_at ? String(data.created_at) : null
}

/** Crée (ou remplace) la clé ; renvoie la clé en clair, affichée une seule fois. */
export async function creerCleRaccourci(supabase: SupabaseClient, userId: string): Promise<{ ok: true; cle: string } | { ok: false; message: string }> {
  const cle = `gaia_${crypto.randomUUID().replace(/-/g, '')}${crypto.randomUUID().replace(/-/g, '')}`
  const { error } = await supabase
    .from('raccourcis_cles')
    .upsert({ user_id: userId, cle_hash: await empreinte(cle), created_at: new Date().toISOString() }, { onConflict: 'user_id' })
  return error ? { ok: false, message: error.message } : { ok: true, cle }
}

export async function supprimerCleRaccourci(supabase: SupabaseClient, userId: string): Promise<{ ok: boolean; message?: string }> {
  const { error } = await supabase.from('raccourcis_cles').delete().eq('user_id', userId)
  return error ? { ok: false, message: error.message } : { ok: true }
}
