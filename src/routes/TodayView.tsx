import { objectiveById, domainById } from '../lib/content'
import { isNotionDone, notionsFor } from '../lib/notions'
import { phaseOf, progressSentence, weekPlan } from '../lib/learning'
import { useProgress } from '../lib/progress'
import { navigate } from '../lib/router'
import { ProgressBar } from '../components/ui'

export default function TodayView({ onExplore }: { onExplore: () => void }) {
  const { progress } = useProgress()
  const sentence = progressSentence(progress)
  const nextObjective = objectiveById.get(
    (progress.lastLocation?.split('/')[1]) ?? ''
  )
  const nextNotion = nextObjective
    ? notionsFor(nextObjective.id).find((n) => !isNotionDone(n.id, progress)) ?? notionsFor(nextObjective.id)[0]
    : undefined
  const firstObjective = [...progress.recent].map((id) => objectiveById.get(id.split('-')[0])).find(Boolean)
    ?? { id: '1.1', titleFr: 'Concepts et contrôles', domain: 1 }
  const activeObjective = nextNotion ? objectiveById.get(nextNotion.objectiveId) ?? firstObjective : firstObjective as NonNullable<typeof firstObjective>
  const domain = domainById.get(activeObjective.domain)
  const plan = weekPlan(progress)
  const doneToday = plan.filter((w) => w.done).length

  return (
    <div className="content-inner today-screen">
      <div className="eyebrow">VOTRE PARCOURS · ÉTAPE {phaseOf(activeObjective.domain).id}/3 · {phaseOf(activeObjective.domain).name}</div>
      <h1 className="page-title" style={{ marginTop: 8 }}>Aujourd'hui</h1>
      <p className="page-sub">{sentence}</p>

      <div className="today-grid">
        <section className="card today-main">
          <div className="eyebrow" style={{ color: domain?.color }}>À FAIRE MAINTENANT</div>
          {nextNotion ? (
            <>
              <div className="today-preview" style={{ ['--dc' as any]: domain?.color }}>
                <span>{nextNotion.visual.type === 'diagram' ? '◇' : '▶'}</span>
                <small>{nextNotion.visual.type === 'diagram' ? 'Schéma interactif' : 'Simulation'}</small>
              </div>
              <h2 style={{ fontSize: 18, margin: '14px 0 6px' }}>{nextNotion.title}</h2>
              <p className="faint small">Objectif {nextNotion.objectiveId} · {activeObjective.titleFr}</p>
              {(() => {
                const saved = progress.notionState[nextNotion.id]
                if (!saved || saved.step <= 0) return null
                return <p className="today-resume">↳ Reprise à l'étape {saved.step + 1} · {['Visuel', 'Explication', 'Quiz'][saved.step]}</p>
              })()}
              <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate(`objective/${nextNotion.objectiveId}/notion/${nextNotion.id}`)}>
                {progress.notionState[nextNotion.id]?.step ? 'Reprendre →' : 'Continuer →'}
              </button>
            </>
          ) : (
            <>
              <h2 style={{ fontSize: 18, margin: '14px 0 6px' }}>Tout est terminé</h2>
              <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('exam')}>Passer l'examen blanc →</button>
            </>
          )}
        </section>

        <section className="card today-progress">
          <div className="eyebrow">PROGRESSION DU JOUR</div>
          <div className="today-stat">{doneToday}<span>/ {plan.length} notions de la semaine</span></div>
          <ProgressBar value={plan.length ? Math.round((doneToday / plan.length) * 100) : 0} color={domain?.color} />
          <p className="faint small" style={{ marginTop: 12 }}>Avancez à votre rythme : une notion suffit pour progresser.</p>
          <div className="row" style={{ marginTop: 12, gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-sm btn-primary" onClick={() => navigate('session')}>▣ Session 10 min</button>
            <button className="btn btn-sm" onClick={() => navigate('plan')}>▦ Plan de révision</button>
            <button className="btn btn-sm" onClick={() => navigate('exam')}>◎ Examen blanc</button>
          </div>
        </section>
      </div>

      <div className="section-title" style={{ marginTop: 26, marginBottom: 10 }}>Objectif de la semaine</div>
      <div className="today-plan">
        {plan.map((w) => (
          <button
            key={w.notionId}
            className={`today-plan-row ${w.done ? 'done' : ''}`}
            onClick={() => navigate(`objective/${w.objectiveId}/notion/${w.notionId}`)}
          >
            <span className="mono-sm">{new Date(w.date).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })}</span>
            <span className="today-plan-title">{w.title}</span>
            <span className="faint small">{w.objectiveId}</span>
            <span className="today-plan-check">{w.done ? '✓' : '→'}</span>
          </button>
        ))}
      </div>

      <button className="btn btn-ghost" style={{ marginTop: 24 }} onClick={onExplore}>
        Explorer tout le programme (carte, domaines, notions) →
      </button>
    </div>
  )
}
