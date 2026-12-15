/** Constantes du calcul des macros (Mifflin-St Jeor, activité, pas, déficit, ratios). */
import type { NiveauActivite, Objectif } from '@/types'
import type { TypeJourneeMacros } from '@/lib/macro-calculator'

export const SEANCE_TYPE_SPORT_DEFAUT = 'muscu_full'
export const SEANCE_TYPE_REPOS_DEFAUT = 'repos'

// —— Mifflin-St Jeor (femme) ——
export const POIDS_COEFF_MB = 10
export const TAILLE_COEFF_MB = 6.25
export const AGE_COEFF_MB = 5
export const OFFSET_MB_FEMME = 161

// —— Multiplicateurs d'activité (TDEE) ——
export const MULT_SEDENTAIRE = 1.2
export const MULT_LEGER = 1.375
export const MULT_MODERE = 1.55
export const MULT_ACTIF = 1.725

export const MULTIPLICATEUR_ACTIVITE: Record<NiveauActivite, number> = {
  sedentaire: MULT_SEDENTAIRE,
  leger: MULT_LEGER,
  modere: MULT_MODERE,
  actif: MULT_ACTIF,
}

// —— Ajustement pas quotidiens ——
export const PAS_SEUIL_BAS = 5000
export const PAS_SEUIL_MOYEN = 8000
export const PAS_SEUIL_HAUT = 12000
export const AJUSTEMENT_PAS_BAS = -50
export const AJUSTEMENT_PAS_MOYEN = 0
export const AJUSTEMENT_PAS_ELEVE = 100
export const AJUSTEMENT_PAS_TRES_ELEVE = 200

// —— Objectif de poids (déficit / surplus) ——
export const KCAL_PAR_KG_POIDS = 7700
export const JOURS_PAR_MOIS = 30
export const DEFICIT_MAX_KCAL = 500
export const DEFICIT_MIN_KCAL = 100
export const SURPLUS_MAX_KCAL = 200
export const TOLERANCE_POIDS_MAINTIEN_KG = 0.05

/** Déficit de repli si pas de poids cible renseigné (kcal à soustraire du TDEE). */
export const DEFICIT_FALLBACK_OBJECTIF: Record<Objectif, number> = {
  perte_gras: 300,
  recompo: 100,
  maintien: 0,
}

// —— Ratios glucides (part du TDEE, divisée par kcal/g glucides) ——
export const RATIO_GLUCIDES_AUCUN = 0.3
export const RATIO_GLUCIDES_LEGERE_MOBILITE = 0.35
export const RATIO_GLUCIDES_LEGERE_CARDIO = 0.38
export const RATIO_GLUCIDES_MODEREE_CARDIO = 0.45
export const RATIO_GLUCIDES_MODEREE_MIXTE = 0.43
export const RATIO_GLUCIDES_INTENSE_FORCE = 0.48
export const RATIO_GLUCIDES_INTENSE_CARDIO = 0.5
export const RATIO_GLUCIDES_FALLBACK = 0.4

// —— Coefficients protéines (g par kg de poids) ——
export const COEFF_PROTEINES_AUCUN = 1.8
export const COEFF_PROTEINES_LEGERE = 2
export const COEFF_PROTEINES_MODEREE = 2.1
export const COEFF_PROTEINES_INTENSE = 2.2

// —— Lipides ——
export const LIPIDES_MIN_GRAMMES = 35
export const KCAL_PAR_GRAMME_LIPIDES = 9
export const KCAL_PAR_GRAMME_PROTEINES = 4
export const KCAL_PAR_GRAMME_GLUCIDES = 4

// —— Ajustement durée séance ——
export const DUREE_SEUIL_1H = 60
export const DUREE_SEUIL_1H30 = 90
export const KCAL_BONUS_DUREE_SUP_1H = 100
export const KCAL_BONUS_DUREE_SUP_1H30 = 200

// —— Ajustement phase du cycle ——
export const AJUSTEMENT_KCAL_MENSTRUATION = 100
export const GLUCIDES_BONUS_MENSTRUATION = 15
export const AJUSTEMENT_KCAL_LUTEALE = 150

// —— Plancher sécurité ——
export const PLANCHER_OFFSET_MB_KCAL = 200

export const PROFIL_PAR_TYPE_JOURNEE: Record<TypeJourneeMacros, string> = {
  sport: SEANCE_TYPE_SPORT_DEFAUT,
  repos: SEANCE_TYPE_REPOS_DEFAUT,
  cycle: SEANCE_TYPE_REPOS_DEFAUT,
}
