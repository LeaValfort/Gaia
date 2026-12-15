'use client'

import { useState, type SetStateAction } from 'react'
import type { PatchProcheConnection } from '@/lib/db/proches'
import type { ProcheConnection } from '@/types'

type CleReglage =
  | 'notif_debut_regles' | 'notif_energie_basse' | 'notif_douleur_haute' | 'notif_humeur_difficile'
  | 'voir_phase' | 'voir_energie' | 'voir_douleur' | 'voir_humeur' | 'voir_conseils' | 'voir_libido' | 'voir_symptomes'

type Reglages = Record<CleReglage, boolean>

function depuisConnexion(c: ProcheConnection): Reglages {
  return {
    notif_debut_regles: c.notif_debut_regles,
    notif_energie_basse: c.notif_energie_basse,
    notif_douleur_haute: c.notif_douleur_haute,
    notif_humeur_difficile: c.notif_humeur_difficile,
    voir_phase: c.voir_phase,
    voir_energie: c.voir_energie,
    voir_douleur: c.voir_douleur,
    voir_humeur: c.voir_humeur,
    voir_conseils: c.voir_conseils,
    voir_libido: c.voir_libido,
    voir_symptomes: c.voir_symptomes,
  }
}

/**
 * Fiche d'un proche : ce qui est partagé (voir_*) et les alertes (notif_*).
 * Recopiés depuis la connexion quand elle est rechargée (ajusté au rendu, méthode React).
 */
export function useReglagesPartage(connection: ProcheConnection) {
  const [r, setR] = useState<Reglages>(() => depuisConnexion(connection))
  const [connexionCopiee, setConnexionCopiee] = useState(connection)
  if (connection !== connexionCopiee) {
    setConnexionCopiee(connection)
    setR(depuisConnexion(connection))
  }
  const set = (k: CleReglage) => (v: SetStateAction<boolean>) =>
    setR((p) => ({ ...p, [k]: typeof v === 'function' ? v(p[k]) : v }))

  /** Tous les réglages actuels, avec les changements demandés par-dessus. */
  const patchComplet = (o: PatchProcheConnection): PatchProcheConnection => ({ ...r, ...o })

  // Noms attendus par ProchesInterrupteursPartage.
  const interrupteurs = {
    vp: r.voir_phase, setVp: set('voir_phase'),
    ve: r.voir_energie, setVe: set('voir_energie'),
    vd: r.voir_douleur, setVd: set('voir_douleur'),
    vh: r.voir_humeur, setVh: set('voir_humeur'),
    vc: r.voir_conseils, setVc: set('voir_conseils'),
    vl: r.voir_libido, setVl: set('voir_libido'),
    vs: r.voir_symptomes, setVs: set('voir_symptomes'),
    r1: r.notif_debut_regles, setR1: set('notif_debut_regles'),
    r2: r.notif_energie_basse, setR2: set('notif_energie_basse'),
    r3: r.notif_douleur_haute, setR3: set('notif_douleur_haute'),
    r4: r.notif_humeur_difficile, setR4: set('notif_humeur_difficile'),
  }

  return { patchComplet, interrupteurs }
}
