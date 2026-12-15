'use client'

import { ChevronLeft, ChevronRight, ShoppingCart, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { BoutonViderSemaine } from './BoutonViderSemaine'

interface BarreOutilsSemaineProps {
  labelSemaine: string
  onPrecedente: () => void
  onSuivante: () => void
  avecIA: boolean
  onAvecIA: (v: boolean) => void
  generant: boolean
  chargement: boolean
  exportant: boolean
  semaineVide: boolean
  onGenerer: () => void
  onCourses: () => void
  onVider: () => Promise<boolean>
}

/** Plan semaine : navigation entre semaines, génération, export vers les courses, vider. */
export function BarreOutilsSemaine(p: BarreOutilsSemaineProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" onClick={p.onPrecedente} aria-label="Semaine précédente">
          <ChevronLeft size={16} />
        </Button>
        <span className="text-sm font-medium min-w-[200px] text-center text-neutral-700 dark:text-neutral-300">{p.labelSemaine}</span>
        <Button variant="outline" size="icon" onClick={p.onSuivante} aria-label="Semaine suivante">
          <ChevronRight size={16} />
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
        <div className="flex items-center gap-1.5">
          <Switch id="plan-semaine-avec-ia" size="sm" checked={p.avecIA} onCheckedChange={p.onAvecIA} />
          <Label htmlFor="plan-semaine-avec-ia" className="text-xs text-neutral-600 dark:text-neutral-400">
            Avec IA
          </Label>
        </div>
        <Button size="sm" onClick={p.onGenerer} disabled={p.generant || p.chargement} className="alimentation-btn-primaire">
          <Sparkles size={14} className="mr-1.5" />
          {p.generant ? 'Génération…' : 'Générer la semaine'}
        </Button>
        <Button size="sm" variant="outline" onClick={p.onCourses} disabled={p.exportant}>
          <ShoppingCart size={14} className="mr-1.5" />
          {p.exportant ? 'Export…' : 'Vers les courses'}
        </Button>
        <BoutonViderSemaine labelSemaine={p.labelSemaine} desactive={p.chargement || p.semaineVide} onVider={p.onVider} />
      </div>
    </div>
  )
}
