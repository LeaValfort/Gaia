/** Séances du jour (muscu, natation, yoga) lues depuis le navigateur. */
import { supabase } from '@/lib/supabase'
import { parseContenuSeanceLibre } from '@/lib/sport/seance-libre'
import { messageErreurSupabase, userConnecte } from '@/lib/sport/workouts-client'
import type { Lieu, WorkoutMuscuComplet, WorkoutNatationComplet, WorkoutYogaComplet } from '@/types'

function ciblesDepuisRow(w: Record<string, unknown>) {
  return {
    calories_cibles: (w.calories_cibles as number | null) ?? null,
    proteines_cibles: (w.proteines_cibles as number | null) ?? null,
    glucides_cibles: (w.glucides_cibles as number | null) ?? null,
    lipides_cibles: (w.lipides_cibles as number | null) ?? null,
  }
}

/** `userId` connu (page déjà authentifiée) : évite un aller-retour vers Supabase Auth. */
export async function getSeancesDuJourClient(date: string, userId?: string): Promise<{
  muscu: WorkoutMuscuComplet | null
  natation: WorkoutNatationComplet | null
  yoga: WorkoutYogaComplet | null
}> {
  const user = userId ? { id: userId } : await userConnecte()

  const [rMuscu, rNat, rYoga] = await Promise.all([
    supabase
      .from('workouts')
      .select('*, workout_sets(*)')
      .eq('user_id', user.id)
      .eq('date', date)
      .eq('type', 'muscu')
      .order('created_at', { ascending: false })
      .limit(1),
    supabase
      .from('workouts')
      .select('*, swim_logs(*)')
      .eq('user_id', user.id)
      .eq('date', date)
      .eq('type', 'natation')
      .order('created_at', { ascending: false })
      .limit(1),
    supabase
      .from('workouts')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', date)
      .eq('type', 'yoga')
      .order('created_at', { ascending: false })
      .limit(1),
  ])

  if (rMuscu.error) throw new Error(messageErreurSupabase(rMuscu.error))
  if (rNat.error) throw new Error(messageErreurSupabase(rNat.error))
  if (rYoga.error) throw new Error(messageErreurSupabase(rYoga.error))

  const muscuRaw = rMuscu.data?.[0] as Record<string, unknown> | undefined
  const natRaw = rNat.data?.[0] as Record<string, unknown> | undefined
  const yogaRaw = rYoga.data?.[0] as Record<string, unknown> | undefined

  return {
    muscu: muscuRaw
      ? {
          id: muscuRaw.id as string,
          date: muscuRaw.date as string,
          location: muscuRaw.location as Lieu,
          feeling: (muscuRaw.feeling as number | null) ?? null,
          notes: (muscuRaw.notes as string | null) ?? null,
          sets: (muscuRaw.workout_sets as WorkoutMuscuComplet['sets']) ?? [],
          ...ciblesDepuisRow(muscuRaw),
          contenu_libre: parseContenuSeanceLibre(muscuRaw.contenu_libre),
        }
      : null,
    natation:
      natRaw && Array.isArray(natRaw.swim_logs) && natRaw.swim_logs[0]
        ? {
            id: natRaw.id as string,
            date: natRaw.date as string,
            feeling: (natRaw.feeling as number | null) ?? null,
            notes: (natRaw.notes as string | null) ?? null,
            swim: natRaw.swim_logs[0] as WorkoutNatationComplet['swim'],
            ...ciblesDepuisRow(natRaw),
            contenu_libre: parseContenuSeanceLibre(natRaw.contenu_libre),
          }
        : null,
    yoga: yogaRaw
      ? {
          id: yogaRaw.id as string,
          date: yogaRaw.date as string,
          duration_min: (yogaRaw.duration_min as number | null) ?? null,
          feeling: (yogaRaw.feeling as number | null) ?? null,
          notes: (yogaRaw.notes as string | null) ?? null,
          ...ciblesDepuisRow(yogaRaw),
          contenu_libre: parseContenuSeanceLibre(yogaRaw.contenu_libre),
        }
      : null,
  }
}
