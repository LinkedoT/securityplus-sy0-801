import { useMemo, useState } from 'react'
import { buildReviewPlan, PLAN_LABELS } from '../lib/reviewPlan'
import { useProgress } from '../lib/progress'
import { navigate } from '../lib/router'
import { toast } from '../lib/toast'

const KIND_ICON = { error: '!', review: '↻', new: '◇' } as const

export default function ReviewPlanView() {
  const { progress, markReviewed } = useProgress()
  const plan = useMemo(() => buildReviewPlan(progress), [progress])
  const [week, setWeek] = useState(0)
  const weeks = Math.ceil(plan.days.length / 7)
  const visible = plan.days.slice(week * 7, week * 7 + 7)
  const remaining = Math.max(0, Math.ceil((new Date(`${plan.examDate}T12:00:00`).getTime() - Date.now()) / 86400000))

  const open = (item: typeof plan.days[0]['items'][0]) => {
    if (!item.notionId) { navigate(`objective/${item.objectiveId}`); return }
    if (item.kind !== 'new') {
      markReviewed(item.notionId, item.objectiveId)
      toast('Notion marquée comme revue. Cycle de révision relancé.')
    }
    navigate(`objective/${item.objectiveId}/notion/${item.notionId}`)
  }

  return (
    <div className="content-inner plan-screen">
      <div className="eyebrow">PLAN DE RÉVISION · JUSQU'À L'EXAMEN</div>
      <h1 className="page-title" style={{ marginTop: 8 }}>Votre plan de révision</h1>
      <p className="page-sub">Les notions à découvrir et celles à revoir sont réparties automatiquement, avec des rappels à J+1, J+3 et J+7.</p>

      <div className="plan-stats">
        <div className="card"><span className="stat-label">Date d'examen</span><strong>{new Date(`${plan.examDate}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</strong></div>
        <div className="card"><span className="stat-label">Jours restants</span><strong>{remaining}</strong></div>
        <div className="card"><span className="stat-label">Tâches planifiées</span><strong>{plan.total}</strong></div>
      </div>

      <div className="plan-pager">
        <button className="btn btn-sm btn-primary" onClick={() => navigate('session')}>▣ Session 10 min</button>
        <button className="btn btn-sm" disabled={week === 0} onClick={() => setWeek((w) => w - 1)}>← Semaine précédente</button>
        <span className="small faint">Semaine {week + 1} / {weeks}</span>
        <button className="btn btn-sm" disabled={week >= weeks - 1} onClick={() => setWeek((w) => w + 1)}>Semaine suivante →</button>
      </div>

      <div className="plan-grid">
        {visible.map((day) => (
          <section className={`plan-day ${day.date === new Date().toISOString().slice(0, 10) ? 'today' : ''}`} key={day.date}>
            <div className="plan-day-head">
              <strong>{new Date(`${day.date}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' })}</strong>
              <span className="badge neutral">{day.items.length}</span>
            </div>
            <div className="stack-sm">
              {day.items.length ? day.items.map((item) => (
                <button key={item.id} className={`plan-item ${item.kind}`} onClick={() => open(item)}>
                  <span className="plan-icon">{KIND_ICON[item.kind]}</span>
                  <span className="plan-body">
                    <span className="plan-kind">{PLAN_LABELS[item.kind]}</span>
                    <strong>{item.title}</strong>
                    <small>{item.detail}</small>
                  </span>
                  <span className="plan-go">→</span>
                </button>
              )) : <div className="faint small plan-empty">Rien de planifié ce jour-là.</div>}
            </div>
          </section>
        ))}
      </div>

      <div className="callout tip" style={{ marginTop: 22 }}>
        <div className="callout-title">Comment ça marche</div>
        Une notion terminée revient automatiquement le lendemain, puis à J+3 et J+7. Une erreur de quiz ou d'examen relance le même cycle. Ouvrir une notion depuis ce plan marque la révision comme faite et repart du début du cycle.
      </div>
    </div>
  )
}
