'use client'

import { format, isToday } from 'date-fns'
import { Droplet, Star } from 'lucide-react'
import { CALENDRIER_RETARD, PHASES_CALENDRIER_CELL, PHASES_CALENDRIER_CELL_PREDICTION } from '@/lib/data/phases-design'
import type { DailyLog, Phase, PredictionPhase } from '@/types'

interface CelluleJourCalendrierProps {
  jour: Date
  dansMois: boolean
  selectionne: boolean
  log: DailyLog | undefined
  prediction: PredictionPhase | undefined
  retardVisuel: boolean
  phaseJour: Phase
  onClick: () => void
}

/** Une case du calendrier du cycle : couleur de phase, prédiction, retard, spotting, rapport, journal. */
export function CelluleJourCalendrier({ jour, dansMois, selectionne, log, prediction, retardVisuel, phaseJour, onClick }: CelluleJourCalendrierProps) {
  const estAujourdhui = isToday(jour)
  const aLog = Boolean(log)
  const aRapport = Boolean(log?.rapport)

  const estPrediction = Boolean(prediction?.estPrediction && !retardVisuel)
  const cellConfirmee = PHASES_CALENDRIER_CELL[phaseJour]
  const cellEstimee = PHASES_CALENDRIER_CELL_PREDICTION[phaseJour]

  let bg = 'transparent'
  let bordureInset = 'transparent'
  let color = '#9CA3AF'

  if (dansMois) {
    if (retardVisuel) {
      bg = CALENDRIER_RETARD.bg
      bordureInset = CALENDRIER_RETARD.border
      color = CALENDRIER_RETARD.texte
    } else if (estPrediction) {
      bg = cellEstimee.bg
      bordureInset = cellEstimee.border
      color = cellEstimee.texte
    } else {
      bg = cellConfirmee.bg
      bordureInset = cellConfirmee.border
      color = cellConfirmee.texte
    }
  }

  const dotColor = dansMois
    ? retardVisuel
      ? CALENDRIER_RETARD.border
      : estPrediction
        ? cellEstimee.border
        : cellConfirmee.border
    : '#D1D5DB'

  const ringPhase =
    dansMois && !estPrediction && !retardVisuel
      ? `inset 0 0 0 1.5px ${bordureInset}`
      : dansMois && estPrediction
        ? `inset 0 0 0 1px ${cellEstimee.border}`
        : dansMois && retardVisuel
          ? `inset 0 0 0 2px ${CALENDRIER_RETARD.border}`
          : undefined

  return (
    <button
      type="button"
      onClick={() => dansMois && onClick()}
      disabled={!dansMois}
      style={{
        backgroundColor: dansMois ? bg : 'transparent',
        color: dansMois ? color : '#D1D5DB',
        boxShadow: ringPhase,
        outline: estAujourdhui && dansMois ? '2.5px solid #EF4444' : undefined,
        outlineOffset: estAujourdhui && dansMois ? -2.5 : 0,
      }}
      className={`min-h-[3rem] md:min-h-[4.25rem] flex flex-col items-center justify-end pb-1.5 pt-1 transition-[filter] relative border-b border-r border-neutral-100 dark:border-neutral-800
        ${dansMois ? 'cursor-pointer hover:brightness-[0.97] dark:hover:brightness-110' : 'cursor-default opacity-60'}
        ${selectionne ? 'z-[1] ring-2 ring-inset ring-neutral-900 dark:ring-white' : ''}
        ${retardVisuel && dansMois ? 'motion-safe:animate-pulse motion-reduce:animate-none' : ''}
      `}
    >
      {aRapport && dansMois ? (
        <Star
          className="pointer-events-none absolute right-1 top-1 z-[1] size-2.5 text-amber-500 md:size-3"
          fill="currentColor"
          aria-label="Rapport signalé ce jour"
        />
      ) : null}
      {/* Spotting : saignement noté hors règles, sans démarrer de cycle */}
      {dansMois && log?.flow_intensity && (phaseJour !== 'menstruation' || log?.flow_intensity === 'Spotting') ? (
        <Droplet
          className="pointer-events-none absolute left-1 top-1 z-[1] size-2.5 text-rose-500 md:size-3"
          fill="currentColor"
          aria-label="Spotting ce jour"
        />
      ) : null}
      {estPrediction && dansMois ? (
        <span
          className="pointer-events-none absolute inset-1 rounded-md border md:inset-1.5"
          style={{
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderColor: cellEstimee.border,
          }}
          aria-hidden
        />
      ) : null}
      <span
        className={`text-sm md:text-base leading-none font-medium relative z-[1]
        ${estAujourdhui && dansMois ? 'font-bold' : ''}
      `}
      >
        {format(jour, 'd')}
      </span>
      {aLog && dansMois ? (
        <span
          className="relative z-[1] mt-1 h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: dotColor }}
          aria-label="Journal ce jour"
        />
      ) : (
        <span className="relative z-[1] mt-1 h-1.5 w-1.5 shrink-0" aria-hidden />
      )}
    </button>
  )
}
