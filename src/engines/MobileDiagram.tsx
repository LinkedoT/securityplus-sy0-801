import { useMemo, useState } from 'react'
import type { Diagram, DiagramNode } from '../lib/types'
import { Rich } from '../components/ui'

type Mode = 'explore' | 'quiz' | 'order' | 'exam'

/** Rendu mobile des schémas : cartes verticales, sans défilement horizontal. */
export default function MobileDiagram({ diagram }: { diagram: Diagram }) {
  const [mode, setMode] = useState<Mode>('explore')
  const [open, setOpen] = useState<string | null>(null)
  const [answer, setAnswer] = useState<string | null>(null)
  const [order, setOrder] = useState<string[]>([])
  const [wrong, setWrong] = useState(false)

  const nodes: DiagramNode[] = useMemo(() => {
    const all = diagram.nodes ?? []
    if (!diagram.sequence?.length) return all
    return diagram.sequence.map((id) => all.find((n) => n.id === id)).filter(Boolean) as DiagramNode[]
  }, [diagram])

  const modes: Mode[] = useMemo(() => {
    const m: Mode[] = ['explore', 'exam']
    if (diagram.quiz) m.push('quiz')
    if (diagram.sequence?.length) m.push('order')
    return m
  }, [diagram])

  const tapNode = (id: string) => {
    if (mode === 'exam') { setAnswer(id); setOpen(id); return }
    if (mode === 'explore') { setOpen((v) => (v === id ? null : id)); return }
    if (mode === 'quiz') { setAnswer(id); setOpen(id); return }
    if (order.includes(id)) return
    const expected = diagram.sequence?.[order.length]
    if (expected === id) { setOrder([...order, id]); setWrong(false) }
    else { setWrong(true); window.setTimeout(() => setWrong(false), 700) }
  }

  const reset = (m: Mode) => { setMode(m); setOpen(null); setAnswer(null); setOrder([]); setWrong(false) }
  const orderDone = (diagram.sequence?.length ?? 0) > 0 && order.length === diagram.sequence!.length

  return (
    <div className="diagram-wrap mobile-diagram">
      <div className="diagram-head">
        <div>
          <div className="eyebrow">Schéma interactif</div>
          <div className="diagram-title">{diagram.title}</div>
          {diagram.subtitle && <div className="faint small">{diagram.subtitle}</div>}
        </div>
      </div>

      <div className="md-modes">
        {modes.map((m) => (
          <button key={m} className={`btn btn-sm ${mode === m ? 'btn-primary' : 'btn-ghost'}`} onClick={() => reset(m)}>
            {m === 'explore' ? 'Explorer' : m === 'exam' ? 'Mode examen' : m === 'quiz' ? 'Quiz' : 'Ordre'}
          </button>
        ))}
      </div>

      {mode === 'quiz' && diagram.quiz && (
        <div className="md-prompt">
          <span className="tag">{answer === diagram.quiz.answer ? 'Correct' : answer ? 'Encore un effort' : 'Question'}</span>
          <p>{diagram.quiz.question}</p>
        </div>
      )}
      {mode === 'order' && (
        <div className="md-prompt">
          <span className="tag">Reconstituez la séquence</span>
          <p>Touchez les étapes dans l'ordre. {order.length}/{diagram.sequence?.length ?? 0} placées.</p>
          {wrong && <div className="md-error">Ce n'est pas l'étape suivante.</div>}
          {orderDone && <div className="md-success">Séquence complète ✓</div>}
        </div>
      )}

      {diagram.matrix ? (
        <div className="md-matrix">
          {diagram.matrix.rows.map((row) => (
            <div className="md-row" key={row.label}>
              <div className="md-row-title">{row.label}</div>
              <div className="md-cells">
                {row.cells.map((cell, i) => {
                  const key = `${row.label}|${i}`
                  return (
                    <button
                      key={key}
                      className={`md-cell ${open === key ? 'active' : ''}`}
                      onClick={() => setOpen((v) => (v === key ? null : key))}
                    >
                      <span className="md-cell-col">{diagram.matrix!.columns[i]}</span>
                      <span>{cell.text}</span>
                      {open === key && cell.detail && <span className="md-cell-detail"><Rich text={cell.detail} /></span>}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="md-flow">
          {nodes.map((n, i) => {
            const isOpen = open === n.id
            const isCorrect = (mode === 'quiz' || mode === 'exam') && answer === diagram.quiz?.answer && n.id === answer
            const isWrong = (mode === 'quiz' || mode === 'exam') && answer === n.id && n.id !== diagram.quiz?.answer
            const orderIdx = order.indexOf(n.id)
            const next = mode === 'order' && !orderDone && diagram.sequence?.[order.length] === n.id
            return (
              <div className="md-step" key={n.id}>
                {i > 0 && <div className="md-connector" aria-hidden="true" />}
                <button
                  className={`md-node kind-${n.kind ?? 'neutral'} ${isOpen ? 'active' : ''} ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''} ${next ? 'next' : ''}`}
                  onClick={() => tapNode(n.id)}
                >
                  <span className="md-node-num">
                    {orderIdx >= 0 ? orderIdx + 1 : mode === 'order' ? '•' : String(i + 1)}
                  </span>
                  <span className="md-node-body">
                    <strong>{mode === 'exam' && open !== n.id ? `Zone ${i + 1}` : n.label}</strong>
                    {n.sub && mode !== 'exam' && <small>{n.sub}</small>}
                  </span>
                  <span className="md-node-chevron">{isOpen ? '▴' : '▾'}</span>
                </button>
                {isOpen && (
                  <div className="md-detail">
                    <Rich text={n.detail ?? ''} />
                    {n.exam && <div className="md-exam">À l'examen — {n.exam}</div>}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <div className="md-hint">Touchez une étape pour afficher son explication.</div>
    </div>
  )
}
