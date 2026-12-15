import type { FrequenceRecurrence } from '@/types'

/** Libellés des tâches récurrentes (Paramètres). */
export const JOURS_SEMAINE: { iso: number; label: string }[] = [
  { iso: 1, label: 'Lun' },
  { iso: 2, label: 'Mar' },
  { iso: 3, label: 'Mer' },
  { iso: 4, label: 'Jeu' },
  { iso: 5, label: 'Ven' },
  { iso: 6, label: 'Sam' },
  { iso: 7, label: 'Dim' },
]

export const LIBELLE_FREQUENCE: Record<FrequenceRecurrence, string> = {
  daily: 'Quotidien',
  weekly: 'Hebdomadaire',
  monthly: 'Mensuel',
}
