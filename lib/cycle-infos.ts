/** Textes et infos affichés par phase (logique pure). */
import { CONSEILS_PHASE_DETAILS, type ConseilsPhaseDetail } from '@/lib/data/conseils-phase-cycle'
import type { Phase } from '@/types'

// ------------------------------------------------------------
// Informations et conseils par phase
// ------------------------------------------------------------

export interface InfosPhase {
  label: string
  couleurFond: string
  couleurTexte: string
  couleurBadge: string
  conseilSport: string
  conseilAlimentation: string
}

const INFOS_PAR_PHASE: Record<Phase, InfosPhase> = {
  menstruation: {
    label: 'Menstruation',
    couleurFond: 'bg-red-50 dark:bg-red-950/40',
    couleurTexte: 'text-red-700 dark:text-red-300',
    couleurBadge: 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200',
    conseilSport: 'Repos et douceur — yoga yin ou marche légère. Écoute ton corps.',
    conseilAlimentation: 'Privilégie le fer (légumineuses, épinards), le magnésium et le chocolat noir.',
  },
  folliculaire: {
    label: 'Folliculaire',
    couleurFond: 'bg-amber-50 dark:bg-amber-950/40',
    couleurTexte: 'text-amber-700 dark:text-amber-300',
    couleurBadge: 'bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200',
    conseilSport: 'Énergie en hausse — idéal pour la musculation et les séances intenses.',
    conseilAlimentation: 'Aliments fermentés, protéines maigres et oméga-3 pour soutenir l\'ovulation.',
  },
  ovulation: {
    label: 'Ovulation',
    couleurFond: 'bg-rose-50 dark:bg-rose-950/40',
    couleurTexte: 'text-rose-700 dark:text-rose-300',
    couleurBadge: 'bg-rose-100 dark:bg-rose-900 text-rose-800 dark:text-rose-200',
    conseilSport: 'Pic d\'énergie ! Parfait pour les défis : HIIT, escalade, natation intensive.',
    conseilAlimentation: 'Fibres, légumes crucifères et antioxydants pour équilibrer les œstrogènes.',
  },
  luteale: {
    label: 'Lutéale',
    couleurFond: 'bg-purple-50 dark:bg-purple-950/40',
    couleurTexte: 'text-purple-700 dark:text-purple-300',
    couleurBadge: 'bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200',
    conseilSport: 'Préfère le yoga flow ou la natation douce. Réduis l\'intensité progressivement.',
    conseilAlimentation: 'Magnésium (noix, graines), glucides complexes et évite la caféine.',
  },
}

export function getInfosPhase(phase: Phase): InfosPhase {
  return INFOS_PAR_PHASE[phase]
}


export function getConseilsPhase(phase: Phase): ConseilsPhaseDetail {
  return CONSEILS_PHASE_DETAILS[phase]
}

export type { ConseilsPhaseDetail }


/** Courte phrase sous la barre de progression (page Aujourd’hui). */
export const CITATION_HERO_PAR_PHASE: Record<Phase, string> = {
  menstruation: 'Prends soin de toi 🌸',
  folliculaire: 'Ton énergie monte — avance à ton rythme ✨',
  ovulation: 'Pic de vitalité — écoute ton corps 🌿',
  luteale: 'Ralentis, hydrate-toi, sois douce avec toi 🌙',
}
