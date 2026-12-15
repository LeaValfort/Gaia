
import { CarteEau } from '@/components/accueil/CarteEau'
import { objectifVerres } from '@/lib/hydratation'
import { CartePilule } from '@/components/cycle/sans-regles/CartePilule'
import { sansPhases } from '@/lib/mode'
import { RdvSanteProches } from '@/components/accueil/RdvSanteProches'
import { RepasPrevusDuJour } from '@/components/accueil/RepasPrevusDuJour'
import { getMealPlanJour } from '@/lib/db/mealplan'
import { repasPrevus } from '@/lib/alimentation/repas-prevus'
import { OPTIONS_PETIT_DEJ } from '@/lib/data/petitsdejeuners'
import { getRdvSante, getSanteProfil } from '@/lib/db/sante'
import { rdvProches, tousLesRdv } from '@/lib/sante/rdv'
import { format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale'
import { redirect } from 'next/navigation'
import { creerClientServeur } from '@/lib/supabase-server'
import { getDonneesCyclePourAffichage } from '@/lib/db/cycles'
import { getDailyLogParDate } from '@/lib/db/dailyLog'
import { getDailyMealIntakesJour } from '@/lib/db/dailyMealIntake'
import { getMacroProfile } from '@/lib/db/macro-profiles'
import { getTodosParDatePourUtilisateur } from '@/lib/db/todo'
import { getCycleDay, getPhaseAvecStats } from '@/lib/cycle'
import { getOverridesJour } from '@/lib/db/planning-overrides'
import { getEntreesPlanning } from '@/lib/db/planning-sport-entries'
import { getToutesVariantesPourType } from '@/lib/db/sport-variantes'
import { macrosCiblesPourJour } from '@/lib/macros-du-jour'
import { seancesEffectivesJour, seancesResoluesPourDate, type SeanceEffectiveJour } from '@/lib/planning-sport-jour'
import { getTypeJournee } from '@/lib/nutrition'
import { generateTodosForToday } from '@/lib/recurring'
import { fusionIntakesJour, totauxDepuisIntakes } from '@/lib/recapManuel'
import { Nav } from '@/components/shared/Nav'
import { SeanceDuJour } from '@/components/today/SeanceDuJour'
import { JournalDuJour } from '@/components/today/JournalDuJour'
import { TodoDuJour } from '@/components/today/TodoDuJour'
import { AgendaDuJour } from '@/components/today/AgendaDuJour'
import { MacrosCibles } from '@/components/today/MacrosCibles'
import {
  DEFAULT_MODE_UTILISATEUR,
  type MacrosCiblesJour,
  type Phase,
  type TypeVarianteSport,
} from '@/types'
import { prenomUtilisatrice } from '@/lib/prenom'
import { EnTeteAccueil } from '@/components/today/EnTeteAccueil'

const TYPES_VARIANTES_MACROS: TypeVarianteSport[] = ['muscu_full', 'muscu_upper', 'natation', 'yoga']

function premierParam(v: string | string[] | undefined): string | undefined {
  if (v == null) return undefined
  return typeof v === 'string' ? v : v[0]
}

export default async function PageAujourdhui({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams

  const oauthErr = premierParam(params.error)
  if (oauthErr) {
    const q = new URLSearchParams({ erreur: 'oauth' })
    const code = premierParam(params.error_code)
    const msg = premierParam(params.error_description)
    if (code) q.set('code', code)
    if (msg) q.set('msg', msg)
    redirect(`/login?${q.toString()}`)
  }

  const codeOauth = premierParam(params.code)
  if (codeOauth) {
    redirect(`/auth/callback?code=${encodeURIComponent(codeOauth)}`)
  }

  const supabase = await creerClientServeur()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const aujourdhui = new Date()
  const dateStr = format(aujourdhui, 'yyyy-MM-dd')
  const dateAffichee = format(aujourdhui, 'EEEE d MMMM yyyy', { locale: fr })
  const userId = user?.id ?? ''

  // Vague 1 : tout ce qui ne dépend que de l'utilisatrice part en parallèle
  // (avant, ces requêtes s'enchaînaient les unes après les autres).
  const [, donnees, logDuJour, overridesJour, planning, sante] = await Promise.all([
    userId ? generateTodosForToday(userId, aujourdhui) : Promise.resolve(),
    getDonneesCyclePourAffichage(),
    getDailyLogParDate(dateStr),
    getOverridesJour(dateStr),
    userId
      ? Promise.all([
          getEntreesPlanning(supabase, userId),
          ...TYPES_VARIANTES_MACROS.map((t) => getToutesVariantesPourType(supabase, userId, t)),
        ])
      : Promise.resolve(null),
    userId
      ? Promise.all([getSanteProfil(supabase, userId), getRdvSante(supabase, userId)])
      : Promise.resolve(null),
  ])
  const rdvSante = sante ? rdvProches(tousLesRdv(sante[0], sante[1], aujourdhui), aujourdhui) : []
  const suiviCaloriqueActif = donnees.prefs?.suivi_calorique !== false
  // Vague 2 : les todos après leur génération, les macros si le suivi calorique est actif.
  const afficherRepasJour = Boolean(userId) && donnees.prefs?.repas_jour_accueil !== false
  const [todos, macrosJour, planJour] = await Promise.all([
    userId ? getTodosParDatePourUtilisateur(userId, dateStr) : Promise.resolve([]),
    userId && suiviCaloriqueActif
      ? Promise.all([getDailyMealIntakesJour(supabase, userId, dateStr), getMacroProfile(userId)])
      : Promise.resolve(null),
    afficherRepasJour ? getMealPlanJour(supabase, userId, dateStr) : Promise.resolve(null),
  ])
  // Repas prévus au planning aujourd'hui (recettes et petits-déj résolus).
  const repasDuJour = planJour
    ? repasPrevus(
        planJour.plans.map((p) => ({
          ...p,
          recette: planJour.recettes.find((r) => r.id === p.recette_id) ?? null,
          petitDej: OPTIONS_PETIT_DEJ.find((pd) => pd.id === p.petit_dej_id) ?? null,
        }))
      )
    : []
  const repasDejaNotes = (macrosJour?.[0] ?? []).filter((i) => i.calories > 0).map((i) => i.type_repas)

  const { prefs, stats, effectiveStart, cycleLength } = donnees
  const mode = prefs?.mode_utilisateur ?? DEFAULT_MODE_UTILISATEUR
  const sansSuivi = sansPhases(mode)
  const suiviCalorique = prefs?.suivi_calorique !== false
  const typeJournee = getTypeJournee(aujourdhui)

  let phase: Phase = 'folliculaire'
  let jourDuCycle: number | null = null
  if (!sansSuivi && effectiveStart) {
    jourDuCycle = getCycleDay(parseISO(effectiveStart), aujourdhui, cycleLength)
    phase = getPhaseAvecStats(jourDuCycle, stats, cycleLength)
  }

  let seancesEffectives: SeanceEffectiveJour[] = []
  let consoJour = { calories: 0, proteines: 0, glucides: 0, lipides: 0 }
  let macrosCibles: MacrosCiblesJour | null = null

  if (userId) {
    const [entreesPlanning, ...variantesParType] = planning ?? [[]]
    const entreesResolues = seancesResoluesPourDate(entreesPlanning, variantesParType.flat(), aujourdhui)
    seancesEffectives = seancesEffectivesJour(entreesResolues, overridesJour)

    if (suiviCalorique && macrosJour) {
      const [intakesJour, macroProfil] = macrosJour
      consoJour = totauxDepuisIntakes(fusionIntakesJour(dateStr, intakesJour))
      macrosCibles = macrosCiblesPourJour({
        profil: macroProfil,
        phase,
        seancesEffectives,
        date: aujourdhui,
        sansSuiviCycle: sansSuivi,
        macrosMode: prefs?.macros_mode ?? 'auto',
      })
    }
  }

  const prenom = prenomUtilisatrice(user)
  const phaseHeader: Phase | null = sansSuivi ? null : phase

  return (
    <div className="min-h-screen bg-[#F8F7FF] dark:bg-gray-950 page-accueil">
      <Nav phase={phaseHeader} sansCycle={sansSuivi} prenom={prenom} />
      <div className="max-w-4xl mx-auto px-6 py-6 pb-24">
        <EnTeteAccueil prenom={prenom} dateAffichee={dateAffichee} phase={phaseHeader} jourDuCycle={jourDuCycle} />

        <div className="flex flex-col gap-4">
          <RdvSanteProches rdvs={rdvSante} />
          <RepasPrevusDuJour userId={userId} date={dateStr} repas={repasDuJour} dejaNotes={repasDejaNotes} />
          {suiviCalorique && macrosCibles ? (
            <MacrosCibles
              phase={phaseHeader}
              typeJournee={typeJournee}
              sansCycle={sansSuivi}
              conso={consoJour}
              macrosCibles={macrosCibles}
            />
          ) : null}
          <SeanceDuJour phase={phaseHeader} sansCycle={sansSuivi} seances={seancesEffectives} />
          {mode === 'sans_regles' && userId ? <CartePilule userId={userId} /> : null}
          {userId ? <CarteEau userId={userId} date={dateStr} objectif={objectifVerres(phaseHeader)} /> : null}
          <JournalDuJour
            phase={phaseHeader ?? 'folliculaire'}
            sansCycle={sansSuivi}
            date={dateStr}
            jourDuCycle={jourDuCycle ?? 1}
            logInitial={logDuJour}
          />
          <AgendaDuJour
            date={dateStr}
            jourLibelle={dateAffichee}
            phase={phaseHeader}
            sansCycle={sansSuivi}
            effectiveStart={effectiveStart}
            cycleLength={cycleLength}
            jourDuCycle={jourDuCycle}
            googleCalendarEnabled={prefs?.google_calendar_enabled !== false}
          />
          <TodoDuJour
            userId={userId}
            date={dateStr}
            phase={phaseHeader}
            sansCycle={sansSuivi}
            todosInitiaux={todos}
          />
        </div>
      </div>
    </div>
  )
}
