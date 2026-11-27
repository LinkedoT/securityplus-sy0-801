import { useState } from 'react'
import { domainById, objectiveById } from '../lib/content'
import { domainPercent, objectivePercent, useProgress } from '../lib/progress'
import { navigate } from '../lib/router'
import { ProgressBar } from '../components/ui'

export default function TimelineView() {
  const { progress } = useProgress()
  const [open, setOpen] = useState<number[]>([1])
  const toggle = (id: number) => setOpen((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]))
  const allOpen = open.length === 5

  return (
    <div className="content-inner timeline-screen">
      <div className="spread">
        <div>
          <div className="eyebrow">VUE ALTERNATIVE DE LA CARTE · PARCOURS VERTICAL</div>
          <h1 className="page-title" style={{ marginTop: 8 }}>Votre parcours</h1>
          <p className="page-sub">Cinq jalons, vingt-sept objectifs. Dépliez un domaine pour voir ses objectifs.</p>
        </div>
        <button className="btn btn-sm" onClick={() => setOpen(allOpen ? [] : [1, 2, 3, 4, 5])}>
          {allOpen ? 'Tout replier' : 'Tout déplier'}
        </button>
      </div>

      <div className="timeline">
        {[1, 2, 3, 4, 5].map((id) => {
          const d = domainById.get(id)!
          const pct = domainPercent(id, progress)
          const objs = d.objectives.map((x) => objectiveById.get(x)!).filter(Boolean)
          const expanded = open.includes(id)
          return (
            <section className="timeline-item" key={id} style={{ ['--dc' as any]: d.color }}>
              <div className="timeline-rail"><span className="timeline-dot" style={{ background: d.color }} /></div>
              <div className="timeline-body">
                <button className="timeline-head" onClick={() => toggle(id)}>
                  <span className="eyebrow" style={{ color: d.color }}>JALON {id} · {d.weight} %</span>
                  <strong>{d.name}</strong>
                  <small className="faint">{d.fr} · {objs.length} objectifs · {pct}%</small>
                  <span className="timeline-caret">{expanded ? '▾' : '▸'}</span>
                </button>
                <ProgressBar value={pct} color={d.color} />
                {expanded && (
                  <div className="timeline-objectives">
                    {objs.map((o) => {
                      const op = objectivePercent(o, progress)
                      return (
                        <button key={o.id} className="timeline-obj" onClick={() => navigate(`objective/${o.id}`)}>
                          <span className="mono-sm" style={{ color: d.color }}>{o.id}</span>
                          <span className="timeline-obj-title">{o.titleFr}</span>
                          <span className="timeline-obj-bar"><ProgressBar value={op} color={d.color} thin /></span>
                          <span className="mono-sm faint">{op}%</span>
                        </button>
                      )
                    })}
                    <button className="btn btn-sm btn-ghost" onClick={() => navigate(`domain/${id}`)}>
                      Ouvrir le domaine {id} →
                    </button>
                  </div>
                )}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
