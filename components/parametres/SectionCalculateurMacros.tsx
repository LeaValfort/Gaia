'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { saveMacroProfile, updateMacroProfile } from '@/lib/db/macro-profiles'
import { calculerMB, calculerTDEE } from '@/lib/macro-calculator'
import {
  colonnesLegacyDepuisManuels,
  macrosManuelsDepuisProfil,
  recapMacrosPlanning,
  seancesUniquesDuCalendrier,
} from '@/lib/macros-planning-recap'
import { getEntreesPlanning } from '@/lib/db/planning-sport-entries'
import { LABELS_PLANNING } from '@/lib/planning-sport'
import { supabase } from '@/lib/supabase'
import type { MacroProfileSaveData } from '@/lib/db/macro-profiles'
import type {
  MacroProfile,
  MacrosManuelsParSeance,
  MacrosMode,
  NiveauActivite,
  Objectif,
  PlanningSportEntry,
  SeanceProfil,
  TypePlanningJour,
  UserPreferences,
} from '@/types'
import { cn } from '@/lib/utils'
import {
  ecrireModeLocal,
  ETAPES,
  lireModeLocal,
  macrosVersLigne,
  MACROS_MODE_AUTO,
  MACROS_MODE_MANUEL,
  parseLigneManuelle,
  profilPourCalcul,
  type LigneManuelle,
} from '@/lib/macros/calculateur'
import { CardRecapSeance } from '@/components/parametres/calculateur/CardRecapSeance'
import { EtapeModeVie } from '@/components/parametres/calculateur/EtapeModeVie'
import { EtapeObjectif } from '@/components/parametres/calculateur/EtapeObjectif'
import { EtapeProfil } from '@/components/parametres/calculateur/EtapeProfil'
import { CarteMacrosManuelle } from '@/components/parametres/calculateur/CarteMacrosManuelle'
import { BoutonsEtapes } from '@/components/parametres/calculateur/BoutonsEtapes'

interface SectionCalculateurMacrosProps {
  userId: string
  profilInitial: MacroProfile | null
  prefs: UserPreferences
  seanceProfilsInitiales: SeanceProfil[]
  onUpdate: (updates: Partial<Omit<UserPreferences, 'id' | 'user_id'>>) => Promise<boolean>
  onMacrosModeChange: (mode: MacrosMode) => Promise<boolean>
}

export function SectionCalculateurMacros({
  userId,
  profilInitial,
  prefs,
  seanceProfilsInitiales,
  onUpdate: _onUpdate,
  onMacrosModeChange,
}: SectionCalculateurMacrosProps) {
  const router = useRouter()
  const [entreesPlanning, setEntreesPlanning] = useState<PlanningSportEntry[]>([])
  const [mode, setMode] = useState<MacrosMode>(
    prefs.macros_mode ?? lireModeLocal() ?? MACROS_MODE_AUTO
  )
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
  const [chargement, setChargement] = useState(false)
  const [chargementMode, setChargementMode] = useState(false)
  const [chargementCarte, setChargementCarte] = useState<TypePlanningJour | null>(null)
  const [stepperOuvert, setStepperOuvert] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [lignesManuelles, setLignesManuelles] = useState<Partial<Record<TypePlanningJour, LigneManuelle>>>(
    {}
  )

  useEffect(() => {
    setMode(prefs.macros_mode ?? lireModeLocal() ?? MACROS_MODE_AUTO)
  }, [prefs.macros_mode])

  useEffect(() => {
    let actif = true
    void getEntreesPlanning(supabase, userId).then((entrees) => {
      if (actif) setEntreesPlanning(entrees)
    })
    return () => {
      actif = false
    }
  }, [userId])

  useEffect(() => {
    if (!profilInitial) return
    setPoids(String(profilInitial.poids_kg))
    setPoidsCible(
      profilInitial.poids_cible_kg != null ? String(profilInitial.poids_cible_kg) : ''
    )
    setDelaiMois(profilInitial.delai_mois)
    setTaille(String(profilInitial.taille_cm))
    setAge(String(profilInitial.age))
    setActivite(profilInitial.activite)
    setSommeil(profilInitial.sommeil_heures)
    setPas(String(profilInitial.pas_quotidiens))
    setObjectif(profilInitial.objectif)
  }, [profilInitial])

  const numeriques = useMemo(() => {
    const p = parseFloat(poids)
    const pc = parseFloat(poidsCible)
    const t = parseFloat(taille)
    const a = parseInt(age, 10)
    const ps = parseInt(pas, 10)
    return {
      poids: Number.isFinite(p) ? p : 0,
      poidsCible: Number.isFinite(pc) ? pc : 0,
      taille: Number.isFinite(t) ? t : 0,
      age: Number.isFinite(a) ? a : 0,
      pas: Number.isFinite(ps) ? ps : 0,
    }
  }, [poids, poidsCible, taille, age, pas])

  const profilCalcule = useMemo(() => {
    if (!activite || !objectif) return null
    if (numeriques.poids <= 0 || numeriques.taille <= 0 || numeriques.age <= 0) return null
    const base = profilPourCalcul(
      userId,
      numeriques.poids,
      numeriques.poidsCible > 0 ? numeriques.poidsCible : null,
      delaiMois,
      numeriques.taille,
      numeriques.age,
      objectif,
      activite,
      sommeil,
      numeriques.pas
    )
    if (profilInitial?.id) return { ...base, id: profilInitial.id }
    return base
  }, [activite, delaiMois, numeriques, objectif, profilInitial?.id, sommeil, userId])

  const recapPlanning = useMemo(() => {
    if (!profilCalcule) return null
    return recapMacrosPlanning(profilCalcule, entreesPlanning, seanceProfilsInitiales)
  }, [profilCalcule, entreesPlanning, seanceProfilsInitiales])

  const resultatsAuto = useMemo(() => {
    if (!profilCalcule || !recapPlanning) return null
    return {
      mb: calculerMB(numeriques.poids, numeriques.taille, numeriques.age),
      tdee: calculerTDEE(
        calculerMB(numeriques.poids, numeriques.taille, numeriques.age),
        activite!,
        numeriques.pas
      ),
      recap: recapPlanning,
    }
  }, [activite, numeriques, profilCalcule, recapPlanning])

  const typesPlanning = useMemo(() => seancesUniquesDuCalendrier(entreesPlanning), [entreesPlanning])

  const initLignesManuelles = useCallback(() => {
    const stocke = macrosManuelsDepuisProfil(profilInitial)
    const next: Partial<Record<TypePlanningJour, LigneManuelle>> = {}
    for (const t of typesPlanning) {
      if (stocke[t]) {
        next[t] = macrosVersLigne(stocke[t]!)
        continue
      }
      if (profilCalcule && recapPlanning) {
        const card = recapPlanning.find((c) => c.seanceType === t)
        if (card) {
          next[t] = macrosVersLigne(card.macros)
          continue
        }
      }
      next[t] = { kcal: '', proteines: '', glucides: '', lipides: '' }
    }
    setLignesManuelles(next)
  }, [profilInitial, profilCalcule, recapPlanning, typesPlanning])

  useEffect(() => {
    if (mode === MACROS_MODE_MANUEL) initLignesManuelles()
  }, [mode, initLignesManuelles])

  async function changerMode(nouveau: MacrosMode) {
    if (nouveau === mode || chargementMode) return
    setErreur(null)
    setStepperOuvert(false)
    setMode(nouveau)
    setChargementMode(true)
    const ok = await onMacrosModeChange(nouveau)
    if (!ok) {
      ecrireModeLocal(nouveau)
      setMode(nouveau)
      toast.warning(
        'Mode affiché en local uniquement. Exécute supabase/RUN_MACROS_MIGRATIONS.sql dans Supabase pour enregistrer en base.'
      )
    } else {
      ecrireModeLocal(nouveau)
    }
    setChargementMode(false)
  }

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

  function validerEtapeCourante(): boolean {
    setErreur(null)
    if (etape === 0) {
      if (numeriques.poids <= 0 || numeriques.taille <= 0 || numeriques.age <= 0) {
        setErreur('Renseigne un poids, une taille et un âge valides.')
        return false
      }
      if (numeriques.poidsCible <= 0) {
        setErreur('Indique un poids cible valide.')
        return false
      }
      if (delaiMois == null) {
        setErreur('Choisis un délai pour atteindre ton poids cible.')
        return false
      }
    }
    if (etape === 1) {
      if (!activite) {
        setErreur('Choisis ton niveau d’activité.')
        return false
      }
      if (numeriques.pas < 0) {
        setErreur('Indique un nombre de pas valide.')
        return false
      }
    }
    if (etape === 2 && !objectif) {
      setErreur('Choisis un objectif.')
      return false
    }
    return true
  }

  function etapeSuivante() {
    if (!validerEtapeCourante()) return
    setEtape((e) => Math.min(e + 1, ETAPES.length - 1))
  }

  function etapePrecedente() {
    setErreur(null)
    setEtape((e) => Math.max(e - 1, 0))
  }

  async function appliquerMacros() {
    if (!resultatsAuto || !activite || !objectif || !profilCalcule) {
      setErreur('Complète le questionnaire avant d’appliquer.')
      return
    }

    setChargement(true)
    setErreur(null)
    try {
      const macrosManuels: MacrosManuelsParSeance = {}
      for (const card of resultatsAuto.recap) {
        macrosManuels[card.seanceType] = card.macros
      }

      const data: MacroProfileSaveData = {
        poids_kg: numeriques.poids,
        poids_cible_kg: numeriques.poidsCible,
        delai_mois: delaiMois,
        taille_cm: numeriques.taille,
        age: numeriques.age,
        objectif,
        activite,
        sommeil_heures: sommeil,
        pas_quotidiens: numeriques.pas,
        mb: resultatsAuto.mb,
        tdee: resultatsAuto.tdee,
        macros_manuels: macrosManuels,
        ...colonnesLegacyDepuisManuels(macrosManuels),
      }

      await saveMacroProfile(userId, data)
      await onMacrosModeChange(MACROS_MODE_AUTO)

      toast.success('Macros appliquées')
      router.refresh()
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Erreur lors de l’enregistrement.'
      setErreur(msg)
      toast.error(msg)
    } finally {
      setChargement(false)
    }
  }

  async function sauvegarderCarteManuelle(seanceType: TypePlanningJour) {
    const ligne = lignesManuelles[seanceType]
    if (!ligne) return
    const macros = parseLigneManuelle(ligne)
    if (!macros) {
      setErreur('Renseigne des valeurs numériques valides pour cette séance.')
      toast.error('Valeurs invalides')
      return
    }

    setChargementCarte(seanceType)
    setErreur(null)
    try {
      if (!profilInitial) {
        throw new Error(
          'Crée d’abord ton profil via le calculateur automatique (étapes 1 à 3), puis reviens en saisie manuelle.'
        )
      }

      const existant = macrosManuelsDepuisProfil(profilInitial)
      const macrosManuels: MacrosManuelsParSeance = {
        ...existant,
        [seanceType]: macros,
      }

      await updateMacroProfile(userId, {
        macros_manuels: macrosManuels,
        ...colonnesLegacyDepuisManuels(macrosManuels),
      })

      toast.success('Macros enregistrées')
      router.refresh()
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Erreur lors de l’enregistrement.'
      setErreur(msg)
      toast.error(msg)
    } finally {
      setChargementCarte(null)
    }
  }

  function majLigneManuelle(seanceType: TypePlanningJour, champ: keyof LigneManuelle, valeur: string) {
    setLignesManuelles((prev) => ({
      ...prev,
      [seanceType]: {
        kcal: prev[seanceType]?.kcal ?? '',
        proteines: prev[seanceType]?.proteines ?? '',
        glucides: prev[seanceType]?.glucides ?? '',
        lipides: prev[seanceType]?.lipides ?? '',
        [champ]: valeur,
      },
    }))
  }

  return (
    <div className="space-y-5">
      <div
        className="inline-flex w-full max-w-md rounded-lg border border-neutral-200 p-0.5 dark:border-neutral-800"
        role="group"
        aria-label="Mode de saisie des macros"
      >
        <Button
          type="button"
          size="sm"
          variant={mode === MACROS_MODE_AUTO ? 'default' : 'ghost'}
          className={cn(
            'flex-1 rounded-md',
            mode === MACROS_MODE_AUTO &&
              'bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-600'
          )}
          disabled={chargement}
          onClick={() => void changerMode(MACROS_MODE_AUTO)}
        >
          Auto
        </Button>
        <Button
          type="button"
          size="sm"
          variant={mode === MACROS_MODE_MANUEL ? 'default' : 'ghost'}
          className={cn(
            'flex-1 rounded-md',
            mode === MACROS_MODE_MANUEL &&
              'bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-600'
          )}
          disabled={chargement || chargementMode}
          onClick={() => void changerMode(MACROS_MODE_MANUEL)}
        >
          Manuel
        </Button>
      </div>

      {erreur ? (
        <p
          role="alert"
          className="text-sm text-destructive"
        >
          {erreur}
        </p>
      ) : null}

      {mode === MACROS_MODE_MANUEL ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {typesPlanning.map((seanceType) => {
              const meta = recapPlanning?.find((c) => c.seanceType === seanceType)
              const ligne = lignesManuelles[seanceType]
              const enSave = chargementCarte === seanceType
              if (!ligne) return null
              return (
                <CarteMacrosManuelle
                  key={seanceType}
                  titre={`${LABELS_PLANNING[seanceType].emoji} ${meta?.titre ?? LABELS_PLANNING[seanceType].label}`}
                  ligne={ligne}
                  enSave={enSave}
                  onChange={(champ, valeur) => majLigneManuelle(seanceType, champ, valeur)}
                  onEnregistrer={() => void sauvegarderCarteManuelle(seanceType)}
                />
              )
            })}
          </div>
        </div>
      ) : stepperOuvert ? (
        <>
            <nav aria-label="Étapes du calculateur" className="flex gap-1">
              {ETAPES.map((label, i) => (
                <div
                  key={label}
                  className={cn(
                    'flex-1 rounded-md px-1 py-2 text-center text-[10px] font-medium sm:text-xs',
                    i === etape
                      ? 'bg-amber-600 text-white dark:bg-amber-600'
                      : i < etape
                        ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'
                        : 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400'
                  )}
                >
                  <span className="hidden sm:inline">{label}</span>
                  <span className="sm:hidden">{i + 1}</span>
                </div>
              ))}
            </nav>

            {etape === 0 ? (
              <EtapeProfil poids={poids} setPoids={setPoids} poidsCible={poidsCible} setPoidsCible={setPoidsCible} delaiMois={delaiMois} setDelaiMois={setDelaiMois} taille={taille} setTaille={setTaille} age={age} setAge={setAge} />
            ) : null}

            {etape === 1 ? (
              <EtapeModeVie activite={activite} setActivite={setActivite} sommeil={sommeil} setSommeil={setSommeil} pas={pas} setPas={setPas} />
            ) : null}

            {etape === 2 ? (
              <EtapeObjectif objectif={objectif} setObjectif={setObjectif} />
            ) : null}

            {etape === 3 && resultatsAuto ? (
              <div className="space-y-4">
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  MB estimé : <strong>{resultatsAuto.mb}</strong> kcal · TDEE :{' '}
                  <strong>{resultatsAuto.tdee}</strong> kcal — selon ton planning sport
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {resultatsAuto.recap.map((item) => (
                    <CardRecapSeance key={item.seanceType} item={item} />
                  ))}
                </div>
              </div>
            ) : null}

            <BoutonsEtapes
              etape={etape}
              chargement={chargement}
              peutAppliquer={!!resultatsAuto}
              onPrecedent={etapePrecedente}
              onSuivant={etapeSuivante}
              onVoirResultats={() => {
                if (validerEtapeCourante()) setEtape(3)
              }}
              onRecalculer={reinitialiser}
              onAppliquer={() => void appliquerMacros()}
            />
          </>
      ) : (
        <Button
          type="button"
          variant="ghost"
          className="h-auto justify-start gap-1 px-0 text-sm text-amber-700 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300"
          onClick={() => setStepperOuvert(true)}
        >
          Recalculer mes macros
          <ChevronRight className="size-4" />
        </Button>
      )}
    </div>
  )
}
