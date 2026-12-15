'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { JOURS_SEMAINE } from '@/lib/data/taches-recurrentes'
import type { FrequenceRecurrence } from '@/types'

interface FormulaireTacheRecurrenteProps {
  texte: string
  setTexte: (v: string) => void
  frequence: FrequenceRecurrence
  setFrequence: (v: FrequenceRecurrence) => void
  joursSemaine: number[]
  basculerJour: (iso: number) => void
  jourMois: string
  setJourMois: (v: string) => void
  chargement: boolean
  onEnregistrer: () => void
  onAnnuler: () => void
}

/** Paramètres : formulaire d'ajout d'une tâche récurrente (nom, fréquence, jours). */
export function FormulaireTacheRecurrente({ texte, setTexte, frequence, setFrequence, joursSemaine, basculerJour, jourMois, setJourMois, chargement, onEnregistrer, onAnnuler }: FormulaireTacheRecurrenteProps) {
  return (
    <div className="space-y-4 border-t border-neutral-200 pt-4 dark:border-neutral-800">
      <div className="space-y-2">
        <Label htmlFor="recurring-text">Nom de la tâche</Label>
        <Input
          id="recurring-text"
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          placeholder="Ex. Prendre mes compléments"
          className="dark:bg-neutral-950"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="recurring-freq">Fréquence</Label>
        <Select value={frequence} onValueChange={(v) => setFrequence(v as FrequenceRecurrence)}>
          <SelectTrigger id="recurring-freq" className="dark:bg-neutral-950">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="daily">Quotidien</SelectItem>
            <SelectItem value="weekly">Hebdomadaire</SelectItem>
            <SelectItem value="monthly">Mensuel</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {frequence === 'weekly' ? (
        <div className="space-y-2">
          <Label>Jours de la semaine</Label>
          <div className="flex flex-wrap gap-1.5">
            {JOURS_SEMAINE.map(({ iso, label }) => (
              <Button
                key={iso}
                type="button"
                size="sm"
                variant={joursSemaine.includes(iso) ? 'default' : 'outline'}
                className="min-w-11 px-2"
                onClick={() => basculerJour(iso)}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>
      ) : null}

      {frequence === 'monthly' ? (
        <div className="space-y-2">
          <Label htmlFor="recurring-month-day">Jour du mois (1–31)</Label>
          <Input
            id="recurring-month-day"
            type="number"
            min={1}
            max={31}
            value={jourMois}
            onChange={(e) => setJourMois(e.target.value)}
            className="w-24 dark:bg-neutral-950"
          />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={chargement}
          onClick={onEnregistrer}
        >
          Enregistrer
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={chargement} onClick={onAnnuler}>
          Annuler
        </Button>
      </div>
    </div>
  )
}
