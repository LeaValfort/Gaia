/** Accepter ou refuser une demande d'accès d'un proche (appel à /api/proches/decision). */
export async function deciderDemandeProche(connectionId: string, decision: 'accept' | 'refuse'): Promise<{ ok: boolean; message?: string }> {
  try {
    const res = await fetch('/api/proches/decision', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ connectionId, decision }),
    })
    const j = (await res.json()) as { success?: boolean; error?: string }
    if (!res.ok || !j.success) return { ok: false, message: j.error || 'Action impossible' }
    return { ok: true }
  } catch {
    return { ok: false, message: 'Erreur réseau' }
  }
}
