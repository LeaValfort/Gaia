'use client'

import { useState, useEffect } from 'react'
import { Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { supabase } from '@/lib/supabase'
import { getShoppingItems, toggleShoppingItem, toggleDejaEnStock, deleteShoppingItem, deleteAllShoppingItemsForWeek } from '@/lib/db/courses'
import { grouperArticlesCourses } from '@/lib/courses-consolidation'
import { useEnseignes } from '@/hooks/useEnseignes'
import { CarteEnseigne } from './CarteEnseigne'
import { CarteDejaEnStock } from './CarteDejaEnStock'
import { FormulaireArticle } from './FormulaireArticle'
import type { ShoppingItemComplet } from '@/types'
import { toast } from 'sonner'
import type { ResultatEcriture } from '@/types'
import { useConfirmation } from '@/components/shared/useConfirmation'

interface ListeCoursesProps { userId: string; weekStart: string }

/** Identifiant spécial pour la case "Déjà en stock" dans la grille des enseignes. */
const DEJA_EN_STOCK_ID = '__deja_en_stock__'

export function ListeCourses({ userId, weekStart }: ListeCoursesProps) {
  const { demander, dialogue } = useConfirmation()
  const [articles, setArticles] = useState<ShoppingItemComplet[]>([])
  // Chargement déduit : en cours tant que la liste de cette semaine n'est pas arrivée.
  const [semaineChargee, setSemaineChargee] = useState<string | null>(null)
  const chargement = semaineChargee !== `${userId}|${weekStart}`
  const [enseigneActive, setEnseigneActive] = useState<string | null>(null)
  const [formulaireOuvert, setFormulaireOuvert] = useState(false)
  const [vidage, setVidage] = useState(false)
  const { enseignes, chargement: chargementEnseignes } = useEnseignes(userId)
  const chargementTotal = chargement || chargementEnseignes

  useEffect(() => {
    let annule = false
    getShoppingItems(supabase, userId, weekStart).then((data) => {
      if (annule) return
      setArticles(data)
      setSemaineChargee(`${userId}|${weekStart}`)
    })
    return () => {
      annule = true
    }
  }, [userId, weekStart])

  function nbRestants(enseigneId: string) {
    const subset = articles.filter(
      (a) => (a.enseigne ?? 'grande_surface') === enseigneId && !a.fait && !a.deja_en_stock
    )
    return grouperArticlesCourses(subset).length
  }

  const nbDejaEnStock = grouperArticlesCourses(articles.filter((a) => a.deja_en_stock)).length

  /** Écritures optimistes : en cas d'échec, la liste revient à l'état d'avant. */
  async function appliquer(maj: (liste: typeof articles) => typeof articles, ecritures: Promise<ResultatEcriture>[]) {
    const avant = articles
    setArticles(maj)
    const resultats = await Promise.all(ecritures)
    if (resultats.some((r) => !r.ok)) {
      setArticles(avant)
      toast.error('Liste de courses non enregistrée, réessaie.')
    }
  }

  async function handleToggleMany(ids: string[], nouvelEtatFait: boolean) {
    await appliquer(
      (prev) => prev.map((a) => (ids.includes(a.id) ? { ...a, fait: nouvelEtatFait } : a)),
      ids.map((id) => toggleShoppingItem(supabase, id, nouvelEtatFait))
    )
  }

  async function handleToggleDejaEnStockMany(ids: string[], nouvelEtat: boolean) {
    await appliquer(
      (prev) => prev.map((a) => (ids.includes(a.id) ? { ...a, deja_en_stock: nouvelEtat } : a)),
      ids.map((id) => toggleDejaEnStock(supabase, id, nouvelEtat))
    )
  }

  async function handleDeleteMany(ids: string[]) {
    await appliquer((prev) => prev.filter((a) => !ids.includes(a.id)), ids.map((id) => deleteShoppingItem(supabase, id)))
  }

  async function handleToutCocher(enseigneId: string) {
    const ids = articles
      .filter((a) => (a.enseigne ?? 'grande_surface') === enseigneId && !a.fait && !a.deja_en_stock)
      .map((a) => a.id)
    await appliquer(
      (prev) => prev.map((a) => (ids.includes(a.id) ? { ...a, fait: true } : a)),
      ids.map((id) => toggleShoppingItem(supabase, id, true))
    )
  }

  async function handleViderSemaine() {
    if (articles.length === 0) return
    const ok = await demander({
      titre: 'Vider la liste ?',
      message: 'Tous les articles de la liste de cette semaine seront supprimés. Cette action est irréversible.',
      libelleConfirmer: 'Vider',
    })
    if (!ok) return
    setVidage(true)
    const res = await deleteAllShoppingItemsForWeek(supabase, userId, weekStart)
    setVidage(false)
    if (!res.ok) {
      toast.error(`Liste non vidée : ${res.message ?? 'erreur inconnue'}`)
      return
    }
    setArticles([])
    setEnseigneActive(null)
  }

  const enseigneSelectionnee = enseignes.find((e) => e.id === enseigneActive) ?? null

  return (
    <div className="flex flex-col gap-5">
      {dialogue}
      {chargementTotal ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
        </div>
      ) : (
        <>
          {/* Grille enseignes */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {enseignes.map((e) => {
              const nb = nbRestants(e.id)
              const actif = enseigneActive === e.id
              return (
                <button key={e.id} onClick={() => setEnseigneActive(actif ? null : e.id)}
                  className={`relative rounded-2xl p-4 text-left transition-all border-2 ${actif ? 'border-violet-500 shadow-md' : 'border-transparent'} ${e.couleur}`}>
                  <p className="text-2xl mb-1">{e.emoji}</p>
                  <p className="text-sm font-medium text-neutral-800 dark:text-neutral-100 leading-tight">{e.label}</p>
                  {nb > 0 && (
                    <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {nb}
                    </span>
                  )}
                </button>
              )
            })}

            <button
              onClick={() => setEnseigneActive(enseigneActive === DEJA_EN_STOCK_ID ? null : DEJA_EN_STOCK_ID)}
              className={`relative rounded-2xl p-4 text-left transition-all border-2 ${enseigneActive === DEJA_EN_STOCK_ID ? 'border-violet-500 shadow-md' : 'border-transparent'} bg-amber-100 dark:bg-amber-900/40`}
            >
              <p className="text-2xl mb-1">🧺</p>
              <p className="text-sm font-medium text-neutral-800 dark:text-neutral-100 leading-tight">Déjà en stock</p>
              {nbDejaEnStock > 0 && (
                <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-amber-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {nbDejaEnStock}
                </span>
              )}
            </button>
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            <Button variant="outline" size="sm" onClick={() => setFormulaireOuvert(true)} className="gap-1.5 text-xs">
              <Plus size={13} /> Ajouter un article
            </Button>
            {articles.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                disabled={vidage}
                onClick={handleViderSemaine}
                className="gap-1.5 text-xs text-red-600 border-red-200 hover:bg-red-50 dark:text-red-400 dark:border-red-900/50 dark:hover:bg-red-950/30"
              >
                <Trash2 size={13} /> {vidage ? 'Vidage…' : 'Vider les courses'}
              </Button>
            )}
          </div>

          {/* Carte enseigne sélectionnée, ou carte "Déjà en stock" */}
          {enseigneActive === DEJA_EN_STOCK_ID ? (
            <CarteDejaEnStock
              articles={articles.filter((a) => a.deja_en_stock)}
              onToggleDejaEnStockMany={handleToggleDejaEnStockMany}
              onDeleteMany={handleDeleteMany}
            />
          ) : enseigneSelectionnee ? (
            <CarteEnseigne
              enseigne={enseigneSelectionnee}
              articles={articles.filter((a) => (a.enseigne ?? 'grande_surface') === enseigneSelectionnee.id)}
              onToggleMany={handleToggleMany}
              onToggleDejaEnStockMany={handleToggleDejaEnStockMany}
              onDeleteMany={handleDeleteMany}
              onToutCocher={() => handleToutCocher(enseigneSelectionnee.id)}
            />
          ) : (
            articles.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-10 text-neutral-400">
                <ShoppingCart size={28} />
                <p className="text-sm">Aucun article cette semaine — clique sur &ldquo;Ajouter un article&rdquo;</p>
              </div>
            )
          )}
        </>
      )}

      {/* Dialog formulaire */}
      {formulaireOuvert && (
        <FormulaireArticle
          enseignes={enseignes}
          weekStart={weekStart}
          userId={userId}
          onAjoute={(a) => setArticles((prev) => [...prev, a])}
          onFermer={() => setFormulaireOuvert(false)}
        />
      )}

    </div>
  )
}
