import { domainById, objectiveById } from '../lib/content'
import { domainPercent, objectivePercent, useProgress } from '../lib/progress'
import { notionCounts } from '../lib/notions'
import { navigate } from '../lib/router'
import { ProgressBar } from '../components/ui'

export default function DomainsView() {
  const { progress } = useProgress()
  return (
    <div className="content-inner">
      <div className="eyebrow">PROGRAMME OFFICIEL · 5 DOMAINES</div>
      <h1 className="page-title" style={{ marginTop: 8 }}>Les domaines</h1>
      <p className="page-sub">Choisissez un domaine pour voir ses objectifs et ses notions.</p>
      <div className="grid grid-2" style={{ marginTop: 24 }}>
        {[1, 2, 3, 4, 5].map((id) => {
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
    </div>
  )
}
