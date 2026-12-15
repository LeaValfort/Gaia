'use client'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface DialogueRevoquerProcheProps {
  ouvert: boolean
  onOuvertChange: (ouvert: boolean) => void
  onConfirmer: () => void
}

/** Confirmation avant de révoquer l'accès d'un proche. */
export function DialogueRevoquerProche({ ouvert, onOuvertChange, onConfirmer }: DialogueRevoquerProcheProps) {
  return (
    <Dialog open={ouvert} onOpenChange={onOuvertChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Révoquer l’accès ?</DialogTitle>
          <DialogDescription>Le lien ne fonctionnera plus pour ce proche.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOuvertChange(false)}>
            Annuler
          </Button>
          <Button type="button" className="bg-red-600 text-white hover:bg-red-700" onClick={onConfirmer}>
            Révoquer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
