import { navigate, useRoute } from '../lib/router'

export default function BottomTabs({ onSearch }: { onSearch: () => void }) {
  const segs = useRoute()
  const root = segs[0] ?? ''
  const tabs = [
    { id: 'home', label: 'Accueil', icon: '⌂', active: root === '', action: () => navigate('') },
    { id: 'domains', label: 'Domaines', icon: '◫', active: root === 'domains' || root === 'domain', action: () => navigate('domains') },
    { id: 'search', label: 'Recherche', icon: '⌕', active: false, action: onSearch },
    { id: 'progress', label: 'Progression', icon: '◔', active: root === 'progress', action: () => navigate('progress') },
  ]
  return (
    <nav className="bottom-tabs" aria-label="Navigation principale">
      {tabs.map((t) => (
        <button key={t.id} className={`bottom-tab ${t.active ? 'active' : ''}`} onClick={t.action}>
          <span className="bottom-tab-icon">{t.icon}</span>
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  )
}
