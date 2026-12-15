/** Lignes d'ingrédients : lecture, nettoyage et affichage dans la liste de courses (logique pure). */

// ------------------------------------------------------------

/** Retire les morceaux de JSON / guillemets collés par erreur (ex. `c. à s."}`). */
export function nettoyerSuffixeQuantite(q: string): string {
  return q
    .replace(/"\s*,?\s*"?\s*quantite.*$/i, '')
    .replace(/"\s*\}\s*$/g, '')
    .replace(/,\s*"?\s*\}\s*$/g, '')
    .replace(/"+$/g, '')
    .trim()
}

/** Retire une fusion « … 20 × … » collée par erreur dans le nom (fin ou milieu du libellé). */
function nettoyerFusionFuiteDansNom(nom: string): string {
  let s = nom.trim()
  s = s.replace(/\s+\d+\s*×\s+(?=[a-zàâäéèêëïîôùûüçœæ])/giu, ' ')
  s = s.replace(/\s+\d+\s*×\s*.+$/u, '').trim()
  s = s.replace(/["\s,}]+\s*$/u, '').trim()
  return s.replace(/\s+/g, ' ').trim()
}

/** Extrait nom / quantité même si le JSON est tronqué ou mal formé. */
function extraireChampsJsonIngredient(t: string): { nom: string; quantite: string | null } | null {
  if (!/"nom"\s*:/i.test(t)) return null
  const nomM = t.match(/"nom"\s*:\s*"((?:[^"\\]|\\.)*)"/i)
  const nom = nomM?.[1]?.replace(/\\"/g, '"') || null
  if (!nom) return null
  const qStrM = t.match(/"quantite"\s*:\s*"((?:[^"\\]|\\.)*)"/i)
  const qNumM = t.match(/"quantite"\s*:\s*(\d+(?:[.,]\d+)?)(?=\s*[,}])/i)
  let quantite: string | null = qStrM?.[1]?.replace(/\\"/g, '"') ?? null
  if (quantite == null && qNumM) quantite = qNumM[1].replace(',', '.')
  if (quantite) quantite = nettoyerSuffixeQuantite(quantite)
  return { nom: nettoyerFusionFuiteDansNom(nom), quantite }
}

/** Détecte les lignes du type {"nom":"basil","quantite":"2 c. à s."} */
export function parseIngredientLine(ligne: string): {
  nom: string
  quantite: string | null
  source: 'json' | 'texte'
} {
  const t = ligne.trim().replace(/^\uFEFF/, '')

  // Toujours tenter l’extraction regex si une clé "nom" est présente (JSON cassé, texte mélangé, etc.)
  if (/"nom"\s*:/i.test(t)) {
    const ext = extraireChampsJsonIngredient(t)
    if (ext && ext.nom.length > 0) {
      return { nom: ext.nom, quantite: ext.quantite, source: 'json' }
    }
    try {
      const debut = t.indexOf('{')
      const fin = t.lastIndexOf('}')
      const slice = debut >= 0 && fin > debut ? t.slice(debut, fin + 1) : t
      const o = JSON.parse(slice) as { nom?: string; quantite?: string | number | null }
      const nom = typeof o.nom === 'string' ? o.nom : null
      if (nom) {
        const q =
          o.quantite != null && String(o.quantite).trim() !== ''
            ? nettoyerSuffixeQuantite(String(o.quantite).trim())
            : null
        return { nom: nettoyerFusionFuiteDansNom(nom), quantite: q, source: 'json' }
      }
    } catch {
      /* ignore */
    }
  }

  const sansFuite = nettoyerFusionFuiteDansNom(t)
  return { nom: sansFuite, quantite: null, source: 'texte' }
}

/** Affichage sur une ligne (recettes, listes). */
export function formaterLigneIngredient(ligne: string): string {
  const { nom, quantite, source } = parseIngredientLine(ligne)
  if (source === 'json' && quantite) return `${quantite} ${nom}`.trim()
  if (source === 'json') return nom
  return ligne.trim()
}

/** Nom / quantité pour articles de courses (corrige les anciens JSON dans `nom`). */
export function normaliserAffichageArticleCourses(
  nom: string,
  quantite: string | null
): { nom: string; quantite: string | null } {
  const p = parseIngredientLine(nom)
  let qCol = quantite?.trim() ? nettoyerSuffixeQuantite(quantite.trim()) : null
  if (qCol && /"nom"\s*:/i.test(qCol)) {
    const pq = parseIngredientLine(qCol)
    if (pq.source === 'json') {
      qCol = pq.quantite ?? pq.nom
    }
  }
  if (p.source === 'json') {
    return {
      nom: p.nom,
      quantite: p.quantite ?? (qCol && !qCol.startsWith('{') ? qCol : null),
    }
  }
  const nomOut = nettoyerFusionFuiteDansNom(p.nom)
  return { nom: nomOut, quantite: qCol || null }
}
