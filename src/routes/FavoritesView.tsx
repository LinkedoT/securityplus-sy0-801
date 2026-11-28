import { notionById } from '../lib/notions'
import { objectiveById } from '../lib/content'
import { useProgress } from '../lib/progress'
import { navigate } from '../lib/router'

export default function FavoritesView() {
  const { progress } = useProgress()
  const favoriteNotions = progress.favorites.map((id) => notionById(id)).filter(Boolean)
  const recentNotions = progress.recent.map((id) => notionById(id)).filter(Boolean)

  const row = (n: NonNullable<typeof favoriteNotions[0]>, icon: string) => (
    <button
      key={n.id}
      className="quick-row"
      onClick={() => navigate(`objective/${n.objectiveId}/notion/${n.id}`)}
    >
      <span className="quick-icon">{icon}</span>
      <span className="quick-body">
        <strong>{n.title}</strong>
        <small>Objectif {n.objectiveId} · {objectiveById.get(n.objectiveId)?.titleFr}</small>
      </span>
      <span className="faint">→</span>
    </button>
  )

  return (
    <div className="content-inner favorites-screen">
      <div className="eyebrow">ACCÈS RAPIDE</div>
      <h1 className="page-title" style={{ marginTop: 8 }}>Favoris et historique</h1>
      <p className="page-sub">Vos notions épinglées et les cinq dernières consultées.</p>

      <div className="grid grid-2" style={{ marginTop: 24 }}>
        <section>
          <div className="section-title" style={{ marginBottom: 10 }}>★ Mes favoris</div>
          <div className="quick-list">
            {favoriteNotions.length ? favoriteNotions.map((n) => row(n!, '★')) : <div className="faint small">Aucun favori. Touchez ☆ dans une notion pour l'épingler.</div>}
          </div>
        </section>
        <section>
          <div className="section-title" style={{ marginBottom: 10 }}>↺ Retour à…</div>
          <div className="quick-list">
            {recentNotions.length ? recentNotions.map((n) => row(n!, '↺')) : <div className="faint small">Aucune notion consultée pour l'instant.</div>}
          </div>
        </section>
      </div>
    </div>
  )
}
