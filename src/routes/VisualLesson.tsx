import { useEffect, useMemo, useState } from 'react'
import { BlockView } from '../engines/LessonRenderer'
import { notionById, notionsFor, isNotionDone, type Notion } from '../lib/notions'
import { objectiveById, domainById } from '../lib/content'
import { useProgress } from '../lib/progress'
import { navigate } from '../lib/router'
import type { QuizQuestion } from '../lib/types'

type Step = 0 | 1 | 2

function MiniQuiz({ question, onPass }: { question: QuizQuestion; onPass: () => void }) {
  const [picked, setPicked] = useState<number | null>(null)
  const [tries, setTries] = useState(0)
  const options = question.options ?? []
  const answers = question.answer ?? []
  const correct = picked !== null && answers.includes(picked)

  useEffect(() => { setPicked(null); setTries(0) }, [question.id])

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
            <button key={i} className={cls} disabled={picked !== null} onClick={() => { setPicked(i); if (answers.includes(i)) onPass() }}>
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
      <button className="btn btn-sm" style={{ marginTop: 12 }} onClick={() => { setPicked(null); setTries((n) => n + 1) }}>
        Recommencer le quiz{tries > 0 ? ` (${tries})` : ''}
      </button>
    </div>
  )
}

export default function VisualLesson({ objectiveId, notionId }: { objectiveId: string; notionId?: string }) {
  const { progress, completeNotion, setLastLocation } = useProgress()
  const [step, setStep] = useState<Step>(0)
  const notion = useMemo(
    () => (notionId ? notionById(notionId) : notionsFor(objectiveId)[0]),
    [notionId, objectiveId]
  )
  const o = objectiveById.get(objectiveId)
  const domain = o ? domainById.get(o.domain) : undefined

  useEffect(() => {
    setStep(0)
  }, [notion?.id, objectiveId])

  useEffect(() => {
    if (!notion) return
    const path = `objective/${objectiveId}/notion/${notion.id}`
    if (progress.lastLocation !== path) setLastLocation(path)
  }, [notion, objectiveId, progress.lastLocation, setLastLocation])

  if (!o || !notion) {
    return (
      <div className="content-inner">
        <h1 className="page-title">Notion introuvable</h1>
        <button className="btn" style={{ marginTop: 14 }} onClick={() => navigate(`objective/${objectiveId}`)}>Retour à l'objectif</button>
      </div>
    )
  }

  const all = notionsFor(objectiveId)
  const idx = all.findIndex((n) => n.id === notion.id)
  const next: Notion | undefined = all[idx + 1]
  const done = isNotionDone(notion.id, progress)

  const finish = () => {
    completeNotion(objectiveId, notion.id)
    if (next) navigate(`objective/${objectiveId}/notion/${next.id}`)
    else navigate(`objective/${objectiveId}`)
  }

  return (
    <div className="content-inner visual-lesson">
      <div className="visual-head">
        <div className="eyebrow" style={{ color: domain?.color }}>
          Domaine {o.domain} · Objectif {o.id} · Notion {idx + 1}/{all.length}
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
        {step === 0 && (
          <>
            <div className="visual-step-kicker">Étape 1 · Observer</div>
            <BlockView block={notion.visual} />
            <div className="visual-actions">
              <button className="btn btn-primary" onClick={() => setStep(1)}>Lire l'explication →</button>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div className="visual-step-kicker">Étape 2 · Comprendre</div>
            <div className="lesson-body">
              {notion.explanation.length ? notion.explanation.map((b, i) => <BlockView key={i} block={b} />)
                : <p>Observez le schéma ci-dessus, puis passez au quiz pour vérifier votre compréhension.</p>}
            </div>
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
                question={notion.quizQuestion}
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

      <div className="visual-footer">
        <button className="btn btn-sm btn-ghost" onClick={() => navigate(`objective/${objectiveId}`)}>← Plan de l'objectif</button>
        <span className="faint small">{all.filter((n) => isNotionDone(n.id, progress)).length} / {all.length} notions étudiées</span>
      </div>
    </div>
  )
}
