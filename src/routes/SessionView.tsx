import { useEffect, useMemo, useState } from 'react'
import { BlockView } from '../engines/LessonRenderer'
import MicroExerciseView from '../components/MicroExerciseView'
import { buildMicroSteps, type MicroStep } from '../lib/micro'
import { notionById, notionsFor, isNotionDone } from '../lib/notions'
import { objectives } from '../lib/content'
import { buildReviewPlan } from '../lib/reviewPlan'
import { useProgress } from '../lib/progress'
import { navigate } from '../lib/router'
import { ProgressBar } from '../components/ui'

export default function SessionView() {
  const { progress, ready, markReviewed } = useProgress()
  const [index, setIndex] = useState(0)

  const target = useMemo(() => {
    if (!ready) return null
    const today = buildReviewPlan(progress).days[0].items.find((i) => i.notionId && !isNotionDone(i.notionId, progress))
    if (today?.notionId) return { notion: notionById(today.notionId), review: today.kind !== 'new' }
    const all = objectives.filter((o) => o.status === 'complete').flatMap((o) => notionsFor(o.id))
    return { notion: all.find((n) => !isNotionDone(n.id, progress)), review: false }
  }, [ready, progress])

  const cards: MicroStep[] = useMemo(() => {
    if (!target?.notion) return []
    const steps = buildMicroSteps(target.notion)
    const explain = steps.filter((s) => s.kind === 'explain')
    const interact = steps.filter((s) => s.kind === 'interact')
    const out: MicroStep[] = []
    for (let i = 0; i < 2; i++) {
      if (explain[i]) out.push(explain[i])
      if (interact[i]) out.push(interact[i])
    }
    return out
  }, [target])

  useEffect(() => { setIndex(0) }, [target?.notion?.id])

  if (!ready || !target?.notion) {
    return <div className="content-inner"><h1 className="page-title">Session éclair</h1><p className="faint">Chargement…</p></div>
  }
  if (!cards.length) return <div className="content-inner"><h1 className="page-title">Session éclair</h1><p className="faint">Aucune notion disponible.</p></div>

  const notion = target.notion
  const finished = index >= cards.length
  const step = cards[Math.min(index, cards.length - 1)]

  const end = () => {
    if (target.review) markReviewed(notion.id, notion.objectiveId)
    navigate('')
  }

  return (
    <div className="content-inner session-screen">
      <div className="session-head">
        <div className="spread small">
          <button className="crumb-link" onClick={() => navigate('')}>← Quitter la session</button>
          <span className="mono-sm">{notion.objectiveId}</span>
        </div>
        <h1 className="page-title" style={{ marginTop: 8, fontSize: 22 }}>Session 10 minutes</h1>
        <p className="faint small">2 explications courtes · 2 exercices · une seule action par écran.</p>
        <ProgressBar value={Math.round((Math.min(index, cards.length) / cards.length) * 100)} />
      </div>

      {!finished && step.kind === 'explain' && (
        <div className="micro-card fade-in" key={step.id}>
          <div className="micro-kicker">Comprendre · {notion.title}</div>
          <div className="lesson-body micro-body">
            {step.blocks.map((b, i) => <BlockView key={i} block={b} />)}
          </div>
          <div className="micro-actions"><button className="btn btn-primary" onClick={() => setIndex(index + 1)}>Exercice →</button></div>
        </div>
      )}

      {!finished && step.kind === 'interact' && (
        <div className="micro-card fade-in" key={step.id}>
          <MicroExerciseView exercise={step.exercise} guided onDone={() => setIndex(index + 1)} />
        </div>
      )}

      {finished && (
        <div className="micro-card micro-end fade-in">
          <div className="micro-kicker">Session terminée</div>
          <h2>{cards.filter((c) => c.kind === 'interact').length} exercices réalisés.</h2>
          <p className="faint small">Prochaine étape : continuer votre parcours.</p>
          <div className="micro-actions"><button className="btn btn-primary" onClick={end}>Retour à mon parcours →</button></div>
        </div>
      )}
    </div>
  )
}
