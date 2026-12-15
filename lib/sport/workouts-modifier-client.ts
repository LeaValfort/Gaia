/** Modification d'une séance déjà enregistrée, depuis le navigateur. */
import { supabase } from '@/lib/supabase'
import { messageErreurSupabase, userConnecte, type ExerciceData } from '@/lib/sport/workouts-client'
import type { Lieu } from '@/types'

export async function modifierSeanceMuscuClient(
  id: string,
  params: {
    location: Lieu
    feeling: number | null
    notes: string | null
    exercices: ExerciceData[]
  }
): Promise<void> {
  await userConnecte()

  const { error: errW } = await supabase
    .from('workouts')
    .update({
      location: params.location,
      feeling: params.feeling,
      notes: params.notes,
    })
    .eq('id', id)
  if (errW) throw new Error(messageErreurSupabase(errW))

  const { error: errDel } = await supabase.from('workout_sets').delete().eq('workout_id', id)
  if (errDel) throw new Error(messageErreurSupabase(errDel))

  const sets = params.exercices
    .filter((e) => e.nom.trim())
    .map((e) => ({
      workout_id: id,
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

export async function modifierSeanceNatationClient(
  id: string,
  params: {
    feeling: number | null
    notes: string | null
    level: number
    totalDistance: number
    crawlM: number
    breaststrokeM: number
    blockStructure: string
  }
): Promise<void> {
  await userConnecte()

  const { error: errW } = await supabase
    .from('workouts')
    .update({ feeling: params.feeling, notes: params.notes })
    .eq('id', id)
  if (errW) throw new Error(messageErreurSupabase(errW))

  const { error } = await supabase
    .from('swim_logs')
    .update({
      level: params.level,
      total_distance_m: params.totalDistance,
      crawl_m: params.crawlM,
      breaststroke_m: params.breaststrokeM,
      block_structure: params.blockStructure,
    })
    .eq('workout_id', id)
  if (error) throw new Error(messageErreurSupabase(error))
}

export async function modifierSeanceYogaClient(
  id: string,
  params: {
    type: string
    dureeMin: number
    feeling: number | null
    notes: string | null
  }
): Promise<void> {
  await userConnecte()

  const { error } = await supabase
    .from('workouts')
    .update({
      duration_min: params.dureeMin,
      notes: `[${params.type}] ${params.notes ?? ''}`.trim(),
      feeling: params.feeling,
    })
    .eq('id', id)
  if (error) throw new Error(messageErreurSupabase(error))
}
