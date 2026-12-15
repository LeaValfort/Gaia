'use client'

import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale'
import { Check, Copy, UserX } from 'lucide-react'
import { toast } from 'sonner'
import { genererLienInvitation } from '@/lib/proches'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DialogueRevoquerProche } from '@/components/proches/DialogueRevoquerProche'
import { ProchesInterrupteursPartage } from '@/components/proches/ProchesInterrupteursPartage'
import { cn } from '@/lib/utils'
import type { ProcheConnection } from '@/types'
import { useActionsProche } from '@/hooks/useActionsProche'
import { BoutonsDecisionProche } from '@/components/proches/BoutonsDecisionProche'

function libelleCourtLien(url: string): string {
  try {
    const u = new URL(url)
    return `${u.host}${u.pathname}`
  } catch {
    return url
  }
}

export function PanneauDetailProche({
  connection,
  onRefresh,
  onRevoque,
  embed,
}: {
  connection: ProcheConnection
  onRefresh: () => void
  onRevoque: () => void
  embed?: boolean
}) {
  const [copieOk, setCopieOk] = useState(false)

  const { interrupteurs, sync, revoquer, supprimer, traiterDemande, revoqueOpen, setRevoqueOpen, suppr, decisionLoading } = useActionsProche(
    connection,
    onRefresh,
    onRevoque
  )
  const lien = genererLienInvitation(connection.invite_code)
  const court = libelleCourtLien(lien)

  async function copier() {
    try {
      await navigator.clipboard.writeText(lien)
      setCopieOk(true)
      setTimeout(() => setCopieOk(false), 2000)
      toast.success('Lien copié')
    } catch {
      toast.error('Copie impossible')
    }
  }

  if (connection.status === 'revoked') {
    return (
      <div
        className={cn(
          'text-sm',
          !embed && 'rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4'
        )}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <p className="text-xs text-neutral-600 dark:text-neutral-400 mb-2">
          Ce lien est révoqué. Tu peux retirer cette entrée de la liste.
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="text-red-600 border-red-200 dark:border-red-900"
          disabled={suppr}
          onClick={() => void supprimer()}
        >
          Supprimer
        </Button>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'space-y-3 text-sm',
        !embed && 'rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 space-y-4'
      )}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {!embed ? (
        <div>
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-50">
            {connection.partner_name ?? 'Proche'}
          </h2>
          <Badge variant={connection.status === 'active' ? 'default' : 'secondary'} className="mt-1">
            {connection.status === 'pending' ? 'En attente' : 'Actif'}
          </Badge>
        </div>
      ) : null}

      {connection.status === 'pending' ? (
        <p className="text-xs text-amber-700 dark:text-amber-300">
          {connection.partner_id
            ? 'Demande reçue — accepte ou refuse cet accès.'
            : 'Invitation créée — partage le code ou le lien avec ta proche.'}
        </p>
      ) : connection.accepted_at ? (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Depuis le {format(parseISO(connection.accepted_at), 'd MMM yyyy', { locale: fr })}
        </p>
      ) : null}

      <div className="flex items-center gap-1 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-2 py-1.5">
        <span className="min-w-0 flex-1 truncate text-[11px] text-neutral-600 dark:text-neutral-300" title={lien}>
          {court}
        </span>
        <Button type="button" size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={() => void copier()}>
          {copieOk ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
        </Button>
      </div>

      {connection.status === 'pending' && connection.partner_id ? (
        <BoutonsDecisionProche enCours={decisionLoading} onDecider={(d) => void traiterDemande(d)} />
      ) : null}

      <ProchesInterrupteursPartage sync={sync} {...interrupteurs} />

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full text-red-600 border-red-200 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950/40"
        onClick={() => setRevoqueOpen(true)}
      >
        <UserX size={14} className="mr-1" /> Révoquer l’accès
      </Button>

      <DialogueRevoquerProche ouvert={revoqueOpen} onOuvertChange={setRevoqueOpen} onConfirmer={() => void revoquer()} />
    </div>
  )
}
