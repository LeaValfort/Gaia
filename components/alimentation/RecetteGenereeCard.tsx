'use client'

import { useState } from 'react'
import { Bookmark, ShoppingCart, Check, AlertTriangle, Maximize2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { RecetteGenereeDetail } from '@/components/alimentation/RecetteGenereeDetail'
import { VignetteRecette } from '@/components/alimentation/VignetteRecette'
import { BadgesRecette } from '@/components/alimentation/BadgesRecette'
import { DialogueAjoutCourses, type IngredientConfirme } from '@/components/alimentation/DialogueAjoutCourses'
import { supabase } from '@/lib/supabase'
import { saveRecette } from '@/lib/db/nutrition'
import { addShoppingItem } from '@/lib/db/courses'
import { devinerAssignation } from '@/lib/data/courses'
import { parserIngredientCourses, type IngredientCourses } from '@/lib/db/shopping-items'
import { useEnseignes } from '@/hooks/useEnseignes'
import type { RecetteGeneree } from '@/types'

interface RecetteGenereeCardProps {
  recette: RecetteGeneree
  userId: string
  weekStart: string
}

/** Carte pour une recette générée par l'IA, pas encore sauvegardée. Macros = CIQUAL uniquement :
 *  si un ingrédient n'a pas été reconnu, on l'affiche sans macros plutôt que d'en inventer.
 *  Un clic ouvre une modale avec la recette complète (tous les ingrédients + les étapes). */
export function RecetteGenereeCard({ recette, userId, weekStart }: RecetteGenereeCardProps) {
  const [saved, setSaved] = useState(false)
  const [added, setAdded] = useState(false)
  const [ouverte, setOuverte] = useState(false)
  const [dialogueCoursesOuvert, setDialogueCoursesOuvert] = useState(false)
  const { enseignes } = useEnseignes(userId)

  const macrosDisponibles = recette.calories !== null
  const macros = macrosDisponibles
    ? [
        { label: `${recette.calories} kcal`, className: 'text-orange-600 dark:text-orange-400' },
        { label: `${recette.proteines}g P`, className: 'text-blue-600 dark:text-blue-400' },
        { label: `${recette.glucides}g G`, className: 'text-amber-600 dark:text-amber-400' },
        { label: `${recette.lipides}g L`, className: 'text-green-600 dark:text-green-400' },
      ]
    : []

  const ingredientsAffiches = recette.ingredients.slice(0, 4)

  async function handleSave() {
    await saveRecette(supabase, userId, {
      nom: recette.nom,
      ingredients: recette.ingredients,
      temps_min: recette.temps_min,
      phase: recette.phase,
      type_repas: recette.type_repas,
      raison: recette.raison || null,
      spoonacular_id: null,
      calories: recette.calories,
      proteines: recette.proteines,
      glucides: recette.glucides,
      lipides: recette.lipides,
      instructions: recette.instructions || null,
      portions: recette.portions,
      poids_total_g: recette.poids_total_g,
      nutrition_100g: recette.nutrition_100g,
      conseil: recette.conseil || null,
    })
    setSaved(true)
  }

  const ingredientsCourses: IngredientCourses[] = recette.ingredients.map((ligne) =>
    parserIngredientCourses(ligne)
  )

  async function confirmerAjoutCourses(tous: IngredientConfirme<IngredientCourses>[]) {
    await Promise.all(
      tous.map(({ nom, quantite, dejaEnStock }) => {
        const { rayon, enseigne } = devinerAssignation(nom, enseignes)
        return addShoppingItem(supabase, userId, {
          week_start: weekStart,
          nom,
          quantite,
          enseigne,
          rayon,
          source: 'manuel',
          deja_en_stock: dejaEnStock,
        })
      })
    )
    setAdded(true)
  }

  const boutonsAction = (
    <>
      <Button size="sm" variant="outline" onClick={handleSave} disabled={saved} className="text-xs h-7 px-2">
        {saved ? <><Check size={11} className="mr-1" />Sauvée</> : <><Bookmark size={11} className="mr-1" />Sauvegarder</>}
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={(e) => { e.stopPropagation(); setDialogueCoursesOuvert(true) }}
        disabled={added}
        className="text-xs h-7 px-2"
      >
        {added ? <><Check size={11} className="mr-1" />Ajoutés</> : <><ShoppingCart size={11} className="mr-1" />Courses</>}
      </Button>
    </>
  )

  return (
    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden flex flex-col">
      <div
        className="flex flex-col flex-1 cursor-pointer"
        role="button"
        tabIndex={0}
        onClick={() => setOuverte(true)}
        onKeyDown={(e) => e.key === 'Enter' && setOuverte(true)}
      >
        <VignetteRecette phase={recette.phase} className="h-24 w-full" />
        <div className="p-3 flex flex-col gap-2 flex-1">
          <Badge variant="outline" className="text-xs w-fit">✨ Suggestion IA</Badge>
          <p className="font-semibold text-sm text-neutral-900 dark:text-neutral-50 leading-snug">{recette.nom}</p>
          <BadgesRecette tempsMin={recette.temps_min} nutrition100g={recette.nutrition_100g} ingredients={recette.ingredients} bibliotheque={recette.depuis_bibliotheque} />

          {macrosDisponibles ? (
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap gap-1">
                {macros.map(({ label, className }) => (
                  <Badge key={label} variant="outline" className={`text-xs ${className}`}>{label}</Badge>
                ))}
              </div>
              {recette.ingredients_non_reconnus.length > 0 ? (
                <p className="text-[11px] text-amber-700 dark:text-amber-400 italic">
                  Macros incomplètes : {recette.ingredients_non_reconnus.join(', ')} non reconnu
                  {recette.ingredients_non_reconnus.length > 1 ? 's' : ''}
                </p>
              ) : null}
              {recette.ingredients_approximes.length > 0 ? (
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 italic">
                  Estimation (moyenne CIQUAL) pour : {recette.ingredients_approximes.join(', ')}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="text-xs text-amber-600 dark:text-amber-400 flex items-start gap-1">
              <AlertTriangle size={12} className="shrink-0 mt-0.5" />
              Macros non disponibles (aucun ingrédient reconnu dans la base nutritionnelle)
            </p>
          )}

          {recette.raison ? (
            <p className="text-xs text-muted-foreground italic">{recette.raison}</p>
          ) : null}

          {ingredientsAffiches.length > 0 ? (
            <ul className="flex flex-col gap-0.5">
              {ingredientsAffiches.map((ing) => (
                <li key={ing} className="truncate text-xs text-muted-foreground">{ing}</li>
              ))}
              {recette.ingredients.length > ingredientsAffiches.length ? (
                <li className="text-xs text-muted-foreground">
                  +{recette.ingredients.length - ingredientsAffiches.length} ingrédient
                  {recette.ingredients.length - ingredientsAffiches.length > 1 ? 's' : ''}
                </li>
              ) : null}
            </ul>
          ) : null}

          <p className="text-xs text-violet-600 dark:text-violet-400 flex items-center gap-1">
            <Maximize2 size={12} />Voir la recette complète
          </p>

          <div className="flex gap-1.5 flex-wrap mt-auto pt-1" onClick={(e) => e.stopPropagation()}>
            {boutonsAction}
          </div>
        </div>
      </div>

      <Dialog open={ouverte} onOpenChange={setOuverte}>
        <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{recette.nom}</DialogTitle>
          </DialogHeader>

          {macrosDisponibles ? (
            <div className="flex flex-wrap gap-1">
              {macros.map(({ label, className }) => (
                <Badge key={label} variant="outline" className={`text-xs ${className}`}>{label}</Badge>
              ))}
            </div>
          ) : null}

          {recette.raison ? <p className="text-sm text-muted-foreground italic">{recette.raison}</p> : null}

          <RecetteGenereeDetail recette={recette} />

          <DialogFooter className="flex-row! justify-start!">{boutonsAction}</DialogFooter>
        </DialogContent>
      </Dialog>

      <DialogueAjoutCourses
        ouvert={dialogueCoursesOuvert}
        onOuvertChange={setDialogueCoursesOuvert}
        ingredients={ingredientsCourses}
        onConfirmer={confirmerAjoutCourses}
      />
    </div>
  )
}
