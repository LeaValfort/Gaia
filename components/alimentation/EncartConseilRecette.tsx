import { Lightbulb } from 'lucide-react'

interface EncartConseilRecetteProps {
  /** Idées facultatives proposées par l'IA, à côté de la recette (jamais dedans). */
  conseil?: string | null
  /** Protéines par portion, calculées via CIQUAL (null si inconnues). */
  proteines?: number | null
  /** Protéines visées pour ce repas (null si pas d'objectif). */
  objectifProteines?: number | null
}

/** Encadré « Pour coller à ton objectif » : écart de protéines + conseils. Rien si rien d'utile. */
export function EncartConseilRecette({ conseil, proteines, objectifProteines }: EncartConseilRecetteProps) {
  // Écart signalé seulement s'il est net (moins de 80 % de l'objectif).
  const ecart = proteines != null && objectifProteines ? (proteines < objectifProteines * 0.8 ? objectifProteines - proteines : 0) : 0
  const texte = conseil?.trim()
  if (!texte && !ecart) return null

  return (
    <section className="rounded-xl border border-violet-200 bg-violet-50/70 p-3 text-sm dark:border-violet-900/50 dark:bg-violet-950/30">
      <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-violet-900 dark:text-violet-100">
        <Lightbulb className="size-4 text-violet-500" aria-hidden /> Pour coller à ton objectif
      </p>
      {ecart ? (
        <p className="text-violet-900/90 dark:text-violet-200/90">
          Cette recette apporte environ {Math.round(proteines ?? 0)} g de protéines sur les {Math.round(objectifProteines ?? 0)} g visés pour ce repas.
        </p>
      ) : null}
      {texte ? <p className="mt-1 whitespace-pre-line text-violet-900/90 dark:text-violet-200/90">{texte}</p> : null}
    </section>
  )
}
