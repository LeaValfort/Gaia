import { supabase } from '@/lib/supabase'
import { updateChargesSeance, type SaisieChargeSeance } from '@/lib/db/charges'
import type { Lieu } from '@/types'

export interface ExerciceData {
  nom: string
  series: number | null
  reps: number | null
  poids: number | null
}

export interface SeanceNatationData {
  level: number
  totalDistance: number
  crawlM: number
  breaststrokeM: number
  blockStructure: string
}

export function messageErreurSupabase(error: { message?: string; code?: string }): string {
  if (error.code === 'PGRST301' || error.message?.includes('JWT')) {
    return 'Session expirée — reconnecte-toi.'
  }
  return error.message ?? 'Erreur lors de l’enregistrement.'
}

export async function userConnecte() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()
  if (error) throw new Error(messageErreurSupabase(error))
  if (!user) throw new Error('Connecte-toi pour enregistrer.')
  return user
}

export async function loggerSeanceMuscuClient(params: {
  date: string
  location: Lieu
  feeling: number | null
  notes: string | null
  exercices: ExerciceData[]
}): Promise<void> {
  const user = await userConnecte()

  const { data: workout, error: errWorkout } = await supabase
    .from('workouts')
    .insert({
      user_id: user.id,
      date: params.date,
      type: 'muscu',
      location: params.location,
      feeling: params.feeling,
      notes: params.notes,
    })
    .select()
    .single()

  if (errWorkout) throw new Error(messageErreurSupabase(errWorkout))

  const sets = params.exercices
    .filter((e) => e.nom.trim())
    .map((e) => ({
      workout_id: workout.id,
      exercise_name: e.nom,
      sets: e.series,
      reps: e.reps,
      weight_kg: e.poids,
    }))

  if (sets.length > 0) {
    const { error } = await supabase.from('workout_sets').insert(sets)
    if (error) throw new Error(messageErreurSupabase(error))
  }
}

export async function loggerSeanceNatationClient(params: {
  date: string
  feeling: number | null
  notes: string | null
  natation: SeanceNatationData
}): Promise<void> {
  const user = await userConnecte()

  const { data: workout, error: errWorkout } = await supabase
    .from('workouts')
    .insert({
      user_id: user.id,
      date: params.date,
      type: 'natation',
      feeling: params.feeling,
      notes: params.notes,
    })
    .select()
    .single()

  if (errWorkout) throw new Error(messageErreurSupabase(errWorkout))

  const n = params.natation
  const { error } = await supabase.from('swim_logs').insert({
    workout_id: workout.id,
    level: n.level,
    total_distance_m: n.totalDistance,
    crawl_m: n.crawlM,
    breaststroke_m: n.breaststrokeM,
    block_structure: n.blockStructure,
  })
  if (error) throw new Error(messageErreurSupabase(error))
}

export async function loggerSeanceYogaClient(params: {
  date: string
  type: string
  dureeMin: number
  feeling: number | null
  notes: string | null
}): Promise<void> {
  const user = await userConnecte()

  const { error } = await supabase.from('workouts').insert({
    user_id: user.id,
    date: params.date,
    type: 'yoga',
    duration_min: params.dureeMin,
    notes: `[${params.type}] ${params.notes ?? ''}`.trim(),
    feeling: params.feeling,
  })
  if (error) throw new Error(messageErreurSupabase(error))
}

export async function updateChargesSeanceClient(
  series: SaisieChargeSeance[],
  dateSeance: string
): Promise<void> {
  const user = await userConnecte()
  await updateChargesSeance(supabase, user.id, series, dateSeance)
}

export * from '@/lib/sport/workouts-lecture-client'
export * from '@/lib/sport/workouts-modifier-client'
