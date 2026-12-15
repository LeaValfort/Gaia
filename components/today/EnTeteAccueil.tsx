import Link from 'next/link'
import { Heart } from 'lucide-react'
import type { Phase } from '@/types'

interface EnTeteAccueilProps {
  prenom: string
  dateAffichee: string
  phase: Phase | null
  jourDuCycle: number | null
}

/** Accueil : bonjour, date du jour, liens Proches et Progression, badge de phase. */
export function EnTeteAccueil({ prenom, dateAffichee, phase, jourDuCycle }: EnTeteAccueilProps) {
  return (
    <header className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            Bonjour {prenom}
          </h1>
          <Link
            href="/proches"
            title="Proches"
            aria-label="Proches"
            className="shrink-0 text-neutral-500 transition-colors hover:text-amber-600 dark:text-neutral-400 dark:hover:text-amber-500"
          >
            <Heart className="size-5" strokeWidth={2} aria-hidden />
          </Link>
        </div>
        <p className="mt-0.5 text-sm capitalize text-neutral-500 dark:text-neutral-400">
          {dateAffichee}
        </p>
        <Link
          href="/progression"
          className="mt-1.5 inline-block text-sm text-muted-foreground transition-colors hover:text-primary dark:text-neutral-400 dark:hover:text-amber-500"
        >
          Voir ma progression →
        </Link>
      </div>
      {phase && jourDuCycle != null ? (
        <span className="shrink-0 inline-flex rounded-full bg-amber-600 px-2.5 py-1 text-xs font-medium text-white">
          {phase} · J{jourDuCycle}
        </span>
      ) : null}
    </header>
  )
}
