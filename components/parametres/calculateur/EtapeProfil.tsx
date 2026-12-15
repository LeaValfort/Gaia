'use client'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DELAI_MOIS_OPTIONS, POIDS_MAX_KG, POIDS_MIN_KG } from '@/lib/macros/calculateur'
import { cn } from '@/lib/utils'

interface EtapeProfilProps {
  poids: string
  setPoids: (v: string) => void
  poidsCible: string
  setPoidsCible: (v: string) => void
  delaiMois: number | null
  setDelaiMois: (v: number | null) => void
  taille: string
  setTaille: (v: string) => void
  age: string
  setAge: (v: string) => void
}

/** Calculateur, étape 1 : poids, objectif de poids, délai, taille et âge. */
export function EtapeProfil({ poids, setPoids, poidsCible, setPoidsCible, delaiMois, setDelaiMois, taille, setTaille, age, setAge }: EtapeProfilProps) {
  return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="macro-poids">Poids actuel (kg)</Label>
          <Input
            id="macro-poids"
            type="number"
            min={POIDS_MIN_KG}
            max={POIDS_MAX_KG}
            step={0.1}
            value={poids}
            onChange={(e) => setPoids(e.target.value)}
            className="bg-white dark:bg-neutral-950"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="macro-poids-cible">Poids cible (kg)</Label>
          <Input
            id="macro-poids-cible"
            type="number"
            min={POIDS_MIN_KG}
            max={POIDS_MAX_KG}
            step={0.1}
            value={poidsCible}
            onChange={(e) => setPoidsCible(e.target.value)}
            className="bg-white dark:bg-neutral-950"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="macro-delai">Délai souhaité</Label>
          <select
            id="macro-delai"
            value={delaiMois ?? ''}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10)
              setDelaiMois(Number.isFinite(v) ? v : null)
            }}
            className={cn(
              'flex h-9 w-full rounded-md border border-neutral-200 bg-white px-3 py-1 text-sm shadow-xs',
              'focus-visible:border-amber-600 focus-visible:ring-amber-600/30 focus-visible:ring-[3px] outline-none',
              'dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-50'
            )}
          >
            <option value="" disabled>
              Choisir…
            </option>
            {DELAI_MOIS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="macro-taille">Taille (cm)</Label>
          <Input
            id="macro-taille"
            type="number"
            min={120}
            max={220}
            value={taille}
            onChange={(e) => setTaille(e.target.value)}
            className="bg-white dark:bg-neutral-950"
          />
        </div>
        <div className="space-y-2 sm:col-span-2 sm:max-w-[50%]">
          <Label htmlFor="macro-age">Âge</Label>
          <Input
            id="macro-age"
            type="number"
            min={14}
            max={99}
            value={age}
            onChange={(e) => setAge(e.target.value)}
            className="bg-white dark:bg-neutral-950"
          />
        </div>
      </div>
  )
}
