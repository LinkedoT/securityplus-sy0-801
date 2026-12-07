import { useMemo } from 'react'
import { buildSessionQueue, sessionLength } from '../lib/micro'
import { objectiveById } from '../lib/content'
import { progressSentence, weekPlan } from '../lib/learning'
import { useProgress } from '../lib/progress'
import { navigate } from '../lib/router'
import { ProgressBar } from '../components/ui'

export default function TodayView() {
  const { progress, setSessionLength } = useProgress()
  const queue = useMemo(() => buildSessionQueue(progress), [progress])
  const saved = queue[Math.min(progress.sessionCursor, queue.length - 1)]
  const next = queue[Math.min(progress.sessionCursor + 1, queue.length - 1)]
  const objective = saved ? objectiveById.get(saved.objectiveId) : undefined
  const done = Math.min(progress.sessionCursor, queue.length)
  const pct = Math.round((done / Math.max(1, queue.length)) * 100)
  const dueReviews = progress.errors.length
  const examDate = progress.settings.examDate
  const daysLeft = examDate ? Math.max(0, Math.ceil((new Date(`${examDate}T12:00:00`).getTime() - Date.now()) / 86400000)) : null
  const plan = weekPlan(progress)

  const history = useMemo(() => {
    const byDay = new Map<string, number>()
    for (const a of progress.history) {
      const d = a.date.slice(0, 10)
      byDay.set(d, (byDay.get(d) ?? 0) + 1)
    }
    return [...byDay.entries()].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 7)
  }, [progress.history])

  return (
    <div className="content-inner today-screen">
      <div className="hero-session">
        <div className="eyebrow">REPRENEZ LÀ OÙ VOUS VOUS ÊTES ARRÊTÉ</div>
        <h1>Votre session de 10 minutes</h1>
        {saved ? (
          <>
            <div className="hero-chapter">Chapitre {saved.objectiveId} · {objective?.titleFr ?? saved.title}</div>
            <div className="hero-title">{saved.title}</div>
            <div className="hero-meta">
              <span>{saved.type === 'review' ? 'Session de révision' : 'Session de cours'}</span>
              <span>·</span>
              <span>{saved.cards.length} micro-étapes</span>
              <span>·</span>
              <span>Session {progress.sessionCursor + 1}/{queue.length}</span>
            </div>
            <button className="hero-cta" onClick={() => navigate('session')}>▶ Reprendre ma session</button>
            <button className="hero-secondary" onClick={() => navigate(`chapter/${saved.objectiveId}`)}>
              Ou continuer le chapitre {saved.objectiveId} →
            </button>
          </>
        ) : (
          <>
            <div className="hero-title">Toutes les sessions sont terminées.</div>
            <button className="hero-cta" onClick={() => navigate('exam')}>◎ Passer l'examen blanc</button>
          </>
        )}
      </div>

      <div className="today-strip">
        <div className="card">
          <span className="stat-label">Progression du parcours</span>
          <strong>{pct}%</strong>
          <ProgressBar value={pct} />
          <small className="faint">{done} sessions sur {queue.length}</small>
        </div>
        <div className="card">
          <span className="stat-label">Rendez-vous</span>
          <strong>{daysLeft !== null ? `J-${daysLeft}` : 'À planifier'}</strong>
          <small className="faint">{examDate ? `Examen le ${new Date(`${examDate}T12:00:00`).toLocaleDateString('fr-FR')}` : 'Fixez votre date d’examen'}</small>
          {dueReviews > 0 && <small className="today-due">↻ {dueReviews} révision{dueReviews > 1 ? 's' : ''} prête{dueReviews > 1 ? 's' : ''}</small>}
        </div>
        <div className="card">
          <span className="stat-label">Durée d'une session</span>
          <div className="length-picker">
            {([5, 10, 15] as const).map((n) => (
              <button key={n} className={sessionLength(progress) === n ? 'active' : ''} onClick={() => setSessionLength(n)}>{n} min</button>
            ))}
          </div>
          <small className="faint">La file s'adapte immédiatement.</small>
        </div>
      </div>

      <p className="faint small today-sentence">{progressSentence(progress)} {plan.length ? `Objectif de la semaine : ${plan.filter((p) => p.done).length}/${plan.length} notions.` : ''}</p>

      <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <button className="btn btn-sm" onClick={() => navigate('session')}>▣ Session 10 min</button>
        <button className="btn btn-sm" onClick={() => navigate('plan')}>▦ Plan de révision</button>
        <button className="btn btn-sm" onClick={() => navigate('exam')}>◎ Examen blanc</button>
        {next && <span className="faint small">À suivre : {next.title}</span>}
      </div>

      {history.length > 0 && (
        <div className="today-history">
          <div className="section-title" style={{ margin: '22px 0 8px' }}>Votre activité</div>
          {history.map(([date, count]) => (
            <div className="history-row" key={date}>
              <span className="mono-sm">{new Date(`${date}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
              <span>{count} activité{count > 1 ? 's' : ''}</span>
            </div>
          ))}
          <p className="faint small">Aucun record, aucune série — simplement le chemin parcouru.</p>
        </div>
      )}
    </div>
  )
}
