'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { CarteMacrosManuelle } from '@/components/parametres/calculateur/CarteMacrosManuelle'
import { updateMacroProfile } from '@/lib/db/macro-profiles'
import { macrosVersLigne, parseLigneManuelle, type LigneManuelle } from '@/lib/macros/calculateur'
import { colonnesLegacyDepuisManuels, macrosManuelsDepuisProfil, type RecapSeancePlanning } from '@/lib/macros-planning-recap'
import { LABELS_PLANNING } from '@/lib/planning-sport'
import type { MacroProfile, MacrosManuelsParSeance, TypePlanningJour } from '@/types'

interface ModeMacrosManuelProps {
  userId: string
  profilInitial: MacroProfile | null
  /** Le questionnaire auto est complet : ses résultats servent de valeurs de départ. */
  profilCalculeDispo: boolean
  typesPlanning: TypePlanningJour[]
  recapPlanning: RecapSeancePlanning[] | null
  onErreur: (message: string | null) => void
}

/** Calculateur, mode manuel : kcal et macros saisis par type de séance du planning. */
export function ModeMacrosManuel({ userId, profilInitial, profilCalculeDispo, typesPlanning, recapPlanning, onErreur }: ModeMacrosManuelProps) {
  const router = useRouter()
  const [lignesManuelles, setLignesManuelles] = useState<Partial<Record<TypePlanningJour, LigneManuelle>>>({})
  const [chargementCarte, setChargementCarte] = useState<TypePlanningJour | null>(null)

  // Valeurs de départ : macros enregistrées, sinon résultat du calculateur, sinon vide.
  const initLignesManuelles = useCallback(() => {
    const stocke = macrosManuelsDepuisProfil(profilInitial)
    const next: Partial<Record<TypePlanningJour, LigneManuelle>> = {}
    for (const t of typesPlanning) {
      const enregistre = stocke[t]
      const calcule = profilCalculeDispo ? recapPlanning?.find((c) => c.seanceType === t) : undefined
      next[t] = enregistre ? macrosVersLigne(enregistre) : calcule ? macrosVersLigne(calcule.macros) : { kcal: '', proteines: '', glucides: '', lipides: '' }
    }
    setLignesManuelles(next)
  }, [profilInitial, profilCalculeDispo, recapPlanning, typesPlanning])

  useEffect(() => {
    initLignesManuelles()
  }, [initLignesManuelles])

  async function sauvegarderCarteManuelle(seanceType: TypePlanningJour) {
    const ligne = lignesManuelles[seanceType]
    if (!ligne) return
    const macros = parseLigneManuelle(ligne)
    if (!macros) {
      onErreur('Renseigne des valeurs numériques valides pour cette séance.')
      toast.error('Valeurs invalides')
      return
    }
    setChargementCarte(seanceType)
    onErreur(null)
    try {
      if (!profilInitial) {
        throw new Error('Crée d’abord ton profil via le calculateur automatique (étapes 1 à 3), puis reviens en saisie manuelle.')
      }
      const macrosManuels: MacrosManuelsParSeance = { ...macrosManuelsDepuisProfil(profilInitial), [seanceType]: macros }
      await updateMacroProfile(userId, { macros_manuels: macrosManuels, ...colonnesLegacyDepuisManuels(macrosManuels) })
      toast.success('Macros enregistrées')
      router.refresh()
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Erreur lors de l’enregistrement.'
      onErreur(msg)
      toast.error(msg)
    } finally {
      setChargementCarte(null)
    }
  }

  function majLigneManuelle(seanceType: TypePlanningJour, champ: keyof LigneManuelle, valeur: string) {
    setLignesManuelles((prev) => ({
      ...prev,
      [seanceType]: { kcal: '', proteines: '', glucides: '', lipides: '', ...prev[seanceType], [champ]: valeur },
    }))
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {typesPlanning.map((seanceType) => {
          const meta = recapPlanning?.find((c) => c.seanceType === seanceType)
          const ligne = lignesManuelles[seanceType]
          if (!ligne) return null
          return (
            <CarteMacrosManuelle
              key={seanceType}
              titre={`${LABELS_PLANNING[seanceType].emoji} ${meta?.titre ?? LABELS_PLANNING[seanceType].label}`}
              ligne={ligne}
              enSave={chargementCarte === seanceType}
              onChange={(champ, valeur) => majLigneManuelle(seanceType, champ, valeur)}
              onEnregistrer={() => void sauvegarderCarteManuelle(seanceType)}
            />
          )
        })}
      </div>
    </div>
  )
}
