import { format, subMonths } from 'date-fns'
import { redirect } from 'next/navigation'
import { conseilsARegenerer } from '@/lib/conseils-echeance'
import { DeclencheurConseils } from '@/components/cycle/DeclencheurConseils'
import { Nav } from '@/components/shared/Nav'
import { PageHeader } from '@/components/shared/PageHeader'
import { ConseilsPhase } from '@/components/cycle/ConseilsPhase'
import { ConseilsProfilSante } from '@/components/cycle/ConseilsProfilSante'
import { getSanteProfil } from '@/lib/db/sante'
import { conseilsConditions } from '@/lib/data/conditions-sante'
import { getConseilsPhaseDuJour } from '@/lib/db/conseils'
import { CycleCalendar } from '@/components/cycle/CycleCalendar'
import { SidebarCycle } from '@/components/cycle/SidebarCycle'
import { VueSansRegles } from '@/components/cycle/sans-regles/VueSansRegles'
import {
  getPhaseEtConseilAvecApprentissage,
} from '@/lib/cycle'
import { BADGE_PHASE_CYCLE } from '@/lib/cycle-affichage'
import { PHASES_DESIGN } from '@/lib/data/phases-design'
import { getDonneesCyclePourAffichage } from '@/lib/db/cycles'
import { getDailyLogParDate, getDailyLogsParMois } from '@/lib/db/dailyLog'
import { getUserPreferences } from '@/lib/db/parametres'
import { creerClientServeur } from '@/lib/supabase-server'
import { cn } from '@/lib/utils'
import type { Phase } from '@/types'
import { prenomUtilisatrice } from '@/lib/prenom'
import { CycleNonCommence } from '@/components/cycle/CycleNonCommence'
import { affichageCalendrierCycle } from '@/lib/cycle-previsions'

export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: Promise<{ mois?: string; ouvrir?: string }>
}

export default async function PageCycle({ searchParams }: PageProps) {
  const prefsMode = await getUserPreferences()
  if (prefsMode?.mode_utilisateur === 'sans_cycle') {
    redirect('/parametres?message=active-le-mode-cycle-pour-acceder-ici')
  }

  const supabase = await creerClientServeur()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Contraception sans règles : page dédiée, sans phases ni prédictions.
  if (prefsMode?.mode_utilisateur === 'sans_regles' && user) {
    const auj = new Date()
    const avant = subMonths(auj, 1)
    const [logsMois, logsAvant, logDuJour] = await Promise.all([
      getDailyLogsParMois(auj.getFullYear(), auj.getMonth() + 1),
      getDailyLogsParMois(avant.getFullYear(), avant.getMonth() + 1),
      getDailyLogParDate(format(auj, 'yyyy-MM-dd')),
    ])
    const prenomSr = prenomUtilisatrice(user)
    return (
      <div className="min-h-screen bg-[#F8F7FF] dark:bg-gray-950">
        <Nav phase={null} sansCycle prenom={prenomSr} />
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 pb-24 sm:px-6">
          <PageHeader title="Mon suivi" />
          <VueSansRegles
            userId={user.id}
            date={format(auj, 'yyyy-MM-dd')}
            logDuJour={logDuJour}
            logsRecents={[...Object.values(logsAvant), ...Object.values(logsMois)]}
          />
        </div>
      </div>
    )
  }

  const params = await searchParams
  const moisActuel = params.mois ?? format(new Date(), 'yyyy-MM')
  const ouvrirJourInitial = params.ouvrir
  const [annee, mois] = moisActuel.split('-').map(Number)
  const moisIdx = mois - 1

  const [donnees, logsParDate, profilSante] = await Promise.all([
    getDonneesCyclePourAffichage(),
    getDailyLogsParMois(annee, mois),
    user ? getSanteProfil(supabase, user.id) : Promise.resolve(null),
  ])
  const conseilsSante = conseilsConditions(profilSante?.conditions ?? [])

  const { prefs, effectiveStart, cycleLength, stats, cycles } = donnees
  const dernierCycle = cycles[0] ?? null

  const { retardJours, debutRetardISO, predictionsParDate } = affichageCalendrierCycle(effectiveStart, cycleLength, stats, annee, moisIdx)

  const conseilAujourdhui = effectiveStart
    ? getPhaseEtConseilAvecApprentissage(prefs, stats, effectiveStart, cycleLength)
    : null

  // Génération IA éventuelle (tous les 14 jours) : déclenchée depuis le navigateur une
  // fois la page affichée (DeclencheurConseils), elle bloquait le rendu plusieurs secondes.
  const conseilsAGenerer = conseilAujourdhui != null && conseilsARegenerer(prefs?.conseils_generes_le)
  const conseilsDuJour = conseilAujourdhui
    ? await getConseilsPhaseDuJour(conseilAujourdhui.phase, new Date())
    : null

  const bandeauApprentissage =
    stats && stats.fiabilite !== 'haute' && (stats.nb_cycles_utilise ?? 0) < 5

  const prenom = prenomUtilisatrice(user)
  const phaseNav: Phase | null = conseilAujourdhui?.phase ?? null

  return (
    <div className="min-h-screen bg-[#F8F7FF] dark:bg-gray-950">
      <Nav phase={phaseNav} prenom={prenom} />
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 pb-24 sm:px-6">
        {conseilsAGenerer ? <DeclencheurConseils /> : null}
        <PageHeader
          title="Mon cycle"
          phaseBadge={
            phaseNav ? (
              <span
                className={cn(
                  'inline-flex rounded-full px-2.5 py-1 text-xs font-medium text-white',
                  BADGE_PHASE_CYCLE[phaseNav]
                )}
              >
                {PHASES_DESIGN[phaseNav].label}
              </span>
            ) : undefined
          }
        />

        {effectiveStart ? (
          <>
            <div className="grid gap-8 lg:grid-cols-[1fr_280px] lg:items-start">
              <div className="flex flex-col gap-6 min-w-0">
                {bandeauApprentissage ? (
                  <p className="text-sm rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/80 dark:bg-amber-950/30 text-amber-900 dark:text-amber-100 px-4 py-3">
                    Plus tu enregistres le début de tes règles à chaque cycle, plus les phases
                    affichées se rapprochent de ton rythme réel. Actuellement :{' '}
                    <strong>{stats?.nb_cycles_utilise ?? 0}</strong> intervalle(s) pris en compte
                    pour les moyennes.
                  </p>
                ) : null}

                {conseilAujourdhui ? (
                  <CycleCalendar
                    annee={annee}
                    mois={moisIdx}
                    phase={conseilAujourdhui.phase}
                    jourDuCycle={conseilAujourdhui.jourDuCycle}
                    dernierCycle={dernierCycle}
                    logsParDate={logsParDate}
                    anchorISO={effectiveStart}
                    cycleLength={cycleLength}
                    predictionsParDate={predictionsParDate}
                    debutRetardISO={debutRetardISO}
                    retardJours={retardJours}
                    ouvrirJourInitial={ouvrirJourInitial}
                  />
                ) : null}

                {conseilAujourdhui && conseilsDuJour ? (
                  <ConseilsPhase phase={conseilAujourdhui.phase} conseils={conseilsDuJour} />
                ) : null}
                <ConseilsProfilSante conseils={conseilsSante} />
              </div>

              {conseilAujourdhui ? (
                <SidebarCycle
                  cycleLength={cycleLength}
                  effectiveStartISO={effectiveStart}
                  stats={stats}
                  cycles={cycles}
                  retardJours={retardJours}
                  userId={user?.id ?? ''}
                />
              ) : null}
            </div>
          </>
        ) : (
          <CycleNonCommence />

        )}
      </div>
    </div>
  )
}
