'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  activerVariante,
  creerVariante,
  getVariantes,
  mettreAJourContenuVariante,
  mettreAJourProfilVariante,
  renommerVariante,
  supprimerVariante,
  type ContenuVariante,
} from '@/lib/db/sport-variantes'
import { supabase } from '@/lib/supabase'
import type { ProfilEffort, SportVariante, TypeVarianteSport } from '@/types'

type LieuVariante = Parameters<typeof getVariantes>[3]

interface ConfigProgrammes<C> {
  userId: string
  type: TypeVarianteSport
  lieu: LieuVariante
  /** Où lire le contenu dans une variante (ex. 'exercices', 'blocs_natation', 'postures'). */
  lire: (v: SportVariante) => C | null
  /** Contenu à écrire en base (ex. `{ exercices }`). */
  versBase: (contenu: C) => ContenuVariante
  /** Contenu à recopier dans la variante locale après enregistrement. */
  versLocal: (contenu: C) => Partial<SportVariante>
  /** Message après « Enregistrer » le contenu du programme. */
  messageEnregistre: string
  /** Champs ajoutés à toute création (ex. niveau de natation). */
  extraCreation?: () => ContenuVariante
  /** Création manuelle sans contenu : ouvrir l'éditeur. */
  onCreeVide?: () => void
}

/**
 * Programmes d'un sport (variantes) : chargement, choix du programme actif,
 * création, renommage, suppression, intensité et enregistrement du contenu.
 * Partagé par les onglets Muscu, Natation et Yoga.
 */
export function useProgrammesSport<C>(cfg: ConfigProgrammes<C>) {
  const { userId, type, lieu } = cfg
  const [variantes, setVariantes] = useState<SportVariante[]>([])
  const [varianteActiveId, setVarianteActiveId] = useState<string | null>(null)
  const [pret, setPret] = useState(false)

  useEffect(() => {
    let actif = true
    void getVariantes(supabase, userId, type, lieu).then((vs) => {
      if (!actif) return
      setVariantes(vs)
      // Sans programme actif, on ouvre le premier programme existant.
      setVarianteActiveId((vs.find((v) => v.est_active) ?? vs[0])?.id ?? null)
      setPret(true)
    })
    return () => {
      actif = false
    }
  }, [userId, type, lieu])

  const varianteActive = variantes.find((v) => v.id === varianteActiveId) ?? null
  const contenu = varianteActive ? cfg.lire(varianteActive) : null
  const majLocale = (id: string, patch: Partial<SportVariante>) =>
    setVariantes((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)))

  async function changerIntensite(profil: ProfilEffort) {
    if (!varianteActive) return
    const ok = await mettreAJourProfilVariante(supabase, userId, type, varianteActive.id, profil)
    if (ok) majLocale(varianteActive.id, profil)
    else toast.error('Impossible d’enregistrer l’intensité.')
  }

  /** Renvoie la variante choisie (ou null), ou undefined si l'enregistrement a échoué. */
  async function selectionner(id: string | null): Promise<SportVariante | null | undefined> {
    const ok = await activerVariante(supabase, userId, type, lieu, id)
    if (!ok) {
      toast.error('Impossible de changer de variante.')
      return undefined
    }
    setVarianteActiveId(id)
    return id ? (variantes.find((x) => x.id === id) ?? null) : null
  }

  async function creer(nom: string, contenuInitial: C | null) {
    const base = contenuInitial ? cfg.versBase(contenuInitial) : {}
    const v = await creerVariante(supabase, userId, type, lieu, nom, { ...cfg.extraCreation?.(), ...base })
    if (!v) {
      toast.error('Création de la variante impossible.')
      return
    }
    setVariantes((prev) => [...prev, v])
    setVarianteActiveId(v.id)
    const vide = !contenuInitial || (Array.isArray(contenuInitial) && contenuInitial.length === 0)
    if (vide) cfg.onCreeVide?.()
    else toast.success(`Programme « ${nom} » créé`)
  }

  async function renommer(id: string, nom: string) {
    const ok = await renommerVariante(supabase, id, nom)
    if (ok) majLocale(id, { nom })
    else toast.error('Renommage impossible.')
  }

  async function supprimer(id: string) {
    const ok = await supprimerVariante(supabase, id)
    if (!ok) {
      toast.error('Suppression impossible.')
      return
    }
    setVariantes((prev) => prev.filter((v) => v.id !== id))
    if (varianteActiveId === id) setVarianteActiveId(variantes.find((v) => v.id !== id)?.id ?? null)
  }

  /** Enregistre le contenu du programme actif (le crée s'il n'y en a pas). Lève en cas d'échec. */
  async function sauvegarder(nouveau: C) {
    if (!varianteActiveId) {
      const v = await creerVariante(supabase, userId, type, lieu, 'Séance par défaut', { ...cfg.extraCreation?.(), ...cfg.versBase(nouveau) })
      if (!v) {
        toast.error('Enregistrement impossible.')
        throw new Error('creation-variante')
      }
      setVariantes((prev) => [...prev, v])
      setVarianteActiveId(v.id)
    } else {
      const ok = await mettreAJourContenuVariante(supabase, varianteActiveId, cfg.versBase(nouveau))
      if (!ok) {
        toast.error('Enregistrement impossible.')
        throw new Error('maj-variante')
      }
      majLocale(varianteActiveId, cfg.versLocal(nouveau))
    }
    toast.success(cfg.messageEnregistre)
  }

  return { pret, variantes, varianteActive, varianteActiveId, contenu, majLocale, changerIntensite, selectionner, creer, renommer, supprimer, sauvegarder }
}
