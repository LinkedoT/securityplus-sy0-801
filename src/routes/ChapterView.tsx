import { useEffect, useMemo, useRef, useState } from 'react'
import { BlockView } from '../engines/LessonRenderer'
import MicroExerciseView from '../components/MicroExerciseView'
import { buildSessionQueue } from '../lib/micro'
import { objectiveById, domainById, quizzes, objectives } from '../lib/content'
import { useProgress } from '../lib/progress'
import { navigate } from '../lib/router'
import { ProgressBar } from '../components/ui'

type Phase = 'session' | 'quiz' | 'done'

export default function ChapterView({ objectiveId }: { objectiveId: string }) {
  const { progress, ready, setSessionCursor, completeNotion, completeChapter } = useProgress()
  const o = objectiveById.get(objectiveId)
  const domain = o ? domainById.get(o.domain) : undefined
  const all = useMemo(() => buildSessionQueue(progress), [progress])
  const sessions = useMemo(() => all.filter((s) => s.objectiveId === objectiveId && s.type === 'course'), [all, objectiveId])
  const chapterStart = useMemo(() => all.findIndex((s) => s.objectiveId === objectiveId && s.type === 'course'), [all, objectiveId])
  const questions = useMemo(() => quizzes.find((q) => q.objective === objectiveId)?.questions ?? [], [objectiveId])
  const nextObjective = useMemo(() => {
    const i = objectives.findIndex((x) => x.id === objectiveId)
    return objectives[i + 1]
  }, [objectiveId])

  const savedRef = useRef(progress.sessionCursor)
  savedRef.current = progress.sessionCursor
  const setterRef = useRef(setSessionCursor)
  setterRef.current = setSessionCursor
  const [cursor, setCursor] = useState(savedRef.current)
  const [cardIdx, setCardIdx] = useState(0)
  const [phase, setPhase] = useState<Phase>('session')
  const [qIdx, setQIdx] = useState(0)
  const [score, setScore] = useState(0)
  const [countdown, setCountdown] = useState(5)

  useEffect(() => {
    if (!ready) return
    const start = chapterStart < 0 ? 0 : chapterStart
    const end = start + Math.max(0, sessions.length - 1)
    setCursor(Math.min(Math.max(savedRef.current, start), end))
    setCardIdx(0)
  }, [objectiveId, ready, chapterStart, sessions.length])

  useEffect(() => {
    if (!ready) return
    setterRef.current(cursor)
  }, [cursor, ready])

  const notionIdx = Math.max(0, Math.min(cursor - chapterStart, sessions.length - 1))
  const current = sessions[notionIdx]
  const cards = current?.cards ?? []
  const notionId = current?.notionId
  const card = cards[cardIdx]
  const question = questions[qIdx]
  const total = sessions.length
  const chapterEnd = chapterStart + Math.max(0, total - 1)

  const finishSession = () => setCardIdx(cards.length)

  const nextSession = () => {
    if (!notionId) { setPhase('quiz'); return }
    completeNotion(objectiveId, notionId)
    if (cursor >= chapterEnd) setPhase('quiz')
    else { setCursor(cursor + 1); setCardIdx(0) }
  }

  const sessionEnded = phase === 'session' && cardIdx >= cards.length
  const advanceRef = useRef(() => {})
  advanceRef.current = () => {
    if (cursor >= chapterEnd) setPhase('quiz')
    else { setCursor(cursor + 1); setCardIdx(0) }
  }
  useEffect(() => {
    if (!sessionEnded) return
    setCountdown(5)
    const t = window.setInterval(() => setCountdown((c) => {
      if (c <= 1) { window.clearInterval(t); advanceRef.current(); return 0 }
      return c - 1
    }), 1000)
    return () => window.clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionEnded, cursor])

  if (!o) {
    return <div className="content-inner"><h1 className="page-title">Chapitre introuvable</h1><button className="btn" onClick={() => navigate('')}>Retour</button></div>
  }

  const finishQuiz = () => {
    completeChapter(objectiveId)
    if (nextObjective) {
      const nextStart = all.findIndex((s) => s.objectiveId === nextObjective.id && s.type === 'course')
      if (nextStart >= 0) setCursor(nextStart)
    }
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
              <span>Session {notionIdx + 1}/{total} · {current?.title}</span>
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
          <h2>{current?.title}</h2>
          <p className="faint small">{cards.filter((c) => c.kind === 'interact').length} exercices réalisés dans cette session.</p>
          <p className="session-countdown">Session suivante dans {countdown} s</p>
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
              <button className="btn btn-primary" onClick={() => navigate(`chapter/${nextObjective.id}`)}>
                Chapitre suivant →
              </button>
            )}
            <button className="btn" onClick={() => window.print()}>🖨 Imprimer ma fiche</button>
            <button className="btn" onClick={() => navigate('')}>Retour à mon parcours</button>
          </div>
          <div className="print-sheet">
            <h1>Chapitre {o.id} — {o.titleFr}</h1>
            <p><strong>Référence :</strong> CompTIA Security+ SY0-801 §{o.id}</p>
            <p>{o.summary}</p>
            <h2>Les notions à retenir</h2>
            <ol>
              {sessions.map((s) => (
                <li key={s.notionId}>
                  <strong>{s.title}</strong>
                  <span> — {s.cards.filter((c) => c.kind === 'explain').flatMap((c) => c.blocks).filter((b) => b.type === 'p').map((b) => String(b.text ?? '').replace(/\*\*/g, '')).join(' ').slice(0, 220)}</span>
                </li>
              ))}
            </ol>
            <h2>Vocabulaire officiel</h2>
            <ul>
              {sessions.flatMap((s) => s.cards.filter((c) => c.kind === 'explain').flatMap((c) => c.blocks)).filter((b) => b.type === 'term').map((b, i) => (
                <li key={i}><strong>{String(b.en ?? '')}</strong> — {String(b.fr ?? '')}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {phase === 'session' && (
        <button className="help-link" onClick={help}>🔍 Chercher une info si vous bloquez</button>
      )}
    </div>
  )
}
