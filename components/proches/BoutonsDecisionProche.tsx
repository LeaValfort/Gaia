'use client'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface BoutonsDecisionProcheProps {
  enCours: null | 'accept' | 'refuse'
  onDecider: (decision: 'accept' | 'refuse') => void
  className?: string
}

/** Demande d'accès reçue : Accepter / Refuser. */
export function BoutonsDecisionProche({ enCours, onDecider, className }: BoutonsDecisionProcheProps) {
  return (
    <div className={cn('grid grid-cols-2 gap-2', className)}>
      <Button
        type="button"
        size="sm"
        className="bg-emerald-600 text-white hover:bg-emerald-700"
        disabled={enCours !== null}
        onClick={() => onDecider('accept')}
      >
        {enCours === 'accept' ? 'Validation…' : 'Accepter'}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950/40"
        disabled={enCours !== null}
        onClick={() => onDecider('refuse')}
      >
        {enCours === 'refuse' ? 'Refus…' : 'Refuser'}
      </Button>
    </div>
  )
}
