import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { domains, objectiveById } from './lib/content'
import { navigate, useRoute } from './lib/router'
import { ProgressProvider, domainPercent, readiness, totalDue, useProgress } from './lib/progress'
import { searchAll, type SearchDoc } from './lib/search'
import { toast } from './lib/toast'
import { exportProgressFile, importProgressFile } from './lib/io'
import { StatusDots } from './components/ui'
import { isNative } from './lib/platform'
import { App as CapacitorApp } from '@capacitor/app'
import Dashboard from './routes/Dashboard'
import DomainView from './routes/DomainView'
import ObjectiveView from './routes/ObjectiveView'
import LessonView from './routes/LessonView'
import VisualLesson from './routes/VisualLesson'
import FlashcardsView from './routes/FlashcardsView'
import QuizView from './routes/QuizView'
import LabView from './routes/LabView'
import ScenarioView from './routes/ScenarioView'
import ProgressView from './routes/ProgressView'
import GlossaryView from './routes/GlossaryView'
import DomainsView from './routes/DomainsView'
import BottomTabs from './components/BottomTabs'
import ProgramMap from './engines/ProgramMap'
import NotionsDeck from './routes/NotionsDeck'
import ModuleRecap from './components/ModuleRecap'
import TimelineView from './routes/TimelineView'
import FavoritesView from './routes/FavoritesView'
import ExamView from './routes/ExamView'
import ErrorsView from './routes/ErrorsView'
import { objectives as allObjectives } from './lib/content'
import { notionsFor, isNotionDone } from './lib/notions'
import { readFontIndex, writeFontIndex, fontLabel } from './lib/font'
import TodayView from './routes/TodayView'
import Onboarding from './components/Onboarding'
import { PHASES } from './lib/learning'
import ReviewPlanView from './routes/ReviewPlanView'
import MicroLesson from './routes/MicroLesson'
import SessionView from './routes/SessionView'

class Boundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 40 }}>
          <h2>Une erreur est survenue</h2>
          <p className="muted">{String(this.state.error)}</p>
          <button className="btn" onClick={() => { this.setState({ error: null }); navigate('') }}>
            Revenir au tableau de bord
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

function Sidebar({
  segs,
  collapsed,
  mobileOpen,
  onClose,
  onToggle,
  fontIdx,
  onFont,
  mode,
  onMode,
}: {
  segs: string[]
  collapsed: boolean
  mobileOpen: boolean
  onClose: () => void
  onToggle: () => void
  fontIdx: number
  onFont: (index: number) => void
  mode: 'guided' | 'explorer'
  onMode: (mode: 'guided' | 'explorer') => void
}) {
  const { progress } = useProgress()
  const currentObj = segs[0] === 'objective' ? segs[1] : null
  const currentDomain = currentObj ? objectiveById.get(currentObj)?.domain : null
  const [open, setOpen] = useState<number[]>(currentDomain ? [currentDomain] : [1])

  useEffect(() => {
    if (currentDomain && !open.includes(currentDomain)) setOpen((x) => [...x, currentDomain])
  }, [currentDomain])

  const toggle = (id: number) => {
    if (collapsed) { navigate(`domain/${id}`); onClose(); return }
    setOpen((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]))
  }
  const go = (path: string) => { navigate(path); onClose() }

  const due = totalDue(progress)

  return (
    <aside className={`sidebar ${collapsed ? 'rail' : ''} ${mobileOpen ? 'open' : ''}`}>
      <div className="brand">
        <div className="brand-mark">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="M12 2.5 4.5 5.5v6c0 4.6 3.1 8.4 7.5 9.9 4.4-1.5 7.5-5.3 7.5-9.9v-6L12 2.5Z" />
            <path d="m8.8 11.6 2.3 2.3 4.3-4.6" />
          </svg>
        </div>
        <div className="brand-text">
          <div className="brand-title">Security+ SY0-801</div>
          <div className="brand-sub">PLATEFORME D'APPRENTISSAGE</div>
        </div>
        <button className="rail-toggle" onClick={onToggle} title={collapsed ? 'Déployer le menu' : 'Réduire le menu'} aria-label="Réduire ou déployer le menu">
          {collapsed ? '›' : '‹'}
        </button>
        <button className="drawer-close" onClick={onClose} title="Fermer le menu" aria-label="Fermer le menu">×</button>
      </div>

      <div className="nav-scroll">
        <button
          className={`nav-item ${segs.length === 0 ? 'active' : ''}`}
          onClick={() => go('')}
          title={mode === 'guided' ? 'Mon parcours du jour' : 'Tableau de bord'}
        >
          <span className="nav-ico">◆</span><span className="nav-text">{mode === 'guided' ? "Aujourd'hui" : 'Tableau de bord'}</span>
        </button>

        <div className="nav-label">Mode de navigation</div>
        <div className="mode-switch">
          <button className={`mode-btn ${mode === 'guided' ? 'active' : ''}`} onClick={() => onMode('guided')} title="Un chemin simple, une notion à la fois">
            ◉ Débutant
          </button>
          <button className={`mode-btn ${mode === 'explorer' ? 'active' : ''}`} onClick={() => onMode('explorer')} title="Accès libre à toutes les vues">
            ◇ Explorateur
          </button>
        </div>
        <p className="mode-hint">{mode === 'guided' ? 'Une notion à la fois, guidée par « Continuer ».' : 'Carte, timeline, notions et examen en accès libre.'}</p>
        <button
          className={`nav-item ${segs[0] === 'session' ? 'active' : ''}`}
          onClick={() => go('session')}
          title="Session éclair de 10 minutes"
        >
          <span className="nav-ico">▣</span><span className="nav-text">Session 10 min</span>
        </button>
        <button
          className={`nav-item ${segs[0] === 'plan' ? 'active' : ''}`}
          onClick={() => go('plan')}
          title="Plan de révision jusqu'à l'examen"
        >
          <span className="nav-ico">▦</span><span className="nav-text">Plan de révision</span>
        </button>

        {mode === 'explorer' && <>
        <div className="nav-label">Programme officiel</div>

        {domains.map((d) => {
          const isOpen = open.includes(d.id)
          const dp = domainPercent(d.id, progress)
          return (
            <div className="domain-block" key={d.id}>
              <button className="domain-head" onClick={() => toggle(d.id)} title={`Domaine ${d.id} — ${d.fr}`}>
                <span className="domain-dot" style={{ background: d.color }} />
                <span className="domain-name">
                  {d.id}. {d.short ?? d.fr}
                  <span className="faint"> · {d.weight}%</span>
                </span>
                <span className="domain-weight">{dp}%</span>
                <span className="faint domain-caret" style={{ fontSize: 10 }}>{isOpen ? '▾' : '▸'}</span>
              </button>
              {isOpen && (
                <div className="obj-list">
                  {d.objectives.map((id) => {
                    const o = objectiveById.get(id)
                    if (!o) return null
                    const active = currentObj === id
                    return (
                      <button
                        key={id}
                        className={`obj-item ${active ? 'active' : ''}`}
                        onClick={() => go(`objective/${id}`)}
                        title={o.title}
                      >
                        <span className="obj-id">{id}</span>
                        <span className="obj-name">{o.titleFr}</span>
                        {o.status === 'complete' ? (
                          <StatusDots
                            objective={o}
                            progress={domainPercent(d.id, progress)}
                          />
                        ) : (
                          <span className="faint" style={{ fontSize: 9 }}>○</span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}

        <div className="nav-label">Explorer</div>
        <button
          className={`nav-item ${segs[0] === 'map' ? 'active' : ''}`}
          onClick={() => go('map')}
          title="Carte du programme"
        >
          <span className="nav-ico">◈</span><span className="nav-text">Carte du programme</span>
        </button>
        <button
          className={`nav-item ${segs[0] === 'notions' ? 'active' : ''}`}
          onClick={() => go('notions')}
          title="Toutes les notions"
        >
          <span className="nav-ico">▦</span><span className="nav-text">Toutes les notions</span>
        </button>
        <button
          className={`nav-item ${segs[0] === 'timeline' ? 'active' : ''}`}
          onClick={() => go('timeline')}
          title="Parcours vertical"
        >
          <span className="nav-ico">╫</span><span className="nav-text">Parcours vertical</span>
        </button>
        <button
          className={`nav-item ${segs[0] === 'favorites' ? 'active' : ''}`}
          onClick={() => go('favorites')}
          title="Favoris et historique"
        >
          <span className="nav-ico">★</span><span className="nav-text">Favoris et historique</span>
        </button>

        <div className="nav-label">S'examiner</div>
        <button
          className={`nav-item ${segs[0] === 'exam' ? 'active' : ''}`}
          onClick={() => go('exam')}
          title="Examen blanc SY0-801"
        >
          <span className="nav-ico">◎</span><span className="nav-text">Examen blanc</span>
        </button>
        <button
          className={`nav-item ${segs[0] === 'errors' ? 'active' : ''}`}
          onClick={() => go('errors')}
          title="Mes erreurs à revoir"
        >
          <span className="nav-ico">!</span><span className="nav-text">Mes erreurs</span>
        </button>

        <div className="nav-label">Réviser</div>
        <button
          className={`nav-item ${segs[0] === 'flashcards' ? 'active' : ''}`}
          onClick={() => go('flashcards')}
          title="Flashcards"
        >
          <span className="nav-ico">▤</span><span className="nav-text">Flashcards</span>
          {due > 0 && (
            <span className="badge info nav-badge" style={{ marginLeft: 'auto' }}>
              {due}
            </span>
          )}
        </button>
        <button
          className={`nav-item ${segs[0] === 'glossary' ? 'active' : ''}`}
          onClick={() => go('glossary')}
          title="Glossaire bilingue"
        >
          <span className="nav-ico">⌕</span><span className="nav-text">Glossaire bilingue</span>
        </button>
        <button
          className={`nav-item ${segs[0] === 'progress' ? 'active' : ''}`}
          onClick={() => go('progress')}
          title="Ma progression"
        >
          <span className="nav-ico">◔</span><span className="nav-text">Ma progression</span>
        </button>
        </>}

        {mode === 'guided' && (
          <button className="explore-all" onClick={() => onMode('explorer')} title="Ouvrir toutes les vues">
            ◇ Explorer tout le programme <span>→</span>
          </button>
        )}

        <div className="nav-label">Accessibilité</div>
        <div className="font-control">
          <button className="font-btn" onClick={() => onFont(fontIdx - 1)} disabled={fontIdx === 0} title="Réduire le texte">A−</button>
          <span className="font-label">{fontLabel(fontIdx)}</span>
          <button className="font-btn" onClick={() => onFont(fontIdx + 1)} disabled={fontIdx === 3} title="Agrandir le texte">A+</button>
        </div>
      </div>

      <div className="sidebar-foot">
        <span>V8 · 27 objectifs</span>
        <span style={{ color: 'var(--accent)' }}>{readiness(progress)}% prêt</span>
      </div>
    </aside>
  )
}

const TAB_LABEL: Record<string, string> = {
  lesson: 'Leçon',
  notion: 'Notion',
  flashcards: 'Flashcards',
  quiz: 'Quiz',
  lab: 'Exercice pratique',
  scenario: 'Scénario',
  recap: 'Récapitulatif',
}

function useCompactNav() {
  const [compact, setCompact] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 720px)').matches
  )
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 720px)')
    const handler = (e: MediaQueryListEvent) => setCompact(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])
  return compact
}

function Breadcrumbs({ segs, guided }: { segs: string[]; guided: boolean }) {
  const compact = useCompactNav()
  const items: { label: string; path?: string }[] = []
  if (segs.length === 0) items.push({ label: guided ? "Aujourd'hui" : 'Tableau de bord' })
  else if (segs[0] === 'domain') {
    const d = domains.find((x) => String(x.id) === segs[1])
    items.push({ label: 'Tableau de bord', path: '' })
    items.push({ label: d ? `Domaine ${d.id} — ${d.fr}` : 'Domaine' })
  } else if (segs[0] === 'objective') {
    const o = objectiveById.get(segs[1])
    const d = o ? domains.find((x) => x.id === o.domain) : null
    items.push({ label: 'Tableau de bord', path: '' })
    if (d) items.push({ label: `Domaine ${d.id}`, path: `domain/${d.id}` })
    items.push({ label: o ? `${o.id} — ${o.titleFr}` : segs[1], path: `objective/${segs[1]}` })
    if (segs[2]) items.push({ label: TAB_LABEL[segs[2]] ?? segs[2] })
  } else if (segs[0] === 'flashcards') {
    items.push({ label: 'Tableau de bord', path: '' })
    items.push({ label: 'Flashcards' })
  } else if (segs[0] === 'progress') {
    items.push({ label: 'Tableau de bord', path: '' })
    items.push({ label: 'Ma progression' })
  } else if (segs[0] === 'glossary') {
    items.push({ label: 'Tableau de bord', path: '' })
    items.push({ label: 'Glossaire bilingue' })
  } else if (segs[0] === 'domains') {
    items.push({ label: 'Tableau de bord', path: '' })
    items.push({ label: 'Les domaines' })
  } else if (segs[0] === 'map') {
    items.push({ label: 'Tableau de bord', path: '' })
    items.push({ label: 'Carte du programme' })
  } else if (segs[0] === 'notions') {
    items.push({ label: 'Tableau de bord', path: '' })
    items.push({ label: 'Toutes les notions' })
  } else if (segs[0] === 'timeline') {
    items.push({ label: 'Tableau de bord', path: '' })
    items.push({ label: 'Parcours vertical' })
  } else if (segs[0] === 'favorites') {
    items.push({ label: 'Tableau de bord', path: '' })
    items.push({ label: 'Favoris et historique' })
  } else if (segs[0] === 'exam') {
    items.push({ label: 'Tableau de bord', path: '' })
    items.push({ label: 'Examen blanc' })
  } else if (segs[0] === 'errors') {
    items.push({ label: 'Tableau de bord', path: '' })
    items.push({ label: 'Mes erreurs' })
  } else if (segs[0] === 'plan') {
    items.push({ label: 'Tableau de bord', path: '' })
    items.push({ label: 'Plan de révision' })
  } else if (segs[0] === 'session') {
    items.push({ label: 'Tableau de bord', path: '' })
    items.push({ label: 'Session 10 min' })
  }
  const hidden = compact && items.length > 2
  const shown = hidden ? items.slice(-2) : items

  return (
    <div className="crumbs">
      {hidden && <button className="crumb-more" onClick={() => navigate('')} title="Retour au tableau de bord">…</button>}
      {shown.map((it, i) => (
        <span className="crumb-part" key={i}>
          {(i > 0 || hidden) && <span className="sep">/</span>}
          {it.path !== undefined && i < shown.length - 1 ? (
            <button className="crumb-link" onClick={() => navigate(it.path!)} title={it.label}>
              {it.label}
            </button>
          ) : (
            <span className="current" title={it.label}>{it.label}</span>
          )}
        </span>
      ))}
    </div>
  )
}

function SearchOverlay({
  onClose,
  onFocus,
  onToggleTheme,
}: {
  onClose: () => void
  onFocus: () => void
  onToggleTheme: () => void
}) {
  const { progress } = useProgress()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const results = useMemo(() => (q.length >= 2 ? searchAll(q) : []), [q])

  const actions = [
    { id: 'home', label: 'Aller au tableau de bord', icon: '⌂', run: () => navigate('') },
    { id: 'domains', label: 'Voir les cinq domaines', icon: '◫', run: () => navigate('domains') },
    { id: 'resume', label: 'Reprendre la dernière notion', icon: '▶', run: () => navigate(progress.lastLocation || '') },
    { id: 'cards', label: 'Réviser les flashcards', icon: '▤', run: () => navigate('flashcards') },
    { id: 'progress', label: 'Ouvrir ma progression', icon: '◔', run: () => navigate('progress') },
    { id: 'focus', label: 'Activer le mode focus', icon: '◎', run: onFocus },
    { id: 'theme', label: 'Basculer clair / sombre', icon: '☾', run: onToggleTheme },
  ]
  const shownActions = q.length >= 2
    ? actions.filter((a) => a.label.toLowerCase().includes(q.toLowerCase())).slice(0, 5)
    : actions.slice(0, 6)
  const total = shownActions.length + results.length

  useEffect(() => { inputRef.current?.focus() }, [])
  useEffect(() => setSel(0), [q])

  const run = (i: number) => {
    if (i < shownActions.length) shownActions[i].run()
    else if (results[i - shownActions.length]) navigate(results[i - shownActions.length].path)
    onClose()
  }

  return (
    <div className="search-overlay" onMouseDown={onClose}>
      <div className="search-panel" onMouseDown={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          className="search-input"
          placeholder="Rechercher un terme, un objectif, une action…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onClose()
            if (e.key === 'ArrowDown') { e.preventDefault(); setSel((v) => Math.min(total - 1, v + 1)) }
            if (e.key === 'ArrowUp') { e.preventDefault(); setSel((v) => Math.max(0, v - 1)) }
            if (e.key === 'Enter' && total > 0) run(sel)
          }}
        />
        <div className="search-results">
          {shownActions.length > 0 && (
            <>
              <div className="search-group-label">Actions rapides</div>
              {shownActions.map((a, i) => (
                <div key={a.id} className={`search-result ${i === sel ? 'sel' : ''}`} onMouseEnter={() => setSel(i)} onClick={() => run(i)}>
                  <span className="sr-kind">⏎</span>
                  <span><span className="sr-title">{a.icon} {a.label}</span></span>
                </div>
              ))}
            </>
          )}
          {q.length >= 2 && results.length > 0 && (
            <>
              <div className="search-group-label">Contenu</div>
              {results.map((r, i) => {
                const idx = shownActions.length + i
                return (
                  <div key={r.kind + r.title + i} className={`search-result ${idx === sel ? 'sel' : ''}`} onMouseEnter={() => setSel(idx)} onClick={() => run(idx)}>
                    <span className="sr-kind">{r.kind}</span>
                    <div style={{ minWidth: 0 }}>
                      <div className="sr-title">{r.title}</div>
                      <div className="sr-sub">{r.sub}</div>
                    </div>
                  </div>
                )
              })}
            </>
          )}
          {q.length >= 2 && total === 0 && <div className="faint small" style={{ padding: '18px 12px' }}>Aucun résultat pour « {q} ».</div>}
        </div>
        <div className="search-foot">
          <span>↑↓ naviguer</span><span>↵ ouvrir</span><span>esc fermer</span>
        </div>
      </div>
    </div>
  )
}

function Topbar({ segs, onSearch, onMenu, theme, onToggleTheme, fontIdx, onFont }: {
  segs: string[]
  onSearch: () => void
  onMenu: () => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  fontIdx: number
  onFont: (index: number) => void
}) {
  const { progress } = useProgress()
  const nextObjective = allObjectives.find((o) => o.status === 'complete' && notionsFor(o.id).some((n) => !isNotionDone(n.id, progress)))
  const nextNotion = nextObjective ? notionsFor(nextObjective.id).find((n) => !isNotionDone(n.id, progress)) : undefined
  return (
    <header className="topbar">
      <button className="menu-button" onClick={onMenu} title="Ouvrir le menu" aria-label="Ouvrir le menu">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>
      <Breadcrumbs segs={segs} guided={progress.mode === 'guided'} />
      <div className="topbar-right">
        {nextNotion && (
          <button
            className="next-btn"
            title="Aller à la prochaine notion à étudier"
            onClick={() => navigate(`objective/${nextObjective!.id}/notion/${nextNotion.id}`)}
          >
            ▶ <span>Suivant</span>
          </button>
        )}
        <div className="top-font">
          <button className="font-btn" onClick={() => onFont(fontIdx - 1)} disabled={fontIdx === 0} title="Réduire le texte">A−</button>
          <button className="font-btn" onClick={() => onFont(fontIdx + 1)} disabled={fontIdx === 3} title="Agrandir le texte">A+</button>
        </div>
        <button
          className="theme-toggle"
          onClick={onToggleTheme}
          title={theme === 'light' ? 'Passer en thème sombre' : 'Passer en thème clair'}
          aria-label="Basculer le thème"
        >
          {theme === 'light' ? (
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="4.2" />
              <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4" />
            </svg>
          )}
        </button>
        <button className="search-btn" onClick={onSearch}>
          <span>⌕</span>
          <span>Rechercher…</span>
          {isNative ? <span style={{ marginLeft: 'auto', fontSize: 11 }}>⌕</span> : <kbd style={{ marginLeft: 'auto' }}>Ctrl K</kbd>}
        </button>
      </div>
    </header>
  )
}

function Router({ segs, focusMode, onToggleFocus, mode, onExplore }: {
  segs: string[]
  focusMode: boolean
  onToggleFocus: () => void
  mode: 'guided' | 'explorer'
  onExplore: () => void
}) {
  if (segs.length === 0) return mode === 'guided'
    ? <TodayView onExplore={onExplore} />
    : <Dashboard />
  switch (segs[0]) {
    case 'domains':
      return <DomainsView />
    case 'map':
      return <ProgramMap />
    case 'notions':
      return <NotionsDeck />
    case 'timeline':
      return <TimelineView />
    case 'favorites':
      return <FavoritesView />
    case 'exam':
      return <ExamView />
    case 'errors':
      return <ErrorsView />
    case 'plan':
      return <ReviewPlanView />
    case 'session':
      return <SessionView />
    case 'domain':
      return <DomainView id={Number(segs[1])} />
    case 'objective':
      if (segs[2] === 'recap') return <ModuleRecap objectiveId={segs[1]} moduleId={segs[3]} />
      if (segs[2] === 'notion') {
        if (segs[4] === 'classic') return <VisualLesson objectiveId={segs[1]} notionId={segs[3]} focusMode={focusMode} onToggleFocus={onToggleFocus} />
        return <MicroLesson objectiveId={segs[1]} notionId={segs[3]} />
      }
      if (segs[2] === 'lesson') return <LessonView objectiveId={segs[1]} lessonId={segs[3]} />
      if (segs[2] === 'flashcards') return <FlashcardsView objectiveId={segs[1]} />
      if (segs[2] === 'quiz') return <QuizView objectiveId={segs[1]} />
      if (segs[2] === 'lab') return <LabView objectiveId={segs[1]} pbqId={segs[3]} />
      if (segs[2] === 'scenario') return <ScenarioView objectiveId={segs[1]} scenarioId={segs[3]} />
      return <ObjectiveView objectiveId={segs[1]} />
    case 'flashcards':
      return <FlashcardsView />
    case 'progress':
      return <ProgressView />
    case 'glossary':
      return <GlossaryView />
    default:
      return <Dashboard />
  }
}

function Shell() {
  const segs = useRoute()
  const [search, setSearch] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('sp801-nav') === 'rail' } catch { return false }
  })
  const [mobileOpen, setMobileOpen] = useState(false)
  const [focusMode, setFocusMode] = useState(false)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try { return (localStorage.getItem('sp801-theme') as 'light' | 'dark') || 'dark' } catch { return 'dark' }
  })
  const [fontIdx, setFontIdx] = useState(readFontIndex)
  const { setLastLocation, progress, importData, mode, setMode } = useProgress()
  const progressRef = useRef(progress)
  progressRef.current = progress

  useEffect(() => {
    const api = (window as any).sp801
    if (!api) return
    api.onMenuExport?.(async () => {
      await exportProgressFile(progressRef.current)
      toast('Progression exportée.')
    })
    api.onMenuImport?.(async () => {
      const data = await importProgressFile()
      if (data && data.schema === 1) {
        importData(data)
        toast('Progression importée.')
      } else if (data) {
        toast('Fichier de progression invalide.')
      }
    })
  }, [])

  useEffect(() => {
    const loc = window.location.hash.replace(/^#\/?/, '')
    if (loc) setLastLocation(loc)
    setMobileOpen(false)
    setFocusMode(false)
  }, [segs.join('/')])

  useEffect(() => {
    try { localStorage.setItem('sp801-nav', collapsed ? 'rail' : 'full') } catch { /* stockage indisponible */ }
  }, [collapsed])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('sp801-theme', theme) } catch { /* stockage indisponible */ }
  }, [theme])

  useEffect(() => { writeFontIndex(fontIdx) }, [fontIdx])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setMobileOpen(false); setFocusMode(false) }
      if (e.key === '/' && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault(); setSearch(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearch(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!isNative) return
    const handle = CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      if (focusMode) { setFocusMode(false); return }
      if (mobileOpen) { setMobileOpen(false); return }
      if (search) { setSearch(false); return }
      if (canGoBack) window.history.back()
      else navigate('')
    })
    return () => { void handle.then((h) => h.remove()) }
  }, [mobileOpen, search, focusMode])

  useEffect(() => {
    const onToast = (e: Event) => {
      setMsg((e as CustomEvent).detail)
      window.setTimeout(() => setMsg(null), 3200)
    }
    window.addEventListener('sp801:toast', onToast)
    return () => window.removeEventListener('sp801:toast', onToast)
  }, [])

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'))

  return (
    <div className={`app ${focusMode ? 'focus-mode' : ''}`}>
      <Sidebar
        segs={segs}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        onToggle={() => setCollapsed((v) => !v)}
        fontIdx={fontIdx}
        onFont={setFontIdx}
        mode={mode}
        onMode={(m) => { setMode(m); if (m === 'explorer' && segs.length === 0) navigate('') }}
      />
      {mobileOpen && <button className="nav-backdrop" aria-label="Fermer le menu" onClick={() => setMobileOpen(false)} />}
      <div className="main">
        <Topbar
          segs={segs}
          onSearch={() => setSearch(true)}
          onMenu={() => setMobileOpen(true)}
          theme={theme}
          onToggleTheme={toggleTheme}
          fontIdx={fontIdx}
          onFont={setFontIdx}
        />
        <div className="content">
          <div className="fade-in" key={segs.join('/')}>
            <Router
              segs={segs}
              focusMode={focusMode}
              onToggleFocus={() => setFocusMode((v) => !v)}
              mode={mode}
              onExplore={() => setMode('explorer')}
            />
          </div>
        </div>
      </div>
      {!focusMode && <BottomTabs onSearch={() => setSearch(true)} />}
      {focusMode && (
        <button className="focus-exit" onClick={() => setFocusMode(false)}>
          Quitter le mode focus <span>✕</span>
        </button>
      )}
      {search && <SearchOverlay onClose={() => setSearch(false)} onFocus={() => setFocusMode(true)} onToggleTheme={toggleTheme} />}
      {!progress.onboarded && <Onboarding onDone={() => navigate('')} />}
      {msg && <div className="toast">{msg}</div>}
    </div>
  )
}

export default function App() {
  return (
    <Boundary>
      <ProgressProvider>
        <Shell />
      </ProgressProvider>
    </Boundary>
  )
}
