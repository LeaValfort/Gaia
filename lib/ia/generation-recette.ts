// Génération de recettes via l'API Claude : l'IA invente le plat (nom, ingrédients, étapes),
// mais plus aucune macro — celles-ci viennent uniquement de CIQUAL (lib/nutrition/calcul-recette.ts).
// L'IA reçoit l'objectif macro du créneau (typeRepas) pour proposer des proportions réalistes ;
// les quantités finales sont ensuite ajustées précisément sur les calories cibles.

import { demanderIA, extraireJson } from '@/lib/ia/llm'
import { SYNONYMES_CIQUAL } from '@/lib/data/ciqual-synonymes'
import { versRecetteBase, type RecetteBase, type RecetteBrute } from '@/lib/ia/recette-brute'
import { ALIMENTS_STARS } from '@/lib/nutrition'
import type { Phase, TypeJournee, TypeRepas } from '@/types'
import { correspondARecherche } from '@/lib/recettes/recherche'

export interface ObjectifMacros {
  calories: number
  proteines: number
  glucides: number
  lipides: number
}

export interface ParametresGeneration {
  phase: Phase
  typeJournee: TypeJournee
  typeRepas: TypeRepas
  objectif: ObjectifMacros
  allergies: string[]
  tempsMax: number
  /** Recherche libre optionnelle (ingrédient, mot-clé) — oriente sans forcer strictement. */
  recherche?: string
  nombre?: number
  /** Consigne liée au profil santé (thyroïde, SOPK…), déjà rédigée ; vide si aucun. */
  consigneSante?: string
  /** Plats déjà proposés (bibliothèque commune) : à ne pas recréer. */
  aEviter?: string[]
}

const LABEL_REPAS: Record<TypeRepas, string> = {
  'petit-dej': 'petit-déjeuner',
  dejeuner: 'déjeuner',
  collation: 'collation',
  diner: 'dîner',
}

// Liste indicative d'ingrédients courants dont les macros sont précisément connues (CIQUAL) —
// à privilégier pour que la recette puisse être chiffrée, sans s'y limiter strictement.
const INGREDIENTS_CONNUS = Array.from(
  new Set(SYNONYMES_CIQUAL.map((s) => s.motsCles.join(' ')))
).join(', ')

function construirePrompt(params: ParametresGeneration): string {
  const nombre = params.nombre ?? 6
  const allergies = params.allergies.length > 0 ? params.allergies.join(', ') : 'aucune'
  const alimentsStars = ALIMENTS_STARS[params.phase].map((a) => a.replace(/\s*[\p{Emoji}]/gu, '')).join(', ')
  const recherche = params.recherche?.trim()
  const o = params.objectif

  // Recherche d'un plat précis : on demande une vraie recette de cuisine, sans
  // consignes de phase ni de protéines (elles faisaient ajouter saumon et pois chiches).
  const entete = recherche
    ? `Tu es une cheffe cuisinière française. L'utilisatrice veut cuisiner : "${recherche}".

Propose ${nombre} versions CLASSIQUES et CRÉDIBLES de ce plat, comme on les trouve dans un livre de cuisine
ou au restaurant (par exemple, pour une pizza à la truffe : pizza blanche crème-mozzarella-champignons-truffe,
pizza truffe et jambon cru…). Chaque recette est ce plat, avec les ingrédients nommés dans la recherche,
et son nom les reprend.
INTERDIT : ajouter un ingrédient qui ne fait pas partie de la recette traditionnelle de ce plat ou d'une
variante connue (pas de poisson, de légumineuses, de légumes ou de « superaliments » ajoutés pour la santé
ou pour augmenter les protéines). Mieux vaut une recette authentique un peu moins protéinée.

Créneau : ${LABEL_REPAS[params.typeRepas]}
Taille de la portion : environ ${o.calories} kcal pour UNE portion (adapte seulement les quantités)
Allergies / intolérances à éviter absolument : ${allergies}
Temps de préparation maximum : ${params.tempsMax} minutes (si le plat demande plus, donne le temps réel)
${params.consigneSante ?? ''}

Dans "conseil", donne 1 ou 2 idées FACULTATIVES à servir À CÔTÉ de la recette (accompagnement, ajout au
moment de servir, dessert) pour se rapprocher d'environ ${o.proteines} g de protéines sur ce repas et profiter
de la phase ${params.phase} (aliments utiles : ${alimentsStars}). Ces idées ne figurent JAMAIS dans les
ingrédients ni dans les étapes. Ton simple, 1 à 2 phrases, en tutoyant.

`
    : `Tu es une nutritionniste spécialisée en alimentation anti-inflammatoire et cycle menstruel.

Phase actuelle : ${params.phase}
Type de journée (sportive) : ${params.typeJournee}
Créneau visé : ${LABEL_REPAS[params.typeRepas]}
Objectif nutritionnel approximatif pour UNE portion de ce repas : ${o.calories} kcal, ${o.proteines} g de protéines, ${o.glucides} g de glucides, ${o.lipides} g de lipides
Aliments particulièrement adaptés à cette phase : ${alimentsStars}
Allergies / intolérances à éviter absolument : ${allergies}
Temps de préparation maximum : ${params.tempsMax} minutes
${params.consigneSante ?? ''}
${params.aEviter?.length ? `Ces plats existent déjà, propose des plats DIFFÉRENTS : ${params.aEviter.slice(0, 60).join(' ; ')}` : ''}

Propose exactement ${nombre} recettes complètes, adaptées à ce créneau, cette phase et cet objectif.
`

  return `${entete}Choisis des proportions d'ingrédients réalistes pour t'approcher de l'objectif donné (ce n'est pas toi
qui calcules les macros finales, elles seront calculées à partir d'une base nutritionnelle officielle).

Les instructions sont une liste d'étapes courtes (une action par étape), sans « Étape 1 » devant.

Pour chaque ingrédient, donne :
- un nom simple et générique (pas de marque) ;
- son poids en grammes tel qu'il est acheté / avant cuisson (cru pour viande, poisson, riz, pâtes,
  légumineuses ; tel quel pour légumes, fruits, produits laitiers) — jamais d'unité comme "1 boîte",
  "1 cuillère" ou "1 pincée", convertis toujours en grammes, y compris pour une petite quantité
  d'épice (par exemple 1 g) ;
- sa catégorie, EXACTEMENT une de cette liste fixe (pour permettre une estimation nutritionnelle
  même si l'ingrédient précis n'est pas reconnu) : legume, fruit, feculent, legumineuse, viande,
  poisson, oeuf, produit_laitier, fromage, fruit_a_coque, matiere_grasse, sucre_sucrant, autre
  (utilise "autre" seulement pour un assaisonnement/condiment sans vraie valeur nutritionnelle,
  comme le sel, le poivre ou les herbes).

Ingrédients dont les macros sont précisément connues, à privilégier (liste non exhaustive) :
${INGREDIENTS_CONNUS}.

Réponds UNIQUEMENT avec un tableau JSON valide, sans texte avant ni après, au format exact :
[
  {
    "nom": "nom du plat",
    "temps_min": 20,
    "portions": 1,
    "ingredients": [
      { "nom": "poulet", "grammes": 120, "categorie": "viande" },
      { "nom": "riz", "grammes": 60, "categorie": "feculent" },
      { "nom": "sel", "grammes": 1, "categorie": "autre" }
    ],
    "instructions": ["Préchauffer le four à 220 °C.", "Étaler la pâte…", "Enfourner 12 minutes."],
    "conseil": "${recherche ? 'Accompagne-la d’une salade de roquette et d’un skyr en dessert pour les protéines.' : ''}",
    "raison": "pourquoi ce plat est adapté à cette phase et ce créneau (1-2 phrases)"
  }
]`
}

/** Génère N recettes (structure seule, sans macros) adaptées au créneau / à la phase / au profil.
 *  Ne lève jamais : retourne [] en cas d'échec. */
export async function genererRecettes(params: ParametresGeneration): Promise<RecetteBase[]> {
  try {
    // Réponse jugée illisible (→ fournisseur suivant) si aucune recette valide n'en sort.
    return await demanderIA(construirePrompt(params), 6144, (texte) => {
      const brutes = extraireJson(texte, 'tableau')
      if (!Array.isArray(brutes)) return null
      // Une recette hors sujet (pizza à la truffe → saumon pois chiches) est écartée ;
      // si aucune ne correspond, la réponse est jugée illisible et l'IA suivante est essayée.
      const recettes = (brutes as RecetteBrute[])
        .map((b) => versRecetteBase(b, params.phase))
        .filter((r): r is RecetteBase => r !== null && correspondARecherche(r, params.recherche))
      return recettes.length ? recettes : null
    })
  } catch (erreur) {
    // Log à plat (jamais un objet imbriqué) pour que le détail exact soit lisible
    // directement dans les logs Vercel, sans avoir à déplier un objet tronqué.
    const e = erreur as { status?: number; message?: string; error?: unknown }
    console.error(
      'Erreur genererRecettes:',
      JSON.stringify({ status: e?.status, message: e?.message, body: e?.error })
    )
    return []
  }
}
