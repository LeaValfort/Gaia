'use client'

import type { Ref } from 'react'
import { OngletAutreSport } from '@/components/sport/OngletAutreSport'
import { OngletMuscu } from '@/components/sport/OngletMuscu'
import { OngletNatation } from '@/components/sport/OngletNatation'
import { OngletYoga } from '@/components/sport/OngletYoga'
import { SelecteurDateSeance } from '@/components/sport/SelecteurDateSeance'
import type { FormSport } from '@/lib/sport/page-sport-client'
import type { ActivityLog, Phase, PourcentagesGaia, WorkoutMuscuComplet, WorkoutNatationComplet, WorkoutYogaComplet } from '@/types'

interface PanneauSeanceDuJourProps {
  panneauRef: Ref<HTMLDivElement>
  form: FormSport
  userId: string
  date: string
  dateMax: string
  onChangerDate: (date: string) => void
  onRetour: () => void
  phase: Phase | null
  pourcentages: PourcentagesGaia
  chargement: boolean
  seancesJour: { muscu: WorkoutMuscuComplet | null; natation: WorkoutNatationComplet | null; yoga: WorkoutYogaComplet | null }
  activiteEditee: ActivityLog | null
  onEnregistre: () => void
}

/** Page Sport : formulaire de la séance ouverte (muscu, natation, yoga ou autre sport). */
export function PanneauSeanceDuJour({
  panneauRef, form, userId, date, dateMax, onChangerDate, onRetour, phase, pourcentages, chargement, seancesJour, activiteEditee, onEnregistre,
}: PanneauSeanceDuJourProps) {
  const commun = { phase, userId, date, onEnregistre, pourcentages }
  const seanceActive = form === 'muscu' ? seancesJour.muscu : form === 'natation' ? seancesJour.natation : form === 'yoga' ? seancesJour.yoga : null

  return (
    <div ref={panneauRef} className="flex scroll-mt-20 flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900/80">
      <button
        type="button"
        onClick={onRetour}
        className="self-start text-sm text-muted-foreground transition-colors hover:text-neutral-900 dark:hover:text-neutral-200"
      >
        ← Retour aux séances
      </button>
      <SelecteurDateSeance date={date} max={dateMax} onChange={onChangerDate} />
      {seanceActive ? (
        <p className="text-xs font-medium text-amber-800 dark:text-amber-200 rounded-lg bg-amber-50 dark:bg-amber-950/40 px-3 py-2">
          Une séance existe déjà ce jour — tu peux la modifier ci-dessous.
        </p>
      ) : null}
      {chargement ? <p className="text-sm text-muted-foreground">Chargement de la séance…</p> : null}
      {form === 'muscu' && !chargement ? <OngletMuscu {...commun} seanceExistante={seancesJour.muscu} /> : null}
      {form === 'natation' && !chargement ? <OngletNatation {...commun} seanceExistante={seancesJour.natation} /> : null}
      {form === 'yoga' && !chargement ? <OngletYoga {...commun} seanceExistante={seancesJour.yoga} /> : null}
      {form === 'autre' && !chargement ? (
        <OngletAutreSport key={activiteEditee?.id ?? 'nouvelle'} {...commun} activiteExistante={activiteEditee} />
      ) : null}
    </div>
  )
}
