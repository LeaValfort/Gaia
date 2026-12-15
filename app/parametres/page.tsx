import { redirect } from 'next/navigation'
import { sansPhases } from '@/lib/mode'
import { creerClientServeur } from '@/lib/supabase-server'
import { getUserPreferences, getUserPreferencesFraiches, initUserPreferences } from '@/lib/db/parametres'
import { getMacroProfile } from '@/lib/db/macro-profiles'
import { getRecurringTodos } from '@/lib/db/recurring-todos'
import { getSeanceProfils } from '@/lib/db/seance-profils'
import { getSources } from '@/lib/db/sources'
import { getEnseignes } from '@/lib/db/enseignes'
import { Nav } from '@/components/shared/Nav'
import { ParametresClient } from '@/components/parametres/ParametresClient'

export const dynamic = 'force-dynamic'

interface PageParametresProps {
  searchParams: Promise<{ message?: string }>
}

export default async function PageParametres({ searchParams }: PageParametresProps) {
  const params = await searchParams
  const supabase = await creerClientServeur()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  let prefs = await getUserPreferences()
  if (!prefs) {
    await initUserPreferences()
    prefs = await getUserPreferencesFraiches()
  }
  if (!prefs) redirect('/login')

  const [recurringTodos, macroProfil, seanceProfils, sources, enseignes] = await Promise.all([
    getRecurringTodos(user.id),
    getMacroProfile(user.id),
    getSeanceProfils(user.id),
    getSources(),
    getEnseignes(supabase, user.id),
  ])

  const prenom =
    user.user_metadata?.full_name?.trim().split(/\s+/)[0] ??
    (user.user_metadata?.first_name as string | undefined)?.trim() ??
    user.email?.split('@')[0] ??
    'toi'

  return (
    <div className="min-h-screen bg-[#F8F7FF] dark:bg-gray-950">
      <Nav
        phase={null}
        sansCycle={sansPhases(prefs.mode_utilisateur)}
        prenom={prenom}
      />
      <div className="mx-auto max-w-7xl px-4 py-6 pb-24 sm:px-6">
        <h1 className="mb-6 text-2xl font-semibold text-neutral-900 dark:text-neutral-50">
          Paramètres
        </h1>
        <ParametresClient
          prefsInitiales={prefs}
          userId={user.id}
          recurringTodosInitiales={recurringTodos}
          macroProfilInitial={macroProfil}
          seanceProfilsInitiales={seanceProfils}
          sourcesInitiales={sources}
          enseignesInitiales={enseignes}
          messageUrl={params.message}
        />
      </div>
    </div>
  )
}
