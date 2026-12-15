/** Échéance de régénération des conseils par l'IA (logique pure). */
export const INTERVALLE_CONSEILS_JOURS = 14

export function joursDepuis(dateISO: string | null | undefined): number {
  if (!dateISO) return Infinity
  return (Date.now() - new Date(dateISO).getTime()) / 86_400_000
}

export function conseilsARegenerer(conseilsGeneresLe: string | null | undefined): boolean {
  return joursDepuis(conseilsGeneresLe) >= INTERVALLE_CONSEILS_JOURS
}
