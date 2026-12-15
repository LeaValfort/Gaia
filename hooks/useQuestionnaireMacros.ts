'use client'

import { useMemo, useState } from 'react'
import { ETAPES } from '@/lib/macros/calculateur'
import type { MacroProfile, NiveauActivite, Objectif } from '@/types'

/**
 * Calculateur de macros : réponses du questionnaire en 4 étapes, valeurs numériques,
 * validation et navigation entre étapes. Pré-rempli depuis le profil enregistré.
 */
export function useQuestionnaireMacros(profilInitial: MacroProfile | null) {
  const [etape, setEtape] = useState(0)
  const [poids, setPoids] = useState('')
  const [poidsCible, setPoidsCible] = useState('')
  const [delaiMois, setDelaiMois] = useState<number | null>(null)
  const [taille, setTaille] = useState('')
  const [age, setAge] = useState('')
  const [activite, setActivite] = useState<NiveauActivite | null>(null)
  const [sommeil, setSommeil] = useState(7)
  const [pas, setPas] = useState('8000')
  const [objectif, setObjectif] = useState<Objectif | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  // Profil enregistré (re)chargé : on pré-remplit le questionnaire (ajusté au rendu, méthode React).
  const [profilCopie, setProfilCopie] = useState<MacroProfile | null>(null)
  if (profilInitial && profilInitial !== profilCopie) {
    setProfilCopie(profilInitial)
    setPoids(String(profilInitial.poids_kg))
    setPoidsCible(profilInitial.poids_cible_kg != null ? String(profilInitial.poids_cible_kg) : '')
    setDelaiMois(profilInitial.delai_mois)
    setTaille(String(profilInitial.taille_cm))
    setAge(String(profilInitial.age))
    setActivite(profilInitial.activite)
    setSommeil(profilInitial.sommeil_heures)
    setPas(String(profilInitial.pas_quotidiens))
    setObjectif(profilInitial.objectif)
  }

  const numeriques = useMemo(() => {
    const n = (v: number) => (Number.isFinite(v) ? v : 0)
    return {
      poids: n(parseFloat(poids)),
      poidsCible: n(parseFloat(poidsCible)),
      taille: n(parseFloat(taille)),
      age: n(parseInt(age, 10)),
      pas: n(parseInt(pas, 10)),
    }
  }, [poids, poidsCible, taille, age, pas])

  function reinitialiser() {
    setEtape(0)
    setPoids('')
    setPoidsCible('')
    setDelaiMois(null)
    setTaille('')
    setAge('')
    setActivite(null)
    setSommeil(7)
    setPas('8000')
    setObjectif(null)
    setErreur(null)
  }

  /** Message d'erreur de l'étape courante, ou null si elle est complète. */
  function erreurEtape(): string | null {
    if (etape === 0) {
      if (numeriques.poids <= 0 || numeriques.taille <= 0 || numeriques.age <= 0) return 'Renseigne un poids, une taille et un âge valides.'
      if (numeriques.poidsCible <= 0) return 'Indique un poids cible valide.'
      if (delaiMois == null) return 'Choisis un délai pour atteindre ton poids cible.'
    }
    if (etape === 1) {
      if (!activite) return 'Choisis ton niveau d’activité.'
      if (numeriques.pas < 0) return 'Indique un nombre de pas valide.'
    }
    if (etape === 2 && !objectif) return 'Choisis un objectif.'
    return null
  }

  function validerEtapeCourante(): boolean {
    const e = erreurEtape()
    setErreur(e)
    return e === null
  }

  function etapeSuivante() {
    if (!validerEtapeCourante()) return
    setEtape((e) => Math.min(e + 1, ETAPES.length - 1))
  }

  function etapePrecedente() {
    setErreur(null)
    setEtape((e) => Math.max(e - 1, 0))
  }

  return {
    etape, setEtape, poids, setPoids, poidsCible, setPoidsCible, delaiMois, setDelaiMois, taille, setTaille, age, setAge,
    activite, setActivite, sommeil, setSommeil, pas, setPas, objectif, setObjectif, erreur, setErreur, numeriques,
    reinitialiser, validerEtapeCourante, etapeSuivante, etapePrecedente,
  }
}
