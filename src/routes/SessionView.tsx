import { useEffect, useMemo, useRef, useState } from 'react'
import { BlockView } from '../engines/LessonRenderer'
import MicroExerciseView from '../components/MicroExerciseView'
import { allSessions } from '../lib/micro'
import { objectiveById } from '../lib/content'
import { useProgress } from '../lib/progress'
import { navigate } from '../lib/router'
import { ProgressBar } from '../components/ui'

export default function SessionView() {
  const { progress, ready, setSessionCursor } = useProgress()
  const sessions = useMemo(() => allSessions(), [])
  const savedRef = useRef(progress.sessionCursor)
  savedRef.current = progress.sessionCursor
  const setterRef = useRef(setSessionCursor)
  setterRef.current = setSessionCursor
  const [cursor, setCursor] = useState(savedRef.current)
  const [cardIdx, setCardIdx] = useState(0)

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

  if (!ready) return <div className="content-inner"><h1 className="page-title">Session 10 minutes</h1><p className="faint">Chargement…</p></div>

  const current = sessions[cursor]
  const finishedAll = !current
  const objective = current ? objectiveById.get(current.objectiveId) : undefined
  const card = current?.cards[cardIdx]
  const sessionEnded = current ? cardIdx >= current.cards.length : false

  const nextSession = () => {
    if (cursor + 1 < sessions.length) setCursor(cursor + 1)
    else setCursor(sessions.length)
  }

  return (
    <div className="content-inner session-screen">
      <div className="session-head">
        <div className="spread small">
          <button className="crumb-link" onClick={() => navigate('')}>← Quitter la session</button>
          <span className="mono-sm">{current ? `Chapitre ${current.objectiveId}` : 'Fin du parcours'}</span>
        </div>
        <h1 className="page-title" style={{ marginTop: 8, fontSize: 22 }}>Session 10 minutes</h1>
        <p className="faint small">
          {finishedAll ? 'Toutes les sessions du programme sont terminées.' : `${current.title} · 2 explications courtes · 2 exercices · une seule action par écran.`}
        </p>
        <div className="spread faint small" style={{ marginTop: 8 }}>
          <span>Session {Math.min(cursor + 1, sessions.length)}/{sessions.length}</span>
          <span>{current ? `Micro-étape ${Math.min(cardIdx + 1, current.cards.length)}/${current.cards.length}` : 'Terminé'}</span>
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
