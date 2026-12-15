import { Droplet } from 'lucide-react'
import { CALENDRIER_RETARD, PHASES_CALENDRIER_CELL, PHASES_CALENDRIER_CELL_PREDICTION } from '@/lib/data/phases-design'

/** Légende du calendrier du cycle (phases, estimé, retard, spotting). */
export function LegendeCalendrier() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
      {(['menstruation', 'folliculaire', 'ovulation', 'luteale'] as const).map((p) => {
        const c = PHASES_CALENDRIER_CELL[p]
        return (
          <div key={p} className="flex items-center gap-1.5">
            <span
              className="h-3 w-3 shrink-0 rounded-sm border"
              style={{ backgroundColor: c.bg, borderColor: c.border }}
            />
            <span className="text-neutral-600 dark:text-neutral-300 capitalize">{p}</span>
          </div>
        )
      })}
      <div className="flex items-center gap-1.5">
        <span
          className="h-3 w-3 shrink-0 rounded-sm border border-dashed"
          style={{
            backgroundColor: PHASES_CALENDRIER_CELL_PREDICTION.folliculaire.bg,
            borderColor: PHASES_CALENDRIER_CELL_PREDICTION.folliculaire.border,
          }}
        />
        <span className="text-neutral-600 dark:text-neutral-300">Estimé (à venir, cadre pointillé)</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span
          className="h-3 w-3 shrink-0 rounded-sm border motion-safe:animate-pulse"
          style={{
            backgroundColor: CALENDRIER_RETARD.bg,
            borderColor: CALENDRIER_RETARD.border,
          }}
        />
        <span className="text-neutral-600 dark:text-neutral-300">Retard</span>
      </div>
      <div className="flex items-center gap-1.5">
        <Droplet className="size-3 shrink-0 text-rose-500" fill="currentColor" aria-hidden />
        <span className="text-neutral-600 dark:text-neutral-300">Spotting</span>
      </div>
    </div>
  )
}
