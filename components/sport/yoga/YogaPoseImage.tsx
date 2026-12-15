'use client'

import { useEffect, useState } from 'react'
import { nomPosePourApi } from '@/lib/data/yogaPoseApiName'

function extractUrl(d: unknown): string | null {
  if (Array.isArray(d) && d[0] && typeof d[0] === 'object' && d[0] !== null && 'url_png' in d[0]) {
    const u = (d[0] as { url_png?: string }).url_png
    return typeof u === 'string' ? u : null
  }
  if (d && typeof d === 'object' && 'url_png' in d) {
    const u = (d as { url_png?: string }).url_png
    return typeof u === 'string' ? u : null
  }
  return null
}

export function YogaPoseImage({ nomFr }: { nomFr: string }) {
  // Résultat rattaché à la posture demandée : attente et image se déduisent du nom courant.
  const [resultat, setResultat] = useState<{ nom: string; url: string | null } | null>(null)
  const attente = resultat?.nom !== nomFr
  const url = attente ? null : (resultat?.url ?? null)
  useEffect(() => {
    const en = nomPosePourApi(nomFr)
    let c = true
    fetch(`/api/yoga?name=${encodeURIComponent(en)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (c) setResultat({ nom: nomFr, url: data ? (extractUrl(data) ?? null) : null })
      })
      .catch(() => {
        if (c) setResultat({ nom: nomFr, url: null })
      })
    return () => {
      c = false
    }
  }, [nomFr])
  if (attente) {
    return <div className="h-20 w-20 shrink-0 animate-pulse rounded-lg bg-neutral-200 dark:bg-neutral-700" />
  }
  if (!url) {
    return (
      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-violet-100/80 text-3xl dark:bg-neutral-800">
        🧘
      </div>
    )
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" className="h-20 w-20 shrink-0 rounded-lg object-cover" onError={() => setResultat({ nom: nomFr, url: null })} />
}
