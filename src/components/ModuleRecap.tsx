import { domainById, objectiveById } from '../lib/content'
import { modulesFor, type Module } from '../lib/modules'
import { navigate } from '../lib/router'

const clean = (s: string) => s.replace(/\*\*/g, '').replace(/`/g, '').trim()

export default function ModuleRecap({ objectiveId, moduleId }: { objectiveId: string; moduleId: string }) {
  const modules = modulesFor(objectiveId)
  const module: Module | undefined = modules.find((m) => m.id === moduleId)
  const o = objectiveById.get(objectiveId)
  const domain = o ? domainById.get(o.domain) : undefined
  if (!module || !o) {
    return (
      <div className="content-inner">
        <h1 className="page-title">Récapitulatif introuvable</h1>
        <button className="btn" style={{ marginTop: 14 }} onClick={() => navigate(`objective/${objectiveId}`)}>Retour à l'objectif</button>
      </div>
    )
  }

  const points: string[] = []
  for (const n of module.notions) {
    for (const b of n.explanation) {
      if (b.type === 'p' && String(b.text ?? '').length > 40) points.push(clean(String(b.text)).slice(0, 170))
      if (points.length >= 6) break
    }
    if (points.length >= 6) break
  }
  const next = modules[module.index]

  return (
    <div className="content-inner recap-screen">
      <div className="eyebrow" style={{ color: domain?.color }}>
        OBJECTIF {o.id} · MODULE {module.index}/{modules.length} · RÉCAPITULATIF
      </div>
      <h1 className="page-title" style={{ marginTop: 8 }}>{module.title}</h1>
      <p className="page-sub">Ce qu'il faut retenir avant de passer au module suivant.</p>

      <div className="recap-grid">
        <div className="card recap-points">
          <div className="section-title" style={{ marginBottom: 12 }}>Points clés</div>
          {points.length ? (
            <ul>
              {points.map((p, i) => <li key={i}>{p}</li>)}
            </ul>
          ) : (
            <p className="faint small">Revoir les schémas du module pour retrouver les points essentiels.</p>
          )}
        </div>
        <div className="card recap-notions">
          <div className="section-title" style={{ marginBottom: 12 }}>Notions du module</div>
          <div className="stack-sm">
            {module.notions.map((n) => (
              <button
                key={n.id}
                className="recap-notion"
                onClick={() => navigate(`objective/${objectiveId}/notion/${n.id}`)}
              >
                <span style={{ color: domain?.color }}>◇</span>
                <span>{n.title}</span>
                <span className="faint">Revoir →</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="recap-actions">
        <button className="btn" onClick={() => navigate(`objective/${objectiveId}/notion/${module.notions[0]?.id ?? ''}`)}>
          ↺ Revoir le module
        </button>
        {next ? (
          <button className="btn btn-primary" onClick={() => navigate(`objective/${objectiveId}/notion/${next.notions[0]?.id ?? ''}`)}>
            Module suivant : {next.title} →
          </button>
        ) : (
          <button className="btn btn-primary" onClick={() => navigate(`objective/${objectiveId}`)}>
            Finir l'objectif →
          </button>
        )}
      </div>
    </div>
  )
}
