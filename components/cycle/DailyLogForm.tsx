'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DailyLogSectionEtendue } from '@/components/cycle/DailyLogSectionEtendue'
import {
  EXTENDED_LOG_INITIAL,
  extendedFromDailyLog,
  logAContenuEnrichi,
} from '@/lib/data/journalOptions'
import { upsertDailyLog } from '@/lib/db/dailyLog'
import { SelecteurSaignement } from '@/components/cycle/SelecteurSaignement'
import { cn } from '@/lib/utils'
import type { DailyLog, ExtendedLogData, Phase } from '@/types'
import { EnergieDouleur } from '@/components/cycle/journal/EnergieDouleur'
import { HumeurRapport } from '@/components/cycle/journal/HumeurRapport'

interface DailyLogFormProps {
  date: string
  phase: Phase
  jourDuCycle: number
  logInitial: DailyLog | null
  afficherDetailsEtendus?: boolean
  onSaved?: () => void
}

export function DailyLogForm({
  date,
  phase,
  jourDuCycle,
  logInitial,
  afficherDetailsEtendus = true,
  onSaved,
}: DailyLogFormProps) {
  const router = useRouter()
  const [energie, setEnergie] = useState<number>(logInitial?.energy ?? 0)
  const [douleur, setDouleur] = useState<number>(logInitial?.pain ?? 0)
  const [humeur, setHumeur] = useState<string>(logInitial?.mood ?? '')
  const [rapport, setRapport] = useState<boolean>(logInitial?.rapport ?? false)
  const [extended, setExtended] = useState<ExtendedLogData>(
    logInitial ? extendedFromDailyLog(logInitial) : EXTENDED_LOG_INITIAL
  )
  const [detailsOuvert, setDetailsOuvert] = useState(() => logAContenuEnrichi(logInitial))
  const [chargement, setChargement] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    setEnergie(logInitial?.energy ?? 0)
    setDouleur(logInitial?.pain ?? 0)
    setHumeur(logInitial?.mood ?? '')
    setRapport(logInitial?.rapport ?? false)
    setExtended(logInitial ? extendedFromDailyLog(logInitial) : EXTENDED_LOG_INITIAL)
    setDetailsOuvert(logAContenuEnrichi(logInitial))
    setErreur(null)
  }, [date, logInitial])

  async function sauvegarder() {
    setChargement(true)
    setErreur(null)
    try {
      const heuresSommeil = extended.sleep_hours.trim()
      const sleepHoursParsed = heuresSommeil ? parseFloat(heuresSommeil) : null

      const res = await upsertDailyLog({
        date,
        phase,
        cycle_day: jourDuCycle,
        energy: energie || null,
        pain: douleur,
        mood: humeur.trim() || null,
        notes: null,
        rapport,
        emotions: extended.emotions.length ? extended.emotions : null,
        symptoms: extended.symptoms.length ? extended.symptoms : null,
        libido: extended.libido,
        sleep_quality: extended.sleep_quality,
        sleep_hours:
          sleepHoursParsed != null && Number.isFinite(sleepHoursParsed) ? sleepHoursParsed : null,
        stress_level: extended.stress_level,
        appetite: extended.appetite.length ? extended.appetite : null,
        flow_intensity: extended.flow_intensity,
        free_note: extended.free_note.trim() || null,
      })
      if (!res.ok) {
        setErreur(`Impossible de sauvegarder le journal : ${res.message ?? 'erreur inconnue'}`)
        return
      }
      router.refresh()
      onSaved?.()
    } catch {
      // Souvent une ancienne version de l'app gardée en cache après une mise à jour.
      setErreur('Impossible de sauvegarder le journal. Ferme et rouvre Gaia (nouvelle version), puis réessaie.')
    } finally {
      setChargement(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <EnergieDouleur energie={energie} setEnergie={setEnergie} douleur={douleur} setDouleur={setDouleur} />

      {/* Toujours visible (plus caché dans le questionnaire) : spotting / flux du jour. */}
      <SelecteurSaignement
        phase={phase}
        valeur={extended.flow_intensity}
        onChange={(v) => setExtended((prev) => ({ ...prev, flow_intensity: v }))}
      />

      <HumeurRapport humeur={humeur} setHumeur={setHumeur} rapport={rapport} onBasculerRapport={() => setRapport((v) => !v)} />

      {afficherDetailsEtendus ? (
        <Collapsible open={detailsOuvert} onOpenChange={setDetailsOuvert}>
          <CollapsibleTrigger
            className={cn(
              'flex w-full items-center justify-between gap-2 rounded-xl border border-neutral-200 px-3 py-2.5 text-sm font-medium',
              'text-neutral-800 dark:border-neutral-700 dark:text-neutral-200',
              'hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors'
            )}
          >
            <span>Questionnaire du cycle</span>
            <ChevronDown
              className={cn(
                'size-4 shrink-0 text-neutral-500 transition-transform',
                detailsOuvert && 'rotate-180'
              )}
              aria-hidden
            />
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-4">
            <DailyLogSectionEtendue data={extended} onChange={setExtended} phase={phase} />
          </CollapsibleContent>
        </Collapsible>
      ) : (
        <div className="space-y-1.5">
          <Label htmlFor="note-rapide">Note libre</Label>
          <Textarea
            id="note-rapide"
            value={extended.free_note}
            onChange={(e) => setExtended((prev) => ({ ...prev, free_note: e.target.value }))}
            placeholder="Observations du jour…"
            className="resize-none text-sm dark:bg-neutral-950"
            rows={3}
          />
        </div>
      )}

      {erreur ? (
        <p role="alert" className="text-sm text-destructive">
          {erreur}
        </p>
      ) : null}

      <Button
        type="button"
        onClick={() => void sauvegarder()}
        disabled={chargement}
        className="w-full bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-600 dark:hover:bg-amber-700"
      >
        {chargement ? 'Sauvegarde…' : 'Sauvegarder'}
      </Button>
    </div>
  )
}
