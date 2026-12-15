'use client'

import { useCallback, useRef, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface OptionsConfirmation {
  titre: string
  message: string
  libelleConfirmer?: string
}

/**
 * Remplace `window.confirm` (fenêtre grise du navigateur) par une fenêtre Gaia.
 * `const { demander, dialogue } = useConfirmation()` ; `if (!(await demander({...}))) return` ; rendre `{dialogue}`.
 */
export function useConfirmation(): { demander: (o: OptionsConfirmation) => Promise<boolean>; dialogue: ReactNode } {
  const [options, setOptions] = useState<OptionsConfirmation | null>(null)
  const resoudre = useRef<((ok: boolean) => void) | null>(null)

  const demander = useCallback((o: OptionsConfirmation) => {
    setOptions(o)
    return new Promise<boolean>((res) => {
      resoudre.current = res
    })
  }, [])

  const repondre = (ok: boolean) => {
    resoudre.current?.(ok)
    resoudre.current = null
    setOptions(null)
  }

  const dialogue = (
    <Dialog open={options !== null} onOpenChange={(o) => !o && repondre(false)}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{options?.titre}</DialogTitle>
          <DialogDescription>{options?.message}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => repondre(false)}>
            Annuler
          </Button>
          <Button variant="destructive" onClick={() => repondre(true)}>
            {options?.libelleConfirmer ?? 'Supprimer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )

  return { demander, dialogue }
}
