import { Badge } from '@/components/ui/badge'
import { LIBELLE_INTENSITE, type RecapSeancePlanning } from '@/lib/macros-planning-recap'

/** Résultat du calculateur pour un type de séance du planning. */
export function CardRecapSeance({ item }: { item: RecapSeancePlanning }) {
  const { macros, profilEffort, titre, emoji } = item
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-950">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
          <span aria-hidden>{emoji}</span> {titre}
        </p>
        <Badge
          variant="outline"
          className="border-amber-600/40 text-[10px] text-amber-800 dark:text-amber-200"
        >
          {LIBELLE_INTENSITE[profilEffort.intensite]}
        </Badge>
      </div>
      <dl className="space-y-1.5 text-sm">
        <div className="flex justify-between gap-2">
          <dt className="text-neutral-500 dark:text-neutral-400">Kcal</dt>
          <dd className="font-semibold tabular-nums text-neutral-900 dark:text-neutral-50">
            {macros.kcal}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-neutral-500 dark:text-neutral-400">Protéines</dt>
          <dd className="font-medium tabular-nums">{macros.proteines} g</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-neutral-500 dark:text-neutral-400">Glucides</dt>
          <dd className="font-medium tabular-nums">{macros.glucides} g</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-neutral-500 dark:text-neutral-400">Lipides</dt>
          <dd className="font-medium tabular-nums">{macros.lipides} g</dd>
        </div>
      </dl>
    </div>
  )
}
