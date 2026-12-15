import Link from 'next/link'
import { Settings } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BoutonDebutRegles } from '@/components/cycle/BoutonDebutRegles'

/** Page Cycle sans date de début : signaler ses règles ou aller dans les Paramètres. */
export function CycleNonCommence() {
  return (
    <div className="rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 p-6 flex flex-col sm:flex-row items-center gap-4">
      <div className="flex-1">
        <p className="font-semibold text-neutral-900 dark:text-neutral-50">
          Date de cycle manquante
        </p>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
          Renseigne la date de début de ton dernier cycle dans les Paramètres, ou signale le
          début de tes règles ci-dessous pour démarrer l’historique.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row gap-2 shrink-0">
        <BoutonDebutRegles />
        <Link href="/parametres">
          <Button variant="outline" className="flex items-center gap-2 w-full sm:w-auto">
            <Settings size={15} />
            Paramètres
          </Button>
        </Link>
      </div>
    </div>
  )
}
