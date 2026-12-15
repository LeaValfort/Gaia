/** Cycle menstruel : point d'entrée. Les calculs sont répartis dans cycle-base, cycle-infos, cycle-stats et cycle-previsions, réexportés ici pour ne rien changer aux imports. */
import { differenceInCalendarDays, eachDayOfInterval, endOfMonth, endOfWeek, parseISO, startOfDay, startOfMonth, startOfWeek } from 'date-fns'
import { getCycleDay, getPhaseForDay } from '@/lib/cycle-base'
import { getInfosPhase, type InfosPhase } from '@/lib/cycle-infos'
import { getPhaseAvecStats } from '@/lib/cycle-stats'
import type { CycleStats, Phase, UserPreferences } from '@/types'

export * from '@/lib/cycle-base'
export * from '@/lib/cycle-infos'
export * from '@/lib/cycle-stats'
export * from '@/lib/cycle-moyennes'
export * from '@/lib/cycle-previsions'

// ------------------------------------------------------------
// Calendrier mensuel
// ------------------------------------------------------------

/**
 * Génère la grille du calendrier (semaines × jours) pour un mois donné.
 * mois : 0-indexé (0 = janvier), comme le constructeur Date standard.
 */
export function genererJoursCalendrier(annee: number, mois: number): Date[][] {
  const debutMois = startOfMonth(new Date(annee, mois))
  const finMois = endOfMonth(debutMois)
  const debutGrille = startOfWeek(debutMois, { weekStartsOn: 1 }) // Semaine commence lundi
  const finGrille = endOfWeek(finMois, { weekStartsOn: 1 })

  const tousJours = eachDayOfInterval({ start: debutGrille, end: finGrille })

  // Découpe en lignes de 7 jours
  const semaines: Date[][] = []
  for (let i = 0; i < tousJours.length; i += 7) {
    semaines.push(tousJours.slice(i, i + 7))
  }
  return semaines
}

/**
 * Retourne la phase et le jour du cycle pour une date donnée.
 */
export function getInfosJour(
  date: Date,
  lastStartDate: Date,
  cycleLength: number
): { phase: Phase; jourDuCycle: number } {
  const jourDuCycle = getCycleDay(lastStartDate, date, cycleLength)
  const phase = getPhaseForDay(jourDuCycle, cycleLength)
  return { phase, jourDuCycle }
}

/** Phase du jour + infos conseils (pour la page Cycle ou l’accueil). */
export function getPhaseEtConseilAujourdhui(
  prefs: Pick<UserPreferences, 'last_cycle_start' | 'cycle_length'> | null
): { jourDuCycle: number; phase: Phase; infos: InfosPhase } | null {
  if (!prefs?.last_cycle_start) return null
  const today = new Date()
  const lastStart = new Date(prefs.last_cycle_start)
  const jourDuCycle = getCycleDay(lastStart, today, prefs.cycle_length)
  const phase = getPhaseForDay(jourDuCycle, prefs.cycle_length)
  return { jourDuCycle, phase, infos: getInfosPhase(phase) }
}



/** Phase du jour avec stats + longueur effective (moyenne apprise ou préférence). */
export function getPhaseEtConseilAvecApprentissage(
  _prefs: Pick<UserPreferences, 'last_cycle_start' | 'cycle_length'> | null,
  stats: CycleStats | null,
  anchorISO: string | null,
  cycleLengthEffectif: number
): { jourDuCycle: number; phase: Phase; infos: InfosPhase; fiabilite: CycleStats['fiabilite'] } | null {
  if (!anchorISO) return null
  const today = new Date()
  const lastStart = parseISO(anchorISO)
  // Bug corrigé le 23/09 : `getCycleDay` boucle par modulo (nécessaire pour le calendrier,
  // qui doit colorer les jours passés/futurs sur plusieurs cycles). Mais utilisé tel quel
  // ici pour le jour "aujourd'hui", dès que le cycle dépasse sa longueur habituelle sans
  // qu'aucune nouvelle ligne `cycles` n'ait été enregistrée, le modulo repart à 1 : l'appli
  // affichait alors « Menstruation, jour 1 » comme si les règles avaient été confirmées,
  // alors que rien n'a été saisi. On reste bloquée en fin de phase lutéale (dernier jour du
  // cycle attendu) tant qu'aucun nouveau cycle n'est réellement enregistré par l'utilisatrice.
  const diffJours = differenceInCalendarDays(startOfDay(today), startOfDay(lastStart))
  const L = Math.max(1, Math.round(cycleLengthEffectif))
  const jourDuCycle =
    diffJours >= L ? L : getCycleDay(lastStart, today, cycleLengthEffectif)
  const phase = getPhaseAvecStats(jourDuCycle, stats, cycleLengthEffectif)
  const fiabilite = stats?.fiabilite ?? 'faible'
  return { jourDuCycle, phase, infos: getInfosPhase(phase), fiabilite }
}

export {
  PHASES_DESIGN,
  PHASE_DESIGN_ACCUEIL_NEUTRE,
  type PhaseDesign,
  designPhaseAffichage,
} from '@/lib/data/phases-design'
