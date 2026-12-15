/**
 * Appelle une server action sans jamais lever : une coupure réseau (téléphone hors
 * ligne, serveur injoignable) renvoie `repli` au lieu de laisser un bouton bloqué
 * sur « en cours ».
 */
export async function appelSur<T>(appel: () => Promise<T>, repli: T): Promise<T> {
  try {
    return await appel()
  } catch (e) {
    console.error('appelSur', e)
    return repli
  }
}

export const ERREUR_RESEAU = { ok: false as const, message: 'Connexion impossible, vérifie ton réseau et réessaie.' }
