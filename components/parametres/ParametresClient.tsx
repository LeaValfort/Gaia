'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  BookOpen,
  Calendar,
  Database,
  Moon,
  RotateCcw,
  Settings,
  ShoppingBasket,
  Utensils,
  HeartPulse,
  Smartphone,
} from 'lucide-react'
import { AccordeonSection } from '@/components/parametres/AccordeonSection'
import { SectionAlimentation } from '@/components/parametres/SectionAlimentation'
import { SectionBibliographie } from '@/components/parametres/SectionBibliographie'
import { SectionApp } from '@/components/parametres/SectionApp'
import { SectionCalculateurMacros } from '@/components/parametres/SectionCalculateurMacros'
import { SectionDonneesCompte } from '@/components/parametres/SectionDonneesCompte'
import { SectionEnseignes } from '@/components/parametres/SectionEnseignes'
import { SectionMonCycle } from '@/components/parametres/SectionMonCycle'
import { SectionPlanningSportCalendrier } from '@/components/parametres/SectionPlanningSportCalendrier'
import { SectionPourcentagesGaia } from '@/components/parametres/SectionPourcentagesGaia'
import { SectionSante } from '@/components/parametres/SectionSante'
import { SectionTachesRecurrentes } from '@/components/parametres/SectionTachesRecurrentes'
import { SectionRaccourcis } from '@/components/parametres/SectionRaccourcis'
import type { EnseigneDB, MacroProfile, RecurringTodo, SeanceProfil, Source, UserPreferences } from '@/types'
import { usePreferencesParametres } from '@/hooks/usePreferencesParametres'

type SectionId = 'cycle' | 'sante' | 'sport' | 'nutrition' | 'enseignes' | 'taches' | 'raccourcis' | 'app' | 'bibliographie' | 'donnees'

interface ParametresClientProps {
  prefsInitiales: UserPreferences
  userId: string
  recurringTodosInitiales: RecurringTodo[]
  macroProfilInitial: MacroProfile | null
  seanceProfilsInitiales: SeanceProfil[]
  sourcesInitiales: Source[]
  enseignesInitiales: EnseigneDB[]
  messageUrl?: string
}

export function ParametresClient({
  prefsInitiales,
  userId,
  recurringTodosInitiales,
  macroProfilInitial,
  seanceProfilsInitiales,
  sourcesInitiales,
  enseignesInitiales,
  messageUrl,
}: ParametresClientProps) {
  const { prefs, erreur, onUpdate, onMacrosModeChange } = usePreferencesParametres(prefsInitiales)
  const versCycle = messageUrl === 'active-le-mode-cycle-pour-acceder-ici'
  // Arrivée depuis la page Cycle en mode sans cycle : on ouvre directement « Mon cycle ».
  const [sectionOuverte, setSectionOuverte] = useState<SectionId | null>(versCycle ? 'cycle' : null)

  useEffect(() => {
    if (versCycle) toast.info('Active le mode « Avec cycle » dans les paramètres pour accéder à la page Cycle.')
  }, [versCycle])

  const toggleSection = useCallback((id: SectionId) => {
    setSectionOuverte((prev) => (prev === id ? null : id))
  }, [])

  // Propriétés communes d'une section de l'accordéon.
  const section = (id: SectionId) => ({ id, ouvert: sectionOuverte === id, onToggle: () => toggleSection(id) })

  return (
    <div className="mx-auto w-full max-w-lg">
      {erreur ? (
        <p role="alert" className="mb-4 text-sm text-destructive">
          {erreur}
        </p>
      ) : null}

      <div className="rounded-xl border border-neutral-200 bg-white/60 dark:border-neutral-800 dark:bg-neutral-900/40">
        <AccordeonSection
          {...section('cycle')}
          titre="Mon cycle"
          icone={Moon}
        >
          <SectionMonCycle prefs={prefs} onUpdate={onUpdate} />
        </AccordeonSection>

        <AccordeonSection
          {...section('sport')}
          titre="Planning sport"
          icone={Calendar}
        >
          <SectionPlanningSportCalendrier userId={userId} />
          <p className="mt-4 text-xs text-muted-foreground">
            Touche un jour pour voir ou modifier ses séances, + pour en ajouter. Sans programme précis, Gaia utilise un profil par défaut du sport pour calculer tes macros. L&apos;intensité de chaque programme se règle sur la page Sport.
          </p>
          <div className="mt-5 border-t border-neutral-200 pt-4 dark:border-neutral-800">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Pourcentages « Séance Gaia »
            </p>
            <SectionPourcentagesGaia prefs={prefs} onUpdate={onUpdate} />
          </div>
        </AccordeonSection>

        <AccordeonSection
          {...section('nutrition')}
          titre="Nutrition & macros"
          icone={Utensils}
        >
          <SectionAlimentation prefs={prefs} onUpdate={onUpdate} />
          {prefs.suivi_calorique !== false ? (
            <SectionCalculateurMacros
              userId={userId}
              profilInitial={macroProfilInitial}
              prefs={prefs}
              seanceProfilsInitiales={seanceProfilsInitiales}
              onUpdate={onUpdate}
              onMacrosModeChange={onMacrosModeChange}
            />
          ) : null}
        </AccordeonSection>

        <AccordeonSection
          {...section('enseignes')}
          titre="Enseignes de courses"
          icone={ShoppingBasket}
        >
          <SectionEnseignes userId={userId} enseignesInitiales={enseignesInitiales} />
        </AccordeonSection>

        <AccordeonSection
          {...section('sante')}
          titre="Santé & rendez-vous"
          icone={HeartPulse}
        >
          <SectionSante userId={userId} />
        </AccordeonSection>

        <AccordeonSection
          {...section('taches')}
          titre="Tâches récurrentes"
          icone={RotateCcw}
        >
          <SectionTachesRecurrentes userId={userId} todosInitiales={recurringTodosInitiales} />
        </AccordeonSection>

        <AccordeonSection
          {...section('raccourcis')}
          titre="Raccourcis iPhone"
          icone={Smartphone}
        >
          <SectionRaccourcis userId={userId} />
        </AccordeonSection>

        <AccordeonSection
          {...section('app')}
          titre="Application"
          icone={Settings}
        >
          <SectionApp prefs={prefs} onUpdate={onUpdate} />
        </AccordeonSection>

        <AccordeonSection
          {...section('bibliographie')}
          titre="Bibliographie"
          icone={BookOpen}
        >
          <SectionBibliographie sources={sourcesInitiales} />
        </AccordeonSection>

        <AccordeonSection
          {...section('donnees')}
          titre="Données & compte"
          icone={Database}
        >
          <SectionDonneesCompte userId={userId} />
        </AccordeonSection>
      </div>
    </div>
  )
}
