'use client'

import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface BoutonViderSemaineProps {
  labelSemaine: string
  desactive: boolean
  /** Renvoie true si la semaine a bien été vidée. */
  onVider: () => Promise<boolean>
}

/** « Vider la semaine » avec confirmation (pas de confirm() natif). */
export function BoutonViderSemaine({ labelSemaine, desactive, onVider }: BoutonViderSemaineProps) {
  const [ouvert, setOuvert] = useState(false)
  const [enCours, setEnCours] = useState(false)

  async function confirmer() {
    setEnCours(true)
    const ok = await onVider()
    setEnCours(false)
    if (ok) setOuvert(false)
  }

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOuvert(true)} disabled={desactive} className="text-red-600 hover:text-red-700 dark:text-red-400">
        <Trash2 size={14} className="mr-1.5" />
        Vider la semaine
      </Button>
      <Dialog open={ouvert} onOpenChange={setOuvert}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Vider la semaine ?</DialogTitle>
            <DialogDescription>
              Tous les repas prévus ({labelSemaine.toLowerCase()}) seront retirés du planning. Tes recettes restent enregistrées dans « Mes recettes ».
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setOuvert(false)} disabled={enCours}>
              Annuler
            </Button>
            <Button variant="destructive" onClick={() => void confirmer()} disabled={enCours}>
              {enCours ? 'Suppression…' : 'Vider'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
