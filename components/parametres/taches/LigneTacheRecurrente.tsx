'use client'

import { Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { LIBELLE_FREQUENCE } from '@/lib/data/taches-recurrentes'
import type { RecurringTodo } from '@/types'

interface LigneTacheRecurrenteProps {
  tache: RecurringTodo
  onBasculer: (actif: boolean) => void
  onSupprimer: () => void
}

/** Paramètres : une tâche récurrente (fréquence, activer / désactiver, supprimer). */
export function LigneTacheRecurrente({ tache, onBasculer, onSupprimer }: LigneTacheRecurrenteProps) {
  return (
    <li className="flex items-center gap-3 py-3 first:pt-0">
      <div className="min-w-0 flex-1">
        <p
          className={`truncate text-sm font-medium ${
            tache.active
              ? 'text-neutral-900 dark:text-neutral-50'
              : 'text-neutral-400 line-through dark:text-neutral-500'
          }`}
        >
          {tache.text}
        </p>
        <Badge variant="outline" className="mt-1 text-[10px] font-normal">
          {LIBELLE_FREQUENCE[tache.frequency]}
        </Badge>
      </div>
      <Switch
        checked={tache.active}
        onCheckedChange={onBasculer}
        aria-label={tache.active ? 'Désactiver la tâche' : 'Activer la tâche'}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="shrink-0 text-muted-foreground hover:text-destructive"
        onClick={onSupprimer}
        aria-label="Supprimer la tâche"
      >
        <Trash2 className="size-4" />
      </Button>
    </li>
  )
}
