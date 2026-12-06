import { useEffect, useMemo, useRef, useState } from 'react'
import { BlockView } from '../engines/LessonRenderer'
import MicroExerciseView from '../components/MicroExerciseView'
import { sessionsFor } from '../lib/micro'
import { notionsFor } from '../lib/notions'
import { objectiveById, domainById, quizzes, objectives } from '../lib/content'
import { useProgress } from '../lib/progress'
import { navigate } from '../lib/router'
import { ProgressBar } from '../components/ui'

type Phase = 'session' | 'quiz' | 'done'

export default function ChapterView({ objectiveId }: { objectiveId: string }) {
  const { progress, ready, setChapterState, completeNotion, completeChapter } = useProgress()
  const o = objectiveById.get(objectiveId)
  const domain = o ? domainById.get(o.domain) : undefined
  const notions = useMemo(() => notionsFor(objectiveId), [objectiveId])
  const sessions = useMemo(() => notions.map((n) => sessionsFor(n).flat().slice(0, 4)), [notions])
  const questions = useMemo(() => quizzes.find((q) => q.objective === objectiveId)?.questions ?? [], [objectiveId])
  const nextObjective = useMemo(() => {
    const i = objectives.findIndex((x) => x.id === objectiveId)
    return objectives[i + 1]
  }, [objectiveId])

  const saved = progress.chapterState[objectiveId]
  const savedRef = useRef(saved)
  savedRef.current = saved
  const setterRef = useRef(setChapterState)
  setterRef.current = setChapterState
  const [notionIdx, setNotionIdx] = useState(savedRef.current ?? 0)
  const [cardIdx, setCardIdx] = useState(0)
  const [phase, setPhase] = useState<Phase>('session')
  const [qIdx, setQIdx] = useState(0)
  const [score, setScore] = useState(0)

  useEffect(() => {
    if (!ready) return
    setNotionIdx(savedRef.current ?? 0)
    setCardIdx(0)
  }, [objectiveId, ready])

  useEffect(() => {
    if (!ready) return
    setterRef.current(objectiveId, notionIdx)
  }, [objectiveId, notionIdx, ready])

  if (!o) {
    return <div className="content-inner"><h1 className="page-title">Chapitre introuvable</h1><button className="btn" onClick={() => navigate('')}>Retour</button></div>
  }

  const cards = sessions[notionIdx] ?? []
  const notion = notions[notionIdx]
  const card = cards[cardIdx]
  const question = questions[qIdx]
  const total = notions.length

  const finishSession = () => setCardIdx(cards.length)

  const nextSession = () => {
    if (!notion) { setPhase('quiz'); return }
    completeNotion(objectiveId, notion.id)
    if (notionIdx + 1 >= total) setPhase('quiz')
    else { setNotionIdx(notionIdx + 1); setCardIdx(0) }
  }

  const finishQuiz = () => {
    completeChapter(objectiveId)
    setPhase('done')
  }

  const help = () => window.dispatchEvent(new Event('sp801:search'))

  return (
    <div className="content-inner chapter-screen">
      <div className="chapter-head">
        <div className="spread small">
          <button className="crumb-link" onClick={() => navigate('')}>← Quitter le chapitre</button>
          <span className="mono-sm" style={{ color: domain?.color }}>D{o.domain}</span>
        </div>
        <div className="eyebrow" style={{ color: domain?.color, marginTop: 8 }}>CHAPITRE {o.id} · {phase === 'quiz' ? 'QCM FINAL' : 'SESSION 10 MIN'}</div>
        <h1 className="page-title" style={{ fontSize: 22, marginTop: 6 }}>{o.titleFr}</h1>
        {phase === 'session' && (
          <>
            <div className="spread faint small" style={{ marginTop: 8 }}>
              <span>Session {notionIdx + 1}/{total} · {notion?.title}</span>
              <span>Micro-étape {cardIdx + 1}/{cards.length}</span>
            </div>
            <ProgressBar value={Math.round(((notionIdx + (cardIdx + 1) / Math.max(1, cards.length)) / Math.max(1, total)) * 100)} color={domain?.color} />
          </>
        )}
        {phase === 'quiz' && (
          <>
            <div className="spread faint small" style={{ marginTop: 8 }}>
              <span>QCM du chapitre · question {qIdx + 1}/{questions.length}</span>
              <span>{score} bonne{score > 1 ? 's' : ''} réponse{score > 1 ? 's' : ''}</span>
            </div>
            <ProgressBar value={Math.round((qIdx / Math.max(1, questions.length)) * 100)} color={domain?.color} />
          </>
        )}
      </div>

      {phase === 'session' && card && (
        <div className="micro-card fade-in" key={`${notionIdx}-${cardIdx}`}>
          {card.kind === 'explain' && (
            <>
              <div className="micro-kicker">Comprendre · une idée à la fois</div>
              <div className="lesson-body micro-body">{card.blocks.map((b, i) => <BlockView key={i} block={b} />)}</div>
              <div className="micro-actions"><button className="btn btn-primary" onClick={() => setCardIdx(cardIdx + 1)}>Exercice →</button></div>
            </>
          )}
          {card.kind === 'interact' && (
            <MicroExerciseView
              exercise={card.exercise}
              guided
              onDone={cardIdx + 1 >= cards.length ? finishSession : () => setCardIdx(cardIdx + 1)}
            />
          )}
        </div>
      )}

      {phase === 'session' && cardIdx >= cards.length && (
        <div className="micro-card micro-end fade-in">
          <div className="micro-kicker">Session terminée</div>
          <h2>{notion?.title}</h2>
          <p className="faint small">{cards.filter((c) => c.kind === 'interact').length} exercices réalisés dans cette session.</p>
          <div className="micro-actions">
            <button className="btn btn-primary" onClick={nextSession}>
              {notionIdx + 1 >= total ? 'Passer au QCM final →' : 'Session suivante →'}
            </button>
          </div>
        </div>
      )}

      {phase === 'quiz' && question && (
        <div className="micro-card fade-in" key={question.id}>
          <MicroExerciseView
            exercise={{ kind: 'quiz', question }}
            guided
            onResult={(ok) => { if (ok) setScore((s) => s + 1) }}
            onDone={qIdx + 1 >= questions.length ? finishQuiz : () => setQIdx(qIdx + 1)}
          />
          <button className="help-link" onClick={help}>🔍 Chercher une info si vous bloquez</button>
        </div>
      )}

      {phase === 'quiz' && !question && (
        <div className="micro-card micro-end"><h2>Aucun QCM disponible pour ce chapitre.</h2><div className="micro-actions"><button className="btn btn-primary" onClick={finishQuiz}>Terminer →</button></div></div>
      )}

      {phase === 'done' && (
        <div className="micro-card micro-end fade-in">
          <div className="micro-kicker">Chapitre terminé</div>
          <h2>{questions.length ? `${score}/${questions.length} bonnes réponses au QCM final.` : 'Chapitre terminé.'}</h2>
          <p className="faint small">Le prochain chapitre commence quand vous êtes prêt.</p>
          <div className="micro-actions">
            {nextObjective && (
              <button className="btn btn-primary" onClick={() => { setChapterState(objectiveId, 0); navigate(`chapter/${nextObjective.id}`) }}>
                Chapitre suivant →
              </button>
            )}
            <button className="btn" onClick={() => navigate('')}>Retour à mon parcours</button>
          </div>
        </div>
      )}

      {phase === 'session' && (
        <button className="help-link" onClick={help}>🔍 Chercher une info si vous bloquez</button>
      )}
    </div>
  )
}
