'use client'

import { Button } from '@/components/ui/button'

/** Page Sport : squelette pendant le chargement, ou message d'erreur avec « Réessayer ». */
export function EtatChargementSport({ erreur }: { erreur: string | null }) {
  if (erreur) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12 text-center sm:px-6">
        <p className="text-sm text-muted-foreground">{erreur}</p>
        <Button type="button" className="mt-4" onClick={() => window.location.reload()}>
          Réessayer
        </Button>
      </div>
    )
  }
  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-6 pb-24 sm:px-6">
      <div className="h-14 animate-pulse rounded-xl bg-neutral-200 dark:bg-neutral-800" />
      <div className="h-8 animate-pulse rounded-lg bg-neutral-200 dark:bg-neutral-800" />
      <div className="h-16 animate-pulse rounded-xl bg-neutral-200 dark:bg-neutral-800" />
      <div className="h-40 animate-pulse rounded-xl bg-neutral-200 dark:bg-neutral-800" />
    </div>
  )
}
