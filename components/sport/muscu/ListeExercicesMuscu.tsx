'use client'

import { ExerciceItem } from '@/components/sport/ExerciceItem'
import type { ExerciceAdapte, Phase } from '@/types'

interface ListeExercicesMuscuProps {
  exercices: ExerciceAdapte[]
  exercicesFaits: string[]
  charges: Record<string, number>
  modeGaia: boolean
  enCours: string | undefined
  phase: Phase | null
  onToggle: (nom: string) => void
  onCharge: (nom: string, charge: number | null) => void
}

/** Muscu : liste des exercices du programme (fait / charge / exercice en cours). */
export function ListeExercicesMuscu({ exercices, exercicesFaits, charges, modeGaia, enCours, phase, onToggle, onCharge }: ListeExercicesMuscuProps) {
  return (
    <div className="flex flex-col gap-3">
      {exercices.map((e) => (
        <ExerciceItem
          key={e.nom}
          domId={`exo-${e.nom.replace(/\s/g, '-')}`}
          exercice={e}
          fait={exercicesFaits.includes(e.nom)}
          charge={charges[e.nom] ?? (modeGaia ? e.chargeProposee : null)}
          onToggle={() => onToggle(e.nom)}
          onChargeChange={(c) => onCharge(e.nom, c)}
          enCours={e.nom === enCours}
          phase={phase}
        />
      ))}
    </div>
  )
}
