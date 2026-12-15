'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { ProchesInterrupteursPartage } from '@/components/proches/ProchesInterrupteursPartage'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import type { ProcheConnection } from '@/types'
import { cn } from '@/lib/utils'
import { useActionsProche } from '@/hooks/useActionsProche'
import { BoutonsDecisionProche } from '@/components/proches/BoutonsDecisionProche'
import { DialogueRevoquerProche } from '@/components/proches/DialogueRevoquerProche'

const statutLabel: Record<ProcheConnection['status'], string> = {
  pending: 'En attente',
  active: 'Actif',
  revoked: 'Révoqué',
}

export function LigneMesPartage({
  connection,
  onRefresh,
  onRevoque,
}: {
  connection: ProcheConnection
  onRefresh: () => void
  onRevoque: () => void
}) {
  const [permissionsOuvert, setPermissionsOuvert] = useState(false)
  const { interrupteurs, sync, revoquer, supprimer, traiterDemande, revoqueOpen, setRevoqueOpen, suppr, decisionLoading } = useActionsProche(
    connection,
    onRefresh,
    onRevoque
  )

  if (connection.status === 'revoked') {
    return (
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 p-3 text-sm">
        <p className="text-xs text-muted-foreground mb-2">Accès révoqué.</p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="text-red-600 border-red-200 dark:border-red-900"
          disabled={suppr}
          onClick={() => void supprimer()}
        >
          Retirer de la liste
        </Button>
      </div>
    )
  }

  const prenom = connection.partner_name?.trim() || 'Proche'

  return (
    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden">
      <div className="flex items-center justify-between gap-2 p-3">
        <p className="font-medium text-neutral-900 dark:text-neutral-50 truncate">{prenom}</p>
        <Badge variant={connection.status === 'active' ? 'default' : 'secondary'} className="shrink-0">
          {statutLabel[connection.status]}
        </Badge>
      </div>

      {connection.status === 'pending' && connection.partner_id ? (
        <BoutonsDecisionProche className="px-3 pb-3" enCours={decisionLoading} onDecider={(d) => void traiterDemande(d)} />
      ) : null}

      <Collapsible open={permissionsOuvert} onOpenChange={setPermissionsOuvert}>
        <CollapsibleTrigger
          className={cn(
            'w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm',
            'border-t border-neutral-200 dark:border-neutral-800',
            'hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors'
          )}
        >
          <span className="font-medium text-neutral-800 dark:text-neutral-200">Permissions</span>
          <ChevronDown
            className={cn(
              'h-4 w-4 shrink-0 text-neutral-500 transition-transform',
              permissionsOuvert && 'rotate-180'
            )}
          />
        </CollapsibleTrigger>
        <CollapsibleContent className="border-t border-neutral-200 dark:border-neutral-800 px-3 py-3">
          <ProchesInterrupteursPartage sync={sync} {...interrupteurs} />
        </CollapsibleContent>
      </Collapsible>

      <div className="border-t border-neutral-200 dark:border-neutral-800 px-3 py-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="w-full text-xs text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
          onClick={() => setRevoqueOpen(true)}
        >
          Révoquer
        </Button>
      </div>

      <DialogueRevoquerProche
        ouvert={revoqueOpen}
        onOuvertChange={setRevoqueOpen}
        onConfirmer={() => void revoquer()}
        message="Ce proche ne pourra plus voir tes données partagées."
      />
    </div>
  )
}
