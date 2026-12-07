import { useEffect, useMemo, useRef, useState, type TouchEvent } from 'react'
import { BlockView } from '../engines/LessonRenderer'
import MicroExerciseView from '../components/MicroExerciseView'
import { buildSessionQueue } from '../lib/micro'
import { objectiveById } from '../lib/content'
import { useProgress } from '../lib/progress'
import { navigate } from '../lib/router'
import { ProgressBar } from '../components/ui'

export default function SessionView() {
  const { progress, ready, setSessionCursor } = useProgress()
  const sessions = useMemo(() => buildSessionQueue(progress), [progress])
  const savedRef = useRef(progress.sessionCursor)
  savedRef.current = progress.sessionCursor
  const setterRef = useRef(setSessionCursor)
  setterRef.current = setSessionCursor
  const [cursor, setCursor] = useState(savedRef.current)
  const [cardIdx, setCardIdx] = useState(0)
  const [countdown, setCountdown] = useState(5)
  const touch = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    if (!ready) return
    setCursor(savedRef.current)
    setCardIdx(0)
  }, [ready])

  useEffect(() => {
    if (!ready) return
    setterRef.current(cursor)
  }, [cursor, ready])

  useEffect(() => { setCardIdx(0) }, [cursor])

  const current = sessions[cursor]
  const next = sessions[cursor + 1]
  const finishedAll = !current
  const objective = current ? objectiveById.get(current.objectiveId) : undefined
  const card = current?.cards[cardIdx]
  const sessionEnded = current ? cardIdx >= current.cards.length : false

  const nextSession = () => {
    if (cursor + 1 < sessions.length) setCursor(cursor + 1)
    else setCursor(sessions.length)
  }
  const advanceRef = useRef(nextSession)
  advanceRef.current = nextSession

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

  if (!ready) return <div className="content-inner"><h1 className="page-title">Session 10 minutes</h1><p className="faint">Chargement…</p></div>

  const onTouchStart = (e: TouchEvent) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }
  const onTouchEnd = (e: TouchEvent) => {
    if (!touch.current) return
    const dx = e.changedTouches[0].clientX - touch.current.x
    const dy = e.changedTouches[0].clientY - touch.current.y
    const fromEdge = touch.current.x < 42
    touch.current = null
    if (fromEdge && dx > 60) { window.dispatchEvent(new Event('sp801:search')); return }
    if (Math.abs(dx) < 80 || Math.abs(dx) < Math.abs(dy) * 1.4) return
    if (dx < 0 && !sessionEnded) setCardIdx((i) => Math.min(i + 1, Math.max(0, (current?.cards.length ?? 1) - 1)))
    if (dx < 0 && sessionEnded) nextSession()
    if (dx > 0) setCardIdx((i) => Math.max(0, i - 1))
  }

  return (
    <div className="content-inner session-screen" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="session-head">
        <div className="spread small">
          <button className="crumb-link" onClick={() => navigate('')}>← Quitter la session</button>
          <span className="mono-sm">{current ? `Chapitre ${current.objectiveId}` : 'Fin du parcours'}</span>
        </div>
        <h1 className="page-title" style={{ marginTop: 8, fontSize: 22 }}>Session 10 minutes</h1>
        <p className="faint small">
          {finishedAll ? 'Toutes les sessions du programme sont terminées.' : `${current.title} · ${current.cards.filter((c) => c.kind === 'explain').length} explication(s) courte(s) · ${current.cards.filter((c) => c.kind === 'interact').length} exercice(s) · une seule action par écran.`}
        </p>
        <div className="session-queue">
          <span>Session {Math.min(cursor + 1, sessions.length)}/{sessions.length}</span>
          <span>·</span>
          <span>{current ? `Chapitre ${current.objectiveId}` : 'Fin du parcours'}</span>
          <span>·</span>
          <span>{next ? `Suite : ${next.title}` : 'Dernière session'}</span>
        </div>
        <div className="spread faint small" style={{ marginTop: 4 }}>
          <span>{current ? `Micro-étape ${Math.min(cardIdx + 1, current.cards.length)}/${current.cards.length}` : 'Terminé'}</span>
          <span>Glissez pour avancer · bord gauche pour chercher</span>
        </div>
        <ProgressBar value={Math.round((Math.min(cursor, sessions.length) / Math.max(1, sessions.length)) * 100)} />
      </div>

      {!finishedAll && !sessionEnded && card?.kind === 'explain' && (
        <div className="micro-card fade-in" key={`${cursor}-${cardIdx}`}>
          <div className="micro-kicker">Comprendre · {current!.title}</div>
          <div className="lesson-body micro-body">{card.blocks.map((b, i) => <BlockView key={i} block={b} />)}</div>
          <div className="micro-actions"><button className="btn btn-primary" onClick={() => setCardIdx(cardIdx + 1)}>Exercice →</button></div>
        </div>
      )}

      {!finishedAll && !sessionEnded && card?.kind === 'interact' && (
        <div className="micro-card fade-in" key={`${cursor}-${cardIdx}`}>
          <MicroExerciseView
            exercise={card.exercise}
            guided
            onDone={() => setCardIdx(cardIdx + 1)}
          />
        </div>
      )}

      {!finishedAll && sessionEnded && (
        <div className="micro-card micro-end fade-in">
          <div className="micro-kicker">Session terminée</div>
          <h2>{current!.title}</h2>
          <p className="faint small">
            {cursor + 1 < sessions.length
              ? `Session suivante : ${sessions[cursor + 1].title} (chapitre ${sessions[cursor + 1].objectiveId}).`
              : 'C’était la dernière session du programme.'}
          </p>
          <p className="session-countdown">Session suivante dans {countdown} s</p>
          <div className="micro-actions">
            <button className="btn btn-primary" onClick={nextSession}>
              {cursor + 1 < sessions.length ? 'Session suivante →' : 'Terminer le parcours →'}
            </button>
          </div>
        </div>
      )}

      {finishedAll && (
        <div className="micro-card micro-end fade-in">
          <div className="micro-kicker">Parcours terminé</div>
          <h2>Vous avez suivi les {sessions.length} sessions du programme.</h2>
          <p className="faint small">Vous pouvez passer l'examen blanc ou relancer le parcours.</p>
          <div className="micro-actions">
            <button className="btn btn-primary" onClick={() => navigate('exam')}>◎ Examen blanc →</button>
            <button className="btn" onClick={() => setCursor(0)}>↺ Recommencer</button>
          </div>
        </div>
      )}

      {objective && !finishedAll && (
        <button className="help-link" onClick={() => window.dispatchEvent(new Event('sp801:search'))}>🔍 Chercher une info si vous bloquez</button>
      )}
    </div>
  )
}
