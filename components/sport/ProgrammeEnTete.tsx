'use client'

import type { ReactNode } from 'react'
import { CarteIntensiteSeance } from '@/components/parametres/CarteIntensiteSeance'
import { BoutonAideSeance } from '@/components/sport/aide/BoutonAideSeance'
import { SelecteurVariante } from '@/components/sport/SelecteurVariante'
import type { IntensiteEffort, ProfilEffort, SportVariante, TypeEffort } from '@/types'

interface ProgrammeEnTeteProps {
  variantes: SportVariante[]
  varianteActive: SportVariante
  couleurActif?: string
  onSelect: (id: string | null) => void
  onCreer: (nom: string) => void
  onRenommer: (id: string, nom: string) => void
  onSupprimer: (id: string) => void
  onChangerIntensite: (profil: ProfilEffort) => void
  onAide: () => void
  /** Assistant IA de création, affiché sous le bouton d'aide quand il est ouvert. */
  assistant: ReactNode
}

/** Onglets Muscu / Natation / Yoga : choix du programme, aide de l'IA et intensité du programme. */
export function ProgrammeEnTete({
  variantes, varianteActive, couleurActif, onSelect, onCreer, onRenommer, onSupprimer, onChangerIntensite, onAide, assistant,
}: ProgrammeEnTeteProps) {
  const base: ProfilEffort = { intensite: varianteActive.intensite, type_effort: varianteActive.type_effort, duree_min: varianteActive.duree_min }
  return (
    <>
      <SelecteurVariante
        variantes={variantes}
        onglets={[]}
        activeId={varianteActive.id}
        onSelect={onSelect}
        onCreer={onCreer}
        onRenommer={onRenommer}
        onSupprimer={onSupprimer}
        couleurActif={couleurActif}
      />
      <BoutonAideSeance onClick={onAide} />
      {assistant}
      <CarteIntensiteSeance
        label={`Intensité — ${varianteActive.nom}`}
        profil={base}
        onChangerIntensite={(v: IntensiteEffort) => onChangerIntensite({ ...base, intensite: v })}
        onChangerEffort={(v: Exclude<TypeEffort, 'aucun'>) => onChangerIntensite({ ...base, type_effort: v })}
        onChangerDuree={(v: number) => onChangerIntensite({ ...base, duree_min: v })}
      />
    </>
  )
}
