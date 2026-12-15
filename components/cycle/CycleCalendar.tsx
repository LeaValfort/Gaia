'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  format,
  isAfter,
  isBefore,
  isSameMonth,
  parseISO,
  startOfDay,
} from 'date-fns'
import { fr } from 'date-fns/locale'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CelluleJourCalendrier } from '@/components/cycle/calendrier/CelluleJourCalendrier'
import { DialogueJourCycle } from '@/components/cycle/calendrier/DialogueJourCycle'
import { LegendeCalendrier } from '@/components/cycle/calendrier/LegendeCalendrier'
import { genererJoursCalendrier, getInfosJour } from '@/lib/cycle'
import {
  PHASES_CALENDRIER_CELL,
} from '@/lib/data/phases-design'
import type { Cycle, DailyLog, Phase, PredictionPhase } from '@/types'

const JOURS_SEMAINE = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

export interface CycleCalendarProps {
  annee: number
  mois: number
  phase: Phase
  jourDuCycle: number
  /** Dernier cycle en base (référence métier ; styles dérivés de l’ancre + prédictions). */
  dernierCycle: Cycle | null
  logsParDate: Record<string, DailyLog>
  anchorISO: string
  cycleLength: number
  predictionsParDate: Record<string, PredictionPhase>
  debutRetardISO: string | null
  retardJours: number | null
  onJourClick?: (date: string) => void
  onMoisChange?: (delta: number) => void
  /** Ouvre directement le formulaire de ce jour au chargement (ex. lien "Questionnaire" depuis l'accueil). */
  ouvrirJourInitial?: string
}

function jourDansPeriodeRetardAffichee(
  dateStr: string,
  debutRetardISO: string | null,
  retardJours: number | null
): boolean {
  if (retardJours == null || debutRetardISO == null) return false
  const d = startOfDay(parseISO(dateStr))
  const debut = startOfDay(parseISO(debutRetardISO))
  const fin = startOfDay(new Date())
  return !isBefore(d, debut) && !isAfter(d, fin)
}

export function CycleCalendar({
  annee,
  mois,
  phase,
  jourDuCycle,
  dernierCycle: _dernierCycle,
  logsParDate,
  anchorISO,
  cycleLength,
  predictionsParDate,
  debutRetardISO,
  retardJours,
  onJourClick,
  onMoisChange,
  ouvrirJourInitial,
}: CycleCalendarProps) {
  void _dernierCycle
  const router = useRouter()
  const [jourSelectionne, setJourSelectionne] = useState<string | null>(
    () => ouvrirJourInitial ?? null
  )

  const dateRef = new Date(annee, mois)
  const semaines = genererJoursCalendrier(annee, mois)
  const lastStartDate = parseISO(anchorISO)

  function naviguerMois(delta: number) {
    setJourSelectionne(null)
    if (onMoisChange) {
      onMoisChange(delta)
      return
    }
    const d = new Date(annee, mois + delta)
    router.push(`/cycle?mois=${format(d, 'yyyy-MM')}`)
  }

  function clicJour(dateStr: string) {
    setJourSelectionne(dateStr)
    onJourClick?.(dateStr)
  }

  const predSel = jourSelectionne ? predictionsParDate[jourSelectionne] : null
  const infosJourSel = jourSelectionne
    ? predSel
      ? { phase: predSel.phase, jourDuCycle: predSel.jourDuCycle }
      : getInfosJour(parseISO(jourSelectionne), lastStartDate, cycleLength)
    : null

  const designPhase = PHASES_CALENDRIER_CELL[phase]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="icon" onClick={() => naviguerMois(-1)} aria-label="Mois précédent">
          <ChevronLeft size={18} />
        </Button>
        <div className="text-center min-w-0">
          <h2 className="font-semibold text-neutral-900 dark:text-neutral-50 capitalize truncate">
            {format(dateRef, 'MMMM yyyy', { locale: fr })}
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            Aujourd’hui · jour {jourDuCycle}
            <span
              className="ml-1.5 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold border"
              style={{
                backgroundColor: designPhase.bg,
                borderColor: designPhase.border,
                color: designPhase.texte,
              }}
            >
              {phase}
            </span>
          </p>
        </div>
        <Button variant="ghost" size="icon" onClick={() => naviguerMois(1)} aria-label="Mois suivant">
          <ChevronRight size={18} />
        </Button>
      </div>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900">
        <div className="grid grid-cols-7 border-b border-neutral-200 dark:border-neutral-800">
          {JOURS_SEMAINE.map((j) => (
            <div key={j} className="text-center text-xs font-medium text-neutral-400 py-2.5 md:py-3">
              {j}
            </div>
          ))}
        </div>

        {semaines.map((semaine, si) => (
          <div key={si} className="grid grid-cols-7">
            {semaine.map((jour) => {
              const dateStr = format(jour, 'yyyy-MM-dd')
              const dansMois = isSameMonth(jour, dateRef)
              return (
                <CelluleJourCalendrier
                  key={dateStr}
                  jour={jour}
                  dansMois={dansMois}
                  selectionne={jourSelectionne === dateStr}
                  log={logsParDate[dateStr]}
                  prediction={predictionsParDate[dateStr]}
                  retardVisuel={jourDansPeriodeRetardAffichee(dateStr, debutRetardISO, retardJours)}
                  phaseJour={predictionsParDate[dateStr]?.phase ?? getInfosJour(jour, lastStartDate, cycleLength).phase}
                  onClick={() => clicJour(dateStr)}
                />
              )
            })}
          </div>
        ))}
      </div>

      <LegendeCalendrier />

      {jourSelectionne && infosJourSel ? (
        <DialogueJourCycle
          date={jourSelectionne}
          phase={infosJourSel.phase}
          jourDuCycle={infosJourSel.jourDuCycle}
          prediction={predSel}
          log={logsParDate[jourSelectionne] ?? null}
          onFermer={() => setJourSelectionne(null)}
        />
      ) : null}
    </div>
  )
}
