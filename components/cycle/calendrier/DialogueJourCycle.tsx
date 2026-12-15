'use client'

import { format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { BoutonDebutRegles } from '@/components/cycle/BoutonDebutRegles'
import { DailyLogForm } from '@/components/cycle/DailyLogForm'
import type { DailyLog, Phase, PredictionPhase } from '@/types'

interface DialogueJourCycleProps {
  date: string
  phase: Phase
  jourDuCycle: number
  prediction: PredictionPhase | null
  log: DailyLog | null
  onFermer: () => void
}

/** Calendrier : fenêtre d'un jour (journal + « début des règles ce jour »). */
export function DialogueJourCycle({ date, phase, jourDuCycle, prediction, log, onFermer }: DialogueJourCycleProps) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onFermer()
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="capitalize">{format(parseISO(date), 'EEEE d MMMM', { locale: fr })}</DialogTitle>
          {prediction?.estPrediction ? (
            <p className="text-xs text-muted-foreground">Phase estimée (prédiction, fiabilité {prediction.fiabilite}).</p>
          ) : null}
        </DialogHeader>

        <DailyLogForm date={date} phase={phase} jourDuCycle={jourDuCycle} logInitial={log} onSaved={onFermer} />

        <div className="flex flex-wrap items-center gap-2 border-t border-neutral-200 pt-4 text-sm dark:border-neutral-800">
          <span className="text-muted-foreground">Début des règles ce jour ?</span>
          <BoutonDebutRegles dateInitiale={date} />
        </div>
      </DialogContent>
    </Dialog>
  )
}
