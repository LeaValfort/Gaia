'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { useReglagesPartage } from '@/hooks/useReglagesPartage'
import {
  revoquerConnexionProche,
  supprimerConnexionProche,
  updateProcheConnection,
  type PatchProcheConnection,
} from '@/lib/db/proches'
import { deciderDemandeProche } from '@/lib/proches-decision-client'
import type { ProcheConnection } from '@/types'

/**
 * Actions sur une connexion « proche » : réglages de partage, révocation,
 * suppression et réponse à une demande. Partagé par la fiche et la ligne de liste.
 */
export function useActionsProche(connection: ProcheConnection, onRefresh: () => void, onRevoque: () => void) {
  const { patchComplet, interrupteurs } = useReglagesPartage(connection)
  const [revoqueOpen, setRevoqueOpen] = useState(false)
  const [suppr, setSuppr] = useState(false)
  const [decisionLoading, setDecisionLoading] = useState<null | 'accept' | 'refuse'>(null)

  async function sync(p: PatchProcheConnection) {
    const ok = await updateProcheConnection(connection.id, patchComplet(p))
    if (!ok) toast.error('Mise à jour impossible')
    else onRefresh()
  }

  async function revoquer() {
    const ok = await revoquerConnexionProche(connection.id)
    setRevoqueOpen(false)
    if (ok) {
      toast.success('Accès révoqué')
      onRevoque()
    } else toast.error('Action impossible')
  }

  async function supprimer() {
    setSuppr(true)
    const ok = await supprimerConnexionProche(connection.id)
    setSuppr(false)
    if (ok) {
      toast.success('Entrée supprimée')
      onRevoque()
    } else toast.error('Suppression impossible')
  }

  async function traiterDemande(decision: 'accept' | 'refuse') {
    setDecisionLoading(decision)
    const res = await deciderDemandeProche(connection.id, decision)
    setDecisionLoading(null)
    if (!res.ok) {
      toast.error(res.message ?? 'Action impossible')
      return
    }
    toast.success(decision === 'accept' ? 'Demande acceptée' : 'Demande refusée')
    onRefresh()
  }

  return { interrupteurs, sync, revoquer, supprimer, traiterDemande, revoqueOpen, setRevoqueOpen, suppr, decisionLoading }
}
