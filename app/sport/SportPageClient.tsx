'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { Nav } from '@/components/shared/Nav'
import { PanneauSeanceDuJour } from '@/components/sport/PanneauSeanceDuJour'
import { useDonneesSport } from '@/hooks/useDonneesSport'
import { formPourType, type FormSport } from '@/lib/sport/page-sport-client'
import { PageHeader } from '@/components/shared/PageHeader'
import { ConseilPhaseSport } from '@/components/sport/ConseilPhaseSport'
import { DernieresSeances } from '@/components/sport/DernieresSeances'
import { ListeLoggerSeance } from '@/components/sport/ListeLoggerSeance'
import { PlanningSemaineStrip } from '@/components/sport/PlanningSemaineStrip'
import { SelecteurSeanceJour } from '@/components/sport/SelecteurSeanceJour'
import { getCycleDay, getPhaseForDay } from '@/lib/cycle'
import { getSeancesDuJourClient } from '@/lib/sport/workouts-client'
import { typeSeanceVersForm } from '@/lib/sport/type-seance-form'
import { BADGE_PHASE_CYCLE } from '@/lib/cycle-affichage'
import { PHASES_DESIGN } from '@/lib/data/phases-design'
import { entreesActivesPourDate } from '@/lib/planning-sport-recurrence'
import { getActiviteParId } from '@/lib/db/modeles-seance'
import type { SeanceHistorique } from '@/lib/db/seances-historique'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type {
  ActivityLog,
  Phase,
  TypePlanningJour,
  WorkoutMuscuComplet,
  WorkoutNatationComplet,
  WorkoutYogaComplet,
} from '@/types'

interface SportPageClientProps {
  /** Vérifiée côté serveur (app/sport/page.tsx) : plus d'appel Auth au chargement. */
  userId: string
  prenom: string
}

export default function SportPageClient({ userId, prenom }: SportPageClientProps) {
  const [formChoisi, setFormOuvert] = useState<FormSport | null>(null)
  // « ← Retour aux séances » : on affiche alors la liste de tous les sports.
  const [voirTousLesSports, setVoirTousLesSports] = useState(false)
  const [refreshSeances, setRefreshSeances] = useState(0)
  const [dateSeance, setDateSeance] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [seancesJour, setSeancesJour] = useState<{
    muscu: WorkoutMuscuComplet | null
    natation: WorkoutNatationComplet | null
    yoga: WorkoutYogaComplet | null
  }>({ muscu: null, natation: null, yoga: null })
  const [chargementSeances, setChargementSeances] = useState(false)

  const today = format(new Date(), 'yyyy-MM-dd')
  const d = useDonneesSport(userId, today)
  const { phaseAffichee, sansCycle, jourDuCycle, entreesPlanning, pourcentages, seanceProfils, loading, erreur } = d
  const { effectiveStart, cycleLength, chOverride, typesJourEffectifs, cartesSubstitution } = d

  const apresEnregistrement = useCallback(() => {
    setFormOuvert(null)
    // Séance enregistrée : on ne rouvre pas la séance prévue, on revient à la liste.
    setVoirTousLesSports(true)
    setActiviteEditee(null)
    setRefreshSeances((n) => n + 1)
  }, [])

  const chargerSeancesJour = useCallback(async (date: string) => {
    setChargementSeances(true)
    try {
      const s = await getSeancesDuJourClient(date, userId)
      setSeancesJour(s)
    } catch {
      setSeancesJour({ muscu: null, natation: null, yoga: null })
    } finally {
      setChargementSeances(false)
    }
  }, [userId])

  const formRef = useRef<HTMLDivElement>(null)

  const [activiteEditee, setActiviteEditee] = useState<ActivityLog | null>(null)

  function remonterAuFormulaire() {
    // Le formulaire s'ouvre plus haut dans la page : on y remonte, sinon le clic
    // depuis « Dernières séances » semble ne rien faire.
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  async function ouvrirModifier(s: SeanceHistorique) {
    if (s.source === 'activite') {
      const a = await getActiviteParId(supabase, s.id)
      if (!a) {
        toast.error('Impossible d’ouvrir cette séance.')
        return
      }
      setActiviteEditee(a)
      setDateSeance(a.date)
      setFormOuvert('autre')
      remonterAuFormulaire()
      return
    }
    const form = typeSeanceVersForm(s.type)
    if (!form || form === 'autre') return
    setActiviteEditee(null)
    setDateSeance(s.date)
    setFormOuvert(form)
    remonterAuFormulaire()
  }

  function ouvrirNouveau(form: FormSport | null) {
    setActiviteEditee(null)
    setFormOuvert(form)
    if (!form) setVoirTousLesSports(true)
  }

  // Séance prévue aujourd'hui (hors repos) : ouverte d'office, sans la liste des autres sports.
  const formPrevu = useMemo(() => formPourType(typesJourEffectifs.find((x) => x !== 'repos')), [typesJourEffectifs])

  /** Toucher un jour de la semaine : on logge sa séance prévue (ou on choisit le sport). */
  function choisirJour(jour: Date) {
    const iso = format(jour, 'yyyy-MM-dd')
    setActiviteEditee(null)
    setDateSeance(iso)
    if (iso === today) {
      setFormOuvert(null)
      setVoirTousLesSports(false)
      return
    }
    const form = formPourType(entreesActivesPourDate(entreesPlanning, jour)[0]?.type_seance)
    setFormOuvert(form)
    setVoirTousLesSports(!form)
    if (form) remonterAuFormulaire()
  }
  const formOuvert: FormSport | null = formChoisi ?? (voirTousLesSports ? null : formPrevu)
  async function changerSeance(entreeId: string | null, type: TypePlanningJour) {
    // La nouvelle séance prévue s'ouvre à la place de l'ancienne.
    setFormOuvert(null)
    setVoirTousLesSports(false)
    if (!(await d.changerSeance(entreeId, type))) toast.error('Impossible de changer la séance.')
  }

  async function revenirSeance(entreeId: string | null) {
    if (!(await d.revenirSeance(entreeId))) toast.error('Impossible de revenir au planning.')
  }

  useEffect(() => {
    if (!userId || !formOuvert) return
    void chargerSeancesJour(dateSeance)
  }, [userId, formOuvert, dateSeance, refreshSeances, chargerSeancesJour])

  const phaseSeance = useMemo((): Phase | null => {
    if (sansCycle || !effectiveStart) return null
    const jour = getCycleDay(parseISO(effectiveStart), parseISO(`${dateSeance}T12:00:00`), cycleLength)
    return getPhaseForDay(jour, cycleLength)
  }, [sansCycle, effectiveStart, dateSeance, cycleLength])

  const navPhase: Phase | null = sansCycle ? null : phaseAffichee

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F7FF] dark:bg-neutral-950">
        <Nav phase={navPhase} sansCycle={sansCycle} prenom={prenom} />
        <div className="mx-auto max-w-2xl space-y-4 px-4 py-6 pb-24 sm:px-6">
          <div className="h-14 animate-pulse rounded-xl bg-neutral-200 dark:bg-neutral-800" />
          <div className="h-8 animate-pulse rounded-lg bg-neutral-200 dark:bg-neutral-800" />
          <div className="h-16 animate-pulse rounded-xl bg-neutral-200 dark:bg-neutral-800" />
          <div className="h-40 animate-pulse rounded-xl bg-neutral-200 dark:bg-neutral-800" />
        </div>
      </div>
    )
  }

  if (erreur) {
    return (
      <div className="min-h-screen bg-[#F8F7FF] dark:bg-gray-950">
        <Nav phase={navPhase} sansCycle={sansCycle} prenom={prenom} />
        <div className="mx-auto max-w-lg px-4 py-12 text-center sm:px-6">
          <p className="text-sm text-muted-foreground">{erreur}</p>
          <Button type="button" className="mt-4" onClick={() => window.location.reload()}>
            Réessayer
          </Button>
        </div>
      </div>
    )
  }

  if (!userId) return null

  return (
    <div className="min-h-screen bg-[#F8F7FF] dark:bg-gray-950">
      <Nav phase={navPhase} sansCycle={sansCycle} prenom={prenom} />
      <div className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-6 pb-24 sm:px-6">
        <PageHeader
          title="Sport"
          phaseBadge={
            navPhase ? (
              <span
                className={cn(
                  'inline-flex rounded-full px-2.5 py-1 text-xs font-medium text-white',
                  BADGE_PHASE_CYCLE[navPhase]
                )}
              >
                {PHASES_DESIGN[navPhase].label} · J{jourDuCycle}
              </span>
            ) : undefined
          }
        />

        {!sansCycle && phaseAffichee ? <ConseilPhaseSport phase={phaseAffichee} /> : null}

        <PlanningSemaineStrip entrees={entreesPlanning} dateSelectionnee={dateSeance} onChoisirJour={choisirJour} />

        <div className="flex flex-col gap-2">
          {cartesSubstitution.map((carte) => (
            <SelecteurSeanceJour
              key={carte.entreeId ?? 'libre'}
              carte={carte}
              onChanger={(t) => void changerSeance(carte.entreeId, t)}
              onRevenir={() => void revenirSeance(carte.entreeId)}
              chargement={chOverride}
            />
          ))}
        </div>

        {!formPrevu || voirTousLesSports ? (
        <ListeLoggerSeance
          typesJour={typesJourEffectifs}
          seanceProfils={seanceProfils}
          formOuvert={formOuvert}
          onOuvrir={ouvrirNouveau}
        />
        ) : null}

        {formOuvert ? (
          <PanneauSeanceDuJour
            panneauRef={formRef}
            form={formOuvert}
            userId={userId}
            date={dateSeance}
            dateMax={today}
            onChangerDate={setDateSeance}
            onRetour={() => ouvrirNouveau(null)}
            phase={phaseSeance ?? navPhase}
            pourcentages={pourcentages}
            chargement={chargementSeances}
            seancesJour={seancesJour}
            activiteEditee={activiteEditee}
            onEnregistre={apresEnregistrement}
          />
        ) : null}

        <DernieresSeances
          userId={userId}
          refreshToken={refreshSeances}
          onModifier={ouvrirModifier}
          onSupprimee={() => {
            // Si la séance supprimée était ouverte dans le formulaire, on le recharge.
            if (formOuvert) void chargerSeancesJour(dateSeance)
          }}
        />
      </div>
    </div>
  )
}
