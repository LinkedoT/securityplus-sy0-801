import { useEffect, useMemo, useRef, useState, type TouchEvent } from 'react'
import { BlockView } from '../engines/LessonRenderer'
import { notionById, notionsFor, isNotionDone, type Notion } from '../lib/notions'
import { moduleOf } from '../lib/modules'
import { relatedNotions } from '../lib/links'
import { toast } from '../lib/toast'
import { objectiveById, domainById } from '../lib/content'
import { useProgress } from '../lib/progress'
import { navigate } from '../lib/router'
import type { QuizQuestion } from '../lib/types'

type Step = 0 | 1 | 2

const TIPS = [
  'Touchez le schéma pour explorer ses zones et révéler les étiquettes.',
  'Les mots-clés officiels sont surlignés : touchez-en un pour voir sa définition.',
  'Répondez au quiz autant de fois que nécessaire — aucune pénalité.',
]

function MiniQuiz({ question, onPass, picked, onPicked }: {
  question: QuizQuestion
  onPass: () => void
  picked: number | null
  onPicked: (n: number | null) => void
}) {
  const [tries, setTries] = useState(0)
  const options = question.options ?? []
  const answers = question.answer ?? []
  const correct = picked !== null && answers.includes(picked)

  return (
    <div className="visual-quiz">
      <div className="visual-step-kicker">Étape 3 · Vérifier la compréhension</div>
      <h3>{question.q}</h3>
      <div className="stack-sm">
        {options.map((opt, i) => {
          let cls = 'visual-opt'
          if (picked !== null) {
            if (answers.includes(i)) cls += ' correct'
            else if (i === picked) cls += ' wrong'
          }
          return (
            <button key={i} className={cls} disabled={picked !== null} onClick={() => { onPicked(i); if (answers.includes(i)) onPass() }}>
              <span className="visual-opt-letter">{String.fromCharCode(65 + i)}</span>
              <span>{opt}</span>
            </button>
          )
        })}
      </div>
      {picked !== null && (
        <div className={`visual-feedback ${correct ? 'ok' : 'bad'}`}>
          <strong>{correct ? 'Correct. ' : 'Pas tout à fait. '}</strong>
          {question.explain}
        </div>
      )}
      <button className="btn btn-sm" style={{ marginTop: 12 }} onClick={() => { onPicked(null); setTries((n) => n + 1) }}>
        Recommencer le quiz{tries > 0 ? ` (${tries})` : ''}
      </button>
    </div>
  )
}

export default function VisualLesson({
  objectiveId,
  notionId,
  focusMode,
  onToggleFocus,
}: {
  objectiveId: string
  notionId?: string
  focusMode: boolean
  onToggleFocus: () => void
}) {
  const { progress, ready, completeNotion, setLastLocation, toggleFavorite, pushRecent, setTutorialDone, setNotionState } = useProgress()
  const notion = useMemo(
    () => (notionId ? notionById(notionId) : notionsFor(objectiveId)[0]),
    [notionId, objectiveId]
  )
  const saved = notion ? progress.notionState[notion.id] : undefined
  const savedRef = useRef(saved)
  savedRef.current = saved
  const setNotionStateRef = useRef(setNotionState)
  setNotionStateRef.current = setNotionState
  const [step, setStep] = useState<Step>(() => ((savedRef.current?.step ?? 0) as Step))
  const [picked, setPicked] = useState<number | null>(savedRef.current?.picked ?? null)
  const [revealed, setRevealed] = useState(savedRef.current?.revealed ?? false)
  const [tip, setTip] = useState(0)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const o = objectiveById.get(objectiveId)
  const domain = o ? domainById.get(o.domain) : undefined
  const all = notionsFor(objectiveId)
  const idx = all.findIndex((n) => n.id === notion?.id)
  const next: Notion | undefined = all[idx + 1]
  const prev: Notion | undefined = all[idx - 1]

  useEffect(() => {
    if (!ready) return
    const s = savedRef.current
    setStep(((s?.step ?? 0) as Step))
    setPicked(s?.picked ?? null)
    setRevealed(s?.revealed ?? false)
  }, [notion?.id, objectiveId, ready])

  useEffect(() => {
    if (!ready || !notion) return
    setNotionStateRef.current(notion.id, { step, picked, revealed })
  }, [notion?.id, step, picked, revealed, ready])

  useEffect(() => {
    if (!notion) return
    const path = `objective/${objectiveId}/notion/${notion.id}`
    if (progress.lastLocation !== path) setLastLocation(path)
    if (progress.recent[0] !== notion.id) pushRecent(notion.id)
  }, [notion, objectiveId, progress.lastLocation, progress.recent, setLastLocation, pushRecent])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return
      if (e.key === '1') setStep(0)
      if (e.key === '2') setStep(1)
      if (e.key === '3') setStep(2)
      if ((e.key === 'ArrowRight' || e.key.toLowerCase() === 'k') && next) navigate(`objective/${objectiveId}/notion/${next.id}`)
      if ((e.key === 'ArrowLeft' || e.key.toLowerCase() === 'j') && prev) navigate(`objective/${objectiveId}/notion/${prev.id}`)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, objectiveId])

  if (!o || !notion) {
    return (
      <div className="content-inner">
        <h1 className="page-title">Notion introuvable</h1>
        <button className="btn" style={{ marginTop: 14 }} onClick={() => navigate(`objective/${objectiveId}`)}>Retour à l'objectif</button>
      </div>
    )
  }

  const done = isNotionDone(notion.id, progress)

  const currentModule = moduleOf(notion)
  const nextModule = next ? moduleOf(next) : undefined
  const related = relatedNotions(notion, 3)
  const vocab = notion.explanation.filter((b) => b.type === 'term')
  const recallQuestion = notion.quizQuestion?.q
    ?? notion.checks.find((b) => b.type === 'check')?.q
    ?? `Qu'avez-vous retenu de « ${notion.title} » ?`

  const finish = () => {
    completeNotion(objectiveId, notion.id)
    if (currentModule && (!nextModule || nextModule.id !== currentModule.id)) {
      navigate(`objective/${objectiveId}/recap/${currentModule.id}`)
    } else if (next) {
      navigate(`objective/${objectiveId}/notion/${next.id}`)
    } else {
      navigate(`objective/${objectiveId}`)
    }
  }

  const copyLink = async () => {
    const url = window.location.href
    const fallback = () => {
      const ta = document.createElement('textarea')
      ta.value = url
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.focus()
      ta.select()
      const ok = document.execCommand('copy')
      ta.remove()
      return ok
    }
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(url)
      else if (!fallback()) throw new Error('copy failed')
      toast('Lien de la notion copié.')
    } catch {
      try { if (fallback()) toast('Lien de la notion copié.') }
      catch { toast('Copie indisponible — utilisez la barre d’adresse.') }
    }
  }

  const onTouchStart = (e: TouchEvent) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  }
  const onTouchEnd = (e: TouchEvent) => {
    if (!touch.current) return
    const dx = e.changedTouches[0].clientX - touch.current.x
    const dy = e.changedTouches[0].clientY - touch.current.y
    touch.current = null
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.4) return
    if (dx < 0 && next) navigate(`objective/${objectiveId}/notion/${next.id}`)
    if (dx > 0 && prev) navigate(`objective/${objectiveId}/notion/${prev.id}`)
  }

  return (
    <div className="content-inner visual-lesson" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="visual-head">
        <div className="position-map">
          <button onClick={() => navigate(`domain/${o.domain}`)} style={{ color: domain?.color }}>
            D{o.domain} · {domain?.short ?? domain?.fr}
          </button>
          <span>›</span>
          <button onClick={() => navigate(`objective/${o.id}`)}>{o.id}</button>
          <span>›</span>
          <button onClick={() => navigate(`objective/${o.id}/recap/${currentModule?.id ?? ''}`)}>
            M{currentModule?.index ?? 1} · {currentModule?.title}
          </button>
          <span>›</span>
          <strong>N{idx + 1}/{all.length}</strong>
        </div>
        <div className="visual-head-actions">
          <button
            className={`focus-btn fav-btn ${progress.favorites.includes(notion.id) ? 'active' : ''}`}
            onClick={() => toggleFavorite(notion.id)}
            title="Épingler cette notion"
          >
            {progress.favorites.includes(notion.id) ? '★ Favori' : '☆ Favori'}
          </button>
          <button className="focus-btn" onClick={copyLink} title="Copier le lien de cette notion">⧉ Copier le lien</button>
          <button className="focus-btn" onClick={() => navigate(`objective/${objectiveId}/notion/${notion.id}`)} title="Micro-cours interactif">▣ Micro-cours</button>
          <button className="focus-btn" onClick={onToggleFocus} title="Mode focus">
            {focusMode ? '✕ Quitter' : '◎ Mode focus'}
          </button>
        </div>
        <div className="exam-why">
          <span className="tag">SY0-801 §{o.id}</span>
          {o.summary}
        </div>
        <h1 className="page-title">{notion.title}</h1>
        <div className="visual-tabs">
          {['Visuel', 'Explication', 'Quiz'].map((label, i) => (
            <button key={label} className={`visual-tab ${step === i ? 'active' : ''}`} onClick={() => setStep(i as Step)}>
              <span>{i + 1}</span> {label}
            </button>
          ))}
        </div>
      </div>

      <div className="visual-card fade-in" key={`${notion.id}-${step}`}>
        {!progress.tutorialDone && tip === step && tip < TIPS.length && (
          <div className="tutorial-tip">
            <span className="tutorial-badge">ASTUCE {tip + 1}/3</span>
            <span>{TIPS[tip]}</span>
            <button
              className="btn btn-sm btn-primary"
              onClick={() => { if (tip === TIPS.length - 1) setTutorialDone(); setTip((n) => n + 1) }}
            >
              Compris →
            </button>
            <button className="tutorial-skip" onClick={() => { setTutorialDone(); setTip(TIPS.length) }}>Passer</button>
          </div>
        )}
        {step === 0 && (
          <>
            <div className="visual-step-kicker">Étape 1 · Observer</div>
            <BlockView block={notion.visual} />
            <div className="visual-actions">
              <button className="btn btn-primary" onClick={() => setStep(1)}>Lire l'explication →</button>
            </div>
          </>
        )}

        {step === 1 && !revealed && (
          <div className="recall-gate">
            <div className="visual-step-kicker">Étape 2 · Rappel actif</div>
            <div className="recall-mark">?</div>
            <h3>{recallQuestion}</h3>
            <p className="faint small">Répondez mentalement ou à voix haute avant de lire. C'est le fait de chercher la réponse qui la fait retenir — pas la relecture.</p>
            <div className="visual-actions">
              <button className="btn" onClick={() => setStep(0)}>← Revoir le schéma</button>
              <button className="btn btn-primary" onClick={() => setRevealed(true)}>Révéler l'explication →</button>
            </div>
          </div>
        )}

        {step === 1 && revealed && (
          <>
            <div className="spread" style={{ marginBottom: 10 }}>
              <div className="visual-step-kicker">Étape 2 · Comprendre</div>
              <button className="btn btn-sm btn-ghost" onClick={() => setRevealed(false)}>↺ Rejouer le rappel</button>
            </div>
            <div className="lesson-body">
              {notion.explanation.length ? notion.explanation.map((b, i) => <BlockView key={i} block={b} />)
                : <p>Observez le schéma ci-dessus, puis passez au quiz pour vérifier votre compréhension.</p>}
            </div>
            {vocab.length > 0 && (
              <div className="vocab-block">
                <div className="section-title" style={{ marginBottom: 8 }}>Mots-clés à retenir</div>
                <div className="vocab-grid">
                  {vocab.slice(0, 5).map((b, i) => (
                    <div className="vocab-card" key={i}>
                      <strong>{String(b.en ?? '')}</strong>
                      <span>{String(b.fr ?? '')}</span>
                      {b.field && <small>{String(b.field)}</small>}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="visual-actions">
              <button className="btn" onClick={() => setStep(0)}>← Revoir le schéma</button>
              <button className="btn btn-primary" onClick={() => setStep(2)}>Passer au quiz →</button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="visual-step-kicker">Étape 3 · Vérifier la compréhension</div>
            {notion.checks.length ? (
              <div className="lesson-body">
                {notion.checks.map((b, i) => <BlockView key={i} block={b} />)}
              </div>
            ) : notion.quizQuestion ? (
              <MiniQuiz
                key={notion.quizQuestion.id}
                question={notion.quizQuestion}
                picked={picked}
                onPicked={setPicked}
                onPass={() => undefined}
              />
            ) : (
              <p>Cette notion ne comporte pas encore de question. Vous pouvez la revoir ou passer à la suivante.</p>
            )}
            <div className="visual-actions">
              <button className="btn" onClick={() => setStep(1)}>← Relire</button>
              <button className="btn btn-primary" onClick={finish}>
                {done ? 'Notion suivante →' : next ? 'Notion suivante →' : 'Terminer l’objectif →'}
              </button>
            </div>
          </>
        )}
      </div>

      {related.length > 0 && (
        <div className="related-block">
          <div className="section-title" style={{ marginBottom: 8 }}>Voir aussi</div>
          <div className="related-grid">
            {related.map((r) => (
              <button
                key={r.notion.id}
                className="related-card"
                onClick={() => navigate(`objective/${r.objectiveId}/notion/${r.notion.id}`)}
              >
                <span className="mono-sm">{r.objectiveId}</span>
                <strong>{r.notion.title}</strong>
                <small>Lien : {r.shared}</small>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="visual-footer">
        <button className="btn btn-sm btn-ghost" onClick={() => navigate(`objective/${objectiveId}`)}>← Plan de l'objectif</button>
        <span className="faint small swipe-hint">Glissez ou utilisez ← → pour changer de notion · {all.filter((n) => isNotionDone(n.id, progress)).length}/{all.length} étudiées</span>
      </div>
    </div>
  )
}
