import { domainById, objectiveById } from '../lib/content'
import { domainPercent, objectivePercent, useProgress } from '../lib/progress'
import { notionCounts } from '../lib/notions'
import { navigate } from '../lib/router'
import { ProgressBar } from '../components/ui'
import { PHASES } from '../lib/learning'

export default function DomainsView() {
  const { progress } = useProgress()
  return (
    <div className="content-inner">
      <div className="eyebrow">VOTRE PARCOURS · 3 ÉTAPES</div>
      <h1 className="page-title" style={{ marginTop: 8 }}>Les trois étapes</h1>
      <p className="page-sub">Un parcours en trois phases, du plus simple au plus avancé. Les codes officiels restent visibles en sous-titre.</p>
      <div className="phase-groups">
        {PHASES.map((phase) => (
          <section className="phase-group" key={phase.id}>
            <div className="phase-head">
              <span className="phase-badge">Étape {phase.id}/3</span>
              <strong>{phase.name}</strong>
              <span className="faint small">Domaines {phase.domains.join(' + ')}</span>
            </div>
            <div className="grid grid-2">
              {phase.domains.map((id) => {
                const d = domainById.get(id)!
                const pct = domainPercent(id, progress)
                const objs = d.objectives.map((x) => objectiveById.get(x)!).filter(Boolean)
                const seen = objs.reduce((n, o) => n + notionCounts(o.id, progress).done, 0)
                const total = objs.reduce((n, o) => n + notionCounts(o.id, progress).total, 0)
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
                      <span>{objs.length} objectifs · {total} notions</span>
                      <span>{seen}/{total} vues</span>
                    </div>
                    <ProgressBar value={pct} color={d.color} />
                    <div className="spread small faint">
                      <span>{objs.filter((o) => objectivePercent(o, progress) >= 85).length}/{objs.length} maîtrisés</span>
                      <span>{pct}%</span>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
