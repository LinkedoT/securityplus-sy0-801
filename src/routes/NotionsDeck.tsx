import { useMemo, useState } from 'react'
import { notionsFor, isNotionDone, type Notion } from '../lib/notions'
import {
  objectives,
  objectiveById,
  domainById,
  diagramById,
  simulationById,
} from '../lib/content'
import { useProgress } from '../lib/progress'
import { navigate } from '../lib/router'
import type { Progress } from '../lib/types'

type NotionStatus = 'learn' | 'review' | 'done'
type StatusFilter = 'all' | NotionStatus
type TypeFilter = 'all' | 'diagram' | 'simulation'
type SortMode = 'official' | 'title'

const STATUS_CHIPS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'Toutes' },
  { key: 'learn', label: 'À apprendre' },
  { key: 'review', label: 'À revoir' },
  { key: 'done', label: 'Maîtrisées' },
]

const TYPE_CHIPS: { key: TypeFilter; label: string }[] = [
  { key: 'all', label: 'Tous' },
  { key: 'diagram', label: 'Schémas' },
  { key: 'simulation', label: 'Simulations' },
]

const STATUS_LABEL: Record<NotionStatus, string> = {
  learn: 'À apprendre',
  review: 'À revoir',
  done: '✓ Maîtrisée',
}

function notionStatus(n: Notion, progress: Progress): NotionStatus {
  if (isNotionDone(n.id, progress)) return 'done'
  const quizBest = progress.objectives[n.objectiveId]?.quizBest ?? 0
  return quizBest > 0 ? 'review' : 'learn'
}

function clip(text: string, max = 40): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

/** Deux libellés courts pour l'aperçu : nœuds du schéma, étapes de simulation, ou titre. */
function previewLines(n: Notion): [string, string] {
  const visual = n.visual
  if (visual.type === 'diagram' && visual.diagramId) {
    const diagram = diagramById.get(String(visual.diagramId))
    const nodes = diagram?.nodes ?? []
    if (nodes.length) {
      return [
        clip(nodes[0].label || diagram?.title || n.title),
        clip(nodes[1]?.label || nodes[0].sub || diagram?.title || n.title),
      ]
    }
    if (diagram?.title) return [clip(diagram.title), clip(n.title)]
  }
  if (visual.type === 'simulation' && visual.simId) {
    const sim = simulationById.get(String(visual.simId))
    if (sim?.steps?.length) {
      return [clip(sim.steps[0].label || sim.title), clip(sim.steps[1]?.label || sim.title)]
    }
    if (sim?.title) return [clip(sim.title), clip(n.title)]
  }
  return [clip(n.title), clip(visual.type === 'diagram' ? 'Schéma interactif' : 'Simulation')]
}

export default function NotionsDeck() {
  const { progress } = useProgress()
  const [status, setStatus] = useState<StatusFilter>('all')
  const [type, setType] = useState<TypeFilter>('all')
  const [sort, setSort] = useState<SortMode>('official')

  const all = useMemo(() => objectives.flatMap((o) => notionsFor(o.id)), [])

  const shown = useMemo(() => {
    const list = all.filter((n) => {
      if (status !== 'all' && notionStatus(n, progress) !== status) return false
      if (type !== 'all' && n.visual.type !== type) return false
      return true
    })
    if (sort === 'title') return [...list].sort((a, b) => a.title.localeCompare(b.title, 'fr'))
    return list
  }, [all, progress, status, type, sort])

  const resetFilters = () => {
    setStatus('all')
    setType('all')
    setSort('official')
  }

  const groupLabel = { fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase' } as const

  return (
    <div className="deck-screen">
      <div className="deck-head">
        <div className="eyebrow">BIBLIOTHÈQUE DE NOTIONS</div>
        <h1 className="page-title" style={{ marginTop: 8 }}>Toutes les notions</h1>
        <p className="page-sub">
          {all.length} notions à explorer à travers les {objectives.length} objectifs du programme :
          schémas interactifs et simulations, à votre rythme.
        </p>
      </div>

      <div className="deck-filters">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span className="faint" style={groupLabel}>Statut</span>
          {STATUS_CHIPS.map((chip) => (
            <button
              key={chip.key}
              className={`deck-chip ${status === chip.key ? 'active' : ''}`}
              onClick={() => setStatus(chip.key)}
            >
              {chip.label}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span className="faint" style={groupLabel}>Type</span>
          {TYPE_CHIPS.map((chip) => (
            <button
              key={chip.key}
              className={`deck-chip ${type === chip.key ? 'active' : ''}`}
              onClick={() => setType(chip.key)}
            >
              {chip.label}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span className="faint" style={groupLabel}>Tri</span>
          <button
            className={`deck-chip ${sort === 'official' ? 'active' : ''}`}
            onClick={() => setSort('official')}
          >
            Ordre officiel
          </button>
          <button
            className={`deck-chip ${sort === 'title' ? 'active' : ''}`}
            onClick={() => setSort('title')}
          >
            Titre
          </button>
        </div>
      </div>

      <p className="faint small" style={{ margin: '16px 0 12px' }}>
        {shown.length} notion{shown.length > 1 ? 's' : ''} affichée{shown.length > 1 ? 's' : ''}
      </p>

      {shown.length === 0 ? (
        <div className="deck-empty">
          <p>Aucune notion ne correspond à ces filtres.</p>
          <button className="btn" onClick={resetFilters}>Réinitialiser les filtres</button>
        </div>
      ) : (
        <div className="deck-grid">
          {shown.map((n) => {
            const objective = objectiveById.get(n.objectiveId)
            const domain = objective ? domainById.get(objective.domain) : undefined
            const [lineA, lineB] = previewLines(n)
            const st = notionStatus(n, progress)
            const isDiagram = n.visual.type === 'diagram'
            return (
              <button
                key={n.id}
                className="deck-card"
                style={{ ['--dc' as any]: domain?.color }}
                onClick={() => navigate(`objective/${n.objectiveId}/notion/${n.id}`)}
                title={n.title}
              >
                <div className="deck-preview">
                  <span className="deck-preview-icon">{isDiagram ? '◇' : '▶'}</span>
                  <div className="deck-preview-title">
                    <span>{lineA}</span>
                    <span>{lineB}</span>
                  </div>
                </div>
                <div className="deck-card-title">{n.title}</div>
                <div className="deck-badges">
                  <span className="badge neutral">{objective?.id ?? n.objectiveId}</span>
                  <span className="badge neutral">{isDiagram ? 'Schéma' : 'Simulation'}</span>
                  <span className={`deck-status ${st}`}>{STATUS_LABEL[st]}</span>
                </div>
                <div className="deck-footer">{domain?.fr ?? `Domaine ${objective?.domain ?? ''}`}</div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
