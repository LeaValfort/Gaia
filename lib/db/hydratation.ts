import type { SupabaseClient } from '@supabase/supabase-js'

/** Verres d'eau du jour (table hydratation). Les écritures renvoient leur erreur. */

export async function getVerresEau(supabase: SupabaseClient, userId: string, date: string): Promise<number> {
  const { data, error } = await supabase.from('hydratation').select('verres').eq('user_id', userId).eq('date', date).maybeSingle()
  if (error) console.error('getVerresEau', JSON.stringify({ message: error.message }))
  return Number(data?.verres ?? 0)
}

export async function setVerresEau(supabase: SupabaseClient, userId: string, date: string, verres: number): Promise<{ ok: boolean; message?: string }> {
  const { error } = await supabase
    .from('hydratation')
    .upsert({ user_id: userId, date, verres: Math.max(0, Math.min(40, verres)), updated_at: new Date().toISOString() }, { onConflict: 'user_id,date' })
  return error ? { ok: false, message: error.message } : { ok: true }
}
