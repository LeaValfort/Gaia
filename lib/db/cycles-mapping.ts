/** Conversions et petites règles pour la table `cycles` (logique pure, utilisable côté serveur). */
import { DEFAULT_CYCLE_LENGTH } from '@/types'
import type { Cycle, CycleStats, UserPreferences } from '@/types'

export function mapCycle(row: Record<string, unknown>): Cycle {
  return {
    id: row.id as string,
    user_id: row.user_id as string,
    start_date: row.start_date as string,
    end_date: (row.end_date as string | null | undefined) ?? null,
    cycle_length: (row.cycle_length as number) ?? DEFAULT_CYCLE_LENGTH,
    period_length:
      row.period_length === undefined || row.period_length === null
        ? null
        : (row.period_length as number),
    notes: (row.notes as string | null) ?? null,
    created_at: row.created_at as string,
  }
}

export function normaliseDateDebutISO(dateDebutISO: string): string {
  const t = dateDebutISO.trim()
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(t)
  return m ? m[1] : t.slice(0, 10)
}

export function cycleLengthInsertSafe(
  stats: CycleStats | null,
  prefs: UserPreferences | null
): number {
  const raw = Number(stats?.cycle_length_moyen ?? prefs?.cycle_length ?? DEFAULT_CYCLE_LENGTH)
  const n = Math.round(raw)
  if (!Number.isFinite(n) || n < 10 || n > 60) return DEFAULT_CYCLE_LENGTH
  return n
}

export function messageErreurCycle(err: { code?: string; message?: string }): string {
  if (err.code === '23505') {
    return 'Une entrée existe déjà pour cette date. Rafraîchis la page ou choisis une autre date.'
  }
  if (err.code === '42501' || (err.message && /row-level security|RLS/i.test(err.message))) {
    return 'Écriture refusée par la base (droits). Déconnecte-toi puis reconnecte-toi. Si le problème continue, exécute la migration SQL « cycles RLS » du dossier supabase du projet.'
  }
  if (err.code === '42703') {
    return 'La base « cycles » n’a pas toutes les colonnes attendues (souvent end_date / period_length). Dans Supabase → SQL Editor, exécute le fichier supabase/migrations/20260416130000_cycles_columns_manquantes.sql puis réessaie.'
  }
  const code = err.code ? ` [${err.code}]` : ''
  return `Enregistrement impossible.${code}`
}

export function mapStats(row: Record<string, unknown>): CycleStats {
  return {
    user_id: row.user_id as string,
    cycle_length_moyen: (row.cycle_length_moyen as number | null) ?? null,
    period_length_moyen: (row.period_length_moyen as number | null) ?? null,
    phase_menstruation_j: (row.phase_menstruation_j as number | null) ?? null,
    phase_folliculaire_j: (row.phase_folliculaire_j as number | null) ?? null,
    phase_ovulation_j: (row.phase_ovulation_j as number | null) ?? null,
    phase_luteale_j: (row.phase_luteale_j as number | null) ?? null,
    nb_cycles_utilise: (row.nb_cycles_utilise as number) ?? 0,
    fiabilite: (row.fiabilite as CycleStats['fiabilite']) ?? 'faible',
    derniere_maj: (row.derniere_maj as string) ?? new Date().toISOString(),
  }
}
