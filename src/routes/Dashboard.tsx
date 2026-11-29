import { domainById, objectiveById, objectives } from '../lib/content'
import { domainPercent, objectivePercent, readiness, useProgress } from '../lib/progress'
import type { Progress } from '../lib/types'
import { isNotionDone, notionCounts, notionsFor, type Notion } from '../lib/notions'
import { navigate } from '../lib/router'
import { ProgressBar } from '../components/ui'

function currentNotion(last: string | undefined, objectiveId: string, notionId: string | undefined, progress: Progress) {
  if (last?.startsWith('objective/') && last.includes('/notion/') && objectiveId && notionId) {
    return { objectiveId, notionId }
  }
  for (const o of objectives) {
    if (o.status !== 'complete') continue
    const next = notionsFor(o.id).find((n) => !isNotionDone(n.id, progress))
    if (next) return { objectiveId: o.id, notionId: next.id }
  }
  return null
}

export default function Dashboard() {
  const { progress } = useProgress()
  const global = readiness(progress)
  const last = progress.lastLocation ?? ''
  const parts = last.split('/')
  const resume = currentNotion(last, parts[1] ?? '', parts[3], progress)

  const studied: { notion: Notion; objectiveId: string }[] = []
  const remaining: { notion: Notion; objectiveId: string }[] = []
  for (const o of objectives) {
    if (o.status !== 'complete') continue
    for (const n of notionsFor(o.id)) {
      const item = { notion: n, objectiveId: o.id }
      if (isNotionDone(n.id, progress)) studied.push(item)
      else remaining.push(item)
    }
  }

  return (
    <div className="content-inner wide learn-dashboard">
      <section className="learn-hero">
        <div>
          <div className="eyebrow">COMPTIA SECURITY+ · SY0-801 V8 · 27 OBJECTIFS OFFICIELS</div>
          <h1>Apprendre, comprendre, mémoriser.</h1>
          <p>
            Chaque notion suit le même rythme : observer un schéma, lire une explication courte,
            vérifier avec un quiz, puis passer à la notion suivante.
          </p>
        </div>
        <div className="learn-hero-progress">
          <div className="spread small faint"><span>Progression du programme</span><strong>{global}%</strong></div>
          <ProgressBar value={global} />
          <div className="learn-hero-counts">
            <span><strong>{studied.length}</strong> notions étudiées</span>
            <span><strong>{remaining.length}</strong> notions à apprendre</span>
          </div>
          <div className="learn-hero-links">
            <button onClick={() => navigate('map')}>◈ Carte du programme</button>
            <button onClick={() => navigate('notions')}>▦ Toutes les notions</button>
            <button onClick={() => navigate('timeline')}>╫ Parcours vertical</button>
            <button onClick={() => navigate('exam')}>◎ Examen blanc</button>
            <button onClick={() => navigate('errors')}>! Mes erreurs</button>
            <button onClick={() => navigate('plan')}>▦ Plan de révision</button>
          </div>
        </div>
      </section>

      {resume && (
        <button
          className="learn-resume"
          onClick={() => navigate(`objective/${resume.objectiveId}/notion/${resume.notionId}`)}
        >
          <span className="learn-resume-icon">▶</span>
          <span className="learn-resume-body">
            <span className="eyebrow">Reprendre là où vous vous êtes arrêté</span>
            <strong>{notionsFor(resume.objectiveId).find((n) => n.id === resume.notionId)?.title ?? resume.notionId}</strong>
            <small>Objectif {resume.objectiveId}</small>
          </span>
          <span className="learn-resume-arrow">→</span>
        </button>
      )}

      <div className="learn-section-head">
        <div>
          <div className="section-title">Les cinq domaines officiels</div>
          <div className="faint small">La pondération correspond au poids réel à l'examen.</div>
        </div>
      </div>

      <div className="learn-grid">
        {[1, 2, 3, 4, 5].map((id) => {
          const d = domainById.get(id)!
          const pct = domainPercent(id, progress)
          const objs = d.objectives.map((x) => objectiveById.get(x)!).filter(Boolean)
          const done = objs.filter((o) => objectivePercent(o, progress) >= 85).length
          const notions = objs.reduce((n, o) => n + notionCounts(o.id, progress).total, 0)
          const seen = objs.reduce((n, o) => n + notionCounts(o.id, progress).done, 0)
          return (
            <button key={id} className="learn-card" onClick={() => navigate(`domain/${id}`)} style={{ ['--dc' as any]: d.color }}>
              <div className="learn-card-top">
                <span className="domain-dot" style={{ background: d.color }} />
                <span className="eyebrow" style={{ color: d.color }}>Domaine {id}</span>
                <span className="badge neutral">{d.weight} %</span>
              </div>
              <strong>{d.name}</strong>
              <span className="learn-card-fr">{d.fr}</span>
              <p className="faint small">{d.blurb}</p>
              <div className="spread small faint">
                <span>{objs.length} objectifs · {notions} notions</span>
                <span>{seen}/{notions} vues</span>
              </div>
              <ProgressBar value={pct} color={d.color} />
              <div className="spread small faint">
                <span>{done}/{objs.length} objectifs maîtrisés</span>
                <span>{pct}%</span>
              </div>
            </button>
          )
        })}
      </div>

      <div className="learn-columns">
        <section>
          <div className="learn-section-head"><div className="section-title">Notions à apprendre</div></div>
          <div className="learn-list">
            {remaining.slice(0, 12).map(({ notion, objectiveId }) => (
              <button key={notion.id} className="learn-item" onClick={() => navigate(`objective/${objectiveId}/notion/${notion.id}`)}>
                <span className="learn-item-id">{objectiveId}</span>
                <span className="learn-item-body">
                  <strong>{notion.title}</strong>
                  <small>{notion.visual.type === 'diagram' ? 'Schéma interactif' : 'Simulation'} · {objectiveById.get(objectiveId)?.titleFr}</small>
                </span>
                <span className="faint">→</span>
              </button>
            ))}
            {remaining.length === 0 && <div className="faint small">Toutes les notions ont été étudiées. Vous pouvez les revoir à tout moment.</div>}
          </div>
        </section>

        <section>
          <div className="learn-section-head"><div className="section-title">Notions déjà étudiées</div></div>
          <div className="learn-list">
            {studied.slice(-8).reverse().map(({ notion, objectiveId }) => (
              <button key={notion.id} className="learn-item studied" onClick={() => navigate(`objective/${objectiveId}/notion/${notion.id}`)}>
                <span className="learn-item-id ok">✓</span>
                <span className="learn-item-body"><strong>{notion.title}</strong><small>Revoir la notion · {objectiveId}</small></span>
                <span className="faint">→</span>
              </button>
            ))}
            {studied.length === 0 && <div className="faint small">Aucune notion étudiée pour l'instant. Commencez par un domaine ci-dessus.</div>}
          </div>
        </section>
      </div>
    </div>
  )
}
