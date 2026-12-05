import { useEffect, useMemo, useRef, useState, type TouchEvent } from 'react'
import { BlockView } from '../engines/LessonRenderer'
import MicroExerciseView from '../components/MicroExerciseView'
import { buildMicroSteps, MICRO_LABELS } from '../lib/micro'
import { notionById, notionsFor, isNotionDone, type Notion } from '../lib/notions'
import { moduleOf } from '../lib/modules'
import { objectiveById, domainById } from '../lib/content'
import { useProgress } from '../lib/progress'
import { navigate } from '../lib/router'
import { toast } from '../lib/toast'
import { ProgressBar } from '../components/ui'

export default function MicroLesson({ objectiveId, notionId }: { objectiveId: string; notionId?: string }) {
  const { progress, ready, completeNotion, setNotionState, toggleFavorite } = useProgress()
  const notion = useMemo(
    () => (notionId ? notionById(notionId) : notionsFor(objectiveId)[0]),
    [notionId, objectiveId]
  )
  const savedRef = useRef<number | undefined>(notion ? progress.notionState[notion.id]?.microIndex : undefined)
  savedRef.current = notion ? progress.notionState[notion.id]?.microIndex : undefined
  const setterRef = useRef(setNotionState)
  setterRef.current = setNotionState
  const [index, setIndex] = useState(savedRef.current ?? 0)
  const [tools, setTools] = useState(false)
  const touch = useRef<{ x: number; y: number } | null>(null)

  const steps = useMemo(() => (notion ? buildMicroSteps(notion) : []), [notion])
  const o = objectiveById.get(objectiveId)
  const domain = o ? domainById.get(o.domain) : undefined
  const all = notionsFor(objectiveId)
  const idx = all.findIndex((n) => n.id === notion?.id)
  const next: Notion | undefined = all[idx + 1]
  const currentModule = notion ? moduleOf(notion) : undefined
  const nextModule = next ? moduleOf(next) : undefined

  useEffect(() => {
    if (!ready) return
    setIndex(savedRef.current ?? 0)
  }, [notion?.id, objectiveId, ready])

  useEffect(() => {
    if (!ready || !notion) return
    setterRef.current(notion.id, { microIndex: index })
  }, [notion?.id, index, ready])

  const go = (i: number) => setIndex(Math.max(0, Math.min(steps.length, i)))

  const finish = () => {
    if (!notion) return
    completeNotion(objectiveId, notion.id)
    toast('Notion terminée.')
    if (currentModule && (!nextModule || nextModule.id !== currentModule.id)) {
      navigate(`objective/${objectiveId}/recap/${currentModule.id}`)
    } else if (next) navigate(`objective/${objectiveId}/notion/${next.id}`)
    else navigate(`objective/${objectiveId}`)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(index + 1) }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1) }
      if (e.key === 'Escape') navigate(`objective/${objectiveId}`)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, objectiveId, steps.length])

  const onTouchStart = (e: TouchEvent) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }
  const onTouchEnd = (e: TouchEvent) => {
    if (!touch.current) return
    const dx = e.changedTouches[0].clientX - touch.current.x
    const dy = e.changedTouches[0].clientY - touch.current.y
    touch.current = null
    if (Math.abs(dx) < 80 || Math.abs(dx) < Math.abs(dy) * 1.4) return
    if (dx < 0) go(index + 1)
    if (dx > 0) go(index - 1)
  }

  if (!o || !notion || !steps.length) {
    return (
      <div className="content-inner">
        <h1 className="page-title">Notion introuvable</h1>
        <button className="btn" style={{ marginTop: 14 }} onClick={() => navigate(`objective/${objectiveId}`)}>Retour à l'objectif</button>
      </div>
    )
  }

  const step = steps[Math.min(index, steps.length - 1)]
  const finished = index >= steps.length
  const done = isNotionDone(notion.id, progress)
  const progressPct = Math.round((Math.min(index, steps.length) / steps.length) * 100)
  const guided = progress.mode === 'guided'

  return (
    <div className="content-inner micro-screen" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="micro-head">
        <div className="spread small">
          <button className="crumb-link" onClick={() => navigate(`objective/${objectiveId}`)}>← {o.id} · {o.titleFr}</button>
          <span className="mono-sm" style={{ color: domain?.color }}>D{o.domain}</span>
        </div>
        <h1 className="micro-title">{notion.title}</h1>
        <div className="micro-progress-line">
          <span className="faint small">Micro-étape {Math.min(index + 1, steps.length)}/{steps.length}</span>
          <span className="faint small">{MICRO_LABELS[step.kind]}</span>
        </div>
        <ProgressBar value={progressPct} color={domain?.color} />
        {guided ? (
          <>
            <button className="micro-tools-btn" onClick={() => setTools((v) => !v)} title="Outils et options">⋯ Outils</button>
            {tools && (
              <div className="micro-tools">
                <button onClick={() => toggleFavorite(notion.id)}>{progress.favorites.includes(notion.id) ? '★ Retirer des favoris' : '☆ Épingler cette notion'}</button>
                <button onClick={() => navigate(`objective/${objectiveId}/notion/${notion.id}/classic`)}>☰ Vue classique</button>
                <button onClick={() => navigate(`objective/${objectiveId}`)}>← Retour à l'objectif</button>
              </div>
            )}
          </>
        ) : (
          <div className="micro-head-actions">
            <button
              className={`focus-btn fav-btn ${progress.favorites.includes(notion.id) ? 'active' : ''}`}
              onClick={() => toggleFavorite(notion.id)}
            >{progress.favorites.includes(notion.id) ? '★ Favori' : '☆ Favori'}</button>
            <button className="focus-btn" onClick={() => navigate(`objective/${objectiveId}/notion/${notion.id}/classic`)}>☰ Vue classique</button>
          </div>
        )}
      </div>

      {!finished && step.kind === 'visual' && (
        <div className="micro-card fade-in" key={step.id}>
          <div className="micro-kicker">1 · Observer</div>
          <BlockView block={step.block} />
          <p className="faint small">Touchez le schéma pour explorer, puis passez à l'exercice.</p>
          <div className="micro-actions"><button className="btn btn-primary" onClick={() => go(index + 1)}>Exercice →</button></div>
        </div>
      )}

      {!finished && step.kind === 'explain' && (
        <div className="micro-card fade-in" key={step.id}>
          <div className="micro-kicker">Comprendre · une idée à la fois</div>
          <div className="lesson-body micro-body">
            {step.blocks.map((b, i) => <BlockView key={i} block={b} />)}
          </div>
          <div className="micro-actions"><button className="btn btn-primary" onClick={() => go(index + 1)}>Exercice →</button></div>
        </div>
      )}

      {!finished && step.kind === 'interact' && (
        <div className="micro-card fade-in" key={step.id}>
          <MicroExerciseView exercise={step.exercise} guided={guided} onDone={() => go(index + 1)} />
        </div>
      )}

      {finished && (
        <div className="micro-card micro-end fade-in">
          <div className="micro-kicker">Notion terminée</div>
          <h2>{done ? 'Déjà comprise — bien retenu.' : 'Bien joué, notion comprise.'}</h2>
          <p className="faint small">{steps.filter((s) => s.kind === 'interact').length} exercices interactifs dans cette notion.</p>
          <div className="micro-actions">
            {!guided && <button className="btn" onClick={() => go(0)}>↺ Reprendre du début</button>}
            <button className="btn btn-primary" onClick={finish}>{next ? 'Notion suivante →' : 'Terminer l’objectif →'}</button>
          </div>
        </div>
      )}

      {!finished && !guided && (
        <div className="micro-footer">
          <button className="btn btn-sm btn-ghost" disabled={index === 0} onClick={() => go(index - 1)}>← Précédent</button>
          <span className="faint small">Glissez ou utilisez ← →</span>
          <button className="btn btn-sm btn-ghost" onClick={() => go(index + 1)}>Passer →</button>
        </div>
      )}
    </div>
  )
}
