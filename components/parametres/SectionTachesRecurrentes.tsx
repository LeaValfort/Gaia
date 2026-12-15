'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  createRecurringTodo,
  deleteRecurringTodo,
  updateRecurringTodo,
} from '@/lib/db/recurring-todos'
import type { FrequenceRecurrence, RecurringTodo } from '@/types'
import { LigneTacheRecurrente } from '@/components/parametres/taches/LigneTacheRecurrente'
import { FormulaireTacheRecurrente } from '@/components/parametres/taches/FormulaireTacheRecurrente'

interface SectionTachesRecurrentesProps {
  userId: string
  todosInitiales: RecurringTodo[]
}

export function SectionTachesRecurrentes({ userId, todosInitiales }: SectionTachesRecurrentesProps) {
  const router = useRouter()
  const [taches, setTaches] = useState<RecurringTodo[]>(todosInitiales)
  const [formulaireOuvert, setFormulaireOuvert] = useState(false)
  const [texte, setTexte] = useState('')
  const [frequence, setFrequence] = useState<FrequenceRecurrence>('daily')
  const [joursSemaine, setJoursSemaine] = useState<number[]>([])
  const [jourMois, setJourMois] = useState('1')
  const [chargement, setChargement] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    setTaches(todosInitiales)
  }, [todosInitiales])

  function reinitialiserFormulaire() {
    setTexte('')
    setFrequence('daily')
    setJoursSemaine([])
    setJourMois('1')
    setFormulaireOuvert(false)
    setErreur(null)
  }

  function basculerJour(iso: number) {
    setJoursSemaine((prev) =>
      prev.includes(iso) ? prev.filter((j) => j !== iso) : [...prev, iso].sort((a, b) => a - b)
    )
  }

  async function enregistrer() {
    const libelle = texte.trim()
    if (!libelle) {
      toast.error('Indique un nom pour la tâche.')
      return
    }
    if (frequence === 'weekly' && joursSemaine.length === 0) {
      toast.error('Choisis au moins un jour de la semaine.')
      return
    }
    const mois = parseInt(jourMois, 10)
    if (frequence === 'monthly' && (Number.isNaN(mois) || mois < 1 || mois > 31)) {
      toast.error('Le jour du mois doit être entre 1 et 31.')
      return
    }

    setChargement(true)
    setErreur(null)
    try {
      const cree = await createRecurringTodo(userId, {
        text: libelle,
        frequency: frequence,
        week_days: frequence === 'weekly' ? joursSemaine : null,
        month_day: frequence === 'monthly' ? mois : null,
        active: true,
      })
      setTaches((prev) => [...prev, cree])
      reinitialiserFormulaire()
      toast.success('Tâche récurrente ajoutée')
      router.refresh()
    } catch {
      setErreur('Impossible d’ajouter la tâche.')
      toast.error('Impossible d’ajouter la tâche.')
    } finally {
      setChargement(false)
    }
  }

  async function basculerActif(tache: RecurringTodo, actif: boolean) {
    const prev = taches
    setTaches((liste) => liste.map((t) => (t.id === tache.id ? { ...t, active: actif } : t)))
    try {
      await updateRecurringTodo(tache.id, { active: actif })
      router.refresh()
    } catch {
      setTaches(prev)
      toast.error('Impossible de modifier la tâche.')
    }
  }

  async function supprimer(id: string) {
    const prev = taches
    setTaches((liste) => liste.filter((t) => t.id !== id))
    try {
      const res = await deleteRecurringTodo(id)
      if (!res.ok) throw new Error(res.message)
      toast.success('Tâche supprimée')
      router.refresh()
    } catch {
      setTaches(prev)
      toast.error('Impossible de supprimer la tâche.')
    }
  }

  return (
    <div className="space-y-4">
      {erreur ? (
        <p role="alert" className="text-sm text-destructive">
          {erreur}
        </p>
      ) : null}

      {taches.length > 0 ? (
        <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
          {taches.map((tache) => (
            <LigneTacheRecurrente key={tache.id} tache={tache} onBasculer={(actif) => void basculerActif(tache, actif)} onSupprimer={() => void supprimer(tache.id)} />
          ))}
        </ul>
      ) : null}

      {!formulaireOuvert ? (
        <Button type="button" variant="outline" size="sm" onClick={() => setFormulaireOuvert(true)}>
          Ajouter une tâche
        </Button>
      ) : (
        <FormulaireTacheRecurrente
          texte={texte}
          setTexte={setTexte}
          frequence={frequence}
          setFrequence={setFrequence}
          joursSemaine={joursSemaine}
          basculerJour={basculerJour}
          jourMois={jourMois}
          setJourMois={setJourMois}
          chargement={chargement}
          onEnregistrer={() => void enregistrer()}
          onAnnuler={reinitialiserFormulaire}
        />
      )}
    </div>
  )
}
