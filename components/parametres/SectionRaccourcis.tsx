'use client'

import { useEffect, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale'
import { Copy, KeyRound, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { creerCleRaccourci, getCleRaccourci, supprimerCleRaccourci } from '@/lib/db/raccourcis'
import { supabase } from '@/lib/supabase'

const URL_EAU = 'https://gaia-virid-alpha.vercel.app/api/raccourci/eau'

/** Paramètres → Raccourcis iPhone : clé privée pour ajouter un verre d'eau depuis un widget. */
export function SectionRaccourcis({ userId }: { userId: string }) {
  const [creeeLe, setCreeeLe] = useState<string | null>(null)
  const [cleVisible, setCleVisible] = useState<string | null>(null)
  const [chargement, setChargement] = useState(true)
  const [envoi, setEnvoi] = useState(false)

  useEffect(() => {
    void getCleRaccourci(supabase, userId).then((d) => {
      setCreeeLe(d)
      setChargement(false)
    })
  }, [userId])

  async function creer() {
    setEnvoi(true)
    const res = await creerCleRaccourci(supabase, userId)
    setEnvoi(false)
    if (!res.ok) return void toast.error(`Clé non créée : ${res.message}`)
    setCleVisible(res.cle)
    setCreeeLe(new Date().toISOString())
  }

  async function supprimer() {
    setEnvoi(true)
    const res = await supprimerCleRaccourci(supabase, userId)
    setEnvoi(false)
    if (!res.ok) return void toast.error(`Suppression impossible : ${res.message}`)
    setCleVisible(null)
    setCreeeLe(null)
    toast.success('Clé supprimée : les raccourcis ne fonctionnent plus')
  }

  async function copier(texte: string) {
    try {
      await navigator.clipboard.writeText(texte)
      toast.success('Copié')
    } catch {
      toast.error('Copie impossible : sélectionne le texte à la main')
    }
  }

  if (chargement) return <p className="text-sm text-muted-foreground">Chargement…</p>

  return (
    <div className="space-y-3 text-sm">
      <p className="text-muted-foreground">
        Une clé privée permet à un raccourci iPhone (app Raccourcis, en widget sur l’écran d’accueil) d’ajouter un verre d’eau sans ouvrir Gaia.
        Garde-la pour toi : qui la possède peut ajouter des verres à ton suivi, rien d’autre.
      </p>
      {cleVisible ? (
        <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/30">
          <p className="text-xs font-semibold text-amber-900 dark:text-amber-100">Ta clé (affichée une seule fois, copie-la maintenant) :</p>
          <code className="block break-all rounded bg-white px-2 py-1.5 text-xs dark:bg-neutral-900">{cleVisible}</code>
          <Button type="button" size="sm" variant="outline" onClick={() => void copier(cleVisible)}>
            <Copy className="mr-1.5 size-3.5" /> Copier la clé
          </Button>
        </div>
      ) : null}
      <div className="space-y-1">
        <p className="text-xs font-semibold text-muted-foreground">Adresse du raccourci « eau »</p>
        <code className="block break-all rounded bg-neutral-100 px-2 py-1.5 text-xs dark:bg-neutral-800">{URL_EAU}</code>
        <Button type="button" size="sm" variant="ghost" onClick={() => void copier(URL_EAU)}>
          <Copy className="mr-1.5 size-3.5" /> Copier l’adresse
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" onClick={() => void creer()} disabled={envoi}>
          <KeyRound className="mr-1.5 size-3.5" /> {creeeLe ? 'Remplacer ma clé' : 'Créer ma clé'}
        </Button>
        {creeeLe ? (
          <>
            <Button type="button" size="sm" variant="outline" onClick={() => void supprimer()} disabled={envoi} className="text-red-600 dark:text-red-400">
              <Trash2 className="mr-1.5 size-3.5" /> Supprimer
            </Button>
            <span className="text-xs text-muted-foreground">Clé active depuis le {format(parseISO(creeeLe), 'd MMMM yyyy', { locale: fr })}</span>
          </>
        ) : null}
      </div>
    </div>
  )
}
