'use client'

import { LignesProgramme } from '@/components/sport/libre/LignesProgramme'
import { enregistrerContenuLibreSeance } from '@/lib/db/lignes-programme'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Pencil } from 'lucide-react'
import { BilanSeance } from '@/components/sport/BilanSeance'
import { MacrosSeanceCard } from '@/components/sport/MacrosSeanceCard'
import { BannerSuggestionGaia } from '@/components/sport/BannerSuggestionGaia'
import { ModaleEditSeance } from '@/components/sport/ModaleEditSeance'
import { ProgrammeVide } from '@/components/sport/ProgrammeVide'
import { AssistantSeance } from '@/components/sport/aide/AssistantSeance'
import { MuscuRessentiEmojis } from '@/components/sport/muscu/MuscuRessentiEmojis'
import { MuscuTypeLieu } from '@/components/sport/muscu/MuscuTypeLieu'
import { Button } from '@/components/ui/button'
import { EXERCICES } from '@/lib/data/exercises'
import { getDernieresCharges } from '@/lib/db/charges'
import { supabase } from '@/lib/supabase'
import { useProgrammesSport } from '@/hooks/useProgrammesSport'
import { adapterSeancePhase } from '@/lib/planning-sport'
import { enregistrerSeanceMuscuComplet } from '@/lib/sport/muscuEnregistrement'
import {
  avecDernierPoids,
  enrichirDepuisCatalog,
  exCatalogVersAdapte,
} from '@/lib/sport/muscuExerciceAdapte'
import { exercicesDepuisCustom, typeMuscuVersPlanning } from '@/lib/sport/muscuCustomMap'
import { POURCENTAGES_GAIA_DEFAUT } from '@/types'
import type {
  LigneSeanceLibre,
  DerniereCharge,
  ExerciceCustom,
  Lieu,
  Phase,
  PourcentagesGaia,
  SeanceAdaptee,
  TypeSeanceMuscle,
  WorkoutMuscuComplet,
} from '@/types'
import { ProgrammeEnTete } from '@/components/sport/ProgrammeEnTete'
import { ListeExercicesMuscu } from '@/components/sport/muscu/ListeExercicesMuscu'

type M = 'normale' | 'gaia'

export function OngletMuscu({
  phase,
  userId,
  date,
  seanceExistante,
  onEnregistre,
  pourcentages = POURCENTAGES_GAIA_DEFAUT,
}: {
  phase: Phase | null
  userId: string
  date: string
  seanceExistante?: WorkoutMuscuComplet | null
  onEnregistre?: () => void
  /** Pourcentages d'ajustement par phase, réglables dans Paramètres > Planning sport */
  pourcentages?: PourcentagesGaia
}) {
  const r = useRouter()
  const edit = !!seanceExistante
  // Plus de type Full body / Upper-Lower à choisir : tous les programmes sont rangés en « full_body ».
  const [typeSeance] = useState<TypeSeanceMuscle>('full_body')
  const [lieu, setLieu] = useState<Lieu>(seanceExistante?.location ?? 'maison')
  const [mode, setMode] = useState<M>('normale')
  const [exercicesFaits, setExercicesFaits] = useState<string[]>(() =>
    seanceExistante ? [...new Set(seanceExistante.sets.map((s) => s.exercise_name))] : []
  )
  const [charges, setCharges] = useState<Record<string, number>>({})
  const [dernieres, setDernieres] = useState<DerniereCharge[]>([])
  const [aide, setAide] = useState(false)
  const [ressenti, setRessenti] = useState<number | null>(seanceExistante?.feeling ?? null)
  const [modale, setModale] = useState(false)

  const prog = useProgrammesSport<ExerciceCustom[]>({
    userId,
    type: typeMuscuVersPlanning(typeSeance),
    lieu,
    lire: (v) => v.exercices ?? null,
    versBase: (exercices) => ({ exercices }),
    versLocal: (exercices) => ({ exercices }),
    messageEnregistre: 'Séance personnalisée enregistrée',
    onCreeVide: () => setModale(true),
  })
  const { variantes, varianteActive, varianteActiveId, pret } = prog
  const custom = prog.contenu
  const [ch, setCh] = useState(false)
  const [lignesFaites, setLignesFaites] = useState<LigneSeanceLibre[]>(() => seanceExistante?.contenu_libre ?? [])
  const pPh = phase ?? 'folliculaire'

  // Voulu : recopie la séance enregistrée dans le formulaire quand elle change
  // (changement de jour ou rechargement), sans écraser les charges saisies.
  useEffect(() => {
    if (!seanceExistante) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setExercicesFaits([])
      setRessenti(null)
      return
    }
    setLieu(seanceExistante.location ?? 'maison')
    setExercicesFaits([...new Set(seanceExistante.sets.map((s) => s.exercise_name))])
    setRessenti(seanceExistante.feeling ?? null)
    const chMap: Record<string, number> = {}
    seanceExistante.sets.forEach((s) => {
      if (s.weight_kg != null) chMap[s.exercise_name] = Number(s.weight_kg)
    })
    setCharges((prev) => ({ ...prev, ...chMap }))
  }, [seanceExistante, date])

  // Plus de séance intégrée : uniquement les exercices du programme créé par l'utilisatrice.
  const list = useMemo(() => exercicesDepuisCustom(custom ?? [], typeSeance, lieu), [custom, typeSeance, lieu])

  const seanceA = useMemo((): SeanceAdaptee | null => {
    if (!list.length) return null
    const b = custom ?? []
    const a = adapterSeancePhase(b, dernieres, pPh, pourcentages)
    return { ...a, exercices: enrichirDepuisCatalog(a.exercices, list) }
  }, [custom, list, dernieres, pPh, pourcentages])

  const normaux = useMemo(() => {
    const m = new Map(dernieres.map((d) => [d.exercise_name, d]))
    return list.map((e) => avecDernierPoids(exCatalogVersAdapte(e), m.get(e.nom)))
  }, [list, dernieres])
  const aff = mode === 'gaia' && seanceA ? seanceA.exercices : normaux
  const enCours = useMemo(() => aff.find((e) => !exercicesFaits.includes(e.nom))?.nom, [aff, exercicesFaits])

  // Dernières charges : affichées en gris clair (placeholder), sans pré-remplir la saisie.
  useEffect(() => {
    let actif = true
    void getDernieresCharges(supabase, userId).then((d) => {
      if (actif) setDernieres(d)
    })
    return () => {
      actif = false
    }
  }, [userId])

  const togg = useCallback((n: string) => {
    setExercicesFaits((f) => (f.includes(n) ? f.filter((y) => y !== n) : [...f, n]))
  }, [])

  const creerVarianteMuscu = (nom: string, exercices: ExerciceCustom[] = []) => prog.creer(nom, exercices)
  const sauvegarderContenuMuscu = prog.sauvegarder

  const assistant = aide ? (
    <AssistantSeance
      contexte={{ sport: 'muscu', type_muscu: typeSeance, lieu }}
      phase={phase}
      libelleValider="Créer ce programme"
      onFermer={() => setAide(false)}
      onUtiliser={async (s, nom) => {
        await creerVarianteMuscu(nom, s.exercices)
        setAide(false)
      }}
    />
  ) : null

  if (!pret) return <p className="text-sm text-muted-foreground">Chargement…</p>
  if (!varianteActive) {
    return (
      <div className="flex flex-col gap-4">
        <MuscuTypeLieu lieu={lieu} phase={phase} onLieu={setLieu} />
        <ProgrammeVide sport={`muscu (${lieu})`} onCreer={(nom) => void creerVarianteMuscu(nom)} onAide={() => setAide(true)} />
        {assistant}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <MuscuTypeLieu lieu={lieu} phase={phase} onLieu={setLieu} />
      <ProgrammeEnTete
        variantes={variantes}
        varianteActive={varianteActive}
        onSelect={(id) => void prog.selectionner(id)}
        onCreer={(nom) => void creerVarianteMuscu(nom)}
        onRenommer={(id, nom) => void prog.renommer(id, nom)}
        onSupprimer={(id) => void prog.supprimer(id)}
        onChangerIntensite={(profil) => void prog.changerIntensite(profil)}
        onAide={() => setAide(true)}
        assistant={assistant}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">💪 {varianteActive.nom}</p>
        <Button type="button" size="sm" variant="outline" onClick={() => setModale(true)} className="shrink-0">
          <Pencil className="mr-1 size-3" /> Modifier
        </Button>
      </div>
      {phase && seanceA ? (
        <BannerSuggestionGaia phase={phase} message={seanceA.messageAdaptation} modeActif={mode} onChangerMode={setMode} />
      ) : null}
      <ListeExercicesMuscu
        exercices={aff}
        exercicesFaits={exercicesFaits}
        charges={charges}
        modeGaia={mode === 'gaia'}
        enCours={enCours}
        phase={phase}
        onToggle={togg}
        onCharge={(nom, c) =>
          setCharges((s) => {
            const n = { ...s }
            if (c == null) delete n[nom]
            else n[nom] = c
            return n
          })
        }
      />

      <LignesProgramme
        key={`${typeSeance}-${lieu}-${varianteActiveId ?? 'defaut'}-${seanceExistante?.id ?? 'nouvelle'}`}
        userId={userId}
        typeSeance={typeMuscuVersPlanning(typeSeance)}
        lieu={lieu}
        varianteId={varianteActiveId}
        sportSuggestions="muscu_libre"
        lignesSeance={seanceExistante?.contenu_libre}
        onFaitesChange={setLignesFaites}
      />
      <MuscuRessentiEmojis ressenti={ressenti} onChange={setRessenti} phase={phase} />
      <BilanSeance exercices={aff} exercicesFaits={exercicesFaits} typeSeance={typeSeance} />
      {userId && pPh ? (
        <MacrosSeanceCard
          typeSeance={typeMuscuVersPlanning(typeSeance)}
          userId={userId}
          phase={pPh}
          workoutId={seanceExistante?.id}
          seanceExistante={seanceExistante ?? null}
        />
      ) : null}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="button" variant="outline" onClick={() => { const n = aff.find((e) => !exercicesFaits.includes(e.nom)); if (n) document.getElementById(`exo-${n.nom.replace(/\s/g, '-')}`)?.scrollIntoView({ block: 'center' }) }}>
          ▶ Mode guidé
        </Button>
        <Button
          className="bg-rose-600 text-white hover:bg-rose-700"
          disabled={ch || (!exercicesFaits.length && !lignesFaites.length)}
          onClick={() => {
            if (!exercicesFaits.length && !lignesFaites.length) {
              toast.message('Coche au moins un exercice ou une ligne perso avant d’enregistrer.')
              return
            }
            setCh(true)
            void enregistrerSeanceMuscuComplet({
              date,
              lieu,
              typeSeance,
              ressenti,
              afficher: aff,
              exercicesFaits,
              charges,
              edit,
              seanceExistante: seanceExistante ?? null,
              // Séance faite uniquement de lignes perso : on crée quand même la séance.
              autoriserSansExercice: lignesFaites.length > 0,
            })
              // Lignes perso cochées, rattachées à la séance juste enregistrée.
              .then(() => enregistrerContenuLibreSeance(supabase, userId, date, 'muscu', lignesFaites, !!seanceExistante?.contenu_libre?.length))
              .then(() => {
                toast.success(edit ? 'Séance mise à jour ! 💪' : 'Séance enregistrée ! 💪')
                setExercicesFaits([])
                onEnregistre?.()
                r.refresh()
              })
              .catch((e: unknown) => {
                const msg = e instanceof Error ? e.message : 'Enregistrement impossible.'
                toast.error(msg)
              })
              .finally(() => setCh(false))
          }}
        >
          {ch ? '…' : edit ? 'Mettre à jour la séance' : 'Enregistrer la séance'}
        </Button>
      </div>
      {!exercicesFaits.length && !lignesFaites.length ? (
        <p className="text-xs text-muted-foreground">Coche les exercices ou les lignes perso que tu as faits pour activer l’enregistrement.</p>
      ) : null}
      {modale ? (
        <ModaleEditSeance
          typeSeance={typeMuscuVersPlanning(typeSeance)}
          lieu={lieu}
          exercicesActuels={custom ?? []}
          exercicesCatalogue={EXERCICES}
          onFermer={() => setModale(false)}
          onSauvegarde={sauvegarderContenuMuscu}
        />
      ) : null}
    </div>
  )
}
