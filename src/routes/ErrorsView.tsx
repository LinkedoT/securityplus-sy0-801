import { useState } from 'react'
import { useProgress } from '../lib/progress'
import { notionsFor } from '../lib/notions'
import { objectiveById } from '../lib/content'
import { navigate } from '../lib/router'

export default function ErrorsView() {
  const { progress, clearErrors } = useProgress()
  const [filter, setFilter] = useState<'all' | 'quiz' | 'exam'>('all')
  const errors = progress.errors.filter((e) => filter === 'all' || e.source === filter)

  return (
    <div className="content-inner errors-screen">
      <div className="eyebrow">REMÉDIATION CIBLÉE</div>
      <div className="spread">
        <div>
          <h1 className="page-title" style={{ marginTop: 8 }}>Mes erreurs</h1>
          <p className="page-sub">Chaque erreur renvoie à la notion et au schéma à revoir.</p>
        </div>
        <button className="btn btn-sm" onClick={clearErrors} disabled={!progress.errors.length}>Effacer l'historique</button>
      </div>

      <div className="exam-filter-row">
        {(['all', 'quiz', 'exam'] as const).map((f) => (
          <button key={f} className={`deck-chip ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
            {f === 'all' ? `Toutes (${progress.errors.length})` : f === 'quiz' ? 'Quiz' : 'Examen blanc'}
          </button>
        ))}
      </div>

      <div className="stack-sm" style={{ marginTop: 18 }}>
        {errors.length ? errors.map((e) => {
          const o = objectiveById.get(e.objectiveId)
          const notion = notionsFor(e.objectiveId).find((n) => n.lessonId === e.lessonId)
          return (
            <div className="card error-row" key={e.id}>
              <span className="error-source">{e.source === 'exam' ? 'EXAMEN' : 'QUIZ'}</span>
              <div className="error-body">
                <strong>{e.question}</strong>
                {e.answer && <small>Réponse attendue : {e.answer}</small>}
                <span className="faint">{o?.titleFr ?? e.objectiveId} · {new Date(e.date).toLocaleDateString('fr-FR')}</span>
              </div>
              <button
                className="btn btn-sm"
                onClick={() => navigate(notion ? `objective/${e.objectiveId}/notion/${notion.id}` : `objective/${e.objectiveId}`)}
              >
                Revoir la notion →
              </button>
            </div>
          )
        }) : <div className="card faint">Aucune erreur enregistrée. Vos erreurs de quiz et d'examen blanc apparaîtront ici.</div>}
      </div>
    </div>
  )
}
