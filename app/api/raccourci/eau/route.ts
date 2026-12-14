import { type NextRequest } from 'next/server'
import { ajouterVerresParCle } from '@/lib/raccourcis/eau-serveur'

/**
 * Raccourci iPhone : POST avec `Authorization: Bearer <clé>` ajoute un verre
 * (`?verres=-1` pour en retirer un). Réponse en texte brut, affichée telle
 * quelle dans la notification du raccourci.
 */
export async function POST(request: NextRequest) {
  const cle = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim()
  const delta = Math.max(-5, Math.min(5, Math.round(Number(new URL(request.url).searchParams.get('verres') ?? '1')) || 1))
  const { statut, texte } = await ajouterVerresParCle(cle, delta)
  return new Response(texte, { status: statut, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
